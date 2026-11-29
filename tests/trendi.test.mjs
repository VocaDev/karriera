import { test } from "node:test";
import assert from "node:assert/strict";
import { kohezgjatja, piketEGrafikut, renditKohore, titulliITrendit } from "../src/lib/trendi-logjika.ts";

const d = (dita) => new Date(Date.UTC(2026, 10, dita, 10)).toISOString();

test("titulliITrendit: nga e para te e fundit, me kohëzgjatjen", () => {
  assert.equal(titulliITrendit([{ perqindja: 62, krijuar_me: d(29) }, { perqindja: 48, krijuar_me: d(8) }]), "Nga 48 % në 62 % në 3 javë");
  assert.equal(titulliITrendit([{ perqindja: 55, krijuar_me: d(1) }, { perqindja: 55, krijuar_me: d(3) }]), "E njëjtë: 55 % në 2 ditë");
  assert.equal(titulliITrendit([{ perqindja: 55, krijuar_me: d(1) }]), null);
});

test("kohezgjatja: sot, ditë, javë, muaj", () => {
  assert.equal(kohezgjatja(d(1), d(1)), "sot");
  assert.equal(kohezgjatja(d(1), d(2)), "në 1 ditë");
  assert.equal(kohezgjatja(d(1), d(8)), "në 1 javë");
  assert.equal(kohezgjatja("2026-01-01T00:00:00Z", "2026-04-01T00:00:00Z"), "në 3 muaj");
});

test("renditKohore: hedh vlerat e pavlefshme dhe rendit sipas kohës", () => {
  const r = renditKohore([
    { perqindja: 70, krijuar_me: d(5) },
    { perqindja: 140, krijuar_me: d(2) },
    { perqindja: 40, krijuar_me: "jo" },
    { perqindja: 50, krijuar_me: d(1) },
  ]);
  assert.deepEqual(r.map((x) => x.perqindja), [50, 70]);
});

test("piketEGrafikut: brenda kornizës, i fundit djathtas, më i lartë = y më i vogël", () => {
  const p = piketEGrafikut([{ perqindja: 48, krijuar_me: d(8) }, { perqindja: 62, krijuar_me: d(29) }], 200, 72);
  assert.equal(p.length, 2);
  assert.equal(p[0].x, 8);
  assert.equal(p[1].x, 192);
  assert.ok(p[1].y < p[0].y);
  for (const x of p) assert.ok(x.y >= 8 && x.y <= 64);
  assert.deepEqual(piketEGrafikut([], 200, 72), []);
});
