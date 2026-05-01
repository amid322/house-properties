import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { connectDb, db } from "./db.js";
import { verifyToken } from "./jwt.js";
import cors from "cors";

import authRouter from "./routes/auth.js";
import listingsRouter from "./routes/listings.js";
import favoritesRouter from "./routes/favorites.js";
import messagesRouter from "./routes/messages.js";
import reviewsRouter from "./routes/reviews.js";
import botRouter from "./routes/bot.js";
import adminRouter from "./routes/admin.js";
import paymentsRouter from "./routes/payments.js";
import complaintsRouter from "./routes/complaints.js";
import notificationsRouter from "./routes/notifications.js";
import { ObjectId } from "mongodb";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "..");
const UPLOADS_DIR = path.join(BACKEND_ROOT, "uploads");
dotenv.config({ path: path.join(BACKEND_ROOT, ".env") });

const app = express();

// CORS
app.use(cors());

// Static files
app.use("/uploads", express.static(UPLOADS_DIR));

// Create body parser instances (NOT applied globally)
const jsonParser = express.json({ limit: '50mb' });
const urlencodedParser = express.urlencoded({ limit: '50mb', extended: true });

// Health check (no body parser needed)
app.get("/api/health", (req, res) => res.json({ ok: true }));

// Routes that NEED JSON body parsing
app.use("/api/auth", jsonParser, urlencodedParser, authRouter);
app.use("/api/favorites", jsonParser, urlencodedParser, favoritesRouter);
app.use("/api/messages", jsonParser, urlencodedParser, messagesRouter);
app.use("/api/reviews", jsonParser, urlencodedParser, reviewsRouter);
app.use("/api/bot", jsonParser, urlencodedParser, botRouter);
app.use("/api/admin", jsonParser, urlencodedParser, adminRouter);
app.use("/api/payments", jsonParser, urlencodedParser, paymentsRouter);
app.use("/api/complaints", jsonParser, urlencodedParser, complaintsRouter);
app.use("/api/notifications", jsonParser, urlencodedParser, notificationsRouter);

// Listings route - NO body parser (Multer handles multipart)
app.use("/api/listings", listingsRouter);

// Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  path: "/api/socket.io",
  cors: { origin: "*" },
});

app.set('io', io);

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Unauthorized"));

  try {
    const payload = verifyToken(token);
    if (!payload?.userId) return next(new Error("Unauthorized"));
    socket.user = { id: payload.userId };
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", async (socket) => {
  socket.join(`user_${socket.user.id}`);
  try {
    const u = await db.collection("users").findOne({
      _id: new ObjectId(socket.user.id),
    });
    if (u?.isAdmin) socket.join("admin");
  } catch {
    /* keep user room only */
  }

  socket.on("join_conversation", (conversationId) => {
    if (!conversationId) return;
    socket.join(`conversation_${conversationId}`);
  });
  socket.on("join_listing", (listingId) => {
    if (!listingId) return;
    socket.join(`listing_${listingId}`);
  });

  socket.on("send_message", async (payload, ack) => {
    try {
      const { content, receiverId, listingId } = payload ?? {};
      if (!content || !receiverId || !listingId) {
        return ack?.({ ok: false, error: "content, receiverId, listingId are required" });
      }

      const listingOid = new (await import("mongodb")).ObjectId(listingId);
      const listing = await db.collection("listings").findOne({ _id: listingOid });
      if (!listing) return ack?.({ ok: false, error: "Listing not found" });
      if (receiverId === socket.user.id) {
        return ack?.({ ok: false, error: "Cannot message yourself" });
      }

      const doc = {
        content: String(content).trim(),
        senderId: socket.user.id,
        receiverId: String(receiverId),
        listingId: listingOid,
        sentAt: new Date(),
      };

      const result = await db.collection("messages").insertOne(doc);
      const inserted = await db.collection("messages").findOne({ _id: result.insertedId });

      const message = {
        id: inserted._id.toString(),
        content: inserted.content,
        senderId: inserted.senderId,
        receiverId: inserted.receiverId,
        listingId: inserted.listingId.toString(),
        sentAt: inserted.sentAt,
      };

      io.to(`listing_${message.listingId}`).emit("new_message", message);
      ack?.({ ok: true, message });
    } catch (e) {
      ack?.({ ok: false, error: "Failed to send message" });
    }
  });
});

const PORT = process.env.PORT || 5000;

async function main() {
  await connectDb();
  server.listen(PORT, () => {
    console.log(`Listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});