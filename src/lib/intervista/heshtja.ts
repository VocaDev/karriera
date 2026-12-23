// Heshtja në regjistrim (bug-u i emulatorit: mikrofoni s'dha zë dhe çdo përgjigje u bë "Thank you."). I pastër, pa
// importe: testet e node-it e lexojnë drejtpërdrejt (tests/intervista-heshtja.test.mjs).

/** Mesazhi kur s'u dëgjua asgjë: nga serveri (`kodi: "pa_ze"`) ose nga matja këtu para dërgimit. */
export const MESAZHI_PA_ZE = "S'të dëgjova mirë. Fol pak më afër mikrofonit dhe provo sërish";

/**
 * Nën këtë RMS (0–1, rreth −40 dBFS) regjistrimi është praktikisht heshtje: zhurmë dhome ose mikrofon pa sinjal. Zëri
 * i folur zakonisht kalon 0,05 edhe larg telefonit.
 */
export const PRAGU_I_HESHTJES = 0.01;

/** RMS-ja e një cope PCM int16 (çdo e katërta mostër mjafton për matjen). */
export function rmsEPcm(m: Int16Array): number {
  let s = 0;
  let n = 0;
  for (let i = 0; i < m.length; i += 4) {
    s += (m[i] / 32768) ** 2;
    n++;
  }
  return Math.sqrt(s / Math.max(1, n));
}

/** `maja` = RMS-ja më e lartë gjatë regjistrimit; null = s'u mat (p.sh. web): s'paralajmërojmë. */
export function eshteHeshtje(maja: number | null): boolean {
  return maja !== null && maja < PRAGU_I_HESHTJES;
}

// ---------- Kur mikrofoni s'jep zë: mesazh që thotë çka të kontrollohet, jo "S'të dëgjova" pa fund (30.11) ----------

/** Çka kontrollohet në telefon kur mikrofoni ndalet ose s'jep zë (në iPhone-in e Gentit e zgjidhën këto cilësime). */
export const KONTROLLI_I_MIKROFONIT =
  "Kontrollo: Bluetooth-in (kufje, orë, makinë), lejen e mikrofonit te Cilësimet dhe, në iPhone, Sound Recognition te Accessibility";

/**
 * Regjistrimi u ndërpre: skedari ka shumë më pak zë se sa zgjati regjistrimi (mikrofoni u ndal në mes, p.sh. kur
 * ndërrohet rruga e audios). `sekondatESkedarit` null = s'dihet: s'gjykojmë.
 */
export function uNderpre(sekondatNgaOra: number, sekondatESkedarit: number | null): boolean {
  if (sekondatESkedarit === null || !Number.isFinite(sekondatESkedarit) || !Number.isFinite(sekondatNgaOra)) return false;
  return sekondatNgaOra >= 1.5 && sekondatESkedarit < sekondatNgaOra * 0.5;
}

export function mesazhiINderprerjes(sekondatESkedarit: number): string {
  const s = Math.max(0, sekondatESkedarit).toFixed(1).replace(".", ",");
  return `Mikrofoni u ndal pas ${s} s, ndaj përgjigjja s'u dërgua. ${KONTROLLI_I_MIKROFONIT}, pastaj provo sërish ose kalo te Shkruaj.`;
}

/** Si mbaroi një përgjigje me zë, për numëruesin e "pa zë" me radhë. */
export type FundiIPergjigjesMeZe = "u_degjua" | "pa_ze" | "nderprere" | "shume_shkurt";

/**
 * Numëruesi i përgjigjeve me radhë pa zë të përdorshëm. "pa_ze" (serveri) dhe "nderprere" (mikrofoni u ndal në mes)
 * numërohen njësoj: të dyja janë mikrofon që s'dha zë. "u_degjua" e kthen në 0. "shume_shkurt" (prekje aksidentale,
 * nën 0,5 s) s'e prek: s'thotë asgjë për mikrofonin.
 */
export function paZeRadhaziPas(radhazi: number, fundi: FundiIPergjigjesMeZe): number {
  switch (fundi) {
    case "u_degjua":
      return 0;
    case "pa_ze":
    case "nderprere":
      return radhazi + 1;
    case "shume_shkurt":
      return radhazi;
  }
}

/** Mesazhi pas `radhazi` përgjigjeve me radhë pa zë: e para e shkurtër, që nga e dyta thuhet çka të kontrollohet. */
export function mesazhiPaZe(radhazi: number): string {
  if (radhazi < 2) return `${MESAZHI_PA_ZE}.`;
  return `Përsëri s'të dëgjova. ${KONTROLLI_I_MIKROFONIT}. Ose kalo te Shkruaj.`;
}
