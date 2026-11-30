import assert from "node:assert/strict";
import { test } from "node:test";
import { FILTRI_BOSH, filtroPunet } from "../src/lib/filtri-punet.ts";
import { eshteHeshtje } from "../src/lib/intervista/heshtja.ts";
import { eshteRaport, gjuhaEIntervistes } from "../src/lib/intervista/tipet.ts";
import { zgjidhZerin } from "../src/lib/intervista/zeriLokal.ts";
import { celesiILidhjes, pastroCertifikaten } from "../src/lib/meso-logjika.ts";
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

test("QA: new interviews stay in English even when the profile or link requests another language", () => {
  assert.equal(gjuhaEIntervistes("de", "sq"), "en");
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

test("QA B09: report validation rejects a null pressure moment", { todo: "Results dereference each pressure moment" }, () => {
  assert.equal(eshteRaport(report), true);
  assert.equal(eshteRaport({ ...report, presioni: { momentet: [null], permbledhja: "", keshilla: "" } }), false);
});

test("QA B12: equivalent YouTube watch and short URLs share a catalog key", { todo: "Short URLs bypass the YouTube ID branch" }, () => {
  assert.equal(celesiILidhjes("https://youtu.be/A1b2C3d4E5f"), celesiILidhjes("https://www.youtube.com/watch?v=A1b2C3d4E5f"));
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
