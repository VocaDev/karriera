// Klienti i Supabase për app-in. Përdor vetëm URL-në dhe çelësin publik (publishable).
// Çelësat sekretë (AI, service role) jetojnë vetëm në Edge Functions, kurrë këtu.
import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { getNetworkStateAsync } from "expo-network";
import { AppState, Platform } from "react-native";

import { meKufiPaInternet, meNjeRiprovim } from "@/lib/kerkesat-rrjeti";
import { PA_INTERNET_SHKURT } from "@/lib/mesazhet";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Mungon EXPO_PUBLIC_SUPABASE_URL ose EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY në .env",
  );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  // Riprovimet e librarisë zgjasin 7 sekonda pa internet; tonat një çast (src/lib/kerkesat-rrjeti.ts).
  db: { retry: false },
  global: { fetch: meNjeRiprovim((hyrja, opsionet) => fetch(hyrja, opsionet)) },
});

// Çdo lexim pyet së pari për sesionin. Me kod të skaduar dhe pa internet libraria e provon rifreskimin deri në 30
// sekonda; këtu e merr vesh menjëherë që s'ka internet. Sesioni s'preket: rifreskohet vetë kur kthehet lidhja.
const merrSesionin = supabase.auth.getSession.bind(supabase.auth);
supabase.auth.getSession = () =>
  meKufiPaInternet(merrSesionin(), getNetworkStateAsync, () => new Error(PA_INTERNET_SHKURT));

// Rifresko sesionin vetëm kur app-i është në plan të parë.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
