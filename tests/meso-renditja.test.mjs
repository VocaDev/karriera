// Mëso+: rreshti i katalogut → burimi, dyfishimet, renditja sipas mungesave dhe hapi "Mëso" me artikuj të sjellë.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AFTESITE } from "../src/data/meso/aftesite.ts";
import { BURIMET } from "../src/data/meso/burimet.ts";
import {
  aftesiteEProfilit,
  bashkoBurimet,
  burimetPerAftesite,
  burimiNgaRreshti,
  celesiILidhjes,
  etiketaEPrejardhjes,
  mesoPerPunenMe,
  PA_BURIMET_JOKOMERCIALE,
  peshatEMungesave,
  renditSipasMungesave,
  shenjatEJashtme,
} from "../src/lib/meso-logjika.ts";

const TANI = new Date("2026-12-01T12:00:00Z");
const rreshti = (o = {}) => ({
  id: "ms.learn.x",
  burimi: "mslearn",
  lloji: "modul",
  titulli: "Query data",
  pershkrimi: "Pak SQL.",
  lidhja: "https://learn.microsoft.com/en-us/training/modules/x/?WT.mc_id=api_CatalogApi",
  kohezgjatja: 95,
  niveli: "beginner",
  gjuha: "en",
  aftesite: ["sql"],
  autori: "Microsoft Learn",
  foto: null,
  jo_komerciale: false,
  renditja: 3,
  perditesuar: "2026-11-30T04:10:00Z",
  ...o,
});

test("Rreshti i katalogut bëhet burim me etiketë, kohë dhe kredit", () => {
  const b = burimiNgaRreshti(rreshti(), TANI);
  assert.deepEqual(
    [b.id, b.prejardhja, b.koha, b.certifikata, b.fillestar, b.renditja, etiketaEPrejardhjes(b)],
    ["ms.learn.x", "mslearn", "1 h 35 min", "jo", true, 3, "Microsoft Learn"],
  );
  assert.equal(burimiNgaRreshti(rreshti({ lloji: "certifikim", burimi: "freecodecamp", id: "fcc.x" }), TANI).certifikata, "falas");
});

test("Rreshtat pa formën e pritur hidhen", () => {
  for (const o of [{ burimi: "tjeter" }, { lloji: "x" }, { titulli: " " }, { lidhja: "http://x.com" }, { aftesite: [] }, { gjuha: "de" }]) {
    assert.equal(burimiNgaRreshti(rreshti(o), TANI), null, JSON.stringify(o));
  }
  assert.equal(burimiNgaRreshti(null, TANI), null);
});

test("YouTube mbi 30 ditë pa u rifreskuar s'shfaqet (rregulli i YouTube-it)", () => {
  const yt = (perditesuar) => burimiNgaRreshti(rreshti({ burimi: "youtube", lloji: "video", id: "yt.abc", perditesuar }), TANI);
  assert.ok(yt("2026-11-02T12:00:00Z"));
  assert.equal(yt("2026-10-31T12:00:00Z"), null);
  assert.equal(yt(null), null);
  // Burimet tjera s'kanë këtë kufi.
  assert.ok(burimiNgaRreshti(rreshti({ perditesuar: "2026-01-01T00:00:00Z" }), TANI));
});

test("OpenLearn shënohet jo-komerciale dhe mund të hiqet me një ndryshim", () => {
  const ol = rreshti({ burimi: "openlearn", lloji: "kurs", id: "ol.x", jo_komerciale: false });
  assert.equal(PA_BURIMET_JOKOMERCIALE, false); // sot app-i është falas
  assert.equal(burimiNgaRreshti(ol, TANI).jokomerciale, true);
  assert.equal(burimiNgaRreshti(ol, TANI, true), null);
  const teZgjedhura = BURIMET.filter((b) => b.url.startsWith("https://www.open.edu/"));
  assert.ok(teZgjedhura.length > 0 && teZgjedhura.every((b) => b.jokomerciale === true));
});

test("Dyfishimet: gjuha te adresa, gjurmimi dhe 'www' s'e bëjnë link tjetër", () => {
  assert.equal(
    celesiILidhjes("https://learn.microsoft.com/en-us/training/modules/intro-to-git/?WT.mc_id=api_CatalogApi"),
    celesiILidhjes("https://learn.microsoft.com/training/modules/intro-to-git"),
  );
  assert.equal(celesiILidhjes("https://www.youtube.com/watch?v=HXV3zeQKqGY&t=10"), "yt:HXV3zeQKqGY");
  assert.notEqual(celesiILidhjes("https://www.youtube.com/playlist?list=PLabc"), celesiILidhjes("https://www.youtube.com/playlist?list=PLabd"));
  const git = BURIMET.find((b) => b.id === "ms-learn-git");
  const dyfishi = burimiNgaRreshti(rreshti({ lidhja: `${git.url}?WT.mc_id=api_CatalogApi`, aftesite: ["git"] }), TANI);
  const i_ri = burimiNgaRreshti(rreshti({ id: "ms.tjeter", aftesite: ["git"] }), TANI);
  const bashke = bashkoBurimet(BURIMET, [dyfishi, i_ri, i_ri]);
  assert.equal(bashke.length, BURIMET.length + 1);
  assert.equal(bashke.at(-1).id, "ms.tjeter");
});

const sjellur = (id, prejardhja, o = {}) => ({
  id, prejardhja, aftesite: ["sql"], gjuha: "en", certifikata: "jo", url: `https://x.test/${id}`, nga: "x", renditja: 0, ...o,
});

test("Renditja: shqipja e para, të zgjedhurat para të sjellave, të sjellat të përziera mes burimeve", () => {
  const lista = [
    sjellur("ms1", "mslearn", { renditja: 0 }),
    sjellur("ms2", "mslearn", { renditja: 1 }),
    sjellur("ms3", "mslearn", { renditja: 2 }),
    sjellur("fcc1", "freecodecamp", { renditja: 0 }),
    sjellur("yt1", "youtube", { renditja: 0 }),
    sjellur("yt-sq", "youtube", { gjuha: "sq", renditja: 7 }),
    sjellur("dora-en", undefined),
    sjellur("dora-sq", undefined, { gjuha: "sq" }),
  ];
  assert.deepEqual(
    burimetPerAftesite(["sql"], lista).map((b) => b.id),
    ["dora-sq", "yt-sq", "dora-en", "yt1", "ms1", "fcc1", "ms2", "ms3"],
  );
});

const punet = [
  { puna_id: "1", titulli: "A", perqindja: 40, mungon: [{ aftesia: "SQL" }, { aftesia: "Git" }, { aftesia: "SQL i avancuar" }] },
  { puna_id: "2", titulli: "B", perqindja: 60, mungon: [{ aftesia: "Njohuri të Git" }, { aftesia: "Anglisht B2" }, { aftesia: "2 vjet përvojë" }] },
];

test("Peshat: sa punë e kërkojnë secilën mungesë (një herë për punë)", () => {
  const p = peshatEMungesave(punet, AFTESITE);
  assert.deepEqual([...p].sort(), [["anglisht", 1], ["git", 2], ["sql", 1]]);
});

test("Emrat e profilit përputhen me aftësitë e Mëso-s", () => {
  assert.deepEqual([...aftesiteEProfilit(["SQL", "JavaScript", "Excel", "Ngjyrosje"], AFTESITE)].sort(), ["excel", "javascript", "sql"]);
});

test("Renditja sipas mungesave: më të kërkuarat të parat; ato që profili thotë se i ke pas tjerave", () => {
  const idte = ["excel", "sql", "git", "anglisht", "react"];
  const konteksti = { mungesat: peshatEMungesave(punet, AFTESITE), teProfilit: new Set(["sql", "excel"]) };
  assert.deepEqual(renditSipasMungesave(idte, (x) => x, konteksti), ["git", "anglisht", "sql", "react", "excel"]);
  assert.deepEqual(renditSipasMungesave(idte, (x) => x, { mungesat: new Map(), teProfilit: new Set() }), idte);
});

test("Hapi Mëso: një artikull i katalogut i mbaruar e mbulon mungesën, edhe kur s'është më te lista", () => {
  const katalogu = { aftesite: AFTESITE, burimet: BURIMET };
  const mungon = [{ aftesia: "SQL" }, { aftesia: "2 vjet përvojë" }];
  assert.equal(mesoPerPunenMe(mungon, new Map(), katalogu).gati, false);
  const shenjat = [{ aftesite: ["sql"], gjendja: "mbaruar" }];
  const m = mesoPerPunenMe(mungon, new Map(), katalogu, shenjat);
  assert.equal(m.gati, true);
  assert.equal(m.kerkesat[0].gjendja, "mbaruar");
  assert.equal(m.kerkesat[1].gjendja, "pa-burim");
  assert.equal(mesoPerPunenMe(mungon, new Map(), katalogu, [{ aftesite: ["sql"], gjendja: "nisur" }]).kerkesat[0].gjendja, "nisur");
  // Një shenjë për një aftësi tjetër s'e mbyll.
  assert.equal(mesoPerPunenMe(mungon, new Map(), katalogu, [{ aftesite: ["excel"], gjendja: "mbaruar" }]).gati, false);
});

test("Shenjat e katalogut lidhen me id-në: punojnë edhe me një kopje të hartës së progresit", () => {
  const sipasId = new Map([["yt.abc", ["sql"]], ["ms.x", ["git"]]]);
  const para = new Map([["sqlbolt", "nisur"]]);
  assert.deepEqual(shenjatEJashtme(para, sipasId), []);
  const pas = new Map(para).set("yt.abc", "mbaruar");
  assert.deepEqual(shenjatEJashtme(pas, sipasId), [{ aftesite: ["sql"], gjendja: "mbaruar" }]);
  const katalogu = { aftesite: AFTESITE, burimet: BURIMET };
  const mungon = [{ aftesia: "SQL" }];
  assert.equal(mesoPerPunenMe(mungon, para, katalogu, shenjatEJashtme(para, sipasId)).gati, false);
  assert.equal(mesoPerPunenMe(mungon, pas, katalogu, shenjatEJashtme(pas, sipasId)).gati, true);
});
