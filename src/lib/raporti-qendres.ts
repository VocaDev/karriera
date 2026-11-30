// Paneli i qendrës (PP15): tipi i përgjigjes së paneli_i_qendres(), emrat e fushave dhe raporti (CSV + HTML për PDF).
// Pa importe: testohet me node (tests/raporti-qendres.test.mjs). Raporti ka vetëm agregate, kurrë rreshta personalë:
// çdo numër që serveri e fshehu (null, grup nën 5) shkruhet "më pak se 5".

export const FUSHAT = [
  "teknologji", "zyre", "shitje", "hoteleri", "shendetesi", "arsim", "marketing", "financa", "transport", "teknike", "tjeter",
] as const;
export type Fusha = (typeof FUSHAT)[number];
export const eshteFushe = (v: unknown): v is Fusha => typeof v === "string" && (FUSHAT as readonly string[]).includes(v);

export const EMRAT_E_FUSHAVE: Record<Fusha, string> = {
  teknologji: "Teknologji dhe softuer",
  zyre: "Zyrë, administratë dhe PR",
  shitje: "Shitje dhe shërbim ndaj klientit",
  hoteleri: "Hoteleri dhe turizëm",
  shendetesi: "Shëndetësi",
  arsim: "Arsim",
  marketing: "Marketing dhe media",
  financa: "Financa dhe kontabilitet",
  transport: "Transport dhe logjistikë",
  teknike: "Inxhinieri dhe punë teknike",
  tjeter: "Tjetër",
};

export const EMRAT_E_VITEVE: Record<number, string> = { 1: "Viti 1", 2: "Viti 2", 3: "Viti 3", 4: "Viti 4", 5: "Master", 6: "Të diplomuar" };

export const K_QENDRA = 5;
export const NEN_K = `më pak se ${K_QENDRA}`;

export type Paneli = {
  k: number;
  mjaft: boolean;
  studentet: number | null;
  grupet: { fushat: { fusha: Fusha; n: number }[]; vitet: { viti: number; n: number }[] };
  gatishmeria: { me_kontroll: number | null; mesatarja: number | null; shperndarja: { kova: string; n: number | null }[] | null } | null;
  trendi: { java: string; mesatarja: number | null; studente: number | null }[];
  mungesat: { aftesia: string; studente: number; kategoria: Fusha }[];
  intervistat: {
    javet: { java: string; intervista: number | null; studente: number | null; nota: number | null }[];
    dite30: { intervista: number | null; studente: number | null; nota: number | null } | null;
  } | null;
  punet_sipas_fushes: { kategoria: Fusha; punet: number; studentet: number | null }[];
};

const objekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nr = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const fusha = (v: unknown): Fusha => (eshteFushe(v) ? v : "tjeter");

/** jsonb nga serveri → Paneli (çdo fushë kontrollohet; çka s'kuptohet hidhet). */
export function lexoPanelin(raw: unknown): Paneli {
  const r = objekt(raw) ? raw : {};
  const g = objekt(r.grupet) ? r.grupet : {};
  const gat = objekt(r.gatishmeria) ? r.gatishmeria : null;
  const iv = objekt(r.intervistat) ? r.intervistat : null;
  const d30 = iv && objekt(iv.dite30) ? iv.dite30 : null;
  return {
    k: nr(r.k) ?? K_QENDRA,
    mjaft: r.mjaft === true,
    studentet: nr(r.studentet),
    grupet: {
      fushat: lista(g.fushat).flatMap((x) => (objekt(x) && eshteFushe(x.fusha) && nr(x.n) !== null ? [{ fusha: x.fusha, n: x.n as number }] : [])),
      vitet: lista(g.vitet).flatMap((x) => (objekt(x) && nr(x.viti) !== null && nr(x.n) !== null ? [{ viti: x.viti as number, n: x.n as number }] : [])),
    },
    gatishmeria: gat
      ? {
          me_kontroll: nr(gat.me_kontroll),
          mesatarja: nr(gat.mesatarja),
          shperndarja: Array.isArray(gat.shperndarja)
            ? gat.shperndarja.flatMap((x) => (objekt(x) && typeof x.kova === "string" ? [{ kova: x.kova, n: nr(x.n) }] : []))
            : null,
        }
      : null,
    trendi: lista(r.trendi).flatMap((x) =>
      objekt(x) && typeof x.java === "string" ? [{ java: x.java, mesatarja: nr(x.mesatarja), studente: nr(x.studente) }] : [],
    ),
    mungesat: lista(r.mungesat).flatMap((x) =>
      objekt(x) && typeof x.aftesia === "string" && nr(x.studente) !== null
        ? [{ aftesia: x.aftesia, studente: x.studente as number, kategoria: fusha(x.kategoria) }]
        : [],
    ),
    intervistat: iv
      ? {
          javet: lista(iv.javet).flatMap((x) =>
            objekt(x) && typeof x.java === "string"
              ? [{ java: x.java, intervista: nr(x.intervista), studente: nr(x.studente), nota: nr(x.nota) }]
              : [],
          ),
          dite30: d30 ? { intervista: nr(d30.intervista), studente: nr(d30.studente), nota: nr(d30.nota) } : null,
        }
      : null,
    punet_sipas_fushes: lista(r.punet_sipas_fushes).flatMap((x) =>
      objekt(x) && nr(x.punet) !== null ? [{ kategoria: fusha(x.kategoria), punet: x.punet as number, studentet: nr(x.studentet) }] : [],
    ),
  };
}

/** Numri ose "më pak se 5" (serveri e fsheh çdo grup nën 5). */
export const numriOseNenK = (n: number | null | undefined): string => (n === null || n === undefined ? NEN_K : String(n));

/** "2026-11-23" → "23.11" (java nis të hënën). */
export function dataEJaves(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return d && m ? `${d}.${m}` : iso;
}

export type MetaERaportit = { qendra: string; kohorta: string; data: string };

function qeliza(v: string | number): string {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV me seksione (vetëm agregate). Ndarësi "," dhe BOM, që Excel-i ta hapë me ë dhe ç. */
export function csvIPanelit(p: Paneli, meta: MetaERaportit): string {
  const rreshtat: (string | number)[][] = [
    ["Raporti i qendrës", meta.qendra],
    ["Kohorta", meta.kohorta],
    ["Data", meta.data],
    ["Shënim", `Vetëm grupe me të paktën ${p.k} studentë; çdo grup më i vogël shkruhet "${NEN_K}".`],
    [],
  ];
  if (!p.mjaft) {
    rreshtat.push(["Kohorta ka më pak se 5 studentë: s'ka numra për të."]);
  } else {
    rreshtat.push(["Studentë në kohortë", numriOseNenK(p.studentet)]);
    rreshtat.push(["Me kontroll gatishmërie (90 ditë)", numriOseNenK(p.gatishmeria?.me_kontroll)]);
    rreshtat.push(["Gatishmëria mesatare (%)", numriOseNenK(p.gatishmeria?.mesatarja)]);
    rreshtat.push([]);
    rreshtat.push(["Shpërndarja e gatishmërisë", "Studentë"]);
    for (const s of p.gatishmeria?.shperndarja ?? []) rreshtat.push([`${s.kova}%`, numriOseNenK(s.n)]);
    rreshtat.push([]);
    rreshtat.push(["Java", "Gatishmëria mesatare (%)", "Studentë"]);
    for (const t of p.trendi) rreshtat.push([t.java, numriOseNenK(t.mesatarja), numriOseNenK(t.studente)]);
    rreshtat.push([]);
    rreshtat.push(["Aftësia që mungon", "Studentë", "Fusha"]);
    for (const m of p.mungesat) rreshtat.push([m.aftesia, m.studente, EMRAT_E_FUSHAVE[m.kategoria]]);
    rreshtat.push([]);
    rreshtat.push(["Java", "Intervista praktike", "Studentë", "Nota mesatare"]);
    for (const w of p.intervistat?.javet ?? []) rreshtat.push([w.java, numriOseNenK(w.intervista), numriOseNenK(w.studente), numriOseNenK(w.nota)]);
  }
  rreshtat.push([]);
  rreshtat.push(["Fusha", "Punë aktive (60 ditë)", "Studentë të qendrës në fushë"]);
  for (const f of p.punet_sipas_fushes) rreshtat.push([EMRAT_E_FUSHAVE[f.kategoria], f.punet, numriOseNenK(f.studentet)]);
  return "﻿" + rreshtat.map((r) => r.map(qeliza).join(",")).join("\n") + "\n";
}

const esc = (s: string | number) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** HTML i thjeshtë për expo-print (PDF). Bardhë e zi, një faqe për seksion të shkurtër. */
export function htmlIPanelit(p: Paneli, meta: MetaERaportit): string {
  const tabela = (koka: string[], rreshtat: (string | number)[][]) =>
    `<table><thead><tr>${koka.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${rreshtat
      .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody></table>`;
  const pjeset: string[] = [
    `<h1>${esc(meta.qendra)}</h1>`,
    `<p class="z">Raporti i gatishmërisë · ${esc(meta.kohorta)} · ${esc(meta.data)}</p>`,
    `<p class="z">Vetëm grupe me të paktën ${p.k} studentë që kanë zgjedhur vetë ta ndajnë gatishmërinë me qendrën. Asnjë emër, asnjë rresht personal. Përqindjet janë vlerësime të AI-së, jo garanci punësimi.</p>`,
  ];
  if (!p.mjaft) {
    pjeset.push(`<p>Kohorta ka më pak se ${p.k} studentë: s'ka numra për të.</p>`);
  } else {
    pjeset.push(
      `<h2>Gatishmëria</h2>`,
      tabela(
        ["Studentë", "Me kontroll (90 ditë)", "Mesatarja"],
        [[numriOseNenK(p.studentet), numriOseNenK(p.gatishmeria?.me_kontroll), p.gatishmeria?.mesatarja != null ? `${p.gatishmeria.mesatarja}%` : NEN_K]],
      ),
      tabela(["Gatishmëria", "Studentë"], (p.gatishmeria?.shperndarja ?? []).map((s) => [`${s.kova}%`, numriOseNenK(s.n)])),
      `<h2>Çka u mungon më shpesh</h2>`,
      p.mungesat.length
        ? tabela(["Aftësia", "Studentë", "Fusha"], p.mungesat.map((m) => [m.aftesia, m.studente, EMRAT_E_FUSHAVE[m.kategoria]]))
        : `<p class="z">Asnjë aftësi s'mungon te ${p.k} ose më shumë studentë.</p>`,
      `<h2>Praktika e intervistës (8 javët e fundit)</h2>`,
      tabela(
        ["Java", "Intervista", "Studentë", "Nota mes."],
        (p.intervistat?.javet ?? []).map((w) => [dataEJaves(w.java), numriOseNenK(w.intervista), numriOseNenK(w.studente), numriOseNenK(w.nota)]),
      ),
    );
  }
  pjeset.push(
    `<h2>Punët aktive sipas fushës (60 ditë)</h2>`,
    tabela(["Fusha", "Punë", "Studentë të qendrës"], p.punet_sipas_fushes.map((f) => [EMRAT_E_FUSHAVE[f.kategoria], f.punet, numriOseNenK(f.studentet)])),
  );
  return `<!doctype html><html lang="sq"><head><meta charset="utf-8"><style>
body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#141414;padding:28px;font-size:12px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px}.z{color:#75726D;margin:2px 0}
table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border-bottom:1px solid #E4E2DE;text-align:left;padding:6px 4px}
th{font-weight:600}
</style></head><body>${pjeset.join("\n")}</body></html>`;
}

export function paneliPerKohorten<T>(pergjigjja: { kohorta: string; paneli: T } | null, kohorta: string): T | null {
  return pergjigjja?.kohorta === kohorta ? pergjigjja.paneli : null;
}
