// Ku shkon kërkuesi pasi hyn ose regjistrohet nga hyrja që e hapi si mysafir (hyrja.tsx).
// Pa importe, që testi në Node ta lexojë drejtpërdrejt (tests/pas-hyrjes.test.mjs).
//
// Rregulli (Genti, 10.12): hyrja e thjeshtë ("Hyr", "Kam llogari", "Krijo llogari") të çon gjithmonë te Sot, pa hyrjen
// ose mirëseardhjen në stack. Vetëm kur mysafiri kishte nisur diçka (⭐ te një punë, ose një ekran i kyçur me `kthehu`)
// kthehet aty ku e la, si më parë.

/** Kthimi i ruajtur kur mysafiri hapi hyrjen (src/lib/mysafiri.ts: `Kthimi`). */
export type KthimiIHyrjes = {
  kthehu: string | null;
  veprimi: { lloji: "ruaj"; punaId: string } | null;
};

/** Rruga e tab-it Sot: `(tabs)/(sot)/index`; grupet s'hyjnë në URL. */
export const RRUGA_E_SOT = "/";

export type PasHyrjes =
  /** Te Sot: mbyll hyrjen dhe hap tab-in Sot. */
  | { lloji: "sot" }
  /** Mbrapa te ekrani nga erdhi (pas veprimit, p.sh. ⭐), pastaj `kthehu` nëse ka. */
  | { lloji: "mbrapa"; kthehu: string | null };

export function kuPasHyrjes(kthimi: KthimiIHyrjes): PasHyrjes {
  if (kthimi.kthehu || kthimi.veprimi) return { lloji: "mbrapa", kthehu: kthimi.kthehu };
  return { lloji: "sot" };
}
