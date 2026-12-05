// Tekstet e app-it në dy gjuhë (Genti, 30.11: zgjedhësi English / Shqip te Cilësimet, parazgjedhja nga telefoni).
// Burimi është shqipja; anglishtja duhet të ketë çdo çelës (TypeScript e kontrollon me `Record<CelesiITekstit, string>`).
// Faza e parë: vetëm ekranet e prekura më 30.11 (mirëseardhja, cilësimet e gjuhës, analiza e CV-së, interesat, rruga
// e CV-së). Pjesa tjetër e app-it mbetet në shqip derisa të kalojë këtu (shih docs/bordi-aplikacioni.md).

export const SHQIP = {
  "mireseardhja.titulli": "Dije sa je gati për punën që do.",
  "mireseardhja.rreshti": "Gjej punë, përmirëso CV-në dhe ushtrohu për intervistë.",
  "mireseardhja.shikoPunet": "Shiko punët",
  "mireseardhja.kamLlogari": "Kam llogari",
  "mireseardhja.gati": "gati",
  "mireseardhja.shembull": "Shembull",
  "cilesimet.gjuhaEApp": "Gjuha e app-it",
  "cilesimet.gjuhaShenim": "Parazgjedhja është gjuha e telefonit. Disa ekrane janë ende vetëm në shqip.",
  "cv.analiza.hapi1": "Po e lexoj CV-në",
  "cv.analiza.hapi2": "Po i gjej aftësitë dhe përvojën",
  "cv.analiza.hapi3": "Po i vlerësoj seksionet një nga një",
  "cv.analiza.hapi4": "Po i krahasoj me çka kërkojnë punëdhënësit",
  "cv.analiza.hapi5": "Po i shkruaj sugjerimet",
  "cv.analiza.hapi6": "Po kontrolloj që sugjerimet i përshtaten CV-së",
  "cv.analiza.koha": "{s} s · zakonisht deri në 1 minutë. Mos e mbyll ekranin.",
  "cv.kthehuNeKreu": "Kthehu në Kreu",
  "interesat.kryesore": "Fusha kryesore",
  "interesat.kryesoreShenim": "Puna që kërkon më shumë. Punët e kësaj fushe dalin të parat.",
  "interesat.shtesa": "Edhe (opsionale)",
  "interesat.shtesaShenim": "Deri në {n} fusha të tjera që të interesojnë.",
  "llogaria.uKrijua": "Llogaria u krijua",
} as const;

export type CelesiITekstit = keyof typeof SHQIP;

export const ANGLISHT: Record<CelesiITekstit, string> = {
  "mireseardhja.titulli": "Know how ready you are for the job you want.",
  "mireseardhja.rreshti": "Find jobs, improve your CV and practise for the interview.",
  "mireseardhja.shikoPunet": "See jobs",
  "mireseardhja.kamLlogari": "I have an account",
  "mireseardhja.gati": "ready",
  "mireseardhja.shembull": "Example",
  "cilesimet.gjuhaEApp": "App language",
  "cilesimet.gjuhaShenim": "The default is your phone's language. Some screens are still only in Albanian.",
  "cv.analiza.hapi1": "Reading your CV",
  "cv.analiza.hapi2": "Finding your skills and experience",
  "cv.analiza.hapi3": "Reviewing each section",
  "cv.analiza.hapi4": "Comparing it with what employers ask for",
  "cv.analiza.hapi5": "Writing the suggestions",
  "cv.analiza.hapi6": "Checking that the suggestions fit your CV",
  "cv.analiza.koha": "{s} s · usually up to 1 minute. Keep this screen open.",
  "cv.kthehuNeKreu": "Back to Home",
  "interesat.kryesore": "Main field",
  "interesat.kryesoreShenim": "The work you want most. Jobs in this field come first.",
  "interesat.shtesa": "Also (optional)",
  "interesat.shtesaShenim": "Up to {n} more fields you are interested in.",
  "llogaria.uKrijua": "Account created",
};

export type Gjuha = "sq" | "en";

/** Gjuha e parazgjedhur nga telefoni: shqip kur telefoni është në shqip, përndryshe anglisht. */
export function gjuhaNgaLokalja(lokalja: string | null | undefined): Gjuha {
  return (lokalja ?? "").toLowerCase().startsWith("sq") ? "sq" : "en";
}

/** Teksti për çelësin, me {emër} të zëvendësuar. */
export function perkthe(gjuha: Gjuha, celesi: CelesiITekstit, vlerat?: Record<string, string | number>): string {
  const baza = gjuha === "en" ? ANGLISHT[celesi] : SHQIP[celesi];
  if (!vlerat) return baza;
  return baza.replace(/\{(\w+)\}/g, (_, k: string) => (k in vlerat ? String(vlerat[k]) : `{${k}}`));
}
