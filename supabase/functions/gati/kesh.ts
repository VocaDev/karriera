// Kesh-i i "A jam gati?" (30.11, buxheti): e njëjta CV + e njëjta punë brenda 24 orëve → rezultati i ruajtur, pa AI dhe
// pa e harxhuar kufirin ditor. CV-të s'ndryshohen kurrë në vend (çdo version është rresht i ri te cvs), ndaj cv_id i
// njëjtë do të thotë saktësisht e njëjta CV. Leximi bëhet me klientin e përdoruesit: RLS-i kthen vetëm rreshtat e tij.

export const KESHI_ORE = 24;

/** Klienti minimal që duhet (Supabase ose një i rremë në teste). */
// deno-lint-ignore no-explicit-any
type Klienti = { from: (tabela: string) => any };

export async function gatiNgaKeshi(
  klienti: Klienti,
  opts: { punaId: string; cvId: string; fushat: string; tani?: Date },
): Promise<Record<string, unknown> | null> {
  const nga = new Date((opts.tani ?? new Date()).getTime() - KESHI_ORE * 60 * 60 * 1000).toISOString();
  try {
    const { data, error } = await klienti
      .from("gatishmeria")
      .select(opts.fushat)
      .eq("puna_id", opts.punaId)
      .eq("cv_id", opts.cvId)
      .eq("burimi", "cv")
      .gte("krijuar_me", nga)
      .order("krijuar_me", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data || typeof data !== "object") return null;
    return data as Record<string, unknown>;
  } catch {
    return null; // pa kesh: llogaritet si zakonisht
  }
}
