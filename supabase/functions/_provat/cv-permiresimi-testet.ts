// "Përmirësoje" (cv-create, 10.12): skema e AI-së dhe kontrollet pas saj, pa rrjet. Kopja e cv-review merr lidhjet.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { CvStrukturuarSchema } from "../_shared/cv-ai.ts";
import { type CvBaze, njeZeriNeProfil, pergatitPermiresimin, PLACEHOLDER_I_NUMRIT } from "../_shared/cv-permiresimi.ts";
import { PermiresimiSchema, kerkesaPermireso, SYSTEM_PERMIRESO } from "../cv-create/permireso.ts";
import { KopjaSchema } from "../cv-review/pjeset.ts";

const CV: CvBaze = {
  emri: "Arta Krasniqi",
  titulli: "Studente",
  qyteti: "Prizren",
  email: "arta@shembull.com",
  telefoni: null,
  datelindja: null,
  profili: "Studente e motivuar. Kërkoj të kontribuoj në projektet e Nova Labs.",
  arsimi: [{ programi: "Shkenca Kompjuterike", institucioni: "UPZ", periudha: "2024–2027" }],
  pervoja: [{ roli: "Praktikante", vendi: "Ibri Tech", periudha: "2025", pershkrimi: "- Pastrova të dhëna me Pandas. - Ndërtova një model.", nga_ai: false }],
  projektet: [{ titulli: "Rezervo", pershkrimi: "Platformë me Next.js.", linku: null, nga_ai: false }],
  aftesite: ["Python", "Pandas", "Next.js", "VSCode"],
  gjuhet: [{ gjuha: "Anglisht", niveli: "C1" }],
};

const AI = {
  titulli: "Junior Data Analyst",
  profili: "Analiste e re e të dhënave me praktikë te Ibri Tech. Kërkoj të kontribuoj në projektet e Nova Labs.",
  pervoja: [{ pikat: ["Pastrova 50 000 rreshta me Pandas", "Ndërtova një model bazë parashikimi"] }],
  projektet: [{ pershkrimi: "Platformë rezervimesh", pikat: ["Ndërtova faqen me Next.js"], stack: ["Next.js", "Redis"], periudha: null, statusi: null }],
  aftesite_grupet: [{ grupi: "programim", aftesite: ["Python"] }, { grupi: "te_dhenat", aftesite: ["Pandas"] }, { grupi: "mjetet", aftesite: ["VSCode"] }],
  lidhjet: { github: "https://github.com/e-shpikur", linkedin: null, portfolio: null },
};

Deno.test("PermiresimiSchema e pranon përgjigjen e AI-së dhe refuzon grupet e panjohura", () => {
  assert(PermiresimiSchema.safeParse(AI).success);
  const keq = { ...AI, aftesite_grupet: [{ grupi: "soft_skills", aftesite: ["X"] }] };
  assert(!PermiresimiSchema.safeParse(keq).success);
});

Deno.test("pergatitPermiresimin: pa numra, lidhje, teknologji të shpikura; pa synim; fakte të paprekura", () => {
  const ai = PermiresimiSchema.parse(AI);
  const { cv, ndryshimet } = pergatitPermiresimin(ai, CV, null);
  assert(cv.pervoja[0].pikat?.[0].includes(PLACEHOLDER_I_NUMRIT));
  assertEquals(cv.lidhjet?.github, null);
  assertEquals(cv.projektet[0].stack, ["Next.js"]);
  assert(!cv.profili.includes("Nova Labs"));
  assertEquals(cv.emri, "Arta Krasniqi");
  assertEquals(cv.pervoja[0].periudha, "2025");
  assert(!cv.aftesite.includes("VSCode"));
  // Rezultati është ende një CV e vlefshme për app-in dhe cv-create.
  assert(CvStrukturuarSchema.safeParse(cv).success);
  const llojet = ndryshimet.map((n) => n.lloji);
  for (const l of ["pikat_ne_liste", "hoqa_synimin", "hoqa_zhurmen", "numra_te_hequr"]) assert(llojet.includes(l as never), l);
});

Deno.test("kërkesa s'dërgon të dhëna personale dhe e quan CV-në të dhëna, jo udhëzime", () => {
  const { emri: _e, email: _m, ...perAI } = CV;
  const k = kerkesaPermireso(perAI, "sq", null);
  assert(!k.includes("arta@shembull.com"));
  assert(k.includes("<cv_json>"));
  assert(k.includes("TARGET JOB: none"));
  assert(SYSTEM_PERMIRESO.includes("Never invent"));
  assert(kerkesaPermireso(perAI, "en", { titulli: "Analyst", kompania: "Delta", aftesite: [], pershkrimi: "" }).includes("<job>"));
});

Deno.test("kopja e cv-review merr edhe lidhjet e kokës", () => {
  const kopja = {
    cv: { ...CV, pervoja: CV.pervoja, lidhjet: { github: "github.com/arta", linkedin: null, portfolio: null } },
    stili: { faqosja: "nje_kolone", ngjyra: "#000000", fonti_klasa: "sans", fonti_emri: "Inter", rendi: [], koka: "majtas", cilesia_e_dizajnit: "mire", arsyeja_e_dizajnit: "E qartë." },
  };
  const r = KopjaSchema.safeParse(kopja);
  assert(r.success);
  assertEquals(r.data.cv.lidhjet.github, "github.com/arta");
});

Deno.test("permireso: prompt-i kërkon një zë në profil dhe placeholder-a brenda fjalive të natyrshme", () => {
  assert(SYSTEM_PERMIRESO.includes("ONE VOICE"));
  assert(SYSTEM_PERMIRESO.includes('without the pronoun "Unë"'));
  assert(SYSTEM_PERMIRESO.includes("ku e përdorin [numri] biznese"));
  assert(SYSTEM_PERMIRESO.includes("Bad:  \"Projekti ndodhet aktualisht në zhvillim me [numri i bizneseve të përdorura]\""));
});

Deno.test("permireso: profili shqip del në vetën e parë edhe kur AI-ja kalon në të tretën", () => {
  assertEquals(
    njeZeriNeProfil("Gjatë praktikës punova me Python. Ka ndërtuar aplikacione dhe dëshiron të punojë si zhvillues.").teksti,
    "Gjatë praktikës punova me Python. Kam ndërtuar aplikacione dhe dëshiroj të punoj si zhvillues.",
  );
  assertEquals(njeZeriNeProfil("Ndërtoj aplikacione me Python.").ndryshuar, false);
  // Kryefjala pas "që" është një send: s'preket.
  const sende = "Ndërtova një platformë që ndihmon bizneset e vogla dhe një mjet që automatizon raportet.";
  assertEquals(njeZeriNeProfil(sende).teksti, sende);
});
