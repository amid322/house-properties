import { ObjectId } from "mongodb";
import { db } from "../db.js";
import nodemailer from "nodemailer";

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const FRONTEND_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";

let transporter;
function getTransporter() {
  if (!EMAIL_USER || !EMAIL_PASS) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    });
  }
  return transporter;
}

export function formatUserNotification(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    type: doc.type,
    title: doc.title,
    message: doc.message,
    data: doc.data || {},
    channels: doc.channels || ["in_app"],
    read: !!doc.read,
    readAt: doc.readAt || null,
    sentAt: doc.sentAt || null,
    createdAt: doc.createdAt,
  };
}

export function formatAdminNotification(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    data: doc.data || {},
    priority: doc.priority || "medium",
    read: !!doc.read,
    readBy: doc.readBy || null,
    readAt: doc.readAt || null,
    createdAt: doc.createdAt,
  };
}

async function emailUser(to, subject, text) {
  const t = getTransporter();
  if (!t || !to) return;
  try {
    await t.sendMail({
      from: `"HawassaHomes" <${EMAIL_USER}>`,
      to,
      subject,
      text,
      html: `<p>${String(text).replace(/\n/g, "<br/>")}</p>`,
    });
  } catch (e) {
    console.error("notify email user error:", e.message);
  }
}

async function emailAdmins(subject, text) {
  const t = getTransporter();
  if (!t) return;
  const admins = await db
    .collection("users")
    .find({ isAdmin: true })
    .project({ email: 1 })
    .toArray();
  const emails = [...new Set(admins.map((a) => a.email).filter(Boolean))];
  for (const to of emails) {
    try {
      await t.sendMail({
        from: `"HawassaHomes Admin" <${EMAIL_USER}>`,
        to,
        subject,
        text,
        html: `<p>${String(text).replace(/\n/g, "<br/>")}</p>`,
      });
    } catch (e) {
      console.error("notify email admin error:", e.message);
    }
  }
}

/**
 * @param {import('socket.io').Server | null} io
 * @param {object} opts
 */
export async function notifyUser(io, opts) {
  const {
    userId,
    type,
    title,
    message,
    data = {},
    channels = ["in_app"],
  } = opts;

  if (!userId) return null;

  const now = new Date();
  const doc = {
    userId: String(userId),
    type,
    title,
    message,
    data,
    channels,
    read: false,
    readAt: null,
    sentAt: null,
    createdAt: now,
  };

  const result = await db.collection("notifications").insertOne(doc);
  const inserted = await db.collection("notifications").findOne({
    _id: result.insertedId,
  });
  const formatted = formatUserNotification(inserted);

  if (io) {
    io.to(`user_${userId}`).emit("notification", formatted);
  }

  if (channels.includes("email")) {
    const user = await db.collection("users").findOne({
      _id: new ObjectId(String(userId)),
    });
    if (user?.email) {
      await emailUser(user.email, title, message);
      await db.collection("notifications").updateOne(
        { _id: result.insertedId },
        { $set: { sentAt: new Date() } }
      );
    }
  }

  return formatted;
}

/**
 * SMS for payment / urgent — uses TextBee if configured.
 */
export async function sendTransactionalSms(phone, body) {
  if (!phone || !process.env.TEXTBEE_API_KEY || !process.env.TEXTBEE_DEVICE_ID) {
    console.warn("SMS skipped: missing phone or TextBee config");
    return false;
  }
  try {
    const axios = (await import("axios")).default;
    await axios.post(
      `https://api.textbee.dev/api/v1/gateway/devices/${process.env.TEXTBEE_DEVICE_ID}/send-sms`,
      { recipients: [phone], message: body },
      { headers: { "x-api-key": process.env.TEXTBEE_API_KEY } }
    );
    return true;
  } catch (e) {
    console.error("Transactional SMS error:", e.message);
    return false;
  }
}

/**
 * In-app + optional SMS for payment request (owner notified).
 */
export async function notifyPaymentRequestToOwner(io, {
  ownerId,
  buyerName,
  listingTitle,
  listingId,
  conversationId,
  amount,
  mode,
  messageId,
  senderId,
}) {
  const title = "Payment request";
  const message = `${buyerName || "A buyer"} requested ${mode === "buy" ? "full purchase" : "a booking"} for "${listingTitle}". Amount: ${Number(amount).toLocaleString()} ETB.`;

  const n = await notifyUser(io, {
    userId: ownerId,
    type: "payment_request",
    title,
    message,
    data: {
      listingId: String(listingId),
      listingTitle,
      conversationId: conversationId ? String(conversationId) : undefined,
      paymentRequestId: messageId ? String(messageId) : undefined,
      senderId: senderId ? String(senderId) : undefined,
      senderName: buyerName || undefined,
    },
    channels: ["in_app", "email"],
  });

  const owner = await db.collection("users").findOne({
    _id: new ObjectId(String(ownerId)),
  });
  if (owner?.phone && owner.isPhoneVerified) {
    const smsBody = `HawassaHomes: ${message} Open: ${FRONTEND_URL}/messages`;
    const ok = await sendTransactionalSms(owner.phone, smsBody);
    if (ok && n?.id) {
      await db.collection("notifications").updateOne(
        { _id: new ObjectId(n.id) },
        { $set: { sentAt: new Date(), channels: ["in_app", "sms"] } }
      );
    }
  }

  return n;
}

/**
 * @param {import('socket.io').Server | null} io
 */
export async function notifyAdmins(io, opts) {
  const {
    type,
    title,
    message,
    data = {},
    priority = "medium",
    emailAdmins = true,
  } = opts;

  const now = new Date();
  const doc = {
    type,
    title,
    message,
    data,
    priority,
    read: false,
    readBy: null,
    readAt: null,
    createdAt: now,
  };

  const result = await db.collection("adminNotifications").insertOne(doc);
  const inserted = await db.collection("adminNotifications").findOne({
    _id: result.insertedId,
  });
  const formatted = formatAdminNotification(inserted);

  if (io) {
    io.to("admin").emit("admin_notification", formatted);
  }

  if (emailAdmins) {
    await emailAdmins(`[Admin] ${title}`, `${message}\n\n${FRONTEND_URL}/admin`);
  }

  return formatted;
}
