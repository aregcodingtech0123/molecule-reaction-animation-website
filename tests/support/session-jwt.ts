import { createHmac } from "node:crypto";

/**
 * Test-only HS256 session tokens, signed by hand with node:crypto.
 *
 * Not signed with `jose` on purpose: under the unit project's jsdom environment jose's signing path fails a cross-realm
 * `Uint8Array` check ("payload must be an instance of Uint8Array"), while verifying (what the app does) works. The
 * app's real `verifyJwtToken` is what these tokens are checked by, so the tests still exercise the real verifier.
 */

/** The shared secret the tests give the BFF (>= 32 characters, as verify-jwt requires). Not a real secret. */
export const TEST_JWT_SECRET = "test-only-jwt-secret-0123456789-abcdefghij";

export interface TestTokenOptions {
  sub?: string;
  email?: string;
  /** Session generation claim; `null` omits it (such tokens are refused). */
  tv?: number | null;
  secret?: string;
  issuer?: string;
  audience?: string;
  /** Expiry as seconds from now; negative = already expired. */
  expiresInSeconds?: number;
  /** Algorithm named in the header (the signature is always HMAC-SHA256), to test algorithm pinning. */
  headerAlg?: string;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

export function signTestSessionToken(options: TestTokenOptions = {}): string {
  const {
    sub = "user-1",
    email = "user@example.test",
    tv = 0,
    secret = TEST_JWT_SECRET,
    issuer = "moleculestudio-auth-billing",
    audience = "moleculestudio-api",
    expiresInSeconds = 900,
    headerAlg = "HS256",
  } = options;
  const now = Math.floor(Date.now() / 1000);
  const payload: Record<string, unknown> = { sub, email, iss: issuer, aud: audience, iat: now, exp: now + expiresInSeconds };
  if (tv !== null) payload.tv = tv;
  const signingInput = `${b64url(JSON.stringify({ alg: headerAlg, typ: "JWT" }))}.${b64url(JSON.stringify(payload))}`;
  return `${signingInput}.${b64url(createHmac("sha256", secret).update(signingInput).digest())}`;
}
