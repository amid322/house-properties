import jwt from "jsonwebtoken";

const SECRET = process.env.SESSION_SECRET;

export function signToken(payload) {
  if (!SECRET) {
    throw new Error("SESSION_SECRET is not set");
  }
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token) {
  if (!SECRET) {
    throw new Error("SESSION_SECRET is not set");
  }
  return jwt.verify(token, SECRET);
}