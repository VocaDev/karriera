// Pjesët e analizës së CV-së që mund të mungojnë (09.12). `cv-review` bën disa kërkesa paralele; kur kontrolli i
// drejtshkrimit ose përmirësimet dështojnë edhe pas riprovimit, serveri e kthen analizën pa to dhe me
// `mungojne: ["gabimet" | "permiresimet"]`, në vend që ta rrëzojë gjithçka. Nota dhe komentet janë gjithmonë aty.
// I pastër, pa importe nga app-i: tests/cv-mungesat.test.mjs.

export type PjesaQeMungon = "gabimet" | "permiresimet";

const PJESET: readonly PjesaQeMungon[] = ["gabimet", "permiresimet"];

/** Lista e serverit, e kontrolluar: vetëm emrat e njohur, pa dyfishime. Çdo gjë tjetër → []. */
export function lexoMungesat(v: unknown): PjesaQeMungon[] {
  if (!Array.isArray(v)) return [];
  return PJESET.filter((p) => v.includes(p));
}

/** Shënimi i qetë nën notë; null kur analiza është e plotë. */
export function shenimiIMungesave(mungojne: readonly PjesaQeMungon[]): string | null {
  const gabimet = mungojne.includes("gabimet");
  const permiresimet = mungojne.includes("permiresimet");
  if (gabimet && permiresimet) {
    return "Sugjerimet s'u krijuan këtë herë. Nota dhe komentet janë të plota; analizoje përsëri më vonë për sugjerimet.";
  }
  if (gabimet) return "Kontrolli i drejtshkrimit s'u bë këtë herë. Analizoje përsëri më vonë për ta parë edhe atë.";
  if (permiresimet) return "Sugjerimet për rishkrim s'u krijuan këtë herë. Analizoje përsëri më vonë për t'i parë.";
  return null;
}
