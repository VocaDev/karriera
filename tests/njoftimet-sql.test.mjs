// Numrat "N punë të reja për ty" (ditor dhe javor) duhet të përputhen me listën e parazgjedhur te Punët.
// Kontroll mbi vetë SQL-in e migrimeve; sjellja provohet në bazë gjatë provës me rollback para aplikimit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lexo = (emri) => readFileSync(new URL(`../supabase/migrations/${emri}`, import.meta.url), "utf8");

for (const [skedari, funksioni] of [
  ["20261129140000_njoftimet.sql", "njofto_punet_e_reja"],
  ["20261129150000_kujtesat_e_serverit.sql", "njofto_javen"],
]) {
  test(`${funksioni}: pa punët jashtë Kosovës, me fushën e ruajtur të punës`, () => {
    const sql = lexo(skedari);
    const nisja = sql.indexOf(`function public.${funksioni}()`);
    assert.ok(nisja >= 0, "mungon funksioni");
    const trupi = sql.slice(nisja, sql.indexOf("revoke execute", nisja));
    const numerimi = trupi.slice(trupi.indexOf("with "), trupi.indexOf("numrat as"));
    assert.match(numerimi, /coalesce\(p\.kategoria, public\.kategoria_e_punes\(p\.titulli, p\.roli\)\) as kategoria/);
    assert.match(numerimi, /\band p\.vendi is null\b/);
  });
}
