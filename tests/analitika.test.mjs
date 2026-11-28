// Provat e radhës së analitikës (WP19): pa rrjet, pa telefon. `npm test`
// Ruajtësi (AsyncStorage) dhe dërgimi (Supabase) janë të rremë; ora është e kontrolluar.
import assert from "node:assert/strict";
import { test } from "node:test";

import { KUFIJTE, krijoRadhen, pastroTeDhenat, rrugaNgaSegmentet } from "../src/lib/analitika-radha.ts";

const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";

function telefoni({ ruajtur = null, pergjigjet = [] } = {}) {
  const gjendja = { ruajtur, paketat: [], pronaret: [], ora: Date.parse("2026-12-10T10:00:00Z") };
  const radha = krijoRadhen({
    lexo: async () => gjendja.ruajtur,
    shkruaj: async (v) => {
      gjendja.ruajtur = v;
    },
    dergo: async (rreshtat, uid) => {
      gjendja.paketat.push(rreshtat);
      gjendja.pronaret.push(uid);
      const p = pergjigjet.length ? pergjigjet.shift() : "ok";
      if (p === "hedh") throw new Error("Network request failed");
      return p;
    },
    tani: () => gjendja.ora,
  });
  return { radha, gjendja };
}

test("ngjarjet mblidhen dhe dërgohen në një paketë, pa uid", async () => {
  const { radha, gjendja } = telefoni();
  assert.equal(radha.shto(A, "app_hapur"), true);
  assert.equal(radha.shto(A, "ekrani", { ekrani: "/pune/:id" }), true);
  assert.equal(await radha.zbraz(A), true);
  assert.equal(gjendja.paketat.length, 1);
  assert.deepEqual(
    gjendja.paketat[0].map((r) => [r.emri, r.ekrani]),
    [
      ["app_hapur", null],
      ["ekrani", "/pune/:id"],
    ],
  );
  assert.ok(gjendja.paketat[0].every((r) => !("uid" in r)), "user_id e vendos serveri, jo app-i");
  assert.equal(await radha.sa(), 0);
});

test("pa internet: ngjarjet mbeten në radhë dhe dërgohen më vonë", async () => {
  const { radha, gjendja } = telefoni({ pergjigjet: ["hedh", "perkohshem", "ok"] });
  radha.shto(A, "cv_ngarkuar");
  assert.equal(await radha.zbraz(A), false);
  assert.equal(await radha.zbraz(A), false);
  assert.equal(await radha.sa(A), 1);
  radha.shto(A, "puna_ruajtur");
  assert.equal(await radha.zbraz(A), true);
  assert.deepEqual(gjendja.paketat.at(-1).map((r) => r.emri), ["cv_ngarkuar", "puna_ruajtur"]);
  assert.equal(await radha.sa(), 0);
});

test("radha mbijeton rihapjen e app-it (lexohet nga ruajtësi)", async () => {
  const pare = telefoni({ pergjigjet: ["perkohshem"] });
  pare.radha.shto(A, "app_hapur");
  await pare.radha.zbraz(A);
  const dyte = telefoni({ ruajtur: pare.gjendja.ruajtur });
  dyte.radha.shto(A, "ekrani", { ekrani: "/" });
  assert.equal(await dyte.radha.zbraz(A), true);
  assert.deepEqual(dyte.gjendja.paketat[0].map((r) => r.emri), ["app_hapur", "ekrani"]);
});

test("paketat kanë kufi: 120 ngjarje → 50 + 50 + 20", async () => {
  const { radha, gjendja } = telefoni();
  for (let i = 0; i < 120; i++) radha.shto(A, "ekrani", { ekrani: "/" });
  assert.equal(await radha.zbraz(A), true);
  assert.deepEqual(gjendja.paketat.map((p) => p.length), [KUFIJTE.paketa, KUFIJTE.paketa, 20]);
});

test("gabimi i përhershëm hedh paketën dhe s'e bllokon radhën", async () => {
  const { radha } = telefoni({ pergjigjet: ["perhershem"] });
  radha.shto(A, "app_hapur");
  assert.equal(await radha.zbraz(A), true);
  assert.equal(await radha.sa(), 0);
});

test("dërgohen vetëm ngjarjet e llogarisë së kyçur", async () => {
  const { radha, gjendja } = telefoni();
  radha.shto(A, "app_hapur");
  radha.shto(B, "app_hapur");
  await radha.zbraz(B);
  assert.equal(gjendja.paketat.length, 1);
  assert.equal(gjendja.paketat[0].length, 1);
  assert.equal(await radha.sa(A), 1);
});

test("radha s'rritet pa kufi dhe ngjarjet më të vjetra se 7 ditë bien", async () => {
  const { radha, gjendja } = telefoni({ pergjigjet: Array(10).fill("perkohshem") });
  for (let i = 0; i < KUFIJTE.radha + 25; i++) radha.shto(A, "ekrani", { ekrani: "/" });
  assert.equal(await radha.sa(), KUFIJTE.radha);
  gjendja.ora += KUFIJTE.moshaMs + 1;
  radha.shto(A, "app_hapur");
  await radha.zbraz(A);
  assert.equal(await radha.sa(), 1);
});

test("mysafiri dhe emrat e panjohur s'hyjnë në radhë; shto s'hedh gabim", async () => {
  const { radha } = telefoni();
  assert.equal(radha.shto("", "app_hapur"), false);
  assert.equal(radha.shto(A, "intervista_perfunduar"), false, "ngjarjet e serverit s'vijnë nga app-i");
  assert.equal(radha.shto(A, "cv_teksti"), false);
  assert.equal(await radha.sa(), 0);
});

test("dy thirrje zbraz njëkohësisht = një dërgim", async () => {
  const { radha, gjendja } = telefoni();
  radha.shto(A, "app_hapur");
  const [x, y] = await Promise.all([radha.zbraz(A), radha.zbraz(A)]);
  assert.equal(x && y, true);
  assert.equal(gjendja.paketat.length, 1);
});

test("dërgimi i një llogarie s'ndahet me një tjetër: secila paketë shkon me pronarin e vet", async () => {
  const { radha, gjendja } = telefoni();
  radha.shto(A, "app_hapur");
  radha.shto(B, "puna_ruajtur");
  const [a, b] = await Promise.all([radha.zbraz(A), radha.zbraz(B)]);
  assert.equal(a && b, true);
  assert.deepEqual(gjendja.pronaret, [A, B]);
  assert.deepEqual(gjendja.paketat.map((p) => p.map((r) => r.emri)), [["app_hapur"], ["puna_ruajtur"]]);
  assert.equal(await radha.sa(), 0);
});

test("ruajtësi i dëmtuar s'e prish radhën", async () => {
  const { radha } = telefoni({ ruajtur: "{jo json" });
  radha.shto(A, "app_hapur");
  assert.equal(await radha.zbraz(A), true);
});

test("te_dhena: vetëm çelësat e lejuar dhe etiketa pa hapësira (asnjë tekst)", () => {
  assert.deepEqual(pastroTeDhenat({ burimi: "linku", roli: "Asistent/PR", ekzistonte: false }), {
    burimi: "linku",
    roli: "Asistent/PR",
    ekzistonte: false,
  });
  assert.deepEqual(pastroTeDhenat({ roli: "Tjetër" }), { roli: "Tjetër" });
  assert.equal(pastroTeDhenat({ pergjigja: "Kam punuar 3 vjet në…" }), null);
  assert.equal(pastroTeDhenat({ burimi: "Unë jam Genti, email@x.com" }), null);
  assert.equal(pastroTeDhenat({ menyra: "x".repeat(41) }), null);
  assert.equal(pastroTeDhenat("tekst"), null);
});

test("rruga e ekranit: pa grupe, pa id, vetëm forma e lejuar", () => {
  assert.equal(rrugaNgaSegmentet(["(tabs)", "pune", "[id]"]), "/pune/:id");
  assert.equal(rrugaNgaSegmentet(["(tabs)", "(sot)"]), "/");
  assert.equal(rrugaNgaSegmentet(["intervista", "rezultatet"]), "/intervista/rezultatet");
  assert.equal(rrugaNgaSegmentet(["kandidati", "[kodi]"]), "/kandidati/:kodi");
  assert.equal(rrugaNgaSegmentet(["pune", "abc 123"]), null);
});
