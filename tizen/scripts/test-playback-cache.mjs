// Playback cache must drop old entries without touching deleted keys
// (map[a].at on undefined throws "Cannot read property 'at' of undefined" on Tizen).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const store = new Map();
const ctx = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
};
vm.createContext(ctx);
vm.runInContext(
  `${readFileSync(path.join(root, "js", "playback-cache.js"), "utf8")}\nglobalThis.PlaybackCache = PlaybackCache;`,
  ctx,
);
const C = ctx.PlaybackCache;

function row(i) {
  return { hls: "https://example.test/" + i + ".m3u8", embed: "https://e/" + i, referer: "" };
}

for (let i = 0; i < 45; i += 1) {
  C.put("ch-" + i, row(i));
}
const saved = JSON.parse(store.get("kpv_channel_playback_v1"));
assert.equal(Object.keys(saved).length, 40, "keeps at most 40 channels");
assert.equal(saved["ch-0"], undefined, "drops the oldest");
assert.ok(saved["ch-44"] && saved["ch-44"].hls);

C.put("ch-new", row("new"));
assert.equal(Object.keys(JSON.parse(store.get("kpv_channel_playback_v1"))).length, 40);

console.log("test-playback-cache: PASS");
