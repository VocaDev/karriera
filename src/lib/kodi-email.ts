// Kodi nga email-i për fjalëkalim të ri (PP03): pastrimi i asaj që shkruan ose ngjit përdoruesi, a është kodi i plotë,
// sa pritet para se ta dërgojmë sërish, dhe cili gabim i Supabase-it i thuhet përdoruesit. Pa asnjë import, që testet
// (tests/kodi-email.test.mjs) ta provojnë në Node.
//
// Pse kodi dhe jo vetëm linku: linku hapet vetëm në telefonin ku është app-i (karriera://); kodi punon edhe kur
// email-i lexohet në laptop, dhe në Expo Go pa deep link.

/** Supabase e dërgon kodin me 6 shifra (`otp_length` te supabase/templates/auth.toml). Lejojmë deri në 8, që app-i
 *  të mos prishet nëse dikush e ndryshon gjatësinë në dashboard. */
export const GJATESIA_MIN = 6;
export const GJATESIA_MAKS = 8;

/** Sa sekonda pritet para "Dërgoje sërish": Supabase lejon një email në minutë për të njëjtën adresë (`max_frequency`). */
export const PRITJA_E_RIDERGIMIT = 60;

/** Mban vetëm shifrat (ngjitja nga email-i sjell shpesh hapësira, viza ose tekst rreth kodit), jo më shumë se 8. */
export function pastroKodin(teksti: string): string {
  return teksti.replace(/\D+/g, "").slice(0, GJATESIA_MAKS);
}

/** Kodi është gati për t'u provuar: vetëm shifra, 6 deri në 8. */
export function kodiEshteIPlote(kodi: string): boolean {
  return /^\d+$/.test(kodi) && kodi.length >= GJATESIA_MIN && kodi.length <= GJATESIA_MAKS;
}

/** Sekondat që mbeten para se të lejohet dërgimi i ri (0 = lejohet tani). `dergimiIFundit` dhe `tani` në ms. */
export function sekondaDerisaTeRidergohet(dergimiIFundit: number | null, tani: number, pritja = PRITJA_E_RIDERGIMIT): number {
  if (dergimiIFundit === null) return 0;
  const kaluan = Math.floor((tani - dergimiIFundit) / 1000);
  return Math.max(0, Math.min(pritja, pritja - kaluan));
}

export type GabimIAuth = { name?: string; code?: string; status?: number; message?: string };

/** Llojet e gabimeve që ekrani i përkthen (shqip / anglisht). */
export type LlojiIGabimit =
  | "kodi_gabim"
  | "pa_internet"
  | "shume_shpejt"
  | "email_pa_leje"
  | "fjalekalimi_i_dobet"
  | "fjalekalimi_i_njejte"
  | "sesioni_mungon"
  | "tjeter";

const TEKSTET_PA_INTERNET = ["fetch failed", "network request failed", "failed to fetch", "network error"] as const;

/** Cili mesazh i tregohet përdoruesit për një gabim të Supabase Auth (verifyOtp, resetPasswordForEmail, updateUser). */
export function llojiIGabimit(gabimi: unknown): LlojiIGabimit {
  const g = (gabimi ?? {}) as GabimIAuth;
  const m = (g.message ?? "").toLowerCase();
  if (g.name === "AuthRetryableFetchError" || TEKSTET_PA_INTERNET.some((t) => m.includes(t))) return "pa_internet";
  switch (g.code) {
    case "otp_expired":
    case "otp_disabled":
    case "bad_jwt":
      return "kodi_gabim";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "shume_shpejt";
    case "email_address_not_authorized":
      return "email_pa_leje";
    case "weak_password":
      return "fjalekalimi_i_dobet";
    case "same_password":
      return "fjalekalimi_i_njejte";
    case "session_not_found":
    case "session_expired":
      return "sesioni_mungon";
  }
  if (g.status === 429) return "shume_shpejt";
  // Versionet e vjetra të GoTrue kthejnë 403 pa kod për kodin e skaduar ose të gabuar.
  if (g.status === 403 || m.includes("token has expired") || m.includes("invalid")) return "kodi_gabim";
  return "tjeter";
}

/**
 * A mund t'i themi përdoruesit "të dërguam kodin" edhe pse serveri ktheu gabim? Po për çdo gabim që tregon vetëm nëse
 * llogaria ekziston ose jo (që askush të mos e mësojë nga app-i); jo për internetin, kufirin dhe adresën pa leje.
 */
export function gabimiFshihetTeDergimi(lloji: LlojiIGabimit): boolean {
  return lloji !== "pa_internet" && lloji !== "shume_shpejt" && lloji !== "email_pa_leje";
}

/** A sjell linku i email-it një sesion (tokenat në fragment, `?code=` ose një gabim nga serveri)? */
export function linkuKaSesion(url: string | null): boolean {
  if (!url) return false;
  return /[#?&](access_token|code|error_description)=/.test(url);
}
