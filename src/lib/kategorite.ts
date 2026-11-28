// Fushat e punës (WP7) në telefon: pasqyrë e supabase/functions/_shared/kategorite.ts (rregullat dhe emrat), pa kodin e
// Deno-s. Kur ndryshon lista atje, ndryshoje edhe këtu: testi tests/kategorite.test.mjs kontrollon disa tituj tipikë.
// I pastër (pa React Native): përdoret nga filtri i Punëve, Njohja (onboarding) dhe përputhja.

export type Kategoria =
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

/** Emri i shkurtër për chip-at (sa më i shkurtër, që të hyjnë disa në ekran). */
export const EMRAT_E_KATEGORIVE: Record<Kategoria, string> = {
  teknologji: "IT · Programim",
  zyre: "Zyrë dhe administratë",
  shitje: "Shitje",
  hoteleri: "Hoteleri dhe restorante",
  shendetesi: "Shëndetësi",
  arsim: "Arsim",
  marketing: "Marketing",
  financa: "Financa",
  transport: "Transport",
  teknike: "Teknikë dhe ndërtim",
  tjeter: "Tjetër",
};

/** Renditja në ekran: fushat më të shpeshta te portalet e Kosovës së pari, "Tjetër" në fund. */
export const KATEGORITE: readonly Kategoria[] = [
  "teknologji",
  "zyre",
  "shitje",
  "financa",
  "hoteleri",
  "marketing",
  "teknike",
  "shendetesi",
  "arsim",
  "transport",
  "tjeter",
];

export const eshteKategori = (v: unknown): v is Kategoria => typeof v === "string" && Object.hasOwn(EMRAT_E_KATEGORIVE, v);

export function normalizo(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\.net\b/g, " dotnet ")
    .replace(/[^a-z0-9#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// E njëjta renditje si në server: fiton rregulli i parë.
const RREGULLAT: [Kategoria, RegExp][] = [
  ["arsim", /\b(mesimdhen\w*|mesues\w*|profesor\w*|ligjerues\w*|teacher\w*|teaching|tutor|edukator\w*|kopsht(i|it)?|instruktor\w*|trainer)\b/],
  [
    "shitje",
    /\b(shitj\w*|shites\w*|sales|telesales|call ?(center|centre|qend\w*)|arkatar\w*|cashier|agjent\w*\b(?! (i |te )?siguris)|zhvill\w* (i |e |te )?biznes\w*|business develop\w*|account (manager|executive)|(customer|client) (service|support|care|success)|sherbim\w* (ndaj|me) klient\w*|perkrahje\w* (te |e )?klient\w*)\b/,
  ],
  [
    "hoteleri",
    /\b(kamarier\w*|waiter|waitress|banak\w*|barist\w*|bartender|kuzhin\w*|kitchen|chef|cook|picamjesht\w*|pastiqer\w*|furrtar\w*|hostes\w*|housekeep\w*|turiz\w*|turistik\w*|mikpritj\w*|hospitality|catering)\b/,
  ],
  [
    "shendetesi",
    /\b(infermier\w*|nurse|nursing|mjek\w*|doktor\w*|doctor|dentar\w*|dental|dentist\w*|stomatolog\w*|farmac\w*|pharma\w*|laborant\w*|laborator\w*|fizioterap\w*|mami|psikolog\w*|medic\w*|radiolog\w*|caregiver)\b/,
  ],
  [
    "marketing",
    /\b(marketing\w*|social media|media sociale|rrjete\w* sociale|copywriter|seo|content (creator|writer)|graphic design\w*|(grafik\w* dizajn\w*|dizajn\w* grafik\w*))\b/,
  ],
  [
    "teknologji",
    /\b(developer\w*|zhvillues\w*|programer\w*|programues\w*|programmer\w*|programim\w*|software|softuer\w*|front ?end|back ?end|full ?stack|devops|android|ios|flutter|react|angular|vue|node|java|javascript|php|python|laravel|dotnet|c#|qa|quality assurance|tester|test automation|data (engineer|analyst|scientist)|machine learning|web dev\w*|cyber\w*|help ?desk|sysadmin|system admin\w*|network\w*|rrjet\w*|databaz\w*|database|it|ict)\b/,
  ],
  ["financa", /\b(kontabil\w*|financ\w*|accountant|accounting|auditor\w*|audit|bank\w*|kredi\w*|loan|teller|ekonomist\w*|tatim\w*|payroll)\b/],
  [
    "transport",
    /\b(shofer\w*|vozites\w*|driver|kurier\w*|courier|delivery|shperndar\w*|logjistik\w*|logistic\w*|magazin\w*|depo\w*|warehouse|dispatcher|transport\w*|forklift)\b/,
  ],
  [
    "teknike",
    /\b(inxhinier\w*|engineer\w*|elektri\w*|elektroteknik\w*|mekanik\w*|mechanic\w*|ndertim\w*|construction|arkitekt\w*|architect\w*|montues\w*|montazh\w*|saldues\w*|welder|prodhim\w*|production|teknik\w*|technician|instalues\w*|mirembajt\w*|hidraulik\w*|marangoz\w*|zdrukthtar\w*)\b/,
  ],
  ["hoteleri", /\b(hotel\w*|restorant\w*|restaurant\w*)\b/],
  [
    "zyre",
    /\b(asistent\w*|assistant\w*|administrat\w*|zyre\w*|zyra|office|recepsion\w*|reception\w*|front desk|sekretar\w*|secretary|protokoll\w*|arkiv\w*|pr|public relations|marredhenie\w* me publik\w*|komunikim\w*|communication\w*|community manager|hr|human resources|burime\w* njerezore|data entry|perkthyes\w*|translator|koordinator\w*|coordinator)\b/,
  ],
];

/** Fusha e një pune nga titulli; `roli` (punet.roli) vetëm kur s'gjendet asgjë në titull. */
export function kategoriaEPunes(titulli: string, roli?: string | null): Kategoria {
  const t = normalizo(titulli.replace(/(?<=\p{L})(\/(e|ja|re)|\((e|ja|re)\))(?!\p{L})/giu, ""));
  const gjetur = RREGULLAT.find(([, rregulli]) => rregulli.test(t))?.[0];
  if (gjetur) return gjetur;
  if (roli === "SWE") return "teknologji";
  if (roli === "Asistent/PR") return "zyre";
  return "tjeter";
}
