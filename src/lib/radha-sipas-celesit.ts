// Një radhë për çdo çelës: punët me të njëjtin çelës kryhen njëra pas tjetrës, sipas rendit të thirrjes.
// Pa asnjë import, që testet ta provojnë.

export function krijoRadheSipasCelesit() {
  const fundi = new Map<string, Promise<unknown>>();
  return function neRadhe<T>(celesi: string, puna: () => Promise<T>): Promise<T> {
    const para = fundi.get(celesi) ?? Promise.resolve();
    // Dështimi i së parës s'e ndal të dytën; secili thirrës merr rezultatin e vet.
    const tani = para.catch(() => {}).then(puna);
    fundi.set(celesi, tani);
    tani
      .catch(() => {})
      .finally(() => {
        if (fundi.get(celesi) === tani) fundi.delete(celesi);
      });
    return tani;
  };
}
