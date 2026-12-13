// Plani B kur AI-ja është e zënë (Agon, Beta 23.12): nga gabimi i serverit te fjalia dhe veprimi në app.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEGJIMI_NGA_KUFIRI,
  eshteTekstKuote,
  GabimKuote,
  lexoGabiminAI,
  mesazhiIKuotes,
  mesazhiPerEkranin,
  ngaBuxheti,
  pasGabimitTeDegjimit,
  sekondatERiprovimit,
} from "../src/lib/kuota-ai.ts";

// ---------- Cili gabim është ----------

test("serveri i ri: gabim kuota me riprovoPas", () => {
  assert.deepEqual(lexoGabiminAI(429, { error: "x", gabim: "kuota", riprovoPas: 25 }), { lloji: "kuota", riprovoPas: 25 });
});

test("serveri i ri: kufiri ynë ditor s'është kuotë", () => {
  assert.deepEqual(lexoGabiminAI(429, { error: "Ke arritur kufirin: 5 herë në 24 orë.", gabim: "kufiri" }), {
    lloji: "kufiri",
    riprovoPas: null,
  });
});

test("serveri i vjetër: 429 pa kod → kuota; pritja nga Retry-After", () => {
  const trupi = { error: "AI-ja është shumë e zënë tani. Provo pas një minute." };
  assert.deepEqual(lexoGabiminAI(429, trupi), { lloji: "kuota", riprovoPas: null });
  assert.deepEqual(lexoGabiminAI(429, trupi, "40"), { lloji: "kuota", riprovoPas: 40 });
  assert.deepEqual(lexoGabiminAI(429, { ...trupi, kodi: "ai" }), { lloji: "kuota", riprovoPas: null });
});

test("serveri i vjetër: kufijtë tanë (kodi ose fjalia) mbeten kufi", () => {
  assert.equal(lexoGabiminAI(429, { error: "3 intervista", kodi: "kufiri" }).lloji, "kufiri");
  assert.equal(lexoGabiminAI(429, { error: "minutat", kodi: "kufiri_zerit" }).lloji, "kufiri");
  assert.equal(lexoGabiminAI(429, { error: "Ke arritur kufirin: 20 herë në 24 orë. Provo përsëri nesër." }).lloji, "kufiri");
});

test("kodi 'kuota' i zërit ka rrugën e vet (zëri i telefonit), jo fjalinë e AI-së", () => {
  assert.equal(lexoGabiminAI(429, { error: "Zëri s'është i disponueshëm", kodi: "kuota", ditor: true }).lloji, "tjeter");
});

test("gabimet e tjera s'janë kuotë: 5xx, pa trup, pa internet", () => {
  assert.equal(lexoGabiminAI(503, { error: "AI-ja s'u përgjigj. Provo përsëri pas pak." }).lloji, "tjeter");
  assert.equal(lexoGabiminAI(500, null).lloji, "tjeter");
  assert.equal(lexoGabiminAI(null, undefined).lloji, "tjeter");
  assert.equal(lexoGabiminAI(422, { error: "PDF" }).lloji, "tjeter");
});

test("sekondatERiprovimit: trupi para header-it; vlera të pavlefshme → null", () => {
  assert.equal(sekondatERiprovimit({ riprovoPas: 12.2 }, "60"), 13);
  assert.equal(sekondatERiprovimit({}, " 30 "), 30);
  assert.equal(sekondatERiprovimit({ riprovoPas: -1 }, "data"), null);
  assert.equal(sekondatERiprovimit(null), null);
});

// ---------- Fjalia ----------

test("mesazhiIKuotes: tre shkallë sipas pritjes", () => {
  assert.equal(mesazhiIKuotes(null), "AI-ja është e zënë tani. Provo përsëri pas pak minutash.");
  assert.equal(mesazhiIKuotes(45), "AI-ja është e zënë tani. Provo përsëri pas një minute.");
  assert.equal(mesazhiIKuotes(90), "AI-ja është e zënë tani. Provo përsëri pas një minute.");
  assert.equal(mesazhiIKuotes(600), "AI-ja është e zënë tani. Provo përsëri pas pak minutash.");
  assert.equal(mesazhiIKuotes(3600), "AI-ja ka arritur kufirin e saj për tani. Provo përsëri më vonë sot.");
});

test("mesazhiIKuotes: çka mbetet e sigurt shtohet në fund", () => {
  assert.equal(
    mesazhiIKuotes(null, "CV-ja jote është ruajtur."),
    "AI-ja është e zënë tani. Provo përsëri pas pak minutash. CV-ja jote është ruajtur.",
  );
});

test("eshteTekstKuote njeh të dyja fjalitë, jo gabimet e tjera", () => {
  assert.equal(eshteTekstKuote(mesazhiIKuotes(null)), true);
  assert.equal(eshteTekstKuote(mesazhiIKuotes(7200)), true);
  assert.equal(eshteTekstKuote("AI-ja s'u përgjigj. Provo përsëri pas pak."), false);
  assert.equal(eshteTekstKuote("Analiza e CV-së dështoi. Provo përsëri."), false);
});

test("GabimKuote: Error me fjalinë e plotë dhe sekondat", () => {
  const g = new GabimKuote(30, "Asgjë nuk humbi.");
  assert.ok(g instanceof Error);
  assert.equal(g.name, "GabimKuote");
  assert.equal(g.riprovoPas, 30);
  assert.equal(g.message, "AI-ja është e zënë tani. Provo përsëri pas një minute. Asgjë nuk humbi.");
});

test("mesazhiPerEkranin: kuota → fjalia jonë (jo 'shumë e zënë' e serverit të vjetër); tjetër → mesazhi i serverit ose rezerva", () => {
  const k = mesazhiPerEkranin(429, { error: "AI-ja është shumë e zënë tani. Provo pas një minute." }, "rezerva", {
    mbetet: "CV-ja jote është ruajtur.",
  });
  assert.equal(k.lloji, "kuota");
  assert.equal(k.mesazhi, "AI-ja është e zënë tani. Provo përsëri pas pak minutash. CV-ja jote është ruajtur.");

  assert.equal(mesazhiPerEkranin(503, { error: "AI-ja s'u përgjigj." }, "rezerva").mesazhi, "AI-ja s'u përgjigj.");
  assert.equal(mesazhiPerEkranin(500, null, "Analiza dështoi.").mesazhi, "Analiza dështoi.");
  assert.equal(mesazhiPerEkranin(429, { error: "Ke arritur kufirin: 5 herë." }, "r").mesazhi, "Ke arritur kufirin: 5 herë.");
});

// ---------- Zëri: përgjigjja me zë s'dëgjohet dot ----------

test("pasGabimitTeDegjimit: kufiri i njohjes së zërit → te Shkruaj me një fjali", () => {
  assert.deepEqual(pasGabimitTeDegjimit("kuota", "Zëri s'është i disponueshëm tani."), {
    veprimi: "kalo_te_shkruaj",
    mesazhi: DEGJIMI_NGA_KUFIRI,
  });
});

test("pasGabimitTeDegjimit: minutat dhe konfigurimi → te Shkruaj me fjalinë e serverit; 'zeri' → vetëm njoftim", () => {
  assert.deepEqual(pasGabimitTeDegjimit("kufiri_zerit", "Ke përdorur minutat."), {
    veprimi: "kalo_te_shkruaj",
    mesazhi: "Ke përdorur minutat.",
  });
  assert.equal(pasGabimitTeDegjimit("zeri_pa_konfigurim", "x").veprimi, "kalo_te_shkruaj");
  assert.deepEqual(pasGabimitTeDegjimit("zeri", "Zëri dështoi."), { veprimi: "njofto", mesazhi: "Zëri dështoi." });
  assert.equal(pasGabimitTeDegjimit(null, "x").veprimi, "njofto");
});

// ---------- Buxheti i AI-së (13.12): kufi për të gjithë, jo kufiri i përdoruesit ----------

test("buxheti i AI-së: lloji kufiri me fjalinë e serverit; ngaBuxheti e ndan nga kufiri i kontrolleve", () => {
  const trupi = { error: "AI-ja ka arritur kufirin e saj për sot. Provo përsëri nesër.", kodi: "buxheti", gabim: "kufiri" };
  assert.deepEqual(lexoGabiminAI(429, trupi), { lloji: "kufiri", riprovoPas: null });
  assert.equal(mesazhiPerEkranin(429, trupi, "rezerva").mesazhi, trupi.error);
  assert.equal(ngaBuxheti(trupi), true);
  assert.equal(ngaBuxheti({ error: "Ke arritur kufirin: 3 herë në 24 orë.", kodi: "kufiri", gabim: "kufiri" }), false);
  assert.equal(ngaBuxheti(null), false);
});
