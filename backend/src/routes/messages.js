import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { notifyUser, notifyPaymentRequestToOwner } from "../services/notificationService.js";

const router = Router();

function parseObjectId(id, res, label = "id") {
  try {
    return new ObjectId(id);
  } catch {
    res.status(400).json({ error: `Invalid ${label}` });
    return null;
  }
}

function listingIdToString(listingId) {
  if (listingId == null) return "";
  if (typeof listingId === "string") return listingId;
  if (typeof listingId.toString === "function") return listingId.toString();
  return String(listingId);
}

function formatMessage(doc) {
  return {
    id: doc._id.toString(),
    content: doc.content,
    senderId: doc.senderId,
    receiverId: doc.receiverId,
    listingId: listingIdToString(doc.listingId),
    type: doc.type || "text",
    paymentRequest: doc.paymentRequest || null,
    sentAt: doc.sentAt,
    readAt: doc.readAt || null,
  };
}

function formatConversation(doc) {
  return {
    id: doc._id.toString(),
    listingId: listingIdToString(doc.listingId),
    listingTitle: doc.listingTitle,
    listingPrice: doc.listingPrice,
    buyerId: doc.buyerId,
    ownerId: doc.ownerId,
    lastMessageAt: doc.lastMessageAt,
    createdAt: doc.createdAt,
    status: doc.status || "active",
  };
}

function buildOtherUserMeta(conversation, listing, reqUserId) {
  const listingOwnerId = String(listing.ownerId);
  const buyerId = String(conversation.buyerId);
  const ownerId = String(conversation.ownerId);
  const otherUserId = reqUserId === buyerId ? ownerId : buyerId;
  return {
    id: otherUserId,
    isListingOwner: otherUserId === listingOwnerId,
    listingOwnerId,
    buyerId,
    ownerId,
    currentUserIsOwner: reqUserId === listingOwnerId,
  };
}

async function loadConversationThread(req, res, conversation, listing) {
  const messages = await db.collection("messages")
    .find({ conversationId: conversation._id.toString() })
    .sort({ sentAt: 1 })
    .toArray();

  await db.collection("messages").updateMany(
    {
      conversationId: conversation._id.toString(),
      receiverId: req.user.id,
      readAt: null
    },
    { $set: { readAt: new Date() } }
  );

  const meta = buildOtherUserMeta(conversation, listing, req.user.id);

  res.json({
    conversation: formatConversation(conversation),
    messages: messages.map(formatMessage),
    otherUser: {
      id: meta.id,
      isListingOwner: meta.isListingOwner,
    },
    listingOwnerId: meta.listingOwnerId,
    buyerId: meta.buyerId,
    ownerId: meta.ownerId,
    currentUserIsOwner: meta.currentUserIsOwner,
  });
}

// ============ CONVERSATION ROUTES ============

// GET /api/messages/conversations - Get all conversations for current user
router.get("/conversations", requireAuth, async (req, res) => {
  try {
    const conversations = await db.collection("conversations")
      .find({
        $or: [{ buyerId: req.user.id }, { ownerId: req.user.id }],
        status: "active"
      })
      .sort({ lastMessageAt: -1 })
      .toArray();

    // Get last message for each conversation
    const conversationsWithLastMessage = await Promise.all(
      conversations.map(async (conv) => {
        const lastMessage = await db.collection("messages")
          .find({ conversationId: conv._id.toString() })
          .sort({ sentAt: -1 })
          .limit(1)
          .toArray();
        
        return {
          ...formatConversation(conv),
          lastMessage: lastMessage[0] ? formatMessage(lastMessage[0]) : null,
        };
      })
    );

    res.json(conversationsWithLastMessage);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ error: "Failed to fetch conversations" });
  }
});

// GET /api/messages/conversation/:listingId - Get or create conversation
router.get("/conversation/:listingId", requireAuth, async (req, res) => {
  try {
    const listingOid = parseObjectId(req.params.listingId, res, "listingId");
    if (!listingOid) return;

    const listing = await db.collection("listings").findOne({ _id: listingOid });
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    const ownerId = listing.ownerId;
    const buyerId = req.user.id;

    if (ownerId === buyerId) {
      return res.status(400).json({ error: "Cannot message yourself" });
    }

    // Find or create conversation
    let conversation = await db.collection("conversations").findOne({
      listingId: listingOid,
      $or: [
        { buyerId, ownerId },
        { buyerId: ownerId, ownerId: buyerId }
      ]
    });

    if (!conversation) {
      const newConversation = {
        listingId: listingOid,
        listingTitle: listing.title,
        listingPrice: listing.price,
        buyerId,
        ownerId,
        status: "active",
        lastMessageAt: new Date(),
        createdAt: new Date(),
      };
      
      const result = await db.collection("conversations").insertOne(newConversation);
      conversation = await db.collection("conversations").findOne({ _id: result.insertedId });
    }

    await loadConversationThread(req, res, conversation, listing);
  } catch (error) {
    console.error("Get conversation error:", error);
    res.status(500).json({ error: "Failed to fetch conversation" });
  }
});

// GET /api/messages/by-conversation/:conversationId — open thread by Mongo conversation id (for /messages/:id URLs)
router.get("/by-conversation/:conversationId", requireAuth, async (req, res) => {
  try {
    const convOid = parseObjectId(req.params.conversationId, res, "conversationId");
    if (!convOid) return;

    const conversation = await db.collection("conversations").findOne({ _id: convOid });
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    if (conversation.buyerId !== req.user.id && conversation.ownerId !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const listing = await db.collection("listings").findOne({ _id: conversation.listingId });
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    await loadConversationThread(req, res, conversation, listing);
  } catch (error) {
    console.error("Get conversation by id error:", error);
    res.status(500).json({ error: "Failed to fetch conversation" });
  }
});

// GET /api/messages/partner/:userId?listingId= — safe profile for someone you message (not admin-only)
router.get("/partner/:userId", requireAuth, async (req, res) => {
  try {
    const partnerId = String(req.params.userId).trim();
    if (!partnerId || partnerId === req.user.id) {
      return res.status(400).json({ error: "Invalid user" });
    }

    const listingId = req.query.listingId;
    if (!listingId) {
      return res.status(400).json({ error: "listingId query is required" });
    }

    const listingOid = parseObjectId(String(listingId), res, "listingId");
    if (!listingOid) return;

    const listing = await db.collection("listings").findOne({ _id: listingOid });
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }

    const conversation = await db.collection("conversations").findOne({
      listingId: listingOid,
      buyerId: { $in: [req.user.id, partnerId] },
      ownerId: { $in: [req.user.id, partnerId] },
    });

    if (!conversation) {
      return res.status(403).json({ error: "No conversation with this user for this listing" });
    }

    let partner;
    try {
      partner = await db.collection("users").findOne({ _id: new ObjectId(partnerId) });
    } catch {
      return res.status(400).json({ error: "Invalid user id" });
    }

    if (!partner) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      id: partner._id.toString(),
      firstName: partner.firstName,
      lastName: partner.lastName,
      email: partner.email,
      phone: partner.phone || null,
      isPhoneVerified: !!partner.isPhoneVerified,
      isListingOwner: String(listing.ownerId) === partnerId,
    });
  } catch (error) {
    console.error("Partner profile error:", error);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

// ============ MESSAGE ROUTES ============

// GET /api/messages/:listingId - Legacy: Get messages for a listing
router.get("/:listingId", requireAuth, async (req, res) => {
  try {
    const listingOid = parseObjectId(req.params.listingId, res, "listingId");
    if (!listingOid) return;

    const conversation = await db.collection("conversations").findOne({
      listingId: listingOid,
      $or: [{ buyerId: req.user.id }, { ownerId: req.user.id }]
    });

    if (!conversation) {
      return res.json([]);
    }

    const rows = await db.collection("messages")
      .find({ conversationId: conversation._id.toString() })
      .sort({ sentAt: 1 })
      .toArray();

    return res.json(rows.map(formatMessage));
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// POST /api/messages - Send a message
router.post("/", requireAuth, async (req, res) => {
  try {
    const { content, receiverId, listingId, type = "text" } = req.body ?? {};
    
    if (!content || !receiverId || !listingId) {
      return res.status(400).json({ error: "content, receiverId, listingId are required" });
    }

    const listingOid = parseObjectId(listingId, res, "listingId");
    if (!listingOid) return;

    const listing = await db.collection("listings").findOne({ _id: listingOid });
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    if (receiverId === req.user.id) {
      return res.status(400).json({ error: "Cannot message yourself" });
    }

    // Find or create conversation
    let conversation = await db.collection("conversations").findOne({
      listingId: listingOid,
      $or: [
        { buyerId: req.user.id, ownerId: receiverId },
        { buyerId: receiverId, ownerId: req.user.id }
      ]
    });

    if (!conversation) {
      const newConversation = {
        listingId: listingOid,
        listingTitle: listing.title,
        listingPrice: listing.price,
        buyerId: req.user.id === listing.ownerId ? receiverId : req.user.id,
        ownerId: listing.ownerId,
        status: "active",
        lastMessageAt: new Date(),
        createdAt: new Date(),
      };
      
      const result = await db.collection("conversations").insertOne(newConversation);
      conversation = await db.collection("conversations").findOne({ _id: result.insertedId });
    }

    const doc = {
      conversationId: conversation._id.toString(),
      content: String(content).trim(),
      senderId: req.user.id,
      receiverId: String(receiverId),
      listingId: listingOid,
      type,
      sentAt: new Date(),
      readAt: null,
    };

    const result = await db.collection("messages").insertOne(doc);
    
    // Update conversation lastMessageAt
    await db.collection("conversations").updateOne(
      { _id: conversation._id },
      { $set: { lastMessageAt: new Date() } }
    );

    const inserted = await db.collection("messages").findOne({ _id: result.insertedId });

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${conversation._id.toString()}`).emit("new_message", formatMessage(inserted));
    }

    try {
      const senderName =
        [req.user.firstName, req.user.lastName].filter(Boolean).join(" ").trim() ||
        req.user.email ||
        "Someone";
      const preview = String(content).trim();
      await notifyUser(io, {
        userId: String(receiverId),
        type: "message",
        title: `New message about ${listing.title}`,
        message: `${senderName}: ${preview.slice(0, 140)}${preview.length > 140 ? "…" : ""}`,
        data: {
          listingId: listingOid.toString(),
          listingTitle: listing.title,
          senderId: req.user.id,
          senderName,
          conversationId: conversation._id.toString(),
          messageId: inserted._id.toString(),
        },
        channels: ["in_app", "email"],
      });
    } catch (e) {
      console.error("Message notification error:", e);
    }

    return res.status(201).json(formatMessage(inserted));
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
});

// ============ PAYMENT REQUEST ROUTES ============

// POST /api/messages/payment-request - Buyer requests to pay
router.post("/payment-request", requireAuth, async (req, res) => {
  try {
  const { listingId } = req.body ?? {};
    
    if (!listingId) {
      return res.status(400).json({ error: "listingId is required" });
    }

    const listingOid = parseObjectId(listingId, res, "listingId");
    if (!listingOid) return;

    const listing = await db.collection("listings").findOne({ _id: listingOid });
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    if (listing.ownerId === req.user.id) {
      return res.status(400).json({ error: "Cannot request payment for your own listing" });
    }

    // Find conversation
    const conversation = await db.collection("conversations").findOne({
      listingId: listingOid,
      buyerId: req.user.id,
      ownerId: listing.ownerId
    });

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    // Calculate amount
    const fullPrice = Number(listing.price) || 0;
    const mode = "buy";
    const amount = fullPrice;

    // Create payment request message
    const paymentRequest = {
      type: "payment_request",
      mode,
      amount,
      fullPrice,
      status: "pending",
      requestedBy: req.user.id,
      requestedAt: new Date(),
    };

    const doc = {
      conversationId: conversation._id.toString(),
      content: `💰 Payment Request: Full Purchase - ${amount.toLocaleString()} ETB`,
      senderId: req.user.id,
      receiverId: listing.ownerId,
      listingId: listingOid,
      type: "payment_request",
      paymentRequest,
      sentAt: new Date(),
      readAt: null,
    };

    const result = await db.collection("messages").insertOne(doc);
    
    await db.collection("conversations").updateOne(
      { _id: conversation._id },
      { $set: { lastMessageAt: new Date() } }
    );

    const inserted = await db.collection("messages").findOne({ _id: result.insertedId });

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${conversation._id.toString()}`).emit("payment_requested", formatMessage(inserted));
      io.to(`conversation_${conversation._id.toString()}`).emit("new_message", formatMessage(inserted));
    }

    try {
      const buyer = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
      const buyerName =
        [buyer?.firstName, buyer?.lastName].filter(Boolean).join(" ").trim() ||
        buyer?.email ||
        "Buyer";
      await notifyPaymentRequestToOwner(io, {
        ownerId: String(listing.ownerId),
        buyerName,
        listingTitle: listing.title,
        listingId: listingOid.toString(),
        conversationId: conversation._id.toString(),
        amount,
        mode,
        messageId: inserted._id.toString(),
        senderId: req.user.id,
      });
    } catch (e) {
      console.error("Payment request notification error:", e);
    }

    return res.status(201).json(formatMessage(inserted));
  } catch (error) {
    console.error("Payment request error:", error);
    res.status(500).json({ error: "Failed to create payment request" });
  }
});

// POST /api/messages/payment-request/:messageId/accept - Owner accepts payment request
router.post("/payment-request/:messageId/accept", requireAuth, async (req, res) => {
  try {
    const messageOid = parseObjectId(req.params.messageId, res, "messageId");
    if (!messageOid) return;

    const message = await db.collection("messages").findOne({ _id: messageOid });
    if (!message) return res.status(404).json({ error: "Payment request not found" });

    if (message.type !== "payment_request") {
      return res.status(400).json({ error: "Not a payment request" });
    }

    const listing = await db.collection("listings").findOne({ _id: message.listingId });
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    if (listing.ownerId !== req.user.id) {
      return res.status(403).json({ error: "Only the owner can accept payment requests" });
    }

    // Create Chapa payment
    const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY;
    const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || "http://localhost:3000";

    const tx_ref = `msg-${messageOid}-${Date.now()}`;
    const paymentMode = message.paymentRequest.mode;
    const amount = message.paymentRequest.amount;
    const checkoutAmount = Math.min(Number(amount) || 0, 10000);

    // Get buyer info
    const buyer = await db.collection("users").findOne({ _id: new ObjectId(message.senderId) });

    // Create payment record
    const paymentDoc = {
      txRef: tx_ref,
      userId: message.senderId,
      listingId: message.listingId,
      mode: paymentMode,
      amount: amount,
      checkoutAmount: checkoutAmount,
      currency: "ETB",
      status: "pending",
      messageId: messageOid,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection("payments").insertOne(paymentDoc);

    // Call Chapa API
    const chapaPayload = {
      amount: String(checkoutAmount),
      currency: "ETB",
      email: buyer?.email || "customer@example.com",
      first_name: buyer?.firstName || "Customer",
      last_name: buyer?.lastName || "",
      tx_ref: tx_ref,
      callback_url: `${BACKEND_BASE_URL}/api/payments/webhook`,
      customization: {
        title: "Property Payment",
        description: `Purchase - ${listing.title}`
      }
    };

    const chapaResponse = await fetch("https://api.chapa.co/v1/transaction/initialize", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${CHAPA_SECRET_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(chapaPayload)
    });

    const chapaData = await chapaResponse.json();

    if (!chapaResponse.ok || chapaData.status !== "success") {
      await db.collection("payments").updateOne(
        { txRef: tx_ref },
        { $set: { status: "failed", updatedAt: new Date() } }
      );
      throw new Error(chapaData.message || "Payment initialization failed");
    }

    // Update payment with checkout URL
    await db.collection("payments").updateOne(
      { txRef: tx_ref },
      { $set: { checkoutUrl: chapaData.data.checkout_url, updatedAt: new Date() } }
    );

    // Update message
    await db.collection("messages").updateOne(
      { _id: messageOid },
      { 
        $set: { 
          "paymentRequest.status": "accepted",
          "paymentRequest.acceptedAt": new Date(),
          "paymentRequest.checkoutUrl": chapaData.data.checkout_url,
          "paymentRequest.txRef": tx_ref,
          "paymentRequest.checkoutAmount": checkoutAmount
        } 
      }
    );

    // Send payment card message
    const paymentCardMessage = {
      conversationId: message.conversationId,
      content: `💳 Payment Ready: Purchase - ${checkoutAmount.toLocaleString()} ETB`,
      senderId: req.user.id,
      receiverId: message.senderId,
      listingId: message.listingId,
      type: "payment_card",
      paymentRequest: {
        ...message.paymentRequest,
        status: "accepted",
        acceptedAt: new Date(),
        checkoutUrl: chapaData.data.checkout_url,
        txRef: tx_ref,
        checkoutAmount
      },
      sentAt: new Date(),
      readAt: null,
    };

    const cardResult = await db.collection("messages").insertOne(paymentCardMessage);
    const insertedCard = await db.collection("messages").findOne({ _id: cardResult.insertedId });

    // Emit socket events
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${message.conversationId}`).emit("payment_accepted", formatMessage(insertedCard));
      io.to(`conversation_${message.conversationId}`).emit("new_message", formatMessage(insertedCard));
    }

    const updatedMessage = await db.collection("messages").findOne({ _id: messageOid });

    return res.json({
      message: "Payment request accepted",
      paymentRequest: formatMessage(updatedMessage),
      paymentCard: formatMessage(insertedCard),
      checkoutUrl: chapaData.data.checkout_url
    });
  } catch (error) {
    console.error("Accept payment request error:", error);
    res.status(500).json({ error: error.message || "Failed to accept payment request" });
  }
});

// POST /api/messages/payment-request/:messageId/reject - Owner rejects payment request
router.post("/payment-request/:messageId/reject", requireAuth, async (req, res) => {
  try {
    const messageOid = parseObjectId(req.params.messageId, res, "messageId");
    if (!messageOid) return;

    const message = await db.collection("messages").findOne({ _id: messageOid });
    if (!message) return res.status(404).json({ error: "Payment request not found" });

    if (message.type !== "payment_request") {
      return res.status(400).json({ error: "Not a payment request" });
    }

    const listing = await db.collection("listings").findOne({ _id: message.listingId });
    if (listing.ownerId !== req.user.id) {
      return res.status(403).json({ error: "Only the owner can reject payment requests" });
    }

    await db.collection("messages").updateOne(
      { _id: messageOid },
      { 
        $set: { 
          "paymentRequest.status": "rejected",
          "paymentRequest.rejectedAt": new Date()
        } 
      }
    );

    // Send rejection message
    const rejectionMessage = {
      conversationId: message.conversationId,
      content: `❌ Payment request was declined`,
      senderId: req.user.id,
      receiverId: message.senderId,
      listingId: message.listingId,
      type: "system",
      sentAt: new Date(),
      readAt: null,
    };

    const result = await db.collection("messages").insertOne(rejectionMessage);
    const inserted = await db.collection("messages").findOne({ _id: result.insertedId });

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${message.conversationId}`).emit("payment_rejected", formatMessage(inserted));
      io.to(`conversation_${message.conversationId}`).emit("new_message", formatMessage(inserted));
    }

    return res.json({ message: "Payment request rejected" });
  } catch (error) {
    console.error("Reject payment request error:", error);
    res.status(500).json({ error: "Failed to reject payment request" });
  }
});


export default router;