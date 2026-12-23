// Intervista "njerëzore" (05.12): përshëndetja sipas orës në Kosovë, hapja me një pyetje, fazat, kalimi te pyetjet e
// kandidatit dhe mbyllja. Pa rrjet, pa AI.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert@1.0.19";

import {
  eshteKthesaEPyetjeveTeKandidatit,
  fillimetEReagimeve,
  gjuhetNeShpallje,
  kaloTePyetjetEKandidatit,
  njePyetje,
  pagaUTha,
  paEmrinEVet,
  paPyetjeNeReagim,
  pastro,
  pyetPerGjuhen,
  pyetPerPagen,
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

// ---------- 06.12: kthesa të shkurtra, paga një herë, gabimet e shtypit ----------

Deno.test("pastrimi: shkronja e dyfishtë në fillim (edhe e madhe) dhe 'junionin'", () => {
  assertEquals(pastro("Mmirë, e kuptoj."), "Mirë, e kuptoj.");
  assertEquals(pastro("Për ssqarim"), "Për sqarim");
  assertEquals(pastro("Mentori e ndihmon junionin dhe juniorët."), "Mentori e ndihmon juniorin dhe juniorët.");
  assertEquals(pastro("Llogaria dhe rruga"), "Llogaria dhe rruga", "ll dhe rr janë shkronja shqipe");
});

Deno.test("një pyetje për kthesë: e dyta hiqet, pyetja e vetme s'preket", () => {
  assertEquals(njePyetje("Si e testuat? Dhe kush e shqyrtoi kodin?"), "Si e testuat? Dhe kush e shqyrtoi kodin?", "e para shumë e shkurtër");
  assertEquals(njePyetje("Si e testuat këtë formë? Kush e shqyrtoi kodin?"), "Si e testuat këtë formë?");
  assertEquals(njePyetje("Pse zgjodhët këtë punë?"), "Pse zgjodhët këtë punë?");
  assertEquals(njePyetje("Na tregoni pak për veten."), "Na tregoni pak për veten.");
});

Deno.test("paga: njihet pyetja dhe nëse u tha një herë që detajet i jep ekipi", () => {
  assert(pyetPerPagen("Sa është paga për këtë pozitë?"));
  assert(pyetPerPagen("A punohet të shtunën?"));
  assert(pyetPerPagen("What is the salary range?"));
  assert(pyetPerPagen("Wie ist das Gehalt?"));
  assertFalse(pyetPerPagen("E bëra formën e kontaktit me React."));
  assertFalse(pagaUTha([{ reagimi: "Mirë, tani te Excel-i." }, { reagimi: null }]));
  assert(pagaUTha([{ reagimi: "Detajet për pagën ua jep ekipi në hapin e radhës." }]));
  assert(pagaUTha([{ reagimi: "The team will share pay details at the next step." }]));
});

Deno.test("reagimi pa pyetje: pyetja e përsëritur te reagimi hiqet", () => {
  assertEquals(
    paPyetjeNeReagim("Pagën e sqaron ekipi në hapin e radhës. Tani më thoni, çfarë ju tërhoqi te kjo pozitë?", "Çfarë ju tërhoqi te kjo pozitë?"),
    "Pagën e sqaron ekipi në hapin e radhës.",
  );
  assertEquals(paPyetjeNeReagim("E kuptoj, pra e bëtë vetë.", "Si e testuat?"), "E kuptoj, pra e bëtë vetë.");
  assertEquals(paPyetjeNeReagim("A keni pyetje?", ""), "A keni pyetje?", "pa pyetje (mbyllja) s'preket");
  assertEquals(paPyetjeNeReagim("Vërtet?", "Si?"), "Vërtet?", "s'e lë bosh");
});

Deno.test("mbyllja s'e thërret intervistuesen me emrin e vet", () => {
  assertEquals(paEmrinEVet("Thanks, Arta. The team has five people.", "Arta"), "Thanks. The team has five people.");
  assertEquals(paEmrinEVet("Faleminderit, Arta, për pyetjet.", "Arta"), "Faleminderit, për pyetjet.");
  assertEquals(paEmrinEVet("Arta, ekipi ka pesë veta.", "Arta"), "Ekipi ka pesë veta.");
  assertEquals(paEmrinEVet("Unë jam Arta dhe punoj këtu.", "Arta"), "Unë jam Arta dhe punoj këtu.");
  assertEquals(paEmrinEVet("Danke, Arbër.", "Arbër"), "Danke.");
});

// ---------- Gjuhët që kërkon puna (24.12) ----------

Deno.test("gjuhët: vetëm ato që shpallja i përmend me emër; klientët nga Gjermania s'janë gjermanishtja", () => {
  const p = (kerkesat: string[], pershkrimi = "", aftesite: string[] = []) => gjuhetNeShpallje({ kerkesat, pershkrimi, aftesite });
  assertEquals(p(["Anglisht e mirë (dokumentacion, klientë nga Gjermania)"], "Aplikacione web për Kosovën dhe Gjermaninë."), ["anglisht"]);
  assertEquals(p(["React", "Git"], "Klientë gjermanë."), []);
  assertEquals(p(["Very good English and German skills"]), ["anglisht", "gjermanisht"]);
  assertEquals(p([], "We work with German clients in Germany."), []);
  assertEquals(p(["Gute Deutschkenntnisse"], "Kunden in Deutschland"), ["gjermanisht"]);
  assertEquals(p([], "", ["Gjermanisht B2", "Shqip"]), ["shqip", "gjermanisht"]);
});

Deno.test("gjuhët: pyetja e kandidatit kapet në tri gjuhë, përmendja pa pyetje jo", () => {
  for (const f of ["Brauchen Sie im Job Deutsch?", "Ok. A duhet gjermanishtja, apo mjafton anglisht?", "Do I need German for this job?", "Cila gjuhë përdoret në ekip?"]) assert(pyetPerGjuhen(f), f);
  for (const f of ["Mein Deutsch ist noch nicht so gut.", "Flas anglisht çdo ditë. A keni mentor?", "What does the team look like?"]) assertFalse(pyetPerGjuhen(f), f);
});
