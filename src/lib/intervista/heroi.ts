// "Dhoma" te Stërvitja (drejtimi A, Genti 30.11): intervistuesi të pret dhe thotë për çfarë pune pyet.
// I pastër (testet e node-it): gjatësinë e merr nga thirrësi (GJATESITE te tipet.ts).

/** Rreth 1.5 minuta për pyetje (pyetja, përgjigjja, reagimi); rrumbullakuar, kurrë nën 3. */
export function minutatERreth(pyetjeMaks: number): number {
  return Math.max(3, Math.round(pyetjeMaks * 1.5));
}

export function theniaEIntervistuesit(titulli: string | null): string {
  return `Sot të pyes për ${titulli ?? "punën që zgjedh ti"}.`;
}
