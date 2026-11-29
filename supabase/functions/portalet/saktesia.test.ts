// Provat e rregullimeve pas QA-së (29.11): kartat /jobs?id=N, kompania e vërtetë, dublikatat sipas qytetit, fushat,
// titujt e gjatë, kërkesat pa AI dhe parserët e portaleve te "Sill linkun tënd". Pa rrjet: vetëm fixtures/*.
//   deno test --node-modules-dir=none --allow-read supabase/functions/portalet/saktesia.test.ts
import assert from "node:assert/strict";

import { type Kategoria, kategoriaEPunes } from "../_shared/kategorite.ts";
import { nxirrNgaHtml } from "../lexo-linkun/nxirr.ts";
import {
  dataNgaTekstiShqip,
  faktetEAPRK,
  faktetEKosovajob,
  faktetNgaFaqja,
  kompaniaNgaKarta,
  kosovajob,
  trupiNgaFaqja,
  type Lexuesi,
  type OpsionetEBurimit,
} from "./burimet.ts";
import { eshteENjejta, gjejRolin, gjurma, hiqDublikatat, neRresht, normalizoQytetin, prej, roliIPunes, type RreshtiPunes, type ShpalljaBruto } from "./harta.ts";
import { kerkesatPaAI } from "./kerkesat.ts";

const fixture = (emri: string) => Deno.readTextFileSync(new URL(`./fixtures/${emri}`, import.meta.url));

function iRreme(harta: Record<string, string>): Lexuesi & { kerkuar: string[] } {
  const kerkuar: string[] = [];
  const gjej = (url: string) => {
    kerkuar.push(url);
    const emri = harta[url];
    if (!emri) throw new Error(`HTTP 404: ${url}`);
    return fixture(emri);
  };
  return { kerkuar, merr: (url) => Promise.resolve().then(() => gjej(url)), merrJSON: (url) => Promise.resolve().then(() => JSON.parse(gjej(url))) };
}
const opsionet = (n: Partial<OpsionetEBurimit> = {}): OpsionetEBurimit => ({ teGjitha: true, eshteERe: () => true, maksDetaje: 20, log: () => {}, ...n });

// ---------------------------------------------------------------- 1. KosovaJob: kartat /jobs?id=N

Deno.test("KosovaJob: kartat e promovuara /jobs?id=N lexohen; pa kompani presin faqen (s'hyjnë me emër të sajuar)", async () => {
  const shf = iRreme({ "https://kosovajob.com/": "kosovajob-lista.html" });
  const r = await kosovajob(shf, opsionet({ maksDetaje: 0 }));
  assert.equal(r.neListe, 6);
  assert.ok(r.teParaIds.includes("kosovajob-90005"));
  const ids = r.shpalljet.map((s) => s.id_e_jashtme);
  assert.ok(!ids.includes("90005"), "karta /jobs?id=N s'ka kompani në listë");
  assert.match(r.gabime.join(" "), /1 shpallje presin/);
});

Deno.test("KosovaJob: karta /jobs?id=N me faqen e plotë hyn me kompaninë e faqes", async () => {
  const shf = iRreme({ "https://kosovajob.com/": "kosovajob-lista.html", "https://kosovajob.com/jobs?id=90005": "kosovajob-puna.html" });
  const r = await kosovajob(shf, opsionet({ eshteERe: (_p, id) => id === "90005" }));
  assert.equal(r.shpalljet.length, 1);
  const [s] = r.shpalljet;
  assert.equal(s.linku, "https://kosovajob.com/jobs?id=90005");
  assert.equal(s.titulli, "IT System Engineer (m/w/d)", "titulli i kartës mbetet");
  assert.equal(s.kompania, "Studio Shembull SH.P.K.");
  assert.equal(s.meDetaje, true);
});

// ---------------------------------------------------------------- 3. Kompania

Deno.test("Kompania: nga logo e kartës kur e ka; nga slug-u vetëm si rezervë (pa detaje); /jobs?id=N → null", () => {
  const lista = fixture("kosovajob-lista.html");
  const karta = (id: string) => lista.split(`jobID="${id}"`)[1].split('<div class="jobListCnts')[0];
  assert.equal(kompaniaNgaKarta(karta("90006"), "https://kosovajob.com/banka-per-biznes/zyrtar-e-i-e-kredive"), "Banka për Biznes");
  assert.equal(kompaniaNgaKarta(karta("90002"), "https://kosovajob.com/firma-fiktive/asistente-ne-administrate"), "Firma Fiktive");
  assert.equal(kompaniaNgaKarta(karta("90005"), "https://kosovajob.com/jobs?id=90005"), null);
});

Deno.test("Rreshti nga lista ka detaje_me = null (plotësohet më vonë); nga faqja ka kohën", () => {
  const baza: ShpalljaBruto = {
    portali: "kosovajob", id_e_jashtme: "1", linku: "https://kosovajob.com/a/b", titulli: "Kontabilist/e", kompania: "A B",
    qyteti: "Pejë", afati: null, kategoria: null, orari: null, teksti: null, trupi: null,
  };
  assert.equal(neRresht(baza, "2026-11-29T05:00:00Z", "2026-11-29")?.detaje_me, null);
  assert.equal(neRresht({ ...baza, meDetaje: true }, "2026-11-29T05:00:00Z", "2026-11-29")?.detaje_me, "2026-11-29T05:00:00Z");
});

Deno.test("Faqja e KosovaJob: titulli, kompania, qyteti, afati ('Skadon më 20 dhjetor 2026'), teksti", () => {
  const f = faktetEKosovajob(fixture("kosovajob-puna.html"));
  assert.equal(f.titulli, "Zhvillues React");
  assert.equal(f.kompania, "Studio Shembull SH.P.K.");
  assert.equal(f.qyteti, "Prishtinë");
  assert.equal(f.afati, "2026-12-20");
  assert.match(f.trupi ?? "", /- Njohuri të Git/);
  assert.equal(dataNgaTekstiShqip("Skadon më 3 nëntor 2026"), "2026-11-03");
  assert.equal(dataNgaTekstiShqip("Skadon së shpejti"), null);
  const p = faktetNgaFaqja("kosovajob", fixture("kosovajob-puna.html"));
  assert.equal(p?.kompania, "Studio Shembull SH.P.K.");
  assert.equal(faktetNgaFaqja("kosovajob", "<html></html>"), null);
  assert.equal(faktetNgaFaqja("telegrafi", fixture("telegrafi-puna-e-shkurter.html"))?.kompania, "Market Fiktiv");
});

// ---------------------------------------------------------------- 2. Dublikatat: i njëjti qytet

const rresht = (n: Partial<ShpalljaBruto>) =>
  neRresht(
    {
      portali: "telegrafi", id_e_jashtme: "x", linku: "https://jobs.telegrafi.com/x", titulli: "Sektorist/e", kompania: "Market Fiktiv",
      qyteti: "Pejë", afati: null, kategoria: null, orari: null, teksti: null, trupi: null, ...n,
    },
    "2026-11-29T05:00:00Z",
    "2026-11-29",
  ) as RreshtiPunes;

Deno.test("Dublikatat: e njëjta firmë + titull në dy qytete = dy punë; në të njëjtin qytet = një", () => {
  const peje = rresht({ id_e_jashtme: "1", linku: "https://jobs.telegrafi.com/1" });
  const gjakove = rresht({ id_e_jashtme: "2", linku: "https://jobs.telegrafi.com/2", qyteti: "Gjakovë" });
  const peja2 = rresht({ id_e_jashtme: "3", linku: "https://jobs.telegrafi.com/3", qyteti: "Peja" });
  assert.equal(eshteENjejta(peje, gjakove), false);
  assert.equal(eshteENjejta(peje, peja2), true);
  const { unike, dublikata } = hiqDublikatat([peje, gjakove, peja2]);
  assert.deepEqual(unike.map((r) => r.id), ["telegrafi-1", "telegrafi-2"]);
  assert.deepEqual(dublikata, [{ mbajtur: "telegrafi-1", hequr: "telegrafi-3" }]);
  assert.equal(gjurma("Sektorist/e", "Market Fiktiv SH.P.K."), gjurma("Sektorist/e", "Market Fiktiv"));
});

// ---------------------------------------------------------------- 5. Titujt e gjatë, "Disa lokacione"

Deno.test("Titulli > 120 pritet te fjala e fundit, me '…', jo në mes të fjalës", () => {
  const gjate =
    "Rishpallje - Ekspert/e për Mbështetjen e Procesit të Hartimit të Planit Lokal të Veprimit në Mjedis (PLVM) 2027–2031 për Komunën e Mitrovicës së Jugut";
  const t = prej(gjate, 3, 120, "x");
  assert.ok(t.length <= 120, `${t.length}`);
  assert.ok(t.endsWith("…"));
  assert.ok(gjate.startsWith(t.slice(0, -1)));
  assert.match(t.slice(0, -1), /\S$/);
  assert.ok(gjate[t.length - 1] === " " || gjate.length === t.length - 1, "prerja bie te një hapësirë");
  assert.equal(prej("Kamarier/e", 3, 120, "x"), "Kamarier/e");
  assert.equal(normalizoQytetin("Disa lokacione"), "Disa qytete");
  assert.equal(normalizoQytetin("Lokacione të ndryshme"), "Disa qytete");
  assert.equal(normalizoQytetin("Prishtinë, Prizren"), "Prishtinë, Prizren");
});

// ---------------------------------------------------------------- 4. Fushat

const TITUJT: [string, Kategoria][] = [
  ["IT System Engineer (m/w/d)", "teknologji"],
  ["Network Engineer - IP Core Team", "teknologji"],
  ["IT First Level Helpdesk / IT-Clientsupport (m/w/d)", "teknologji"],
  ["Full-stack Developer / Software Engineer", "teknologji"],
  ["Zyrtar/e i/e TI-së", "teknologji"],
  ["Technical Support Specialist", "teknologji"],
  ["Senior SAP Consultant (m/f/d)", "teknologji"],
  ["Kontabilist/e (Pejë)", "financa"],
  ["Zyrtar/e i/e Auditimit të Brendshëm", "financa"],
  ["Kalkulant", "financa"],
  ["Teller / Ekipi i Zëvendësimit (Albi, Prishtinë) (Lipjan)", "financa"],
  ["Shitës/e (Prishtinë)", "shitje"],
  ["Sektorist/e (Gjakovë)", "shitje"],
  ["Merchandiser (Prizren)", "shitje"],
  ["Menaxher/e i/e Dyqanit (Podujevë)", "shitje"],
  ["Telefon - Kundenberater (m/w/d) (Homeoffice)", "shitje"],
  ["Customer Experience Specialist – German", "shitje"],
  ["Outbound Agent (m/w/d)", "shitje"],
  ["Shankist/e (Prishtinë)", "hoteleri"],
  ["Runner (Prishtinë)", "hoteleri"],
  ["Pastruese", "hoteleri"],
  ["Kuzhinier/e", "hoteleri"],
  ["Recepsioniste", "zyre"],
  ["Zyrtar/e Ligjor/e", "zyre"],
  ["Junior Recruiter", "zyre"],
  ["Project Manager", "zyre"],
  ["Zyrtar/e i/e Prokurimit", "zyre"],
  ["Nëpunës të Shërbimit Publik - QKMF", "shendetesi"],
  ["Infermier/e", "shendetesi"],
  ["PRE K Teacher", "arsim"],
  ["Edukatore (3)", "arsim"],
  ["eLearning Specialist", "arsim"],
  ["Kujdestare (Dado)", "arsim"],
  ["Hidroinstalues (2) (Belgjikë)", "teknike"],
  ["Monter, Serviser", "teknike"],
  ["Rrobaqepëse, Qëndistare", "teknike"],
  ["Operator në Kantericë, Operator në CNC, Punëtor në Paketimin e Mobiljeve (2)", "teknike"],
  ["Vozitës (Kategoria C)", "transport"],
  ["Korrier (Podujevë)", "transport"],
  ["Postier/e (Alb/Srb)", "transport"],
  ["Përgjegjës për Stoqe", "transport"],
  ["Brand Manager", "marketing"],
  ["Video Editor/e (2)", "marketing"],
  ["Photographer & Videographer", "marketing"],
  ["Vende të lira pune (Gjilan)", "tjeter"],
  ["Sigurim Fizik (2)", "tjeter"],
];

Deno.test(`Fushat: ${TITUJT.length} tituj të vërtetë (KosovaJob 28.11) → fusha e pritur`, () => {
  const gabim = TITUJT.filter(([t, k]) => kategoriaEPunes(t) !== k).map(([t, k]) => `${t}: ${kategoriaEPunes(t)} ≠ ${k}`);
  assert.deepEqual(gabim, []);
});

Deno.test("Roli: punët IT janë SWE; 'Paid Product Tester' s'është SWE", () => {
  for (const t of ["IT System Engineer (m/w/d)", "Network Engineer - IP Core Team", "IT First Level Helpdesk", "Zyrtar/e i/e TI-së", "Administrator i Sistemeve"]) {
    assert.equal(gjejRolin(t), "SWE", t);
  }
  assert.equal(gjejRolin("Paid Product Tester (Remote)"), null);
  assert.equal(roliIPunes("Paid Product Tester (Remote)", null, true), "Tjetër");
  assert.notEqual(kategoriaEPunes("Paid Product Tester (Remote)"), "teknologji");
  assert.equal(gjejRolin("QA Tester"), "SWE");
});

Deno.test("Fushat te kampioni i vërtetë (436 tituj të KosovaJob): 'tjeter' nën 25%", () => {
  const titujt = fixture("titujt-kosovajob-2811.txt").split("\n").filter((r) => r && !r.startsWith("#"));
  const pune = titujt.filter((t) => roliIPunes(t, null, true) !== null);
  const tjeter = pune.filter((t) => kategoriaEPunes(t, roliIPunes(t, null, true)) === "tjeter").length;
  const perqindja = (100 * tjeter) / pune.length;
  console.log(`  kampioni: ${pune.length} punë, ${tjeter} "tjeter" (${perqindja.toFixed(1)}%)`);
  assert.ok(pune.length > 380);
  assert.ok(perqindja < 25, `${perqindja.toFixed(1)}%`);
});

// ---------------------------------------------------------------- 8. Kërkesat pa AI

Deno.test("Kërkesat pa AI: pikat e shkurtra nën 'Detyrat', 'Kërkesat', 'Ofrojmë'; e gjata (> 10 fjalë) hidhet", () => {
  const trupi = trupiNgaFaqja("kosovajob", fixture("kosovajob-puna.html")) ?? "";
  const k = kerkesatPaAI({ titulli: "Zhvillues React", kompania: "Studio Shembull", qyteti: "Prishtinë", orari: "Full Time" }, trupi);
  assert.ok(k);
  assert.deepEqual(k.detyrat, ["Ndërton ekranet e aplikacionit web", "Shkruan teste për komponentët"]);
  assert.deepEqual(k.kerkesat, ["Përvojë 2+ vjet me React dhe TypeScript", "Njohuri të Git", "Anglisht e mirë"]);
  assert.deepEqual(k.perfitimet, ["Orar fleksibil"]);
  assert.equal(k.pervoja, "2+ vjet");
  assert.deepEqual(k.gjuhet, ["Anglisht"]);
  assert.match(k.permbledhja, /Studio Shembull, Prishtinë/);
  assert.equal(kerkesatPaAI({ titulli: "x", kompania: "y", qyteti: "z" }, "Një paragraf pa pika dhe pa tituj."), null);
});

// ---------------------------------------------------------------- 6. "Sill linkun tënd": parserët e portaleve, pa AI

Deno.test("Sill linkun: KosovaJob, Telegrafi dhe APRK lexohen pa AI (burimi 'portal')", () => {
  const kj = nxirrNgaHtml(fixture("kosovajob-puna.html"), "https://kosovajob.com/jobs?id=90001");
  assert.equal(kj.burimi, "portal");
  assert.equal(kj.titulli, "Zhvillues React");
  assert.equal(kj.kompania, "Studio Shembull SH.P.K.");
  assert.match(kj.teksti, /Njohuri të Git/);

  const tg = nxirrNgaHtml(fixture("telegrafi-puna-e-shkurter.html"), "https://jobs.telegrafi.com/companies/market-fiktiv/jobs/sektoriste-b");
  assert.equal(tg.burimi, "portal");
  assert.equal(tg.titulli, "Sektorist/e");
  assert.equal(tg.kompania, "Market Fiktiv");
  assert.equal(tg.qyteti, "Pejë");

  const a = nxirrNgaHtml(fixture("aprk-puna.html"), "https://aprk.rks-gov.net/JobSeeker/VacancyDetailsOpen/72");
  assert.equal(a.burimi, "portal");
  assert.equal(a.titulli, "Asistent/e administrativ/e");
  assert.equal(a.kompania, "Firma Fiktive SH.P.K.");
  assert.equal(a.qyteti, "Ferizaj");
  assert.match(a.teksti, /Niveli i edukimit: Shkollë e mesme/);

  // E njëjta faqe në një host tjetër: rruga e përgjithshme (pa parserin e portalit).
  assert.notEqual(nxirrNgaHtml(fixture("kosovajob-puna.html"), "https://shembull.example/x").burimi, "portal");
  assert.deepEqual(faktetEAPRK("<html>pa detaje</html>"), { titulli: null, kompania: null, qyteti: null, teksti: "" });
});
