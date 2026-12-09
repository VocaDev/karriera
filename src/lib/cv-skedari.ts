// Ngarkimi i CV-së: çka është skedari i zgjedhur dhe çka i themi përdoruesit kur s'është PDF.
// Pa asnjë import, që testet (tests/cv-skedari.test.mjs) ta provojnë në Node.
//
// Pse: në Android (p.sh. Samsung) zgjedhësi shpesh kthen `mimeType` "application/octet-stream" ose asgjë për një PDF
// të vërtetë (nga WhatsApp, Drive, "My Files"), dhe filtri "vetëm PDF" i fsheh ose i hijëzon këto skedarë.
// Prandaj zgjedhësi lejon edhe Word dhe foto, dhe vendimi merret nga bajtet e skedarit, me një mesazh që thotë çka të bëhet.

export const MADHESIA_MAKS_CV = 5 * 1024 * 1024; // e njëjta si bucket-i "cv" (migrimi 20261111000000_cv.sql)

/**
 * Llojet që zgjedhësi i tregon. PDF-ja ngarkohet; Word dhe fotot zgjidhen vetëm që t'u themi qartë çka të bëjnë
 * (përndryshe dalin të hijëzuara pa asnjë shpjegim). "application/octet-stream": PDF-të pa lloj të njohur në Android.
 */
export const LLOJET_E_ZGJEDHESIT = [
  "application/pdf",
  "application/octet-stream",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "image/*",
] as const;

export type LlojiISkedarit = "pdf" | "word" | "foto" | "tjeter" | "i_panjohur";

const PRAPASHTESAT: Record<string, Exclude<LlojiISkedarit, "i_panjohur">> = {
  pdf: "pdf",
  doc: "word",
  docx: "word",
  odt: "word",
  rtf: "word",
  pages: "word",
  jpg: "foto",
  jpeg: "foto",
  png: "foto",
  heic: "foto",
  heif: "foto",
  webp: "foto",
};

function prapashtesa(emri: string): string | null {
  const m = /\.([a-z0-9]{1,5})$/i.exec(emri.trim());
  return m ? m[1].toLowerCase() : null;
}

/** Lloji sipas emrit dhe `mimeType`-it të zgjedhësit. "i_panjohur" = s'dihet pa i lexuar bajtet. */
export function llojiNgaZgjedhja(emri: string, mimeType: string | null | undefined): LlojiISkedarit {
  const mime = (mimeType ?? "").toLowerCase().split(";")[0].trim();
  if (mime === "application/pdf" || mime === "application/x-pdf") return "pdf";
  const ngaEmri = prapashtesa(emri);
  if (ngaEmri && PRAPASHTESAT[ngaEmri]) return PRAPASHTESAT[ngaEmri];
  if (mime.startsWith("image/")) return "foto";
  if (
    mime === "application/msword" ||
    mime.includes("wordprocessingml") ||
    mime === "application/vnd.oasis.opendocument.text" ||
    mime === "application/rtf"
  ) {
    return "word";
  }
  // Android: PDF-të pa lloj ("octet-stream", bosh) ose me emër pa prapashtesë. Vendosin bajtet.
  if (!mime || mime === "application/octet-stream" || mime === "binary/octet-stream") return "i_panjohur";
  return "tjeter";
}

/** Lloji sipas bajteve të para. Një PDF mund të ketë pak "mbeturina" para `%PDF-` (lejohet deri në 1024 bajte). */
export function llojiNgaBajtet(b: Uint8Array): Exclude<LlojiISkedarit, "i_panjohur"> {
  if (eshtePdf(b)) return "pdf";
  const fillon = (...x: number[]) => x.every((v, i) => b[i] === v);
  // DOCX/ODT janë ZIP ("PK\x03\x04"); DOC i vjetër është OLE2.
  if (fillon(0x50, 0x4b, 0x03, 0x04) || fillon(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return "word";
  if (fillon(0x7b, 0x5c, 0x72, 0x74, 0x66)) return "word"; // {\rtf
  if (fillon(0xff, 0xd8, 0xff) || fillon(0x89, 0x50, 0x4e, 0x47)) return "foto";
  if (fillon(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "foto"; // WebP
  // HEIC/HEIF: "ftyp" në bajtin 4.
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return "foto";
  return "tjeter";
}

/** `%PDF-` brenda 1024 bajteve të para (si lexuesit e PDF-së). */
export function eshtePdf(b: Uint8Array): boolean {
  const fundi = Math.min(b.length, 1024) - 5;
  for (let i = 0; i <= fundi; i++) {
    if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46 && b[i + 4] === 0x2d) return true;
  }
  return false;
}

/** "7,4 MB" (presje dhjetore, si në shqip). */
export function madhesiaMB(bajte: number): string {
  return `${(bajte / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export const MESAZHET_E_SKEDARIT = {
  word: "Ky është dokument Word, jo PDF. Hape në Word ose Google Docs, ruaje si PDF (Ruaj si → PDF, ose Shkarko → PDF) dhe ngarkoje atë. Ose ndërto CV-në me 5 pyetje.",
  foto: "Kjo është foto, jo PDF. Ngarko CV-në si PDF, ose ndërtoje me 5 pyetje.",
  tjeter: "Ky skedar s'është PDF. Ngarko CV-në si PDF (deri në 5 MB), ose ndërtoje me 5 pyetje.",
  bosh: "Skedari është bosh. Zgjidh PDF-në e CV-së sërish, nga “Shkarkimet” (Downloads) ose “Skedarët e mi”.",
  paLexuar:
    "S'u lexua skedari nga telefoni. Ruaje PDF-në te “Shkarkimet” (Downloads), pastaj zgjidhe prej aty dhe provo përsëri.",
} as const;

export function mesazhiMadhesise(bajte: number): string {
  return `Ky skedar është ${madhesiaMB(bajte)}, kurse CV-ja duhet të jetë deri në 5 MB. Ruaje sërish si PDF më të vogël (pa foto të mëdha) dhe provo përsëri.`;
}

/** Mesazhi për një lloj që s'ngarkohet; null për PDF-në (dhe për "i_panjohur", që vendoset nga bajtet). */
export function mesazhiPerLlojin(lloji: LlojiISkedarit): string | null {
  if (lloji === "pdf" || lloji === "i_panjohur") return null;
  return MESAZHET_E_SKEDARIT[lloji];
}

/** Kontrolli para leximit: madhësia (kur zgjedhësi e di) dhe lloji. null = vazhdo me leximin. */
export function gabimiIZgjedhjes(s: { name: string; size: number | null; mimeType: string | null }): string | null {
  const lloji = llojiNgaZgjedhja(s.name, s.mimeType);
  const iLlojit = mesazhiPerLlojin(lloji);
  if (iLlojit) return iLlojit;
  if (s.size !== null && s.size > MADHESIA_MAKS_CV) return mesazhiMadhesise(s.size);
  if (s.size === 0) return MESAZHET_E_SKEDARIT.bosh;
  return null;
}

/** Kontrolli pas leximit: bajtet vendosin. null = PDF e vlefshme për ngarkim. */
export function gabimiIBajteve(b: Uint8Array): string | null {
  if (b.length === 0) return MESAZHET_E_SKEDARIT.bosh;
  if (b.length > MADHESIA_MAKS_CV) return mesazhiMadhesise(b.length);
  const lloji = llojiNgaBajtet(b);
  return lloji === "pdf" ? null : MESAZHET_E_SKEDARIT[lloji];
}

/** Emri që ruhet te versionet: PDF-ja pa prapashtesë (Android) merr ".pdf", që të njihet në listë. */
export function emriPerRuajtje(emri: string): string {
  const pastruar = emri.trim() || "cv.pdf";
  return (/\.pdf$/i.test(pastruar) ? pastruar : `${pastruar}.pdf`).slice(0, 150);
}
