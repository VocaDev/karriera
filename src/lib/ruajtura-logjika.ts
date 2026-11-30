export function krijoGjendjenERuajtjes() {
  let ora = 0;
  let leximiIFundit = 0;
  let ndryshimi = 0;
  let konfirmuar = new Set<string>();
  const ndryshuar = new Map<string, number>();
  const nePritje = new Map<string, { versioni: number; ruaje: boolean }>();
  const degjuesit = new Set<() => void>();
  let pamja = { ids: new Set<string>(), nePritje: new Set<string>(), ndryshimi };

  function publiko() {
    const ids = new Set(konfirmuar);
    for (const [id, shkrimi] of nePritje) {
      if (shkrimi.ruaje) ids.add(id);
      else ids.delete(id);
    }
    pamja = { ids, nePritje: new Set(nePritje.keys()), ndryshimi };
    degjuesit.forEach((d) => d());
  }

  return {
    gjendja: () => pamja,
    degjo(d: () => void) {
      degjuesit.add(d);
      return () => { degjuesit.delete(d); };
    },
    filloLeximin: () => ++ora,
    mbaroLeximin(leximi: number, ids: Set<string>) {
      if (leximi < leximiIFundit) return pamja.ids;
      leximiIFundit = leximi;
      for (const [id, kur] of ndryshuar) {
        if (kur <= leximi && !nePritje.has(id)) continue;
        if (konfirmuar.has(id)) ids.add(id);
        else ids.delete(id);
      }
      konfirmuar = ids;
      publiko();
      return pamja.ids;
    },
    filloShkrimin(id: string, ruaje: boolean) {
      const versioni = ++ora;
      ndryshuar.set(id, versioni);
      nePritje.set(id, { versioni, ruaje });
      publiko();
      return versioni;
    },
    mbaroShkrimin(id: string, versioni: number, ruaje: boolean, sukses: boolean) {
      if (sukses) {
        if (ruaje) konfirmuar.add(id);
        else konfirmuar.delete(id);
      }
      ndryshuar.set(id, ++ora);
      const aktual = nePritje.get(id)?.versioni === versioni;
      if (aktual) {
        nePritje.delete(id);
        ndryshimi++;
      }
      publiko();
      return aktual;
    },
  };
}
