// Logjika e "Dosja ime" (bordi 51–52) pa React dhe pa Supabase, që të testohet me node (tests/dokumentet.test.mjs).

export const LLOJET_E_DOKUMENTEVE = ["cv", "diplome", "certifikate", "leter_motivimi", "reference", "portofol", "tjeter"] as const;
export type LlojiIDokumentit = (typeof LLOJET_E_DOKUMENTEVE)[number];

export const EMRI_I_LLOJIT: Record<LlojiIDokumentit, string> = {
  cv: "CV",
  diplome: "Diplomë ose transkript",
  certifikate: "Certifikatë",
  leter_motivimi: "Letër motivimi",
  reference: "Letër reference",
  portofol: "Portofol",
  tjeter: "Tjetër",
};

/** Titujt e grupeve në listë (shumës), në radhën e bordit. */
export const GRUPI_I_LLOJIT: Record<LlojiIDokumentit, string> = {
  cv: "CV",
  diplome: "Diplomat dhe transkriptet",
  certifikate: "Certifikatat",
  leter_motivimi: "Letrat e motivimit",
  reference: "Referencat",
  portofol: "Portofoli",
  tjeter: "Të tjera",
};

/** Teksti i privatësisë (Genti, 30.11) dhe paralajmërimi për dokumentet e identitetit. */
export const TEKSTI_I_PRIVATESISE = "Dokumentet janë private, vetëm ti i sheh.";
export const PARALAJMERIMI_ID = "Mos ngarko letërnjoftim ose pasaportë: s'i kërkon asnjë aplikim në fillim.";

export type Formati = "pdf" | "jpg" | "png" | "webp";

export const MADHESIA_MAKS_DOKUMENTI = 10 * 1024 * 1024; // e njëjta si bucket-i "dokumentet"

const MIME: Record<Formati, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const mimeIFormatit = (f: Formati): string => MIME[f];

/** Formati nga lloji MIME që jep zgjedhësi (ose null kur s'pranohet). */
export function formatiNgaMime(mime: string | null | undefined): Formati | null {
  const m = (mime ?? "").toLowerCase();
  if (m === "application/pdf") return "pdf";
  if (m === "image/jpeg" || m === "image/jpg") return "jpg";
  if (m === "image/png") return "png";
  if (m === "image/webp") return "webp";
  return null;
}

/** Formati nga emri i skedarit, kur zgjedhësi s'jep MIME. */
export function formatiNgaEmri(emri: string): Formati | null {
  const z = emri.toLowerCase().split(".").pop() ?? "";
  if (z === "pdf") return "pdf";
  if (z === "jpg" || z === "jpeg") return "jpg";
  if (z === "png") return "png";
  if (z === "webp") return "webp";
  return null;
}

/** Formati i vërtetë nga bajtet e para (s'i besohet emrit): PDF, JPEG, PNG ose WebP. */
export function formatiNgaBajtet(b: Uint8Array): Formati | null {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return "pdf";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
  )
    return "webp";
  return null;
}

/** Kontrolli para ngarkimit: kthen mesazhin për përdoruesin, ose null kur skedari është në rregull. */
export function gabimiISkedarit(s: { name: string; size: number | null; mimeType: string | null }): string | null {
  const formati = formatiNgaMime(s.mimeType) ?? formatiNgaEmri(s.name);
  if (!formati) return "Pranohen vetëm PDF, JPG, PNG ose WebP.";
  if (s.size !== null && s.size > MADHESIA_MAKS_DOKUMENTI) return "Dokumenti duhet të jetë deri në 10 MB.";
  if (s.size !== null && s.size <= 0) return "Skedari është bosh.";
  return null;
}

/** Titulli i parazgjedhur nga emri i skedarit: pa prapashtesë, pa nënvija, deri në 120 shkronja. */
export function titulliNgaEmri(emri: string): string {
  const pa = emri.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (pa || "Dokument").slice(0, 120);
}

/** Titulli i pastruar për ruajtje; null kur është bosh. */
export function titulliIValidë(t: string): string | null {
  const p = t.replace(/\s+/g, " ").trim().slice(0, 120);
  return p.length > 0 ? p : null;
}

/** "1,2 MB" ose "340 KB" (shqip: presje dhjetore). */
export function madhesiaETekstit(bajte: number): string {
  if (bajte >= 1024 * 1024) return `${(bajte / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  return `${Math.max(1, Math.round(bajte / 1024))} KB`;
}

/** Paralajmërim kur emri duket si letërnjoftim ose pasaportë (s'i ruajmë këto; bordi i fsheh, ne i shmangim). */
export function dukePasaporte(emri: string): boolean {
  return /let[eë]rnjoftim|pasaport|passport|id[\s_-]?card|identity|leternjoftim|\bID\b/i.test(emri);
}

/** Grupon dokumentet sipas llojit, në radhën e LLOJET_E_DOKUMENTEVE; grupet bosh s'dalin. */
export function grupoSipasLlojit<T extends { lloji: LlojiIDokumentit }>(lista: readonly T[]): { lloji: LlojiIDokumentit; dokumentet: T[] }[] {
  return LLOJET_E_DOKUMENTEVE.map((lloji) => ({ lloji, dokumentet: lista.filter((d) => d.lloji === lloji) })).filter(
    (g) => g.dokumentet.length > 0,
  );
}

export type KerkesaEDokumentit = { lloji: LlojiIDokumentit; arsyeja: string };

// Fjalët që e tregojnë një dokument në shpallje (shqip dhe anglisht). CV-ja kërkohet gjithmonë.
const FJALET: { lloji: Exclude<LlojiIDokumentit, "cv" | "tjeter">; re: RegExp }[] = [
  { lloji: "leter_motivimi", re: /let[eë]r(?:[eë]n)?\s+motiv|motivation\s+letter|cover\s+letter|letra\s+motivuese/i },
  { lloji: "diplome", re: /diplom|transkript|transcript|degree|kopje\s+e\s+diplom/i },
  { lloji: "certifikate", re: /certifikat|certificate|certification/i },
  { lloji: "reference", re: /referenc|recommendation\s+letter|letter\s+of\s+recommendation/i },
  { lloji: "portofol", re: /portofol|portfolio/i },
];

/**
 * Çka kërkon shpallja (pa AI): CV-ja gjithmonë, pastaj dokumentet që shpallja i përmend me emër.
 * Kur shpallja s'thotë asgjë, mbetet vetëm CV-ja (s'shpikim kërkesa).
 */
export function dokumentetQeKerkon(teksti: string): KerkesaEDokumentit[] {
  const lista: KerkesaEDokumentit[] = [{ lloji: "cv", arsyeja: "Çdo aplikim" }];
  for (const f of FJALET) if (f.re.test(teksti)) lista.push({ lloji: f.lloji, arsyeja: "E përmend shpallja" });
  return lista;
}

export type RreshtiIKontrollit<D> = { lloji: LlojiIDokumentit; arsyeja: string; dokumenti: D | null };

/** Lista e kontrollit (bordi 52): për çdo kërkesë, dokumenti më i ri i atij lloji në dosje, ose null kur mungon. */
export function listaEKontrollit<D extends { lloji: LlojiIDokumentit; krijuar_me: string }>(
  kerkesat: readonly KerkesaEDokumentit[],
  dokumentet: readonly D[],
): RreshtiIKontrollit<D>[] {
  return kerkesat.map((k) => {
    const teLlojit = dokumentet
      .filter((d) => d.lloji === k.lloji)
      .sort((a, b) => Date.parse(b.krijuar_me) - Date.parse(a.krijuar_me));
    return { lloji: k.lloji, arsyeja: k.arsyeja, dokumenti: teLlojit[0] ?? null };
  });
}
