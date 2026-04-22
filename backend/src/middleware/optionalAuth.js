import { ObjectId } from "mongodb";
import { verifyToken } from "../jwt.js";
import { db } from "../db.js";

export async function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next();
  }

  const token = header.slice("Bearer ".length).trim();

  try {
    const payload = verifyToken(token);
    const userId = payload.userId;
    if (!userId) return next();

    const user = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (user) {
      req.user = { id: user._id.toString(), email: user.email };
    }
  } catch {
    // invalid/expired token → anonymous
  }

  next();
}