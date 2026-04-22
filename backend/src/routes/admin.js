import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { notifyUser } from "../services/notificationService.js";

const router = Router();

// Protect all admin routes
router.use(requireAuth, requireAdmin);

function parseObjectId(id, res, label = "id") {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: `Invalid ${label}` });
    return null;
  }
}

function mapUser(u) {
  return {
    id: u._id.toString(),
    email: u.email,
    firstName: u.firstName ?? null,
    lastName: u.lastName ?? null,
    phone: u.phone ?? null,
    isEmailVerified: !!u.isEmailVerified,
    isPhoneVerified: !!u.isPhoneVerified,
    isAdmin: !!u.isAdmin,
    isSuspended: !!u.isSuspended,
    createdAt: u.createdAt ?? null,
    updatedAt: u.updatedAt ?? null,
  };
}

function mapListing(l) {
  return {
    id: l._id.toString(),
    title: l.title,
    description: l.description ?? null,
    price: l.price,
    size: l.size,
    category: l.category,
    purpose: l.purpose,
    status: l.status,
    ownerId: l.ownerId,
    location: l.location ?? null,
    residential: l.residential ?? null,
    land: l.land ?? null,
    documents: l.documents ?? [],
    createdAt: l.createdAt ?? null,
    updatedAt: l.updatedAt ?? null,
  };
}

function mapComplaint(c) {
  return {
    id: c._id.toString(),
    userId: c.userId,
    userEmail: c.userEmail ?? null,
    listingId: c.listingId?.toString() ?? null,
    listingTitle: c.listingTitle ?? null,
    ownerId: c.ownerId ?? null,
    ownerEmail: c.ownerEmail ?? null,
    reportedUserId: c.reportedUserId ?? null,
    reportedUserEmail: c.reportedUserEmail ?? null,
    reportedUserPhone: c.reportedUserPhone ?? null,
    conversationId: c.conversationId ?? null,
    type: c.type,
    description: c.description,
    status: c.status,
    adminNotes: c.adminNotes ?? null,
    resolution: c.resolution ?? null,
    createdAt: c.createdAt ?? null,
    updatedAt: c.updatedAt ?? null,
    resolvedAt: c.resolvedAt ?? null,
  };
}

// ============ DASHBOARD ANALYTICS ============

router.get("/analytics", async (req, res) => {
  try {
    const [
      usersTotal,
      usersSuspended,
      usersVerified,
      listingsTotal,
      listingsPending,
      listingsApproved,
      listingsRejected,
      listingsSold,
      reviewsTotal,
      favoritesTotal,
      messagesTotal,
      complaintsTotal,
      complaintsOpen,
      complaintsInProgress,
      complaintsResolved,
      complaintsDismissed,
      paymentsTotal,
      paymentsSuccess,
      paymentsPending,
      botInteractionsTotal,
    ] = await Promise.all([
      db.collection("users").countDocuments({}),
      db.collection("users").countDocuments({ isSuspended: true }),
      db.collection("users").countDocuments({ isEmailVerified: true }),
      db.collection("listings").countDocuments({}),
      db.collection("listings").countDocuments({ status: "pending" }),
      db.collection("listings").countDocuments({ status: "approved" }),
      db.collection("listings").countDocuments({ status: "rejected" }),
      db.collection("listings").countDocuments({ status: "sold" }),
      db.collection("reviews").countDocuments({}),
      db.collection("favorites").countDocuments({}),
      db.collection("messages").countDocuments({}),
      db.collection("complaints").countDocuments({}),
      db.collection("complaints").countDocuments({ status: "open" }),
      db.collection("complaints").countDocuments({ status: "in_progress" }),
      db.collection("complaints").countDocuments({ status: "resolved" }),
      db.collection("complaints").countDocuments({ status: "dismissed" }),
      db.collection("payments").countDocuments({}),
      db.collection("payments").countDocuments({ status: "success" }),
      db.collection("payments").countDocuments({ status: "pending" }),
      db.collection("bot_interactions").countDocuments({}),
    ]);

    // Recent activity
    const recentListings = await db.collection("listings")
      .find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();
      
    const recentUsers = await db.collection("users")
      .find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();
      
    const recentComplaints = await db.collection("complaints")
      .find({ status: "open" })
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();

    res.json({
      users: { 
        total: usersTotal, 
        suspended: usersSuspended,
        verified: usersVerified,
      },
      listings: {
        total: listingsTotal,
        pending: listingsPending,
        approved: listingsApproved,
        rejected: listingsRejected,
        sold: listingsSold,
      },
      reviews: reviewsTotal,
      favorites: favoritesTotal,
      messages: messagesTotal,
      complaints: { 
        total: complaintsTotal, 
        open: complaintsOpen,
        inProgress: complaintsInProgress,
        resolved: complaintsResolved,
        dismissed: complaintsDismissed,
      },
      payments: { 
        total: paymentsTotal,
        success: paymentsSuccess,
        pending: paymentsPending,
      },
      botInteractions: botInteractionsTotal,
      recent: {
        listings: recentListings.map(mapListing),
        users: recentUsers.map(mapUser),
        complaints: recentComplaints.map(mapComplaint),
      },
    });
  } catch (error) {
    console.error("Analytics error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// ============ USER MANAGEMENT ============

// Get all users with filters
router.get("/users", async (req, res) => {
  try {
    const { search, isAdmin, isSuspended, page = "1", limit = "20" } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
      ];
    }
    if (isAdmin !== undefined) query.isAdmin = isAdmin === "true";
    if (isSuspended !== undefined) query.isSuspended = isSuspended === "true";

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      db.collection("users")
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("users").countDocuments(query),
    ]);

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      users: users.map(mapUser),
    });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Get single user with details
router.get("/users/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "user id");
    if (!oid) return;

    const user = await db.collection("users").findOne({ _id: oid });
    if (!user) return res.status(404).json({ error: "User not found" });

    const [listings, payments, complaints, messages] = await Promise.all([
      db.collection("listings").find({ ownerId: user._id.toString() }).limit(10).toArray(),
      db.collection("payments").find({ userId: user._id.toString() }).limit(10).toArray(),
      db.collection("complaints").find({ userId: user._id.toString() }).limit(10).toArray(),
      db.collection("messages").find({ $or: [{ senderId: user._id.toString() }, { receiverId: user._id.toString() }] }).limit(10).toArray(),
    ]);

    res.json({
      user: mapUser(user),
      stats: {
        listingsCount: await db.collection("listings").countDocuments({ ownerId: user._id.toString() }),
        paymentsCount: await db.collection("payments").countDocuments({ userId: user._id.toString() }),
        complaintsCount: await db.collection("complaints").countDocuments({ userId: user._id.toString() }),
      },
      recent: {
        listings: listings.map(mapListing),
        payments,
        complaints: complaints.map(mapComplaint),
        messages,
      },
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// Toggle admin status
router.patch("/users/:id/toggle-admin", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "user id");
    if (!oid) return;

    if (req.user.id === oid.toString()) {
      return res.status(400).json({ error: "You cannot change your own admin status" });
    }

    const user = await db.collection("users").findOne({ _id: oid });
    if (!user) return res.status(404).json({ error: "User not found" });

    const newAdminStatus = !user.isAdmin;
    
    await db.collection("users").updateOne(
      { _id: oid },
      { $set: { isAdmin: newAdminStatus, updatedAt: new Date() } }
    );

    res.json({ 
      ok: true, 
      isAdmin: newAdminStatus,
      message: newAdminStatus ? "User promoted to admin" : "Admin privileges revoked"
    });
  } catch (error) {
    console.error("Toggle admin error:", error);
    res.status(500).json({ error: "Failed to update admin status" });
  }
});

// Suspend user
router.patch("/users/:id/suspend", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "user id");
    if (!oid) return;

    if (req.user.id === oid.toString()) {
      return res.status(400).json({ error: "You cannot suspend yourself" });
    }

    const result = await db.collection("users").updateOne(
      { _id: oid },
      { $set: { isSuspended: true, updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: "User not found" });
    
    res.json({ ok: true, message: "User suspended" });
  } catch (error) {
    console.error("Suspend user error:", error);
    res.status(500).json({ error: "Failed to suspend user" });
  }
});

// Unsuspend user
router.patch("/users/:id/unsuspend", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "user id");
    if (!oid) return;

    const result = await db.collection("users").updateOne(
      { _id: oid },
      { $set: { isSuspended: false, updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: "User not found" });
    
    res.json({ ok: true, message: "User unsuspended" });
  } catch (error) {
    console.error("Unsuspend user error:", error);
    res.status(500).json({ error: "Failed to unsuspend user" });
  }
});

// Delete user
router.delete("/users/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "user id");
    if (!oid) return;

    if (req.user.id === oid.toString()) {
      return res.status(400).json({ error: "You cannot delete yourself" });
    }

    const result = await db.collection("users").deleteOne({ _id: oid });
    if (result.deletedCount === 0) return res.status(404).json({ error: "User not found" });
    
    res.status(204).send();
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});

// ============ LISTING MANAGEMENT ============

// Get all listings with filters
router.get("/listings", async (req, res) => {
  try {
    const { status, category, purpose, search, page = "1", limit = "20" } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (purpose) query.purpose = purpose;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      db.collection("listings")
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("listings").countDocuments(query),
    ]);

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      listings: listings.map(mapListing),
    });
  } catch (error) {
    console.error("Get listings error:", error);
    res.status(500).json({ error: "Failed to fetch listings" });
  }
});

// Bulk approve listings
router.patch("/listings/bulk/approve", async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: "Listing IDs required" });
    }

    const oids = ids.map(id => {
      try { return new ObjectId(id); } 
      catch { return null; }
    }).filter(id => id !== null);

    const listingsBefore = await db
      .collection("listings")
      .find({ _id: { $in: oids } })
      .toArray();

    const result = await db.collection("listings").updateMany(
      { _id: { $in: oids } },
      { $set: { status: "approved", updatedAt: new Date() } }
    );

    const io = req.app.get("io");
    for (const listing of listingsBefore.filter((l) => l.status === "pending")) {
      try {
        await notifyUser(io, {
          userId: String(listing.ownerId),
          type: "listing_approved",
          title: "Listing approved",
          message: `Your listing “${listing.title}” is now live.`,
          data: {
            listingId: listing._id.toString(),
            listingTitle: listing.title,
          },
          channels: ["in_app", "email"],
        });
      } catch (e) {
        console.error("Approve notify error:", e);
      }
    }

    res.json({ 
      ok: true, 
      modifiedCount: result.modifiedCount,
      message: `${result.modifiedCount} listings approved`
    });
  } catch (error) {
    console.error("Bulk approve error:", error);
    res.status(500).json({ error: "Failed to approve listings" });
  }
});

// Approve listing
router.patch("/listings/:id/approve", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "listing id");
    if (!oid) return;

    const listing = await db.collection("listings").findOne({ _id: oid });
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    const result = await db.collection("listings").updateOne(
      { _id: oid },
      { $set: { status: "approved", updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: "Listing not found" });

    if (listing.status === "pending") {
      try {
        const io = req.app.get("io");
        await notifyUser(io, {
          userId: String(listing.ownerId),
          type: "listing_approved",
          title: "Listing approved",
          message: `Your listing “${listing.title}” is now live.`,
          data: {
            listingId: listing._id.toString(),
            listingTitle: listing.title,
          },
          channels: ["in_app", "email"],
        });
      } catch (e) {
        console.error("Approve notify error:", e);
      }
    }
    
    res.json({ ok: true, message: "Listing approved" });
  } catch (error) {
    console.error("Approve listing error:", error);
    res.status(500).json({ error: "Failed to approve listing" });
  }
});

// Reject listing
router.patch("/listings/:id/reject", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "listing id");
    if (!oid) return;

    const result = await db.collection("listings").updateOne(
      { _id: oid },
      { $set: { status: "rejected", updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: "Listing not found" });
    
    res.json({ ok: true, message: "Listing rejected" });
  } catch (error) {
    console.error("Reject listing error:", error);
    res.status(500).json({ error: "Failed to reject listing" });
  }
});

// Mark listing as sold
router.patch("/listings/:id/sold", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "listing id");
    if (!oid) return;

    const result = await db.collection("listings").updateOne(
      { _id: oid },
      { $set: { status: "sold", updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) return res.status(404).json({ error: "Listing not found" });
    
    res.json({ ok: true, message: "Listing marked as sold" });
  } catch (error) {
    console.error("Mark sold error:", error);
    res.status(500).json({ error: "Failed to mark listing as sold" });
  }
});

// Delete listing
router.delete("/listings/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "listing id");
    if (!oid) return;

    const result = await db.collection("listings").deleteOne({ _id: oid });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Listing not found" });
    
    res.status(204).send();
  } catch (error) {
    console.error("Delete listing error:", error);
    res.status(500).json({ error: "Failed to delete listing" });
  }
});

// ============ COMPLAINT MANAGEMENT ============

// Get all complaints
router.get("/complaints", async (req, res) => {
  try {
    const { status, type, page = "1", limit = "20" } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (type) query.type = type;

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
      db.collection("complaints").countDocuments(query),
    ]);

    const stats = await db.collection("complaints").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]).toArray();

    const statusCounts = {};
    stats.forEach(s => { statusCounts[s._id] = s.count; });

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      stats: {
        open: statusCounts.open || 0,
        in_progress: statusCounts.in_progress || 0,
        resolved: statusCounts.resolved || 0,
        dismissed: statusCounts.dismissed || 0,
      },
      complaints: complaints.map(mapComplaint),
    });
  } catch (error) {
    console.error("Get complaints error:", error);
    res.status(500).json({ error: "Failed to fetch complaints" });
  }
});

// Get single complaint
router.get("/complaints/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "complaint id");
    if (!oid) return;

    const complaint = await db.collection("complaints").findOne({ _id: oid });
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });

    res.json(mapComplaint(complaint));
  } catch (error) {
    console.error("Get complaint error:", error);
    res.status(500).json({ error: "Failed to fetch complaint" });
  }
});

// Update complaint status
router.patch("/complaints/:id/status", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "complaint id");
    if (!oid) return;

    const { status, adminNotes, resolution } = req.body ?? {};
    const validStatuses = ["open", "in_progress", "resolved", "dismissed"];
    
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(", ")}` });
    }

    const updates = {
      status,
      updatedAt: new Date(),
      adminNotes: adminNotes ? String(adminNotes).trim() : null,
    };

    if (status === "resolved" || status === "dismissed") {
      updates.resolvedAt = new Date();
      updates.resolution = resolution ? String(resolution).trim() : null;
    }

    const result = await db.collection("complaints").updateOne(
      { _id: oid },
      { $set: updates }
    );

    if (result.matchedCount === 0) return res.status(404).json({ error: "Complaint not found" });

    const updated = await db.collection("complaints").findOne({ _id: oid });
    res.json({ 
      ok: true, 
      message: `Complaint marked as ${status}`,
      complaint: mapComplaint(updated)
    });
  } catch (error) {
    console.error("Update complaint error:", error);
    res.status(500).json({ error: "Failed to update complaint" });
  }
});

// Delete complaint
router.delete("/complaints/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "complaint id");
    if (!oid) return;

    const result = await db.collection("complaints").deleteOne({ _id: oid });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Complaint not found" });
    
    res.status(204).send();
  } catch (error) {
    console.error("Delete complaint error:", error);
    res.status(500).json({ error: "Failed to delete complaint" });
  }
});

// ============ PAYMENT MANAGEMENT ============

router.get("/payments", async (req, res) => {
  try {
    const { status, mode, page = "1", limit = "20" } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (mode) query.mode = mode;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [payments, total] = await Promise.all([
      db.collection("payments")
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("payments").countDocuments(query),
    ]);

    const totalAmount = await db.collection("payments").aggregate([
      { $match: { status: "success" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]).toArray();

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      totalRevenue: totalAmount[0]?.total || 0,
      payments: payments.map(p => ({
        id: p._id.toString(),
        txRef: p.txRef,
        userId: p.userId,
        listingId: p.listingId?.toString() || null,
        mode: p.mode,
        amount: p.amount,
        currency: p.currency || "ETB",
        status: p.status,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Get payments error:", error);
    res.status(500).json({ error: "Failed to fetch payments" });
  }
});

// ============ REVIEW MANAGEMENT ============

router.get("/reviews", async (req, res) => {
  try {
    const { page = "1", limit = "20" } = req.query;
    
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [reviews, total, avgRating] = await Promise.all([
      db.collection("reviews")
        .find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("reviews").countDocuments({}),
      db.collection("reviews").aggregate([
        { $group: { _id: null, avg: { $avg: "$rating" } } }
      ]).toArray(),
    ]);

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      avgRating: avgRating[0]?.avg || 0,
      reviews: reviews.map((r) => ({
        id: r._id.toString(),
        listingId: r.listingId?.toString?.() || null,
        userId: r.userId,
        userName: r.userName ?? null,
        rating: r.rating,
        comment: r.comment ?? null,
        createdAt: r.createdAt ?? null,
      })),
    });
  } catch (error) {
    console.error("Get reviews error:", error);
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

router.delete("/reviews/:id", async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res, "review id");
    if (!oid) return;

    const result = await db.collection("reviews").deleteOne({ _id: oid });
    if (result.deletedCount === 0) return res.status(404).json({ error: "Review not found" });
    
    res.status(204).send();
  } catch (error) {
    console.error("Delete review error:", error);
    res.status(500).json({ error: "Failed to delete review" });
  }
});

// ============ BOT INTERACTIONS ============

router.get("/bot/interactions", async (req, res) => {
  try {
    const { page = "1", limit = "50" } = req.query;
    
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [interactions, total] = await Promise.all([
      db.collection("bot_interactions")
        .find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("bot_interactions").countDocuments({}),
    ]);

    res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      interactions: interactions.map((x) => ({
        id: x._id.toString(),
        userId: x.userId ?? null,
        userMessage: x.userMessage,
        botResponse: x.botResponse,
        source: x.source ?? "unknown",
        intent: x.intent ?? null,
        createdAt: x.createdAt ?? null,
      })),
    });
  } catch (error) {
    console.error("Get bot interactions error:", error);
    res.status(500).json({ error: "Failed to fetch bot interactions" });
  }
});

export default router;