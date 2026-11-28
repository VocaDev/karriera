import { test } from "node:test";
import assert from "node:assert/strict";
import {
  gabimetEProfilit,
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
    gjuhet: [{ gjuha: "Anglisht", niveli: "B2" }, { gjuha: "X", niveli: "Z9" }, "jo"],
    prioritetet: ["paga", "fama"],
    remote: "po",
    linqet: { linkedin: "https://www.linkedin.com/in/a", tjeter: "x" },
  });
  assert.deepEqual(p.fushat, ["teknologji"]);
  assert.equal(p.niveli, null);
  assert.deepEqual(p.llojet, ["praktike"]);
  assert.deepEqual(p.gjuhet, [{ gjuha: "Anglisht", niveli: "B2" }]);
  assert.deepEqual(p.prioritetet, ["paga"]);
  assert.equal(p.remote, false);
  assert.deepEqual(p.linqet, { linkedin: "https://www.linkedin.com/in/a" });
});
