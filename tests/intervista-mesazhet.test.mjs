import { test } from "node:test";
import assert from "node:assert/strict";
import { lexoMesazhinNgaFaqja, koduoPerFaqen } from "../src/lib/intervista/mesazhet.ts";

// 1. Mesazhet e refuzuara

test("lexoMesazhinNgaFaqja : jo json → null", () => {
  const r = lexoMesazhinNgaFaqja("jo json");
  assert.strictEqual(r, null);
});

test("lexoMesazhinNgaFaqja : lloji i panjohur → null", () => {
  const r = lexoMesazhinNgaFaqja('{"lloji":"pse"}');
  assert.strictEqual(r, null);
});

test("lexoMesazhinNgaFaqja : teksti i gjatë → null", () => {
  // JSON i vlefshëm: e refuzon vetëm kufiri i gjatësisë.
  const long = JSON.stringify({ lloji: "ngarkuar", mbushja: "a".repeat(4000) });
  const r = lexoMesazhinNgaFaqja(long);
  assert.strictEqual(r, null);
});

// 2. Mesazhi ngarkuar

test("lexoMesazhinNgaFaqja : ngarkuar → { lloji: \"ngarkuar\" }", () => {
  const r = lexoMesazhinNgaFaqja('{"lloji":"ngarkuar"}');
  assert.deepStrictEqual(r, { lloji: "ngarkuar" });
});

// 3. foli_mbaroi pa id

test("lexoMesazhinNgaFaqja : foli_mbaroi pa id → null", () => {
  const r = lexoMesazhinNgaFaqja('{"lloji":"foli_mbaroi"}');
  assert.strictEqual(r, null);
});

// 4. kamera_statistika sy > fytyra

test("lexoMesazhinNgaFaqja : kamera_statistika sy > fytyra → null", () => {
  const r = lexoMesazhinNgaFaqja('{"lloji":"kamera_statistika","kornizat":10,"fytyra":8,"sy":9}');
  assert.strictEqual(r, null);
});

// 5. kamera_statistika me numra të vlefshëm

test("lexoMesazhinNgaFaqja : kamera_statistika → numra", () => {
  const r = lexoMesazhinNgaFaqja('{"lloji":"kamera_statistika","kornizat":10,"fytyra":8,"sy":5}');
  assert.deepStrictEqual(r, { lloji: "kamera_statistika", kornizat: 10, fytyra: 8, sy: 5 });
});

// 6. koduoPerFaqen ndalo

test("koduoPerFaqen : ndalo → JSON string", () => {
  const r = koduoPerFaqen({ lloji: "ndalo" });
  assert.strictEqual(r, '{"lloji":"ndalo"}');
});

test("lexoMesazhinNgaFaqja : sesioni_gati → tipi dhe tipi aktual; tip i panjohur → null", () => {
  assert.deepEqual(lexoMesazhinNgaFaqja(JSON.stringify({ lloji: "sesioni_gati", tipi: "play-and-record", aktual: "play-and-record" })), {
    lloji: "sesioni_gati",
    tipi: "play-and-record",
    aktual: "play-and-record",
  });
  assert.deepEqual(lexoMesazhinNgaFaqja(JSON.stringify({ lloji: "sesioni_gati", tipi: "playback" })), { lloji: "sesioni_gati", tipi: "playback", aktual: "" });
  assert.equal(lexoMesazhinNgaFaqja(JSON.stringify({ lloji: "sesioni_gati", tipi: "record" })), null);
});

test("koduoPerFaqen : sesioni → JSON string", () => {
  assert.deepEqual(JSON.parse(koduoPerFaqen({ lloji: "sesioni", tipi: "play-and-record" })), { lloji: "sesioni", tipi: "play-and-record" });
});
