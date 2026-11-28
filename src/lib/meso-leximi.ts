// Leximi i të dhënave të Mëso-s për ekranet: rilexon kur ekrani kthehet në fokus dhe kur kthehet interneti,
// ka ruajtës kohe dhe mban të dhënat e fundit në memorie kur një rilexim dështon.
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";

export type Leximi<T> = {
  /** null derisa të vijë leximi i parë. */
  teDhenat: T | null;
  /** Gabimi i leximit të fundit; `teDhenat` mund të jenë ende ato të mëparshmet. */
  gabimi: unknown;
  /** true vetëm sa zgjat një tërheqje poshtë (RefreshControl). */
  rifreskon: boolean;
  rifresko: () => void;
  /** Ndryshim lokal (p.sh. shenja që sapo u ruajt), pa pritur rileximin. */
  vendos: (ndryshimi: (para: T) => T) => void;
};

/**
 * `lexo` duhet të jetë i qëndrueshëm (funksion jashtë komponentit ose useCallback). `aktiv` false = mos lexo
 * (mysafiri). `celesi` ndryshon me llogarinë: të dhënat e një llogarie s'i shfaqen tjetrës.
 */
export function useLeximin<T>(lexo: () => Promise<T>, celesi: string, aktiv: boolean): Leximi<T> {
  const [gjendja, setGjendja] = useState<{ celesi: string; teDhenat: T | null; gabimi: unknown }>({ celesi, teDhenat: null, gabimi: null });
  const [rifreskon, setRifreskon] = useState(false);
  // Vetëm përgjigjja e kërkesës më të re pranohet.
  const radha = useRef(0);

  const ngarko = useCallback(() => {
    if (!aktiv) return Promise.resolve();
    const nr = ++radha.current;
    return meKohe(lexo(), KOHA_E_LEXIMIT).then(
      (teDhenat) => {
        if (nr === radha.current) setGjendja({ celesi, teDhenat, gabimi: null });
      },
      (gabimi: unknown) => {
        if (nr !== radha.current) return;
        setGjendja((p) => ({ celesi, teDhenat: p.celesi === celesi ? p.teDhenat : null, gabimi }));
      },
    );
  }, [lexo, celesi, aktiv]);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  useRrjeti(() => {
    ngarko();
  });

  const rifresko = useCallback(() => {
    setRifreskon(true);
    ngarko().finally(() => setRifreskon(false));
  }, [ngarko]);

  const vendos = useCallback(
    (ndryshimi: (para: T) => T) => {
      // Një lexim që ishte nisur para këtij ndryshimi s'duhet ta mbishkruajë.
      radha.current += 1;
      setGjendja((p) => (p.celesi === celesi && p.teDhenat !== null ? { ...p, teDhenat: ndryshimi(p.teDhenat), gabimi: null } : p));
    },
    [celesi],
  );

  const iImi = gjendja.celesi === celesi;
  return { teDhenat: iImi ? gjendja.teDhenat : null, gabimi: iImi ? gjendja.gabimi : null, rifreskon, rifresko, vendos };
}
