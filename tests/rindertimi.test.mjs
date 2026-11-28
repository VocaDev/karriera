import { test } from "node:test";
import assert from "node:assert/strict";
import {
  celesiFushes,
  celesiVleres,
  etiketaEPlaceholderit,
  celesiAftesiseSeRe,
  lexo,
  placeholderat,
  mbushPas,
  numerimi,
} from "../src/lib/rindertimi.ts";

// Test celesiFushes for non‑list section
test("celesiFushes për seksioni profili", () => {
  const sh = { seksioni: "profili", indeksi: null, fusha: null };
  assert.strictEqual(celesiFushes(sh), "profili/-/-");
});

// Test celesiVleres and etiketaEPlaceholderit
test("celesiVleres dhe etiketaEPlaceholderit", () => {
  assert.strictEqual(celesiVleres("a", "[x]"), "a|[x]");
  assert.strictEqual(etiketaEPlaceholderit("[ numri ]"), "numri");
});

// Test celesiAftesiseSeRe
test("celesiAftesiseSeRe", () => {
  assert.strictEqual(celesiAftesiseSeRe("s1"), "aftesite/+s1/-");
});

// Test lexo with simple fields and list items
test("lexo – fushat e thjeshta dhe elementet e listës", () => {
  const cv = {
    emri: "John",
    profili: "Software Engineer",
    telefoni: "+123456",
    pervoja: [
      { roli: "Developer", vende: "NY", periudha: "2020-22", pershkrimi: "Desc" },
    ],
  };
  // Fushë tekst
  assert.strictEqual(lexo(cv, { seksioni: "emri", indeksi: null, fusha: null }), "John");
  // Fushë e listës
  assert.strictEqual(
    lexo(cv, { seksioni: "pervoja", indeksi: 0, fusha: "roli" }),
    "Developer"
  );
  // Indeks i pasues
  assert.strictEqual(
    lexo(cv, { seksioni: "pervoja", indeksi: 5, fusha: "roli" }),
    null
  );
});

// Test placeholderat – unique placeholders
test("placeholderat – identifikimi i placeholder‑ve", () => {
  const s = {
    id: "s1",
    seksioni: "aftesite",
    para: "",
    lloji: "shto",
    indeks: null,
    fusha: null,
    pas: "Do [a] and [b] and [a]",
  };
  const placeholders = placeholderat(s);
  assert.deepStrictEqual(placeholders, ["[a]", "[b]"]);
});

// Test mbushPas – replace placeholders with user values
test("mbushPas – zëvendësimi i placeholder‑ve me vlera", () => {
  const s = {
    id: "s1",
    seksioni: "aftesite",
    para: "",
    lloji: "shto",
    indeks: null,
    fusha: null,
    pas: "The skill [a] and [b]",
  };
  const vlerat = {
    [celesiVleres("s1", "[a]")]: "JavaScript",
    [celesiVleres("s1", "[b]")]: "React",
  };
  const res = mbushPas(s, vlerat);
  assert.strictEqual(res, "The skill JavaScript and React");
});

// Test numerimi – counting accepted, declined, remaining
test("numerimi – numërit e sugjerimeve", () => {
  const sugjerimet = [
    { id: "s1", seksioni: "profili", para: "", lloji: "shto", indeks: null, fusha: null, pas: "" },
    { id: "s2", seksioni: "profili", para: "", lloji: "shto", indeks: null, fusha: null, pas: "" },
    { id: "s3", seksioni: "profili", para: "", lloji: "shto", indeks: null, fusha: null, pas: "" },
  ];
  const z = {
    vendimet: { s1: "pranuar", s2: "kaluar", s3: "pranuar" },
    vlerat: {},
    ndryshimet: {},
  };
  const res = numerimi(sugjerimet, z);
  assert.deepStrictEqual(res, {
    pranuar: 2,
    kaluar: 1,
    mbeten: 0,
    gjithsej: 3,
  });
});

