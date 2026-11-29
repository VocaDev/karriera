// Provat e burimeve të 29.11 (ATS, OSCE, Jobicy, Himalayas, Bundesagentur, konkursi, ReliefWeb), pa rrjet: fixtures/*.
//   deno test --node-modules-dir=none --allow-read supabase/functions/portalet/burimet-te-reja.test.ts
import assert from "node:assert/strict";

import type { Lexuesi, OpsionetEBurimit } from "./burimet.ts";
import {
  afatiIOSCE,
  ats,
  bundesagentur,
  himalayas,
  idEShkurter,
  jobicy,
  konkursi,
  lexoTabelenATS,
  osce,
  qytetiIInstitucionit,
  reliefweb,
  vendiIPunes,
} from "./burimet-te-reja.ts";
import { neRresht } from "./harta.ts";
import type { OpsionetEKerkeses } from "./shfletuesi.ts";

const fixture = (emri: string) => Deno.readTextFileSync(new URL(`./fixtures/${emri}`, import.meta.url));

/** Shfletues i rremë: URL (pa parametrat pas "?" kur `paPyetje`) → fixture; regjistron edhe opsionet (api, POST). */
function iRreme(harta: Record<string, string>): Lexuesi & { kerkuar: { url: string; op?: OpsionetEKerkeses }[] } {
  const kerkuar: { url: string; op?: OpsionetEKerkeses }[] = [];
  const gjej = (url: string, op?: OpsionetEKerkeses) => {
    kerkuar.push({ url, op });
    const emri = harta[url] ?? harta[url.split("?")[0]];
    if (!emri) throw new Error(`HTTP 404: ${url}`);
    return fixture(emri);
  };
  return {
    kerkuar,
    merr: (url) => Promise.resolve().then(() => gjej(url)),
    merrJSON: (url, op) => Promise.resolve().then(() => JSON.parse(gjej(url, op))),
  };
}
const opsionet = (n: Partial<OpsionetEBurimit> = {}): OpsionetEBurimit => ({
  teGjitha: true, eshteERe: () => true, maksDetaje: 20, log: () => {}, dita: "2026-11-29", ...n,
});

// ---------------------------------------------------------------- ATS

Deno.test("ATS: vetëm Kosova ose remote në Evropë; kredia e kompanisë + platformës; Greenhouse/Lever/Workable/Personio", async () => {
  const shf = iRreme({
    "https://boards-api.greenhouse.io/v1/boards/shembull/jobs": "greenhouse-tabela.json",
    "https://api.eu.lever.co/v0/postings/shembull": "lever-tabela.json",
    "https://apply.workable.com/api/v1/widget/accounts/shembull": "workable-tabela.json",
    "https://shembull.jobs.personio.de/xml": "personio-tabela.xml",
  });
  const r = await ats(shf, opsionet({
    ats: [
      { platforma: "greenhouse", slug: "shembull", kompania: "Shembull GH" },
      { platforma: "lever", slug: "shembull", kompania: "Shembull LV", rajoni: "eu" },
      { platforma: "workable", slug: "shembull", kompania: "Shembull WK" },
      { platforma: "personio", slug: "shembull", kompania: "Shembull PS" },
    ],
  }));
  assert.deepEqual(r.gabime, []);
  assert.equal(r.listaEPjesshme, undefined);
  const titujt = r.shpalljet.map((s) => s.titulli).sort();
  assert.deepEqual(titujt, ["Customer Support Specialist", "Junior Accountant", "Office Assistant", "QA Engineer", "Software Development Engineer in Test (SDET)"]);
  const sdet = r.shpalljet.find((s) => s.titulli.startsWith("Software"))!;
  assert.equal(sdet.qyteti, "Prishtina");
  assert.equal(sdet.atribuimi, "Shembull GH · Greenhouse");
  assert.equal(sdet.burimiUrl, "https://job-boards.greenhouse.io/shembull/jobs/5000000001");
  assert.match(sdet.trupi ?? "", /- Experience with Cypress/);
  const remote = r.shpalljet.find((s) => s.titulli === "Customer Support Specialist")!;
  assert.equal(remote.remote, true);
  assert.equal(remote.qyteti, null);
  assert.ok(r.shpalljet.every((s) => s.id_e_jashtme.length <= 80));
  assert.ok(shf.kerkuar.slice(0, 3).every((k) => k.op?.api === true), "API-të e ATS-ve pa robots.txt, me pauzë");
});

Deno.test("ATS: një tabelë e rënë → gabim te raporti, lista e pjesshme (asgjë s'mbyllet), të tjerat lexohen", async () => {
  const shf = iRreme({ "https://boards-api.greenhouse.io/v1/boards/shembull/jobs": "greenhouse-tabela.json" });
  const r = await ats(shf, opsionet({
    ats: [
      { platforma: "lever", slug: "s-ka", kompania: "S'ka" },
      { platforma: "greenhouse", slug: "shembull", kompania: "Shembull" },
    ],
  }));
  assert.equal(r.listaEPjesshme, true);
  assert.match(r.gabime[0], /lever\/s-ka/);
  assert.equal(r.shpalljet.length, 2);
});

Deno.test("Vendi i punës te ATS dhe id-të e shkurtra", async () => {
  assert.deepEqual(vendiIPunes("Prishtina, Kosovo"), { qyteti: "Prishtina", remote: false });
  assert.deepEqual(vendiIPunes("Kosovo"), { qyteti: "Kosovë", remote: false });
  assert.deepEqual(vendiIPunes("Remote - EMEA"), { qyteti: null, remote: true });
  assert.deepEqual(vendiIPunes(null, true), { qyteti: null, remote: true });
  assert.equal(vendiIPunes("Remote - US"), null);
  assert.equal(vendiIPunes("Berlin, Germany"), null);
  const id = idEShkurter("gh-" + "x".repeat(200));
  assert.ok(id.length <= 80);
  assert.equal(id, idEShkurter("gh-" + "x".repeat(200)), "e qëndrueshme");
  const t = await lexoTabelenATS(iRreme({ "https://api.lever.co/v0/postings/a": "lever-tabela.json" }), { platforma: "lever", slug: "a", kompania: "A" });
  assert.equal(t.length, 2);
});

// ---------------------------------------------------------------- OSCE

Deno.test("OSCE: vetëm Misioni në Kosovë nga /latest-jobs; afati nga faqja; lista gjithmonë e pjesshme", async () => {
  const shf = iRreme({
    "https://vacancies.osce.org/latest-jobs": "osce-latest.html",
    "https://vacancies.osce.org/jobs/national-programme-assistant-g5-9001": "osce-puna.html",
    "https://vacancies.osce.org/jobs/driver-g2-9003": "osce-puna.html",
  });
  const r = await osce(shf, opsionet());
  assert.equal(r.neListe, 3);
  assert.equal(r.listaEPjesshme, true);
  assert.deepEqual(r.shpalljet.map((s) => s.id_e_jashtme), ["9001", "9003"]);
  const [a, b] = r.shpalljet;
  assert.equal(a.kompania, "OSCE Mission in Kosovo");
  assert.equal(a.qyteti, "Prishtine / Pristina");
  assert.equal(a.afati, "2026-12-17");
  assert.equal(a.atribuimi, "OSCE");
  assert.equal(b.qyteti, "Gjilan / Gnjilane");
  assert.equal(afatiIOSCE("<li>Closing Date: Jan 3, 2027</li>"), "2027-01-03");
  assert.equal(afatiIOSCE("pa datë"), null);
  const rr = neRresht(a, "2026-11-29T03:00:00Z", "2026-11-29");
  assert.equal(rr?.qyteti, "Prishtinë");
});

// ---------------------------------------------------------------- Jobicy, Himalayas

Deno.test("Jobicy: kredi 'Jobicy', linku origjinal, remote; pa UK-only dhe pa senior", async () => {
  const r = await jobicy(iRreme({ "https://jobicy.com/api/v2/remote-jobs": "jobicy.json" }), opsionet());
  assert.equal(r.neListe, 3);
  assert.equal(r.shpalljet.length, 1);
  const [s] = r.shpalljet;
  assert.equal(s.linku, "https://jobicy.com/jobs/900001-junior-frontend-developer");
  assert.equal(s.burimiUrl, s.linku);
  assert.equal(s.atribuimi, "Jobicy");
  assert.equal(s.remote, true);
  const rr = neRresht(s, "2026-11-29T03:00:00Z", "2026-11-29");
  assert.equal(rr?.qyteti, "Remote");
  assert.equal(rr?.remote, true);
  assert.equal(rr?.attribution, "Jobicy");
  assert.equal(rr?.source_url, "https://jobicy.com/jobs/900001-junior-frontend-developer");
});

Deno.test("Himalayas: 'Apliko' = applicationLink; faqja e tyre si source_url; afati nga expiryDate; pa fushë = jashtë", async () => {
  const r = await himalayas(iRreme({ "https://himalayas.app/jobs/api/search": "himalayas-1.json" }), opsionet());
  assert.equal(r.neListe, 2);
  assert.equal(r.listaEPjesshme, undefined, "totalCount = sa u lexuan");
  assert.equal(r.shpalljet.length, 1, "vullnetari s'ka fushë pune");
  const [s] = r.shpalljet;
  assert.equal(s.linku, "https://himalayas.app/companies/remote-fiktive/jobs/customer-support-associate?utm_source=api");
  assert.equal(s.burimiUrl, "https://himalayas.app/companies/remote-fiktive/jobs/customer-support-associate");
  assert.equal(s.atribuimi, "Himalayas");
  assert.equal(s.afati, "2027-01-28");
  assert.equal(s.kompania, "Remote Fiktive");
});

// ---------------------------------------------------------------- Bundesagentur

Deno.test("Bundesagentur: vetëm Gjermania, vetëm fushat e WP7, vendi 'Gjermani', client-id publik, lista e pjesshme", async () => {
  const shf = iRreme({ "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs": "bundesagentur.json" });
  const r = await bundesagentur(shf, opsionet({ kufiri: 200 }));
  assert.equal(r.listaEPjesshme, true);
  assert.equal(r.neListe, 2, "Austria s'numërohet");
  assert.equal(r.shpalljet.length, 1, "'Wir suchen Dich' s'ka fushë");
  const [s] = r.shpalljet;
  assert.equal(s.vendi, "Gjermani");
  assert.equal(s.qyteti, "Hamburg");
  assert.equal(s.kompania, "Handel Fiktiv GmbH");
  assert.equal(s.linku, "https://www.arbeitsagentur.de/jobsuche/jobdetail/10000-1234567890-S");
  assert.equal(s.atribuimi, "Bundesagentur für Arbeit");
  assert.deepEqual(shf.kerkuar[0].op?.koka, { "X-API-Key": "jobboerse-jobsuche" });
  assert.match(shf.kerkuar[0].url, /angebotsart=4/);
  assert.equal(neRresht(s, "2026-11-29T03:00:00Z", "2026-11-29")?.vendi, "Gjermani");
});

Deno.test("Bundesagentur: kufiri respektohet", async () => {
  const r = await bundesagentur(iRreme({ "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs": "bundesagentur.json" }), opsionet({ kufiri: 1 }));
  assert.equal(r.neListe, 1);
});

// ---------------------------------------------------------------- konkursi, ReliefWeb

Deno.test("konkursi: vetëm të hapurat (status 2, afati s'ka kaluar); POST; qyteti nga komuna", async () => {
  const shf = iRreme({ "https://konkursi.rks-gov.net/api/job/getJobPostings/sq": "konkursi.json" });
  const r = await konkursi(shf, opsionet());
  assert.deepEqual(r.teParaIds, ["konkursi-91001", "konkursi-91004"]);
  assert.equal(r.listaEPjesshme, undefined, "më pak se 100 rreshta: lista e plotë");
  const [a, b] = r.shpalljet;
  assert.equal(a.qyteti, "Prizren");
  assert.equal(a.kompania, "Komuna Prizren");
  assert.equal(a.afati, "2026-12-27");
  assert.equal(a.linku, "https://konkursi.rks-gov.net/advertisement/details?refNumber=RN00091001");
  assert.equal(b.qyteti, "Kosovë");
  assert.deepEqual(shf.kerkuar[0].op?.trupi, { first: 0, rows: 100, items: [], sorts: [] });
  assert.equal(qytetiIInstitucionit("Komuna e Gjakovës"), "Gjakovës");
  assert.equal(qytetiIInstitucionit(null), "Kosovë");
});

Deno.test("ReliefWeb: pa RELIEFWEB_APPNAME anashkalohet pa kërkesë; me të lexon Kosovën", async () => {
  const shf = iRreme({ "https://api.reliefweb.int/v2/jobs": "reliefweb.json" });
  const pa = await reliefweb(shf, opsionet());
  assert.equal(pa.neListe, 0);
  assert.equal(shf.kerkuar.length, 0);
  const me = await reliefweb(shf, opsionet({ reliefwebAppname: "karriera-test" }));
  assert.match(shf.kerkuar[0].url, /appname=karriera-test/);
  assert.equal(me.shpalljet.length, 1);
  assert.equal(me.shpalljet[0].qyteti, "Pristina");
  assert.equal(me.shpalljet[0].afati, "2026-12-20");
  assert.equal(me.shpalljet[0].atribuimi, "ReliefWeb");
});
