// Gjuha e app-it: parazgjedhja nga telefoni (Intl, pa paketë të re), zgjedhja te Cilësimet ruhet në telefon.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { gjuhaNgaLokalja, perkthe, type CelesiITekstit, type Gjuha } from "./tekstet";

export type { CelesiITekstit, Gjuha } from "./tekstet";

const CELESI = "karriera.gjuha-e-app";

function gjuhaETelefonit(): Gjuha {
  try {
    return gjuhaNgaLokalja(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return "sq";
  }
}

type Konteksti = {
  gjuha: Gjuha;
  /** null = ndjek telefonin. */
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
  const gjuha = zgjedhja ?? gjuhaETelefonit();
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
