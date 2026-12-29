// mireseardhja: email-i i mirëseardhjes, një herë për llogari, vetëm te adresa e vetë thirrësit.
//
// Hyrja:  POST {} me JWT-në e përdoruesit (app-i e thërret pas regjistrimit: dergoMireseardhjen te src/lib/hyrja.ts).
// Dalja:  { derguar: true } ose { derguar: false, arsyeja }. App-i s'e pret përgjigjen.
// Sekreti (e vendos Genti te Supabase): GMAIL_APP_PASSWORD, "App password" i karriera.app@gmail.com.
// Porta 465: Edge Functions i bllokojnë 25 dhe 587. Rregullat dhe testet: logjika.ts, mireseardhja.test.ts.
// Deploy me --no-verify-jwt, si funksionet e tjera: thirrësi verifikohet këtu me auth.getUser.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";
import nodemailer from "npm:nodemailer@10.6.7";

import { CORS_HEADERS, json } from "../_shared/thirresi.ts";
import { trajto, type Varesite } from "./logjika.ts";

const DERGUESI = "karriera.app@gmail.com";
const SHENJA = "mireseardhja_derguar";

function celesi(emriIRi: string, emriIVjeter: string): string {
  try {
    const v = JSON.parse(Deno.env.get(emriIRi) ?? "")?.default;
    if (typeof v === "string" && v) return v;
  } catch {
    // vazhdon te çelësi i vjetër
  }
  const iVjetri = Deno.env.get(emriIVjeter);
  if (iVjetri) return iVjetri;
  throw new Error(`Mungon ${emriIRi} në Edge Functions.`);
}

function varesite(): Varesite {
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const auth = { persistSession: false, autoRefreshToken: false };
  const admin = createClient(url, celesi("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), { auth });
  return {
    async kush(jwt) {
      const { data, error } = await admin.auth.getUser(jwt);
      if (error || !data.user) return null;
      const u = data.user;
      const { data: p, error: g } = await admin.from("profiles").select("lloji").eq("id", u.id).maybeSingle();
      if (g) throw g;
      return {
        id: u.id,
        email: u.email ?? null,
        krijuarMe: u.created_at,
        emri: u.user_metadata?.emri ?? u.user_metadata?.full_name, // full_name: llogaria me Google
        organizata: u.user_metadata?.organizata,
        lloji: p?.lloji === "kerkues" || p?.lloji === "punedhenes" ? p.lloji : null,
        derguar: !!u.app_metadata?.[SHENJA],
      };
    },
    async llogariTeReja(ngaKur) {
      const { count, error } = await admin.from("profiles").select("id", { count: "exact", head: true }).gte("krijuar_me", ngaKur);
      if (error) throw error;
      return count ?? 0;
    },
    async sheno(id, derguar) {
      const { error } = await admin.auth.admin.updateUserById(id, { app_metadata: { [SHENJA]: derguar } });
      if (error) throw error;
    },
    async dergo(te, e) {
      if (!Deno.env.get("GMAIL_APP_PASSWORD")) throw new Error("Mungon GMAIL_APP_PASSWORD.");
      const posta = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: DERGUESI, pass: Deno.env.get("GMAIL_APP_PASSWORD")?.replace(/\s+/g, "") },
        connectionTimeout: 10_000,
        socketTimeout: 20_000,
      });
      await posta.sendMail({
        from: { name: "Karriera", address: DERGUESI },
        to: te,
        subject: e.subjekti,
        text: e.teksti,
        html: e.html,
      });
    },
    tani: () => Date.now(),
    // Pa email, emër apo id në log.
    shenoGabimin: (hapi) => console.error(`[mireseardhja] dështoi te: ${hapi}`),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
  try {
    const p = await trajto(req.method, req.headers.get("Authorization"), varesite());
    return json(p.trupi, p.status);
  } catch {
    console.error("[mireseardhja] konfigurimi mungon");
    return json({ derguar: false, arsyeja: "konfigurimi" }, 500);
  }
});
