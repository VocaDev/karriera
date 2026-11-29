// Microsoft Learn Catalog API → rreshtat e meso_katalogu. I pastër (pa Deno, pa rrjet): tests/meso-katalogu.test.mjs.
//
// Burimi: GET https://learn.microsoft.com/api/catalog/ (publik, pa çelës), nën "Microsoft APIs Terms of Use".
// Dokumentacioni thotë ta përdorësh për t'i listuar dhe për të lidhur trajnimet nga produkti yt (LMS / përvoja e mësimit).
// Ruajmë vetëm sa i duhet listës (kushtet, 3.b.4 dhe 3.b.5): titulli, përshkrimi i shkurtër, linku, kohëzgjatja,
// niveli. Linku mbahet SIÇ VJEN, me "?WT.mc_id=api_CatalogApi": kushtet ndalojnë ndryshimin e identifikuesit të burimit.
// S'përdoret për reklama (3.b.12) dhe s'rishpërndahet (3.b.14).
//
// KUJDES: dokumentacioni thotë se kjo API punon "through June 2026" dhe pritet të hiqet. Zëvendësuesja
// (Microsoft Learn Platform API) kërkon autentikim dhe regjistrim të aplikacionit. Kur kjo bie, funksioni s'fshin asgjë:
// rreshtat e fundit mbeten (index.ts).
import type { Rreshti } from "./tipet.ts";

export const URL_E_KATALOGUT = "https://learn.microsoft.com/api/catalog/?locale=en-us&type=modules,learningPaths";

export const MAKS_PER_AFTESI = 30;
const MAKS_RRUGE_PER_AFTESI = 8;

type Rregulli = {
  aftesia: string;
  produktet: readonly string[];
  /** "baze" = vetëm fillestarë; "mesem" = fillestarë dhe mesatarë. Të avancuarat s'hyjnë kurrë. */
  niveli: "baze" | "mesem";
  /** Kur jepet, edhe titulli duhet ta përmendë temën (etiketa e produktit e katalogut s'mjafton). */
  titulli?: RegExp;
  /** Kur jepet, artikulli duhet të jetë për një nga këto role. */
  rolet?: readonly string[];
};

const ZYRA = ["business-user", "student"] as const;
const IT = ["administrator", "support-engineer"] as const;

// Renditja ka rëndësi: aftësia e rregullit të parë që përputhet është kryesorja.
export const RREGULLAT: readonly Rregulli[] = [
  // "office-excel" dhe "power-bi" u vihen edhe moduleve për Power Apps a Azure: pa temën te titulli s'hyjnë.
  { aftesia: "excel", produktet: ["office-excel"], niveli: "mesem", titulli: /\bexcel\b/i },
  { aftesia: "analiza-te-dhenave", produktet: ["power-bi"], niveli: "mesem", titulli: /power ?bi|\bdax\b|semantic model|data (analytics|analysis|visuali)/i },
  { aftesia: "git", produktet: ["github"], niveli: "baze" },
  { aftesia: "csharp", produktet: ["dotnet", "aspnet-core", "dotnet-maui", "blazor"], niveli: "baze" },
  { aftesia: "sql", produktet: ["sql-server", "azure-sql-database", "azure-database-postgresql", "azure-database-mysql"], niveli: "mesem" },
  { aftesia: "word-office", produktet: ["office-word", "office-powerpoint"], niveli: "baze", rolet: ZYRA },
  { aftesia: "email", produktet: ["office-outlook"], niveli: "baze", rolet: ZYRA },
  { aftesia: "ekipi", produktet: ["office-teams"], niveli: "baze", rolet: ZYRA },
  { aftesia: "mbeshtetje-it", produktet: ["windows", "windows-11", "windows-10", "windows-server"], niveli: "baze", rolet: IT },
  { aftesia: "rrjetet", produktet: ["azure-virtual-network", "azure-network-watcher"], niveli: "baze" },
  {
    aftesia: "siguria-kibernetike",
    produktet: ["entra", "entra-id", "defender-for-cloud", "defender-xdr", "defender-endpoint", "microsoft-defender", "microsoft-sentinel"],
    niveli: "baze",
  },
  { aftesia: "shitja", produktet: ["dynamics-sales"], niveli: "baze" },
  { aftesia: "klientet", produktet: ["dynamics-customer-service"], niveli: "baze" },
  { aftesia: "marketing", produktet: ["customer-insights-journeys"], niveli: "baze" },
  { aftesia: "logjistika", produktet: ["dynamics-scm"], niveli: "baze" },
  { aftesia: "financat", produktet: ["dynamics-finance", "dynamics-business-central"], niveli: "baze" },
  { aftesia: "mesimdhenia", produktet: ["m365-education", "microsoft-education-center", "minecraft"], niveli: "baze", rolet: ["k-12-educator", "higher-ed-educator"] },
  // Azure i përgjithshëm vjen i fundit, që rregullat më specifike ta marrin të parat.
  { aftesia: "cloud-devops", produktet: ["azure-devops", "azure-pipelines", "azure-kubernetes-service", "azure"], niveli: "baze", rolet: ["developer", "administrator", "student", "devops-engineer"] },
];

// Gjuhët e programimit s'janë "produkt" te katalogu: njihen nga titulli.
const NGA_TITULLI: readonly { aftesia: string; modeli: RegExp }[] = [
  { aftesia: "python", modeli: /\bpython\b/i },
  { aftesia: "javascript", modeli: /\bjavascript\b/i },
  { aftesia: "typescript", modeli: /\btypescript\b/i },
  { aftesia: "html-css", modeli: /\bhtml\b|\bcss\b/i },
];
// Titujt për produkte të veçanta ku gjuha është vetëm mjet ("… me Python në Azure OpenAI") s'mësojnë gjuhën.
const VETEM_MJET = /azure|openai|microsoft 365|\bteams\b|\bgraph\b|dynamics|power (apps|platform|automate)|sharepoint/i;

// Copilot kërkon licencë me pagesë për përdoruesin: s'e paraqesim si burim falas (kushtet, 3.b: pa keqpërfaqësim licencash).
// "Accreditation" janë trajnime shitjeje për partnerët e Microsoft-it.
const JASHTE_SIPAS_TITULLIT = /copilot|accreditation/i;

// Artikuj vetëm për drejtues dhe arkitektë s'i ndihmojnë dikujt që kërkon punën e parë.
const ROLET_JASHTE = new Set(["solution-architect", "technology-manager", "business-leader", "business-owner", "startup-founder", "school-leader"]);

type Artikulli = {
  uid: string;
  title: string;
  summary: string;
  url: string;
  duration_in_minutes: number | null;
  levels: string[];
  roles: string[];
  products: string[];
  popularity: number;
  lloji: "modul" | "rruge";
};

const eshteTekst = (v: unknown): v is string => typeof v === "string";
const tekstet = (v: unknown): string[] => (Array.isArray(v) ? v.filter(eshteTekst) : []);

function lexoArtikullin(v: unknown, lloji: Artikulli["lloji"]): Artikulli | null {
  if (typeof v !== "object" || v === null) return null;
  const a = v as Record<string, unknown>;
  if (!eshteTekst(a.uid) || !eshteTekst(a.title) || !eshteTekst(a.url)) return null;
  if (!/^[A-Za-z0-9._-]{1,150}$/.test(a.uid) || !a.url.startsWith("https://learn.microsoft.com/")) return null;
  return {
    uid: a.uid,
    title: a.title.trim(),
    summary: eshteTekst(a.summary) ? a.summary : "",
    url: a.url,
    duration_in_minutes: typeof a.duration_in_minutes === "number" && a.duration_in_minutes > 0 ? Math.round(a.duration_in_minutes) : null,
    levels: tekstet(a.levels),
    roles: tekstet(a.roles),
    products: tekstet(a.products),
    popularity: typeof a.popularity === "number" ? a.popularity : 0,
    lloji,
  };
}

/** Teksti i thjeshtë dhe i shkurtër i përshkrimit (katalogu ndonjëherë kthen HTML). */
export function pershkrimiIShkurter(teksti: string, maks = 280): string | null {
  const t = teksti.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return null;
  if (t.length <= maks) return t;
  const pre = t.slice(0, maks);
  return `${pre.slice(0, Math.max(pre.lastIndexOf(" "), maks - 30)).trimEnd()}…`;
}

function niveliMeIUlet(levels: readonly string[]): Rreshti["niveli"] {
  return levels.includes("beginner") ? "beginner" : levels.includes("intermediate") ? "intermediate" : levels.includes("advanced") ? "advanced" : null;
}

/** Aftësitë e një artikulli sipas produktit, rolit dhe nivelit. Bosh = s'hyn në katalog. */
export function aftesiteEArtikullit(a: Pick<Artikulli, "title" | "levels" | "roles" | "products">): string[] {
  if (JASHTE_SIPAS_TITULLIT.test(a.title)) return [];
  if (a.roles.length > 0 && a.roles.every((r) => ROLET_JASHTE.has(r))) return [];
  const niveli = niveliMeIUlet(a.levels);
  if (niveli !== "beginner" && niveli !== "intermediate") return [];

  const gjetura: string[] = [];
  if (!VETEM_MJET.test(a.title)) {
    for (const g of NGA_TITULLI) if (g.modeli.test(a.title)) gjetura.push(g.aftesia);
  }
  for (const r of RREGULLAT) {
    if (r.niveli === "baze" && niveli !== "beginner") continue;
    if (r.rolet && !a.roles.some((x) => r.rolet!.includes(x))) continue;
    if (r.titulli && !r.titulli.test(a.title)) continue;
    if (!a.products.some((p) => r.produktet.includes(p))) continue;
    // "azure" i përgjithshëm s'i shtohet diçkaje që ka tashmë një aftësi më të saktë.
    if (r.aftesia === "cloud-devops" && gjetura.length > 0 && !a.products.some((p) => p !== "azure" && r.produktet.includes(p))) continue;
    if (!gjetura.includes(r.aftesia)) gjetura.push(r.aftesia);
  }
  return gjetura.slice(0, 3);
}

/**
 * Katalogu i plotë → rreshtat tanë: vetëm ato që lidhen me aftësitë tona, deri në MAKS_PER_AFTESI për aftësi kryesore
 * (së pari rrugët e mësimit, deri në 8, pastaj modulet; brenda secilës sipas popullaritetit).
 * Hedh gabim kur përgjigjja s'ka formën e pritur, që thirrësi t'i mbajë rreshtat e fundit.
 */
export function rreshtatNgaKatalogu(katalogu: unknown): Rreshti[] {
  const k = katalogu as { modules?: unknown; learningPaths?: unknown } | null;
  if (!k || !Array.isArray(k.modules) || !Array.isArray(k.learningPaths)) {
    throw new Error("Katalogu i Microsoft Learn s'ka formën e pritur (modules / learningPaths).");
  }
  const artikujt = [
    ...k.learningPaths.map((v) => lexoArtikullin(v, "rruge")),
    ...k.modules.map((v) => lexoArtikullin(v, "modul")),
  ].filter((a): a is Artikulli => a !== null);

  const sipasAftesise = new Map<string, { a: Artikulli; aftesite: string[] }[]>();
  for (const a of artikujt) {
    const aftesite = aftesiteEArtikullit(a);
    if (aftesite.length === 0) continue;
    sipasAftesise.set(aftesite[0], [...(sipasAftesise.get(aftesite[0]) ?? []), { a, aftesite }]);
  }

  const dalja: Rreshti[] = [];
  const pare = new Set<string>();
  for (const lista of sipasAftesise.values()) {
    const sipasPopullaritetit = [...lista].sort((x, y) => y.a.popularity - x.a.popularity || x.a.uid.localeCompare(y.a.uid));
    const rruget = sipasPopullaritetit.filter((x) => x.a.lloji === "rruge").slice(0, MAKS_RRUGE_PER_AFTESI);
    const modulet = sipasPopullaritetit.filter((x) => x.a.lloji === "modul").slice(0, MAKS_PER_AFTESI - rruget.length);
    // Fillestarët para mesatarëve.
    const zgjedhura = [...rruget, ...modulet].sort(
      (x, y) => Number(niveliMeIUlet(x.a.levels) !== "beginner") - Number(niveliMeIUlet(y.a.levels) !== "beginner"),
    );
    zgjedhura.forEach(({ a, aftesite }, renditja) => {
      const id = `ms.${a.uid}`;
      if (pare.has(id) || !a.title) return;
      pare.add(id);
      dalja.push({
        id,
        burimi: "mslearn",
        lloji: a.lloji,
        titulli: a.title.slice(0, 300),
        pershkrimi: pershkrimiIShkurter(a.summary),
        lidhja: a.url,
        kohezgjatja: a.duration_in_minutes,
        niveli: niveliMeIUlet(a.levels),
        gjuha: "en",
        aftesite,
        autori: "Microsoft Learn",
        foto: null,
        jo_komerciale: false,
        renditja,
      });
    });
  }
  return dalja;
}
