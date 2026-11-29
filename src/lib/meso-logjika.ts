// Mëso, pjesa e pastër (pa rrjet, pa React): përputhja e "çka të mungon" me burimet, kur Mëso llogaritet e bërë
// për një punë, zgjedhjet "për punët e tua" dhe kontrolli i formularit të certifikatës.
// Testohet me node (tests/meso-*.test.mjs); katalogu jepet si parametër.
// Ekranet e thërrasin përmes src/lib/meso.ts (ose me KATALOGU te src/data/meso/katalogu.ts).
import { normalizoAftesine } from "../data/aftesite.ts";
import type { Aftesia, Burimi, KategoriaMeso, Katalogu } from "../data/meso/tipet";

// ---------- Përputhja ----------

export function normalizoTekstin(teksti: string): string {
  return teksti
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

// Diploma, fakulteti dhe patenta s'fitohen me një video: kërkesa mbetet te lista, por Mëso s'premton se e mbyll.
const KREDENCIALI = /\b(diplom\w*|bachelor\w*|fakultet\w*|universit\w*|degree|abschluss|studium|shkoll\w* (e )?(mesme|larte)|master'?s degree|leje\w* (e )?(vozitje|drejtimi)\w*|patent\w* (e )?(shoferit|vozitjes)|driving licen[cs]e|fuhrerschein)\b/;

const USHQIMI = /ushqim|\bfood\b|haccp|lebensmittel|kuzhin|kitchen/;

/** Aftësitë që përmend një kërkesë, sipas renditjes së katalogut (më specifikja e para). Bosh = s'kemi burim. */
export function aftesiteNgaTeksti(teksti: string, aftesite: readonly Aftesia[]): string[] {
  const t = normalizoTekstin(normalizoAftesine(teksti));
  if (KREDENCIALI.test(t)) return [];
  const gjetura = aftesite.filter((a) => a.modeli.test(t)).map((a) => a.id);
  // "Higjiena spitalore" s'është higjienë e ushqimit.
  if (gjetura.includes("infeksionet") && !USHQIMI.test(t)) return gjetura.filter((id) => id !== "higjiena-ushqimit");
  return gjetura;
}

const peshaECertifikates = (b: Burimi) => (b.certifikata === "falas" ? 0 : b.certifikata === "me-pagese" ? 2 : 1);

/**
 * Burimet e këtyre aftësive: sipas renditjes së aftësive; brenda një aftësie, ato që e kanë si temë kryesore,
 * pastaj shqipja, pastaj ato me certifikatë falas. Renditja e katalogut ruan barazimet.
 */
export function burimetPerAftesite(idte: readonly string[], burimet: readonly Burimi[]): Burimi[] {
  const celesi = (b: Burimi): number[] => {
    const vendet = b.aftesite.map((a) => idte.indexOf(a)).filter((i) => i >= 0);
    const iPari = Math.min(...vendet);
    return [iPari, b.aftesite[0] === idte[iPari] ? 0 : 1, b.gjuha === "sq" ? 0 : 1, peshaECertifikates(b)];
  };
  return burimet
    .filter((b) => b.aftesite.some((a) => idte.includes(a)))
    .map((b, i) => ({ b, k: [...celesi(b), i] }))
    .sort((x, y) => {
      for (let i = 0; i < x.k.length; i++) if (x.k[i] !== y.k[i]) return x.k[i] - y.k[i];
      return 0;
    })
    .map((x) => x.b);
}

/** Burimet për një rresht të "çka të mungon" (teksti i lirë i AI-së ose parametri i rrugës /meso?aftesi=…). */
export function burimetPerTekstin(teksti: string, katalogu: Katalogu): Burimi[] {
  return burimetPerAftesite(aftesiteNgaTeksti(teksti, katalogu.aftesite), katalogu.burimet);
}

export type Seksioni = { aftesia: Aftesia; burimet: Burimi[] };

/** Burimet e një fushe, të grupuara sipas aftësisë. Çdo burim del një herë (te aftësia e parë e tij në këtë fushë). */
export function seksionetEFushes(fusha: KategoriaMeso, katalogu: Katalogu): Seksioni[] {
  const teFushes = katalogu.aftesite.filter((a) => a.kategorite.includes(fusha));
  const idte = new Set(teFushes.map((a) => a.id));
  const sipas = new Map<string, Burimi[]>();
  for (const b of katalogu.burimet) {
    const vendi = b.aftesite.find((a) => idte.has(a));
    if (vendi) sipas.set(vendi, [...(sipas.get(vendi) ?? []), b]);
  }
  return teFushes.flatMap((aftesia) => {
    const lista = sipas.get(aftesia.id);
    return lista ? [{ aftesia, burimet: burimetPerAftesite([aftesia.id], lista) }] : [];
  });
}

export const numriIBurimeveTeFushes = (fusha: KategoriaMeso, katalogu: Katalogu): number =>
  seksionetEFushes(fusha, katalogu).reduce((n, s) => n + s.burimet.length, 0);

/** Id-ja e videos për foton (img.youtube.com, pa çelës). null për lista dhe për faqet tjera. */
export function idEVideos(url: string): string | null {
  return /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/.exec(url)?.[1] ?? null;
}

// ---------- Progresi dhe hapi "Mëso" i rrugës ----------

export type GjendjaEBurimit = "nisur" | "mbaruar";
/** burimi_id → gjendja. Një burim që s'është në hartë s'është nisur. */
export type ProgresiMeso = ReadonlyMap<string, GjendjaEBurimit>;

export type GjendjaEKerkeses = "mbaruar" | "nisur" | "pa-nisur" | "pa-burim";
export type KerkesaMeso = { aftesia: string; burimet: Burimi[]; gjendja: GjendjaEKerkeses };

export type MesoPerPunen = {
  /**
   * Hapi "Mëso" i rrugës për këtë punë: çdo mungesë që ka burim ka të paktën një burim të mbaruar.
   * Mungesat pa burim (p.sh. diploma, vitet e përvojës) s'e bllokojnë. Kur asnjë mungesë s'ka burim,
   * mbetet false (s'ka çka të mësohet këtu, ndaj s'e shënojmë të bërë). Kur s'mungon asgjë, është true.
   * Kjo s'e ndryshon përqindjen: atë e ndryshon vetëm një llogaritje e re e `gati` ose intervista.
   */
  gati: boolean;
  /** Sa mungesa kanë burim, dhe sa prej tyre janë mbuluar. */
  gjithsej: number;
  mbuluar: number;
  /** Të paktën një burim i kësaj pune është nisur ose mbaruar. */
  filluar: boolean;
  kerkesat: KerkesaMeso[];
};

export function mesoPerPunenMe(
  mungon: readonly { aftesia: string }[],
  progresi: ProgresiMeso,
  katalogu: Katalogu,
): MesoPerPunen {
  const kerkesat = mungon.map(({ aftesia }): KerkesaMeso => {
    const burimet = burimetPerTekstin(aftesia, katalogu);
    const gjendjet = burimet.map((b) => progresi.get(b.id));
    const gjendja: GjendjaEKerkeses =
      burimet.length === 0 ? "pa-burim" : gjendjet.includes("mbaruar") ? "mbaruar" : gjendjet.includes("nisur") ? "nisur" : "pa-nisur";
    return { aftesia, burimet, gjendja };
  });
  const meBurim = kerkesat.filter((k) => k.gjendja !== "pa-burim");
  const mbuluar = meBurim.filter((k) => k.gjendja === "mbaruar").length;
  return {
    gati: meBurim.length > 0 ? mbuluar === meBurim.length : mungon.length === 0,
    gjithsej: meBurim.length,
    mbuluar,
    filluar: meBurim.some((k) => k.gjendja !== "pa-nisur"),
    kerkesat,
  };
}

export type PunaESynuar = {
  puna_id: string;
  titulli: string;
  perqindja: number;
  mungon: readonly { aftesia: string; pse: string }[];
};

export type Zgjedhja = {
  /** Aftësia kryesore e mungesës (çelësi i grupit). */
  aftesia: Aftesia;
  /** Kërkesa siç e thotë shpallja (nga puna më e re): shkon te /meso?aftesi=… */
  kerkesa: string;
  /** Punët e synuara që e kërkojnë. */
  punet: string[];
  /** Burimi i radhës: i nisuri, përndryshe i pari i pambaruar. */
  burimi: Burimi;
};

/**
 * "Për punët e tua": mungesat e kontrolleve të fundit (punët vijnë më e reja e para), një rresht për aftësi,
 * pa ato që i ke mbuluar. Së pari ato që i kërkojnë më shumë punë; barazimet ruajnë renditjen e `gati`.
 */
export function zgjedhjetPerPunet(
  punet: readonly PunaESynuar[],
  progresi: ProgresiMeso,
  katalogu: Katalogu,
  sa = 6,
): Zgjedhja[] {
  const grupet = new Map<string, Zgjedhja>();
  for (const puna of punet) {
    for (const { aftesia: kerkesa } of puna.mungon) {
      const idte = aftesiteNgaTeksti(kerkesa, katalogu.aftesite);
      const burimet = burimetPerAftesite(idte, katalogu.burimet);
      if (burimet.length === 0 || burimet.some((b) => progresi.get(b.id) === "mbaruar")) continue;
      const kryesorja = burimet[0].aftesite.find((a) => idte.includes(a));
      const aftesia = katalogu.aftesite.find((a) => a.id === kryesorja);
      if (!aftesia) continue;
      const grupi = grupet.get(aftesia.id);
      if (grupi) {
        if (!grupi.punet.includes(puna.titulli)) grupi.punet.push(puna.titulli);
      } else {
        const burimi = burimet.find((b) => progresi.get(b.id) === "nisur") ?? burimet[0];
        grupet.set(aftesia.id, { aftesia, kerkesa, punet: [puna.titulli], burimi });
      }
    }
  }
  return [...grupet.values()].sort((a, b) => b.punet.length - a.punet.length).slice(0, sa);
}

// ---------- Formulari i certifikatës ----------

export type CertifikataHyrje = { emri: string; leshuesi: string; data: string; linku: string };
export type CertifikataERe = { emri: string; leshuesi: string; data_leshimit: string; url: string | null };
export type GabimetECertifikates = Partial<Record<keyof CertifikataHyrje, string>>;

export const KUFIJTE_E_CERTIFIKATES = { emri: 120, leshuesi: 120, url: 500 } as const;

// E njëjta rregull si certifikatat_url_check te migrimi: https, emër domeni me pikë, pa hapësira.
const LINKU = /^https:\/\/[^\s/?#@]+\.[^\s/?#@]{2,}([/?#]\S*)?$/i;

/** "5.9.2025" ose "05/09/2025" → "2025-09-05"; null kur s'është datë e vërtetë. */
export function dataNgaTeksti(teksti: string): string | null {
  const m = /^\s*(\d{1,2})[./](\d{1,2})[./](\d{4})\s*$/.exec(teksti);
  if (!m) return null;
  const [dita, muaji, viti] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(viti, muaji - 1, dita));
  if (d.getUTCFullYear() !== viti || d.getUTCMonth() !== muaji - 1 || d.getUTCDate() !== dita) return null;
  return d.toISOString().slice(0, 10);
}

/** "2025-09-05" → "05.09.2025". */
export function dataShqip(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

export function pastroCertifikaten(
  hyrja: CertifikataHyrje,
  sot: Date = new Date(),
): { ok: true; vlera: CertifikataERe } | { ok: false; gabimet: GabimetECertifikates } {
  const gabimet: GabimetECertifikates = {};
  const emri = hyrja.emri.trim().replace(/\s+/g, " ");
  const leshuesi = hyrja.leshuesi.trim().replace(/\s+/g, " ");
  if (!emri) gabimet.emri = "Shkruaj emrin e certifikatës.";
  else if (emri.length > KUFIJTE_E_CERTIFIKATES.emri) gabimet.emri = `Deri në ${KUFIJTE_E_CERTIFIKATES.emri} shkronja.`;
  if (!leshuesi) gabimet.leshuesi = "Shkruaj kush e ka lëshuar.";
  else if (leshuesi.length > KUFIJTE_E_CERTIFIKATES.leshuesi) gabimet.leshuesi = `Deri në ${KUFIJTE_E_CERTIFIKATES.leshuesi} shkronja.`;

  const data = dataNgaTeksti(hyrja.data);
  const dy = (n: number) => String(n).padStart(2, "0");
  const sotIso = `${sot.getFullYear()}-${dy(sot.getMonth() + 1)}-${dy(sot.getDate())}`;
  if (!data) gabimet.data = "Shkruaje datën si 05.09.2025.";
  else if (data > sotIso) gabimet.data = "Data s'mund të jetë në të ardhmen.";
  else if (data < "1980-01-01") gabimet.data = "Kontrollo vitin.";

  let url: string | null = hyrja.linku.trim() || null;
  if (url) {
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
    url = url.replace(/^https:/i, "https:");
    if (!LINKU.test(url) || url.length > KUFIJTE_E_CERTIFIKATES.url) gabimet.linku = "Ngjit një link që nis me https://";
  }

  if (!data || Object.keys(gabimet).length > 0) return { ok: false, gabimet };
  return { ok: true, vlera: { emri, leshuesi, data_leshimit: data, url } };
}
