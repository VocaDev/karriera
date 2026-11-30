// fshi-llogarine: thirrësi fshin llogarinë e vet, me skedarët dhe të dhënat (Google Play e kërkon këtë brenda app-it).
//
// Hyrja:  POST { "konfirmo": "FSHIJE" } me JWT-në e përdoruesit (supabase.functions.invoke e dërgon vetë).
// Dalja:  200 { "fshire": true } · 400 pa konfirmim · 401 pa sesion · 403 llogari e mbrojtur · 405 · 500 { "error" }
//         · 503 kur mungon LLOGARI_TE_MBROJTURA
//
// Rregullat dhe testet: logjika.ts, fshi-llogarine.test.ts. Deploy me --no-verify-jwt, si funksionet e tjera:
// funksioni e verifikon vetë thirrësin me auth.getUser. Çelësi sekret përdoret vetëm këtu.
// Sekret i detyrueshëm LLOGARI_TE_MBROJTURA: email-a me presje (llogaritë demo), që s'fshihen dot. Pa të (ose bosh),
// funksioni kthen 503 dhe s'fshin asgjë.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

import { trajto, type Varesite } from "./logjika.ts";

const PA_SESION = { persistSession: false, autoRefreshToken: false } as const;

// Kopje e vogël e `celesi` te _shared/thirresi.ts (funksioni mbetet i pavarur nga _shared).
// Çelësat e rinj vijnë si JSON {"default": "..."}; çelësat e vjetër (anon / service_role) si tekst.
function celesi(emriIRi: string, emriIVjeter: string): string {
  const teRinjte = Deno.env.get(emriIRi);
  if (teRinjte) {
    try {
      const vlera = JSON.parse(teRinjte)?.default;
      if (typeof vlera === "string" && vlera) return vlera;
    } catch {
      // vazhdon te çelësi i vjetër
    }
  }
  const iVjetri = Deno.env.get(emriIVjeter);
  if (iVjetri) return iVjetri;
  throw new Error(`Mungon ${emriIRi} në Edge Functions.`);
}

function varesite(): Varesite {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  if (!url) throw new Error("Mungon SUPABASE_URL.");
  const publik = createClient(url, celesi("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), { auth: PA_SESION });
  const admin = createClient(url, celesi("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), { auth: PA_SESION });
  return {
    // getUser e pyet serverin e Auth-it: JWT-ja e skaduar ose e falsifikuar refuzohet.
    async kushEshte(jwt) {
      const { data, error } = await publik.auth.getUser(jwt);
      return error || !data.user ? null : { id: data.user.id, email: data.user.email ?? null };
    },
    async listo(bucket, dosja, kufiri) {
      const { data, error } = await admin.storage.from(bucket).list(dosja, { limit: kufiri });
      // "fotot" dhe "dokumentet" vijnë me migrimet e veta: ku s'ekzistojnë ende, s'ka çka të fshihet (jo gabim).
      if (error && (bucket === "fotot" || bucket === "dokumentet") && /not.?found/i.test(error.message ?? "")) return [];
      if (error) throw error;
      // Storage i kthen nëndosjet pa id.
      return (data ?? []).map((z) => ({ emri: z.name, dosje: z.id === null }));
    },
    async fshiSkedaret(bucket, rruget) {
      const { error } = await admin.storage.from(bucket).remove(rruget);
      if (error) throw error;
    },
    async fshiPerdoruesin(id) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
    },
    teMbrojtura: (Deno.env.get("LLOGARI_TE_MBROJTURA") ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
    // Pa id, email apo përmbajtje në log: vetëm ku dështoi.
    shenoGabimin(hapi) {
      console.error(`[fshi-llogarine] dështoi te: ${hapi}`);
    },
  };
}

Deno.serve(async (req) => {
  let v: Varesite;
  try {
    v = varesite();
  } catch {
    console.error("[fshi-llogarine] Konfigurimi i Supabase mungon.");
    return new Response(JSON.stringify({ error: "Shërbimi s'është konfiguruar ende." }), { status: 500 });
  }
  return trajto(req, v);
});
