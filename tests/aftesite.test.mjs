import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AFTESITE_E_BUTA,
  AFTESITE_SIPAS_FUSHES,
  kerko,
  normalizoAftesine,
  sugjerimet,
} from "../src/data/aftesite.ts";

test("çdo fushë ka 12–20 sugjerime, pa përsëritje", () => {
  for (const [fusha, lista] of Object.entries(AFTESITE_SIPAS_FUSHES)) {
    assert.ok(lista.length >= 12 && lista.length <= 20, `${fusha}: ${lista.length}`);
    assert.equal(new Set(lista).size, lista.length, `${fusha} ka përsëritje`);
  }
  assert.ok(AFTESITE_E_BUTA.includes("Komunikim"));
});

test("normalizoAftesine: drejtshkrimi i shkrimeve të shpeshta", () => {
  assert.equal(normalizoAftesine("Java Script"), "JavaScript");
  assert.equal(normalizoAftesine("next"), "Next.js");
  assert.equal(normalizoAftesine("NextJS"), "Next.js");
  assert.equal(normalizoAftesine("node"), "Node.js");
  assert.equal(normalizoAftesine("react native"), "React Native");
  assert.equal(normalizoAftesine("excell"), "Excel");
  assert.equal(normalizoAftesine("MS Word"), "Word");
  assert.equal(normalizoAftesine("patente B"), "Patentë shoferi B");
});

test("normalizoAftesine: pa diakritikë gjen emrin e saktë; e panjohura vetëm pastrohet", () => {
  assert.equal(normalizoAftesine("sherbim ndaj klientit"), "Shërbim ndaj klientit");
  assert.equal(normalizoAftesine("  punë   në ekip "), "Punë në ekip");
  assert.equal(normalizoAftesine("figma"), "Figma");
  assert.equal(normalizoAftesine("   "), "");
});

test("sugjerimet: sipas fushës, pa ato që i ke, të butat veç", () => {
  const s = sugjerimet(["teknologji"], ["React", "komunikim"]);
  assert.ok(s.sipasFushes.includes("JavaScript"));
  assert.ok(!s.sipasFushes.includes("React"));
  assert.ok(!s.teButa.includes("Komunikim"));
  assert.ok(s.teButa.includes("Anglisht"));
});

test("sugjerimet: pa fushë përdoret 'tjeter'", () => {
  const s = sugjerimet([], []);
  assert.deepEqual(s.sipasFushes, [...AFTESITE_SIPAS_FUSHES.tjeter]);
});

test("kerko: pa dallim shkronjash/diakritikësh, fillimi para përmbajtjes, me alias", () => {
  assert.equal(kerko("jav")[0], "JavaScript");
  assert.ok(kerko("jav").includes("Java"));
  assert.ok(kerko("sherb").includes("Shërbim ndaj klientit"));
  assert.equal(kerko("node")[0], "Node.js");
  assert.deepEqual(kerko(""), []);
  assert.ok(kerko("e", 3).length <= 3);
});
