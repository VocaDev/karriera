import { test } from "node:test";
import assert from "node:assert/strict";

import {
  dokumentetQeKerkon,
  dukePasaporte,
  formatiNgaBajtet,
  gabimiISkedarit,
  grupoSipasLlojit,
  listaEKontrollit,
  madhesiaETekstit,
  titulliIValidë,
  titulliNgaEmri,
} from "../src/lib/dokumentet-logjika.ts";

test("formatiNgaBajtet: njeh PDF, JPEG, PNG, WebP dhe refuzon të tjerat", () => {
  assert.equal(formatiNgaBajtet(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])), "pdf");
  assert.equal(formatiNgaBajtet(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "jpg");
  assert.equal(formatiNgaBajtet(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "png");
  assert.equal(
    formatiNgaBajtet(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])),
    "webp",
  );
  assert.equal(formatiNgaBajtet(new Uint8Array([0x50, 0x4b, 0x03, 0x04])), null); // zip/docx
});

test("gabimiISkedarit: formati dhe kufiri 10 MB", () => {
  assert.equal(gabimiISkedarit({ name: "a.pdf", size: 1000, mimeType: "application/pdf" }), null);
  assert.equal(gabimiISkedarit({ name: "foto.JPG", size: 1000, mimeType: null }), null);
  assert.match(gabimiISkedarit({ name: "cv.docx", size: 1000, mimeType: null }) ?? "", /PDF, JPG/);
  assert.match(gabimiISkedarit({ name: "a.pdf", size: 11 * 1024 * 1024, mimeType: "application/pdf" }) ?? "", /10 MB/);
});

test("titujt: nga emri i skedarit dhe pastrimi", () => {
  assert.equal(titulliNgaEmri("Diploma_Bachelor_UMIB.pdf"), "Diploma Bachelor UMIB");
  assert.equal(titulliNgaEmri(".pdf"), "Dokument");
  assert.equal(titulliIValidë("   "), null);
  assert.equal(titulliIValidë("  Letër   reference "), "Letër reference");
});

test("madhesiaETekstit: KB dhe MB me presje", () => {
  assert.equal(madhesiaETekstit(340 * 1024), "340 KB");
  assert.equal(madhesiaETekstit(1.25 * 1024 * 1024), "1,3 MB");
});

test("dukePasaporte: paralajmëron për letërnjoftim dhe pasaportë", () => {
  assert.equal(dukePasaporte("Letërnjoftimi.jpg"), true);
  assert.equal(dukePasaporte("passport_scan.pdf"), true);
  assert.equal(dukePasaporte("Diploma.pdf"), false);
});

test("dokumentetQeKerkon: CV gjithmonë, të tjerat vetëm kur përmenden", () => {
  assert.deepEqual(
    dokumentetQeKerkon("Punë në zyrë.").map((k) => k.lloji),
    ["cv"],
  );
  assert.deepEqual(
    dokumentetQeKerkon("Dërgoni CV-në, letër motivimi dhe kopje të diplomës. Certifikata e anglishtes është përparësi.").map(
      (k) => k.lloji,
    ),
    ["cv", "leter_motivimi", "diplome", "certifikate"],
  );
  assert.deepEqual(
    dokumentetQeKerkon("Please send a cover letter and your portfolio.").map((k) => k.lloji),
    ["cv", "leter_motivimi", "portofol"],
  );
});

test("listaEKontrollit: merr dokumentin më të ri të llojit, null kur mungon", () => {
  const dok = [
    { lloji: "diplome", krijuar_me: "2026-10-12T10:00:00Z", id: "a" },
    { lloji: "diplome", krijuar_me: "2026-11-01T10:00:00Z", id: "b" },
    { lloji: "cv", krijuar_me: "2026-10-28T10:00:00Z", id: "cv" },
  ];
  const r = listaEKontrollit(dokumentetQeKerkon("letër motivimi, diplomë"), dok);
  assert.deepEqual(
    r.map((x) => [x.lloji, x.dokumenti?.id ?? null]),
    [
      ["cv", "cv"],
      ["leter_motivimi", null],
      ["diplome", "b"],
    ],
  );
});

test("grupoSipasLlojit: radha e llojeve, pa grupe bosh", () => {
  const g = grupoSipasLlojit([
    { lloji: "tjeter", id: 1 },
    { lloji: "cv", id: 2 },
    { lloji: "certifikate", id: 3 },
  ]);
  assert.deepEqual(
    g.map((x) => x.lloji),
    ["cv", "certifikate", "tjeter"],
  );
});
