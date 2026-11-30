import { test } from "node:test";
import assert from "node:assert/strict";

import { RRJEDHA_BOSH, eshtePaZe, hapiIRrjedhes, mesazhiPasPergjigjes } from "../src/lib/intervista/zeri-pergjigja.ts";

// Rrjedha NDJSON siç e dërgon intervista-zeri (koka e supabase/functions/intervista-zeri/index.ts), me një transkript
// të vërtetë anglisht si te intervista e Gentit (30.11).
const RRESHTAT_SUKSES = [
  '{"e":"degjuar","transkripti":"I built a mobile app with React Native and Supabase for job seekers in Kosovo."}',
  '{"e":"kthesa","kthesa":{"nr":2,"lloji":"pyetje","reagimi":"Good.","pyetja":"Why Supabase?","shprehja":"neutrale"},"fund":false}',
  '{"e":"zeri_nga","ofruesi":"gemini"}',
  '{"e":"pcm","b":"AAAA","s":24000}',
  '{"e":"pcm","b":"BBBB","s":24000}',
  '{"e":"mbaroi"}',
];

test("përgjigje e dëgjuar (rrjedhë): transkripti, kthesa, mbarimi; pa paralajmërim", () => {
  const g = RRESHTAT_SUKSES.map((r) => JSON.parse(r)).reduce(hapiIRrjedhes, RRJEDHA_BOSH);
  assert.equal(g.transkripti.startsWith("I built a mobile app"), true);
  assert.equal(g.kthesaErdhi, true);
  assert.equal(g.mbaroi, true);
  assert.equal(g.gabimiZerit, null);
  assert.equal(mesazhiPasPergjigjes({ lloji: "u_degjua", gabimiZerit: null }), null);
  // Edhe kur zëri i Artës dështon pas transkriptit: përgjigjja s'merr "S'të dëgjova".
  assert.equal(mesazhiPasPergjigjes({ lloji: "u_degjua", gabimiZerit: "Zëri s'u krijua." }), null);
});

test("pa_ze i vërtetë (JSON pa rrjedhë) → një mesazh i vetëm 'S'të dëgjova'", () => {
  const pa = JSON.parse('{"degjuar":false,"transkripti":"","kodi":"pa_ze"}');
  assert.equal(eshtePaZe(pa), true);
  assert.match(mesazhiPasPergjigjes({ lloji: "s_degjova" }) ?? "", /^S'të dëgjova mirë/);
});

test("një përgjigje e dëgjuar në JSON s'është pa_ze; ngjarjet e panjohura s'prishin gjendjen", () => {
  assert.equal(eshtePaZe({ degjuar: true, transkripti: "Hello", kthesa: {} }), false);
  assert.equal(eshtePaZe(null), false);
  assert.deepEqual(hapiIRrjedhes(RRJEDHA_BOSH, { e: "zeri_nga", ofruesi: "x" }), RRJEDHA_BOSH);
});

test("zëri i ndërprerë mes rrjedhës: gabimiZerit pa e humbur transkriptin", () => {
  const g = ['{"e":"degjuar","transkripti":"Yes"}', '{"e":"kthesa"}', '{"e":"gabim_zerit","mesazhi":"Zëri u ndërpre."}']
    .map((r) => JSON.parse(r))
    .reduce(hapiIRrjedhes, RRJEDHA_BOSH);
  assert.deepEqual(g, { transkripti: "Yes", kthesaErdhi: true, mbaroi: false, gabimiZerit: "Zëri u ndërpre." });
});
