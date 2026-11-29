// Mëso: leximi i public.meso_katalogu (Microsoft Learn, YouTube, freeCodeCamp, OpenLearn), të cilin e shkruan vetëm
// serveri (Edge Function "meso-katalogu"). Vetëm me llogari (RLS: authenticated); mysafiri sheh të zgjedhurat te app-i.
// Kur tabela s'është ende në server, kthehet bosh: Mëso punon me burimet e zgjedhura, si më parë.
import type { Burimi } from "@/data/meso/tipet";
import { mesazhiIGabimit } from "@/lib/hyrja-offline";
import { mbajMendAftesite } from "@/lib/meso";
import { burimiNgaRreshti, PA_BURIMET_JOKOMERCIALE } from "@/lib/meso-logjika";
import { supabase } from "@/lib/supabase";

const FUSHAT = "id, burimi, lloji, titulli, pershkrimi, lidhja, kohezgjatja, niveli, gjuha, aftesite, autori, foto, jo_komerciale, renditja, perditesuar";

const paTabele = (e: { code?: string }) => e.code === "PGRST205" || e.code === "42P01";

function neBurime(data: unknown[] | null): Burimi[] {
  const burimet = (data ?? []).map((r) => burimiNgaRreshti(r)).filter((b): b is Burimi => b !== null);
  // Që "mesoPerPunen" t'i njohë edhe kur shenjohen për herë të parë.
  for (const b of burimet) mbajMendAftesite(b.id, b.aftesite);
  return burimet;
}

function pyetja() {
  const p = supabase.from("meso_katalogu").select(FUSHAT);
  return PA_BURIMET_JOKOMERCIALE ? p.eq("jo_komerciale", false) : p;
}

/**
 * Artikujt që mbulojnë njërën nga aftësitë. Renditja e serverit nis nga 0 për çdo burim dhe aftësi, prandaj edhe me
 * kufi secili burim sjell të parët e vet.
 */
export async function lexoKatalogunPerAftesite(idte: readonly string[], kufiri = 300): Promise<Burimi[]> {
  if (idte.length === 0) return [];
  const { data, error } = await pyetja()
    .overlaps("aftesite", [...idte])
    .order("renditja", { ascending: true })
    .order("id", { ascending: true })
    .limit(kufiri);
  if (error) {
    if (paTabele(error)) return [];
    throw new Error(mesazhiIGabimit(error));
  }
  return neBurime(data);
}

/** Artikujt me këto id (detajet dhe "Progresi im"). */
export async function lexoArtikujtEKatalogut(idte: readonly string[]): Promise<Burimi[]> {
  if (idte.length === 0) return [];
  const { data, error } = await pyetja().in("id", idte.slice(0, 300));
  if (error) {
    if (paTabele(error)) return [];
    throw new Error(mesazhiIGabimit(error));
  }
  return neBurime(data);
}

/** Id-të e katalogut kanë parashtesë burimi; ato të burimeve të zgjedhura s'kanë pikë. */
export const eshteIdEKatalogut = (id: string): boolean => /^(ms|yt|fcc|ol)\./.test(id);
