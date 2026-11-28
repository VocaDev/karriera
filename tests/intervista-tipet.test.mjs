import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eshteGjuhe,
  eshteIntervistues,
  eshteGjatesi,
  lexoKthesen,
  lexoInfon,
  eshteRaport,
} from "../src/lib/intervista/tipet.ts";

// Testes për eshteGjuhe
test("eshteGjuhe test", () => {
  assert.strictEqual(eshteGjuhe("sq"), true);
  assert.strictEqual(eshteGjuhe("en"), true);
  assert.strictEqual(eshteGjuhe("de"), true);
  assert.strictEqual(eshteGjuhe("fr"), false);
  assert.strictEqual(eshteGjuhe(null), false);
});

// Testes për eshteIntervistues
test("eshteIntervistues test", () => {
  assert.strictEqual(eshteIntervistues("arta"), true);
  assert.strictEqual(eshteIntervistues("arber"), true);
  assert.strictEqual(eshteIntervistues("x"), false);
});

// Testes për eshteGjatesi
test("eshteGjatesi test", () => {
  assert.strictEqual(eshteGjatesi("shkurter"), true);
  assert.strictEqual(eshteGjatesi("plote"), true);
  assert.strictEqual(eshteGjatesi("gjate"), false);
});

// Testes për lexoKthesen
test("lexoKthesen test", () => {
  // invalid inputs
  assert.strictEqual(lexoKthesen(null), null);
  assert.strictEqual(lexoKthesen({}), null);

  // valid input – using the checks from lexoKthesen
  const validInput = {
    nr: 2,
    lloji: "vazhdim",
    pyetja: "Cili është vendi i preferuar?",
    reagimi: "Shumë mirë.",
    shprehja: "buzeqeshje",
  };
  const res = lexoKthesen(validInput);
  assert.deepStrictEqual(res, {
    nr: 2,
    lloji: "vazhdim",
    pyetja: "Cili është vendi i preferuar?",
    reagimi: "Shumë mirë.",
    shprehja: "buzeqeshje",
  });

  // shprehja not in list – defaults to neutrale
  const invalidShprehja = {
    nr: 3,
    lloji: "pyetje",
    pyetja: "Test",
    reagimi: null,
    shprehja: "invalid",
  };
  const res2 = lexoKthesen(invalidShprehja);
  assert.strictEqual(res2?.shprehja, "neutrale");
});

// Testes për lexoInfon dhe eshteRaport me input të pasaktë
test("lexoInfon e eshteRaport test me input të pasaktë", () => {
  // lexoInfon
  assert.strictEqual(lexoInfon(null), null);
  assert.strictEqual(lexoInfon({}), null);

  // eshteRaport
  assert.strictEqual(eshteRaport(null), false);
  assert.strictEqual(eshteRaport({ nota: 80 }), false);
});
