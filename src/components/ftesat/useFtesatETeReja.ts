// Numri i ftesave / mesazheve të reja për kërkuesin (numri_i_ftesave_te_reja, src/lib/ftesat.ts): një numër i vetëm për
// gjithë app-in (butoni i bisedave te Kreu dhe Punët, rreshti te Profili, shenja e tab-it Profili). Lexohet kur një ekran
// merr fokus dhe kur app-i rikthehet; 0 = shenja s'shfaqet. Mysafiri: gjithmonë 0 (s'ka ftesa pa llogari).
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { numriIFtesaveTeReja } from "@/lib/ftesat";
import { useSesioni } from "@/lib/sesioni";

let numri = 0;
const degjuesit = new Set<(n: number) => void>();

function vendos(n: number) {
  numri = n;
  degjuesit.forEach((d) => d(n));
}

export function rifreskoFtesatETeReja(): void {
  numriIFtesaveTeReja()
    .then(vendos)
    .catch(() => {}); // pa internet: mbetet numri i fundit
}

export function useFtesatETeReja(): number {
  const { mysafir, profili } = useSesioni();
  const kerkues = !mysafir && profili?.lloji === "kerkues";
  const [n, setN] = useState(numri);
  useEffect(() => {
    degjuesit.add(setN);
    return () => {
      degjuesit.delete(setN);
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (kerkues) rifreskoFtesatETeReja();
    }, [kerkues]),
  );
  useEffect(() => {
    if (!kerkues) return;
    const a = AppState.addEventListener("change", (s) => {
      if (s === "active") rifreskoFtesatETeReja();
    });
    return () => a.remove();
  }, [kerkues]);
  return kerkues ? n : 0;
}
