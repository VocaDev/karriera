// Rreshti i public.meso_katalogu siç e shkruan funksioni (migrimi 20261129213000_meso_katalogu.sql).
// `perditesuar` e vendos index.ts me kohën e nisjes së ekzekutimit.
export type Rreshti = {
  id: string; // "ms.<uid>" | "yt.<videoId>" | "fcc.<superblock>[.<seksioni>]" | "ol.<slug>"
  burimi: "mslearn" | "youtube" | "freecodecamp" | "openlearn";
  lloji: "modul" | "rruge" | "video" | "certifikim" | "seksion" | "kurs";
  titulli: string;
  pershkrimi: string | null;
  lidhja: string;
  /** Minuta, vetëm kur burimi e thotë. */
  kohezgjatja: number | null;
  niveli: "beginner" | "intermediate" | "advanced" | null;
  gjuha: "sq" | "en";
  /** Id-të e aftësive të Mëso-s (src/data/meso/aftesite.ts); e para është kryesorja. */
  aftesite: string[];
  /** Kanali i YouTube-it ose autori që duhet kredituar. */
  autori: string | null;
  foto: string | null;
  /** true = licencë jo-komerciale: hiqet para çdo plani me pagesë. */
  jo_komerciale: boolean;
  /** Më e vogla e para brenda aftësisë kryesore. */
  renditja: number;
};
