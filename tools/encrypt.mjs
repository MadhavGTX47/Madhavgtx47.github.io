// Encrypts data-src/trip.json into data/trip.enc.json.
//
//   node tools/encrypt.mjs            encrypt
//   node tools/encrypt.mjs --check    decrypt the output again and compare
//   node tools/encrypt.mjs --decrypt  rebuild data-src/trip.json from the encrypted file
//                                     (for a fresh checkout; will not overwrite an existing file)
//
// The passphrase comes from the TRIP_PASSPHRASE environment variable, or from a
// one-line file named .trip-passphrase in the repo root. Both the plaintext data
// and that file are gitignored; only the encrypted file is ever committed.
//
// Format (the website and the Android app read the same file):
//   key  = PBKDF2-HMAC-SHA256(passphrase, salt, iterations) -> 256 bits
//   data = AES-256-GCM(key, iv, utf8(json)); the 16-byte tag is appended to ct
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { webcrypto as crypto } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(root, "data-src", "trip.json");
const OUT = join(root, "data", "trip.enc.json");
const PASS_FILE = join(root, ".trip-passphrase");
const ITERATIONS = 600000;

function passphrase() {
  const p = process.env.TRIP_PASSPHRASE || (existsSync(PASS_FILE) ? readFileSync(PASS_FILE, "utf8").trim() : "");
  if (!p) {
    console.error("No passphrase. Put it on one line in .trip-passphrase, or set TRIP_PASSPHRASE.");
    process.exit(1);
  }
  if (p.length < 16) console.warn("Warning: passphrase is short. Use five or more random words.");
  return p;
}

async function deriveKey(pass, salt, iterations) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
const b64 = buf => Buffer.from(buf).toString("base64");
const unb64 = s => new Uint8Array(Buffer.from(s, "base64"));

async function encrypt() {
  const plain = readFileSync(SRC, "utf8");
  const json = JSON.parse(plain); // fail early on broken JSON
  json.meta.updated = new Date().toISOString();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase(), salt, ITERATIONS);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(json)));
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ v: 1, kdf: "PBKDF2-SHA256", iter: ITERATIONS, alg: "AES-256-GCM", salt: b64(salt), iv: b64(iv), updated: json.meta.updated, ct: b64(ct) }));
  console.log(`Encrypted ${plain.length} bytes -> data/trip.enc.json (updated ${json.meta.updated})`);
}

async function check() {
  const env = JSON.parse(readFileSync(OUT, "utf8"));
  const key = await deriveKey(passphrase(), unb64(env.salt), env.iter);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(env.iv) }, key, unb64(env.ct));
  const back = JSON.parse(new TextDecoder().decode(pt));
  const src = JSON.parse(readFileSync(SRC, "utf8"));
  back.meta.updated = src.meta.updated = "";
  const same = JSON.stringify(back) === JSON.stringify(src);
  console.log(same ? "Check passed: decrypts back to the source data." : "Check FAILED: decrypted data differs from the source.");
  if (!same) process.exit(1);
}

async function decrypt() {
  if (existsSync(SRC)) { console.error("data-src/trip.json already exists; not overwriting it."); process.exit(1); }
  const env = JSON.parse(readFileSync(OUT, "utf8"));
  const key = await deriveKey(passphrase(), unb64(env.salt), env.iter);
  let pt;
  try { pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(env.iv) }, key, unb64(env.ct)); }
  catch { console.error("Could not decrypt: wrong passphrase."); process.exit(1); }
  mkdirSync(dirname(SRC), { recursive: true });
  writeFileSync(SRC, JSON.stringify(JSON.parse(new TextDecoder().decode(pt)), null, 2));
  console.log("Wrote data-src/trip.json (gitignored). Edit it, then run encrypt and --check.");
}

const arg = process.argv;
await (arg.includes("--check") ? check() : arg.includes("--decrypt") ? decrypt() : encrypt());
