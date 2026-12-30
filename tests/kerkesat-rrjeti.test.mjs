import { test } from "node:test";
import assert from "node:assert/strict";
import { meKufiPaInternet, meNjeRiprovim } from "../src/lib/kerkesat-rrjeti.ts";
import { eshtePaInternet } from "../src/lib/gabimet-rrjeti.ts";
import { PA_INTERNET_SHKURT } from "../src/lib/mesazhet.ts";

const U = "https://x.supabase.co/rest/v1/punet";
const ngaLista = (lista) => {
  let i = 0;
  const f = async () => {
    const v = lista[Math.min(i++, lista.length - 1)];
    if (v instanceof Error) throw v;
    return new Response(null, { status: v });
  };
  return { f, sa: () => i };
};

test("leximi riprovohet vetëm një herë", async () => {
  const pa = ngaLista([new Error("fetch failed")]);
  await assert.rejects(meNjeRiprovim(pa.f, 1)(U), /fetch failed/);
  assert.equal(pa.sa(), 2);
  const u = ngaLista([new Error("fetch failed"), 200]);
  assert.equal((await meNjeRiprovim(u.f, 1)(new URL(U))).status, 200);
  const k = ngaLista([503, 200]);
  assert.equal((await meNjeRiprovim(k.f, 1)(U, { method: "GET" })).status, 200);
});

test("shkrimet, hyrja dhe AI-ja s'riprovohen; as kërkesa që e ndalëm vetë", async () => {
  for (const [u, o] of [[U, { method: "POST" }], [U, { method: "DELETE" }], ["https://x.supabase.co/auth/v1/user", {}], ["https://x.supabase.co/functions/v1/gati", { method: "POST" }]]) {
    const x = ngaLista([new Error("fetch failed")]);
    await assert.rejects(meNjeRiprovim(x.f, 1)(u, o));
    assert.equal(x.sa(), 1);
  }
  const n = ngaLista([new Error("aborted")]);
  await assert.rejects(meNjeRiprovim(n.f, 1)(U, { signal: AbortSignal.abort() }));
  assert.equal(n.sa(), 1);
});

const koha = { paRrjet: 5, paDalje: 25 };
const kurre = () => new Promise(() => {});
const gabim = () => new Error(PA_INTERNET_SHKURT);

test("pa internet pritja ndalet shpejt; me internet vazhdon", async () => {
  await assert.rejects(meKufiPaInternet(kurre(), async () => ({ isConnected: false }), gabim, koha), /S'ke lidhje/);
  await assert.rejects(meKufiPaInternet(kurre(), async () => ({ isConnected: true, isInternetReachable: false }), gabim, koha), /S'ke lidhje/);
  const ngadale = new Promise((r) => setTimeout(() => r("ok"), 50));
  assert.equal(await meKufiPaInternet(ngadale, async () => ({ isConnected: true, isInternetReachable: true }), gabim, koha), "ok");
  const pa = new Promise((r) => setTimeout(() => r("ok"), 50));
  assert.equal(await meKufiPaInternet(pa, async () => { throw new Error("x"); }, gabim, koha), "ok");
  assert.equal(await meKufiPaInternet(Promise.resolve(1), async () => ({ isConnected: false }), gabim, koha), 1);
});

test("mesazhi ynë njihet si pa internet edhe pasi kalon nëpër librari", () => {
  assert.equal(eshtePaInternet({ message: `Error: ${PA_INTERNET_SHKURT}` }), true);
});
