import { test } from "node:test";
import assert from "node:assert/strict";

// Çdo import me një query të ri e rilexon modulin me ambientin e tanishëm.
let n = 0;
async function demo(env) {
  for (const k of Object.keys(process.env)) if (k.startsWith("EXPO_PUBLIC_QUICK_LOGIN") || k.startsWith("EXPO_PUBLIC_DEMO_")) delete process.env[k];
  Object.assign(process.env, env);
  return (await import(`../src/lib/hyrja-demo.ts?v=${n++}`)).LLOGARITE_DEMO;
}
const kredencialet = { EXPO_PUBLIC_DEMO_KERKUES_EMAIL: "k@demo.test", EXPO_PUBLIC_DEMO_KERKUES_PASSWORD: "x" };

test("hyrja demo: pa flamur (parazgjedhja) → asnjë buton", async () => {
  assert.equal((await demo(kredencialet)).length, 0);
  assert.equal((await demo({ ...kredencialet, EXPO_PUBLIC_QUICK_LOGIN: "" })).length, 0);
  assert.equal((await demo({ ...kredencialet, EXPO_PUBLIC_QUICK_LOGIN: "0" })).length, 0);
});

test("hyrja demo: '1' ose 'true' → vetëm rolet me email dhe fjalëkalim", async () => {
  assert.deepEqual((await demo({ ...kredencialet, EXPO_PUBLIC_QUICK_LOGIN: "1" })).map((l) => l.lloji), ["kerkues"]);
  assert.equal((await demo({ ...kredencialet, EXPO_PUBLIC_QUICK_LOGIN: "true" })).length, 1);
  assert.equal((await demo({ EXPO_PUBLIC_QUICK_LOGIN: "1" })).length, 0);
});
