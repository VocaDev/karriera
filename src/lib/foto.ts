// Fotoja e profilit (Genti, 29.11): zgjidhet nga galeria vetëm kur prek "Ndrysho foton", pritet katror nga sistemi,
// ngjeshet (JPEG 0.7) dhe ruhet te bucket-i privat `fotot` në `<uid>/avatar.jpg`. Lexohet vetëm me link të nënshkruar
// (10 min). Punëdhënësi dhe qendra s'kanë qasje (RLS vetëm për pronarin), pra s'e shohin para zbulimit.
// Kufiri: pa expo-image-manipulator s'e zvogëlojmë vetë në 512 px; prerja e sistemit + cilësia 0.7 e mbajnë nën 2 MB.
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { CILESIA_JPEG, gabimiIFotos, KOHA_E_LINKUT, linkuIFotosVlenDeri, mesazhiILejes, rrugaEFotos } from "@/lib/foto-logjika";
import { supabase } from "@/lib/supabase";

const BUCKET = "fotot";

export type Zgjedhja =
  | { lloji: "anuluar" }
  | { lloji: "pa_leje"; mesazhi: string; teCilesimet: boolean }
  | { lloji: "gabim"; mesazhi: string }
  | { lloji: "ok"; uri: string };

/** Pyet për lejen (vetëm tani, pas prekjes) dhe hap galerinë me prerje katrore. */
export async function zgjidhFoton(): Promise<Zgjedhja> {
  const leja = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!leja.granted) return { lloji: "pa_leje", mesazhi: mesazhiILejes(leja.canAskAgain), teCilesimet: !leja.canAskAgain };
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: CILESIA_JPEG,
    exif: false,
  });
  if (r.canceled || !r.assets?.[0]) return { lloji: "anuluar" };
  const a = r.assets[0];
  const gabimi = gabimiIFotos({ width: a.width, height: a.height, fileSize: a.fileSize, mimeType: a.mimeType });
  return gabimi ? { lloji: "gabim", mesazhi: gabimi } : { lloji: "ok", uri: a.uri };
}

// ---------- Kujtesa: një link për të gjithë ekranet, që fotoja e re del menjëherë kudo ----------
type FotoERuajtur = { uid: string; url: string | null; kaFoto: boolean; skadon: number; gabim: boolean };
let kopja: FotoERuajtur | null = null;
const leximet = new Map<string, Promise<void>>();
const degjuesit = new Set<() => void>();
const njofto = () => degjuesit.forEach((d) => d());

async function linkuINenshkruar(uid: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(rrugaEFotos(uid), KOHA_E_LINKUT);
  if (error) {
    // S'ka foto ende (ose bucket-i s'është hapur): s'është gabim për njeriun, del me inicialet.
    if (/not found|does not exist|404/i.test(error.message)) return null;
    throw new Error("Fotoja s'u lexua. Kontrollo internetin.");
  }
  return data?.signedUrl ?? null;
}

async function rilexoFoton(uid: string): Promise<void> {
  const pritet = leximet.get(uid);
  if (pritet) return pritet;
  const fillimi = Date.now();
  const para = kopja;
  const leximi = linkuINenshkruar(uid).then((url) => {
    if (kopja !== para) return;
    kopja = { uid, url, kaFoto: !!url, skadon: url ? linkuIFotosVlenDeri(fillimi) : fillimi + 60_000, gabim: false };
    njofto();
  }).catch(() => {
    if (kopja !== para) return;
    kopja = { uid, url: null, kaFoto: para?.uid === uid && para.kaFoto, skadon: 0, gabim: true };
    njofto();
  }).finally(() => leximet.delete(uid));
  leximet.set(uid, leximi);
  return leximi;
}

/** Ngarkon foton e zgjedhur (zëvendëson të vjetrën). */
export async function ngarkoFoton(uid: string, uri: string): Promise<void> {
  let bajtet: ArrayBuffer;
  try {
    bajtet = await fetch(uri).then((r) => r.arrayBuffer());
  } catch {
    throw new Error("Fotoja s'u lexua nga telefoni. Provo një tjetër.");
  }
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(rrugaEFotos(uid), bajtet, { contentType: "image/jpeg", upsert: true, cacheControl: "60" });
  if (error) throw new Error("Fotoja s'u ruajt. Kontrollo internetin dhe provo sërish.");
  const fillimi = Date.now();
  const paPamje = { uid, url: null, kaFoto: true, skadon: 0, gabim: true };
  kopja = paPamje;
  njofto();
  const url = await linkuINenshkruar(uid).catch(() => null);
  if (kopja !== paPamje) return;
  if (!url) throw new Error("Fotoja u ruajt. Prek më poshtë për ta ngarkuar pamjen.");
  kopja = { uid, url, kaFoto: true, skadon: linkuIFotosVlenDeri(fillimi), gabim: false };
  njofto();
}

export async function hiqFoton(uid: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([rrugaEFotos(uid)]);
  if (error) throw new Error("Fotoja s'u hoq. Kontrollo internetin dhe provo sërish.");
  kopja = { uid, url: null, kaFoto: false, skadon: Date.now() + 60_000, gabim: false };
  njofto();
}

/** Linku i fotos sime (null = pa pamje). Rilexohet në fokus kur lidhja është afër skadimit. */
export function useFotoEProfilit(uid: string | null) {
  const [, rifresko] = useState(0);
  const rilexo = useCallback(() => { if (uid) void rilexoFoton(uid); }, [uid]);
  useEffect(() => {
    const d = () => rifresko((n) => n + 1);
    degjuesit.add(d);
    return () => { degjuesit.delete(d); };
  }, []);
  useFocusEffect(useCallback(() => {
    if (uid && (kopja?.uid !== uid || kopja.skadon <= Date.now())) rilexo();
  }, [uid, rilexo]));
  const fotoja = !!uid && kopja?.uid === uid ? kopja : null;
  return { url: fotoja?.url ?? null, kaFoto: fotoja?.kaFoto ?? false, gabim: fotoja?.gabim ?? false, rilexo };
}
