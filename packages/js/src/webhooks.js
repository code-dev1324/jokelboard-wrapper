/**
 * Verifies an `X-Jokelboard-Signature` header against the exact bytes received.
 * @param {string} secret
 * @param {string} signatureHeader
 * @param {string|Uint8Array} rawBody
 * @param {number} [toleranceSeconds]
 * @returns {Promise<boolean>}
 */
async function verifyWebhookSignature(secret, signatureHeader, rawBody, toleranceSeconds = 300) {
  const match = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(signatureHeader ?? "");
  if (!secret || !match) return false;
  const [, t, v1] = match;
  if (Math.abs(Date.now() / 1e3 - Number(t)) > toleranceSeconds) return false;
  const encoder = new TextEncoder();
  const prefix = encoder.encode(`${t}.`);
  const body = typeof rawBody === "string" ? encoder.encode(rawBody) : rawBody;
  const signed = new Uint8Array(prefix.length + body.length);
  signed.set(prefix);
  signed.set(body, prefix.length);
  const signature = new Uint8Array(v1.match(/../g).map((h) => parseInt(h, 16)));
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  return globalThis.crypto.subtle.verify("HMAC", key, signature, signed);
}
export {
  verifyWebhookSignature
};
