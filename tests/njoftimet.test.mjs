import { test } from "node:test";
import assert from "node:assert/strict";
import { grupoSipasDites, kohaENjoftimit, lidhjaESigurt, ngaRreshti, rrugaEPrekjes } from "../src/lib/njoftimet-logjika.ts";

const tani = new Date(2026, 10, 29, 15, 0);
const r = (id, ore, extra = {}) => ({
  id,
  lloji: "ftese",
  titulli: "Një kompani të ftoi",
  teksti: "Junior Developer",
  lidhja: "/ftesat/abc",
  lexuar_me: null,
  krijuar_me: new Date(2026, 10, 29, ore).toISOString(),
  ...extra,
});

test("ngaRreshti: rreshti i mirë, lexuar nga lexuar_me, rreshtat e dëmtuar hidhen", () => {
  const n = ngaRreshti(r("1", 10));
  assert.equal(n.lexuar, false);
  assert.equal(n.lidhja, "/ftesat/abc");
  assert.equal(ngaRreshti(r("2", 10, { lexuar_me: "2026-11-29T10:00:00Z" })).lexuar, true);
  assert.equal(ngaRreshti(r("3", 10, { lloji: "reklame" })), null);
  assert.equal(ngaRreshti(r("4", 10, { titulli: "  " })), null);
  assert.equal(ngaRreshti(r("5", 10, { krijuar_me: "jo-date" })), null);
});

test("lidhjaESigurt: vetëm rrugë të brendshme të njohura", () => {
  assert.equal(lidhjaESigurt("/pune/123"), "/pune/123");
  assert.equal(lidhjaESigurt("/pune?filtri=te-reja"), "/pune?filtri=te-reja");
  assert.equal(lidhjaESigurt("https://evil.example"), null);
  assert.equal(lidhjaESigurt("//evil.example"), null);
  assert.equal(lidhjaESigurt("/cilesimet"), null);
  assert.equal(lidhjaESigurt("/pune/../hyrja"), null);
  assert.equal(lidhjaESigurt(42), null);
});

test("grupoSipasDites: Sot dhe Më herët, më të rejat lart, pa grupe bosh", () => {
  const xs = [r("a", 9), r("b", 14), { ...r("c", 9), krijuar_me: new Date(2026, 10, 27, 9).toISOString() }].map(ngaRreshti);
  const g = grupoSipasDites(xs, tani);
  assert.deepEqual(g.map((x) => x.titulli), ["Sot", "Më herët"]);
  assert.deepEqual(g[0].njoftimet.map((n) => n.id), ["b", "a"]);
  assert.deepEqual(grupoSipasDites([], tani), []);
});

test("kohaENjoftimit: tani, minuta, orë, dje, data", () => {
  const para = (ms) => new Date(tani.getTime() - ms).toISOString();
  assert.equal(kohaENjoftimit(para(20_000), tani), "tani");
  assert.equal(kohaENjoftimit(para(12 * 60_000), tani), "12 min");
  assert.equal(kohaENjoftimit(para(3 * 3_600_000), tani), "3 orë");
  assert.equal(kohaENjoftimit(new Date(2026, 10, 28, 20).toISOString(), tani), "dje");
  assert.equal(kohaENjoftimit(new Date(2026, 10, 20, 9).toISOString(), tani), "20 nën");
});

test("ngaRreshti: llojet afati dhe permbledhje_javore; lidhjet e serverit", () => {
  assert.equal(ngaRreshti(r("6", 10, { lloji: "afati", lidhja: "/pune/7f3a" })).lidhja, "/pune/7f3a");
  assert.equal(ngaRreshti(r("7", 10, { lloji: "permbledhje_javore", lidhja: "/permbledhja" })).lloji, "permbledhje_javore");
  assert.equal(ngaRreshti(r("8", 10, { titulli: "x".repeat(100) })).titulli.length, 80);
});

test("rrugaEPrekjes: kujtesat lokale hapin ekranin e vet", () => {
  const tonat = ["/pune", "/intervista"];
  assert.equal(rrugaEPrekjes({ rruga: "/pune" }, tonat), "/pune");
  assert.equal(rrugaEPrekjes({ rruga: "/intervista" }, tonat), "/intervista");
  assert.equal(rrugaEPrekjes({ rruga: "/pune/kosovajob-123" }, tonat), "/pune/kosovajob-123");
});

test("rrugaEPrekjes: push-i i serverit, edhe me lloj të panjohur, hap zilen", () => {
  const tonat = ["/pune", "/intervista"];
  for (const lloji of ["ftese", "mesazh", "punet", "afati", "java", "diçka_e_re"]) {
    assert.equal(rrugaEPrekjes({ lloji }, tonat), "/njoftimet", lloji);
  }
  assert.equal(rrugaEPrekjes({ lloji: "mesazh", ftesa_id: "33333333-3333-4333-8333-333333333333" }, tonat), "/njoftimet");
});

test("rrugaEPrekjes: asnjë rrugë nga jashtë; pa lloj dhe pa rrugë të njohur s'hapet asgjë", () => {
  const tonat = ["/pune", "/intervista"];
  for (const data of [null, undefined, "x", {}, { lloji: "" }, { lloji: 5 }, { rruga: "https://keq.example" }, { rruga: "/cilesimet" }, { rruga: "/pune/../cilesimet" }]) {
    assert.equal(rrugaEPrekjes(data, tonat), null, JSON.stringify(data));
  }
  assert.equal(rrugaEPrekjes({ rruga: "https://keq.example", lloji: "mesazh" }, tonat), "/njoftimet", "rruga e huaj injorohet");
});
