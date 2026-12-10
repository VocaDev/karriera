import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mbushesiPerTeKerkuar,
  NR_I_MBUSHESVE,
  PJESA_PA_MBUSHES,
  zgjidhMbushesin,
} from "../src/lib/intervista/mbushesi-zgjedhja.ts";

/** Gjenerator i thjeshtë me farë, që testi të jetë i përsëritshëm. */
function rastMeFare(fara) {
  let x = fara >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

test("zgjidhMbushesin: rastësisht, kurrë i njëjti dy herë radhazi", () => {
  const rast = rastMeFare(42);
  const teGatshem = [0, 1, 2, 3, 4, 5, 6, 7];
  let iFundit = null;
  const pare = new Set();
  let heshtje = 0;
  for (let i = 0; i < 2000; i++) {
    const v = zgjidhMbushesin(teGatshem, iFundit, rast);
    if (v === null) {
      heshtje++;
      continue;
    }
    assert.notEqual(v, iFundit);
    assert.ok(teGatshem.includes(v));
    pare.add(v);
    iFundit = v;
  }
  assert.equal(pare.size, 8, "të gjithë dalin herë pas here");
  // Rreth 1 në 4 përgjigje pa pranim.
  assert.ok(heshtje / 2000 > PJESA_PA_MBUSHES - 0.05 && heshtje / 2000 < PJESA_PA_MBUSHES + 0.05, String(heshtje));
});

test("zgjidhMbushesin: heshtje kur s'ka asnjë, ose kur i vetmi është ai i herës së fundit", () => {
  const pa_heshtje = () => 0.99;
  assert.equal(zgjidhMbushesin([], null, pa_heshtje), null);
  assert.equal(zgjidhMbushesin([3], 3, pa_heshtje), null);
  assert.equal(zgjidhMbushesin([3], null, pa_heshtje), 3);
  assert.equal(zgjidhMbushesin([3, 5], 3, pa_heshtje), 5);
  assert.equal(zgjidhMbushesin([0, 1, 2], null, () => 0.1), null, "nën pragun: hesht");
});

test("mbushesiPerTeKerkuar: më së shumti një i ri për pyetje, vetëm ata që mungojnë", () => {
  const rast = rastMeFare(7);
  const teGatshem = [];
  let kerkuarPer = null;
  let kerkesa = 0;
  for (let nr = 1; nr <= 12; nr++) {
    const pyetja = `gemini.arta.en.${nr}`;
    // Efekti mund të ekzekutohet disa herë për të njëjtën pyetje: kërkesë vetëm herën e parë.
    for (let her = 0; her < 3; her++) {
      const v = mbushesiPerTeKerkuar({ teGatshem, kerkuarPer, pyetja, rast });
      if (v === null) continue;
      assert.equal(her, 0, "s'ka kërkesë të dytë për të njëjtën pyetje");
      assert.ok(!teGatshem.includes(v), "s'kërkohet një që është në telefon");
      kerkuarPer = pyetja;
      kerkesa++;
      // Pyetja 3: kufiri i zërit, s'erdhi gjë (s'riprovohet te e njëjta pyetje).
      if (nr !== 3) teGatshem.push(v);
    }
  }
  assert.equal(teGatshem.length, NR_I_MBUSHESVE, "pas mjaft pyetjesh janë të gjithë në telefon");
  assert.equal(kerkesa, NR_I_MBUSHESVE + 1, "një për çdo pranim, plus ai që ra te kufiri");
  assert.equal(mbushesiPerTeKerkuar({ teGatshem, kerkuarPer: null, pyetja: "x.13" }), null, "të gjithë në telefon: asnjë kërkesë");
});
