import { ObjectId } from "mongodb";
import { verifyToken } from "../jwt.js";
import { db } from "../db.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }
  const token = header.slice("Bearer ".length).trim();
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
  if (!payload?.userId) {
    return res.status(401).json({ error: "Invalid token" });
  }
  let user;
  try {
    user = await db.collection("users").findOne({ _id: new ObjectId(payload.userId) });
  } catch {
    return res.status(401).json({ error: "Invalid token user id" });
  }
  if (!user) return res.status(401).json({ error: "User not found" });
  if (user.isSuspended) return res.status(403).json({ error: "Account suspended" });
  req.user = {
    id: user._id.toString(),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    isEmailVerified: !!user.isEmailVerified,
    isPhoneVerified: !!user.isPhoneVerified,
    isAdmin: !!user.isAdmin,
  };
  next();
}
export function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}
export function requirePhoneVerification(req, res, next) {
  if (!req.user?.isPhoneVerified) {
    return res.status(403).json({ 
      error: "Phone verification required",
      message: "Please verify your phone number before creating listings"
    });
  }
  next();
}