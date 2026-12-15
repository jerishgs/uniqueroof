import { SignJWT, jwtVerify } from "jose";

// Short-lived grant issued after a correct project password. Bound to one slug.
const TTL = 60 * 30;

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return new TextEncoder().encode(s + ":viewer");
}

export const grantCookieName = (slug: string) => `ur_grant_${slug.replace(/[^a-z0-9-]/g, "")}`;

export function issueGrant(slug: string): Promise<string> {
  return new SignJWT({ slug, scope: "view" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TTL}s`)
    .sign(secret());
}

export async function verifyGrant(token: string | undefined, slug: string): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.slug === slug && payload.scope === "view";
  } catch {
    return false;
  }
}

export const GRANT_TTL = TTL;
