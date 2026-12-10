// "Ndërro punën" te karta "Hapi i radhës" (10.12): cilat punë dalin në fletë dhe cila punë tregohet, me rënien
// te zgjedhja automatike kur puna e zgjedhur s'është më.
import { test } from "node:test";
import assert from "node:assert/strict";

import { kaNderrim, punaEHeroit, punetPerNderrim } from "../src/lib/kreu-logjika.ts";

// Si bashkoPunetEMia: me rezultat (më e reja e para), pastaj të ruajturat pa kontroll.
const PUNET = [
  { puna_id: "a", titulli: "Full Stack Engineer", kompania: "infisical", perqindja: 15 },
  { puna_id: "b", titulli: "Junior QA", kompania: "Arbëria Labs", perqindja: 58 },
  { puna_id: "c", titulli: "Asistent/e", kompania: "Studio", perqindja: null },
];

test("pa zgjedhje: karta tregon punën e parë, si deri tani", () => {
  assert.equal(punaEHeroit(PUNET, null)?.puna_id, "a");
});

test("zgjedhja e ruajtur fiton kur puna është ende në listë me rezultat", () => {
  assert.equal(punaEHeroit(PUNET, "b")?.puna_id, "b");
});

test("puna e zgjedhur s'është më (u fshi, s'ka rezultat): kthehet te zgjedhja automatike", () => {
  assert.equal(punaEHeroit(PUNET, "zhdukur")?.puna_id, "a");
  assert.equal(punaEHeroit(PUNET, "c")?.puna_id, "a"); // e ruajtur, por pa rezultat
  assert.equal(punaEHeroit(PUNET.slice(1), "a")?.puna_id, "b");
});

test("pa punë: asnjë punë te karta", () => {
  assert.equal(punaEHeroit([], "a"), null);
  assert.equal(punaEHeroit([], null), null);
});

test("fleta liston vetëm punët me rezultat, pa dyfishe, me renditjen e listës", () => {
  const lista = punetPerNderrim([...PUNET, { puna_id: "b", perqindja: 40 }]);
  assert.deepEqual(lista.map((p) => [p.puna_id, p.perqindja]), [["a", 15], ["b", 58]]);
});

test("butoni del vetëm me dy ose më shumë punë me rezultat", () => {
  assert.equal(kaNderrim(PUNET), true);
  assert.equal(kaNderrim(PUNET.slice(1)), false); // një me rezultat + një pa
  assert.equal(kaNderrim([]), false);
  assert.equal(kaNderrim([{ puna_id: "a", perqindja: 10 }, { puna_id: "a", perqindja: 12 }]), false);
});
