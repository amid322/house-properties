import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { ensureListingsCollection } from "./setup/listingSchema.js";
import { ensureComplaintsCollection } from "./setup/complaintsSchema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "Missing DATABASE_URL. Ensure backend/.env exists and the backend process loads that file."
  );
}

const client = new MongoClient(databaseUrl);

export let db;

export async function connectDb() {
  await client.connect();
  db = client.db();
  await db.collection("users").createIndex({ email: 1 }, { unique: true });
  await db.collection("users").createIndex({ phone: 1 });
  await db.collection("users").createIndex({ phoneVerificationExpires: 1 }, { expireAfterSeconds: 0 });
  //await db.collection("users").createIndex({ phone: 1 }, { unique: true, sparse: true });

  await db.collection("favorites").createIndex({ userId: 1, listingId: 1 },{ unique: true });
  await db.collection("messages").createIndex({ listingId: 1, sentAt: 1 });
  await db.collection("messages").createIndex({ senderId: 1, sentAt: -1 });
  await db.collection("messages").createIndex({ receiverId: 1, sentAt: -1 });

  await db.collection("conversations").createIndex({ listingId: 1 });
  await db.collection("conversations").createIndex({ buyerId: 1, lastMessageAt: -1 });
  await db.collection("conversations").createIndex({ ownerId: 1, lastMessageAt: -1 });
  await db.collection("messages").createIndex({ conversationId: 1, sentAt: 1 });
  await db.collection("messages").createIndex({ type: 1 });
  
  await db.collection("reviews").createIndex({ listingId: 1, createdAt: -1 });
  await db.collection("reviews").createIndex({ listingId: 1, userId: 1 },{ unique: true });
  await db.collection("rag_chunks").createIndex({ source: 1, textHash: 1 }, { unique: true });
  await db.collection("bot_interactions").createIndex({ userId: 1, createdAt: -1 });
  await db.collection("bot_interactions").createIndex({ createdAt: -1 });
  await db.collection("pending_registrations").createIndex({ emailVerificationExpires: 1 }, { expireAfterSeconds: 0 });
  await db.collection("pending_registrations").createIndex({ email: 1 }, { unique: true });
  await db.collection("users").createIndex({ passwordResetExpires: 1 }, { expireAfterSeconds: 0 });

  await db.collection("notifications").createIndex({ userId: 1, createdAt: -1 });
  await db.collection("notifications").createIndex({ userId: 1, read: 1 });
  await db.collection("adminNotifications").createIndex({ createdAt: -1 });
  await db.collection("adminNotifications").createIndex({ read: 1 });

  await ensureListingsCollection();
  await ensureComplaintsCollection();

}
