import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bashkoTeParet,
  boshlleqetEPozites,
  EMRI_I_LLOJIT,
  HAPAT_E_RRUGES,
  kuNgecin,
  lexoLlojinEFteses,
  lexoRrugen,
  REKOMANDIMI_PER_HAPIN,
  teRinjte,
} from "../src/lib/rolet-logjika.ts";

test("lexoLlojinEFteses: praktike njihet, çdo gjë tjetër e panjohur bëhet bisedë", () => {
  assert.equal(lexoLlojinEFteses("praktike"), "praktike");
  assert.equal(lexoLlojinEFteses("apliko"), "apliko");
  assert.equal(lexoLlojinEFteses("bisede"), "bisede");
  assert.equal(lexoLlojinEFteses("diçka"), "bisede");
  assert.equal(lexoLlojinEFteses(null), "bisede");
  assert.equal(EMRI_I_LLOJIT.praktike, "Ftesë për intervistë praktike");
});

test("boshlleqetEPozites: numëron një herë për kandidat, pa dallim shkronjash, renditur", () => {
  const k = [
    { mungon: ["Jest", "Docker", "jest"] },
    { mungon: ["JEST", "SQL"] },
    { mungon: ["Docker", "Jest"] },
    { mungon: [] },
  ];
  assert.deepEqual(boshlleqetEPozites(k, 3), [
    { aftesia: "Jest", numri: 3 },
    { aftesia: "Docker", numri: 2 },
    { aftesia: "SQL", numri: 1 },
  ]);
  assert.deepEqual(boshlleqetEPozites(k, 1), [{ aftesia: "Jest", numri: 3 }]);
  assert.deepEqual(boshlleqetEPozites([], 3), []);
  assert.deepEqual(boshlleqetEPozites([{ mungon: ["  "] }], 3), []);
});

test("teRinjte: vizita e parë s'shënon asnjë; më pas vetëm kodet që s'ishin", () => {
  assert.equal(teRinjte(["a", "b"], null).size, 0);
  assert.deepEqual([...teRinjte(["a", "b", "c"], ["a"])], ["b", "c"]);
  assert.equal(teRinjte(["a"], ["a", "z"]).size, 0);
});

test("bashkoTeParet: pa dyfishime, të rejat para, me kufi", () => {
  assert.deepEqual(bashkoTeParet(["a", "b"], ["c", "a"]), ["c", "a", "b"]);
  assert.deepEqual(bashkoTeParet(null, ["x"]), ["x"]);
  assert.equal(bashkoTeParet(Array.from({ length: 300 }, (_, i) => `k${i}`), ["n"], 200).length, 200);
});

test("lexoRrugen: mjaft=false kur serveri e fsheh; null për hapat nën k", () => {
  assert.deepEqual(lexoRrugen({ k: 5, mjaft: false }), { mjaft: false, k: 5 });
  assert.deepEqual(lexoRrugen(null), { mjaft: false, k: 5 });
  assert.deepEqual(lexoRrugen({ k: 5, mjaft: true }), { mjaft: false, k: 5 }); // pa studentet: s'besohet
  const r = lexoRrugen({ k: 5, mjaft: true, studentet: 46, hapat: { cv: 41, perputhja: 38, intervista: null, meso: "12", gati: 9 } });
  assert.equal(r.mjaft, true);
  assert.deepEqual(r.hapat, { cv: 41, perputhja: 38, intervista: null, meso: null, gati: 9 });
});

test("kuNgecin: rënia relative më e madhe, pa hapat e panjohur, nën 20% s'quhet ngecje", () => {
  assert.deepEqual(kuNgecin({ cv: 41, perputhja: 38, intervista: 19, meso: 12, gati: 9 }), {
    hapi: "intervista",
    nga: 38,
    ne: 19,
    humbja: 50,
  });
  assert.equal(kuNgecin({ cv: 40, perputhja: 38, intervista: 36, meso: 34, gati: 33 }), null);
  // Hapi i fshehur (null) s'krahasohet me fqinjët.
  assert.deepEqual(kuNgecin({ cv: 40, perputhja: null, intervista: 10, meso: 9, gati: null }), null);
  assert.deepEqual(kuNgecin({ cv: 40, perputhja: 10, intervista: null, meso: null, gati: null })?.hapi, "perputhja");
  assert.equal(kuNgecin({ cv: null, perputhja: null, intervista: null, meso: null, gati: null }), null);
});

test("çdo hap ka një rekomandim të gatshëm (titulli ≥ 3, mesazhi ≤ 500, si te serveri)", () => {
  for (const h of HAPAT_E_RRUGES) {
    assert.ok(REKOMANDIMI_PER_HAPIN[h].titulli.length >= 3);
    assert.ok(REKOMANDIMI_PER_HAPIN[h].titulli.length <= 120);
    assert.ok(REKOMANDIMI_PER_HAPIN[h].teksti.length <= 500);
  }
});

// Mbrojtjet e migrimit: kontroll statik i tekstit (s'ka Postgres këtu). E pamja e plotë: blloku TESTI në fund të skedarit.
const sql = readFileSync(new URL("../supabase/migrations/20261205100000_rolet_0512.sql", import.meta.url), "utf8");
const pjesa = (emri) => {
  const i = sql.indexOf(`create or replace function public.${emri}(`);
  assert.ok(i >= 0, `mungon ${emri}`);
  return sql.slice(i, sql.indexOf("$$;", i));
};

test("migrimi: funksionet e brendshme s'i thërret app-i; të hapurat kanë grant vetëm për authenticated", () => {
  assert.match(sql, /revoke execute on function public\.rruga_te_dhenat\(uuid, text, int\) from public, anon, authenticated;/);
  assert.match(sql, /revoke execute on function public\.puna_e_rekomandueshme\(uuid, text\) from public, anon, authenticated;/);
  for (const f of ["rruga_e_kohortes(text, int)", "punet_per_rekomandim()", "rekomando_punen(text, int, text, text)", "rekomandimet_per_mua()", "fto_kandidatin(text, text, text, text)"]) {
    assert.ok(sql.includes(`revoke execute on function public.${f} from public, anon;`), f);
    assert.ok(sql.includes(`grant execute on function public.${f} to authenticated;`), f);
  }
  assert.ok(!/grant execute on function public\.\w+\([^)]*\) to anon/.test(sql));
});

test("migrimi: çdo funksion security definer ka search_path bosh", () => {
  const definer = sql.match(/language \w+ \w+ security definer[^\n]*/g) ?? [];
  assert.ok(definer.length >= 6);
  for (const d of definer) assert.match(d, /set search_path = ''/);
});

test("migrimi: rruga kontrollon rolin dhe verifikimin dhe fsheh çdo hap me k_fsheh", () => {
  const f = pjesa("rruga_e_kohortes");
  assert.match(f, /lloji_im\(\) is distinct from 'qender'/);
  assert.match(f, /organizata_ime_e_verifikuar\(\)/);
  for (const h of ["cv", "perputhja", "intervista", "meso", "gati"]) {
    const kolapsuar = f.replace(/\s+/g, " ");
    assert.ok(kolapsuar.includes(`'${h}', public.k_fsheh((c ->> '${h}')::int, (a ->> '${h}')::int, k)`), h);
  }
  assert.match(pjesa("rruga_te_dhenat"), /\) >= 5/);
});

test("migrimi: rekomandimi i punës vetëm për partnerë të pranuar ose thirrjet e qendrës", () => {
  const f = pjesa("puna_e_rekomandueshme");
  assert.match(f, /p\.aktive and not p\.private/);
  assert.match(f, /pt\.gjendja = 'pranuar'/);
  assert.match(f, /p\.pronari_id = q\.llogaria_id/);
  assert.match(pjesa("rekomando_punen"), /puna_e_rekomandueshme\(v_org, p_puna_id\)/);
  assert.match(pjesa("rekomandimet_per_mua"), /r\.puna_id is null or \(p\.aktive and not p\.private\)/);
});

test("migrimi: fto_kandidatin pranon praktike, si edhe check-u i tabelës", () => {
  assert.match(sql, /check \(lloji in \('apliko', 'bisede', 'praktike'\)\)/);
  assert.match(pjesa("fto_kandidatin"), /p_lloji not in \('apliko', 'bisede', 'praktike'\)/);
  assert.match(pjesa("fto_kandidatin"), /kandidatet_brenda\(v_uid, p_puna_id\)/);
});
