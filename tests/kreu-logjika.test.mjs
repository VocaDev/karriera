import { test } from "node:test";
import assert from "node:assert/strict";
import { ndryshimiIJaves, pershendetja, qeHereEFundit, tekstiIJaves } from "../src/lib/kreu-logjika.ts";

const E_ENJTE = new Date(2026, 10, 26, 12); // java nis të hënën 23.11
const iso = (d, o = 10) => new Date(2026, 10, d, o).toISOString();

test("pershendetja sipas orës", () => {
  assert.equal(pershendetja(8), "Mirëmëngjes");
  assert.equal(pershendetja(13), "Mirëdita");
  assert.equal(pershendetja(21), "Mirëmbrëma");
  assert.equal(pershendetja(2), "Mirëmbrëma");
});

test("ndryshimiIJaves: i fundit i javës minus i fundit para saj; pa bazë → null", () => {
  const h = [
    { perqindja: 48, krijuar_me: iso(18) },
    { perqindja: 50, krijuar_me: iso(20) },
    { perqindja: 53, krijuar_me: iso(24) },
    { perqindja: 56, krijuar_me: iso(25) },
  ];
  assert.equal(ndryshimiIJaves(h, E_ENJTE), 6);
  assert.equal(ndryshimiIJaves(h.slice(0, 2), E_ENJTE), null); // asgjë këtë javë
  assert.equal(ndryshimiIJaves(h.slice(2), E_ENJTE), null); // asgjë para
  assert.equal(tekstiIJaves(6), "+6 këtë javë");
  assert.equal(tekstiIJaves(-3), "−3 këtë javë");
  assert.equal(tekstiIJaves(0), "E njëjtë si javën e kaluar");
  assert.equal(tekstiIJaves(null), null);
});

test("qeHereEFundit: punë të reja për ty, afati, ose asgjë", () => {
  const punet = [
    { krijuar_me: iso(25), perTy: true },
    { krijuar_me: iso(25), perTy: true },
    { krijuar_me: iso(25), perTy: false },
    { krijuar_me: iso(20), perTy: true },
  ];
  assert.equal(
    qeHereEFundit({ heraEFundit: iso(24), punet, afatiMeIAfert: 3 }),
    "Që herën e fundit: 2 punë të reja për ty · afati i një pune të ruajtur mbaron pas 3 ditësh",
  );
  assert.equal(qeHereEFundit({ heraEFundit: iso(24), punet: [{ krijuar_me: iso(25), perTy: false }], afatiMeIAfert: 1 }), "Që herën e fundit: 1 punë e re · afati i një pune të ruajtur mbaron nesër");
  assert.equal(qeHereEFundit({ heraEFundit: null, punet, afatiMeIAfert: 1 }), null);
  assert.equal(qeHereEFundit({ heraEFundit: iso(26), punet, afatiMeIAfert: 5 }), null);
});
