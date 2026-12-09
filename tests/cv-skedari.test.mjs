import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MADHESIA_MAKS_CV,
  MESAZHET_E_SKEDARIT,
  emriPerRuajtje,
  eshtePdf,
  gabimiIBajteve,
  gabimiIZgjedhjes,
  llojiNgaBajtet,
  llojiNgaZgjedhja,
  madhesiaMB,
} from "../src/lib/cv-skedari.ts";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

test("llojiNgaZgjedhja: PDF nga mime ose nga prapashtesa", () => {
  assert.equal(llojiNgaZgjedhja("cv.pdf", "application/pdf"), "pdf");
  assert.equal(llojiNgaZgjedhja("CV.PDF", null), "pdf");
  // Samsung / Drive / WhatsApp: PDF e vërtetë me "octet-stream"
  assert.equal(llojiNgaZgjedhja("CV Genti.pdf", "application/octet-stream"), "pdf");
  assert.equal(llojiNgaZgjedhja("cv", "application/pdf; charset=binary"), "pdf");
});

test("llojiNgaZgjedhja: pa lloj dhe pa prapashtesë vendosin bajtet", () => {
  assert.equal(llojiNgaZgjedhja("document", "application/octet-stream"), "i_panjohur");
  assert.equal(llojiNgaZgjedhja("1000012345", null), "i_panjohur");
  assert.equal(llojiNgaZgjedhja("cv", ""), "i_panjohur");
});

test("llojiNgaZgjedhja: Word, foto dhe të tjera", () => {
  assert.equal(llojiNgaZgjedhja("cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "word");
  assert.equal(llojiNgaZgjedhja("cv.doc", "application/msword"), "word");
  assert.equal(llojiNgaZgjedhja("cv.odt", null), "word");
  assert.equal(llojiNgaZgjedhja("cv", "application/msword"), "word");
  assert.equal(llojiNgaZgjedhja("IMG_2031.jpg", "image/jpeg"), "foto");
  assert.equal(llojiNgaZgjedhja("foto", "image/heic"), "foto");
  assert.equal(llojiNgaZgjedhja("shenime.txt", "text/plain"), "tjeter");
});

test("eshtePdf: kokë në fillim ose pas pak mbeturinash; jo pas 1024 bajteve", () => {
  assert.equal(eshtePdf(PDF), true);
  const meMbeturina = new Uint8Array(40);
  meMbeturina.set(PDF, 30);
  assert.equal(eshtePdf(meMbeturina), true);
  const shumeLarg = new Uint8Array(1100);
  shumeLarg.set(PDF, 1050);
  assert.equal(eshtePdf(shumeLarg), false);
  assert.equal(eshtePdf(new Uint8Array([0x25, 0x50, 0x44])), false);
  assert.equal(eshtePdf(new Uint8Array()), false);
});

test("llojiNgaBajtet: PDF, Word (docx/doc/rtf), foto (jpeg/png/webp/heic) dhe të tjera", () => {
  assert.equal(llojiNgaBajtet(PDF), "pdf");
  assert.equal(llojiNgaBajtet(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14])), "word");
  assert.equal(llojiNgaBajtet(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])), "word");
  assert.equal(llojiNgaBajtet(new TextEncoder().encode("{\\rtf1\\ansi")), "word");
  assert.equal(llojiNgaBajtet(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "foto");
  assert.equal(llojiNgaBajtet(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "foto");
  assert.equal(llojiNgaBajtet(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "foto");
  assert.equal(llojiNgaBajtet(new TextEncoder().encode("\0\0\0\x18ftypheic")), "foto");
  assert.equal(llojiNgaBajtet(new TextEncoder().encode("Pershendetje")), "tjeter");
});

test("gabimiIZgjedhjes: Word dhe foto marrin mesazhin e tyre, PDF-ja kalon", () => {
  assert.equal(gabimiIZgjedhjes({ name: "cv.pdf", size: 120_000, mimeType: "application/pdf" }), null);
  assert.equal(gabimiIZgjedhjes({ name: "cv", size: null, mimeType: "application/octet-stream" }), null);
  assert.equal(gabimiIZgjedhjes({ name: "cv.docx", size: 20_000, mimeType: null }), MESAZHET_E_SKEDARIT.word);
  assert.equal(gabimiIZgjedhjes({ name: "cv.jpg", size: 20_000, mimeType: "image/jpeg" }), MESAZHET_E_SKEDARIT.foto);
  assert.match(gabimiIZgjedhjes({ name: "cv.docx", size: 20_000, mimeType: null }), /ruaje si PDF/);
});

test("gabimiIZgjedhjes: madhësia tregohet në MB, skedari bosh refuzohet", () => {
  const mesazhi = gabimiIZgjedhjes({ name: "cv.pdf", size: Math.round(7.4 * 1024 * 1024), mimeType: "application/pdf" });
  assert.match(mesazhi, /7,4 MB/);
  assert.match(mesazhi, /deri në 5 MB/);
  assert.equal(gabimiIZgjedhjes({ name: "cv.pdf", size: MADHESIA_MAKS_CV, mimeType: "application/pdf" }), null);
  assert.equal(gabimiIZgjedhjes({ name: "cv.pdf", size: 0, mimeType: "application/pdf" }), MESAZHET_E_SKEDARIT.bosh);
});

test("gabimiIBajteve: bajtet vendosin edhe kur emri gënjen", () => {
  assert.equal(gabimiIBajteve(PDF), null);
  assert.equal(gabimiIBajteve(new Uint8Array()), MESAZHET_E_SKEDARIT.bosh);
  // "cv.pdf" që në fakt është DOCX (e riemërtuar)
  assert.equal(gabimiIBajteve(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0])), MESAZHET_E_SKEDARIT.word);
  assert.equal(gabimiIBajteve(new Uint8Array([0xff, 0xd8, 0xff, 0xdb])), MESAZHET_E_SKEDARIT.foto);
  const eMadhe = new Uint8Array(MADHESIA_MAKS_CV + 1);
  eMadhe.set(PDF);
  assert.match(gabimiIBajteve(eMadhe), /deri në 5 MB/);
});

test("madhesiaMB dhe emriPerRuajtje", () => {
  assert.equal(madhesiaMB(5 * 1024 * 1024), "5,0 MB");
  assert.equal(emriPerRuajtje("CV Genti.pdf"), "CV Genti.pdf");
  assert.equal(emriPerRuajtje("1000012345"), "1000012345.pdf");
  assert.equal(emriPerRuajtje("  "), "cv.pdf");
  assert.equal(emriPerRuajtje("a".repeat(200)).length, 150);
});
