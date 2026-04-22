import { requireAuth } from "../middleware/auth.js";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { signToken } from "../jwt.js";
import { ObjectId } from "mongodb";
import { generateCode, sendSMS, isValidCode, canResend } from "../services/smsService.js";
import { sendVerificationEmail, generateEmailToken } from "../services/emailService.js";
import { notifyAdmins } from "../services/notificationService.js";

const router = Router();

// ============ REGISTRATION ============

// Step 1: Send verification email
router.post("/register/initiate", async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body ?? {};
    
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: "All fields required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    
    const existing = await db.collection("users").findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const existingPending = await db.collection("pending_registrations").findOne({ email: normalizedEmail });
    if (existingPending) {
      await db.collection("pending_registrations").deleteOne({ email: normalizedEmail });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const emailToken = generateEmailToken();
    const emailTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db.collection("pending_registrations").insertOne({
      email: normalizedEmail,
      passwordHash,
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      emailVerificationToken: emailToken,
      emailVerificationExpires: emailTokenExpires,
      createdAt: new Date(),
    });

    const previewUrl = await sendVerificationEmail(normalizedEmail, emailToken);
    
    res.json({ 
      message: "Verification email sent",
      email: normalizedEmail,
      previewUrl: previewUrl || null
    });
  } catch (error) {
    console.error("Register initiate error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Step 2: Verify email and create account
router.post("/register/verify", async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: "Token required" });
    }

    const pending = await db.collection("pending_registrations").findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() }
    });

    if (!pending) {
      return res.status(400).json({ error: "Invalid or expired token" });
    }

    const existing = await db.collection("users").findOne({ email: pending.email });
    if (existing) {
      await db.collection("pending_registrations").deleteOne({ _id: pending._id });
      return res.status(409).json({ error: "Email already registered" });
    }

    const result = await db.collection("users").insertOne({
      email: pending.email,
      passwordHash: pending.passwordHash,
      firstName: pending.firstName,
      lastName: pending.lastName,
      phone: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      isAdmin: false,
      createdAt: new Date(),
    });

    await db.collection("pending_registrations").deleteOne({ _id: pending._id });

    const authToken = signToken({ userId: result.insertedId.toString() });

    try {
      const io = req.app.get("io");
      await notifyAdmins(io, {
        type: "new_user",
        title: "New user registered",
        message: `${pending.email} (${pending.firstName} ${pending.lastName}) verified their email.`,
        data: { userId: result.insertedId.toString(), email: pending.email },
        priority: "low",
        emailAdmins: true,
      });
    } catch (e) {
      console.error("Admin new user notify error:", e);
    }

    res.json({
      success: true,
      token: authToken,
      user: { 
        id: result.insertedId.toString(), 
        email: pending.email,
        firstName: pending.firstName,
        lastName: pending.lastName,
        phone: null,
        isEmailVerified: true,
        isPhoneVerified: false,
        isAdmin: false 
      },
    });
  } catch (error) {
    console.error("Register verify error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// ============ LOGIN ============

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = await db.collection("users").findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken({ userId: user._id.toString() });

    res.json({
      token,
      user: { 
        id: user._id.toString(), 
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        isEmailVerified: !!user.isEmailVerified,
        isPhoneVerified: !!user.isPhoneVerified,
        isAdmin: !!user.isAdmin 
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// ============ CURRENT USER ============

router.get("/me", requireAuth, (req, res) => {
  res.json(req.user);
});

router.patch("/profile", requireAuth, async (req, res) => {
  try {
    const { firstName, lastName } = req.body ?? {};
    const updates = {};
    if (firstName !== undefined) {
      updates.firstName = String(firstName).trim() || req.user.firstName;
    }
    if (lastName !== undefined) {
      updates.lastName = String(lastName).trim() || req.user.lastName;
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "Provide firstName and/or lastName" });
    }
    updates.updatedAt = new Date();
    await db.collection("users").updateOne(
      { _id: new ObjectId(req.user.id) },
      { $set: updates }
    );
    const user = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
    return res.json({
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      isEmailVerified: !!user.isEmailVerified,
      isPhoneVerified: !!user.isPhoneVerified,
      isAdmin: !!user.isAdmin,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// ============ PHONE VERIFICATION ============

router.post("/verify/phone/initiate", requireAuth, async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: "Phone required" });
    }
    
    const cleanPhone = String(phone).trim();
    if (!/^\+251[0-9]{9}$/.test(cleanPhone)) {
      return res.status(400).json({ error: "Invalid phone format. Use +251XXXXXXXXX" });
    }

    const user = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
    
    if (user.phone === cleanPhone && user.isPhoneVerified) {
      return res.status(400).json({ error: "Already verified" });
    }

    const existing = await db.collection("users").findOne({ 
      phone: cleanPhone, 
      _id: { $ne: user._id } 
    });
    if (existing) {
      return res.status(409).json({ error: "Phone already in use" });
    }

    if (!canResend(user)) {
      return res.status(429).json({ error: "Wait 60 seconds before resending" });
    }

    const code = generateCode();
    await sendSMS(cleanPhone, code);

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { 
        phone: cleanPhone,
        phoneVerificationCode: code,
        phoneVerificationExpires: new Date(Date.now() + 600000),
        lastSMSSentAt: new Date()
      }}
    );

    res.json({ message: "Code sent", phone: cleanPhone });
  } catch (error) {
    console.error("Phone initiate error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/verify/phone/confirm", requireAuth, async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: "Code required" });
    }

    const user = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
    
    if (!isValidCode(user, String(code).trim())) {
      return res.status(400).json({ error: "Invalid or expired code" });
    }

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { 
        isPhoneVerified: true,
        phoneVerificationCode: null,
        phoneVerificationExpires: null
      }}
    );

    res.json({ message: "Phone verified" });
  } catch (error) {
    console.error("Phone confirm error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/verify/phone/resend", requireAuth, async (req, res) => {
  try {
    const user = await db.collection("users").findOne({ _id: new ObjectId(req.user.id) });
    
    if (!user.phone) {
      return res.status(400).json({ error: "No phone number" });
    }
    if (user.isPhoneVerified) {
      return res.status(400).json({ error: "Already verified" });
    }
    if (!canResend(user)) {
      return res.status(429).json({ error: "Wait 60 seconds" });
    }

    const code = generateCode();
    await sendSMS(user.phone, code);

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { 
        phoneVerificationCode: code,
        phoneVerificationExpires: new Date(Date.now() + 600000),
        lastSMSSentAt: new Date()
      }}
    );

    res.json({ message: "Code resent" });
  } catch (error) {
    console.error("Phone resend error:", error);
    res.status(500).json({ error: "Server error" });
  }
});
// ============ PASSWORD RESET ============

// Forgot Password - Send reset email
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    const user = await db.collection("users").findOne({ 
      email: String(email).toLowerCase().trim() 
    });
    
    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    const resetToken = generateEmailToken();
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { 
        passwordResetToken: resetToken,
        passwordResetExpires: resetExpires
      }}
    );

    const FRONTEND_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
    const resetLink = `${FRONTEND_URL}/reset-password?token=${resetToken}`;

    // Send reset email
    await sendVerificationEmail(user.email, resetToken, 'reset');

    res.json({ message: "Password reset email sent" });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Reset Password
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    
    if (!token || !password) {
      return res.status(400).json({ error: "Token and password required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const user = await db.collection("users").findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ error: "Invalid or expired reset token" });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { 
        passwordHash,
        passwordResetToken: null,
        passwordResetExpires: null,
        updatedAt: new Date()
      }}
    );

    res.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;