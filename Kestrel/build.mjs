// Bundles src/ into Kestrel/Web and refreshes the offline worker's file list and cache version.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = path.dirname(fileURLToPath(import.meta.url));
const web = path.join(root, "Kestrel", "Web");

const options = {
  absWorkingDir: root,
  bundle: true,
  charset: "ascii",
  define: { "process.env.NODE_ENV": '"production"' },
  entryPoints: { device: "src/app.jsx", "device-css": "src/styles/index.css" },
  external: ["./fonts/*", "./*.webp"],
  jsx: "automatic",
  format: "iife",
  legalComments: "eof",
  logLevel: "info",
  metafile: true,
  minify: true,
  outdir: web,
  target: ["safari16.4"],
  write: false,
};

// The worker precaches every asset by name. Any changed byte gets a new cache version,
// otherwise installed copies would keep serving the previous build.
async function refreshWorker() {
  const files = (await readdir(web, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(web, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    // _headers and _redirects configure Cloudflare, which doesn't serve them as files.
    .filter((name) => name !== "offline-worker.js" && !name.endsWith(".txt") && !name.startsWith("_"))
    .sort();
  const hash = createHash("sha256");
  for (const name of files) hash.update(name).update(await readFile(path.join(web, name)));
  const workerPath = path.join(web, "offline-worker.js");
  const worker = (await readFile(workerPath, "utf8"))
    .replace(/^const version = .*$/m, `const version = "kestrel-local-${hash.digest("hex").slice(0, 16)}";`)
    .replace(/^const list = .*$/m, `const list = ${JSON.stringify(files)};`);
  await writeFile(workerPath, worker);
}

const emit = {
  name: "emit",
  setup(build) {
    build.onEnd(async (result) => {
      if (result.errors.length) return;
      for (const file of result.outputFiles) {
        const name = path.basename(file.path) === "device-css.css" ? "device.css" : path.basename(file.path);
        await writeFile(path.join(web, name), file.contents);
      }
      await refreshWorker();
      console.log("Built Kestrel/Web at", new Date().toLocaleTimeString());
    });
  },
};

const context = await esbuild.context({ ...options, plugins: [emit] });
if (process.argv.includes("--watch")) await context.watch();
else {
  await context.rebuild();
  await context.dispose();
}
