export function nentitulliCV(versionet: readonly { nota: number | null }[]): string {
  if (versionet.length === 0) return "Ngarko CV-në";
  const nota = versionet.find((v) => v.nota !== null)?.nota;
  return nota == null ? "Analizo CV-në" : `${nota}/100`;
}
