// Minimal static server for local preview: node tools/serve.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".css": "text/css" };
const port = Number(process.argv[2] || 4173);

createServer(async (req, res) => {
  const parts = decodeURIComponent(new URL(req.url, "http://x").pathname).split("/").filter(s => s && s !== "." && s !== "..");
  let p = parts.join("/");
  if (!p || req.url.split("?")[0].endsWith("/")) p += (p ? "/" : "") + "index.html";
  // never serve the plaintext data, the passphrase file or git internals
  if (["data-src", ".trip-passphrase", ".git", ".claude", ".agents"].includes(parts[0])) { res.writeHead(403).end("forbidden"); return; }
  try {
    const body = await readFile(join(root, p));
    res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch { res.writeHead(404).end("not found"); }
}).listen(port, () => console.log("http://localhost:" + port));
