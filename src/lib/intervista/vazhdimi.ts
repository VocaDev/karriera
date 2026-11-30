// "Vazhdo intervistën e fundit" apo "Fillo një të re" (Genti, 30.11; bordi 34b). I pastër, pa importe:
// tests/intervista-vazhdimi.test.mjs.
//
// Intervista e pambaruar = gjendja "aktive" (cikli i tabelës: aktive → mbaroi → po_vleresohet → perfunduar), pyetja e
// fundit pa përgjigje (aty vazhdon ekrani i intervistës, seancaNgaDB) dhe të paktën një përgjigje e dhënë: pa asnjë
// përgjigje s'ka çka të vazhdohet, ndaj nis një e re si zakonisht pa pyetur.

export type IntervistaPerVazhdim = {
  id: string;
  gjendja: string;
  gjuha: string;
  gjatesia: string;
  krijuar_me: string;
};

export type KthesaPerVazhdim = { nr: number; lloji: string; pergjigja: string | null };

export type IntervistaEPambaruar = {
  id: string;
  gjuha: string;
  gjatesia: string;
  krijuarMe: string;
  /** Sa pyetje janë përgjigjur (edhe vazhdimet). */
  pergjigjur: number;
  /** Pyetja kryesore ku vazhdon (1, 2, 3…; pyetjet vazhduese s'e rrisin). */
  pyetjaNr: number;
};

export function intervistaPerTeVazhduar(
  intervista: IntervistaPerVazhdim | null,
  kthesat: readonly KthesaPerVazhdim[],
): IntervistaEPambaruar | null {
  if (!intervista || intervista.gjendja !== "aktive" || kthesat.length === 0) return null;
  const renditura = [...kthesat].sort((a, b) => a.nr - b.nr);
  const eFundit = renditura[renditura.length - 1];
  if (eFundit.pergjigja !== null) return null; // pa pyetje që pret: ekrani s'do kishte ku të vazhdonte
  const pergjigjur = renditura.filter((k) => k.pergjigja !== null).length;
  if (pergjigjur === 0) return null;
  const pyetjaNr = Math.max(1, renditura.filter((k) => k.lloji === "pyetje").length);
  return {
    id: intervista.id,
    gjuha: intervista.gjuha,
    gjatesia: intervista.gjatesia,
    krijuarMe: intervista.krijuar_me,
    pergjigjur,
    pyetjaNr,
  };
}
