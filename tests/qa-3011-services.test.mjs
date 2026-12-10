import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

const fixtures = {
  "@react-native-async-storage/async-storage": "const values = new Map(); export default { getItem: async (key) => values.get(key) ?? null, setItem: async (key, value) => { values.set(key, value); } };",
  "expo-constants": "export const ExecutionEnvironment = { StoreClient: 'store' }; export default { easConfig: { projectId: 'qa' } };",
  "expo-notifications": "export const qa = { token: null }; export const getExpoPushTokenAsync = async () => { if (!qa.token) throw new Error('Simulated offline token lookup'); return { data: qa.token }; };",
  "react-native": "export const Platform = { OS: 'android' };",
  "@/lib/analitika": "export const ngjarje = () => {};",
  "@/lib/kujtesat": "export const kerkoLejen = async () => 'dhene';",
  "@/lib/rrjeti": "export const KOHA_E_LEXIMIT = 15000; export const meKohe = (p) => p;",
  "@/lib/push-dalja": "export const CELESI_I_TOKENIT = 'qa-token';",
  "@/lib/supabase": "export const supabase = { rpc: async () => { throw new Error('Unexpected RPC'); }, from: () => { throw new Error('Unexpected Supabase query'); } };",
};
const stubUrl = (name) => `data:text/javascript,${encodeURIComponent(fixtures[name])}`;
const profileModule = new URL("../src/lib/profili-detajet.ts", import.meta.url).href;

// Import the real services with a stubbed Supabase module and mobile APIs. No environment or live client is loaded.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (Object.hasOwn(fixtures, specifier)) return { url: stubUrl(specifier), shortCircuit: true };
    if (specifier.startsWith("@/lib/")) {
      return next(new URL(`../src/lib/${specifier.slice(6)}.ts`, import.meta.url).href, context);
    }
    if (context.parentURL === profileModule && specifier === "./profili-detajet-logjika") {
      return next("./profili-detajet-logjika.ts", context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === profileModule) {
      const source = stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), { mode: "transform" });
      return { format: "module", source, shortCircuit: true };
    }
    return next(url, context);
  },
});

let services;
try {
  services = await Promise.all([
    import("../src/lib/profili-detajet.ts"),
    import("../src/lib/push.ts"),
    import("../src/lib/punet.ts"),
    import("@/lib/supabase"),
    import("expo-notifications"),
  ]);
} finally {
  hooks.deregister();
}
const [{ duhetHapurNjohja, lexoHapinENjohjes, ruajHapinENjohjes, shenoNjohjenTeMbyllur }, { ndizPush, lexoCilesiminEPushit }, { kontrolloLinkun, shtoPunenNgaLinku }, { supabase }, { qa }] = services;

/** Serveri kthen rreshtin e profilit pas parambushjes nga Fillimi: vetëm fushat, pa përgjigjet e Njohjes. */
const vetemFushaEParambushur = (t) =>
  t.mock.method(supabase, "from", () => ({
    select: () => ({ maybeSingle: async () => ({ data: { fushat: ["teknologji"] }, error: null }) }),
  }));

test("QA B01: role prefill opens onboarding at step one", async (t) => {
  vetemFushaEParambushur(t);
  assert.equal(await duhetHapurNjohja("qa-role-prefill"), true);
  assert.equal(await lexoHapinENjohjes("qa-role-prefill"), 0);
});

test("QA B01b: failed profile read does not open onboarding", async () => {
  assert.equal(await duhetHapurNjohja("qa-offline"), false);
});

test("QA B02: saved progress resumes per account until explicitly closed", async (t) => {
  vetemFushaEParambushur(t);
  const uid = "qa-onboarding-resume";
  for (const step of [1, 2, 3]) {
    await ruajHapinENjohjes(uid, step);
    assert.equal(await duhetHapurNjohja(uid), true);
    assert.equal(await lexoHapinENjohjes(uid), step);
  }
  assert.equal(await lexoHapinENjohjes("qa-other-account"), 0);
  await shenoNjohjenTeMbyllur(uid);
  assert.equal(await duhetHapurNjohja(uid), false);
});

test("QA B14: granted OS permission with failed token retrieval has a failure result", async () => {
  assert.equal(await ndizPush("qa-user"), "gabim");
  assert.equal(await lexoCilesiminEPushit("qa-user"), "ne_pritje");
});

test("QA B14: enable RPC failure stays pending and a retry can confirm registration", async (t) => {
  t.mock.method(supabase, "rpc", async (name) => ({
    error: name === "ndrysho_njoftimet" ? { code: "NETWORK" } : null,
  }));
  qa.token = "ExpoPushToken[abcdefghijk]";
  try {
    assert.equal(await ndizPush("qa-push"), "gabim");
    assert.equal(await lexoCilesiminEPushit("qa-push"), "ne_pritje");
    supabase.rpc.mock.mockImplementation(async () => ({ error: null }));
    assert.equal(await ndizPush("qa-push"), "ndezur");
  } finally {
    qa.token = null;
  }
});

test("QA: job import returns an already listed job without inserting again", async (t) => {
  const canonical = "https://jobs.example.com/role";
  const data = { id: "qa-job", linku: canonical, private: false, titulli: "Developer", kompania: "QA" };
  const maybeSingle = async () => ({ data, error: null });
  t.mock.method(supabase, "from", (table) => {
    assert.equal(table, "punet");
    return {
      select: () => ({
        eq: (column, value) => {
          assert.equal(column, "linku");
          assert.equal(value, canonical);
          return { limit: () => ({ maybeSingle }) };
        },
      }),
    };
  });
  const result = await shtoPunenNgaLinku(
    { linku: "https://JOBS.example.com/role/?utm_source=qa", titulli: "Developer", kompania: "QA" },
  );
  assert.equal(result.ekzistonte, true);
  assert.equal(result.puna.id, "qa-job");
});

test("QA B04: job import rejects a port outside the URL range", () => {
  assert.equal(kontrolloLinkun("https://jobs.example.com:65536/role").ok, false);
  assert.equal(kontrolloLinkun("https://jobs.example.com:0/role").ok, false);
  assert.equal(kontrolloLinkun("https://jobs.example.com:65535/role").ok, true);
});
