// Tekste të vogla që ndërtohen nga të dhënat. Pa asnjë import, që testet t'i provojnë.

/**
 * "Lloji · Organizata" te Profili. Kur emri i organizatës e përsërit llojin ("Qendra e Karrierës (demo)"),
 * mjafton organizata.
 */
export function etiketaELlogarise(lloji: string, organizata: string | null): string {
  const emri = organizata?.trim();
  if (!emri) return lloji;
  return emri.toLowerCase().startsWith(lloji.toLowerCase()) ? emri : `${lloji} · ${emri}`;
}

/**
 * Nga vjen shpallja, për kartën dhe detajet (B1: shpalljet e portaleve shfaqeshin si "Karriera").
 * `portalet` = emrat e portaleve (EMRI_I_PORTALIT te punet.ts).
 */
export function etiketaEBurimit(
  puna: { private: boolean; burimi: string; portali: string | null },
  portalet: Readonly<Record<string, string>>,
): string {
  if (puna.private) return "Vetëm ti e sheh · e shtove me link";
  if (puna.burimi === "portal") return (puna.portali && portalet[puna.portali]) || "Nga një portal";
  if (puna.burimi === "perdoruesi") return "Nga një punëdhënës në Karriera";
  return "Karriera";
}

/** Emri i rolit brenda një fjalie: vetëm shkronja e parë zvogëlohet ("asistent/e ose PR", jo "… pr"). */
export function neMesTeFjalise(emri: string): string {
  return emri.charAt(0).toLowerCase() + emri.slice(1);
}
