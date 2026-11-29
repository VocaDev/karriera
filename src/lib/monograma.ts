// Monogrami i kompanisë (UX #8, 29.11): 1–2 shkronja nga emri, pa logo dhe pa ngjyrë për kompani. I pastër (testet).

// Forma juridike dhe fjalë lidhëse që s'janë emri ("Garden sh.p.k." → "G", "Banka e Kosovës" → "BK").
const PA_PESHE = new Set(["shpk", "sh p k", "llc", "ltd", "gmbh", "sa", "ag", "inc", "doo", "jsc", "e", "dhe", "i", "të", "the", "of", "and", "&"]);

export function monogrami(kompania: string | null | undefined): string {
  const pastruar = (kompania ?? "")
    .replace(/sh\.?\s?p\.?\s?k\.?/gi, " ")
    .replace(/[^\p{L}\p{N}&\s-]/gu, " ")
    .trim();
  const fjalet = pastruar.split(/[\s-]+/).filter((f) => f && !PA_PESHE.has(f.toLowerCase()));
  if (fjalet.length === 0) return "?";
  // Një fjalë e vetme me shkronja të mëdha të shkurtra ("IT", "ProCredit" → "P"): merr deri në 2 të parat kur janë akronim.
  if (fjalet.length === 1) {
    const f = fjalet[0];
    return /^[\p{Lu}\p{N}]{2,4}$/u.test(f) ? f.slice(0, 2) : f.charAt(0).toUpperCase();
  }
  return (fjalet[0].charAt(0) + fjalet[1].charAt(0)).toUpperCase();
}
