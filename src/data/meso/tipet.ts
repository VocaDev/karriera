// Mëso: tipet e katalogut. Vetëm tipe, pa kod, që testet me node t'i importojnë modulet pa @/ dhe pa varësi.

/** Të njëjtat 11 fusha si te supabase/functions/_shared/kategorite.ts (testi tests/meso-burimet.test.mjs i krahason). */
export type KategoriaMeso =
  | "teknologji"
  | "zyre"
  | "shitje"
  | "hoteleri"
  | "shendetesi"
  | "arsim"
  | "marketing"
  | "financa"
  | "transport"
  | "teknike"
  | "tjeter";

export type LlojiIBurimit =
  | "video"
  | "playlist"
  | "kurs"
  | "udhezues"
  | "ushtrime"
  | "test"
  // Vetëm nga meso_katalogu:
  | "modul"
  | "rruge"
  | "certifikim"
  | "seksion";

/** Nga erdhi një rresht i meso_katalogu. Burimet e zgjedhura me dorë (burimet.ts) s'e kanë këtë fushë. */
export type PrejardhjaEBurimit = "mslearn" | "youtube" | "freecodecamp" | "openlearn";

/**
 * Çka dihet për certifikatën, siç u lexua te vetë faqja ditën e kontrollit:
 *   falas        faqja thotë se certifikata (ose dëshmia e pjesëmarrjes) është falas
 *   me-pagese    faqja thotë se certifikata blihet
 *   shiko-faqen  ka mundësi certifikate ose s'e lexuam çmimin: përdoruesi e sheh vetë para se të nisë
 *   jo           video, libër a dokumentacion: pa certifikatë
 */
export type CertifikataEBurimit = "falas" | "me-pagese" | "shiko-faqen" | "jo";

export type Burimi = {
  /** Çelës i qëndrueshëm: ruhet te meso_progresi.burimi_id. Mos e ndrysho dhe mos e ripërdor. */
  id: string;
  titulli: string;
  /** Kush e ofron (kanali ose institucioni). */
  nga: string;
  url: string;
  lloji: LlojiIBurimit;
  gjuha: "sq" | "en";
  /** Aftësitë që i mbulon (id te AFTESITE); e para është kryesorja. */
  aftesite: readonly string[];
  certifikata: CertifikataEBurimit;
  /** true = hyrja falas ka kufizime (p.sh. Coursera: materialet mund të kërkojnë blerje). */
  meKufizime?: boolean;
  /** Një fjali me fjalët tona. */
  pershkrimi: string;
  /** Gjatësia, vetëm kur u lexua te vetë burimi. */
  koha?: string;
  /** Shënim i ndershëm për çmimin, llogarinë ose certifikatën. */
  shenim?: string;
  /** Licencë jo-komerciale (OpenLearn, CC BY-NC-SA): hiqet para çdo plani me pagesë. */
  jokomerciale?: boolean;
  // ---- vetëm për rreshtat e meso_katalogu ----
  prejardhja?: PrejardhjaEBurimit;
  /** Fotoja siç e jep API-ja (YouTube). */
  foto?: string;
  fillestar?: boolean;
  /** Më e vogla e para brenda burimit të vet. */
  renditja?: number;
  /** Kur u rifreskua nga serveri (ISO). */
  perditesuar?: string;
};

export type Aftesia = {
  id: string;
  /** Emri në shqip, siç shfaqet në ekran. */
  emri: string;
  /** Fushat ku del te "Shfleto sipas fushës". */
  kategorite: readonly KategoriaMeso[];
  /** Mbi tekstin e normalizuar (shkronja të vogla, pa ë/ç/ä). */
  modeli: RegExp;
};

export type Katalogu = { aftesite: readonly Aftesia[]; burimet: readonly Burimi[] };
