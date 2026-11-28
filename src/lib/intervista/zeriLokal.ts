// Zëri i telefonit si rezervë (expo-speech): kur serveri s'jep zë (kuota e Gemini-t mbaroi, ofruesi dështoi, pa internet,
// vonesë), pyetja thuhet me zërin e telefonit në vend që të mbetet vetëm tekst. Ky skedar është i pastër (pa React Native):
// vendimet testohen te tests/zeri-lokal.test.mjs. Luajtja e vërtetë është te folesiLokal.ts.
//
// Rregulli:
//   "kuota" / pa internet / vonesë / gabim i panjohur  → zëri i telefonit
//   "zeri" (ofruesi dështoi para copës së parë)          → zëri rezervë i serverit; nëse dështon edhe ai → zëri i telefonit
//   "zeri_pa_konfigurim" / "kufiri_zerit"                → kalon te Shkruaj (s'është punë e zërit të pyetjes)
//   intervistuesi u ndal ("Ndalo") ose s'ka tekst        → asgjë

export type KodiIDeshtimit =
  | "kuota"
  | "zeri"
  | "zeri_pa_konfigurim"
  | "kufiri_zerit"
  | "rrjeti"
  | "vonese"
  | "pa_ze_sot" // kuota ditore u arrit më herët: s'kërkohet më zë nga serveri
  | "rezerva_deshtoi" // zëri rezervë i serverit dështoi gjithashtu
  | "tjeter";

export type VeprimiIZerit = "zeri_i_telefonit" | "rezerva_e_serverit" | "kalo_te_shkruaj" | "asgje";

/** Çka bëhet kur zëri i serverit për një pyetje s'vjen. */
export function veprimiPasDeshtimit(opts: {
  kodi: KodiIDeshtimit;
  /** Teksti që do të thuhej (reagimi + pyetja); bosh = s'ka çka të thuhet. */
  teksti: string | null;
  /** Kandidati e ndali intervistuesin, ose ekrani s'është më aktiv. */
  ndalur: boolean;
  /** Pjesë zëri e serverit u luajt tashmë (rrjedha nisi, pastaj u pre). */
  uLuajtPjeserisht?: boolean;
}): VeprimiIZerit {
  const { kodi, teksti, ndalur, uLuajtPjeserisht = false } = opts;
  if (ndalur) return "asgje";
  if (kodi === "zeri_pa_konfigurim" || kodi === "kufiri_zerit") return "kalo_te_shkruaj";
  // Ofruesi dështoi para copës së parë: serveri ka ende një rrugë (zëri pa rrjedhë), provohet ajo së pari.
  if (kodi === "zeri" && !uLuajtPjeserisht) return "rezerva_e_serverit";
  if (!teksti || teksti.trim() === "") return "asgje";
  return "zeri_i_telefonit";
}

/** Teksti që thuhet: reagimi (nëse ka) dhe pyetja, me pikë mes tyre; kufizuar që motori i telefonit ta pranojë. */
export function tekstiPerTeFolur(kthesa: { reagimi: string | null; pyetja: string }, maks = 900): string {
  const pjeset = [kthesa.reagimi, kthesa.pyetja].map((p) => (p ?? "").trim()).filter((p) => p !== "");
  const teksti = pjeset.map((p) => (/[.!?…]$/.test(p) ? p : `${p}.`)).join(" ");
  return teksti.length > maks ? `${teksti.slice(0, maks - 1).trimEnd()}…` : teksti;
}

/** Kodi i gjuhës për motorin e zërit të telefonit. */
export function kodiIGjuhes(gjuha: "sq" | "en" | "de"): string {
  return gjuha === "en" ? "en-US" : gjuha === "de" ? "de-DE" : "sq-AL";
}

export type ZeriITelefonit = { identifier: string; language: string; name?: string; quality?: string };

/**
 * Zgjedh zërin më natyral për gjuhën: së pari "Enhanced"/"Premium", pastaj variantin e gjuhës (en-US para en-GB),
 * dhe zërat lokalë para atyre që kërkojnë internet (Android: "-network"). Pa asnjë zë të gjuhës: undefined (zëri i sistemit).
 */
export function zgjidhZerin(zerat: readonly ZeriITelefonit[], gjuha: "sq" | "en" | "de"): string | undefined {
  const kodi = kodiIGjuhes(gjuha).toLowerCase();
  const baza = kodi.slice(0, 2);
  const pike = (z: ZeriITelefonit): number => {
    const l = z.language.replace("_", "-").toLowerCase();
    if (!l.startsWith(baza)) return -1;
    const emri = `${z.identifier} ${z.name ?? ""}`.toLowerCase();
    let p = 1;
    if (l === kodi) p += 4;
    else if (baza === "en" && l === "en-gb") p += 2;
    if (z.quality === "Enhanced" || /enhanced|premium|neural/.test(emri)) p += 8;
    if (/network/.test(emri)) p -= 3; // kërkon internet: rezerva duhet të punojë edhe pa të
    if (/compact/.test(emri)) p -= 1; // zëri bazë i iPhone-it: i pranueshëm, por "Enhanced" është më i mirë
    // Zërat "zbavitës" të Apple-it dhe Eloquence (robotikë) s'i përshtaten një intervistuesi.
    if (/eloquence|novelty|bad news|bells|whisper|zarvox|trinoids|cellos|organ|bubbles|boing|jester|superstar/.test(emri)) p -= 10;
    return p;
  };
  let mire: ZeriITelefonit | undefined;
  let piket = -1;
  for (const z of zerat) {
    const p = pike(z);
    if (p > piket) {
      piket = p;
      mire = z;
    }
  }
  return piket > 0 ? mire?.identifier : undefined;
}

/** Sa sekonda zgjat përafërsisht (për sigurinë që radha s'ngec): ~13 shkronja në sekondë + 4 s rezervë. */
export function sekondaTeFoluara(teksti: string): number {
  return Math.ceil(teksti.length / 13) + 4;
}
