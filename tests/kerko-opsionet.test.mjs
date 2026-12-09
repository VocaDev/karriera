import { test } from "node:test";
import assert from "node:assert/strict";
import { KOMUNAT_PER_ZGJEDHJE } from "../src/lib/qytetet.ts";
import { duhetKerkim, filtroOpsionet, MAX_PA_KERKIM, paShenja, perputhet } from "../src/lib/kerko-opsionet.ts";

const qytetet = ["Prishtinë", "Prizren", "Ferizaj", "Pejë", "Gjakovë", "Fushë Kosovë", "Hani i Elezit", "Mitrovicë"];
const emri = (q) => [q];

test("paShenja heq shenjat, shkronjat e mëdha dhe hapësirat e tepërta", () => {
  assert.strictEqual(paShenja("Prishtinë"), "prishtine");
  assert.strictEqual(paShenja("  FERIZAJ "), "ferizaj");
  assert.strictEqual(paShenja("Gjakovë"), "gjakove");
  assert.strictEqual(paShenja("Kaçanik"), "kacanik");
  assert.strictEqual(paShenja("Fushë-Kosovë"), "fushe kosove");
  assert.strictEqual(paShenja("Đakovica"), "djakovica");
  assert.strictEqual(paShenja("Mališevo"), "malisevo");
});

test("perputhet: pa shenja në të dyja anët, edhe pjesë brenda fjalës", () => {
  assert.strictEqual(perputhet("Prishtine", ["Prishtinë"]), true);
  assert.strictEqual(perputhet("prishtinë", ["Prishtinë"]), true);
  assert.strictEqual(perputhet("ferizaj", ["Ferizaj"]), true);
  assert.strictEqual(perputhet("kosove", ["Fushë Kosovë"]), true);
  assert.strictEqual(perputhet("fushe k", ["Fushë Kosovë"]), true);
  assert.strictEqual(perputhet("tirane", ["Prishtinë"]), false);
});

test("perputhet: kërkim bosh ose vetëm hapësira përputhet me gjithçka; emrat e tjerë llogariten", () => {
  assert.strictEqual(perputhet("", ["Prishtinë"]), true);
  assert.strictEqual(perputhet("   ", ["Prishtinë"]), true);
  assert.strictEqual(perputhet("pristina", ["Prishtinë", "Prishtina", "Pristina"]), true);
});

test("filtroOpsionet pa kërkim: lista mbetet siç është, e pandryshuar edhe kur ka të zgjedhura", () => {
  const r = filtroOpsionet(qytetet, "", emri, (q) => q === "Pejë");
  assert.deepStrictEqual(r.lista, qytetet);
  assert.strictEqual(r.kerkon, false);
  assert.strictEqual(r.paRezultat, false);
  assert.notStrictEqual(r.lista, qytetet); // kopje, s'e prek hyrjen
});

test("filtroOpsionet: 'prishtine' gjen 'Prishtinë', 'ferizaj' gjen 'Ferizaj', 'pr' gjen vetëm ata që e përmbajnë", () => {
  assert.deepStrictEqual(filtroOpsionet(qytetet, "prishtine", emri).lista, ["Prishtinë"]);
  assert.deepStrictEqual(filtroOpsionet(qytetet, "ferizaj", emri).lista, ["Ferizaj"]);
  assert.deepStrictEqual(filtroOpsionet(qytetet, "pr", emri).lista, ["Prishtinë", "Prizren"]);
  assert.deepStrictEqual(filtroOpsionet(qytetet, "ovë", emri).lista, ["Gjakovë", "Fushë Kosovë"]);
});

test("filtroOpsionet: të zgjedhurat dalin lart, edhe kur s'përputhen me kërkimin", () => {
  const r = filtroOpsionet(qytetet, "pr", emri, (q) => q === "Mitrovicë");
  assert.deepStrictEqual(r.lista, ["Mitrovicë", "Prishtinë", "Prizren"]);
  assert.strictEqual(r.paRezultat, false);
});

test("filtroOpsionet: i zgjedhuri që përputhet s'dyfishohet dhe del i pari", () => {
  const r = filtroOpsionet(qytetet, "pr", emri, (q) => q === "Prizren");
  assert.deepStrictEqual(r.lista, ["Prizren", "Prishtinë"]);
});

test("filtroOpsionet: pa asnjë përputhje → paRezultat; i zgjedhuri që s'përputhet nuk e fsheh gjendjen bosh", () => {
  const pa = filtroOpsionet(qytetet, "xyz", emri);
  assert.deepStrictEqual(pa.lista, []);
  assert.strictEqual(pa.kerkon, true);
  assert.strictEqual(pa.paRezultat, true);
  const meZgjedhur = filtroOpsionet(qytetet, "xyz", emri, (q) => q === "Pejë");
  assert.deepStrictEqual(meZgjedhur.lista, ["Pejë"]);
  assert.strictEqual(meZgjedhur.paRezultat, true);
});

test("filtroOpsionet: emrat e tjerë të qytetit (Pristina, Kosovo Polje) e gjejnë qytetin", () => {
  const komunat = KOMUNAT_PER_ZGJEDHJE;
  const tekstet = (k) => [k.emri, ...k.emrat_e_tjere];
  assert.deepStrictEqual(filtroOpsionet(komunat, "pristina", tekstet).lista.map((k) => k.emri), ["Prishtinë"]);
  assert.ok(filtroOpsionet(komunat, "kosovo polje", tekstet).lista.some((k) => k.emri === "Fushë Kosovë"));
  assert.deepStrictEqual(filtroOpsionet(komunat, "Prishtine", (k) => [k.emri]).lista.map((k) => k.emri), ["Prishtinë"]);
});

test("duhetKerkim: vetëm grupet me më shumë se 8 opsione (qytetet po, Lloji dhe Burimi jo)", () => {
  assert.strictEqual(MAX_PA_KERKIM, 8);
  assert.strictEqual(duhetKerkim(37), true);
  assert.strictEqual(duhetKerkim(11), true);
  assert.strictEqual(duhetKerkim(9), true);
  assert.strictEqual(duhetKerkim(8), false);
  assert.strictEqual(duhetKerkim(4), false);
  assert.strictEqual(duhetKerkim(3), false);
});
