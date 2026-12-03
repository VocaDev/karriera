// Të dhënat e kartës "Ti për këtë punë" te detajet e punës (Shkëndija, Genti 03.12): rezultati i plotë i "A jam gati?" për
// punën (para kësaj përdorej vetëm përqindja), ndryshimi nga kontrolli i kaluar dhe hapi ku je në rrugë, me të njëjtin
// rregull si te Kreu dhe menyja e intervistës. Pa kontroll për këtë punë: null (karta s'shfaqet, asnjë numër i shpikur).
import { gatishmeriaEFundit, historiaEPunes, ndryshimiKundrejtParaprakut, type Gatishmeria } from "@/lib/gati";
import { hapiINjeInterviste } from "@/lib/intervista/heroi";
import { intervistaEFunditPerPune } from "@/lib/intervista/klienti";
import { kaIntervistePerPune } from "@/lib/kreu-logjika";
import { lexoProgresinMeso, mesoPerPunen } from "@/lib/meso";

export type KartaEPunes = {
  rezultati: Gatishmeria;
  /** Pikë përqindjeje kundrejt kontrollit të kaluar, ose null kur s'ka të kaluar. */
  ndryshimi: number | null;
  /** 2 Intervista, 3 Mëso, 4 Gati (rruga e punës pas "A jam gati?"). */
  hapi: 2 | 3 | 4;
};

export async function lexoKartenEPunes(punaId: string): Promise<KartaEPunes | null> {
  const rezultati = await gatishmeriaEFundit(punaId);
  if (!rezultati) return null;
  // Historia dhe intervista janë shtesë: nëse s'lexohen, karta del pa "+N" dhe me hapin më të kujdesshëm.
  const [historia, intervista] = await Promise.all([
    historiaEPunes(punaId, 8).catch(() => []),
    intervistaEFunditPerPune(punaId).catch(() => null),
  ]);
  const kaIntervista = kaIntervistePerPune(intervista, rezultati.burimi);
  // Progresi i Mësos duhet vetëm pas një interviste dhe kur ka mungesa (Mëso apo Gati).
  const progresi = kaIntervista && rezultati.mungon.length > 0 ? await lexoProgresinMeso().catch(() => new Map()) : new Map();
  return {
    rezultati,
    ndryshimi: ndryshimiKundrejtParaprakut(historia, rezultati),
    hapi: hapiINjeInterviste({
      kaIntervista,
      mungesa: rezultati.mungon.length,
      mesoGati: mesoPerPunen(rezultati.mungon, progresi).gati,
    }),
  };
}
