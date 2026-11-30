// Provat e fshirjes së llogarisë: pa rrjet, me Storage dhe Auth të rremë. npm run test:deno
import { BUCKETS, KONFIRMIMI, trajto, type Varesite } from "./logjika.ts";

const UNE = "11111111-1111-1111-1111-111111111111";
const TJETRI = "22222222-2222-2222-2222-222222222222";

function barazo(marre: unknown, pritej: unknown, shenim = "") {
  const a = JSON.stringify(marre);
  const b = JSON.stringify(pritej);
  if (a !== b) throw new Error(`${shenim} pritej ${b}, erdhi ${a}`);
}

// Disku i rremë: "<bucket>:<rruga>" (CV-të, fotot e profilit dhe Dosja e dy përdoruesve).
const DISKU = [
  `cv:${UNE}/a.pdf`, `cv:${TJETRI}/b.pdf`, `fotot:${UNE}/p.jpg`, `fotot:${TJETRI}/q.jpg`,
  `dokumentet:${UNE}/d.pdf`, `dokumentet:${TJETRI}/e.pdf`,
];

function bota(nderhyrje: Partial<Varesite> = {}, skedaret: string[] = DISKU) {
  const disku = new Set(skedaret);
  const perdoruesit = new Set([UNE, TJETRI]);
  const thirrjet: string[] = [];
  const v: Varesite = {
    kushEshte: async (jwt) => (jwt === "jwt-imi" ? { id: UNE, email: "une@shembull.com" } : null),
    listo: async (bucket, dosja, kufiri) => {
      thirrjet.push(`listo ${bucket}:${dosja}`);
      const zerat = new Map<string, boolean>();
      const fillimi = `${bucket}:${dosja}/`;
      for (const rruga of disku) {
        if (!rruga.startsWith(fillimi)) continue;
        const [emri, ...mbetja] = rruga.slice(fillimi.length).split("/");
        zerat.set(emri, mbetja.length > 0);
      }
      return [...zerat].slice(0, kufiri).map(([emri, dosje]) => ({ emri, dosje }));
    },
    fshiSkedaret: async (bucket, rruget) => {
      thirrjet.push(`fshi ${bucket} ${rruget.length}`);
      for (const r of rruget) disku.delete(`${bucket}:${r}`);
    },
    fshiPerdoruesin: async (id) => {
      thirrjet.push(`perdoruesi ${id}`);
      perdoruesit.delete(id);
    },
    teMbrojtura: ["demo@shembull.com"],
    ...nderhyrje,
  };
  return { v, disku, perdoruesit, thirrjet };
}

const kerkesa = (trupi: unknown = { konfirmo: KONFIRMIMI }, jwt: string | null = "jwt-imi", metoda = "POST") =>
  new Request("http://shembull.local/fshi-llogarine", {
    method: metoda,
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
    body: metoda === "POST" ? JSON.stringify(trupi) : undefined,
  });

Deno.test("pa token, me token të pavlefshëm ose me GET s'fshihet asgjë", async () => {
  for (const [req, statusi] of [
    [kerkesa(undefined, null), 401],
    [kerkesa(undefined, "jwt-i-huaj"), 401],
    [kerkesa(undefined, "jwt-imi", "GET"), 405],
  ] as const) {
    const b = bota();
    barazo((await trajto(req, b.v)).status, statusi);
    barazo([b.disku.size, b.perdoruesit.size, b.thirrjet.length], [DISKU.length, 2, 0]);
  }
});

Deno.test("pa fjalën e konfirmimit s'fshihet asgjë", async () => {
  for (const trupi of [{}, { konfirmo: "po" }, null, "FSHIJE"]) {
    const b = bota();
    barazo((await trajto(kerkesa(trupi), b.v)).status, 400);
    barazo(b.thirrjet, []);
  }
});

Deno.test("fshihet vetëm thirrësi, edhe kur trupi emërton dikë tjetër", async () => {
  const b = bota();
  const r = await trajto(kerkesa({ konfirmo: KONFIRMIMI, user_id: TJETRI, id: TJETRI, dosja: TJETRI }), b.v);
  barazo(r.status, 200);
  barazo(await r.json(), { fshire: true });
  barazo([...b.disku], [`cv:${TJETRI}/b.pdf`, `fotot:${TJETRI}/q.jpg`, `dokumentet:${TJETRI}/e.pdf`]);
  barazo([...b.perdoruesit], [TJETRI]);
  barazo(b.thirrjet.filter((t) => t.includes(TJETRI)), []);
  barazo(BUCKETS, ["cv", "fotot", "dokumentet"]);
});

Deno.test("shumë skedarë dhe nëndosje: fshihen të gjithë para përdoruesit", async () => {
  const skedaret = [
    ...Array.from({ length: 230 }, (_, i) => `cv:${UNE}/${i}.pdf`),
    `cv:${UNE}/nen/dosje/x.pdf`,
    `fotot:${UNE}/p.jpg`,
    `cv:${TJETRI}/b.pdf`,
  ];
  const b = bota({}, skedaret);
  barazo((await trajto(kerkesa(), b.v)).status, 200);
  barazo([...b.disku], [`cv:${TJETRI}/b.pdf`]);
  barazo(b.thirrjet.at(-1), `perdoruesi ${UNE}`);
});

Deno.test("kur skedarët s'fshihen, llogaria mbetet", async () => {
  const hedh = bota({ fshiSkedaret: () => Promise.reject(new Error("storage")) });
  barazo((await trajto(kerkesa(), hedh.v)).status, 500);
  barazo(hedh.perdoruesit.size, 2);
  // "Fshirje" që s'fshin asgjë: s'duhet të sillet pa fund dhe s'duhet ta fshijë përdoruesin.
  const heshtje = bota({ fshiSkedaret: () => Promise.resolve() });
  barazo((await trajto(kerkesa(), heshtje.v)).status, 500);
  barazo(heshtje.perdoruesit.size, 2);
});

Deno.test("gabimi i fshirjes së përdoruesit dhe i auth-it kthehet si 500 pa detaje", async () => {
  const b = bota({ fshiPerdoruesin: () => Promise.reject(new Error("detaje të brendshme")) });
  const r = await trajto(kerkesa(), b.v);
  barazo(r.status, 500);
  barazo(JSON.stringify(await r.json()).includes("detaje"), false);
  barazo((await trajto(kerkesa(), bota({ kushEshte: () => Promise.reject(new Error("x")) }).v)).status, 500);
});

Deno.test("pa listën e llogarive të mbrojtura (LLOGARI_TE_MBROJTURA) s'fshihet asgjë", async () => {
  const b = bota({ teMbrojtura: [] });
  const r = await trajto(kerkesa(), b.v);
  barazo(r.status, 503);
  barazo(await r.json(), { error: "Fshirja e llogarisë s'është gati ende." });
  barazo([b.disku.size, b.perdoruesit.size, b.thirrjet.length], [DISKU.length, 2, 0]);
});

Deno.test("llogaritë e mbrojtura dhe një id e papritur s'fshihen", async () => {
  const mbrojtur = bota({ teMbrojtura: ["une@shembull.com"] });
  barazo((await trajto(kerkesa(), mbrojtur.v)).status, 403);
  barazo(mbrojtur.thirrjet, []);
  const bosh = bota({ kushEshte: async () => ({ id: "", email: null }) });
  barazo((await trajto(kerkesa(), bosh.v)).status, 500);
  barazo(bosh.thirrjet, []);
});

Deno.test("fotoja e profilit fshihet si CV-ja; kur s'fshihet, llogaria mbetet", async () => {
  const b = bota();
  barazo((await trajto(kerkesa(), b.v)).status, 200);
  barazo([...b.disku].some((r) => r.startsWith(`fotot:${UNE}/`)), false);
  barazo(b.thirrjet.includes(`fshi fotot 1`), true);

  // CV-të fshihen normalisht; vetëm bucket-i i fotove dështon.
  const hedh = bota();
  const fshiNormal = hedh.v.fshiSkedaret;
  hedh.v.fshiSkedaret = (bucket, rruget) => (bucket === "fotot" ? Promise.reject(new Error("storage")) : fshiNormal(bucket, rruget));
  const r = await trajto(kerkesa(), hedh.v);
  barazo(r.status, 500);
  barazo(JSON.stringify(await r.json()).includes("fotoja"), true);
  barazo(hedh.perdoruesit.size, 2);
});

Deno.test("dokumentet e Dosjes fshihen para llogarisë; kur s'fshihen, llogaria mbetet me fjalinë e vet", async () => {
  const b = bota();
  barazo((await trajto(kerkesa(), b.v)).status, 200);
  barazo([...b.disku].some((r) => r.startsWith(`dokumentet:${UNE}/`)), false);
  barazo(b.thirrjet.includes(`fshi dokumentet 1`), true);
  barazo(b.thirrjet.at(-1), `perdoruesi ${UNE}`);

  const hedh = bota();
  const fshiNormal = hedh.v.fshiSkedaret;
  hedh.v.fshiSkedaret = (bucket, rruget) => (bucket === "dokumentet" ? Promise.reject(new Error("storage")) : fshiNormal(bucket, rruget));
  const r = await trajto(kerkesa(), hedh.v);
  barazo(r.status, 500);
  barazo(await r.json(), { error: "Llogaria s'u fshi: dokumentet e Dosjes s'u fshinë. Provo përsëri." });
  barazo(hedh.perdoruesit.size, 2);
});
