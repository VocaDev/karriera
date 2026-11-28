// Aftësitë e gatshme për "Na trego për veten" (Genti, 28.11: "We need to have some PreMade here"): sugjerime sipas
// fushës (WP7) dhe një rresht i përbashkët aftësish të buta. Me drejtshkrim të saktë; shqip kur është e natyrshme.
// I pastër (pa import vlerash): testet te tests/aftesite.test.mjs.
import type { Kategoria } from "../lib/kategorite";

export const AFTESITE_SIPAS_FUSHES: Record<Kategoria, readonly string[]> = {
  teknologji: [
    "JavaScript",
    "TypeScript",
    "React",
    "React Native",
    "Node.js",
    "Next.js",
    "Python",
    "Java",
    "C#",
    "PHP",
    "SQL",
    "Git",
    "HTML",
    "CSS",
    "REST API",
    "Docker",
    "Testimi",
    "Linux",
  ],
  zyre: [
    "Excel",
    "Word",
    "PowerPoint",
    "Email profesional",
    "Planifikim takimesh",
    "Arkivim",
    "Shërbim ndaj klientit",
    "Shkrim zyrtar",
    "Futje të dhënash",
    "Përgjigje telefonike",
    "Organizim eventesh",
    "Google Workspace",
    "Burime njerëzore",
    "Protokoll",
  ],
  shitje: [
    "Shitje",
    "Negociim",
    "Shërbim ndaj klientit",
    "Njohja e produktit",
    "Arka",
    "Shitje me telefon",
    "CRM",
    "Objektivat e shitjes",
    "Prezantim",
    "Trajtim ankesash",
    "Merchandising",
    "Inventar",
  ],
  hoteleri: [
    "Shërbim në tavolinë",
    "Banak",
    "Barista",
    "Kuzhinë",
    "Higjiena (HACCP)",
    "Recepsion",
    "Pastrim dhe mirëmbajtje",
    "Punë me ndërrime",
    "Pritja e mysafirëve",
    "Rezervime",
    "Përgatitje ushqimi",
    "Arka",
  ],
  shendetesi: [
    "Kujdes ndaj pacientit",
    "Ndihma e parë",
    "Matja e tensionit",
    "Administrimi i barnave",
    "Higjiena dhe sterilizimi",
    "Dokumentacion mjekësor",
    "Laborator",
    "Farmaci",
    "Komunikim me pacientët",
    "Punë me ndërrime",
    "Kujdes për të moshuarit",
    "Terminologji mjekësore",
  ],
  arsim: [
    "Mësimdhënie",
    "Planifikim mësimi",
    "Menaxhim klase",
    "Punë me fëmijë",
    "Tutorim",
    "Vlerësim i nxënësve",
    "Prezantim",
    "Microsoft Teams",
    "Google Classroom",
    "Edukim gjithëpërfshirës",
    "Komunikim me prindërit",
    "Krijim materialesh",
  ],
  marketing: [
    "Rrjete sociale",
    "Krijim përmbajtjeje",
    "Copywriting",
    "SEO",
    "Google Ads",
    "Meta Ads",
    "Canva",
    "Photoshop",
    "Fotografi",
    "Video editim",
    "Email marketing",
    "Analitikë",
    "Dizajn grafik",
  ],
  financa: [
    "Kontabilitet",
    "Excel",
    "Faturim",
    "Pagat",
    "Tatimet",
    "TVSH",
    "Pasqyrat financiare",
    "Pajtimi i llogarive",
    "Buxhetim",
    "Auditim",
    "Banking",
    "QuickBooks",
  ],
  transport: [
    "Patentë shoferi B",
    "Patentë shoferi C",
    "Patentë shoferi CE",
    "Shpërndarje",
    "Logjistikë",
    "Depo",
    "Inventar",
    "Pirun ngritës",
    "GPS dhe navigim",
    "Ngarkim dhe shkarkim",
    "Planifikim rrugësh",
    "Dokumentet e transportit",
  ],
  teknike: [
    "AutoCAD",
    "Elektricitet",
    "Mekanikë",
    "Ndërtim",
    "Saldim",
    "Instalime hidraulike",
    "Mirëmbajtje",
    "Leximi i skicave",
    "Siguria në punë",
    "Prodhim",
    "Montim",
    "Ngrohje dhe klimatizim",
  ],
  tjeter: [
    "Excel",
    "Shërbim ndaj klientit",
    "Organizim",
    "Shkrim",
    "Prezantim",
    "Mësim i shpejtë",
    "Punë me njerëz",
    "Pastrim",
    "Kujdes për fëmijë",
    "Përkthim",
    "Fotografi",
    "Patentë shoferi B",
  ],
};

/** Rreshti i përbashkët, për çdo fushë: aftësi të buta dhe gjuhë. */
export const AFTESITE_E_BUTA: readonly string[] = [
  "Komunikim",
  "Punë në ekip",
  "Anglisht",
  "Gjermanisht",
  "Përpikëri",
  "Zgjidhje problemesh",
  "Organizim i kohës",
  "Punë nën presion",
  "Kreativitet",
  "Udhëheqje",
  "Patentë shoferi B",
];

/** Krahasimi pa dallim shkronjash të mëdha/vogla dhe pa diakritikë: "Shërbim" = "sherbim". */
export function celes(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\s._-]+/g, " ")
    .trim();
}

// Shkrime të shpeshta → emri i saktë. Çelësi është `celes(...)` i shkrimit; vlera e saktë.
const ALIASET: Record<string, string> = {
  "java script": "JavaScript",
  javascript: "JavaScript",
  js: "JavaScript",
  "type script": "TypeScript",
  typescript: "TypeScript",
  ts: "TypeScript",
  next: "Next.js",
  nextjs: "Next.js",
  "next js": "Next.js",
  node: "Node.js",
  nodejs: "Node.js",
  "node js": "Node.js",
  react: "React",
  reactjs: "React",
  "react js": "React",
  "react native": "React Native",
  reactnative: "React Native",
  rn: "React Native",
  "c sharp": "C#",
  csharp: "C#",
  postgres: "SQL",
  mysql: "SQL",
  github: "Git",
  excell: "Excel",
  "ms excel": "Excel",
  "microsoft excel": "Excel",
  "ms word": "Word",
  "microsoft word": "Word",
  "power point": "PowerPoint",
  powerpoint: "PowerPoint",
  "ms powerpoint": "PowerPoint",
  english: "Anglisht",
  anglishte: "Anglisht",
  german: "Gjermanisht",
  deutsch: "Gjermanisht",
  gjermanishte: "Gjermanisht",
  "patente b": "Patentë shoferi B",
  "patenta b": "Patentë shoferi B",
  "patent shoferi b": "Patentë shoferi B",
  "driving licence b": "Patentë shoferi B",
  "driving license b": "Patentë shoferi B",
  teamwork: "Punë në ekip",
  "pune ne ekip": "Punë në ekip",
  communication: "Komunikim",
  haccp: "Higjiena (HACCP)",
  autocad: "AutoCAD",
  seo: "SEO",
  crm: "CRM",
  "rest api": "REST API",
  restapi: "REST API",
  api: "REST API",
  html5: "HTML",
  css3: "CSS",
};

/** Të gjitha aftësitë e njohura, pa përsëritje (renditja: fushat, pastaj të butat). */
export const TE_GJITHA_AFTESITE: readonly string[] = [
  ...new Set([...Object.values(AFTESITE_SIPAS_FUSHES).flat(), ...AFTESITE_E_BUTA]),
];

const SIPAS_CELESIT = new Map(TE_GJITHA_AFTESITE.map((a) => [celes(a), a]));

/**
 * Drejtshkrimi i një aftësie të shkruar me dorë: "java script" → "JavaScript", "node" → "Node.js", "excell" → "Excel",
 * "sherbim ndaj klientit" → "Shërbim ndaj klientit". E panjohur: hapësirat pastrohen dhe shkronja e parë bëhet e madhe.
 */
export function normalizoAftesine(hyrja: string): string {
  const pastruar = hyrja.trim().replace(/\s+/g, " ");
  if (!pastruar) return "";
  const c = celes(pastruar);
  const alias = ALIASET[c] ?? ALIASET[c.replace(/ /g, "")];
  if (alias) return alias;
  const njohur = SIPAS_CELESIT.get(c);
  if (njohur) return njohur;
  return pastruar.charAt(0).toUpperCase() + pastruar.slice(1);
}

/** Sugjerimet për fushat e zgjedhura (pa ato që i ke tashmë), pastaj të butat. Pa fushë: "tjeter". */
export function sugjerimet(
  fushat: readonly Kategoria[],
  zgjedhur: readonly string[],
): { sipasFushes: string[]; teButa: string[] } {
  const kam = new Set(zgjedhur.map(celes));
  const burimi = fushat.length ? fushat : (["tjeter"] as Kategoria[]);
  const sipasFushes = [...new Set(burimi.flatMap((f) => AFTESITE_SIPAS_FUSHES[f] ?? []))].filter((a) => !kam.has(celes(a)));
  const teButa = AFTESITE_E_BUTA.filter((a) => !kam.has(celes(a)) && !sipasFushes.includes(a));
  return { sipasFushes, teButa };
}

/** Kërkim lokal gjatë shkrimit: së pari ato që nisin me tekstin, pastaj ato që e përmbajnë (edhe me alias). */
export function kerko(teksti: string, maks = 6): string[] {
  const c = celes(teksti);
  if (c.length < 1) return [];
  const nisin: string[] = [];
  const permbajne: string[] = [];
  const alias = ALIASET[c] ?? ALIASET[c.replace(/ /g, "")];
  if (alias) nisin.push(alias);
  for (const a of TE_GJITHA_AFTESITE) {
    const ca = celes(a);
    if (a === alias) continue;
    if (ca.startsWith(c)) nisin.push(a);
    else if (ca.includes(c)) permbajne.push(a);
  }
  return [...nisin, ...permbajne].slice(0, maks);
}
