import { db } from "../db.js";

export async function ensureComplaintsCollection() {
  const exists = await db.listCollections({ name: "complaints" }).hasNext();

  if (!exists) {
    await db.createCollection("complaints", {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: ["userId", "listingId", "type", "description", "status", "createdAt"],
          properties: {
            userId: { bsonType: "string" },
            userEmail: { bsonType: ["string", "null"] },
            listingId: { bsonType: "objectId" },
            listingTitle: { bsonType: "string" },
            ownerId: { bsonType: "string" },
            ownerEmail: { bsonType: ["string", "null"] },
            type: { 
              enum: [
                "listing_inaccurate",
                "owner_misconduct",
                "scam_suspicion",
                "inappropriate_content",
                "payment_issue",
                "other"
              ] 
            },
            description: { bsonType: "string", minLength: 10 },
            status: { 
              enum: ["open", "in_progress", "resolved", "dismissed"] 
            },
            adminNotes: { bsonType: ["string", "null"] },
            resolution: { bsonType: ["string", "null"] },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" },
            resolvedAt: { bsonType: ["date", "null"] }
          }
        }
      }
    });
  }
}