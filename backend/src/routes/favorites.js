import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { notifyUser } from "../services/notificationService.js";

const router = Router();

function formatListing(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    price: doc.price,
    size: doc.size,
    category: doc.category,
    purpose: doc.purpose,
    status: doc.status,
    location: doc.location ?? null,
    residential: doc.residential ?? null,
    land: doc.land ?? null,
    documents: Array.isArray(doc.documents) ? doc.documents : [],
    ownerId: doc.ownerId,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function parseListingId(id, res) {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: "Invalid listing id" });
    return null;
  }
}

// GET /api/favorites — current user's saved listings
router.get("/", requireAuth, async (req, res) => {
  const favs = await db
    .collection("favorites")
    .find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .toArray();

  const listingIds = favs.map((f) => f.listingId).filter(Boolean);
  if (listingIds.length === 0) {
    return res.json([]);
  }

  const listings = await db
    .collection("listings")
    .find({ _id: { $in: listingIds } })
    .toArray();

  const byId = new Map(listings.map((l) => [l._id.toString(), l]));

  const out = favs
    .map((f) => {
      const listing = byId.get(f.listingId.toString());
      return {
        favoriteId: f._id.toString(),
        savedAt: f.createdAt,
        listing: listing ? formatListing(listing) : null,
      };
    })
    .filter((row) => row.listing !== null);

  return res.json(out);
});

// POST /api/favorites — body: { "listingId": "<mongo id>" }
router.post("/", requireAuth, async (req, res) => {
  const { listingId } = req.body ?? {};
  if (!listingId) {
    return res.status(400).json({ error: "listingId is required" });
  }

  const lid = parseListingId(listingId, res);
  if (!lid) return;

  const listing = await db.collection("listings").findOne({ _id: lid });
  if (!listing) {
    return res.status(404).json({ error: "Listing not found" });
  }

  if (listing.ownerId === req.user.id) {
    return res.status(400).json({ error: "You cannot favorite your own listing" });
  }

  try {
    const now = new Date();
    const result = await db.collection("favorites").insertOne({
      userId: req.user.id,
      listingId: lid,
      createdAt: now,
    });

    try {
      const io = req.app.get("io");
      const actor = await db.collection("users").findOne({
        _id: new ObjectId(req.user.id),
      });
      const actorName =
        [actor?.firstName, actor?.lastName].filter(Boolean).join(" ").trim() ||
        actor?.email ||
        "Someone";
      await notifyUser(io, {
        userId: listing.ownerId,
        type: "favorite",
        title: "Someone saved your listing",
        message: `${actorName} added “${listing.title}” to favorites.`,
        data: {
          listingId: lid.toString(),
          listingTitle: listing.title,
          senderId: req.user.id,
          senderName: actorName,
        },
        channels: ["in_app", "email"],
      });
    } catch (e) {
      console.error("Favorite notification error:", e);
    }

    return res.status(201).json({
      favoriteId: result.insertedId.toString(),
      listingId: lid.toString(),
      savedAt: now,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "Already in favorites" });
    }
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/favorites/:listingId
router.delete("/:listingId", requireAuth, async (req, res) => {
  const lid = parseListingId(req.params.listingId, res);
  if (!lid) return;

  const result = await db.collection("favorites").deleteOne({
    userId: req.user.id,
    listingId: lid,
  });

  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Favorite not found" });
  }

  return res.status(204).send();
});

export default router;