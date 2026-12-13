// Dependency-free release check, also run by Vercel before publishing.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { Script } from "node:vm";

const site = new URL("../site/", import.meta.url);
const read = (name) => readFileSync(new URL(name, site), "utf8");
const html = read("index.html");
const css = read("style.css");
for (const file of readdirSync(site)) {
  assert.match(
    file,
    /^[\w-]+\.(js|html|woff2|css|png|svg|txt)$/i,
    "Unexpected public file: " + file,
  );
}
for (const [, name] of [
  ...html.matchAll(/(?:src|href)="([^"#]+)"/g),
  ...css.matchAll(/url\(["']?([^"')]+)["']?\)/g),
]) {
  assert.ok(readFileSync(new URL(name, site)).length, "Missing " + name);
}
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
assert.deepEqual(scripts, ["sprite.js", "world.js", "catalogue.js", "app.js"]);
new Script(scripts.map(read).join("\n"));
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Duplicate DOM id");

const raw = read("catalogue.js").trim();
const prefix = "window.reelwalkCatalogue = ";
assert.ok(raw.startsWith(prefix) && raw.endsWith(";"));
const rows = JSON.parse(raw.slice(prefix.length, -1));
const unique = new Set(),
  genres = new Set(),
  reached = new Set();
let short = 0;
for (const [i, m] of rows.entries()) {
  assert.equal(i, m.row);
  assert.ok(
    Number.isInteger(m.id) && m.title && typeof m.overview === "string",
  );
  assert.ok(Array.isArray(m.genres));
  m.genres.forEach((g) => genres.add(g));
  assert.equal(m.recommendations.length, 5);
  assert.equal(new Set(m.recommendations).size, 5);
  for (const j of m.recommendations)
    assert.ok(
      Number.isInteger(j) && rows[j] && j !== i,
      "Invalid recommendation for row " + i,
    );
  if (unique.has(m.id)) continue;
  unique.add(m.id);
  const picks = new Set(m.recommendations.map((j) => rows[j].id));
  picks.delete(m.id);
  if (picks.size < 5) short++;
  picks.forEach((id) => reached.add(id));
}
assert.ok(unique.size > 0 && genres.size > 0);
console.log({
  rows: rows.length,
  titles: unique.size,
  genres: genres.size,
  reached: reached.size,
  short,
});
