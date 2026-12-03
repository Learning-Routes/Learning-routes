import { base64url, hmacKey, hmacOf } from "../security/hmac";

// The per-address sign-in limit's key (Platform STEP 2 review, owner's answer 4): an
// HMAC of the lower-cased address with the auth secret, so the rate-limit table
// holds no address in plain text. user.erase computes the same key to remove it.

export async function emailRateKey(secret: string, email: string): Promise<string> {
  const mac = await hmacOf(await hmacKey(secret), email.toLowerCase());
  return `magic-link-email:${base64url(mac)}`;
}
