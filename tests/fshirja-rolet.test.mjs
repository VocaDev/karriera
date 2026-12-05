// "Fshije llogarinë" për punëdhënësin dhe qendrën (Google Play): rruga në app dhe kaskadat në bazë.
// Kontroll statik i burimit dhe i SQL-it (s'ka React Native as Postgres këtu).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { eshteCelesITeParave, PREFIKSI_I_TE_PARAVE } from "../src/lib/rolet-logjika.ts";

const lexo = (rruga) => readFileSync(new URL(`../${rruga}`, import.meta.url), "utf8");

test("çdo rol ka një rrugë të dukshme te 'Fshije llogarinë'", () => {
  const tabet = lexo("src/app/organizata/_layout.tsx");
  // Punëdhënësi: Profili i fshehur, Kompania e dukshme → fshirja duhet te Kompania.
  assert.match(tabet, /name="profili" hidden=\{punedhenes\}/);
  assert.match(tabet, /name="kompania" hidden=\{!punedhenes\}/);
  assert.match(lexo("src/app/organizata/kompania/index.tsx"), /<FshiLlogarine lloji="punedhenes" \/>/);
  // Qendra: tab Profili (ProfiliIm) e shfaq për çdo rol që s'është kërkues.
  assert.match(lexo("src/app/organizata/profili/index.tsx"), /<ProfiliIm \/>/);
  assert.match(lexo("src/components/ProfiliIm.tsx"), /\{!kerkues && <FshiLlogarine lloji=\{profili\.lloji\} \/>\}/);
  // Kërkuesi: te Cilësimet.
  assert.match(lexo("src/app/cilesimet.tsx"), /<FshiLlogarine lloji="kerkues" \/>/);
});

test("konfirmimi tregon çka fshihet për secilin rol", () => {
  const f = lexo("src/components/FshiLlogarine.tsx");
  assert.match(f, /punedhenes:\s*\n?\s*"Fshihen përgjithmonë: llogaria, profili i kompanisë, pozitat[^"]*ftesat dhe bisedat/);
  assert.match(f, /qender:\s*\n?\s*"Fshihen përgjithmonë: llogaria, profili i qendrës, thirrjet[^"]*partneritetet/);
  // Dy konfirmime para thirrjes së serverit.
  assert.match(f, /Ta fshijmë llogarinë\?/);
  assert.match(f, /Je krejt i sigurt\?/);
});

test("kaskada: asnjë FK drejt llogarisë, punëve, organizatës apo ftesës s'e bllokon fshirjen", () => {
  const dosja = new URL("../supabase/migrations/", import.meta.url);
  const skedaret = [
    ...readdirSync(dosja).filter((s) => s.endsWith(".sql")).map((s) => readFileSync(new URL(s, dosja), "utf8")),
    lexo("supabase/j6-hyrja-rls.sql"),
  ];
  const fk = /references\s+(auth\.users|public\.punet|public\.organizatat|public\.ftesat|public\.profiles)\s*\(id\)([^,\n]*)/g;
  let gjetur = 0;
  for (const sql of skedaret) {
    for (const rresht of sql.split("\n")) {
      if (rresht.trim().startsWith("--")) continue;
      for (const m of rresht.matchAll(fk)) {
        gjetur++;
        assert.match(m[2], /on delete (cascade|set null)/, `FK pa kaskadë: ${rresht.trim()}`);
      }
    }
  }
  assert.ok(gjetur >= 30, `u gjetën vetëm ${gjetur} FK`);
  // Pozitat e punëdhënësit/qendrës zhduken me llogarinë; çdo gjë që varet nga një pozitë i ndjek.
  assert.match(lexo("supabase/j6-hyrja-rls.sql"), /add column if not exists pronari_id uuid default auth\.uid\(\) references auth\.users \(id\) on delete cascade/);
});

test("çelësat lokalë 'Të rinj' njihen për pastrim te dalja", () => {
  assert.equal(eshteCelesITeParave(`${PREFIKSI_I_TE_PARAVE}11111111-1111-4111-8111-111111111111`), true);
  assert.equal(eshteCelesITeParave("karriera.njohja.mbaroi.x"), false);
  assert.match(lexo("src/lib/hyrja.ts"), /pastroTeParet\(\),/);
});
