// Kontrollet pas AI-së te "Përmirësoje" (supabase/functions/_shared/cv-permiresimi.ts, 10.12): s'shpik numra, lidhje,
// teknologji ose aftësi; heq fjalinë për një kompani tjetër; pikat si listë; "çka ndryshoi" nga para/pas.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  gjejSynimin,
  lidhjaELejuar,
  njeZeriNeProfil,
  pastroNumrat,
  pergatitPermiresimin,
  PLACEHOLDER_I_NUMRIT,
  tekstiIPlote,
} from "../supabase/functions/_shared/cv-permiresimi.ts";
import { AI_SHEMBULL, CV_SHEMBULL } from "./fixtures/cv-shembull.mjs";

const lloji = (ndryshimet, l) => ndryshimet.find((n) => n.lloji === l);

test("pa shpikje: numri që s'është në CV bëhet placeholder; placeholder-at e AI-së mbeten", () => {
  const { cv, ndryshimet } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  const pikat = cv.pervoja[0].pikat;
  assert.match(pikat[0], /\[sa rreshta të dhënash\]/);
  assert.doesNotMatch(pikat[1], /87/);
  assert.ok(pikat[1].includes(PLACEHOLDER_I_NUMRIT));
  assert.doesNotMatch(cv.projektet[0].pikat.join(" "), /\b12\b/);
  assert.equal(lloji(ndryshimet, "numra_te_hequr")?.numri, 2);
});

test("pa shpikje: lidhjet, teknologjitë dhe aftësitë vetëm nga CV-ja", () => {
  const { cv, hequr } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  assert.equal(cv.lidhjet.github, "https://github.com/arta-shembull");
  assert.equal(cv.lidhjet.linkedin, null); // AI-ja e shpiku
  assert.equal(hequr.lidhje, 1);
  assert.deepEqual(cv.projektet[0].stack, ["Next.js", "Supabase"]); // pa Docker
  assert.ok(!cv.aftesite.includes("TensorFlow"));
  assert.equal(cv.projektet[0].periudha, null); // "2023" s'është te CV-ja
});

test("faktet e origjinalit s'preken: koka, rolet, vendet, periudhat, arsimi, gjuhët", () => {
  const { cv } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  for (const k of ["emri", "email", "telefoni", "qyteti", "datelindja"]) assert.equal(cv[k], CV_SHEMBULL[k]);
  assert.deepEqual(cv.arsimi, CV_SHEMBULL.arsimi);
  assert.deepEqual(cv.gjuhet, CV_SHEMBULL.gjuhet);
  assert.equal(cv.pervoja[0].roli, CV_SHEMBULL.pervoja[0].roli);
  assert.equal(cv.pervoja[0].periudha, CV_SHEMBULL.pervoja[0].periudha);
  // Titulli i origjinalit, pa "(projekt aktiv)" kur statusi del veç.
  assert.equal(cv.projektet[0].titulli, "Rezervo – platformë rezervimesh");
  assert.equal(cv.projektet[0].statusi, "aktiv");
  assert.equal(cv.projektet[1].titulli, CV_SHEMBULL.projektet[1].titulli);
  assert.equal(cv.projektet[0].linku, CV_SHEMBULL.projektet[0].linku);
});

test("pikat: listë (jo paragraf), `pershkrimi` në sinkron, dhe ndryshimi 'pikat_ne_liste'", () => {
  const { cv, ndryshimet } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  assert.equal(cv.pervoja[0].pikat.length, 3);
  assert.equal(cv.pervoja[0].pershkrimi, cv.pervoja[0].pikat.join("\n"));
  assert.ok(cv.pervoja[0].pikat.every((p) => !p.startsWith("-")));
  assert.equal(lloji(ndryshimet, "pikat_ne_liste")?.numri, 1);
  assert.equal(lloji(ndryshimet, "pikat_me_folje")?.numri, 5);
  // "[sa rreshta të dhënash]" i AI-së + dy numra të shpikur që u bënë "[shkruaj numrin]".
  assert.equal(lloji(ndryshimet, "vend_per_numra")?.numri, 3);
});

test("pa AI pika: përshkrimi origjinal ndahet në listë, s'humbet", () => {
  const ai = { ...AI_SHEMBULL, pervoja: [] };
  const { cv } = pergatitPermiresimin(ai, CV_SHEMBULL, null);
  assert.equal(cv.pervoja[0].pikat.length, 3);
  assert.match(cv.pervoja[0].pikat[0], /^Pastrim/);
});

test("aftësitë në grupe: VSCode hiqet dhe raportohet; asnjë aftësi e CV-së s'humbet", () => {
  const { cv, ndryshimet } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  assert.deepEqual(
    cv.aftesite_grupet.map((g) => g.grupi),
    ["programim", "te_dhenat", "framework", "mjetet"],
  );
  assert.ok(!cv.aftesite.includes("VSCode"));
  assert.deepEqual(lloji(ndryshimet, "hoqa_zhurmen"), { lloji: "hoqa_zhurmen", numri: 1, detaji: "VSCode" });
  assert.equal(lloji(ndryshimet, "aftesite_ne_grupe")?.numri, 4);
  const pa = CV_SHEMBULL.aftesite.filter((a) => a !== "VSCode");
  for (const a of pa) assert.ok(cv.aftesite.includes(a), a);
  // AI-ja harroi një aftësi: shtohet te "tjeter".
  const harroi = { ...AI_SHEMBULL, aftesite_grupet: AI_SHEMBULL.aftesite_grupet.slice(0, 1) };
  const r = pergatitPermiresimin(harroi, CV_SHEMBULL, null);
  assert.ok(r.cv.aftesite_grupet.at(-1).aftesite.includes("Vercel"));
});

test("pa synim të mbetur: fjalia për 'Nova Labs' hiqet kur s'ka punë të zgjedhur", () => {
  const { cv, ndryshimet } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null);
  assert.doesNotMatch(cv.profili, /Nova Labs/);
  assert.match(cv.profili, /Ibri Tech/); // vendi i punës i CV-së mbetet
  assert.equal(lloji(ndryshimet, "hoqa_synimin")?.detaji, "Nova Labs Prishtina");
  assert.equal(lloji(ndryshimet, "pershtatur"), undefined);
});

test("me punë të zgjedhur: kompania e asaj pune lejohet, çdo tjetër jo", () => {
  const puna = { titulli: "Junior Data Analyst", kompania: "Nova Labs Prishtina", aftesite: ["Python"] };
  const { cv, ndryshimet } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, puna);
  assert.match(cv.profili, /Nova Labs/);
  assert.equal(lloji(ndryshimet, "pershtatur")?.detaji, "Junior Data Analyst");
  const tjeter = { ...puna, kompania: "Delta Soft" };
  assert.doesNotMatch(pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, tjeter).cv.profili, /Nova Labs/);
});

test("gjejSynimin: vetëm fjalitë që i drejtohen një organizate të huaj", () => {
  const lejuar = "ibri tech\nuniversiteti i prizrenit\npython\nkosovë";
  assert.equal(gjejSynimin("Dua të kontribuoj në zhvillimin e aplikacioneve me Python.", lejuar), null);
  assert.equal(gjejSynimin("I want to contribute to Acme Corp.", lejuar)?.emri, "Acme Corp");
  assert.equal(gjejSynimin("Kam punuar te Ibri Tech.", lejuar), null);
});

test("pastroNumrat dhe lidhjaELejuar", () => {
  const burimi = tekstiIPlote(CV_SHEMBULL);
  assert.equal(pastroNumrat("C1 dhe 2027", burimi).hequr, 0);
  assert.equal(pastroNumrat("ES6 dhe 3D", burimi).hequr, 0); // pjesë e fjalës
  assert.deepEqual(pastroNumrat("rriti shitjet 30% për [sa klientë]", burimi), {
    teksti: `rriti shitjet ${PLACEHOLDER_I_NUMRIT} për [sa klientë]`,
    hequr: 1,
  });
  assert.equal(lidhjaELejuar("www.github.com/arta-shembull/", burimi, "github.com"), "https://github.com/arta-shembull");
  assert.equal(lidhjaELejuar("github.com/arta-shembull", burimi, "linkedin.com"), null);
  assert.equal(lidhjaELejuar("github.com/dikush-tjeter", burimi), null);
});

test("një zë në profil: veta e parë pa \"Unë\", edhe kur AI-ja kalon në vetën e tretë", () => {
  const z = (t) => njeZeriNeProfil(t).teksti;
  assert.equal(
    z("Gjatë praktikës te Ibri Tech punova me Python. Ka ndërtuar aplikacione me React dhe dëshiron të punojë si zhvillues web."),
    "Gjatë praktikës te Ibri Tech punova me Python. Kam ndërtuar aplikacione me React dhe dëshiroj të punoj si zhvillues web.",
  );
  assert.equal(
    z("Studente e Shkencave Kompjuterike që ndërton produkte web. Gjatë praktikës pastroi të dhëna me Python."),
    "Jam studente e Shkencave Kompjuterike që ndërton produkte web. Gjatë praktikës pastrova të dhëna me Python.",
  );
  // Pas "që" / "i cili" / "e cila" kryefjala është një send: folja s'preket.
  const sende = "Ndërtova një platformë që ndihmon bizneset e vogla dhe një mjet që automatizon raportet.";
  assert.deepEqual(njeZeriNeProfil(sende), { teksti: sende, ndryshuar: false });
  const tecilat = "Krijova një aplikacion i cili analizon shpenzimet dhe një faqe e cila prezanton menunë, që ka ndihmuar stafin.";
  assert.equal(z(tecilat), tecilat);
  assert.equal(z("Unë jam student. Unë kam përvojë me Django."), "Jam student. Kam përvojë me Django.");
  // Emrat s'preken ("Python" mbaron me "-on"); profili që është tashmë në vetën e parë mbetet i njëjtë.
  const mire = "Ndërtoj aplikacione me Python dhe dua të punoj në një ekip produkti.";
  assert.deepEqual(njeZeriNeProfil(mire), { teksti: mire, ndryshuar: false });
});

test("një zë: pergatitPermiresimin e ndreq profilin shqip; anglishtja s'preket", () => {
  const { cv, hequr } = pergatitPermiresimin(AI_SHEMBULL, CV_SHEMBULL, null, "sq");
  assert.match(cv.profili, /^Jam studente /);
  assert.match(cv.profili, /pastrova dhe vizualizova/);
  assert.doesNotMatch(cv.profili, /(?<!\p{L})(pastroi|vizualizoi)(?!\p{L})/u);
  assert.equal(hequr.zeri, 1);
  const en = { ...AI_SHEMBULL, profili: "Computer Science student who builds web apps with Python." };
  assert.equal(pergatitPermiresimin(en, CV_SHEMBULL, null, "en").cv.profili, en.profili);
});
