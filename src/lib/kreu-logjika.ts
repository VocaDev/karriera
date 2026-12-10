// Kreu që hapet te ti (UX #1, 29.11): përshëndetja, ndryshimi i javës dhe "që herën e fundit". I pastër (testet e
// node-it: tests/kreu-logjika.test.mjs). Vetëm të dhëna të vërteta: kur s'ka bazë krahasimi, s'themi asgjë.

/** "Mirëmëngjes" deri në 11, "Mirëdita" deri në 18, pastaj "Mirëmbrëma". */
export function pershendetja(ora: number): string {
  if (ora >= 4 && ora < 11) return "Mirëmëngjes";
  if (ora >= 11 && ora < 18) return "Mirëdita";
  return "Mirëmbrëma";
}

type Pike = { perqindja: number; krijuar_me: string };

function eHenaEJaves(sot: Date): Date {
  const d = new Date(sot.getFullYear(), sot.getMonth(), sot.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/**
 * Sa ndryshoi gatishmëria këtë javë: kontrolli i fundit minus i fundit para së hënës. null kur s'ka kontroll këtë javë
 * ose s'ka asnjë para saj (s'ka me çka të krahasohet).
 */
export function ndryshimiIJaves(historia: readonly Pike[], sot: Date): number | null {
  const fillimi = eHenaEJaves(sot).getTime();
  const renditur = [...historia].sort((a, b) => Date.parse(a.krijuar_me) - Date.parse(b.krijuar_me));
  const kjoJave = renditur.filter((p) => Date.parse(p.krijuar_me) >= fillimi);
  const para = renditur.filter((p) => Date.parse(p.krijuar_me) < fillimi);
  if (kjoJave.length === 0 || para.length === 0) return null;
  return kjoJave[kjoJave.length - 1].perqindja - para[para.length - 1].perqindja;
}

/** "+6 këtë javë", "−3 këtë javë", "E njëjtë si javën e kaluar", ose null. */
export function tekstiIJaves(ndryshimi: number | null): string | null {
  if (ndryshimi === null) return null;
  if (ndryshimi === 0) return "E njëjtë si javën e kaluar";
  return `${ndryshimi > 0 ? "+" : "−"}${Math.abs(ndryshimi)} këtë javë`;
}

/**
 * "Që herën e fundit: 4 punë të reja për ty · afati i një pune të ruajtur mbaron pas 3 ditësh". Pa vizitë të mëparshme
 * (hera e parë) ose pa asgjë të re: null, që rreshti të mos shfaqet.
 */
export function qeHereEFundit(p: {
  heraEFundit: string | null;
  punet: readonly { krijuar_me: string; perTy: boolean }[];
  /** Ditët deri te afati më i afërt i një pune të ruajtur (0 = sot), vetëm kur ≤ 3; përndryshe null. */
  afatiMeIAfert: number | null;
}): string | null {
  if (!p.heraEFundit) return null;
  const nga = Date.parse(p.heraEFundit);
  if (Number.isNaN(nga)) return null;
  const pjeset: string[] = [];
  const teReja = p.punet.filter((x) => Date.parse(x.krijuar_me) > nga);
  const perTy = teReja.filter((x) => x.perTy).length;
  if (perTy > 0) pjeset.push(`${perTy} ${perTy === 1 ? "punë e re" : "punë të reja"} për ty`);
  else if (teReja.length > 0) pjeset.push(`${teReja.length} ${teReja.length === 1 ? "punë e re" : "punë të reja"}`);
  if (p.afatiMeIAfert !== null && p.afatiMeIAfert >= 0 && p.afatiMeIAfert <= 3) {
    pjeset.push(
      p.afatiMeIAfert === 0
        ? "afati i një pune të ruajtur mbaron sot"
        : p.afatiMeIAfert === 1
          ? "afati i një pune të ruajtur mbaron nesër"
          : `afati i një pune të ruajtur mbaron pas ${p.afatiMeIAfert} ditësh`,
    );
  }
  return pjeset.length ? `Që herën e fundit: ${pjeset.join(" · ")}` : null;
}

/** Një CV e re ndryshon rezultatin aktual, por intervista e përfunduar i takon po asaj pune. */
export function kaIntervistePerPune(intervista: string | null, burimi?: "cv" | "intervista"): boolean {
  return !!intervista || burimi === "intervista";
}

/**
 * "Testimi (Jest), REST API": mungesat e punës në një rresht (karta "Hapi i radhës"). Deri në `maks` emra, pastaj
 * "+N"; emrat e përsëritur dhe të zbrazët hidhen. null kur s'ka asnjë (rreshti s'shfaqet).
 */
export function mungesatNeRresht(mungon: readonly { aftesia: string }[], maks = 3): string | null {
  const emrat: string[] = [];
  for (const m of mungon) {
    const emri = m.aftesia.trim();
    if (emri && !emrat.some((x) => x.toLowerCase() === emri.toLowerCase())) emrat.push(emri);
  }
  if (emrat.length === 0) return null;
  const dukshme = emrat.slice(0, Math.max(1, maks)).join(", ");
  return emrat.length > maks ? `${dukshme} +${emrat.length - Math.max(1, maks)}` : dukshme;
}

// ---------- Ndërro punën e kartës "Hapi i radhës" (10.12) ----------

type PunaEKartes = { puna_id: string; perqindja: number | null };

/** Punët që mund t'i tregojë karta: vetëm ato me rezultat "A jam gati?" (pa numra të shpikur), pa dyfishe. */
export function punetPerNderrim<P extends PunaEKartes>(punet: readonly P[]): (P & { perqindja: number })[] {
  const pare = new Set<string>();
  return punet.filter((p): p is P & { perqindja: number } => {
    if (p.perqindja === null || pare.has(p.puna_id)) return false;
    pare.add(p.puna_id);
    return true;
  });
}

/** Butoni "Ndërro punën" ka kuptim vetëm kur ka të paktën dy punë me rezultat. */
export function kaNderrim(punet: readonly PunaEKartes[]): boolean {
  return punetPerNderrim(punet).length > 1;
}

/**
 * Puna e kartës: ajo që zgjodhi përdoruesi, nëse është ende në listë dhe ka rezultat; përndryshe zgjedhja automatike
 * e deritanishme (e para e listës: punët me rezultat, më e reja e para; pastaj të ruajturat pa kontroll).
 */
export function punaEHeroit<P extends PunaEKartes>(punet: readonly P[], zgjedhur: string | null): P | null {
  if (zgjedhur) {
    const ajo = punet.find((p) => p.puna_id === zgjedhur && p.perqindja !== null);
    if (ajo) return ajo;
  }
  return punet[0] ?? null;
}
