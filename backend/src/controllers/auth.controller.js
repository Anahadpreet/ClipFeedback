import { pool } from "../config/db.js";
import { hashPassword, verifyPassword, createToken } from "../services/auth.service.js";
import { getSignupValidationError, normalizeEmail } from "../services/auth-validation.service.js";

export async function signup(req, res) {
  try {
    const { email: rawEmail, password, name, role } = req.body || {};
    const email = normalizeEmail(rawEmail);
    const safeRole = role === "reviewer" ? "reviewer" : "editor";
    const validationError = getSignupValidationError({ email, password, name });
    if (validationError) return res.status(400).json({ error: validationError });

    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)
       RETURNING id, email, name, role, created_at`,
      [email, passwordHash, name || null, safeRole]
    );

    const user = result.rows[0];
    const token = createToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    console.error("[signup]", err);
    res.status(500).json({ error: "Failed to create account" });
  }
}

export async function login(req, res) {
  try {
    const { email: rawEmail, password } = req.body || {};
    const email = normalizeEmail(rawEmail);
    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rowCount === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = result.rows[0];
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = createToken(user);
    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      token,
    });
  } catch (err) {
    console.error("[login]", err);
    res.status(500).json({ error: "Failed to log in" });
  }
}

export async function me(req, res) {
  res.json({ user: req.user });
}
