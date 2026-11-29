// "E mbarova" mbyll ciklin (UX #10, 29.11): fjalia e lavdërimit me numrat e vërtetë dhe a u krye hapi Mëso i punës.
// I pastër: s'importon vlera (testet e node-it); katalogun dhe llogaritjen e hapit i jep thirrësi.
// Testet: tests/meso-bravo.test.mjs.
import type { Katalogu, Burimi } from "../data/meso/tipet";

type Progresi = ReadonlyMap<string, string>;

/**
 * Sa burime ka aftësia kryesore e këtij burimi, dhe sa prej tyre janë mbaruar (përfshirë këtë). Null kur aftësia s'gjendet.
 */
export function numratEAftesise(
  burimi: Pick<Burimi, "id" | "aftesite">,
  katalogu: Katalogu,
  progresi: Progresi,
): { emri: string; mbaruar: number; gjithsej: number } | null {
  const id = burimi.aftesite[0];
  const aftesia = katalogu.aftesite.find((a) => a.id === id);
  if (!aftesia) return null;
  const teAftesise = katalogu.burimet.filter((b) => b.aftesite.includes(id));
  const mbaruar = teAftesise.filter((b) => b.id === burimi.id || progresi.get(b.id) === "mbaruar").length;
  return { emri: aftesia.emri, mbaruar, gjithsej: teAftesise.length };
}

/** "Bravo. 1 nga 3 për Excel." · një aftësi me një burim: "Bravo. E mbarove Excel." · pa aftësi: "Bravo. E mbarove." */
export function fjaliaEBravos(n: { emri: string; mbaruar: number; gjithsej: number } | null): string {
  if (!n) return "Bravo. E mbarove.";
  if (n.gjithsej <= 1) return `Bravo. E mbarove ${n.emri}.`;
  return `Bravo. ${Math.min(n.mbaruar, n.gjithsej)} nga ${n.gjithsej} për ${n.emri}.`;
}

/** Hapi Mëso i punës u krye pikërisht tani: s'ishte gati para këtij "E mbarova" dhe është gati pas tij. */
export function hapiUKryeTani(ishteGati: boolean, eshteGati: boolean): boolean {
  return !ishteGati && eshteGati;
}
