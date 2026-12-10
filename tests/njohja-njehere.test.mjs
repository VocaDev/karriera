// Njohja ("Na trego për veten") hapet vetëm një herë për llogari: vendosNjohjen te profili-detajet-logjika.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PROFILI_BOSH, profiliKaPergjigjeTeNjohjes, vendosNjohjen } from "../src/lib/profili-detajet-logjika.ts";

const me = (p) => ({ ...PROFILI_BOSH, ...p });

/** Telefoni (çelësat e AsyncStorage) dhe serveri, të falsifikuar; numëron leximet e serverit. */
function burimet({ mbyllur = false, hapi = 0, profili = null, gabim = null } = {}) {
  const gjendja = { mbyllur, hapi, lexime: 0 };
  return {
    gjendja,
    b: {
      mbyllur: async () => gjendja.mbyllur,
      hapi: async () => gjendja.hapi,
      lexoProfilin: async () => {
        gjendja.lexime++;
        if (gabim) throw gabim;
        return profili;
      },
      shenoMbyllur: async () => {
        gjendja.mbyllur = true;
      },
    },
  };
}

test("llogari e re (s'ka rresht në server) → hapet", async () => {
  const { b, gjendja } = burimet();
  assert.equal(await vendosNjohjen(b), true);
  assert.equal(gjendja.mbyllur, false);
});

test("llogari e re me fushën e parambushur nga Fillimi → hapet ende", async () => {
  const { b } = burimet({ profili: me({ fushat: ["teknologji"] }) });
  assert.equal(await vendosNjohjen(b), true);
});

test("profili në server ka përgjigjet (telefon i ri / riinstalim) → s'hapet dhe shënohet e mbyllur në telefon", async () => {
  const { b, gjendja } = burimet({ profili: me({ fushat: ["teknologji"], qyteti: "Prishtinë", llojet: ["praktike"] }) });
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.mbyllur, true);
  // Nisja tjetër s'e pyet më serverin.
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.lexime, 1);
});

test("vetëm remote ose vetëm llojet nga hapi 1 mjaftojnë", async () => {
  assert.equal(await vendosNjohjen(burimet({ profili: me({ remote: true }) }).b), false);
  assert.equal(await vendosNjohjen(burimet({ profili: me({ llojet: ["full_time"] }) }).b), false);
});

test("profili i plotësuar te Profili (pa hapin 1) → s'hapet", async () => {
  assert.equal(await vendosNjohjen(burimet({ profili: me({ niveli: "student", aftesite: ["SQL"] }) }).b), false);
});

test("e mbyllur në këtë telefon → s'hapet, pa lexuar serverin", async () => {
  const { b, gjendja } = burimet({ mbyllur: true });
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.lexime, 0);
});

test("e përfunduar (hapi 4) → s'hapet, pa lexuar serverin", async () => {
  const { b, gjendja } = burimet({ hapi: 4 });
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.lexime, 0);
});

test("pa internet ose leximi dështon → s'hapet dhe s'shënohet (nisja tjetër provon sërish)", async () => {
  const { b, gjendja } = burimet({ gabim: new Error("Network request failed") });
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.mbyllur, false);
  assert.equal(gjendja.lexime, 1);
});

test("mbyllja (çdo mënyrë) → nisja tjetër s'e hap, edhe pse serveri s'ka përgjigje", async () => {
  const { b, gjendja } = burimet();
  assert.equal(await vendosNjohjen(b), true);
  await b.shenoMbyllur(); // çmontimi i modalit te src/app/njohja/index.tsx
  assert.equal(await vendosNjohjen(b), false);
  assert.equal(gjendja.lexime, 1);
});

test("profiliKaPergjigjeTeNjohjes: null, bosh dhe vetëm fushat → jo", () => {
  assert.equal(profiliKaPergjigjeTeNjohjes(null), false);
  assert.equal(profiliKaPergjigjeTeNjohjes(PROFILI_BOSH), false);
  assert.equal(profiliKaPergjigjeTeNjohjes(me({ fushat: ["zyre", "shitje"] })), false);
  assert.equal(profiliKaPergjigjeTeNjohjes(me({ qyteti: "Mitrovicë" })), true);
});
