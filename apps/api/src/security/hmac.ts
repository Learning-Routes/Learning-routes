// The two things every signature here needs: an HMAC-SHA-256 key from a secret, and bytes written
// as base64url without padding.

const ENCODER = new TextEncoder();

export const hmacKey = (secret: string) =>
  crypto.subtle.importKey("raw", ENCODER.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);

/** The HMAC of a text under a key from hmacKey. */
export const hmacOf = async (key: CryptoKey, text: string) =>
  new Uint8Array(await crypto.subtle.sign("HMAC", key, ENCODER.encode(text)));

export const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
