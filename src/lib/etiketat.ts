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

/** Emri i rolit brenda një fjalie: vetëm shkronja e parë zvogëlohet ("asistent/e ose PR", jo "… pr"). */
export function neMesTeFjalise(emri: string): string {
  return emri.charAt(0).toLowerCase() + emri.slice(1);
}
