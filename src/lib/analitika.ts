// Analitika minimale (WP19, vendimi 13): ngjarjet shkojnë te tabela jonë `ngjarjet` në Supabase, pa palë të treta.
// Dëshmia e përdorimit real 09–23.12 (J12) lexohet me supabase/sql/metrikat.sql.
//
// `ngjarje()` s'pret dhe s'hedh kurrë gabim: ngjarja hyn në radhë (AsyncStorage) dhe dërgohet në paketa pas pak
// sekondash, kur app-i shkon në sfond, ose më vonë kur kthehet interneti. Logjika e radhës: analitika-radha.ts.
//
// Kush regjistrohet: vetëm kush ka llogari. Mysafiri (pa hyrë) s'regjistrohet fare: arsyeja te migrimi
// 20261128100000_ngjarjet.sql. Asnjëherë: tekst CV-je, përgjigje, tekst pune, emra, email, id pune në rrugë.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";

import { krijoRadhen, type EmriINgjarjes, type PergjigjaEDergimit, type RreshtiPerServer, type TeDhenat } from "@/lib/analitika-radha";
import { supabase } from "@/lib/supabase";

export type { EmriINgjarjes, TeDhenat } from "@/lib/analitika-radha";
export { rrugaNgaSegmentet } from "@/lib/analitika-radha";

const CELESI_RADHES = "karriera.analitika.radha.v1";
const CELESI_HAPJES = "karriera.analitika.hapja.v1";
const PRITJA_MS = 15_000; // ngjarjet mblidhen kaq para dërgimit
const RIPROVA_MS = 60_000; // pas një dërgimi që dështoi
const PAKETA_E_PLOTE = 20; // kaq ngjarje → dërgohen menjëherë

// Gabime që s'kalojnë kurrë (check, tip i gabuar, RLS / leje): paketa hidhet. Gjithçka tjetër (pa internet, token i
// skaduar, tabela s'është krijuar ende) mbetet në radhë.
function eshteGabimIPerhershem(kodi: string | undefined): boolean {
  return !!kodi && (kodi.startsWith("23") || kodi.startsWith("22") || kodi === "42501");
}

async function dergo(rreshtat: RreshtiPerServer[], uid: string): Promise<PergjigjaEDergimit> {
  // user_id e vendos serveri nga sesioni: nëse ndërkohë u kyç një llogari tjetër, prit (ngjarjet mbeten të pronarit).
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== uid) return "perkohshem";
  // Pa .select(): serveri s'kthen asgjë (return=minimal), ndaj app-it s'i duhet leje leximi te `ngjarjet`.
  const { error } = await supabase.from("ngjarjet").insert(rreshtat);
  if (!error) return "ok";
  return eshteGabimIPerhershem(error.code) ? "perhershem" : "perkohshem";
}

const radha = krijoRadhen({
  lexo: () => AsyncStorage.getItem(CELESI_RADHES),
  shkruaj: (vlera) => AsyncStorage.setItem(CELESI_RADHES, vlera),
  dergo,
});

let uidAktual: string | null = null;
let ekraniIFundit: string | null = null;
let ora: ReturnType<typeof setTimeout> | null = null;

function planifiko(ms: number) {
  if (ora) return;
  ora = setTimeout(() => {
    ora = null;
    zbrazTani();
  }, ms);
}

function zbrazTani() {
  const uid = uidAktual;
  if (!uid) return;
  if (ora) {
    clearTimeout(ora);
    ora = null;
  }
  radha
    .zbraz(uid)
    .then((uZbraz) => {
      if (!uZbraz) planifiko(RIPROVA_MS);
    })
    .catch(() => {});
}

function shto(emri: EmriINgjarjes, opsionet: { te_dhena?: TeDhenat; ekrani?: string | null } = {}) {
  const uid = uidAktual;
  if (!uid || !radha.shto(uid, emri, opsionet)) return;
  radha
    .sa(uid)
    .then((sa) => (sa >= PAKETA_E_PLOTE ? zbrazTani() : planifiko(PRITJA_MS)))
    .catch(() => {});
}

/**
 * Regjistron një ngjarje të app-it. Fire-and-forget: s'pret, s'hedh gabim, s'bën asgjë për mysafirin.
 * `te_dhena`: vetëm etiketa (burimi, roli, gjuha, menyra, ekzistonte); çdo tekst tjetër hidhet.
 */
export function ngjarje(emri: EmriINgjarjes, te_dhena?: TeDhenat): void {
  try {
    shto(emri, { te_dhena });
  } catch {
    // Analitika s'e prish kurrë ekranin.
  }
}

/** Ekrani i hapur (nga _layout.tsx). I njëjti ekran dy herë rresht numërohet një herë. */
export function shenoEkranin(ekrani: string | null): void {
  try {
    if (!ekrani || ekrani === ekraniIFundit) return;
    ekraniIFundit = ekrani;
    shto("ekrani", { ekrani });
  } catch {
    // si më lart
  }
}

function ditaSot(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// "app_hapur" një herë në ditë për llogari (dita sipas orës së telefonit).
async function hapjaEDites(): Promise<void> {
  const uid = uidAktual;
  if (!uid) return;
  const shenja = `${uid}:${ditaSot()}`;
  if ((await AsyncStorage.getItem(CELESI_HAPJES)) === shenja) return;
  await AsyncStorage.setItem(CELESI_HAPJES, shenja);
  shto("app_hapur");
}

/**
 * Kush është i kyçur tani (nga _layout.tsx): id e llogarisë, ose null për mysafirin / pas daljes.
 * Ngjarjet ruhen me pronarin e tyre dhe dërgohen vetëm kur ai vetë është i kyçur.
 */
export function vendosPerdoruesin(uid: string | null): void {
  if (uid === uidAktual) return;
  uidAktual = uid;
  ekraniIFundit = null;
  if (!uid) return;
  hapjaEDites().catch(() => {});
  zbrazTani();
}

/** Dalja nga llogaria: asgjë e analitikës s'mbetet në telefon. */
export async function pastroAnalitiken(): Promise<void> {
  try {
    await Promise.all([radha.pastro(), AsyncStorage.removeItem(CELESI_HAPJES)]);
  } catch {
    // s'e ndal daljen
  }
}

// Sfondi: dërgo para se sistemi ta ndalë app-in. Kthimi: një ditë e re = "app_hapur", dhe provo sërish radhën.
AppState.addEventListener("change", (gjendja) => {
  if (gjendja === "background") zbrazTani();
  else if (gjendja === "active") {
    hapjaEDites().catch(() => {});
    zbrazTani();
  }
});
