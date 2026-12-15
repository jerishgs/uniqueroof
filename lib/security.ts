import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { HttpError } from "./errors.ts";

const SLUG_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** Non-guessable public slug, e.g. "kwality-coil-k7m4x2c9". */
export function makeSlug(base: string): string {
  const prefix =
    base
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "project";
  const bytes = randomBytes(8);
  let suffix = "";
  for (const b of bytes) suffix += SLUG_ALPHABET[b % SLUG_ALPHABET.length];
  return `${prefix}-${suffix}`;
}

/** Opaque object key in Blob storage; never derived from user input. */
export function makeStorageKey(): string {
  return `models/${randomBytes(24).toString("hex")}.html`;
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

export function assertStrongPassword(pw: string): void {
  if (pw.length < 12) throw new HttpError(400, "Password must be at least 12 characters");
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) {
    throw new HttpError(400, "Password must include upper, lower and a digit");
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
