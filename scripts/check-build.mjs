// After `next build`: fail if a page's client entry points at webpack module id 0.
// Next leaves such a module out of the client manifest, and the page then crashes in production
// with "Could not find the module … in the React Client Manifest". Renaming the file fixes it.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static/chunks/app";
const bad = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/^page-.*\.js$/.test(name) && /\.bind\(\w+,0\)/.test(readFileSync(p, "utf8"))) bad.push(p);
  }
};
try {
  walk(root);
} catch {
  console.error("check-build: no build output found; run `next build` first.");
  process.exit(1);
}
if (bad.length) {
  console.error("check-build: these pages load a client module with id 0, which Next drops from its manifest:");
  for (const p of bad) console.error(`  ${p}`);
  console.error("Rename the client component file the page imports (any new name changes its id), then build again.");
  process.exit(1);
}
console.log("check-build: ok");
