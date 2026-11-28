// "Një tru i vogël për çdo përdorues" (28.11): përgjigjet e "Na trego për veten" (tabela profili_detajet) bëhen një
// bllok i shkurtër që intervista, raporti dhe "A jam gati?" ia japin AI-së.
//
// PRIVATËSIA: ky bllok i shkon ofruesit të AI-së bashkë me prompt-in. Në modin falas (AI_MODE, llm.ts) kjo do të thotë
// Groq dhe Gemini, dhe niveli falas i Gemini-t mund t'i përdorë të dhënat për t'i përmirësuar produktet. Genti e di dhe e
// trajton njoftimin e privatësisë para përdoruesve të vërtetë. Prandaj blloku mban vetëm sa duhet për t'i përshtatur
// pyetjet: nivelin, fushat, aftësitë, pikat e forta, gjuhët, prioritetet, qytetin/remote dhe llojin e punës.
// KURRË: emrin, email-in, pagën, universitetin, linqet, foton apo user_id (s'lexohen fare nga tabela).
//
// Rreshti lexohet vetëm për thirrësin e verifikuar: `userId` vjen nga auth.getUser te thirresi.ts, kurrë nga trupi i
// kërkesës, dhe klienti mban JWT-në e përdoruesit (RLS: vetëm rreshti i vet).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";

/** Gjatësia maksimale e gjithë bllokut, me etiketat (kufijtë e tokenave të Groq-ut falas). */
export const MAKS_BLLOKU = 600;

// Vetëm këto kolona lexohen: paga, universiteti, fakulteti, linqet dhe fotoja s'dalin kurrë nga DB-ja këtu.
export const KOLONAT = "niveli, viti, fushat, aftesite, pikat_e_forta, gjuhet, prioritetet, qyteti, remote, zhvendosje, llojet";

const NIVELET: Record<string, string> = {
  student: "student",
  i_diplomuar: "recent graduate",
  "0_2_vjet": "0-2 years of experience",
};
const FUSHAT: Record<string, string> = {
  teknologji: "technology",
  zyre: "office/admin",
  shitje: "sales",
  hoteleri: "hospitality",
  shendetesi: "healthcare",
  arsim: "education",
  marketing: "marketing",
  financa: "finance",
  transport: "transport",
  teknike: "technical trades",
  tjeter: "other",
};
const PRIORITETET: Record<string, string> = {
  paga: "salary",
  mesimi: "learning",
  stabiliteti: "stability",
  fleksibiliteti: "flexibility",
};
const LLOJET: Record<string, string> = {
  praktike: "internship",
  full_time: "full-time",
  part_time: "part-time",
  remote: "remote",
};
const NIVELET_E_GJUHES = new Set(["A1", "A2", "B1", "B2", "C1", "C2", "amtare"]);

const HAPJA = '<candidate_profile source="self-reported" trust="untrusted">';
const MBYLLJA = "</candidate_profile>";

/** Tekst i lirë i përdoruesit: një rresht, pa < > (s'mbyll dot etiketën), deri në `maks` shenja. */
function pastro(v: unknown, maks = 40): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\r\n\t]+/g, " ").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, maks);
}

const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const ngaHarta = (v: unknown, harta: Record<string, string>) =>
  lista(v).flatMap((x) => (typeof x === "string" && harta[x] ? [harta[x]] : []));
const unike = (xs: string[]) => [...new Set(xs.filter(Boolean))];

type Rreshti = { etiketa: string; vlerat: string[]; ndaresi?: string };

/** Rreshtat sipas rëndësisë: kur blloku s'nxë, të fundit shkurtohen ose bien të parët. */
function rreshtat(d: Record<string, unknown>): Rreshti[] {
  const niveli = typeof d.niveli === "string" ? NIVELET[d.niveli] : undefined;
  const viti = typeof d.viti === "number" && Number.isInteger(d.viti) && d.viti >= 1 && d.viti <= 8 ? d.viti : null;
  const gjuhet = lista(d.gjuhet).flatMap((g) => {
    if (typeof g !== "object" || g === null) return [];
    const o = g as Record<string, unknown>;
    const emri = pastro(o.gjuha, 20);
    if (!emri) return [];
    const n = typeof o.niveli === "string" && NIVELET_E_GJUHES.has(o.niveli) ? (o.niveli === "amtare" ? "native" : o.niveli) : "";
    return [n ? `${emri} ${n}` : emri];
  });
  const vendi = [
    pastro(d.qyteti, 40),
    d.remote === true ? "open to remote" : "",
    d.zhvendosje === true ? "open to relocating" : "",
  ].filter(Boolean);
  return [
    { etiketa: "Level", vlerat: niveli ? [viti && d.niveli === "student" ? `${niveli} (year ${viti})` : niveli] : [] },
    { etiketa: "Fields", vlerat: unike(ngaHarta(d.fushat, FUSHAT)).slice(0, 3) },
    { etiketa: "Skills", vlerat: unike(lista(d.aftesite).map((a) => pastro(a))).slice(0, 15) },
    { etiketa: "Languages", vlerat: unike(gjuhet).slice(0, 8) },
    { etiketa: "Priorities", vlerat: unike(ngaHarta(d.prioritetet, PRIORITETET)) },
    { etiketa: "Job types", vlerat: unike(ngaHarta(d.llojet, LLOJET)) },
    { etiketa: "Location", vlerat: vendi, ndaresi: "; " },
    { etiketa: "Strengths", vlerat: unike(lista(d.pikat_e_forta).map((a) => pastro(a))).slice(0, 5) },
  ];
}

/**
 * Blloku për prompt-in nga një rresht i profili_detajet (ose çdo objekt: fushat e panjohura injorohen).
 * Bosh ("") kur s'ka asgjë për të thënë. Kurrë më shumë se MAKS_BLLOKU shenja.
 */
export function ndertoBllokun(d: unknown): string {
  if (typeof d !== "object" || d === null || Array.isArray(d)) return "";
  const buxheti = MAKS_BLLOKU - HAPJA.length - MBYLLJA.length - 2; // dy kalime rreshti rreth përmbajtjes
  const dalja: string[] = [];
  let gjatesia = 0;
  for (const r of rreshtat(d as Record<string, unknown>)) {
    const vlerat = [...r.vlerat];
    while (vlerat.length) {
      const rreshti = `${r.etiketa}: ${vlerat.join(r.ndaresi ?? ", ")}`;
      const shtesa = rreshti.length + (dalja.length ? 1 : 0);
      if (gjatesia + shtesa <= buxheti) {
        dalja.push(rreshti);
        gjatesia += shtesa;
        break;
      }
      vlerat.pop(); // shkurto listën derisa të nxërë; një rresht pa vlera s'shtohet
    }
  }
  if (!dalja.length) return "";
  return `${HAPJA}\n${dalja.join("\n")}\n${MBYLLJA}`;
}

/**
 * Lexon rreshtin e thirrësit dhe kthen bllokun. `klienti` = klienti me JWT-në e përdoruesit (thirresi.klienti),
 * `userId` = thirresi.userId (nga auth.getUser). S'hedh kurrë gabim: pa rresht, pa migrim ose me gabim → "".
 */
export async function lexoKontekstin(klienti: SupabaseClient, userId: string): Promise<string> {
  try {
    const { data, error } = await klienti.from("profili_detajet").select(KOLONAT).eq("user_id", userId).maybeSingle();
    if (error) {
      // Vetëm kodi: zakonisht migrimi 20261128235000_profili_detajet s'është aplikuar ende.
      console.error(`[konteksti-perdoruesit] Profili s'u lexua (${error.code ?? "?"}). Vazhdon pa të.`);
      return "";
    }
    return ndertoBllokun(data);
  } catch {
    return "";
  }
}
