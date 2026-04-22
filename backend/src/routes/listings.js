import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { optionalAuth } from "../middleware/optionalAuth.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { notifyAdmins } from "../services/notificationService.js";

const router = Router();
const PURPOSE = new Set(["sell", "rent"]);
const STATUS = new Set(["pending", "approved", "rejected", "sold"]);
const SOLD_LISTING_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../..");
const UPLOADS_ROOT = path.join(BACKEND_ROOT, "uploads");
const IMAGES_UPLOAD_DIR = path.join(UPLOADS_ROOT, "images");
const DOCUMENTS_UPLOAD_DIR = path.join(UPLOADS_ROOT, "documents");

// ============ MULTER CONFIGURATION ============

// Configure storage for property images
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = IMAGES_UPLOAD_DIR;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `img-${uniqueSuffix}${ext}`);
  },
});

// Configure storage for verification documents
const docStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = DOCUMENTS_UPLOAD_DIR;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `doc-${uniqueSuffix}${ext}`);
  },
});

// Image upload middleware
const uploadImages = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, and WebP images are allowed"));
    }
  }
});

// Document upload middleware
const uploadDocuments = multer({
  storage: docStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and image files are allowed"));
    }
  }
});

// Combined upload for both images and documents
const uploadBoth = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const isImage = file.fieldname === "images";
      const uploadDir = isImage ? IMAGES_UPLOAD_DIR : DOCUMENTS_UPLOAD_DIR;
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      const prefix = file.fieldname === "images" ? "img" : "doc";
      cb(null, `${prefix}-${uniqueSuffix}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "images") {
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
      cb(null, allowedTypes.includes(file.mimetype));
    } else if (file.fieldname === "documents") {
      const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
      cb(null, allowedTypes.includes(file.mimetype));
    } else {
      cb(null, false);
    }
  }
});

// ============ HELPER FUNCTIONS ============

function formatListing(doc, includeSensitive = false) {
  if (!doc) return null;
  
  const formatted = {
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
    images: Array.isArray(doc.images) ? doc.images : [],
    ownerId: doc.ownerId,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    soldAt: doc.soldAt ?? null,
  };
  
  // Only include documents for owner or admin
  if (includeSensitive) {
    formatted.documents = Array.isArray(doc.documents) ? doc.documents : [];
    formatted.reapprovalReason = doc.reapprovalReason ?? null;
  }
  
  return formatted;
}

function parseObjectId(paramId, res) {
  try {
    return new ObjectId(paramId);
  } catch {
    res.status(400).json({ error: "Invalid listing id" });
    return null;
  }
}

function err(res, status, msg) {
  return res.status(status).json({ error: msg });
}

function normalizeLocation(input) {
  if (input == null || input === "") return null;
  if (typeof input !== "object") throw new Error("location must be an object");
  
  const lat = input.latitude != null && input.latitude !== "" ? Number(input.latitude) : null;
  const lng = input.longitude != null && input.longitude !== "" ? Number(input.longitude) : null;
  
  if (lat != null && !Number.isFinite(lat)) throw new Error("Invalid latitude");
  if (lng != null && !Number.isFinite(lng)) throw new Error("Invalid longitude");
  if (lat !== null && (lat < -90 || lat > 90)) throw new Error("Latitude must be between -90 and 90");
  if (lng !== null && (lng < -180 || lng > 180)) throw new Error("Longitude must be between -180 and 180");
  
  return {
    addressText: input.addressText != null ? String(input.addressText).trim() : null,
    city: input.city != null ? String(input.city).trim() : null,
    subcity: input.subcity != null ? String(input.subcity).trim() : null,
    area: input.area != null ? String(input.area).trim() : null,
    kebele: input.kebele != null ? String(input.kebele).trim() : null,
    latitude: lat,
    longitude: lng,
  };
}

function normalizeResidential(input) {
  if (input == null || input === "") return null;
  if (typeof input !== "object") throw new Error("residential must be an object");
  
  const num = (v) => {
    if (v == null || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error("Invalid residential number field");
    return n;
  };
  
  return {
    bedrooms: num(input.bedrooms),
    bathrooms: num(input.bathrooms),
    floors: num(input.floors),
    houseStatus: input.houseStatus != null && String(input.houseStatus).trim() !== ""
      ? String(input.houseStatus).trim()
      : null,
  };
}

function normalizeLand(input) {
  if (input == null || input === "") return null;
  if (typeof input !== "object") throw new Error("land must be an object");
  
  return {
    type: input.type != null && String(input.type).trim() !== ""
      ? String(input.type).trim()
      : null,
    zoning: input.zoning != null && String(input.zoning).trim() !== ""
      ? String(input.zoning).trim()
      : null,
  };
}

function processUploadedFiles(files, fieldName) {
  if (!files || files.length === 0) return [];
  
  return files.map(file => ({
    fieldName: file.fieldname,
    originalName: file.originalname,
    fileName: file.filename,
    filePath: path.resolve(file.path),
    fileUrl: `/uploads/${fieldName === "images" ? "images" : "documents"}/${file.filename}`,
    mimeType: file.mimetype,
    size: file.size,
    uploadedAt: new Date(),
  }));
}

function collectNestedObject(body, rootKey) {
  if (!body || typeof body !== "object") return undefined;
  const nested = {};

  for (const [key, value] of Object.entries(body)) {
    let childKey = null;
    if (key.startsWith(`${rootKey}.`)) {
      childKey = key.slice(rootKey.length + 1);
    } else if (key.startsWith(`${rootKey}[`) && key.endsWith("]")) {
      childKey = key.slice(rootKey.length + 1, -1);
    }

    if (childKey) nested[childKey] = value;
  }

  return Object.keys(nested).length > 0 ? nested : undefined;
}

function parseStructuredField(body, key) {
  if (!body || typeof body !== "object") return undefined;
  const raw = body[key];

  if (raw == null || raw === "") {
    return collectNestedObject(body, key);
  }

  if (typeof raw === "object") return raw;

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed === "") return null;
    try {
      return JSON.parse(trimmed);
    } catch {
      const nested = collectNestedObject(body, key);
      return nested ?? raw;
    }
  }

  return raw;
}

// ============ ROUTES ============

// POST /api/listings - Create new listing
router.post("/", requireAuth, uploadBoth.fields([
  { name: "images", maxCount: 10 },
  { name: "documents", maxCount: 5 }
]), async (req, res) => {
  try {
    const body = req.body ?? {};

    // Check phone verification
    if (!req.user.isPhoneVerified) {
      return err(res, 403, "Phone verification required to post listings");
    }

    // Parse and normalize multipart object-like fields.
    body.location = parseStructuredField(body, "location");
    body.residential = parseStructuredField(body, "residential");
    body.land = parseStructuredField(body, "land");
    
    // Validate required fields
    const { title, price, size, category, purpose } = body;
    if (!title || price == null || size == null || !category || !purpose) {
      return err(res, 400, "title, price, size, category, and purpose are required");
    }
    
    // Validate images (minimum 2)
    const imageFiles = req.files?.images || [];
    if (imageFiles.length < 2) {
      return err(res, 400, "At least 2 property images are required");
    }
    
    // Validate documents (minimum 1)
    const docFiles = req.files?.documents || [];
    if (docFiles.length === 0) {
      return err(res, 400, "At least 1 verification document is required");
    }
    
    // Process images
    const images = processUploadedFiles(imageFiles, "images");
    
    // Process documents
    const documents = processUploadedFiles(docFiles, "documents");
    
    // Build listing document
    const now = new Date();
    const p = String(purpose).toLowerCase().trim();
    const priceNum = Number(price);
    const sizeNum = Number(size);
    
    const doc = {
      title: String(title).trim(),
      description: body.description ? String(body.description).trim() : null,
      price: priceNum,
      size: sizeNum,
      category: String(category).trim(),
      purpose: p,
      status: "pending",
      location: normalizeLocation(body.location),
      residential: category === "residential" ? normalizeResidential(body.residential) : null,
      land: category === "land" ? normalizeLand(body.land) : null,
      images: images,
      documents: documents,
      ownerId: req.user.id,
      createdAt: now,
      updatedAt: now,
    };
    
    const result = await db.collection("listings").insertOne(doc);
    const inserted = await db.collection("listings").findOne({ _id: result.insertedId });

    try {
      const io = req.app.get("io");
      await notifyAdmins(io, {
        type: "new_listing",
        title: "New listing pending review",
        message: `“${doc.title}” was submitted and awaits approval.`,
        data: {
          listingId: inserted._id.toString(),
          listingTitle: doc.title,
          ownerId: req.user.id,
        },
        priority: "medium",
        emailAdmins: true,
      });
    } catch (e) {
      console.error("Admin notify new listing error:", e);
    }
    
    return res.status(201).json(formatListing(inserted, true));
    
  } catch (e) {
    console.error("Create listing error:", e);
    return err(res, 400, e.message);
  }
});

// GET /api/listings - Public approved listings
router.get("/", async (req, res) => {
  try {
    const {
      city, subcity, category, purpose, search,
      minPrice, maxPrice, minBedrooms,
      page = "1", limit = "20", sort = "createdAt", order = "desc"
    } = req.query;

    const soldCutoff = new Date(Date.now() - SOLD_LISTING_RETENTION_MS);
    const conditions = [
      {
        $or: [
          { status: "approved" },
          { status: "sold", soldAt: { $gte: soldCutoff } },
        ],
      },
    ];

    if (city) conditions.push({ "location.city": { $regex: String(city).trim(), $options: "i" } });
    if (subcity) conditions.push({ "location.subcity": { $regex: String(subcity).trim(), $options: "i" } });
    if (category) conditions.push({ category });
    if (purpose) {
      const p = String(purpose).toLowerCase().trim();
      if (p === "sell" || p === "rent") conditions.push({ purpose: p });
    }

    if (search && String(search).trim() !== "") {
      const s = String(search).trim();
      conditions.push({
        $or: [
        { title: { $regex: s, $options: "i" } },
        { description: { $regex: s, $options: "i" } },
        ],
      });
    }

    const priceFilter = {};
    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (Number.isFinite(min) && min >= 0) priceFilter.$gte = min;
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (Number.isFinite(max) && max >= 0) priceFilter.$lte = max;
    }
    if (Object.keys(priceFilter).length > 0) conditions.push({ price: priceFilter });

    if (minBedrooms !== undefined && minBedrooms !== "") {
      const beds = Number(minBedrooms);
      if (Number.isFinite(beds) && beds >= 0) {
        conditions.push({ "residential.bedrooms": { $gte: beds } });
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;
    
    const sortField = sort === "price" ? "price" : "createdAt";
    const sortOrder = order === "asc" ? 1 : -1;
    const q = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [items, total] = await Promise.all([
      db.collection("listings")
        .find(q)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limitNum)
        .toArray(),
      db.collection("listings").countDocuments(q),
    ]);

    return res.json({
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
      items: items.map(l => formatListing(l, false)),
    });
  } catch (e) {
    console.error("Get listings error:", e);
    return err(res, 500, "Failed to fetch listings");
  }
});

// GET /api/listings/mine - User's own listings
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const rows = await db.collection("listings")
      .find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();
      
    return res.json(rows.map(l => formatListing(l, true)));
  } catch (e) {
    console.error("Get my listings error:", e);
    return err(res, 500, "Failed to fetch your listings");
  }
});

// GET /api/listings/:id - Get single listing
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res);
    if (!oid) return;

    const doc = await db.collection("listings").findOne({ _id: oid });
    if (!doc) return res.status(404).json({ error: "Listing not found" });

    const isOwner = req.user && req.user.id === doc.ownerId;
    const isAdmin = req.user && req.user.isAdmin;
    const soldCutoff = new Date(Date.now() - SOLD_LISTING_RETENTION_MS);
    const isPubliclyVisibleSold = doc.status === "sold" && doc.soldAt && new Date(doc.soldAt) >= soldCutoff;
    
    // Only show if approved OR user is owner/admin
    if (doc.status !== "approved" && !isPubliclyVisibleSold && !isOwner && !isAdmin) {
      return res.status(404).json({ error: "Listing not found" });
    }

    // Include sensitive data only for owner/admin
    const includeSensitive = isOwner || isAdmin;
    return res.json(formatListing(doc, includeSensitive));
    
  } catch (e) {
    console.error("Get listing error:", e);
    return err(res, 500, "Failed to fetch listing");
  }
});

// PATCH /api/listings/:id - Update listing
router.patch("/:id", requireAuth, uploadBoth.fields([
  { name: "images", maxCount: 10 },
  { name: "documents", maxCount: 5 }
]), async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res);
    if (!oid) return;

    const existing = await db.collection("listings").findOne({ _id: oid });
    if (!existing) return res.status(404).json({ error: "Listing not found" });
    
    const isAdmin = req.user.isAdmin;
    if (existing.ownerId !== req.user.id && !isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const updates = {};
    const body = req.body ?? {};

    // Parse and normalize multipart object-like fields.
    if (Object.prototype.hasOwnProperty.call(body, "location")) {
      body.location = parseStructuredField(body, "location");
    } else {
      const nestedLocation = collectNestedObject(body, "location");
      if (nestedLocation) body.location = nestedLocation;
    }

    if (Object.prototype.hasOwnProperty.call(body, "residential")) {
      body.residential = parseStructuredField(body, "residential");
    } else {
      const nestedResidential = collectNestedObject(body, "residential");
      if (nestedResidential) body.residential = nestedResidential;
    }

    if (Object.prototype.hasOwnProperty.call(body, "land")) {
      body.land = parseStructuredField(body, "land");
    } else {
      const nestedLand = collectNestedObject(body, "land");
      if (nestedLand) body.land = nestedLand;
    }

    // Basic fields
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.description !== undefined) {
      updates.description = body.description ? String(body.description).trim() : null;
    }
    if (body.price !== undefined) {
      const priceNum = Number(body.price);
      if (!Number.isFinite(priceNum) || priceNum < 0) {
        return err(res, 400, "Price must be a non-negative number");
      }
      updates.price = priceNum;
    }
    if (body.size !== undefined) {
      const sizeNum = Number(body.size);
      if (!Number.isFinite(sizeNum) || sizeNum < 0) {
        return err(res, 400, "Size must be a non-negative number");
      }
      updates.size = sizeNum;
    }
    if (body.category !== undefined) updates.category = String(body.category).trim();
    if (body.location !== undefined) updates.location = normalizeLocation(body.location);
    if (body.residential !== undefined) updates.residential = normalizeResidential(body.residential);
    if (body.land !== undefined) updates.land = normalizeLand(body.land);

    // Status changes (admin only, except for document updates)
    if (body.status !== undefined && isAdmin) {
      const st = String(body.status).toLowerCase().trim();
      if (STATUS.has(st)) {
        updates.status = st;
        if (st === "sold") {
          updates.soldAt = new Date();
        }
      }
    }

    // Handle new images
    const newImages = req.files?.images || [];
    if (newImages.length > 0) {
      const processedImages = processUploadedFiles(newImages, "images");
      updates.images = [...(existing.images || []), ...processedImages];
    }

    // Handle new documents
    const newDocs = req.files?.documents || [];
    if (newDocs.length > 0) {
      const processedDocs = processUploadedFiles(newDocs, "documents");
      updates.documents = [...(existing.documents || []), ...processedDocs];
      
      // Force re-approval if user added documents
      if (!isAdmin) {
        updates.status = "pending";
        updates.reapprovalReason = "documents_updated";
      }
    }

    if (Object.keys(updates).length === 0) {
      return err(res, 400, "No fields to update");
    }

    updates.updatedAt = new Date();

    await db.collection("listings").updateOne({ _id: oid }, { $set: updates });
    const updated = await db.collection("listings").findOne({ _id: oid });
    
    return res.json(formatListing(updated, true));
    
  } catch (e) {
    console.error("Update listing error:", e);
    return err(res, 400, e.message);
  }
});

// DELETE /api/listings/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res);
    if (!oid) return;

    const existing = await db.collection("listings").findOne({ _id: oid });
    if (!existing) return res.status(404).json({ error: "Listing not found" });
    
    const isAdmin = req.user.isAdmin;
    if (existing.ownerId !== req.user.id && !isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    // Delete associated files
    const filesToDelete = [
      ...(existing.images || []),
      ...(existing.documents || [])
    ];
    
    for (const file of filesToDelete) {
      try {
        if (fs.existsSync(file.filePath)) {
          fs.unlinkSync(file.filePath);
        }
      } catch (e) {
        console.warn("Failed to delete file:", file.filePath);
      }
    }

    await db.collection("listings").deleteOne({ _id: oid });
    return res.status(204).send();
    
  } catch (e) {
    console.error("Delete listing error:", e);
    return err(res, 500, "Failed to delete listing");
  }
});

// DELETE /api/listings/:id/images/:imageIndex - Remove specific image
router.delete("/:id/images/:imageIndex", requireAuth, async (req, res) => {
  try {
    const oid = parseObjectId(req.params.id, res);
    if (!oid) return;
    
    const imageIndex = parseInt(req.params.imageIndex);
    if (isNaN(imageIndex)) return err(res, 400, "Invalid image index");

    const existing = await db.collection("listings").findOne({ _id: oid });
    if (!existing) return res.status(404).json({ error: "Listing not found" });
    
    if (existing.ownerId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (!existing.images || imageIndex >= existing.images.length) {
      return err(res, 404, "Image not found");
    }

    // Check minimum images requirement
    if (existing.images.length <= 2) {
      return err(res, 400, "Cannot delete - minimum 2 images required");
    }

    const removedImage = existing.images[imageIndex];
    
    // Delete file from disk
    try {
      if (fs.existsSync(removedImage.filePath)) {
        fs.unlinkSync(removedImage.filePath);
      }
    } catch (e) {
      console.warn("Failed to delete image file:", removedImage.filePath);
    }

    // Remove from array
    existing.images.splice(imageIndex, 1);

    await db.collection("listings").updateOne(
      { _id: oid },
      { $set: { images: existing.images, updatedAt: new Date() } }
    );

    return res.json({ message: "Image removed", remainingImages: existing.images.length });
    
  } catch (e) {
    console.error("Delete image error:", e);
    return err(res, 500, "Failed to delete image");
  }
});

// Serve uploaded files statically
router.use("/uploads", (req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

export default router;