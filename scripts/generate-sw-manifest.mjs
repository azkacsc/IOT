import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(process.cwd(), "out");
const SW_FILE = path.join(OUT_DIR, "sw.js");
const MANIFEST_FILE = path.join(OUT_DIR, "sw-manifest.json");
const SKIP_FILES = new Set(["sw.js", "sw-manifest.json"]);

async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function publicUrls(relativePath) {
  const url = `/${toPosix(relativePath)}`;

  if (relativePath === "index.html") return ["/", "/index.html"];
  if (relativePath === "controller.html") {
    return ["/controller", "/controller.html"];
  }
  if (relativePath === "404.html") return ["/404.html"];

  if (relativePath.endsWith(".html")) {
    return [url, url.slice(0, -".html".length)];
  }

  return [url];
}

async function main() {
  try {
    await fs.access(OUT_DIR);
  } catch {
    console.error("[sw-manifest] Folder out/ tidak ditemukan. Jalankan `next build` dahulu.");
    process.exitCode = 1;
    return;
  }

  const absoluteFiles = await walk(OUT_DIR);
  const entries = [];

  for (const absolutePath of absoluteFiles) {
    const relativePath = toPosix(path.relative(OUT_DIR, absolutePath));
    if (SKIP_FILES.has(relativePath)) continue;
    if (relativePath.endsWith(".map")) continue;
    if (relativePath.includes(".DS_Store")) continue;

    const stat = await fs.stat(absolutePath);
    entries.push({
      relativePath,
      size: stat.size,
      mtime: Math.round(stat.mtimeMs),
    });
  }

  entries.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

  const version = createHash("sha1")
    .update(
      entries
        .map((entry) => `${entry.relativePath}:${entry.size}:${entry.mtime}`)
        .join("\n"),
    )
    .digest("hex")
    .slice(0, 12);

  const files = Array.from(
    new Set(entries.flatMap((entry) => publicUrls(entry.relativePath))),
  ).sort();

  const manifest = {
    version,
    generatedAt: new Date().toISOString(),
    count: files.length,
    files,
  };

  await fs.writeFile(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  const template = await fs.readFile(SW_FILE, "utf8");
  if (!template.includes("__BUILD_VERSION__")) {
    throw new Error(
      "[sw-manifest] Placeholder __BUILD_VERSION__ tidak ditemukan di out/sw.js.",
    );
  }

  const sw = template.replaceAll("__BUILD_VERSION__", version);
  await fs.writeFile(SW_FILE, sw, "utf8");

  console.log(
    `[sw-manifest] v${version} — ${files.length} URL / ${entries.length} file dicache.`,
  );
}

await main();
