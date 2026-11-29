// dergo-njoftim: push nga serveri me Expo Push API (falas). Logjika dhe kontrata: dergimi.ts.
//
// Hyrja:  POST { "lloji": "ftese" | "mesazh" | "punet" | "afati" | "java", "user_ids": ["<uuid>", ...], "ftesa_id"?: "<uuid>" }
//         me header-in "x-njoftimet-sekreti: <NJOFTIMET_SEKRETI>". E thërrasin vetëm trigger-at dhe cron-i (pg_net).
//         punet / afati / java kanë kufirin javor (dergimi.ts, KUFIRI_JAVOR); ftese / mesazh jo. "punet" shkon me push
//         vetëm 1 herë në 7 ditë (KUFIRI_I_PUNEVE).
// Dalja:  { derguar, gabime, teHequr, grupe, mbiKufi }
//
// Sekretet (vetëm emrat): NJOFTIMET_SEKRETI (Edge Functions) = njoftimet_sekreti (Supabase Vault), e njëjta vlerë.
// Opsional: EXPO_ACCESS_TOKEN, vetëm nëse te projekti Expo ndizet "Enhanced Security for Push Notifications".
// Deploy: supabase functions deploy dergo-njoftim --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

import { copa, trajto } from "./dergimi.ts";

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
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

Deno.serve((req) => {
  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", celesiSekret(), { auth: { persistSession: false } });
  return trajto(req, {
    sekreti: Deno.env.get("NJOFTIMET_SEKRETI"),
    celesiExpo: Deno.env.get("EXPO_ACCESS_TOKEN") || undefined,
    fetchFn: fetch,
    async lexoTokenat(userIds) {
      const rreshtat: { token: string; user_id: string }[] = [];
      for (const pjesa of copa(userIds, 100)) {
        const { data, error } = await admin
          .from("pajisjet")
          .select("token, user_id")
          .in("user_id", pjesa)
          .eq("njoftimet_aktive", true);
        if (error) throw error;
        for (const r of data ?? []) {
          if (typeof r.token === "string" && typeof r.user_id === "string") rreshtat.push({ token: r.token, user_id: r.user_id });
        }
      }
      return rreshtat;
    },
    async numeroPushet(userIds, nga, llojet) {
      const numrat: Record<string, number> = {};
      for (const pjesa of copa(userIds, 100)) {
        const { data, error } = await admin
          .from("njoftimet_e_derguara")
          .select("user_id")
          .in("user_id", pjesa)
          .in("lloji", [...llojet])
          .gte("krijuar_me", nga.toISOString());
        if (error) throw error;
        for (const r of data ?? []) if (typeof r.user_id === "string") numrat[r.user_id] = (numrat[r.user_id] ?? 0) + 1;
      }
      return numrat;
    },
    async regjistroPushet(userIds, lloji) {
      for (const pjesa of copa(userIds, 500)) {
        const { error } = await admin.from("njoftimet_e_derguara").insert(pjesa.map((user_id) => ({ user_id, lloji })));
        if (error) throw error;
      }
    },
    async fshiTokenat(tokenat) {
      for (const pjesa of copa(tokenat, 100)) {
        const { error } = await admin.from("pajisjet").delete().in("token", pjesa);
        if (error) throw error;
      }
    },
  });
});
