// Numri i njoftimeve të palexuara (zilja te Kreu dhe Punët): një numër për gjithë app-in. Lexohet kur një ekran merr
// fokus, kur app-i rikthehet dhe kur serveri shton një njoftim të ri (Realtime, nëse tabela është në publikim; përndryshe
// mjaftojnë fokusi dhe rikthimi). Vetëm kërkuesi me llogari; mysafiri dhe punëdhënësi: 0.
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { emriUnikIKanalit } from "@/lib/kanalet";
import { numriIPalexuarave } from "@/lib/njoftimet";
import { useSesioni } from "@/lib/sesioni";
import { supabase } from "@/lib/supabase";

let numri = 0;
const degjuesit = new Set<(n: number) => void>();

function vendos(n: number) {
  numri = n;
  degjuesit.forEach((d) => d(n));
}

export function rifreskoNjoftimetEPalexuara(): void {
  numriIPalexuarave()
    .then(vendos)
    .catch(() => {}); // pa internet: mbetet numri i fundit
}

/** Pas "Shëno të gjitha si të lexuara": shenja zhduket menjëherë, pa pritur serverin. */
export function zeroNjoftimetEPalexuara(): void {
  vendos(0);
}

export function useNjoftimetEPalexuara(): number {
  const { mysafir, profili, sesioni } = useSesioni();
  const kerkues = !mysafir && profili?.lloji === "kerkues";
  const uid = sesioni?.user.id ?? null;
  const [n, setN] = useState(numri);
  useEffect(() => {
    degjuesit.add(setN);
    return () => {
      degjuesit.delete(setN);
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (kerkues) rifreskoNjoftimetEPalexuara();
    }, [kerkues]),
  );
  useEffect(() => {
    if (!kerkues) return;
    const a = AppState.addEventListener("change", (s) => {
      if (s === "active") rifreskoNjoftimetEPalexuara();
    });
    return () => a.remove();
  }, [kerkues]);
  // Realtime: një njoftim i ri rifreskon numrin. I lirë: një kanal për ekran, i filtruar te rreshtat e mi.
  useEffect(() => {
    if (!kerkues || !uid) return;
    const kanali = supabase
      .channel(emriUnikIKanalit("njoftimet"))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "njoftimet", filter: `user_id=eq.${uid}` }, () =>
        rifreskoNjoftimetEPalexuara(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(kanali);
    };
  }, [kerkues, uid]);
  return kerkues ? n : 0;
}
