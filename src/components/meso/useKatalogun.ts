// Katalogu që shohin ekranet: burimet e zgjedhura me dorë (në app) + artikujt e meso_katalogu për aftësitë që
// duhen. Mysafiri, ose kur leximi dështon, sheh vetëm të zgjedhurat.
import { useCallback, useMemo } from "react";

import { KATALOGU } from "@/data/meso/katalogu";
import type { Katalogu } from "@/data/meso/tipet";
import { lexoKatalogunPerAftesite } from "@/lib/meso-katalogu";
import { useLeximin } from "@/lib/meso-leximi";
import {
  aftesiteEProfilit,
  bashkoBurimet,
  peshatEMungesave,
  type KontekstiIRenditjes,
  type PunaESynuar,
} from "@/lib/meso-logjika";
import { useProfiliDetajet } from "@/lib/profili-detajet";
import { kontekstiNgaProfili } from "@/lib/profili-kontekst";

export function useKatalogun(idte: readonly string[], uid: string, aktiv: boolean) {
  // Lista e id-ve si tekst: leximi përsëritet vetëm kur ndryshojnë aftësitë, jo në çdo vizatim.
  const celesi = [...new Set(idte)].sort().join(",");
  const lexo = useCallback(() => lexoKatalogunPerAftesite(celesi ? celesi.split(",") : []), [celesi]);
  const leximi = useLeximin(lexo, `${uid}:${celesi}`, aktiv && celesi !== "");
  const teSjella = leximi.teDhenat;
  const katalogu: Katalogu = useMemo(
    () => (teSjella ? { aftesite: KATALOGU.aftesite, burimet: bashkoBurimet(KATALOGU.burimet, teSjella) } : KATALOGU),
    [teSjella],
  );
  return { katalogu, leximi };
}

/**
 * Konteksti i renditjes: çka mungon te punët e synuara dhe çka thotë profili ("Na trego për veten") se e ke
 * (profili-kontekst.ts). Profili s'del nga telefoni: vetëm rendit listën.
 */
export function useKontekstinERenditjes(punet: readonly PunaESynuar[] | null, uid: string | null): KontekstiIRenditjes {
  const { profili } = useProfiliDetajet(uid);
  return useMemo(
    () => ({
      mungesat: peshatEMungesave(punet ?? [], KATALOGU.aftesite),
      teProfilit: aftesiteEProfilit(kontekstiNgaProfili(profili)?.aftesite ?? [], KATALOGU.aftesite),
    }),
    [punet, profili],
  );
}
