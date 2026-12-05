// Intervista "njerëzore" (05.12): përshëndetja sipas orës në Kosovë, hapja me një pyetje, fazat, kalimi te pyetjet e
// kandidatit dhe mbyllja. Pa rrjet, pa AI.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert@1.0.19";

import {
  eshteKthesaEPyetjeveTeKandidatit,
  fillimetEReagimeve,
  kaloTePyetjetEKandidatit,
  type KthesaEVendosur,
  type Konteksti,
  MBYLLJA_REZERVE,
  oraNeKosove,
  pjesaEDites,
  PYETJA_E_KANDIDATIT,
  pyetjaEPare,
  reagimiIMbylljes,
  rreshqitiNeShqip,
  SHEMBUJT_E_MBYLLJES,
  shenjatEBisedes,
  tekstiIFazes,
} from "../_shared/intervista-ai.ts";

// ---------- Koha e ditës ----------

Deno.test("ora: llogaritet në Kosovë, jo në zonën e serverit (UTC), edhe me orën verore", () => {
  assertEquals(oraNeKosove(new Date("2026-12-05T17:30:00Z")), 18); // dimër: UTC+1
  assertEquals(oraNeKosove(new Date("2026-07-01T16:30:00Z")), 18); // verë: UTC+2
});

Deno.test("pjesa e ditës: mëngjes · ditë · mbrëmje, me kufirin e mëngjesit sipas gjuhës", () => {
  const ne = (iso: string) => new Date(iso);
  assertEquals(pjesaEDites("sq", ne("2026-12-05T10:15:00+01:00")), "mengjes");
  assertEquals(pjesaEDites("sq", ne("2026-12-05T14:30:00+01:00")), "dite");
  assertEquals(pjesaEDites("sq", ne("2026-12-05T19:40:00+01:00")), "mbremje");
  assertEquals(pjesaEDites("sq", ne("2026-12-05T02:00:00+01:00")), "mbremje", "pas mesnate s'është mëngjes");
  assertEquals(pjesaEDites("en", ne("2026-12-05T11:30:00+01:00")), "mengjes", "anglisht: Good morning deri në 12");
  assertEquals(pjesaEDites("de", ne("2026-12-05T11:30:00+01:00")), "dite");
  assertEquals(pjesaEDites("sq", ne("2026-07-01T15:30:00Z")), "dite", "17:30 në verë");
});

Deno.test("hapja: përshëndetje sipas orës, emri, puna, rrjedha dhe NJË pyetje e lehtë", () => {
  const mbremje = pyetjaEPare("sq", "Junior Web Developer", "Dardania Soft", "arta", new Date("2026-12-05T19:40:00+01:00"));
  assert(mbremje.reagimi.startsWith("Mirëmbrëma, unë jam Arta."), mbremje.reagimi);
  assert(mbremje.reagimi.includes("Junior Web Developer te Dardania Soft"));
  assert(mbremje.reagimi.includes("në fund mund të më pyesni ju"), "kandidati e di që në fund ka radhën");
  assertEquals(mbremje.pyetja, "Për t'u njohur, na tregoni pak për veten.");
  assertFalse(mbremje.pyetja.includes(" dhe pse"), "pa dy pyetje në një");

  const arber = pyetjaEPare("en", "Junior Web Developer", "Dardania Soft", "arber", new Date("2026-12-05T09:20:00+01:00"));
  assert(arber.reagimi.startsWith("Good morning, I'm Arbër."), arber.reagimi);
  const de = pyetjaEPare("de", "Junior Web Developer", "Dardania Soft", "arta", new Date("2026-12-05T16:45:00+01:00"));
  assert(de.reagimi.startsWith("Guten Tag, ich bin Arta."), de.reagimi);
});

// ---------- Fazat ----------

Deno.test("fazat: pyetja kryesore 2 është motivimi, 3 kalimi te puna, vazhdimi mbetet te tema", () => {
  assert(tekstiIFazes(1, "vazhdo").includes("motivimin"));
  assert(tekstiIFazes(2, "zgjedh").includes("kalimi te puna"));
  assert(tekstiIFazes(4, "zgjedh").startsWith("Faza: puna."));
  assert(tekstiIFazes(1, "vazhdim").includes("vazhduese"));
});

// ---------- Pyetjet e kandidatit dhe mbyllja ----------

const konteksti: Konteksti = {
  puna: {
    id: "p",
    titulli: "Junior Web Developer",
    kompania: "Dardania Soft",
    qyteti: "Prishtinë",
    roli: "SWE",
    kategoria: "teknologji",
    pershkrimi: "",
    aftesite: ["React"],
  },
  cv: null,
  gatishmeria: null,
};
const mbyllur: KthesaEVendosur = { vazhdon: false, lloji: "pyetje", reagimi: "E qartë, faleminderit.", pyetja: "", nrIRi: 4, qasja: null };

Deno.test("kur pyetjet mbarojnë, intervista s'mbyllet: vjen 'A keni ndonjë pyetje për ne?' (një herë)", () => {
  const v = kaloTePyetjetEKandidatit(mbyllur, { konteksti, gjuha: "sq", nrAktual: 6 });
  assertEquals(v.vazhdon, true);
  assertEquals(v.pyetjetEKandidatit, true);
  assertEquals(v.lloji, "pyetje");
  assertEquals(v.pyetja, PYETJA_E_KANDIDATIT.sq.pyetja);
  assertEquals(v.reagimi, "E qartë, faleminderit.", "reagimi i modelit ndaj përgjigjes së fundit mbetet");
  assertEquals(v.nrIRi, 4, "numri i pyetjeve kryesore s'rritet (numëruesi i app-it s'kalon max)");
  assertEquals(v.qasja?.nr, 7);

  // Herën e dytë (flamuri është ruajtur) mbyllet vërtet.
  const pastaj = kaloTePyetjetEKandidatit(mbyllur, { konteksti: { ...konteksti, pyetjet_e_kandidatit: 7 }, gjuha: "sq", nrAktual: 9 });
  assertEquals(pastaj.vazhdon, false);
  assertEquals(pastaj.pyetjetEKandidatit, false);

  // Kur intervista vazhdon, asgjë s'ndryshon.
  const vazhdon: KthesaEVendosur = { ...mbyllur, vazhdon: true, pyetja: "Si e testuat?", nrIRi: 3 };
  assertEquals(kaloTePyetjetEKandidatit(vazhdon, { konteksti, gjuha: "sq", nrAktual: 4 }).pyetja, "Si e testuat?");
});

Deno.test("kur kandidati sapo pyeti diçka, ftesa i jep radhën pa e pyetur 'a keni pyetje' sikur s'pyeti", () => {
  const v = kaloTePyetjetEKandidatit(mbyllur, { konteksti, gjuha: "en", nrAktual: 6, kandidatiPyeti: true });
  assertEquals(v.pyetja, PYETJA_E_KANDIDATIT.en.tjeter);
});

Deno.test("kthesa e pyetjeve të kandidatit njihet vetëm me numrin e ruajtur", () => {
  assert(eshteKthesaEPyetjeveTeKandidatit({ pyetjet_e_kandidatit: 7 }, 7));
  assertFalse(eshteKthesaEPyetjeveTeKandidatit({ pyetjet_e_kandidatit: 7 }, 6));
  assertFalse(eshteKthesaEPyetjeveTeKandidatit({}, 7), "intervistat e vjetra s'e kanë");
  assertFalse(eshteKthesaEPyetjeveTeKandidatit({ pyetjet_e_kandidatit: "7" }, 7));
  assertFalse(eshteKthesaEPyetjeveTeKandidatit(null, 1));
});

Deno.test("mbyllja: tekst rezervë kur modeli s'u përgjigj ose ktheu bosh", () => {
  assertEquals(reagimiIMbylljes(null, "de"), MBYLLJA_REZERVE.de);
  assertEquals(reagimiIMbylljes({ shprehja: "buzeqeshje", reagimi: "   " }, "sq"), MBYLLJA_REZERVE.sq);
  assertEquals(reagimiIMbylljes({ shprehja: "buzeqeshje", reagimi: " Do t'ju njoftojmë. " }, "sq"), "Do t'ju njoftojmë.");
});

Deno.test("mbyllja në anglisht ose gjermanisht s'del shqip: shembujt janë në gjuhën e intervistës, rezerva kap rrëshqitjen", () => {
  for (const gjuha of ["en", "de"] as const) {
    const sh = SHEMBUJT_E_MBYLLJES[gjuha];
    assertFalse(rreshqitiNeShqip(`${sh.tjerat} ${sh.hapi} ${MBYLLJA_REZERVE[gjuha]}`), gjuha);
  }
  assertFalse(rreshqitiNeShqip("Code reviews are done on pull requests by teammates, and juniors get a mentor."));
  // Rasti i simulimit 05.12: intervista gjermane, mbyllja shqip.
  const shqip = "Mentori i ka tre muajt e parë, dhe ekipi ka pesë veta. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës.";
  assertEquals(reagimiIMbylljes({ shprehja: "buzeqeshje", reagimi: shqip }, "de"), MBYLLJA_REZERVE.de);
  assertEquals(reagimiIMbylljes({ shprehja: "buzeqeshje", reagimi: shqip }, "sq"), shqip);
});

// ---------- Shenjat e bisedës ----------

Deno.test("shenjat: pyetje e kandidatit dhe nervozizëm, pa alarme të rreme", () => {
  assert(shenjatEBisedes("Por më thoni, sa është paga për këtë pozitë?").pyeti);
  assert(shenjatEBisedes("Çfarë bën ekipi në muajin e parë?").pyeti);
  assert(shenjatEBisedes("Before we go further, could you tell me how code reviews work in your team?").pyeti);
  assert(shenjatEBisedes("Brauche ich im Job eigentlich Deutsch?").pyeti);
  assertFalse(shenjatEBisedes("E testova vetë në telefon dhe punoi.").pyeti);
  assert(shenjatEBisedes("Ëëë... më falni, jam pak nervoz.").nervoz);
  assert(shenjatEBisedes("Sorry, I'm not sure how to explain it.").nervoz);
  assertFalse(shenjatEBisedes("Kam bërë hyrjen me Supabase Auth dhe listën e punëve.").nervoz);
});

Deno.test("fillimet e reagimeve: tri fjalët e para, pa hapjen, vetëm të fundit", () => {
  const kthesat = [
    { nr: 1, reagimi: "Mirëmbrëma, unë jam Arta." },
    { nr: 2, reagimi: "E kuptoj, pra e bëtë vetë." },
    { nr: 3, reagimi: null },
    { nr: 4, reagimi: "Hmm, kjo tingëllon pak e përgjithshme." },
  ];
  assertEquals(fillimetEReagimeve(kthesat), ["E kuptoj, pra", "Hmm, kjo tingëllon"]);
});
