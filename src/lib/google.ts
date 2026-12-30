// "Vazhdo me Google": hyrja dhe regjistrimi i kërkuesit me një prekje, në shfletuesin e sistemit (pa modul native, ndaj punon
// edhe me përditësim nga interneti). Supabase flet me Google; te app-i kthehet vetëm një kod njëpërdorimësh.
import { createClient } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import { eshteKthimiNgaGoogle, eshteLlogariERe, lexoPergjigjen, RRUGA_E_KTHIMIT } from "@/lib/google-linku";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { supabase } from "@/lib/supabase";

export type HyrjaMeGoogle = { gjendja: "anuluar" } | { gjendja: "hyri"; eRe: boolean; emri: string };

const S_U_HAP = "S'u hap hyrja me Google. Provo përsëri ose hyr me email.";
// Android: kthimi te app-i mund të njoftohet pak para linkut; e presim kaq para se ta quajmë të anuluar.
const PRITJA_E_LINKUT = 700;

/**
 * Klient i veçantë vetëm për këtë hyrje: PKCE (kodi i kapur nga një app tjetër s'vlen pa verifikuesin, që rri në memorie).
 * Klienti kryesor mbetet si është, që linku i fjalëkalimit të ri të mos ndryshojë.
 */
function klientiIGoogle() {
  return createClient(
    process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
    {
      auth: {
        flowType: "pkce",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "karriera-google",
      },
    },
  );
}

/** Hap Google dhe kthen linkun e kthimit, ose null kur përdoruesi e mbylli. */
async function hapGoogle(url: string, kthimi: string): Promise<string | null> {
  let linku: string | null = null;
  const degjuesi = Linking.addEventListener("url", (e) => {
    if (eshteKthimiNgaGoogle(e.url)) linku = e.url;
  });
  try {
    const r = await WebBrowser.openAuthSessionAsync(url, kthimi);
    if (r.type === "success") return r.url;
    if (!linku) await new Promise((zgjidh) => setTimeout(zgjidh, PRITJA_E_LINKUT));
    return linku;
  } finally {
    degjuesi.remove();
  }
}

export async function hyrMeGoogle(): Promise<HyrjaMeGoogle> {
  const klienti = klientiIGoogle();
  const kthimi = Linking.createURL(RRUGA_E_KTHIMIT);
  const { data, error } = await klienti.auth.signInWithOAuth({
    provider: "google",
    // select_account: në një telefon të përbashkët askush s'hyn pa dashje me llogarinë e tjetrit.
    options: { redirectTo: kthimi, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!data.url) throw new Error(S_U_HAP);

  let linku: string | null;
  try {
    linku = await hapGoogle(data.url, kthimi);
  } catch {
    throw new Error(S_U_HAP);
  }
  if (!linku) return { gjendja: "anuluar" };

  const p = lexoPergjigjen(linku);
  if (p.lloji === "anuluar") return { gjendja: "anuluar" };
  if (p.lloji === "gabim") throw new Error(S_U_HAP);

  const kembimi = await klienti.auth.exchangeCodeForSession(p.kodi);
  if (kembimi.error) throw new Error(mesazhiIGabimit(kembimi.error));
  const { session, user } = kembimi.data;
  const hyrja = await supabase.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (hyrja.error) throw new Error(mesazhiIGabimit(hyrja.error));

  const emri: unknown = user.user_metadata?.full_name ?? user.user_metadata?.name;
  return {
    gjendja: "hyri",
    eRe: eshteLlogariERe(user.created_at, user.last_sign_in_at),
    emri: typeof emri === "string" ? emri : "",
  };
}
