// Karta e rrugës te menyja e intervistës (bordi 44): sa gati je për një punë, ndryshimi nga kontrolli i kaluar dhe
// hapi ku je, me të njëjtat lexime dhe rregull si te Sot. Pa "A jam gati?" për punën: null (s'shfaqet asnjë numër).
import { gatishmeriaEFundit, historiaEPunes, ndryshimiKundrejtParaprakut } from "@/lib/gati";
import { kaIntervistePerPune } from "@/lib/kreu-logjika";
import { lexoProgresinMeso, mesoPerPunen } from "@/lib/meso";

import { hapiINjeInterviste } from "./heroi";
import { intervistaEFunditPerPune } from "./klienti";

export type RrugaEPunes = { perqindja: number; ndryshimi: number | null; hapi: 2 | 3 | 4 };

export async function lexoRrugen(punaId: string): Promise<RrugaEPunes | null> {
  const [historia, intervista] = await Promise.all([historiaEPunes(punaId, 2), intervistaEFunditPerPune(punaId)]);
  const eFundit = historia[0];
  if (!eFundit) return null;
  const kaIntervista = kaIntervistePerPune(intervista, eFundit.burimi);
  // Mungesat dhe progresi te "Mëso" duhen vetëm pas një interviste (Mëso apo Gati).
  const [gatishmeria, progresi] = kaIntervista
    ? await Promise.all([gatishmeriaEFundit(punaId), lexoProgresinMeso().catch(() => new Map())])
    : [null, new Map()];
  // Pas një interviste pa rezultatin e plotë s'dihet a mungon diçka: më mirë pa kartë se një "Gati" i pambështetur.
  if (kaIntervista && !gatishmeria) return null;
  const mungesat = gatishmeria?.mungon ?? [];
  return {
    perqindja: eFundit.perqindja,
    ndryshimi: ndryshimiKundrejtParaprakut(historia, eFundit),
    hapi: hapiINjeInterviste({ kaIntervista, mungesa: mungesat.length, mesoGati: mesoPerPunen(mungesat, progresi).gati }),
  };
}
