import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { basename } from "node:path";

const root = new URL("./", import.meta.url);
const dist = new URL("dist/", root);
const entries = ["index.html", "src", "styles", "assets", "data", "games"];

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
for (const entry of entries) {
  await cp(new URL(entry, root), new URL(entry, dist), {
    recursive: true,
    filter: path => basename(path) !== ".DS_Store",
  });
}
await writeFile(new URL(".nojekyll", dist), "");
