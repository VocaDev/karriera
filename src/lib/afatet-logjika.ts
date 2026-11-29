// Kujtesat e afateve për punët e ruajtura (UX #5, 29.11): 3 ditë dhe 1 ditë para afatit, në 09:00, me kufi 2 njoftime
// në çdo 7 ditë (afati më i afërt ka përparësi). Teksti mban të dhënat e përdoruesit (puna, kompania, %), jo nxitje.
// I pastër: tests/afatet-logjika.test.mjs.

export type PunaMeAfat = { id: string; titulli: string; kompania: string; afati: string; perqindja: number | null };
export type KujtesaEAfatit = { id: string; puna_id: string; kur: Date; titulli: string; teksti: string };

export const KUFIRI_JAVOR = 2;
const ORA = 9;
const DITET_PARA = [1, 3] as const; // 1 ditë para ka përparësi kur kufiri s'lejon të dyja

const DITET_E_JAVES = ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"];
const MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];

/** "e martë, 3 dhjetor": data e lexueshme për njoftimet, jo "03.12". */
export function dataELexueshme(d: Date): string {
  return `${DITET_E_JAVES[d.getDay()]}, ${d.getDate()} ${MUAJT[d.getMonth()]}`;
}

function dataEAfatit(afati: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(afati);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function planiIKujtesave(punet: readonly PunaMeAfat[], tani: Date, kufiri = KUFIRI_JAVOR): KujtesaEAfatit[] {
  const kandidatet: (KujtesaEAfatit & { para: number })[] = [];
  for (const p of punet) {
    const afati = dataEAfatit(p.afati);
    if (!afati) continue;
    for (const para of DITET_PARA) {
      const kur = new Date(afati.getFullYear(), afati.getMonth(), afati.getDate() - para, ORA, 0, 0);
      if (kur.getTime() <= tani.getTime()) continue;
      const kur_ = para === 1 ? "nesër" : `pas ${para} ditësh, ${dataELexueshme(afati)}`;
      const gati =
        p.perqindja !== null ? `Je ${p.perqindja} % gati: shiko çka mund të mbyllësh sot.` : "Shiko sa je gati para se të aplikosh.";
      kandidatet.push({
        id: `afati-${p.id}-${para}`,
        puna_id: p.id,
        kur,
        para,
        titulli: `Afati për ${p.titulli} mbaron ${para === 1 ? "nesër" : `pas ${para} ditësh`}`,
        teksti: `${p.kompania ? `${p.titulli} (${p.kompania}) ` : `${p.titulli} `}mbaron ${kur_}. ${gati}`,
      });
    }
  }
  // Përparësia: më afër afatit (1 ditë para) dhe më herët; pastaj kufiri: ≤ `kufiri` në çdo dritare 7-ditore.
  kandidatet.sort((a, b) => a.para - b.para || a.kur.getTime() - b.kur.getTime());
  const zgjedhur: KujtesaEAfatit[] = [];
  const JAVA = 7 * 24 * 3600 * 1000;
  for (const k of kandidatet) {
    const neDritare = zgjedhur.filter((z) => Math.abs(z.kur.getTime() - k.kur.getTime()) < JAVA).length;
    if (neDritare >= kufiri) continue;
    const { para: _para, ...kujtesa } = k;
    void _para;
    zgjedhur.push(kujtesa);
  }
  return zgjedhur.sort((a, b) => a.kur.getTime() - b.kur.getTime());
}
