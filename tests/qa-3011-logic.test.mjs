import assert from "node:assert/strict";
import { test } from "node:test";
import { FILTRI_BOSH, filtroPunet } from "../src/lib/filtri-punet.ts";
import { eshteHeshtje } from "../src/lib/intervista/heshtja.ts";
import { eshteRaport, gjuhaEIntervistes } from "../src/lib/intervista/tipet.ts";
import { zgjidhZerin } from "../src/lib/intervista/zeriLokal.ts";
import { celesiILidhjes, eshteNeYouTube, idEVideos, pastroCertifikaten } from "../src/lib/meso-logjika.ts";
import { fushatPerRuajtje, ngaRreshti, vetemFushat } from "../src/lib/profili-detajet-logjika.ts";
import { pasRegjistrimit } from "../src/lib/regjistrimi.ts";
import { trajto } from "../supabase/functions/fshi-llogarine/logjika.ts";

test("QA: immediate sign-up session proceeds without the email confirmation state", () => {
  assert.deepEqual(pasRegjistrimit({ user: { id: "qa-user" } }), { gjendja: "hyri" });
});

test("QA: saved jobs filter intersects open status, city and bookmarks", () => {
  const jobs = ["eligible", "closed", "other-city", "unsaved"].map((id) => ({
    id, titulli: "Developer", qyteti: id === "other-city" ? "Pejë" : "Prishtinë",
    pershkrimi: "", burimi: "portal", private: false, kerkesat: null,
  }));
  const filters = { ...FILTRI_BOSH, qyteti: "Prishtinë", vetemTeHapura: true, vetemTeRuajturat: true };
  const context = {
    teRuajturat: new Set(["eligible", "closed", "other-city"]),
    kategoria: () => "teknologji",
    neQytet: (city, wanted) => city === wanted,
    eHapur: (job) => job.id !== "closed",
  };
  assert.deepEqual(filtroPunet(jobs, filters, context).map(({ id }) => id), ["eligible"]);
});

test("QA: a new interview uses the language of the link, then the profile, then Albanian", () => {
  assert.equal(gjuhaEIntervistes("de", "sq"), "de");
  assert.equal(gjuhaEIntervistes(undefined, "en"), "en");
  assert.equal(gjuhaEIntervistes(undefined, undefined), "sq");
});

test("QA: a missing mic reading alone never marks the answer silent, and an unavailable English voice falls back to the system", () => {
  assert.equal(eshteHeshtje(null), false);
  assert.equal(eshteHeshtje(0), true);
  assert.equal(zgjidhZerin([{ identifier: "qa-de", language: "de-DE", quality: "Default" }], "en"), undefined);
});

const report = {
  versioni: 1, nota: 75, permbledhja: "Keep practising.", tri_hapat_e_radhes: [],
  pergjigjet: [],
  gatishmeria: { id: null, para: null, pas: null, ke: [], mungon: [], arsyeja: "" },
  puna: { id: "qa-job", titulli: "Developer", kompania: "QA" },
  gjuha: "en", modeli: "qa",
};

test("QA B09: report validation rejects a null pressure moment", () => {
  assert.equal(eshteRaport(report), true);
  assert.equal(eshteRaport({ ...report, presioni: null }), true);
  assert.equal(eshteRaport({ ...report, puna: { ...report.puna, id: " " } }), false);
  assert.equal(eshteRaport({ ...report, puna: { ...report.puna, id: 42 } }), false);
  assert.equal(eshteRaport({ ...report, puna: { ...report.puna, id: "other/job" } }), false);
  assert.equal(eshteRaport({ ...report, presioni: {
    momentet: [{ nr: 1, qasja: "sfide", pyetja: "How?", si_u_pergjigj: "Clearly." }], permbledhja: "", keshilla: "",
  } }), true);
  assert.equal(eshteRaport({ ...report, presioni: { momentet: [null], permbledhja: "", keshilla: "" } }), false);
});

test("QA B12: equivalent YouTube watch and short URLs share a catalog key", () => {
  assert.equal(celesiILidhjes("https://youtu.be/A1b2C3d4E5f"), celesiILidhjes("https://www.youtube.com/watch?v=A1b2C3d4E5f"));
  assert.equal(idEVideos("https://m.youtube.com/shorts/A1b2C3d4E5f?feature=share"), "A1b2C3d4E5f");
  assert.equal(eshteNeYouTube("https://youtu.be/A1b2C3d4E5f?t=10"), true);
  assert.equal(eshteNeYouTube("https://youtu.be.example/A1b2C3d4E5f"), false);
});

test("QA: certificate rejects a future issue date on the device calendar", () => {
  const result = pastroCertifikaten(
    { emri: "SQL", leshuesi: "QA", data: "01.12.2026", linku: "" },
    new Date(2026, 10, 30, 23, 55),
  );
  assert.equal(result.ok, false);
  assert.ok(result.gabimet.data);
});

test("QA: profile patch keeps deliberate clears and omits untouched legacy fields", () => {
  const base = ngaRreshti({ qyteti: "Prishtinë", remote: true, gjuhet: [null] });
  const edits = { qyteti: null, remote: false, gjuhet: undefined };
  const fields = fushatPerRuajtje(true, edits);
  assert.deepEqual(vetemFushat({ ...base, ...edits }, fields), { qyteti: null, remote: false });
  assert.equal(fushatPerRuajtje(false, edits), null);
});

test("QA: unconfirmed account deletion stops before any storage or account writes", async () => {
  const req = new Request("https://qa.example.com/delete", {
    method: "POST",
    headers: { Authorization: "Bearer qa-only" },
    body: JSON.stringify({ konfirmo: "" }),
  });
  const noWrite = async () => assert.fail("Deletion reached storage or Auth without confirmation");
  const result = await trajto(req, {
    kushEshte: async () => ({ id: "00000000-0000-4000-8000-000000000001", email: null }),
    listo: noWrite,
    fshiSkedaret: noWrite,
    fshiPerdoruesin: noWrite,
    teMbrojtura: ["demo@example.com"],
  });
  assert.equal(result.status, 400);
});

test("QA B05: changing the link drops its autofill and preserves manual edits", async () => {
  const { fushatEShpalljes } = await import("../src/lib/sill-linkun-logjika.ts");
  const a = { linku: "https://jobs.example/a", titulli: "Developer", kompania: "Employer A", qyteti: "Pejë", pershkrimi: "Old description" };
  assert.deepEqual(fushatEShpalljes(a.linku, a, {}), {
    titulli: "Developer", kompania: "Employer A", qyteti: "Pejë", teksti: "Old description",
  });
  assert.deepEqual(fushatEShpalljes("https://jobs.example/b", a, { titulli: "Manual title" }), {
    titulli: "Manual title", kompania: "", qyteti: "", teksti: "",
  });
  assert.equal(fushatEShpalljes(a.linku, a, { kompania: "" }).kompania, "");
});

test("QA B06: retries share an unresolved upload and can reconcile after failure", async () => {
  const { ngarkimiNjeHere } = await import("../src/lib/cv-ngarkimi-logjika.ts");
  const radha = new Map();
  let calls = 0;
  let fail;
  const start = () => {
    calls++;
    return new Promise((_, reject) => { fail = reject; });
  };
  const first = ngarkimiNjeHere(radha, "same-attempt", start);
  assert.equal(ngarkimiNjeHere(radha, "same-attempt", start), first);
  assert.equal(calls, 1);
  fail(new Error("offline"));
  await assert.rejects(first, /offline/);
  assert.equal(await ngarkimiNjeHere(radha, "same-attempt", async () => "existing row"), "existing row");
});

test("QA B07: duplicate builder presses cannot skip a question or exceed the last step", async () => {
  const { hapiPasues } = await import("../src/lib/ndertuesi.ts");
  let step = hapiPasues(3, 3, 5);
  assert.equal(step, 4);
  step = hapiPasues(step, 3, 5);
  assert.equal(step, 4);
  assert.equal(hapiPasues(step, 4, 5), 4);
});

test("QA B03: late snapshots and failed older writes never override the newest bookmark", async () => {
  const { krijoGjendjenERuajtjes } = await import("../src/lib/ruajtura-logjika.ts");
  const g = krijoGjendjenERuajtjes();
  const read = g.filloLeximin();
  const save = g.filloShkrimin("job", true);
  const remove = g.filloShkrimin("job", false);
  assert.equal(g.mbaroShkrimin("job", save, true, false), false);
  assert.equal(g.gjendja().ids.has("job"), false);
  g.mbaroShkrimin("job", remove, false, true);
  g.mbaroLeximin(read, new Set(["job", "other"]));
  assert.deepEqual([...g.gjendja().ids], ["other"]);

  const undo = g.filloShkrimin("job", true);
  g.mbaroShkrimin("job", undo, true, true);
  const failed = g.filloShkrimin("job", false);
  g.mbaroShkrimin("job", failed, false, false);
  assert.equal(g.gjendja().ids.has("job"), true);
});

test("QA B19: the displayed and exported panel belongs to the selected cohort", async () => {
  const { paneliPerKohorten } = await import("../src/lib/raporti-qendres.ts");
  const all = { kohorta: "all", paneli: { count: 30 } };
  assert.equal(paneliPerKohorten(all, "year=2"), null);
  const year = { kohorta: "year=2", paneli: { count: 8 } };
  assert.equal(paneliPerKohorten(year, "year=2"), year.paneli);
  assert.equal(paneliPerKohorten(year, "all"), null);
});

test("QA B13: an edited certificate is distinct from an exact retry", async () => {
  const { certifikataENjejte } = await import("../src/lib/meso-logjika.ts");
  const saved = { emri: "SQL", leshuesi: "QA", data_leshimit: "2026-11-15", url: null };
  assert.equal(certifikataENjejte(saved, { ...saved }), true);
  assert.equal(certifikataENjejte(saved, { ...saved, emri: "SQL Advanced" }), false);
});

test("QA B21: signed photo URLs refresh before Supabase expiry", async () => {
  const { KOHA_E_LINKUT, linkuIFotosVlenDeri } = await import("../src/lib/foto-logjika.ts");
  assert.equal(linkuIFotosVlenDeri(1000), 1000 + (KOHA_E_LINKUT - 30) * 1000);
});

test("QA B16: newest chat page retains a cursor and merges older and realtime messages once", async () => {
  const { bashkoMesazhet, faqjaEMesazheve } = await import("../src/lib/bisedat-historia.ts");
  const data = "2026-11-30T12:00:00+00:00";
  const newest = Array.from({ length: 51 }, (_, n) => ({ id: String(501 - n), krijuar_me: data }));
  const page = faqjaEMesazheve(newest);
  assert.equal(page.mesazhet.length, 50);
  assert.equal(page.para.id, "452");
  const merged = bashkoMesazhet(page.mesazhet, [newest[50], newest[0]]);
  assert.equal(merged.length, 51);
  assert.equal(merged[0].id, "451");
  assert.equal(merged.at(-1).id, "501");
});

test("QA B23: a new CV score preserves the completed interview milestone", async () => {
  const { kaIntervistePerPune } = await import("../src/lib/kreu-logjika.ts");
  assert.equal(kaIntervistePerPune("2026-11-30T12:00:00Z", "cv"), true);
  assert.equal(kaIntervistePerPune(null, "cv"), false);
  assert.equal(kaIntervistePerPune(null, "intervista"), true);
});
