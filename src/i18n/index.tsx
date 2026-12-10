// Gjuha e app-it: shqip derisa përdoruesi të zgjedhë vetë (Cilësimet ose çipi te mirëseardhja); zgjedhja ruhet në
// telefon. Gjuha e telefonit nuk ndiqet më (10.12): shumica e ekraneve janë ende vetëm shqip.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { gjuhaNgaZgjedhja, perkthe, type CelesiITekstit, type Gjuha } from "./tekstet";

export type { CelesiITekstit, Gjuha } from "./tekstet";

const CELESI = "karriera.gjuha-e-app";

type Konteksti = {
  gjuha: Gjuha;
  /** null = s'ka zgjedhur ende (shqip). */
  zgjedhja: Gjuha | null;
  vendos: (g: Gjuha | null) => void;
  t: (celesi: CelesiITekstit, vlerat?: Record<string, string | number>) => string;
};

const GjuhaContext = createContext<Konteksti | null>(null);

export function GjuhaProvider({ children }: { children: ReactNode }) {
  const [zgjedhja, setZgjedhja] = useState<Gjuha | null>(null);
  useEffect(() => {
    let aktiv = true;
    AsyncStorage.getItem(CELESI)
      .then((v) => {
        if (aktiv && (v === "sq" || v === "en")) setZgjedhja(v);
      })
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, []);
  const vendos = useCallback((g: Gjuha | null) => {
    setZgjedhja(g);
    (g ? AsyncStorage.setItem(CELESI, g) : AsyncStorage.removeItem(CELESI)).catch(() => {});
  }, []);
  const gjuha = gjuhaNgaZgjedhja(zgjedhja);
  const vlera = useMemo<Konteksti>(
    () => ({ gjuha, zgjedhja, vendos, t: (k, v) => perkthe(gjuha, k, v) }),
    [gjuha, zgjedhja, vendos],
  );
  return <GjuhaContext.Provider value={vlera}>{children}</GjuhaContext.Provider>;
}

/** `t("celesi")` në gjuhën e zgjedhur; jashtë Provider-it (teste) kthen shqipen. */
export function useGjuha(): Konteksti {
  const k = useContext(GjuhaContext);
  if (k) return k;
  return { gjuha: "sq", zgjedhja: null, vendos: () => {}, t: (c, v) => perkthe("sq", c, v) };
}
