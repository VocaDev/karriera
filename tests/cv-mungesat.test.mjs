// Analiza e CV-së me pjesë që mungojnë (09.12): cv-review kthen `mungojne` kur sugjerimet s'u bënë, dhe app-i
// tregon një shënim të qetë nën notë në vend të "Analiza nuk u bë".
import { test } from "node:test";
import assert from "node:assert/strict";

import { lexoMungesat, shenimiIMungesave } from "../src/lib/cv-mungesat.ts";

test("lexoMungesat: vetëm emrat e njohur, pa dyfishime, në rend të qëndrueshëm", () => {
  assert.deepEqual(lexoMungesat(["permiresimet", "gabimet", "gabimet"]), ["gabimet", "permiresimet"]);
  assert.deepEqual(lexoMungesat(["kopja", "x", 3, null]), []);
  for (const v of [undefined, null, "gabimet", {}, 5]) assert.deepEqual(lexoMungesat(v), []);
});

test("shenimiIMungesave: null kur analiza është e plotë", () => {
  assert.equal(shenimiIMungesave([]), null);
});

test("shenimiIMungesave: një fjali shqip për secilin rast, pa fjalë teknike", () => {
  const rastet = [["gabimet"], ["permiresimet"], ["gabimet", "permiresimet"]];
  const tekstet = rastet.map((r) => shenimiIMungesave(r));
  assert.equal(new Set(tekstet).size, 3);
  for (const t of tekstet) {
    assert.ok(t && t.length < 160);
    assert.match(t, /përsëri më vonë/);
    assert.doesNotMatch(t, /server|timeout|gabim \d|503|AI-ja/i);
  }
  assert.match(shenimiIMungesave(["gabimet"]), /drejtshkrim/);
  assert.match(shenimiIMungesave(["gabimet", "permiresimet"]), /Nota dhe komentet janë të plota/);
});
