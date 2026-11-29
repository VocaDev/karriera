// Funksioni "meso-katalogu": hartëzimi i Microsoft Learn, YouTube dhe freeCodeCamp, dhe rregulli i fshirjes.
// Pa rrjet: përgjigjet e API-ve janë mostra të vogla me formën e vërtetë.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AFTESITE } from "../src/data/meso/aftesite.ts";
import { aftesiteEArtikullit, MAKS_PER_AFTESI, pershkrimiIShkurter, RREGULLAT, rreshtatNgaKatalogu } from "../supabase/functions/meso-katalogu/mslearn.ts";
import {
  bashkoVideot,
  GabimYouTube,
  kontrolloMeOEmbed,
  rreshtatNgaPlaylista,
  videotEKanalit,
} from "../supabase/functions/meso-katalogu/youtube.ts";
import {
  emriNgaKoka,
  lidhjaEMesimit,
  mesimiIPare,
  ngaStruktura,
  rreshtatEFreeCodeCamp,
  SUPERBLLOQET,
} from "../supabase/functions/meso-katalogu/freecodecamp.ts";
import { copat, mundTeFshihet } from "../supabase/functions/meso-katalogu/ruajtja.ts";

const NJOHURA = new Set(AFTESITE.map((a) => a.id));
const migrimi = readFileSync(new URL("../supabase/migrations/20261129213000_meso_katalogu.sql", import.meta.url), "utf8");
const ID_E_LEJUAR = /^(ms|yt|fcc|ol)\.[A-Za-z0-9._-]{1,155}$/; // si meso_katalogu_id_check

test("Çdo aftësi që prodhon funksioni ose migrimi ekziston te Mëso", () => {
  const teProdhuara = [
    ...RREGULLAT.map((r) => r.aftesia),
    "python", "javascript", "typescript", "html-css",
    ...SUPERBLLOQET.flatMap((s) => s.aftesite),
    ...[...migrimi.matchAll(/'\{([a-z0-9,-]+)\}'/g)].flatMap((m) => m[1].split(",")),
  ];
  assert.deepEqual([...new Set(teProdhuara.filter((a) => !NJOHURA.has(a)))], []);
});

test("Farat e migrimit: id të vlefshme, shumica shqip, OpenLearn gjithmonë jo-komerciale", () => {
  const kanalet = [...migrimi.matchAll(/\('((?:PL|UC)[A-Za-z0-9_-]+)', '(playliste|kanal)', '(?:[^']|'')+', '(sq|en)'/g)];
  assert.ok(kanalet.length >= 30);
  assert.equal(new Set(kanalet.map((m) => m[1])).size, kanalet.length);
  for (const [, id, lloji] of kanalet) {
    assert.match(id, lloji === "kanal" ? /^UC[A-Za-z0-9_-]{22}$/ : /^PL[A-Za-z0-9_-]{9,48}$/, id);
  }
  assert.ok(kanalet.filter((m) => m[3] === "sq").length > kanalet.length / 2);
  const openlearn = [...migrimi.matchAll(/\('(ol\.[a-z0-9-]+)', 'openlearn', 'kurs'[\s\S]*?'The Open University · OpenLearn', (true|false), \d+\)/g)];
  assert.ok(openlearn.length >= 5);
  for (const m of openlearn) {
    assert.match(m[1], ID_E_LEJUAR);
    assert.equal(m[2], "true", m[1]);
  }
});

// ---------- Microsoft Learn ----------

const artikull = (o = {}) => ({
  uid: "learn.wwl.mesimi",
  title: "Query data with Transact-SQL",
  summary: "<p>Learn  T-SQL.</p>",
  url: "https://learn.microsoft.com/en-us/training/modules/mesimi/?WT.mc_id=api_CatalogApi",
  duration_in_minutes: 40,
  levels: ["beginner"],
  roles: ["developer"],
  products: ["sql-server"],
  popularity: 0.5,
  ...o,
});

test("Microsoft: aftësia del nga produkti, niveli, roli dhe titulli", () => {
  assert.deepEqual(aftesiteEArtikullit(artikull()), ["sql"]);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Work with data in Python", products: ["vs-code"] })), ["python"]);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Build web pages with HTML and CSS", products: ["vs-code"] })), ["html-css"]);
  // Gjuha si mjet i një produkti s'mëson gjuhën.
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Azure OpenAI authentication with Python", products: ["azure"], roles: ["developer"] })), ["cloud-devops"]);
  // Produktet e gjera: vetëm fillestarë.
  assert.deepEqual(aftesiteEArtikullit(artikull({ products: ["azure"], title: "Azure storage", levels: ["intermediate"] })), []);
  // Programet e zyrës: vetëm kur janë për përdorues, jo për zhvillues.
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Send mail in Outlook", products: ["office-outlook"], roles: ["business-user"] })), ["email"]);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Build Outlook add-ins", products: ["office-outlook"], roles: ["developer"] })), []);
});

test("Microsoft: jashtë mbeten të avancuarat, Copilot (me licencë), akreditimet, rolet vetëm drejtuese dhe etiketat boshe", () => {
  assert.deepEqual(aftesiteEArtikullit(artikull({ levels: ["advanced"] })), []);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Work smarter in Excel with Copilot", products: ["office-excel"] })), []);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Windows Server Accreditation 2026", products: ["windows-server"], roles: ["administrator"] })), []);
  assert.deepEqual(aftesiteEArtikullit(artikull({ roles: ["solution-architect", "business-leader"] })), []);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Design an app in Power Apps", products: ["power-apps", "office-excel"] })), []);
  assert.deepEqual(aftesiteEArtikullit(artikull({ title: "Create charts in Excel", products: ["office-excel"] })), ["excel"]);
});

test("Microsoft: rreshti ruan linkun siç vjen (me parametrin e gjurmimit) dhe përshkrimin pa HTML", () => {
  const [r] = rreshtatNgaKatalogu({ modules: [artikull()], learningPaths: [] });
  assert.equal(r.id, "ms.learn.wwl.mesimi");
  assert.match(r.id, ID_E_LEJUAR);
  assert.equal(r.lidhja, artikull().url);
  assert.equal(r.pershkrimi, "Learn T-SQL.");
  assert.deepEqual([r.burimi, r.lloji, r.gjuha, r.niveli, r.kohezgjatja, r.jo_komerciale, r.renditja], ["mslearn", "modul", "en", "beginner", 40, false, 0]);
  assert.ok(pershkrimiIShkurter("fjalë ".repeat(200)).length <= 281);
  assert.equal(pershkrimiIShkurter("  <br> "), null);
});

test("Microsoft: kufiri për aftësi, rrugët të parat (deri në 8), linke të huaja jashtë", () => {
  const modulet = Array.from({ length: 60 }, (_, i) => artikull({ uid: `m.${i}`, popularity: i / 100 }));
  const rruget = Array.from({ length: 12 }, (_, i) => artikull({ uid: `p.${i}`, popularity: i / 100 }));
  const r = rreshtatNgaKatalogu({ modules: [...modulet, artikull({ uid: "huaj", url: "https://shembull.com/x" })], learningPaths: rruget });
  assert.equal(r.length, MAKS_PER_AFTESI);
  assert.equal(r.filter((x) => x.lloji === "rruge").length, 8);
  assert.equal(r[0].lloji, "rruge");
  assert.deepEqual(r.map((x) => x.renditja), r.map((_, i) => i));
  assert.ok(!r.some((x) => x.id === "ms.huaj"));
});

test("Microsoft: kur API-ja ndryshon formën ose hiqet, hidhet gabim (rreshtat e vjetër mbeten)", () => {
  assert.throws(() => rreshtatNgaKatalogu({ message: "retired" }));
  assert.throws(() => rreshtatNgaKatalogu(null));
});

test("Fshirja lejohet vetëm pas një leximi të plotë", () => {
  assert.equal(mundTeFshihet(380, 384, 0), true);
  assert.equal(mundTeFshihet(0, 384, 0), false); // API-ja ktheu bosh
  assert.equal(mundTeFshihet(100, 384, 0), false); // gjysmë përgjigje
  assert.equal(mundTeFshihet(380, 384, 1), false); // një pjesë dështoi
  assert.equal(mundTeFshihet(5, 0, 0), true);
  assert.deepEqual(copat([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
});

// ---------- YouTube ----------

const KANALI = { id: "PLabcdefghij", lloji: "playliste", emri: "Lista", gjuha: "sq", aftesite: ["excel"], maks: 25 };
const video = (id, o = {}) => ({
  snippet: {
    title: `Video ${id}`,
    resourceId: { videoId: id },
    videoOwnerChannelTitle: "Kanali",
    thumbnails: { medium: { url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } },
    ...o,
  },
  status: { privacyStatus: "public" },
});

test("YouTube: vetëm videot publike; titulli dhe fotoja siç vijnë; kanali kreditohet", () => {
  const privata = { ...video("aaaaaaaaaaa"), status: { privacyStatus: "private" } };
  const r = rreshtatNgaPlaylista({ items: [privata, video("bbbbbbbbbbb", { title: "  EXCEL ☺ shqip  " }), video("keq")] }, KANALI);
  assert.equal(r.length, 1);
  assert.deepEqual(
    [r[0].id, r[0].titulli, r[0].autori, r[0].gjuha, r[0].pershkrimi, r[0].lidhja, r[0].foto, r[0].renditja],
    ["yt.bbbbbbbbbbb", "  EXCEL ☺ shqip  ", "Kanali", "sq", null, "https://www.youtube.com/watch?v=bbbbbbbbbbb", "https://i.ytimg.com/vi/bbbbbbbbbbb/mqdefault.jpg", 1],
  );
  assert.match(r[0].id, ID_E_LEJUAR);
  assert.throws(() => rreshtatNgaPlaylista({ error: {} }, KANALI));
});

const pergjigjja = (status, trupi) => ({ ok: status < 400, status, json: async () => trupi, text: async () => "" });

test("YouTube: vetëm playlistItems dhe channels, kurrë search; çelësi te header-i, jo te URL-ja", async () => {
  const thirrjet = [];
  const merr = async (url, init) => {
    thirrjet.push({ url, init });
    return url.includes("/channels?")
      ? pergjigjja(200, { items: [{ contentDetails: { relatedPlaylists: { uploads: "UUngarkimet12" } } }] })
      : pergjigjja(200, { items: [video("ccccccccccc")] });
  };
  await videotEKanalit(merr, KANALI, "celesi-sekret");
  assert.equal(thirrjet.length, 1);
  await videotEKanalit(merr, { ...KANALI, id: "UCabcdefghijklmnopqrstuv", lloji: "kanal", maks: 500 }, "celesi-sekret");
  assert.equal(thirrjet.length, 3);
  assert.ok(thirrjet.every((x) => !x.url.includes("/search") && !x.url.includes("celesi-sekret")));
  assert.ok(thirrjet.every((x) => x.init.headers["x-goog-api-key"] === "celesi-sekret"));
  assert.match(thirrjet[2].url, /playlistItems\?part=snippet,status&maxResults=50&playlistId=UUngarkimet12$/);
});

test("YouTube: gabimi mban arsyen pa çelës; kuota e ndalon leximin, një listë që mungon jo", async () => {
  const merr = (arsyeja, status) => async () => pergjigjja(status, { error: { errors: [{ reason: arsyeja }] } });
  await assert.rejects(videotEKanalit(merr("quotaExceeded", 403), KANALI, "celesi-sekret"), (e) => {
    assert.ok(e instanceof GabimYouTube);
    assert.equal(e.ndalon, true);
    assert.ok(!e.message.includes("celesi-sekret"));
    return true;
  });
  await assert.rejects(videotEKanalit(merr("playlistNotFound", 404), KANALI, "x"), (e) => e.ndalon === false);
});

test("YouTube: e njëjta video në dy lista bashkohet; oEmbed ndan të vdekurat nga të panjohurat", async () => {
  const a = rreshtatNgaPlaylista({ items: [video("ddddddddddd")] }, KANALI);
  const b = rreshtatNgaPlaylista({ items: [video("ddddddddddd")] }, { ...KANALI, aftesite: ["word-office", "excel"] });
  const bashke = bashkoVideot([...a, ...b]);
  assert.equal(bashke.length, 1);
  assert.deepEqual(bashke[0].aftesite, ["excel", "word-office"]);
  const me = (status) => kontrolloMeOEmbed(async () => pergjigjja(status, {}), "https://www.youtube.com/watch?v=ddddddddddd");
  assert.equal(await me(200), "gjalle");
  for (const s of [401, 403, 404]) assert.equal(await me(s), "vdekur", String(s));
  for (const s of [429, 500, 503]) assert.equal(await me(s), "e-panjohur", String(s));
  assert.equal(await kontrolloMeOEmbed(async () => { throw new Error("rrjeti"); }, "x"), "e-panjohur");
});

// ---------- freeCodeCamp ----------

const SB = { id: "javascript-v9", aftesite: ["javascript"], certifikim: true };
const struktura = {
  chapters: [
    {
      modules: [
        { dashedName: "variablat", blocks: ["leksioni-1", "punetoria"] },
        { dashedName: "review-javascript", blocks: ["x"] },
        { dashedName: "se-shpejti", comingSoon: true, blocks: ["y"] },
        { dashedName: "pa-emer", blocks: ["z"] },
      ],
    },
  ],
};
const emrat = { "javascript-v9": { title: "JavaScript Certification", modules: { variablat: "Variables", "review-javascript": "Review", "se-shpejti": "Soon" } } };

test("freeCodeCamp: certifikimi dhe seksionet me mësim; vetëm emra dhe linke, pa përshkrime", () => {
  const { programi, seksionet } = ngaStruktura(SB, struktura, emrat);
  assert.deepEqual(
    [programi.id, programi.lloji, programi.lidhja, programi.pershkrimi, programi.autori],
    ["fcc.javascript-v9", "certifikim", "https://www.freecodecamp.org/learn/javascript-v9/", null, "freeCodeCamp.org"],
  );
  assert.deepEqual(seksionet, [{ celesi: "variablat", emri: "Variables · JavaScript Certification", blloku: "leksioni-1" }]);
  assert.throws(() => ngaStruktura(SB, struktura, {}));
});

test("freeCodeCamp: nga skedari i mësimit lexohet vetëm dashedName", () => {
  const md = "---\nid: 672d26385dbe73203c4dac81\ntitle: What Is JavaScript?\ndashedName: what-is-javascript\n---\n\n# teksti i mësimit\ndashedName: jo-ky\n";
  assert.equal(emriNgaKoka(md), "what-is-javascript");
  assert.equal(emriNgaKoka(md.replace(/\n/g, "\r\n")), "what-is-javascript");
  assert.equal(emriNgaKoka("# pa kokë\ndashedName: x"), null);
  assert.equal(mesimiIPare({ challengeOrder: [{ id: "672d26385dbe73203c4dac81" }] }), "672d26385dbe73203c4dac81");
  assert.equal(mesimiIPare({ challengeOrder: [{ id: "../../keq" }] }), null);
});

test("freeCodeCamp: seksioni ruhet vetëm kur faqja e mësimit hapet; një dështim raportohet", async () => {
  const md = "---\ndashedName: mesimi-i-pare\n---\n";
  const merr = (faqjaHapet) => async (url, init) => {
    if (init?.method === "HEAD") return pergjigjja(faqjaHapet ? 200 : 404, {});
    if (url.endsWith("intro.json")) return pergjigjja(200, emrat);
    if (url.endsWith("superblocks/javascript-v9.json")) return pergjigjja(200, struktura);
    if (url.includes("/superblocks/")) return pergjigjja(404, {});
    if (url.endsWith(".md")) return { ok: true, status: 200, json: async () => ({}), text: async () => md };
    return pergjigjja(200, { challengeOrder: [{ id: "672d26385dbe73203c4dac81" }] });
  };
  const mire = await rreshtatEFreeCodeCamp(merr(true));
  const seksioni = mire.rreshtat.find((r) => r.lloji === "seksion");
  assert.equal(seksioni.lidhja, lidhjaEMesimit("javascript-v9", "leksioni-1", "mesimi-i-pare"));
  assert.match(seksioni.id, ID_E_LEJUAR);
  assert.ok(mire.gabimet.length > 0); // superblloqet tjera mungojnë në mostër: rreshtat e vjetër s'duhet të fshihen
  const keq = await rreshtatEFreeCodeCamp(merr(false));
  assert.equal(keq.rreshtat.filter((r) => r.lloji === "seksion").length, 0);
  assert.ok(keq.gabimet.some((g) => g.includes("faqja 404")));
});
