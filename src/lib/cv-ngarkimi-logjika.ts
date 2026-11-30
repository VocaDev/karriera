/** Riprovimi pas një afati pret të njëjtin shkrim derisa të mbarojë. */
export function ngarkimiNjeHere<T>(radha: Map<string, Promise<T>>, celesi: string, nis: () => Promise<T>): Promise<T> {
  const nePritje = radha.get(celesi);
  if (nePritje) return nePritje;
  const premtimi = nis().finally(() => radha.delete(celesi));
  radha.set(celesi, premtimi);
  return premtimi;
}
