// A3: dështimi i kanalit të Android-it s'duhet ta ndalë lejen e njoftimeve.
import assert from "node:assert/strict";
import { test } from "node:test";

import { merrLejenENjoftimeve } from "../src/lib/kujtesat-leja.ts";

const NPE = new Error("Call to function 'ExpoNotificationChannelManager.setNotificationChannelAsync' has been rejected.");

function telefoni({ kanali = "ok", tani = { granted: false, canAskAgain: true }, pergjigja = true, leja = "ok" } = {}) {
  const hapat = [];
  const gabimet = [];
  return {
    hapat,
    gabimet,
    veglat: {
      krijoKanalin: async () => {
        hapat.push("kanali");
        if (kanali === "hedh") throw NPE;
      },
      merrLejen: async () => {
        hapat.push("merr");
        if (leja === "hedh") throw new Error("leja");
        return tani;
      },
      kerkoLejen: async () => {
        hapat.push("kerko");
        return { granted: pergjigja };
      },
      shenoGabimin: (hapi) => gabimet.push(hapi),
    },
  };
}

test("kur kanali hidhet, leja kërkohet gjithsesi dhe jepet", async () => {
  const t = telefoni({ kanali: "hedh" });
  assert.equal(await merrLejenENjoftimeve(t.veglat), "dhene");
  assert.deepEqual(t.hapat, ["kanali", "merr", "kerko"]);
  assert.deepEqual(t.gabimet, ["kanali"]);
});

test("e dhënë më parë: s'pyetet sërish; e mbyllur nga përdoruesi: refuzuar", async () => {
  const dhene = telefoni({ tani: { granted: true, canAskAgain: true } });
  assert.equal(await merrLejenENjoftimeve(dhene.veglat), "dhene");
  assert.deepEqual(dhene.hapat, ["kanali", "merr"]);
  const mbyllur = telefoni({ tani: { granted: false, canAskAgain: false } });
  assert.equal(await merrLejenENjoftimeve(mbyllur.veglat), "refuzuar");
  assert.deepEqual(mbyllur.hapat, ["kanali", "merr"]);
});

test("refuzimi te dritarja dhe gabimi i lejes", async () => {
  assert.equal(await merrLejenENjoftimeve(telefoni({ pergjigja: false }).veglat), "refuzuar");
  assert.equal(await merrLejenENjoftimeve(telefoni({ leja: "hedh" }).veglat), "gabim");
});
