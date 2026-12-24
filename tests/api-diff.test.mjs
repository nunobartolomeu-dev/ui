import { test } from "node:test";
import assert from "node:assert/strict";
import { goodNotes, badRemoval, diff, format } from "../scripts/api-diff.mjs";

const version = (number, api, deprecated = []) => ({ number, api, deprecated });
const from = version("1.0.0", {
  classes: ["bv-old", "bv-gone"], parts: ["bv-old__head"], modifiers: [],
  tokens: { "--bv-old": "base" }, attributes: ["data-bv-old"], events: ["bv:old"], functions: ["bvOld"],
});
const to = version("1.1.0", {
  classes: ["bv-old", "bv-new"], parts: ["bv-old__head"], modifiers: ["bv-new--big"],
  tokens: { "--bv-new": "base" }, attributes: ["data-bv-new"], events: ["bv:new"], functions: ["bvNew"],
}, ["bv-old"]);

test("added, deprecated and removed, per group", () => {
  const d = diff(from, to);
  assert.deepEqual(d.Added, { classes: ["bv-new", "bv-new--big"], tokens: ["--bv-new"], attributes: ["data-bv-new"], events: ["bv:new"], functions: ["bvNew"] });
  assert.deepEqual(d.Removed, { classes: ["bv-gone"], tokens: ["--bv-old"], attributes: ["data-bv-old"], events: ["bv:old"], functions: ["bvOld"] });
  assert.deepEqual(d.Deprecated.classes, ["bv-old"]);
  assert.match(format(d), /### Deprecated\n\n- classes \(1\): `bv-old`/);
});

test("no difference says so", () => {
  assert.equal(format(diff(from, from)), "No API changes");
});

test("a removal needs a Massive version", () => {
  assert.equal(badRemoval(diff(from, to), from, to), true);
  assert.equal(badRemoval(diff(from, to), from, { ...to, number: "2.0.0" }), false);
  assert.equal(badRemoval(diff(from, from), from, from), false);
});

test("a release alone does not make its own notes wrong; the next API change does", () => {
  const released = ["v1", "v2"];
  const same = (a, b) => (a === "v2" && b === "working" ? "No API changes" : "- classes (1): `bv-new`");
  const good = goodNotes(released, same);
  const asReleased = goodNotes(["v1"], () => "- classes (1): `bv-new`")[0];
  assert.equal(good.length, 2);
  assert.equal(good[1], asReleased);
  const changed = (a, b) => (b === "working" ? "- classes (1): `bv-newer`" : "- classes (1): `bv-new`");
  assert.equal(goodNotes(released, changed).includes(asReleased), false);
});
