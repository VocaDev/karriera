import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

const fixtures = {
  "@react-native-async-storage/async-storage": "export default { getItem: async () => null, setItem: async () => {} };",
  "expo-constants": "export const ExecutionEnvironment = { StoreClient: 'store' }; export default { easConfig: { projectId: 'qa' } };",
  "expo-notifications": "export const getExpoPushTokenAsync = async () => { throw new Error('Simulated offline token lookup'); };",
  "react-native": "export const Platform = { OS: 'android' };",
  "@/lib/analitika": "export const ngjarje = () => {};",
  "@/lib/kujtesat": "export const kerkoLejen = async () => 'dhene';",
  "@/lib/push-dalja": "export const CELESI_I_TOKENIT = 'qa-token';",
  "@/lib/supabase": "export const supabase = { from: () => { throw new Error('Unexpected Supabase query'); } };",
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
  ]);
} finally {
  hooks.deregister();
}
const [{ duhetHapurNjohja }, { ndizPush }, { kontrolloLinkun, shtoPunenNgaLinku }, { supabase }] = services;

test("QA B01: unfinished onboarding opens after the role has seeded a details row", { todo: "The onboarding guard only opens when the row is absent" }, async (t) => {
  t.mock.method(supabase, "from", (table) => {
    assert.equal(table, "profili_detajet");
    return { select: () => ({ maybeSingle: async () => ({ data: { user_id: "qa-user" }, error: null }) }) };
  });
  assert.equal(await duhetHapurNjohja("qa-user"), true);
});

test("QA B14: granted OS permission with failed token retrieval has a failure result", { todo: "Registration failure currently surfaces as enabled" }, async () => {
  assert.equal(await ndizPush("qa-user"), "gabim");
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

test("QA B04: job import rejects a port outside the URL range", { todo: "The regex accepts any five-digit port" }, () => {
  assert.equal(kontrolloLinkun("https://jobs.example.com:65536/role").ok, false);
});
