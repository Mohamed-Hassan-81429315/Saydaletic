import { cp, copyFile, mkdir, readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = join(frontendRoot, "public");
const publicExtensions = new Set([".css", ".html", ".js", ".json", ".txt", ".xml"]);

await mkdir(publicRoot, { recursive: true });

for (const entry of await readdir(frontendRoot, { withFileTypes: true })) {
  if (!entry.isFile() || !publicExtensions.has(extname(entry.name))) continue;
  await copyFile(join(frontendRoot, entry.name), join(publicRoot, entry.name));
}

await cp(join(frontendRoot, "assets"), join(publicRoot, "assets"), { recursive: true });
