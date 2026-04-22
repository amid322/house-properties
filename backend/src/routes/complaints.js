import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/auth.js";
import { notifyAdmins } from "../services/notificationService.js";

const router = Router();

// Valid complaint types and statuses
const COMPLAINT_TYPES = new Set([
  "listing_inaccurate",
  "owner_misconduct",
  "scam_suspicion",
  "inappropriate_content",
  "payment_issue",
  "chat_misconduct",
  "other"
]);

const COMPLAINT_STATUS = new Set([
  "open",
  "in_progress",
  "resolved",
  "dismissed"
]);

// Helper: Parse ObjectId safely
function parseObjectId(id, res, label = "id") {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: `Invalid ${label}` });
    return null;
  }
}

// Helper: Format complaint for response
function formatComplaint(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    userEmail: doc.userEmail || null,
    listingId: doc.listingId?.toString() || null,
    listingTitle: doc.listingTitle || null,
    ownerId: doc.ownerId || null,
    ownerEmail: doc.ownerEmail || null,
    reportedUserId: doc.reportedUserId || null,
    reportedUserEmail: doc.reportedUserEmail || null,
    reportedUserPhone: doc.reportedUserPhone || null,
    conversationId: doc.conversationId || null,
    type: doc.type,
    description: doc.description,
    status: doc.status,
    adminNotes: doc.adminNotes || null,
    resolution: doc.resolution || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    resolvedAt: doc.resolvedAt || null
  };
}

// ============ USER ROUTES ============

// POST /api/complaints - User submits a complaint
router.post("/", requireAuth, async (req, res) => {
  try {
    const { listingId, type, description, reportedUserId: reportedUserIdRaw, conversationId } = req.body || {};

    // Validation
    if (!listingId) {
      return res.status(400).json({ error: "listingId is required" });
    }
    if (!type || !COMPLAINT_TYPES.has(type)) {
      return res.status(400).json({ 
        error: `type must be one of: ${Array.from(COMPLAINT_TYPES).join(", ")}` 
      });
    }
    if (!description || String(description).trim().length < 10) {
      return res.status(400).json({ 
        error: "description is required (minimum 10 characters)" 
      });
    }

    // Verify listing exists
    const listingOid = parseObjectId(listingId, res, "listingId");
    if (!listingOid) return;

    const listing = await db.collection("listings").findOne({ _id: listingOid });
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    const listingOwnerId = String(listing.ownerId);
    let reportedUserId = reportedUserIdRaw != null && String(reportedUserIdRaw).trim() !== ""
      ? String(reportedUserIdRaw).trim()
      : null;

    if (reportedUserId === req.user.id) {
      return res.status(400).json({ error: "You cannot report yourself" });
    }

    // Default: buyer/visitor reports the listing owner
    if (!reportedUserId) {
      if (listingOwnerId === req.user.id) {
        return res.status(400).json({
          error: "reportedUserId is required when you are the listing owner (e.g. report the buyer from chat)"
        });
      }
      reportedUserId = listingOwnerId;
    }

    // Verify reporter and reported both participate in a conversation for this listing
    const conv = await db.collection("conversations").findOne({
      listingId: listingOid,
      buyerId: { $in: [req.user.id, reportedUserId] },
      ownerId: { $in: [req.user.id, reportedUserId] },
    });

    if (!conv) {
      return res.status(403).json({
        error: "You can only report users you have an active conversation with for this listing"
      });
    }

    if (reportedUserId !== String(conv.buyerId) && reportedUserId !== String(conv.ownerId)) {
      return res.status(400).json({ error: "reportedUserId must be the buyer or owner for this listing" });
    }

    let convIdStored = null;
    if (conversationId) {
      try {
        const coid = new ObjectId(String(conversationId));
        const cdoc = await db.collection("conversations").findOne({ _id: coid });
        if (cdoc && String(cdoc.listingId) === String(listingOid)) {
          convIdStored = coid.toString();
        }
      } catch {
        // ignore invalid conversation id
      }
    }
    if (!convIdStored) {
      convIdStored = conv._id.toString();
    }

    // Check if user already has an open complaint for this listing + reported party
    const existingComplaint = await db.collection("complaints").findOne({
      userId: req.user.id,
      listingId: listingOid,
      reportedUserId,
      status: { $in: ["open", "in_progress"] }
    });

    if (existingComplaint) {
      return res.status(409).json({ 
        error: "You already have an open complaint for this case",
        complaintId: existingComplaint._id.toString()
      });
    }

    // Get complainant details
    const complainant = await db.collection("users").findOne({ 
      _id: new ObjectId(req.user.id) 
    });

    // Get listing owner user row (for admin)
    let ownerOid;
    let reportedOid;
    try {
      ownerOid = new ObjectId(String(listingOwnerId));
      reportedOid = new ObjectId(String(reportedUserId));
    } catch {
      return res.status(400).json({ error: "Invalid user reference" });
    }

    const owner = await db.collection("users").findOne({ _id: ownerOid });

    const reportedUser = await db.collection("users").findOne({
      _id: reportedOid,
    });

    // Create complaint
    const complaintDoc = {
      userId: req.user.id,
      userEmail: complainant?.email || null,
      listingId: listingOid,
      listingTitle: listing.title,
      ownerId: listingOwnerId,
      ownerEmail: owner?.email || null,
      reportedUserId,
      reportedUserEmail: reportedUser?.email || null,
      reportedUserPhone: reportedUser?.phone || null,
      conversationId: convIdStored,
      type: type,
      description: String(description).trim(),
      status: "open",
      adminNotes: null,
      resolution: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      resolvedAt: null
    };

    const result = await db.collection("complaints").insertOne(complaintDoc);

    try {
      const io = req.app.get("io");
      await notifyAdmins(io, {
        type: "new_complaint",
        title: "New complaint submitted",
        message: `Type: ${type}. ${complainant?.email || req.user.id}: ${String(description).slice(0, 160)}${String(description).length > 160 ? "…" : ""}`,
        data: {
          complaintId: result.insertedId.toString(),
          listingId: listingOid.toString(),
          listingTitle: listing.title,
        },
        priority: "high",
        emailAdmins: true,
      });
    } catch (e) {
      console.error("Admin complaint notify error:", e);
    }

    const inserted = await db.collection("complaints").findOne({ _id: result.insertedId });
    
    return res.status(201).json({
      message: "Complaint submitted successfully",
      complaint: formatComplaint(inserted)
    });

  } catch (error) {
    console.error("Complaint submission error:", error);
    return res.status(500).json({ error: "Failed to submit complaint" });
  }
});

// GET /api/complaints/my - User views their own complaints
router.get("/my", requireAuth, async (req, res) => {
  try {
    const complaints = await db.collection("complaints")
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return res.json(complaints.map(formatComplaint));
  } catch (error) {
    console.error("Fetch user complaints error:", error);
    return res.status(500).json({ error: "Failed to fetch complaints" });
  }
});

// GET /api/complaints/:id - User views specific complaint (only if owner)
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const complaintOid = parseObjectId(req.params.id, res, "complaintId");
    if (!complaintOid) return;

    const complaint = await db.collection("complaints").findOne({ _id: complaintOid });
    
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    // Users can only view their own complaints
    if (complaint.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    return res.json(formatComplaint(complaint));
  } catch (error) {
    console.error("Fetch complaint error:", error);
    return res.status(500).json({ error: "Failed to fetch complaint" });
  }
});

// ============ ADMIN ROUTES ============

// All admin routes require admin privileges
router.use("/admin", requireAuth, requireAdmin);

// GET /api/complaints/admin/all - Admin views all complaints
router.get("/admin/all", async (req, res) => {
  try {
    const { status, type, page = "1", limit = "20" } = req.query;
    
    const query = {};
    
    if (status && COMPLAINT_STATUS.has(status)) {
      query.status = status;
    }
    
    if (type && COMPLAINT_TYPES.has(type)) {
      query.type = type;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [complaints, total] = await Promise.all([
      db.collection("complaints")
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("complaints").countDocuments(query)
    ]);

    // Get statistics
    const stats = await db.collection("complaints").aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    const statusCounts = {};
    stats.forEach(s => { statusCounts[s._id] = s.count; });

    return res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      stats: {
        open: statusCounts.open || 0,
        in_progress: statusCounts.in_progress || 0,
        resolved: statusCounts.resolved || 0,
        dismissed: statusCounts.dismissed || 0
      },
      complaints: complaints.map(formatComplaint)
    });

  } catch (error) {
    console.error("Admin fetch complaints error:", error);
    return res.status(500).json({ error: "Failed to fetch complaints" });
  }
});

// GET /api/complaints/admin/:id - Admin views specific complaint
router.get("/admin/:id", async (req, res) => {
  try {
    const complaintOid = parseObjectId(req.params.id, res, "complaintId");
    if (!complaintOid) return;

    const complaint = await db.collection("complaints").findOne({ _id: complaintOid });
    
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    return res.json(formatComplaint(complaint));
  } catch (error) {
    console.error("Admin fetch complaint error:", error);
    return res.status(500).json({ error: "Failed to fetch complaint" });
  }
});

// PATCH /api/complaints/admin/:id/status - Admin updates complaint status
router.patch("/admin/:id/status", async (req, res) => {
  try {
    const complaintOid = parseObjectId(req.params.id, res, "complaintId");
    if (!complaintOid) return;

    const { status, adminNotes, resolution } = req.body || {};

    if (!status || !COMPLAINT_STATUS.has(status)) {
      return res.status(400).json({ 
        error: `status must be one of: ${Array.from(COMPLAINT_STATUS).join(", ")}` 
      });
    }

    const complaint = await db.collection("complaints").findOne({ _id: complaintOid });
    if (!complaint) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const updates = {
      status,
      updatedAt: new Date()
    };

    if (adminNotes !== undefined) {
      updates.adminNotes = adminNotes ? String(adminNotes).trim() : null;
    }

    // If resolving or dismissing, add resolution and timestamp
    if (status === "resolved" || status === "dismissed") {
      updates.resolvedAt = new Date();
      if (resolution) {
        updates.resolution = String(resolution).trim();
      }
    }

    await db.collection("complaints").updateOne(
      { _id: complaintOid },
      { $set: updates }
    );

    const updated = await db.collection("complaints").findOne({ _id: complaintOid });

    // Optional: Notify user about status change
    // await notifyUser(complaint.userId, `Your complaint status has been updated to: ${status}`);

    return res.json({
      message: "Complaint updated successfully",
      complaint: formatComplaint(updated)
    });

  } catch (error) {
    console.error("Update complaint error:", error);
    return res.status(500).json({ error: "Failed to update complaint" });
  }
});

// GET /api/complaints/admin/stats/summary - Quick stats for admin dashboard
router.get("/admin/stats/summary", async (req, res) => {
  try {
    const [
      totalComplaints,
      openComplaints,
      recentComplaints,
      complaintsByType
    ] = await Promise.all([
      db.collection("complaints").countDocuments(),
      db.collection("complaints").countDocuments({ status: "open" }),
      db.collection("complaints")
        .find({ status: "open" })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray(),
      db.collection("complaints").aggregate([
        { $group: { _id: "$type", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray()
    ]);

    res.json({
      total: totalComplaints,
      open: openComplaints,
      recent: recentComplaints.map(formatComplaint),
      byType: complaintsByType
    });

  } catch (error) {
    console.error("Complaint stats error:", error);
    return res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
