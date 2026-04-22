import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { notifyUser } from "../services/notificationService.js";

const router = Router();

function parseObjectId(id, res, name = "id") {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: `Invalid ${name}` });
    return null;
  }
}

function formatReview(doc) {
  return {
    id: doc._id.toString(),
    listingId: doc.listingId.toString(),
    userId: doc.userId,
    userName: doc.userName ?? null,
    rating: doc.rating,
    comment: doc.comment ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt ?? null,
  };
}

// GET /api/reviews/:listingId (public)
router.get("/:listingId", async (req, res) => {
  const listingOid = parseObjectId(req.params.listingId, res, "listingId");
  if (!listingOid) return;

  const rows = await db
    .collection("reviews")
    .find({ listingId: listingOid })
    .sort({ createdAt: -1 })
    .toArray();

  const avgRating =
    rows.length === 0
      ? null
      : Number(
          (rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / rows.length).toFixed(2)
        );

  return res.json({
    total: rows.length,
    avgRating,
    items: rows.map(formatReview),
  });
});

// POST /api/reviews/:listingId (auth)
router.post("/:listingId", requireAuth, async (req, res) => {
  const listingOid = parseObjectId(req.params.listingId, res, "listingId");
  if (!listingOid) return;

  const { rating, comment } = req.body ?? {};

  const ratingNum = Number(rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: "rating must be an integer between 1 and 5" });
  }

  // Ensure listing exists
  const listing = await db.collection("listings").findOne({ _id: listingOid });
  if (!listing) return res.status(404).json({ error: "Listing not found" });

  // Optional: prevent reviewing your own listing
  if (listing.ownerId === req.user.id) {
    return res.status(400).json({ error: "You cannot review your own listing" });
  }

  // Pull user display name if available
  let userName = null;
  try {
    const user = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
    if (user) {
      userName =
        [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
        user.email ||
        null;
    }
  } catch {
    // ignore; review can still be saved
  }

  const now = new Date();
  const doc = {
    listingId: listingOid,
    userId: req.user.id,
    userName,
    rating: ratingNum,
    comment:
      comment != null && String(comment).trim() !== ""
        ? String(comment).trim()
        : null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await db.collection("reviews").insertOne(doc);
    const inserted = await db.collection("reviews").findOne({ _id: result.insertedId });

    try {
      const io = req.app.get("io");
      const preview =
        inserted.comment != null
          ? String(inserted.comment).slice(0, 120)
          : `${inserted.rating}★`;
      await notifyUser(io, {
        userId: listing.ownerId,
        type: "review",
        title: "New review on your listing",
        message: `${userName || "A user"} reviewed “${listing.title}”: ${preview}${inserted.comment && String(inserted.comment).length > 120 ? "…" : ""}`,
        data: {
          listingId: listingOid.toString(),
          listingTitle: listing.title,
          reviewId: inserted._id.toString(),
          senderId: req.user.id,
          senderName: userName,
        },
        channels: ["in_app", "email"],
      });
    } catch (e) {
      console.error("Review notification error:", e);
    }

    return res.status(201).json(formatReview(inserted));
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "You already reviewed this listing" });
    }
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;