import "dotenv/config";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";

const configuredSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === "production" && !configuredSecret) {
  throw new Error("JWT_SECRET must be set in production");
}
if (configuredSecret && configuredSecret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

const JWT_SECRET = configuredSecret || randomBytes(32).toString("base64url");
if (!configuredSecret) {
  console.warn("[auth] JWT_SECRET is unset; using a temporary development secret");
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
}

export async function verifyPassword(plainPassword, hash) {
  return bcrypt.compare(plainPassword, hash);
}

export function createToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
