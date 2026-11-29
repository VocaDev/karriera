// meso-katalogu: mbush public.meso_katalogu me burime falas të sjella nga API-të dhe nga repo-t publike.
//
// Thirret nga pg_cron një herë në javë, nga një thirrje për burim (migrimi 20261129213000), jo nga app-i.
// Hyrja:  POST { "burimet"?: ["mslearn" | "freecodecamp" | "youtube"], "provo"?: true }
//         me header-in "x-meso-sekreti: <MESO_KATALOGU_SEKRETI>". "provo" = vetëm lexon dhe numëron, s'shkruan.
// Dalja:  { provo, raporti: { <burimi>: { lexuar, shkruar, fshire, kaloi?, gabimet[] } } }
//
// Sekretet (Edge Functions): MESO_KATALOGU_SEKRETI (i detyrueshëm), YOUTUBE_API_KEY (opsional: pa të, YouTube
// kapërcehet). Vault: meso_katalogu_sekreti = e njëjta vlerë si MESO_KATALOGU_SEKRETI (për cron-in).
//
// Kur një burim bie (API-ja e Microsoft-it pritet të hiqet), s'fshihet asgjë: rreshtat e fundit mbeten (ruajtja.ts).
// Përjashtim: YouTube s'lejon ruajtje mbi 30 ditë pa rifreskim; ato i fshin cron-i "meso-youtube-30-dite".
// OpenLearn s'lexohet nga funksioni (faqja i bllokon skriptet): janë linke të shënuara te migrimi, jo_komerciale.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.118.0";

import { rreshtatEFreeCodeCamp } from "./freecodecamp.ts";
import { rreshtatNgaKatalogu, URL_E_KATALOGUT } from "./mslearn.ts";
import { copat, mundTeFshihet } from "./ruajtja.ts";
import type { Rreshti } from "./tipet.ts";
import { bashkoVideot, GabimYouTube, kontrolloMeOEmbed, videotEKanalit, type Kanali } from "./youtube.ts";

const BURIMET = ["mslearn", "freecodecamp", "youtube"] as const;
type Burimi = (typeof BURIMET)[number];

const KOHA_E_LIDHJEVE_MS = 120_000; // pas kësaj s'nisin kontrolle të reja (Edge Function ka 150 s)
const OEMBED_NJEHERESH = 10;

type Raporti = { lexuar: number; shkruar: number; fshire: number; kaloi?: string; gabimet: string[] };
const raportiIRi = (): Raporti => ({ lexuar: 0, shkruar: 0, fshire: 0, gabimet: [] });

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

// Çelësat e rinj vijnë si JSON {"default": "..."}; çelësi i vjetër (service_role) si tekst.
function celesiSekret(): string {
  const teRinjte = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (teRinjte) {
    try {
      const v = JSON.parse(teRinjte)?.default;
      if (typeof v === "string" && v) return v;
    } catch {
      // vazhdon te çelësi i vjetër
    }
  }
  const vjeter = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!vjeter) throw new Error("Mungon çelësi sekret i Supabase.");
  return vjeter;
}

function teBarabarta(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let ndryshimi = 0;
  for (let i = 0; i < ea.length; i++) ndryshimi |= ea[i] ^ eb[i];
  return ndryshimi === 0;
}

async function numri(admin: SupabaseClient, burimi: Burimi): Promise<number> {
  const { count, error } = await admin.from("meso_katalogu").select("id", { count: "exact", head: true }).eq("burimi", burimi);
  if (error) throw new Error(`Numërimi: ${error.message}`);
  return count ?? 0;
}

/** Shton ose përditëson; pastaj, kur leximi doli i plotë, fshin ato që s'erdhën këtë herë. */
async function ruaj(
  admin: SupabaseClient,
  burimi: Burimi,
  rreshtat: Rreshti[],
  nisja: string,
  gabimeLeximi: number,
  raporti: Raporti,
): Promise<void> {
  const para = await numri(admin, burimi);
  for (const copa of copat(rreshtat, 200)) {
    const { error } = await admin.from("meso_katalogu").upsert(copa.map((r) => ({ ...r, perditesuar: nisja })));
    if (error) throw new Error(`Shkrimi: ${error.message}`);
    raporti.shkruar += copa.length;
  }
  if (!mundTeFshihet(rreshtat.length, para, gabimeLeximi)) return;
  const { count, error } = await admin
    .from("meso_katalogu")
    .delete({ count: "exact" })
    .eq("burimi", burimi)
    .lt("perditesuar", nisja);
  if (error) throw new Error(`Fshirja: ${error.message}`);
  raporti.fshire += count ?? 0;
}

async function ngaMicrosoft(): Promise<Rreshti[]> {
  const r = await fetch(URL_E_KATALOGUT, { signal: AbortSignal.timeout(90_000) });
  if (!r.ok) throw new Error(`Microsoft Learn Catalog API ${r.status}`);
  return rreshtatNgaKatalogu(await r.json());
}

async function lexoKanalet(admin: SupabaseClient): Promise<Kanali[]> {
  const { data, error } = await admin.from("meso_kanalet").select("id, lloji, emri, gjuha, aftesite, maks").eq("aktiv", true).order("id");
  if (error) throw new Error(`meso_kanalet: ${error.message}`);
  return (data ?? []) as Kanali[];
}

async function ngaYouTube(admin: SupabaseClient, celesi: string, provo: boolean, nisja: number, raporti: Raporti) {
  const kanalet = await lexoKanalet(admin);
  const teGjitha: Rreshti[] = [];
  for (const k of kanalet) {
    let gabimi: string | null = null;
    try {
      teGjitha.push(...(await videotEKanalit(fetch, k, celesi)));
    } catch (e) {
      gabimi = (e as Error).message.slice(0, 160);
      raporti.gabimet.push(`${k.id}: ${gabimi}`);
    }
    if (!provo) {
      const { error } = await admin.from("meso_kanalet").update({ kontrolluar_me: new Date(nisja).toISOString(), gabimi }).eq("id", k.id);
      if (error) raporti.gabimet.push(`${k.id}: ${error.message}`.slice(0, 160));
    }
    // Kuota ose çelësi: burimet tjera do të dështonin njësoj.
    if (gabimi && /quota|keyInvalid|API_KEY|forbidden|accessNotConfigured/i.test(gabimi)) break;
  }

  const videot = bashkoVideot(teGjitha);
  const teGjalla: Rreshti[] = [];
  const teVdekura: string[] = [];
  for (const copa of copat(videot, OEMBED_NJEHERESH)) {
    const pergjigjet = await Promise.all(
      copa.map((v) => (Date.now() - nisja > KOHA_E_LIDHJEVE_MS ? Promise.resolve("e-panjohur" as const) : kontrolloMeOEmbed(fetch, v.lidhja))),
    );
    pergjigjet.forEach((p, i) => {
      // "E panjohur" (429, 5xx, koha): playlistItems e tha publike, prandaj mbetet.
      if (p === "vdekur") teVdekura.push(copa[i].id);
      else teGjalla.push(copa[i]);
    });
  }
  return { rreshtat: teGjalla, teVdekura };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Vetëm POST." }, 405);

  const sekreti = Deno.env.get("MESO_KATALOGU_SEKRETI");
  if (!sekreti) return json({ error: "Mungon MESO_KATALOGU_SEKRETI." }, 500);
  if (!teBarabarta(req.headers.get("x-meso-sekreti") ?? "", sekreti)) return json({ error: "Jo i autorizuar." }, 401);

  let trupi: { burimet?: unknown; provo?: unknown } = {};
  try {
    trupi = await req.json();
  } catch {
    // trup bosh = të gjitha burimet
  }
  const teKerkuara = Array.isArray(trupi.burimet) ? trupi.burimet : BURIMET;
  const burimet = BURIMET.filter((b) => teKerkuara.includes(b));
  const provo = trupi.provo === true;

  const url = Deno.env.get("SUPABASE_URL");
  if (!url) return json({ error: "Mungon SUPABASE_URL." }, 500);
  const admin = createClient(url, celesiSekret(), { auth: { persistSession: false } });

  const nisja = Date.now();
  const nisjaIso = new Date(nisja).toISOString();
  const raporti: Partial<Record<Burimi, Raporti>> = {};

  for (const burimi of burimet) {
    const r = raportiIRi();
    raporti[burimi] = r;
    try {
      if (burimi === "mslearn") {
        const rreshtat = await ngaMicrosoft();
        r.lexuar = rreshtat.length;
        if (!provo) await ruaj(admin, burimi, rreshtat, nisjaIso, 0, r);
      } else if (burimi === "freecodecamp") {
        const { rreshtat, gabimet } = await rreshtatEFreeCodeCamp(fetch, nisja + KOHA_E_LIDHJEVE_MS);
        r.lexuar = rreshtat.length;
        r.gabimet.push(...gabimet.slice(0, 10));
        if (!provo) await ruaj(admin, burimi, rreshtat, nisjaIso, gabimet.length, r);
      } else {
        const celesi = Deno.env.get("YOUTUBE_API_KEY");
        if (!celesi) {
          r.kaloi = "Mungon YOUTUBE_API_KEY: YouTube u kapërcye.";
          continue;
        }
        const { rreshtat, teVdekura } = await ngaYouTube(admin, celesi, provo, nisja, r);
        r.lexuar = rreshtat.length;
        if (!provo) {
          await ruaj(admin, burimi, rreshtat, nisjaIso, r.gabimet.length, r);
          for (const copa of copat(teVdekura, 100)) {
            const { count, error } = await admin.from("meso_katalogu").delete({ count: "exact" }).in("id", copa);
            if (error) throw new Error(`Fshirja e linkeve të vdekura: ${error.message}`);
            r.fshire += count ?? 0;
          }
        }
        r.gabimet = r.gabimet.slice(0, 10);
      }
    } catch (e) {
      const mesazhi = e instanceof GabimYouTube || e instanceof Error ? e.message : "gabim i panjohur";
      r.gabimet.push(mesazhi.slice(0, 200));
    }
    console.log(`[meso-katalogu] ${burimi}: ${r.lexuar} lexuar, ${r.shkruar} shkruar, ${r.fshire} fshirë, ${r.gabimet.length} gabime`);
  }

  return json({ provo, raporti });
});
