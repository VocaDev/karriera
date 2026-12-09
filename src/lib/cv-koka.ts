// Koka e CV-së (emri, email-i, qyteti) për CV-të e ndërtuara me 5 pyetje.
// Pyetjet s'e kërkojnë emrin dhe AI-ja s'shpik të dhëna personale (cv-create), prandaj CV-ja dilte pa emër dhe
// "Ruaje dhe shiko PDF-në" mbetej e bllokuar. Këtu koka plotësohet nga llogaria, në telefon: këto të dhëna s'i dërgohen AI-së.
// Pa asnjë import, që testet (tests/cv-koka.test.mjs) ta provojnë në Node.

export type KokaECV = { emri: string; email: string; qyteti: string };

/** Llogaria: emri nga regjistrimi, email-i i hyrjes, qyteti nga "Na trego për veten". */
export type TeDhenatELlogarise = {
  emri?: string | null;
  email?: string | null;
  qyteti?: string | null;
};

const pastro = (v: string | null | undefined) => (v ?? "").replace(/\s+/g, " ").trim();

/** Plotëson vetëm fushat bosh të kokës; çka ka shkruar AI-ja ose përdoruesi mbetet. */
export function plotesoKoken<T extends KokaECV>(cv: T, llogaria: TeDhenatELlogarise): T {
  const emri = pastro(cv.emri) || pastro(llogaria.emri);
  const email = pastro(cv.email) || pastro(llogaria.email).toLowerCase();
  const qyteti = pastro(cv.qyteti) || pastro(llogaria.qyteti);
  return { ...cv, emri, email, qyteti };
}

/** Emri i vlefshëm në kokën e CV-së: të paktën 2 shkronja. */
export function kaEmer(emri: string | null | undefined): boolean {
  return pastro(emri).length >= 2;
}
