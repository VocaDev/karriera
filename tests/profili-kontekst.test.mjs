import { test } from "node:test";
import assert from "node:assert/strict";
import { celes, normalizoAftesine } from "../src/data/aftesite.ts";
import { perputhja } from "../src/lib/filtri-punet.ts";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "../src/lib/kategorite.ts";
import { PROFILI_BOSH } from "../src/lib/profili-detajet-logjika.ts";
import { aftesiteNeTekst, kaAftesine, kontekstiNgaProfili, renditSipasProfilit } from "../src/lib/profili-kontekst.ts";
import { eshteAferMeje } from "../src/lib/qytetet.ts";

const N = { normalizo: normalizoAftesine, celes };
const profili = {
  ...PROFILI_BOSH,
  fushat: ["teknologji"],
  qyteti: " Prishtinë ",
  universiteti: "UMIB",
  fakulteti: "Shkenca Kompjuterike",
  viti: 3,
  aftesite: ["java script", "JavaScript", "react", "SQL", "C"],
  paga_min: 600,
  linqet: { github: "https://github.com/x" },
};

test("kontekstiNgaProfili: aftësitë e normalizuara pa dyfishime, studimet, pa pagë dhe linqe", () => {
  const k = kontekstiNgaProfili(profili, N);
  assert.deepEqual(k.aftesite, ["JavaScript", "React", "SQL", "C"]);
  assert.equal(k.studimet, "Shkenca Kompjuterike, UMIB, viti 3");
  assert.equal(k.qyteti, "Prishtinë");
  assert.equal(k.bosh, false);
  assert.equal("paga_min" in k, false);
  assert.equal("linqet" in k, false);
  assert.equal(kontekstiNgaProfili(null, N), null);
  assert.equal(kontekstiNgaProfili(PROFILI_BOSH, N).bosh, true);
});

test("aftesiteNeTekst: fjalë e plotë, pa diakritikë; 'C' s'gjendet", () => {
  const k = kontekstiNgaProfili(profili, N);
  assert.deepEqual(aftesiteNeTekst(k, "Junior React Developer · JavaScript, sql", N), ["JavaScript", "React", "SQL"]);
  assert.deepEqual(aftesiteNeTekst(k, "Reactive systems in C", N), []);
});

test("kaAftesine dhe renditSipasProfilit: ato që i ke shkojnë në fund", () => {
  const k = kontekstiNgaProfili(profili, N);
  assert.equal(kaAftesine(k, "sql", N), true);
  assert.equal(kaAftesine(k, "Excel", N), false);
  assert.deepEqual(renditSipasProfilit(["SQL", "Excel", "React", "Git"], (x) => x, k, N), ["Excel", "Git", "SQL", "React"]);
  assert.deepEqual(renditSipasProfilit(["SQL", "Excel"], (x) => x, null, N), ["SQL", "Excel"]);
});

test("perputhja me aftësitë: +10 secila deri në 20, me arsyen 'Ke: …', maks 100", () => {
  const k = kontekstiNgaProfili(profili, N);
  const puna = { id: "1", titulli: "Junior React Developer", qyteti: "Prishtinë", burimi: "portal", private: false, pershkrimi: "JavaScript dhe SQL" };
  const kp = {
    kategoria: (p) => kategoriaEPunes(p.titulli),
    emriIKategorise: (c) => EMRAT_E_KATEGORIVE[c],
    neQytet: eshteAferMeje,
    aftesite: (p) => aftesiteNeTekst(k, `${p.titulli} ${p.pershkrimi}`, N),
  };
  const r = perputhja(puna, k, kp);
  assert.equal(r.pike, 95);
  assert.deepEqual(r.arsyet, ["IT · Programim", "Në Prishtinë", "Ke: JavaScript, React"]);
});

import { fushaTjeterNeTekst } from "../src/lib/profili-kontekst.ts";

test("fusha tjetër: te konteksti, dhe shpallja që e përmend merr 50 me arsyen e saj", () => {
  const k = kontekstiNgaProfili({ ...PROFILI_BOSH, fushat: ["tjeter"], fusha_tjeter: "Fotografi" }, N);
  assert.equal(k.fushaTjeter, "Fotografi");
  assert.equal(k.bosh, false);
  assert.equal(kontekstiNgaProfili({ ...PROFILI_BOSH, fushat: ["arsim"], fusha_tjeter: "Fotografi" }, N).fushaTjeter, null);
  const puna = { id: "f", titulli: "Asistent/e në studio fotografie", qyteti: "Pejë", burimi: "portal", private: false, pershkrimi: "Fotografi dasmash" };
  assert.equal(fushaTjeterNeTekst(k, `${puna.titulli} ${puna.pershkrimi}`, N), "Fotografi");
  const kp = {
    kategoria: (p) => kategoriaEPunes(p.titulli),
    emriIKategorise: (c) => EMRAT_E_KATEGORIVE[c],
    neQytet: eshteAferMeje,
    fushaTjeter: (p) => fushaTjeterNeTekst(k, `${p.titulli} ${p.pershkrimi}`, N),
  };
  assert.deepEqual(perputhja(puna, k, kp), { pike: 50, arsyet: ["Fotografi"] });
});
