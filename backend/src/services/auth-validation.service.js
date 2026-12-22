export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function getSignupValidationError({ email, password, name }) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return "A valid email address is required";
  }
  if (typeof password !== "string" || password.length < 12) {
    return "Password must be at least 12 characters";
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return "Password must not exceed 72 UTF-8 bytes";
  }
  if (name !== undefined && name !== null && (typeof name !== "string" || name.length > 100)) {
    return "Name must be 100 characters or fewer";
  }
  return null;
}
