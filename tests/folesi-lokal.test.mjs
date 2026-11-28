// folesiLokal.ts me expo-speech të rremë: "ndaloLokalisht" gjatë pritjes për listën e zërave s'lejon të flitet më vonë.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const RREMI = `
export const stop = () => Promise.resolve();
export const getAvailableVoicesAsync = () => new Promise((zgjidh) => (globalThis.zeriTest.leshoZerat = () => zgjidh([])));
export const speak = (teksti) => globalThis.zeriTest.thene.push(teksti);
`;

registerHooks({
  resolve(specifikuesi, konteksti, vazhdo) {
    if (specifikuesi === "expo-speech") return { url: "test:expo-speech", shortCircuit: true };
    if (specifikuesi === "./zeriLokal") return vazhdo("./zeriLokal.ts", konteksti);
    return vazhdo(specifikuesi, konteksti);
  },
  load(url, konteksti, vazhdo) {
    if (url === "test:expo-speech") return { format: "module", source: RREMI, shortCircuit: true };
    return vazhdo(url, konteksti);
  },
});

globalThis.zeriTest = { thene: [], leshoZerat: null };
const { folLokalisht, ndaloLokalisht } = await import("../src/lib/intervista/folesiLokal.ts");
const rradha = () => new Promise((zgjidh) => setImmediate(zgjidh));

test("ndaloLokalisht gjatë pritjes për zërat: telefoni s'flet më pas", async () => {
  const funde = [];
  const nisja = folLokalisht("Why this role?", "en", { kurMbaron: (f) => funde.push(f) });
  await rradha();
  assert.equal(typeof globalThis.zeriTest.leshoZerat, "function", "pritej të ishte duke lexuar zërat");
  ndaloLokalisht();
  globalThis.zeriTest.leshoZerat();
  await nisja;
  assert.deepEqual(globalThis.zeriTest.thene, []);
  assert.deepEqual(funde, []); // radhën e mbyll thirrësi, jo ky callback
});

test("pa ndalim, pyetja thuhet", async () => {
  await folLokalisht("Tell me about yourself.", "en", { kurMbaron: () => {} });
  assert.deepEqual(globalThis.zeriTest.thene, ["Tell me about yourself."]);
});
