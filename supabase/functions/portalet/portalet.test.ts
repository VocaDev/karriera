// Provat e importit nga portalet, pa rrjet dhe pa AI: shfletuesi është i rremë dhe kthen fixture-a (fixtures/*).
//   deno test --node-modules-dir=none --allow-read=supabase/functions/portalet/fixtures supabase/functions/portalet/portalet.test.ts
// Fixture-at kanë strukturën e vërtetë të faqeve (28.11.2026) me të dhëna të sajuara (kompani fiktive).
import assert from "node:assert/strict";

import {
  aprk,
  dataNeKosove,
  dataNgaAspNet,
  jobPostingNgaNext,
  kosovajob,
  lexoBurimet,
  RADHA,
  telegrafi,
  trupiNgaFaqja,
  type Lexuesi,
  type OpsionetEBurimit,
  type RezultatiIBurimit,
} from "./burimet.ts";
import { eshtePune, hiqDublikatat, neRresht, roliIPunes, type RreshtiPunes, type ShpalljaBruto } from "./harta.ts";

const fixture = (emri: string) => Deno.readTextFileSync(new URL(`./fixtures/${emri}`, import.meta.url));

/** Shfletues i rremë: URL → fixture. Çdo URL tjetër = HTTP 404 (si `merr` i vërtetë). Numëron kërkesat. */
function iRreme(harta: Record<string, string>): Lexuesi & { kerkuar: string[] } {
  const kerkuar: string[] = [];
  const gjej = (url: string) => {
    kerkuar.push(url);
    const emri = harta[url];
    if (!emri) throw new Error(`HTTP 404: ${url}`);
    return fixture(emri);
  };
  return {
    kerkuar,
    merr: (url: string) => Promise.resolve().then(() => gjej(url)),
    merrJSON: (url: string) => Promise.resolve().then(() => JSON.parse(gjej(url)) as unknown),
  };
}

function opsionet(ndrysho: Partial<OpsionetEBurimit> = {}): OpsionetEBurimit {
  return { teGjitha: true, eshteERe: () => true, maksDetaje: 20, log: () => {}, ...ndrysho };
}

const DITA = "2026-11-28";
const TANI = "2026-11-28T05:00:00.000Z";

// ---------------------------------------------------------------- KosovaJob

Deno.test("KosovaJob: lista → id-të e para, kandidatët (pa trajnime), detajet e plota për të parën", async () => {
  const shf = iRreme({
    "https://kosovajob.com/": "kosovajob-lista.html",
    "https://kosovajob.com/studio-shembull/zhvillues-react": "kosovajob-puna.html",
  });
  const r = await kosovajob(shf, opsionet({ maksDetaje: 1 }));
  assert.equal(r.neListe, 6, "karta e dyfishtë (jobID 90001) numërohet një herë");
  assert.deepEqual(r.teParaIds, ["kosovajob-90001", "kosovajob-90002", "kosovajob-90003", "kosovajob-90004", "kosovajob-90005", "kosovajob-90006"]);
  assert.equal(r.kandidate, 5, "Trajnim 1 Ditorë s'është vend pune");
  // maksDetaje 1: e para me detaje, dy të tjerat vetëm nga lista (kompania nga slug-u).
  assert.equal(r.shpalljet.length, 4, "/jobs?id=N pa kompani pret faqen");
  assert.equal(r.paDetaje, 3);
  const [plote, ngaLista] = r.shpalljet;
  assert.equal(plote.kompania, "Studio Shembull SH.P.K.");
  assert.equal(plote.kategoria, "Teknologji Informative");
  assert.equal(plote.orari, "Full Time");
  assert.equal(plote.afati, "2026-12-20");
  assert.match(plote.trupi ?? "", /- Përvojë 2\+ vjet me React/);
  assert.equal(ngaLista.kompania, "Firma Fiktive");
  assert.equal(ngaLista.qyteti, "Prizren");
  assert.equal(shf.kerkuar.length, 2, "vetëm lista + një faqe detajesh");
});

Deno.test("KosovaJob: shpallja e njohur s'rihapet; vetëm HARTA kur teGjitha = false", async () => {
  const shf = iRreme({ "https://kosovajob.com/": "kosovajob-lista.html" });
  const r = await kosovajob(shf, opsionet({ teGjitha: false, eshteERe: () => false }));
  assert.equal(r.kandidate, 3, "React + IT System Engineer (SWE), asistente (Asistent/PR); kamarieri dhe zyrtari i kredive jashtë HARTA-s");
  assert.deepEqual(r.teNjohura.map((t) => t.id), ["kosovajob-90001", "kosovajob-90002", "kosovajob-90005"]);
  assert.equal(r.shpalljet.length, 0);
  assert.equal(shf.kerkuar.length, 1);
});

// ---------------------------------------------------------------- Telegrafi

Deno.test("Telegrafi: JobPosting nga të dy format e Next.js (copë teksti dhe __html)", () => {
  const gjate = jobPostingNgaNext(fixture("telegrafi-puna-e-gjate.html"));
  assert.equal(gjate?.title, "Zhvillues/e Frontend (React)");
  assert.equal(gjate?.hiringOrganization?.name, "Studio Shembull");
  const shkurter = jobPostingNgaNext(fixture("telegrafi-puna-e-shkurter.html"));
  assert.equal(shkurter?.title, "Sektorist/e");
  assert.equal(jobPostingNgaNext("<html><body>pa të dhëna</body></html>"), null);
  assert.match(trupiNgaFaqja("telegrafi", fixture("telegrafi-puna-e-gjate.html")) ?? "", /- Përvojë me React dhe TypeScript/);
});

Deno.test("Telegrafi: sitemap → vetëm linqet e shpalljeve, pa dyfishim; faktet nga faqja", async () => {
  const shf = iRreme({
    "https://jobs.telegrafi.com/sitemap.xml": "telegrafi-sitemap.xml",
    "https://jobs.telegrafi.com/companies/studio-shembull/jobs/zhvillues-e-frontend-react-aaaaaaaa00004000800000000000000a":
      "telegrafi-puna-e-gjate.html",
    "https://jobs.telegrafi.com/companies/market-fiktiv/jobs/sektoriste-bbbbbbbb00004000800000000000000b":
      "telegrafi-puna-e-shkurter.html",
  });
  const r = await telegrafi(shf, opsionet());
  assert.equal(r.neListe, 3);
  assert.equal(r.kandidate, 2, "trajnimi s'hapet");
  const [react, sektorist] = r.shpalljet;
  assert.equal(react.id_e_jashtme, "aaaaaaaa00004000800000000000000a");
  assert.equal(react.kompania, "Studio Shembull");
  assert.equal(react.qyteti, "Prishtinë");
  assert.equal(react.afati, "2026-12-12", "22:59:59Z = 23:59:59 në Kosovë, e njëjta ditë");
  assert.equal(react.orari, "Full time");
  assert.equal(sektorist.titulli, "Sektorist/e");
  assert.equal(sektorist.kompania, "Market Fiktiv");
  assert.equal(sektorist.afati, "2026-11-30");
});

Deno.test("Telegrafi: pa kompani në listë, kandidatët mbi kufirin presin (s'hyjnë gjysmë të zbrazët)", async () => {
  const shf = iRreme({ "https://jobs.telegrafi.com/sitemap.xml": "telegrafi-sitemap.xml" });
  const r = await telegrafi(shf, opsionet({ maksDetaje: 0 }));
  assert.equal(r.shpalljet.length, 0);
  assert.equal(r.paDetaje, 0);
  assert.match(r.gabime.join(" "), /2 shpallje presin/);
});

// ---------------------------------------------------------------- APRK

Deno.test("APRK: JSON-i publik → shpallje pa faqe detajesh; jashtë vendit dhe pa ID anashkalohen", async () => {
  const shf = iRreme({ "https://aprk.rks-gov.net/JobSeeker/Vacancies?page=1": "aprk-faqja-1.json" });
  const r = await aprk(shf, opsionet({ eshteERe: (_p, id) => id !== "73" }));
  assert.equal(r.neListe, 3);
  assert.deepEqual(r.teParaIds, ["aprk-72", "aprk-73", "aprk-74"]);
  assert.equal(r.kandidate, 2, "Murator (AbroadEmployment) s'hyn");
  assert.deepEqual(r.teNjohura, [{ id: "aprk-73", afati: null }]);
  const [s] = r.shpalljet;
  assert.equal(s.titulli, "Asistent/e administrativ/e");
  assert.equal(s.kompania, "Firma Fiktive SH.P.K.");
  assert.equal(s.linku, "https://aprk.rks-gov.net/JobSeeker/VacancyDetailsOpen/72");
  assert.equal(s.afati, "2026-11-30", "23:00Z = mesnatë në Kosovë");
  assert.equal(shf.kerkuar.length, 1);
  assert.ok(!r.listaEPjesshme, "lista u lexua e tëra");
});

Deno.test("APRK: kur ka më shumë faqe se kufiri, lista shënohet e pjesshme (asgjë s'mbyllet prej saj)", async () => {
  for (const [faqet, ePjesshme] of [[5, false], [6, true]] as const) {
    const kerkuar: string[] = [];
    const shf: Lexuesi = {
      merr: () => Promise.reject(new Error("s'pritej")),
      merrJSON: (url: string) => {
        kerkuar.push(url);
        return Promise.resolve({ totalPages: faqet, Results: [{ ID: kerkuar.length, Title: "Pastruese", AbroadEmployment: true }] });
      },
    };
    const r = await aprk(shf, opsionet());
    assert.equal(kerkuar.length, 5);
    assert.equal(r.neListe, 5);
    assert.equal(r.listaEPjesshme === true, ePjesshme, `${faqet} faqe`);
  }
});

Deno.test("Datat: ASP.NET /Date()/ dhe ISO në ditën e Kosovës", () => {
  assert.equal(dataNgaAspNet("/Date(1795993200000)/"), "2026-11-30");
  assert.equal(dataNgaAspNet("/Date(-62135596800000)/"), null);
  assert.equal(dataNgaAspNet(null), null);
  assert.equal(dataNeKosove("2026-12-31T23:30:00Z"), "2027-01-01");
  assert.equal(dataNeKosove("2026-12-31"), "2026-12-31");
  assert.equal(dataNeKosove("jo data"), null);
});

// ---------------------------------------------------------------- Izolimi i gabimeve

Deno.test("Një burim i prishur s'i ndal të tjerët", async () => {
  const bosh = (portali: RezultatiIBurimit["portali"]): RezultatiIBurimit => ({
    portali, neListe: 1, kandidate: 0, shpalljet: [], teNjohura: [], dublikataNgaLista: [], teParaIds: [], paDetaje: 0, gabime: [],
  });
  const { rezultatet, teDeshtuara } = await lexoBurimet(["kosovajob", "telegrafi", "aprk"], iRreme({}), () => opsionet(), {
    kosovajob: () => Promise.resolve(bosh("kosovajob")),
    telegrafi: () => Promise.reject(new Error("HTTP 503: https://jobs.telegrafi.com/sitemap.xml")),
    aprk: () => Promise.resolve(bosh("aprk")),
  });
  assert.deepEqual(rezultatet.map((r) => r.portali), ["kosovajob", "aprk"]);
  assert.deepEqual(teDeshtuara, [{ portali: "telegrafi", gabimi: "HTTP 503: https://jobs.telegrafi.com/sitemap.xml" }]);
});

Deno.test("RADHA: vetëm burimet e lejuara (pa PortalPune, OfertaPune)", () => {
  assert.deepEqual(RADHA, ["kosovajob", "telegrafi", "aprk", "konkursi", "osce", "ats", "jobicy", "himalayas", "bundesagentur", "reliefweb"]);
  for (const p of ["portalpune", "ofertapune"]) assert.ok(!RADHA.includes(p as never), p);
});

// ---------------------------------------------------------------- Harta: roli, fusha, dublikatat

const bruto = (ndrysho: Partial<ShpalljaBruto>): ShpalljaBruto => ({
  portali: "kosovajob",
  id_e_jashtme: "1",
  linku: "https://kosovajob.com/a/b",
  titulli: "Kamarier/e",
  kompania: "Restorant Fiktiv",
  qyteti: "Pejë",
  afati: "2026-12-10",
  kategoria: null,
  orari: null,
  teksti: null,
  trupi: null,
  ...ndrysho,
});

Deno.test("Roli: HARTA kur titulli i ngjan, 'Tjetër' për fushat e tjera, null për trajnime", () => {
  assert.equal(roliIPunes("Zhvillues React", null, true), "SWE");
  assert.equal(roliIPunes("Asistente në administratë", null, true), "Asistent/PR");
  assert.equal(roliIPunes("Kamarier/e", null, true), "Tjetër");
  assert.equal(roliIPunes("Kamarier/e", null, false), null);
  assert.equal(roliIPunes("Trajnim 1 Ditorë", null, true), null);
  assert.equal(eshtePune("Thirrje për oferta: pajisje IT"), false);
  assert.equal(eshtePune("Praktikant në IT (trainee)"), true);
});

Deno.test("Rreshti 'Tjetër': përmbledhja me fushën nga _shared/kategorite.ts; i skaduari s'hyn", () => {
  const r = neRresht(bruto({}), TANI, DITA, true);
  assert.ok(r);
  assert.equal(r.roli, "Tjetër");
  assert.equal(r.id, "kosovajob-1");
  assert.match(r.pershkrimi, /^Punë në fushën "Hoteleri, gastronomi dhe turizëm" te Restorant Fiktiv, Pejë\./);
  assert.equal(neRresht(bruto({ afati: "2026-11-27" }), TANI, DITA, true), null);
  assert.equal(neRresht(bruto({}), TANI, DITA, false), null);
});

Deno.test("Dublikatat: i njëjti link, ose titull + kompani + qytet mes portaleve", () => {
  const rresht = (ndrysho: Partial<ShpalljaBruto>) => neRresht(bruto(ndrysho), TANI, DITA, true) as RreshtiPunes;
  const a = rresht({ id_e_jashtme: "1", titulli: "Zhvillues React", kompania: "Studio Shembull SH.P.K.", qyteti: "Prishtinë" });
  const b = rresht({
    portali: "telegrafi",
    id_e_jashtme: "x1",
    linku: "https://jobs.telegrafi.com/companies/s/jobs/z-x1",
    titulli: "Zhvillues React",
    kompania: "Studio Shembull",
    qyteti: "Prishtina",
  });
  const c = rresht({ id_e_jashtme: "2", linku: "https://kosovajob.com/a/b", titulli: "Recepsionist/e", kompania: "Hoteli Tjetër" });
  const d = rresht({ id_e_jashtme: "3", linku: "https://kosovajob.com/c/d", titulli: "Recepsionist/e", kompania: "Hoteli Tjetër", qyteti: "Gjakovë" });
  const { unike, dublikata } = hiqDublikatat([a, b, c, d]);
  assert.deepEqual(unike.map((r) => r.id), ["kosovajob-1", "kosovajob-3"]);
  assert.deepEqual(dublikata, [
    { mbajtur: "kosovajob-1", hequr: "telegrafi-x1" }, // titull + kompani (pa SH.P.K.) + qytet
    { mbajtur: "kosovajob-1", hequr: "kosovajob-2" }, // i njëjti link
  ]);
});
