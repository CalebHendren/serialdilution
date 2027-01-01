/**
 * Copy just the files the site needs into _site/. The browser tests and
 * the Pages deployment both use that folder, so what is tested is what
 * is published.
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";

const root = new URL("../", import.meta.url);
const out = new URL("_site/", root);

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const name of ["index.html", "config.js", "LICENSE", "js", "styles", "fonts"]) {
  cpSync(new URL(name, root), new URL(name, out), { recursive: true });
}
