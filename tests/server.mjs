/**
 * Serves _site/ under /serialdilution/, the same sub-path GitHub Pages
 * uses, so that a root-relative URL fails here as it would in production.
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "/serialdilution/";
const ROOT = fileURLToPath(new URL("../_site/", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  const file = normalize(pathname.slice(BASE.length) || "index.html");
  try {
    if (!pathname.startsWith(BASE) || file.startsWith("..")) throw new Error("outside the site");
    const body = await readFile(join(ROOT, file));
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
