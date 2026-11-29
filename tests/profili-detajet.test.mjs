import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BREZAT_E_GJUHES,
  breziINivelit,
  emriINivelit,
  gabimetEProfilit,
  GJUHA_E_PARE,
  GJUHET_PER_ZGJEDHJE,
  HAPAT_E_NJOHJES,
  hapiKaPergjigje,
  KUFIJTE,
  ngaRreshti,
  pastroProfilin,
  PROFILI_BOSH,
} from "../src/lib/profili-detajet-logjika.ts";

const me = (p) => ({ ...PROFILI_BOSH, ...p });

// 1. gabimetEProfilit: çdo fushë opsionale, kontrollohet vetëm kur plotësohet

test("gabimetEProfilit: profili bosh s'ka gabime (çdo hap mund të kapërcehet)", () => {
  assert.deepEqual(gabimetEProfilit(PROFILI_BOSH), {});
});

test("gabimetEProfilit: më shumë se 3 fusha → gabim", () => {
  const g = gabimetEProfilit(me({ fushat: ["teknologji", "zyre", "shitje", "financa"] }));
  assert.ok(g.fushat);
});

test("gabimetEProfilit: viti 0 dhe 9 refuzohen, 1 dhe 8 pranohen", () => {
  assert.ok(gabimetEProfilit(me({ viti: 0 })).viti);
  assert.ok(gabimetEProfilit(me({ viti: 9 })).viti);
  assert.equal(gabimetEProfilit(me({ viti: 1 })).viti, undefined);
  assert.equal(gabimetEProfilit(me({ viti: 8 })).viti, undefined);
});

test("gabimetEProfilit: paga min > max dhe paga mbi kufi refuzohen", () => {
  assert.ok(gabimetEProfilit(me({ paga_min: 900, paga_max: 600 })).paga_min);
  assert.ok(gabimetEProfilit(me({ paga_max: KUFIJTE.pagaMaks + 1 })).paga_min);
  assert.equal(gabimetEProfilit(me({ paga_min: 600, paga_max: 900 })).paga_min, undefined);
});

test("gabimetEProfilit: aftësi shumë e gjatë ose shumë aftësi → gabim", () => {
  assert.ok(gabimetEProfilit(me({ aftesite: ["a".repeat(41)] })).aftesite);
  assert.ok(gabimetEProfilit(me({ aftesite: Array.from({ length: 16 }, (_, i) => `A${i}`) })).aftesite);
});

test("gabimetEProfilit: linqet duhet https dhe domeni i duhur", () => {
  assert.ok(gabimetEProfilit(me({ linqet: { linkedin: "http://linkedin.com/in/x" } })).linkedin);
  assert.ok(gabimetEProfilit(me({ linqet: { linkedin: "https://evil.com/linkedin.com" } })).linkedin);
  assert.ok(gabimetEProfilit(me({ linqet: { github: "https://gitlab.com/x" } })).github);
  assert.ok(gabimetEProfilit(me({ linqet: { portfolio: "javascript:alert(1)" } })).portfolio);
  const ok = gabimetEProfilit(
    me({ linqet: { linkedin: "https://www.linkedin.com/in/genti", github: "https://github.com/VocaDev", portfolio: "https://shembull.dev" } }),
  );
  assert.deepEqual(ok, {});
});

// 2. pastroProfilin

test("pastroProfilin: heq dyfishet, hapësirat dhe fushat e panjohura", () => {
  const p = pastroProfilin(
    me({
      fushat: ["teknologji", "teknologji", "abc", "zyre"],
      aftesite: ["  Excel ", "Excel", "", "React   Native"],
      universiteti: "  UMIB  ",
      linqet: { linkedin: "  ", github: " https://github.com/x " },
    }),
  );
  assert.deepEqual(p.fushat, ["teknologji", "zyre"]);
  assert.deepEqual(p.aftesite, ["Excel", "React Native"]);
  assert.equal(p.universiteti, "UMIB");
  assert.deepEqual(p.linqet, { github: "https://github.com/x" });
});

// 3. hapiKaPergjigje

test("hapiKaPergjigje: bosh për çdo hap te profili bosh, po pasi plotësohet", () => {
  for (const h of HAPAT_E_NJOHJES) assert.equal(hapiKaPergjigje(h, PROFILI_BOSH), false, h);
  assert.equal(hapiKaPergjigje("qyteti", me({ remote: true })), true);
  assert.equal(hapiKaPergjigje("studimet", me({ viti: 3 })), true);
  assert.equal(hapiKaPergjigje("paga", me({ paga_max: 800 })), true);
  assert.equal(HAPAT_E_NJOHJES.length, 10);
});

// 4. ngaRreshti: çdo vlerë e panjohur nga serveri hidhet

test("ngaRreshti: null → profili bosh; vlerat e gabuara hidhen", () => {
  assert.deepEqual(ngaRreshti(null), PROFILI_BOSH);
  const p = ngaRreshti({
    fushat: ["teknologji", 5, "jo"],
    niveli: "drejtor",
    llojet: ["praktike", "freelance"],
    gjuhet: [{ gjuha: "Anglisht", niveli: "B2" }, { gjuha: "Gjermanisht", niveli: "mesatar" }, { gjuha: "X", niveli: "Z9" }, "jo"],
    prioritetet: ["paga", "fama"],
    remote: "po",
    linqet: { linkedin: "https://www.linkedin.com/in/a", tjeter: "x" },
  });
  assert.deepEqual(p.fushat, ["teknologji"]);
  assert.equal(p.niveli, null);
  assert.deepEqual(p.llojet, ["praktike"]);
  assert.deepEqual(p.gjuhet, [
    { gjuha: "Anglisht", niveli: "B2" },
    { gjuha: "Gjermanisht", niveli: "mesatar" },
  ]);
  assert.deepEqual(p.prioritetet, ["paga"]);
  assert.equal(p.remote, false);
  assert.deepEqual(p.linqet, { linkedin: "https://www.linkedin.com/in/a" });
});

// 5. Nivelet e gjuhës: brezi me fjalë, CEFR i saktë vetëm kur dihet

test("emriINivelit: brezi tregon gamën, niveli i saktë vetëm veten", () => {
  assert.equal(emriINivelit("fillestar"), "Fillestar (A1–A2)");
  assert.equal(emriINivelit("mesatar"), "Mesatar (B1–B2)");
  assert.equal(emriINivelit("avancuar"), "Avancuar (C1–C2)");
  assert.equal(emriINivelit("B2"), "Mesatar (B2)");
  assert.equal(emriINivelit("A1"), "Fillestar (A1)");
  assert.equal(emriINivelit("C2"), "Avancuar (C2)");
  assert.equal(emriINivelit("amtare"), "Amtare");
});

test("breziINivelit: CEFR → brezi; brezat dhe amtarja mbeten vetvetja", () => {
  assert.equal(breziINivelit("A2"), "fillestar");
  assert.equal(breziINivelit("B1"), "mesatar");
  assert.equal(breziINivelit("C1"), "avancuar");
  assert.equal(breziINivelit("mesatar"), "mesatar");
  assert.equal(breziINivelit("amtare"), "amtare");
  for (const b of BREZAT_E_GJUHES) for (const c of b.cefr) assert.equal(breziINivelit(c), b.kodi);
});

test("gjuhët për zgjedhje: më të shpeshtat së pari, pa dyshime; shqipja amtare si e para", () => {
  assert.equal(GJUHET_PER_ZGJEDHJE[0], "Anglisht");
  assert.equal(new Set(GJUHET_PER_ZGJEDHJE).size, GJUHET_PER_ZGJEDHJE.length);
  assert.deepEqual(GJUHA_E_PARE, { gjuha: "Shqip", niveli: "amtare" });
  assert.deepEqual(gabimetEProfilit(me({ gjuhet: [GJUHA_E_PARE, { gjuha: "Anglisht", niveli: "mesatar" }] })), {});
});

// Roja e ruajtjes: asnjë mbishkrim mbi profilin e palexuar, vetëm fushat e prekura dërgohen.
import { fushatPerRuajtje, vetemFushat } from "../src/lib/profili-detajet-logjika.ts";

test("fushatPerRuajtje: profili i palexuar → s'ruhet asgjë (null)", () => {
  assert.equal(fushatPerRuajtje(false, { qyteti: "Pejë" }), null);
  assert.equal(fushatPerRuajtje(false, {}), null);
});

test("fushatPerRuajtje: vetëm fushat e prekura, pa çelësa të huaj", () => {
  assert.deepEqual(fushatPerRuajtje(true, {}), []);
  assert.deepEqual(fushatPerRuajtje(true, { qyteti: "Pejë", paga_min: null, panjohur: 1, viti: undefined }), ["qyteti", "paga_min"]);
});

test("vetemFushat: rreshti përmban vetëm kolonat e dhëna", () => {
  const d = { ...PROFILI_BOSH, qyteti: "Pejë", aftesite: ["SQL"], paga_min: 500 };
  assert.deepEqual(vetemFushat(d, ["qyteti"]), { qyteti: "Pejë" });
  assert.deepEqual(vetemFushat(d, []), {});
});

// "Tjetër: shkruaje vetë" (kolona fusha_tjeter, migrimi 20261129160000).
import { gabimetEProfilit as gabimetT, ngaRreshti as ngaRreshtiT, pastroProfilin as pastroT } from "../src/lib/profili-detajet-logjika.ts";

test("fusha_tjeter: ruhet vetëm me 'tjeter' te fushat, e pastruar dhe deri 60 shenja", () => {
  assert.equal(pastroT({ ...PROFILI_BOSH, fushat: ["tjeter"], fusha_tjeter: "  Foto   grafi " }).fusha_tjeter, "Foto grafi");
  assert.equal(pastroT({ ...PROFILI_BOSH, fushat: ["arsim"], fusha_tjeter: "Fotografi" }).fusha_tjeter, null);
  assert.equal(pastroT({ ...PROFILI_BOSH, fushat: ["tjeter"], fusha_tjeter: "   " }).fusha_tjeter, null);
  assert.ok(gabimetT({ ...PROFILI_BOSH, fushat: ["tjeter"], fusha_tjeter: "a".repeat(61) }).fusha_tjeter);
  assert.equal(gabimetT({ ...PROFILI_BOSH, fushat: ["tjeter"], fusha_tjeter: "Fotografi" }).fusha_tjeter, undefined);
  assert.equal(ngaRreshtiT({ fushat: ["tjeter"], fusha_tjeter: "Fotografi" }).fusha_tjeter, "Fotografi");
  assert.equal(ngaRreshtiT({ fushat: ["tjeter"] }).fusha_tjeter, null);
});
