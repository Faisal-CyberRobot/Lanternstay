/** The few Node crypto functions the services use. Output matches Node's. */
import { scrypt } from "@noble/hashes/scrypt.js";
import { sha256 } from "@noble/hashes/sha2.js";

class Bytes extends Uint8Array {
  toString(encoding?: string): string {
    if (encoding === "base64url") return btoa(String.fromCharCode(...this)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    return Array.from(this, (b) => b.toString(16).padStart(2, "0")).join("");
  }
}
(globalThis as unknown as { Buffer: unknown }).Buffer ??= { from: (hex: string) => new Bytes((hex.match(/../g) ?? []).map((h) => parseInt(h, 16))) };

export const randomBytes = (n: number) => crypto.getRandomValues(new Bytes(n));
export const scryptSync = (password: string, salt: Uint8Array, length: number) => new Bytes(scrypt(password, salt, { N: 16384, r: 8, p: 1, dkLen: length }));
export const timingSafeEqual = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.reduce((diff, x, i) => diff | (x ^ b[i]), 0) === 0;
export function randomInt(max: number) {
  const limit = Math.floor(2 ** 32 / max) * max, n = new Uint32Array(1);
  do crypto.getRandomValues(n); while (n[0] >= limit);
  return n[0] % max;
}
export const randomUUID = () => crypto.randomUUID();
export function createHash() {
  let input = "";
  const hash = { update: (s: string) => { input += s; return hash; }, digest: () => new Bytes(sha256(new TextEncoder().encode(input))).toString() };
  return hash;
}
