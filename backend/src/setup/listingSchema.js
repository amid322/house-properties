// src/setup/listingsSchema.js
import { db } from "../db.js";

export async function ensureListingsCollection() {
  const exists = await db.listCollections({ name: "listings" }).hasNext();

  if (!exists) {
    await db.createCollection("listings", {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: ["title", "price", "size", "category", "purpose", "ownerId", "status", "createdAt", "updatedAt"],
          properties: {
            title: { bsonType: "string", minLength: 1 },
            description: { bsonType: ["string", "null"] },
            price: { bsonType: ["double", "int", "long", "decimal"], minimum: 0 },
            size: { bsonType: ["double", "int", "long", "decimal"], minimum: 0 },
            category: { enum: ["residential", "land"] },
            purpose: { enum: ["sell", "rent"] },
            status: { enum: ["pending", "approved", "rejected", "sold"] },
            ownerId: { bsonType: "string" },
            location: {
              bsonType: ["object", "null"],
              properties: {
                addressText: { bsonType: ["string", "null"] },
                city: { bsonType: ["string", "null"] },
                subcity: { bsonType: ["string", "null"] },
                area: { bsonType: ["string", "null"] },
                latitude: { bsonType: ["double", "int", "long", "decimal", "null"] },
                longitude: { bsonType: ["double", "int", "long", "decimal", "null"] }
              }
            },
            residential: { bsonType: ["object", "null"] },
            land: { bsonType: ["object", "null"] },
            documents: {
              bsonType: ["array"],
              items: {
                bsonType: "object",
                required: ["documentType", "filePath"],
                properties: {
                  documentType: { bsonType: "string" },
                  filePath: { bsonType: "string" }
                }
              }
            },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" }
          }
        }
      }
    });
  }

  await db.collection("listings").createIndex({ status: 1, createdAt: -1 });
  await db.collection("listings").createIndex({ ownerId: 1, createdAt: -1 });
  await db.collection("listings").createIndex({ category: 1, purpose: 1 });
  await db.collection("listings").createIndex({ "location.city": 1 });
  await db.collection("listings").createIndex({ price: 1 });
}