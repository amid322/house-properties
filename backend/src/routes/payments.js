import { Router } from "express";
import { ObjectId } from "mongodb";
import { db } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY;
const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || "http://localhost:3000";
const CHAPA_CHECKOUT_CAP = 10000;

function makeTxRef(prefix = "pp") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

// ✅ CHANGE 1: Added Chapa key validation middleware
function validateChapaKey(req, res, next) {
  if (!CHAPA_SECRET_KEY || CHAPA_SECRET_KEY === "") {
    return res.status(500).json({ error: "Payment system not configured" });
  }
  next();
}

// ✅ CHANGE 2: Added duplicate payment check
async function getExistingPendingPayment(userId, listingId, mode) {
  return await db.collection("payments").findOne({
    userId: userId,
    listingId: new ObjectId(listingId),
    mode: mode,
    status: "pending"
  });
}

async function finalizeListingAfterSuccessfulPayment(payment) {
  if (!payment || !payment.listingId) return;

  const update = { updatedAt: new Date() };
  if (payment.mode === "buy") {
    update.status = "sold";
    update.soldAt = new Date();
  } else if (payment.mode === "book") {
    update.status = "booked";
    update.bookedAt = new Date();
  } else {
    return;
  }

  await db.collection("listings").updateOne(
    { _id: payment.listingId },
    { $set: update }
  );
}

// POST /api/payments/initiate
router.post("/initiate", requireAuth, validateChapaKey, async (req, res) => {
  try {
    const { listingId, mode = "buy" } = req.body;
    
    if (!listingId) {
      return res.status(400).json({ error: "listingId is required" });
    }

    if (!["buy", "book"].includes(mode)) {
      return res.status(400).json({ error: "mode must be 'buy' or 'book'" });
    }

    // Get listing
    const listing = await db.collection("listings").findOne({ 
      _id: new ObjectId(listingId) 
    });
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    if (listing.status === "sold") {
      return res.status(400).json({ error: "This property has already been sold" });
    }
    if (listing.status === "booked") {
      return res.status(400).json({ error: "This property is already booked" });
    }
    // Calculate amount
    const fullPrice = Number(listing.price) || 0;
    const amount = mode === "buy" 
      ? fullPrice 
      : Math.max(1000, Math.round(fullPrice * 0.05));
    const checkoutAmount = Math.min(amount, CHAPA_CHECKOUT_CAP);

    if (amount <= 0) {
      return res.status(400).json({ error: "Invalid price" });
    }

    // ✅ CHANGE 3: Check for existing pending payment
    const existingPayment = await getExistingPendingPayment(req.user.id, listingId, mode);
    if (existingPayment && existingPayment.checkoutUrl) {
      return res.json({
        paymentId: existingPayment._id.toString(),
        tx_ref: existingPayment.txRef,
        amount: existingPayment.amount,
        checkoutAmount: existingPayment.checkoutAmount ?? Math.min(existingPayment.amount, CHAPA_CHECKOUT_CAP),
        checkout_url: existingPayment.checkoutUrl,
        existing: true
      });
    }

    // Get user info
    const user = await db.collection("users").findOne({ 
      _id: new ObjectId(req.user.id) 
    });
    const email = user?.email || "customer@example.com";
    const firstName = user?.firstName || "Customer";
    const lastName = user?.lastName || "";

    const tx_ref = makeTxRef(mode);

    // Create payment record
    const paymentDoc = {
      txRef: tx_ref,
      userId: req.user.id,
      listingId: listing._id,
      mode: mode,
      amount: amount,
      checkoutAmount: checkoutAmount,
      currency: "ETB",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const insertResult = await db.collection("payments").insertOne(paymentDoc);

    // Call Chapa API
    const chapaPayload = {
      amount: String(checkoutAmount),
      currency: "ETB",
      email: email,
      first_name: firstName,
      last_name: lastName,
      tx_ref: tx_ref,
      callback_url: `${BACKEND_BASE_URL}/api/payments/webhook`,
      customization: {
        title: "Property Payment",
        description: `${mode === "buy" ? "Purchase" : "Booking"} - ${listing.title}`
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
        { _id: insertResult.insertedId },
        { $set: { status: "failed", updatedAt: new Date() } }
      );
      return res.status(502).json({ 
        error: "Payment initialization failed", 
        details: chapaData.message || "Unknown error" 
      });
    }

    // Update payment with checkout URL
    await db.collection("payments").updateOne(
      { _id: insertResult.insertedId },
      { 
        $set: { 
          checkoutUrl: chapaData.data.checkout_url,
          updatedAt: new Date() 
        } 
      }
    );

    return res.json({
      paymentId: insertResult.insertedId.toString(),
      tx_ref: tx_ref,
      amount: amount,
      checkoutAmount: checkoutAmount,
      checkout_url: chapaData.data.checkout_url
    });

  } catch (error) {
    console.error("Payment initiation error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/verify/:tx_ref", requireAuth, validateChapaKey, async (req, res) => {
  try {
    const { tx_ref } = req.params;
    
    // Find payment
    const payment = await db.collection("payments").findOne({ txRef: tx_ref });
    if (!payment) {
      return res.status(404).json({ error: "Payment not found" });
    }

    // Verify ownership
    if (payment.userId !== req.user.id) {
      return res.status(403).json({ error: "Not your payment" });
    }

    // If already verified, return cached status
    if (payment.status !== "pending") {
      if (payment.status === "success") {
        await finalizeListingAfterSuccessfulPayment(payment);
      }
      return res.json({
        status: payment.status,
        amount: payment.amount,
        mode: payment.mode
      });
    }

    // Verify with Chapa
    const verifyResponse = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${tx_ref}`,
      {
        headers: { "Authorization": `Bearer ${CHAPA_SECRET_KEY}` }
      }
    );

    const verifyData = await verifyResponse.json();
    const isSuccess = verifyData.status === "success" && verifyData.data?.status === "success";
    
    const finalStatus = isSuccess ? "success" : "failed";

    // Update payment status
    await db.collection("payments").updateOne(
      { _id: payment._id },
      { 
        $set: { 
          status: finalStatus,
          updatedAt: new Date(),
          verifiedAt: new Date()
        } 
      }
    );

    if (finalStatus === "success") {
      await finalizeListingAfterSuccessfulPayment(payment);
    }

    return res.json({
      status: finalStatus,
      amount: payment.amount,
      mode: payment.mode
    });

  } catch (error) {
    console.error("Verification error:", error);
    return res.status(500).json({ error: "Verification failed" });
  }
});

router.post("/webhook", async (req, res) => {
  try {
    const { tx_ref, status } = req.body;
    
    if (tx_ref) {
      await db.collection("payments").updateOne(
        { txRef: tx_ref },
        { 
          $set: { 
            status: status === "success" ? "success" : "failed",
            updatedAt: new Date(),
            webhookReceived: true
          } 
        }
      );

        const payment = await db.collection("payments").findOne({ txRef: tx_ref });
        if (payment?.status === "success") {
          await finalizeListingAfterSuccessfulPayment(payment);
        }
    }
    
    // Always return 200 to Chapa
    res.status(200).send("OK");
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(200).send("OK");
  }
});

// GET /api/payments/history
router.get("/history", requireAuth, async (req, res) => {
  try {
    const payments = await db.collection("payments")
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    const history = payments.map(p => ({
      id: p._id.toString(),
      txRef: p.txRef,
      amount: p.amount,
      mode: p.mode,
      status: p.status,
      createdAt: p.createdAt
    }));

    return res.json(history);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch history" });
  }
});

export default router;