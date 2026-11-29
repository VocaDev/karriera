// Njoftimet në app (zilja lart djathtas, Genti 29.11): logjika e pastër, pa importe vlerash (testet e node-it).
// Tabela `njoftimet` dhe RPC `shenjo_te_lexuara` vijnë nga sesioni i serverit (dega claude/push-2911).
// Testet: tests/njoftimet.test.mjs.

export type LlojiINjoftimit = "pune_te_reja" | "ftese" | "mesazh" | "afati" | "permbledhje_javore";

export type Njoftimi = {
  id: string;
  lloji: LlojiINjoftimit;
  titulli: string;
  teksti: string;
  /** Rruga brenda app-it ("/pune/…", "/ftesat/…"), ose null. Asnjë link i jashtëm. */
  lidhja: string | null;
  lexuar: boolean;
  krijuar_me: string; // ISO
};

const LLOJET: readonly LlojiINjoftimit[] = ["pune_te_reja", "ftese", "mesazh", "afati", "permbledhje_javore"];

/** Vetëm rrugë të brendshme të njohura: një njoftim s'mund ta çojë njeriun jashtë app-it ose në një ekran të panjohur. */
export function lidhjaESigurt(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (s.length > 200 || !/^\/(pune|ftesat|gati|meso|njoftimet|permbledhja|organizata)(\/[A-Za-z0-9_-]+)*(\?[A-Za-z0-9_=&%.-]*)?$/.test(s)) return null;
  return s;
}

/** Rreshti nga serveri → Njoftimi; çdo rresht i dëmtuar hidhet (null). */
export function ngaRreshti(r: Record<string, unknown>): Njoftimi | null {
  if (typeof r.id !== "string" || !LLOJET.includes(r.lloji as LlojiINjoftimit)) return null;
  if (typeof r.titulli !== "string" || !r.titulli.trim() || typeof r.krijuar_me !== "string") return null;
  if (Number.isNaN(Date.parse(r.krijuar_me))) return null;
  return {
    id: r.id,
    lloji: r.lloji as LlojiINjoftimit,
    titulli: r.titulli.trim().slice(0, 80),
    teksti: typeof r.teksti === "string" ? r.teksti.trim().slice(0, 200) : "",
    lidhja: lidhjaESigurt(r.lidhja),
    lexuar: typeof r.lexuar_me === "string" && r.lexuar_me.length > 0,
    krijuar_me: r.krijuar_me,
  };
}

/**
 * Ku të çojë prekja e një njoftimi të telefonit; `rrugetETona` = rrugët e kujtesave lokale. Push-i i serverit
 * (dergo-njoftim) s'sjell rrugë, vetëm { lloji, ftesa_id? }: çdo lloj, edhe i panjohur, hap zilen, ku rreshti ka
 * lidhjen e saktë. Asgjë nga të dhënat s'bëhet vetë rrugë, përveç një pune të caktuar (kujtesat e afateve).
 */
export function rrugaEPrekjes(data: unknown, rrugetETona: readonly string[]): string | null {
  if (!data || typeof data !== "object") return null;
  const { rruga, lloji } = data as Record<string, unknown>;
  if (typeof rruga === "string" && (rrugetETona.includes(rruga) || /^\/pune\/[A-Za-z0-9-]{1,64}$/.test(rruga))) return rruga;
  return typeof lloji === "string" && lloji ? "/njoftimet" : null;
}

const dita = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Dy grupet e listës: "Sot" dhe "Më herët" (pa grupe bosh), më të rejat lart. */
export function grupoSipasDites(xs: readonly Njoftimi[], tani: Date): { titulli: "Sot" | "Më herët"; njoftimet: Njoftimi[] }[] {
  const renditura = [...xs].sort((a, b) => Date.parse(b.krijuar_me) - Date.parse(a.krijuar_me));
  const sot = renditura.filter((n) => dita(new Date(n.krijuar_me)) === dita(tani));
  const meHeret = renditura.filter((n) => dita(new Date(n.krijuar_me)) !== dita(tani));
  return [
    ...(sot.length ? [{ titulli: "Sot" as const, njoftimet: sot }] : []),
    ...(meHeret.length ? [{ titulli: "Më herët" as const, njoftimet: meHeret }] : []),
  ];
}

const MUAJT = ["jan", "shk", "mar", "pri", "maj", "qer", "korr", "gush", "sht", "tet", "nën", "dhj"];

/** "tani", "12 min", "3 orë", "dje", "27 nën". */
export function kohaENjoftimit(iso: string, tani: Date): string {
  const d = new Date(iso);
  const min = Math.floor((tani.getTime() - d.getTime()) / 60_000);
  if (min < 1) return "tani";
  if (min < 60) return `${min} min`;
  if (dita(d) === dita(tani)) return `${Math.floor(min / 60)} orë`;
  const dje = new Date(tani);
  dje.setDate(dje.getDate() - 1);
  if (dita(d) === dita(dje)) return "dje";
  return `${d.getDate()} ${MUAJT[d.getMonth()]}`;
}

export const IKONAT_E_NJOFTIMEVE: Record<LlojiINjoftimit, { ios: string; android: string }> = {
  pune_te_reja: { ios: "briefcase", android: "work_outline" },
  ftese: { ios: "envelope", android: "mail_outline" },
  mesazh: { ios: "bubble.left", android: "chat_bubble_outline" },
  afati: { ios: "calendar.badge.clock", android: "event" },
  permbledhje_javore: { ios: "chart.line.uptrend.xyaxis", android: "insights" },
};

export const EMRAT_E_LLOJEVE: Record<LlojiINjoftimit, string> = {
  pune_te_reja: "Punë të reja",
  ftese: "Ftesë",
  mesazh: "Mesazh",
  afati: "Afat",
  permbledhje_javore: "Përmbledhja e javës",
};
