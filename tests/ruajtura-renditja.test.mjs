import { test } from "node:test";
import assert from "node:assert/strict";
import { dataESotme, eshtePuneERuajtur, kaKaluar, renditSipasAfatit } from "../src/lib/ruajtura-renditja.ts";

const SOT = new Date(2026, 11, 13, 18, 0); // 13 dhjetor 2026, mbrëmja
const p = (puna_id, afati, aktive = true) => ({
  puna_id,
  ruajtur_me: "2026-12-10T10:00:00Z",
  titulli: "Praktikant",
  kompania: "Kompania",
  qyteti: "Prishtinë",
  afati,
  aktive,
});

test("dataESotme: data lokale me zero përpara", () => {
  assert.equal(dataESotme(new Date(2026, 0, 5)), "2026-01-05");
});

test("kaKaluar: dje po, sot jo, pa afat jo, joaktive po", () => {
  assert.equal(kaKaluar(p("a", "2026-12-12"), SOT), true);
  assert.equal(kaKaluar(p("b", "2026-12-13"), SOT), false);
  assert.equal(kaKaluar(p("c", null), SOT), false);
  assert.equal(kaKaluar(p("d", "2027-01-01", false), SOT), true);
});

test("renditSipasAfatit: afati më i afërt lart, pa afat pas tyre, të mbyllurat në fund", () => {
  const lista = [p("pa-afat", null), p("kaloi", "2026-12-01"), p("janar", "2027-01-10"), p("sot", "2026-12-13"), p("joaktive", null, false)];
  assert.deepEqual(
    renditSipasAfatit(lista, SOT).map((x) => x.puna_id),
    ["sot", "janar", "pa-afat", "kaloi", "joaktive"],
  );
});

test("renditSipasAfatit: brenda grupit mban radhën që erdhi dhe s'e ndryshon listën hyrëse", () => {
  const lista = [p("i-ri", null), p("i-vjeter", null), p("x", "2026-11-30"), p("y", "2026-12-02")];
  const kopja = [...lista];
  assert.deepEqual(renditSipasAfatit(lista, SOT).map((x) => x.puna_id), ["i-ri", "i-vjeter", "x", "y"]);
  assert.deepEqual(lista, kopja);
});

test("eshtePuneERuajtur: pranon rreshtin e plotë, refuzon fushat që mungojnë ose kanë tip tjetër", () => {
  assert.equal(eshtePuneERuajtur(p("a", "2026-12-20")), true);
  assert.equal(eshtePuneERuajtur(p("a", null)), true);
  assert.equal(eshtePuneERuajtur(null), false);
  assert.equal(eshtePuneERuajtur("puna"), false);
  assert.equal(eshtePuneERuajtur({ ...p("a", null), afati: 20261220 }), false);
  const { aktive: _aktive, ...paAktive } = p("a", null);
  assert.equal(eshtePuneERuajtur(paAktive), false);
  const { titulli: _titulli, ...paTitull } = p("a", null);
  assert.equal(eshtePuneERuajtur(paTitull), false);
});
