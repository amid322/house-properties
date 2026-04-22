import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/auth.js";
import {
  formatUserNotification,
  formatAdminNotification,
} from "../services/notificationService.js";

const router = Router();

function parseOid(id, res, label = "id") {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: `Invalid ${label}` });
    return null;
  }
}

// --- Specific paths first (avoid :id eating "read-all", "admin", etc.) ---

router.get("/unread-count", requireAuth, async (req, res) => {
  try {
    const count = await db.collection("notifications").countDocuments({
      userId: req.user.id,
      read: { $ne: true },
    });
    return res.json({ unreadCount: count });
  } catch (e) {
    console.error("Unread count error:", e);
    return res.status(500).json({ error: "Failed to count" });
  }
});

router.get("/admin/list", requireAuth, requireAdmin, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const unreadOnly = req.query.unread === "1";

    const q = unreadOnly ? { read: { $ne: true } } : {};

    const [items, total, unreadCount] = await Promise.all([
      db
        .collection("adminNotifications")
        .find(q)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection("adminNotifications").countDocuments(q),
      db.collection("adminNotifications").countDocuments({
        read: { $ne: true },
      }),
    ]);

    return res.json({
      notifications: items.map(formatAdminNotification),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
      unreadCount,
    });
  } catch (e) {
    console.error("Admin notifications list error:", e);
    return res.status(500).json({ error: "Failed to load" });
  }
});

router.patch("/read-all", requireAuth, async (req, res) => {
  try {
    await db.collection("notifications").updateMany(
      { userId: req.user.id, read: { $ne: true } },
      { $set: { read: true, readAt: new Date() } }
    );
    return res.json({ ok: true });
  } catch (e) {
    console.error("Read all error:", e);
    return res.status(500).json({ error: "Failed to update" });
  }
});

router.patch("/admin/read-all", requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.collection("adminNotifications").updateMany(
      { read: { $ne: true } },
      {
        $set: {
          read: true,
          readAt: new Date(),
          readBy: req.user.id,
        },
      }
    );
    return res.json({ ok: true });
  } catch (e) {
    console.error("Admin read all error:", e);
    return res.status(500).json({ error: "Failed" });
  }
});

router.patch("/admin/:id/read", requireAuth, requireAdmin, async (req, res) => {
  try {
    const oid = parseOid(req.params.id, res, "notification id");
    if (!oid) return;

    const up = await db.collection("adminNotifications").updateOne(
      { _id: oid },
      {
        $set: {
          read: true,
          readAt: new Date(),
          readBy: req.user.id,
        },
      }
    );

    if (up.matchedCount === 0) {
      return res.status(404).json({ error: "Not found" });
    }

    const doc = await db.collection("adminNotifications").findOne({ _id: oid });
    return res.json({ notification: formatAdminNotification(doc) });
  } catch (e) {
    console.error("Admin mark read error:", e);
    return res.status(500).json({ error: "Failed" });
  }
});

// GET /api/notifications — list (newest first)
router.get("/", requireAuth, async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [items, total, unreadCount] = await Promise.all([
      db
        .collection("notifications")
        .find({ userId: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection("notifications").countDocuments({ userId: req.user.id }),
      db.collection("notifications").countDocuments({
        userId: req.user.id,
        read: { $ne: true },
      }),
    ]);

    return res.json({
      notifications: items.map(formatUserNotification),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      unreadCount,
    });
  } catch (e) {
    console.error("List notifications error:", e);
    return res.status(500).json({ error: "Failed to load notifications" });
  }
});

router.patch("/:id/read", requireAuth, async (req, res) => {
  try {
    const oid = parseOid(req.params.id, res, "notification id");
    if (!oid) return;

    const up = await db.collection("notifications").updateOne(
      { _id: oid, userId: req.user.id },
      { $set: { read: true, readAt: new Date() } }
    );

    if (up.matchedCount === 0) {
      return res.status(404).json({ error: "Notification not found" });
    }

    const doc = await db.collection("notifications").findOne({ _id: oid });
    return res.json({ notification: formatUserNotification(doc) });
  } catch (e) {
    console.error("Mark read error:", e);
    return res.status(500).json({ error: "Failed to update" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const oid = parseOid(req.params.id, res, "notification id");
    if (!oid) return;

    const del = await db.collection("notifications").deleteOne({
      _id: oid,
      userId: req.user.id,
    });
    if (del.deletedCount === 0) {
      return res.status(404).json({ error: "Notification not found" });
    }
    return res.status(204).send();
  } catch (e) {
    console.error("Delete notification error:", e);
    return res.status(500).json({ error: "Failed to delete" });
  }
});

export default router;
