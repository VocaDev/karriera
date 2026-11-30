// Kesh-i i rezultateve të AI-së që s'varen nga përdoruesi (30.11, buxheti): i njëjti link shpalljeje → i njëjti
// rezultat i lexo-linkun për 7 ditë, pa e hapur faqen sërish dhe pa AI. Tabela public.ai_kesh (migrimi
// 20261130100000_buxheti_ai.sql) s'ka asnjë policy për app-in: e lexon dhe e shkruan vetëm serveri (çelësi sekret).
//
// Çka ruhet: vetëm përgjigjja që i kthehet app-it (titulli, kompania, qyteti, përshkrimi me fjalët tona, kërkesat,
// aftësitë): asnjë tekst i plotë i faqes, asnjë përdorues. Çelësi është hash-i SHA-256 i llojit + linkut + rolit.

export const KESHI_DITE = 7;

// deno-lint-ignore no-explicit-any
type Klienti = { from: (tabela: string) => any };

export async function celesiIKeshit(lloji: string, ...pjeset: (string | null | undefined)[]): Promise<string> {
  const teksti = [lloji, ...pjeset.map((p) => p ?? "")].join("\u0000");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teksti));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Vlera e ruajtur, nëse është më e re se KESHI_DITE; përndryshe null (edhe kur tabela mungon). */
export async function lexoNgaKeshi(admin: Klienti, celesi: string, tani = new Date()): Promise<Record<string, unknown> | null> {
  const nga = new Date(tani.getTime() - KESHI_DITE * 24 * 60 * 60 * 1000).toISOString();
  try {
    const { data, error } = await admin.from("ai_kesh").select("vlera").eq("celesi", celesi).gte("krijuar_me", nga).maybeSingle();
    if (error || !data || typeof data.vlera !== "object" || data.vlera === null) return null;
    return data.vlera as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Ruan vlerën; s'hedh kurrë gabim (kesh-i është shtesë). */
export async function ruajNeKesh(admin: Klienti, celesi: string, lloji: string, vlera: Record<string, unknown>): Promise<void> {
  try {
    await admin
      .from("ai_kesh")
      .upsert({ celesi, lloji, vlera, krijuar_me: new Date().toISOString() }, { onConflict: "celesi" });
  } catch {
    // pa kesh herën tjetër
  }
}
