// "Dosja ime" (bordi 51–52): dokumentet private të kërkuesit në tabelën `dokumentet` dhe bucket-in privat "dokumentet".
// RLS: vetëm pronari (shih supabase/migrations/20261130120000_dokumentet.sql); punëdhënësi s'i sheh kurrë.
// CV-ja e ngarkuar s'kopjohet: lexohet nga "cvs" + bucket-i "cv" dhe del si zë "CV" (pa skedar të dyfishtë).
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import {
  formatiNgaBajtet,
  formatiNgaEmri,
  formatiNgaMime,
  gabimiISkedarit,
  MADHESIA_MAKS_DOKUMENTI,
  mimeIFormatit,
  titulliIValidë,
  type Formati,
  type LlojiIDokumentit,
} from "@/lib/dokumentet-logjika";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { supabase } from "@/lib/supabase";
import { uuidIRi } from "@/lib/uuid";

export type Dokumenti = {
  id: string;
  lloji: LlojiIDokumentit;
  titulli: string;
  skedari: string;
  formati: Formati;
  madhesia: number;
  krijuar_me: string;
  /** Ku ruhet skedari: "dokumentet" (Dosja) ose "cv" (CV-ja e ngarkuar, vetëm për lexim këtu). */
  bucket: "dokumentet" | "cv";
};

type RreshtiDokumentit = Omit<Dokumenti, "bucket">;
const FUSHAT = "id, lloji, titulli, skedari, formati, madhesia, krijuar_me";

/** Skedari që kthen zgjedhësi (expo-document-picker ose expo-image-picker). */
export type SkedariIZgjedhur = { uri: string; name: string; size: number | null; mimeType: string | null };

/** Dokumentet e mia + CV-ja e fundit e ngarkuar (si zë "CV"), të rejat të parat. */
export async function listoDokumentet(): Promise<Dokumenti[]> {
  const [d, cv] = await Promise.all([
    supabase.from("dokumentet").select(FUSHAT).order("krijuar_me", { ascending: false }),
    supabase
      .from("cvs")
      .select("id, versioni, emri_skedarit, storage_path, krijuar_me")
      .eq("burimi", "ngarkuar")
      .order("versioni", { ascending: false })
      .limit(1),
  ]);
  if (d.error) throw new Error(mesazhiIGabimit(d.error));
  const dokumentet: Dokumenti[] = ((d.data ?? []) as RreshtiDokumentit[]).map((r) => ({ ...r, bucket: "dokumentet" }));
  // CV-ja është shtesë: nëse leximi i saj dështon, Dosja shfaqet pa të.
  const cvRresht = (cv.data ?? [])[0] as
    | { id: string; versioni: number; emri_skedarit: string | null; storage_path: string | null; krijuar_me: string }
    | undefined;
  if (cvRresht?.storage_path) {
    dokumentet.unshift({
      id: `cv:${cvRresht.id}`,
      lloji: "cv",
      titulli: `CV · v${cvRresht.versioni}`,
      skedari: cvRresht.storage_path,
      formati: "pdf",
      madhesia: 0,
      krijuar_me: cvRresht.krijuar_me,
      bucket: "cv",
    });
  }
  return dokumentet;
}

/** Ngarkon një dokument në dosjen time dhe e shton rreshtin. Formati kontrollohet nga bajtet, jo nga emri. */
export async function ngarkoDokument(skedari: SkedariIZgjedhur, lloji: LlojiIDokumentit, titulli: string): Promise<Dokumenti> {
  const gabimi = gabimiISkedarit(skedari);
  if (gabimi) throw new Error(gabimi);
  const titulliIPastër = titulliIValidë(titulli);
  if (!titulliIPastër) throw new Error("Shkruaj një titull për dokumentin.");

  const { data: sesioni } = await supabase.auth.getSession();
  const uid = sesioni.session?.user.id;
  if (!uid) throw new Error("Hyr në llogari për ta ruajtur dokumentin.");

  let bajtet: ArrayBuffer;
  try {
    bajtet = await fetch(skedari.uri).then((r) => r.arrayBuffer());
  } catch {
    throw new Error("S'u lexua skedari. Provo përsëri.");
  }
  if (bajtet.byteLength > MADHESIA_MAKS_DOKUMENTI) throw new Error("Dokumenti duhet të jetë deri në 10 MB.");
  const formati = formatiNgaBajtet(new Uint8Array(bajtet, 0, Math.min(12, bajtet.byteLength)));
  const priti = formatiNgaMime(skedari.mimeType) ?? formatiNgaEmri(skedari.name);
  if (!formati || (priti !== null && priti !== formati)) {
    throw new Error("Skedari nuk është PDF, JPG, PNG ose WebP i vlefshëm.");
  }

  const rruga = `${uid}/${uuidIRi()}.${formati}`;
  const bucket = supabase.storage.from("dokumentet");
  const { error: gabimiNgarkimit } = await bucket.upload(rruga, bajtet, { contentType: mimeIFormatit(formati), upsert: false });
  if (gabimiNgarkimit) throw new Error(mesazhiIGabimit(gabimiNgarkimit));

  const { data, error } = await supabase
    .from("dokumentet")
    .insert({ lloji, titulli: titulliIPastër, skedari: rruga, formati, madhesia: bajtet.byteLength })
    .select(FUSHAT)
    .single();
  if (error) {
    // Pa rresht, skedari do të mbetej pa pronar të dukshëm: e heqim (nëse dështon, fshirja e llogarisë e gjen).
    await bucket.remove([rruga]).catch(() => {});
    throw new Error(mesazhiIGabimit(error));
  }
  return { ...(data as RreshtiDokumentit), bucket: "dokumentet" };
}

/** Riemërton (dhe/ose ndërron llojin e) një dokumenti tim. CV-ja menaxhohet te "CV-ja ime". */
export async function ndryshoDokumentin(id: string, ndryshimet: { titulli?: string; lloji?: LlojiIDokumentit }): Promise<void> {
  const patch: { titulli?: string; lloji?: LlojiIDokumentit } = {};
  if (ndryshimet.titulli !== undefined) {
    const t = titulliIValidë(ndryshimet.titulli);
    if (!t) throw new Error("Titulli s'mund të jetë bosh.");
    patch.titulli = t;
  }
  if (ndryshimet.lloji) patch.lloji = ndryshimet.lloji;
  const { data, error } = await supabase.from("dokumentet").update(patch).eq("id", id).select("id");
  if (error) throw new Error(mesazhiIGabimit(error));
  if (!data?.length) throw new Error("Dokumenti s'u gjet.");
}

/** Fshin skedarin, pastaj rreshtin (nëse skedari s'fshihet, rreshti mbetet dhe provohet përsëri). */
export async function fshiDokumentin(d: Pick<Dokumenti, "id" | "skedari">): Promise<void> {
  const { error: gabimiSkedarit } = await supabase.storage.from("dokumentet").remove([d.skedari]);
  if (gabimiSkedarit) throw new Error(mesazhiIGabimit(gabimiSkedarit));
  const { error } = await supabase.from("dokumentet").delete().eq("id", d.id);
  if (error) throw new Error(mesazhiIGabimit(error));
}

/** Lidhje e përkohshme (5 minuta) për parapamje; s'shfaqet askund dhe skadon vetë. */
export async function lidhjaEPerkohshme(d: Pick<Dokumenti, "bucket" | "skedari">): Promise<string> {
  const { data, error } = await supabase.storage.from(d.bucket).createSignedUrl(d.skedari, 300);
  if (error || !data?.signedUrl) throw new Error(mesazhiIGabimit(error ?? new Error("Lidhja s'u krijua.")));
  return data.signedUrl;
}

/** Emri i skedarit që sheh marrësi kur ndahet: titulli (pa shkronja të ndaluara) + prapashtesa. */
function emriPerNdarje(d: Pick<Dokumenti, "titulli" | "formati">): string {
  const baza = d.titulli.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Dokument";
  return `${baza}.${d.formati}`;
}

/**
 * Ndan dokumentet me fletën e sistemit, njërin pas tjetrit (expo-sharing ndan një skedar në herë).
 * Skedarët shkarkohen në cache dhe fshihen pas ndarjes.
 */
export async function ndajDokumentet(lista: readonly Pick<Dokumenti, "bucket" | "skedari" | "titulli" | "formati">[]): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Ndarja s'mbështetet në këtë pajisje.");
  for (const d of lista) {
    const url = await lidhjaEPerkohshme(d);
    const vendi = new File(Paths.cache, emriPerNdarje(d));
    const skedari = await File.downloadFileAsync(url, vendi, { idempotent: true });
    try {
      await Sharing.shareAsync(skedari.uri, { mimeType: mimeIFormatit(d.formati), dialogTitle: d.titulli });
    } finally {
      try {
        skedari.delete();
      } catch {
        // cache-i pastrohet edhe nga sistemi
      }
    }
  }
}
