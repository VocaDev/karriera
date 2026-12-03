import { test } from "node:test";
import assert from "node:assert/strict";
import { mungesatNeRresht } from "../src/lib/kreu-logjika.ts";
import { etiketatEDatave } from "../src/lib/trendi-logjika.ts";
import { PROFILI_BOSH, plotesimiIProfilit, SHTO_HAPIN, HAPAT_E_NJOHJES } from "../src/lib/profili-detajet-logjika.ts";
import { veprimiKryesorIPunes } from "../src/lib/gati-momentet.ts";
import { intervistatNeProfil, javaNeProfil, ndryshimiITekstit, numriMeEmer } from "../src/lib/profili-rreshtat.ts";

const m = (...xs) => xs.map((aftesia) => ({ aftesia }));
const dita = (d, h = 12) => new Date(2026, 9, d, h).toISOString(); // tetor 2026

// ---------- Kreu: "Të mungojnë: …" ----------

test("mungesatNeRresht: deri në tre emra, pastaj +N; pa asgjë → null", () => {
  assert.equal(mungesatNeRresht(m("Testimi (Jest)", "REST API")), "Testimi (Jest), REST API");
  assert.equal(mungesatNeRresht(m("A", "B", "C")), "A, B, C");
  assert.equal(mungesatNeRresht(m("A", "B", "C", "D", "E")), "A, B, C +2");
  assert.equal(mungesatNeRresht([]), null);
});

test("mungesatNeRresht: hedh emrat e zbrazët dhe të përsëritur (pa dallim shkronjash)", () => {
  assert.equal(mungesatNeRresht(m("  Jest ", "jest", "", "REST API")), "Jest, REST API");
  assert.equal(mungesatNeRresht(m("", "  ")), null);
  assert.equal(mungesatNeRresht(m("A", "B"), 1), "A +1");
});

// ---------- Trendi: datat nën vijë ----------

test("etiketatEDatave: e para, e mesit dhe e fundit; me dy pika vetëm skajet; një pikë: një etiketë", () => {
  const tri = [
    { perqindja: 62, krijuar_me: dita(3) },
    { perqindja: 48, krijuar_me: dita(1) },
    { perqindja: 54, krijuar_me: dita(2) },
  ];
  assert.deepEqual(etiketatEDatave(tri), [
    { index: 0, etiketa: "01.10" },
    { index: 1, etiketa: "02.10" },
    { index: 2, etiketa: "03.10" },
  ]);
  assert.deepEqual(etiketatEDatave(tri.slice(0, 2)).map((x) => x.etiketa), ["01.10", "03.10"]); // renditen e bën koha, jo vargu
  assert.deepEqual(etiketatEDatave(tri.slice(0, 1)), [{ index: 0, etiketa: "03.10" }]);
  assert.deepEqual(etiketatEDatave([]), []);
});

test("etiketatEDatave: me pesë pika mesi është pika e tretë; datat e palexueshme hidhen", () => {
  const pesë = [1, 2, 3, 4, 5].map((d) => ({ perqindja: 40 + d, krijuar_me: dita(d) }));
  assert.deepEqual(etiketatEDatave(pesë).map((x) => x.index), [0, 2, 4]);
  assert.deepEqual(etiketatEDatave([{ perqindja: 50, krijuar_me: "jo-date" }]), []);
});

// ---------- Profili: matësi ----------

test("plotesimiIProfilit: profili bosh = 0 nga 10, hapi i parë i Njohjes mungon", () => {
  const r = plotesimiIProfilit(PROFILI_BOSH);
  assert.deepEqual(r, { plotesuar: 0, gjithsej: 10, tjetri: HAPAT_E_NJOHJES[0] });
});

test("plotesimiIProfilit: numëron hapat me përgjigje dhe emërton të parin që mungon", () => {
  const d = { ...PROFILI_BOSH, fushat: ["teknologji"], aftesite: ["React"], gjuhet: [{ kodi: "en" }] };
  const r = plotesimiIProfilit(d);
  assert.equal(r.plotesuar, 3);
  assert.equal(r.tjetri, "niveli");
  assert.equal(SHTO_HAPIN[r.tjetri], "nivelin");
});

test("plotesimiIProfilit: i plotë = 10 nga 10 pa hap tjetër; çdo hap ka tekstin 'Shto …'", () => {
  const plote = {
    ...PROFILI_BOSH,
    fushat: ["teknologji"], niveli: "praktikant", universiteti: "UMIB", qyteti: "Mitrovicë", llojet: ["praktike"],
    aftesite: ["React"], pikat_e_forta: ["Mësoj shpejt"], gjuhet: [{ kodi: "en" }], prioritetet: ["mentorim"], paga_min: 500,
  };
  assert.deepEqual(plotesimiIProfilit(plote), { plotesuar: 10, gjithsej: 10, tjetri: null });
  for (const h of HAPAT_E_NJOHJES) assert.ok(SHTO_HAPIN[h].length > 0, h);
});

// ---------- Detajet e punës: butoni i zi ----------

test("veprimiKryesorIPunes: një veprim për çdo hap të rrugës", () => {
  assert.deepEqual(veprimiKryesorIPunes({ hapi: 0, aftesiaEPare: null }), { lloji: "cv", teksti: "Ngarko CV-në" });
  assert.deepEqual(veprimiKryesorIPunes({ hapi: 1, aftesiaEPare: null }), { lloji: "gati", teksti: "A jam gati për këtë?" });
  assert.deepEqual(veprimiKryesorIPunes({ hapi: 2, aftesiaEPare: "Jest" }), { lloji: "intervista", teksti: "Praktiko intervistën" });
  assert.deepEqual(veprimiKryesorIPunes({ hapi: 3, aftesiaEPare: " Testimi (Jest) " }), { lloji: "meso", teksti: "Mëso: Testimi (Jest)", aftesia: "Testimi (Jest)" });
  assert.deepEqual(veprimiKryesorIPunes({ hapi: 4, aftesiaEPare: null }), { lloji: "apliko", teksti: "Apliko" });
});

test("veprimiKryesorIPunes: hapi 3 pa emër mungese bie te intervista (s'shpikim 'Mëso: ')", () => {
  assert.equal(veprimiKryesorIPunes({ hapi: 3, aftesiaEPare: null }).lloji, "intervista");
  assert.equal(veprimiKryesorIPunes({ hapi: 3, aftesiaEPare: "  " }).lloji, "intervista");
});

// ---------- Profili: vlerat e rreshtave ----------

test("numriMeEmer: njëjës dhe shumës", () => {
  assert.equal(numriMeEmer(1, "dokument", "dokumente"), "1 dokument");
  assert.equal(numriMeEmer(3, "dokument", "dokumente"), "3 dokumente");
  assert.equal(numriMeEmer(0, "dokument", "dokumente"), "0 dokumente");
});

test("ndryshimiITekstit: vetëm rritja shfaqet si numër", () => {
  assert.equal(ndryshimiITekstit(8), "+8");
  assert.equal(ndryshimiITekstit(0), null);
  assert.equal(ndryshimiITekstit(-5), null);
  assert.equal(ndryshimiITekstit(null), null);
  assert.equal(ndryshimiITekstit(Number.NaN), null);
});

test("intervistatNeProfil: numri dhe nota e fundit me notë; pa intervista mban përshkrimin", () => {
  assert.deepEqual(intervistatNeProfil([]), { nen: "Rezultatet dhe ndryshimi i gatishmërisë", notaEFundit: null });
  assert.deepEqual(intervistatNeProfil([{ nota: null }, { nota: 78 }, { nota: 70 }]), { nen: "3 intervista", notaEFundit: 78 });
  assert.deepEqual(intervistatNeProfil([{ nota: 66 }]), { nen: "1 intervistë", notaEFundit: 66 });
  assert.deepEqual(intervistatNeProfil([{ nota: null }]), { nen: "1 intervistë", notaEFundit: null });
});

test("intervistatNeProfil: historiku është i kufizuar në 30, prandaj thuhet '30+'", () => {
  const tridhjete = Array.from({ length: 30 }, () => ({ nota: 70 }));
  assert.equal(intervistatNeProfil(tridhjete).nen, "30+ intervista");
});

test("javaNeProfil: kurrë më shumë se objektivi", () => {
  assert.equal(javaNeProfil(0), "0 nga 3 ditë");
  assert.equal(javaNeProfil(2), "2 nga 3 ditë");
  assert.equal(javaNeProfil(5), "3 nga 3 ditë");
});
