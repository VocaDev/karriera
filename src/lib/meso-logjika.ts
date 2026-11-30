// Mëso, pjesa e pastër (pa rrjet, pa React): përputhja e "çka të mungon" me burimet, kur Mëso llogaritet e bërë
// për një punë, zgjedhjet "për punët e tua" dhe kontrolli i formularit të certifikatës.
// Testohet me node (tests/meso-*.test.mjs); katalogu jepet si parametër.
// Ekranet e thërrasin përmes src/lib/meso.ts (ose me KATALOGU te src/data/meso/katalogu.ts).
import { normalizoAftesine } from "../data/aftesite.ts";
import type { Aftesia, Burimi, KategoriaMeso, Katalogu, LlojiIBurimit, PrejardhjaEBurimit } from "../data/meso/tipet";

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

// Kur dy burime të sjella kanë të njëjtin vend brenda burimit të vet: videot, pastaj rrugët e plota.
const PRIORITETI: Record<PrejardhjaEBurimit, number> = { youtube: 0, mslearn: 1, freecodecamp: 2, openlearn: 3 };

function krahaso(x: readonly number[], y: readonly number[]): number {
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/**
 * Burimet e këtyre aftësive: sipas renditjes së aftësive; brenda një aftësie, ato që e kanë si temë kryesore, pastaj
 * shqipja, pastaj të zgjedhurat me dorë (certifikata falas e para). Të sjellat nga katalogu përzihen mes burimeve
 * (një nga YouTube, një nga Microsoft Learn, …), që asnjëri të mos e mbushë listën; brenda burimit: renditja e
 * serverit, pastaj ato për fillestarë.
 */
export function burimetPerAftesite(idte: readonly string[], burimet: readonly Burimi[]): Burimi[] {
  const teMiat = burimet
    .map((b, i) => {
      const vendet = b.aftesite.map((a) => idte.indexOf(a)).filter((x) => x >= 0);
      const iPari = Math.min(...vendet);
      return { b, i, vendet: vendet.length, grupi: [iPari, b.aftesite[0] === idte[iPari] ? 0 : 1, b.gjuha === "sq" ? 0 : 1] };
    })
    .filter((x) => x.vendet > 0);
  // Vendi i secilit burim të sjellë brenda (grupit, burimit të vet).
  const radha = new Map<Burimi, number>();
  const numrat = new Map<string, number>();
  const teSjella = teMiat
    .filter((x) => x.b.prejardhja)
    .sort(
      (x, y) =>
        (x.b.renditja ?? 0) - (y.b.renditja ?? 0) || Number(!x.b.fillestar) - Number(!y.b.fillestar) || x.i - y.i,
    );
  for (const x of teSjella) {
    const celesi = `${x.grupi.join(".")}:${x.b.prejardhja}`;
    const nr = numrat.get(celesi) ?? 0;
    radha.set(x.b, nr);
    numrat.set(celesi, nr + 1);
  }
  return teMiat
    .map((x) => ({
      b: x.b,
      k: x.b.prejardhja
        ? [...x.grupi, 1, radha.get(x.b) ?? 0, PRIORITETI[x.b.prejardhja], x.i]
        : [...x.grupi, 0, peshaECertifikates(x.b), 0, x.i],
    }))
    .sort((x, y) => krahaso(x.k, y.k))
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

type LidhjaYouTube = { video: string | null; lista: string | null };

function lexoLidhjenYouTube(url: string): LidhjaYouTube | null {
  try {
    const p = new URL(url);
    if (p.protocol !== "https:" || p.port || p.username || p.password) return null;
    const eShkurter = p.hostname === "youtu.be";
    if (!eShkurter && !["youtube.com", "www.youtube.com", "m.youtube.com"].includes(p.hostname)) return null;
    const shtegu = p.pathname.replace(/\/+$/, "");
    const id = eShkurter ? shtegu.slice(1) : shtegu === "/watch" ? p.searchParams.get("v") : /^\/(?:shorts|embed|live)\/([^/]+)$/.exec(shtegu)?.[1];
    const lista = !eShkurter && shtegu === "/playlist" ? p.searchParams.get("list") : null;
    return {
      video: id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null,
      lista: lista && /^[A-Za-z0-9_-]+$/.test(lista) ? lista : null,
    };
  } catch {
    return null;
  }
}

/** Id-ja e videos për foton (img.youtube.com). */
export function idEVideos(url: string): string | null {
  return lexoLidhjenYouTube(url)?.video ?? null;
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

/** Një artikull i meso_katalogu që përdoruesi e ka shënuar: aftësitë ruhen bashkë me progresin. */
export type ShenjaEJashtme = { aftesite: readonly string[]; gjendja: GjendjaEBurimit };

/**
 * Shenjat e artikujve të katalogut që janë te kjo hartë progresi. Lidhja bëhet me id-në e artikullit, jo me hartën:
 * kështu punon edhe me një kopje të saj ("a e kryen hapin kjo shenjë?": new Map(progresi).set(id, "mbaruar")).
 */
export function shenjatEJashtme(
  progresi: ProgresiMeso,
  aftesiteSipasId: ReadonlyMap<string, readonly string[]>,
): ShenjaEJashtme[] {
  const dalja: ShenjaEJashtme[] = [];
  for (const [id, gjendja] of progresi) {
    const aftesite = aftesiteSipasId.get(id);
    if (aftesite) dalja.push({ aftesite, gjendja });
  }
  return dalja;
}

export function mesoPerPunenMe(
  mungon: readonly { aftesia: string }[],
  progresi: ProgresiMeso,
  katalogu: Katalogu,
  teJashtme: readonly ShenjaEJashtme[] = [],
): MesoPerPunen {
  const kerkesat = mungon.map(({ aftesia }): KerkesaMeso => {
    const idte = aftesiteNgaTeksti(aftesia, katalogu.aftesite);
    const burimet = burimetPerAftesite(idte, katalogu.burimet);
    const nga = teJashtme.filter((s) => s.aftesite.some((a) => idte.includes(a))).map((s) => s.gjendja);
    const gjendjet = [...burimet.map((b) => progresi.get(b.id)), ...nga];
    const gjendja: GjendjaEKerkeses =
      burimet.length === 0 && nga.length === 0
        ? "pa-burim"
        : gjendjet.includes("mbaruar")
          ? "mbaruar"
          : gjendjet.includes("nisur")
            ? "nisur"
            : "pa-nisur";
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

// ---------- Katalogu i sjellë nga serveri (public.meso_katalogu) ----------

/**
 * OpenLearn është CC BY-NC-SA (jo-komerciale). Sot app-i është falas. PARA se të ketë plan me pagesë, reklama apo
 * çdo përdorim komercial: vendose true (dhe fshiji edhe në bazë: delete from meso_katalogu where jo_komerciale).
 */
export const PA_BURIMET_JOKOMERCIALE = false;

/** YouTube: të dhënat s'mbahen mbi 30 ditë pa u rifreskuar (Developer Policies III.E.4). */
export const DITET_E_YOUTUBE = 30;

const LLOJET_E_KATALOGUT: Record<string, LlojiIBurimit> = {
  modul: "modul",
  rruge: "rruge",
  video: "video",
  certifikim: "certifikim",
  seksion: "seksion",
  kurs: "kurs",
};

export const EMRAT_E_PREJARDHJES: Record<PrejardhjaEBurimit, string> = {
  mslearn: "Microsoft Learn",
  youtube: "YouTube",
  freecodecamp: "freeCodeCamp",
  openlearn: "OpenLearn",
};

const tekstiJoBosh = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

export function koha(minuta: number): string {
  const ore = Math.floor(minuta / 60);
  const min = minuta % 60;
  return ore === 0 ? `${min} min` : min === 0 ? `${ore} h` : `${ore} h ${min} min`;
}

/** Një rresht i meso_katalogu → Burimi; null kur s'ka formën e pritur, kur YouTube është i vjetruar ose kur është NC e hequr. */
export function burimiNgaRreshti(v: unknown, tani: Date = new Date(), paJokomerciale = PA_BURIMET_JOKOMERCIALE): Burimi | null {
  if (typeof v !== "object" || v === null) return null;
  const r = v as Record<string, unknown>;
  const prejardhja = r.burimi;
  if (typeof prejardhja !== "string" || !Object.hasOwn(EMRAT_E_PREJARDHJES, prejardhja)) return null;
  const p = prejardhja as PrejardhjaEBurimit;
  const lloji = typeof r.lloji === "string" ? LLOJET_E_KATALOGUT[r.lloji] : undefined;
  if (!lloji || !tekstiJoBosh(r.id) || !tekstiJoBosh(r.titulli) || !tekstiJoBosh(r.lidhja) || !r.lidhja.startsWith("https://")) return null;
  const aftesite = Array.isArray(r.aftesite) ? r.aftesite.filter(tekstiJoBosh) : [];
  if (aftesite.length === 0 || (r.gjuha !== "sq" && r.gjuha !== "en")) return null;
  const jokomerciale = r.jo_komerciale === true || p === "openlearn";
  if (jokomerciale && paJokomerciale) return null;
  const perditesuar = tekstiJoBosh(r.perditesuar) ? r.perditesuar : undefined;
  if (p === "youtube") {
    const mosha = perditesuar ? tani.getTime() - new Date(perditesuar).getTime() : Number.NaN;
    if (!(mosha <= DITET_E_YOUTUBE * 86_400_000)) return null;
  }
  const shenimet: Partial<Record<PrejardhjaEBurimit, string>> = {
    mslearn: "Trajnimi është falas te Microsoft Learn; për modulet merr distinktiv, jo certifikatë zyrtare.",
    freecodecamp: "© freeCodeCamp.org. Hapet te faqja e tyre; Karriera s'kopjon mësimet.",
    openlearn: "© The Open University (OpenLearn). Licencë jo-komerciale; hapet te faqja e tyre.",
  };
  return {
    id: r.id,
    titulli: r.titulli,
    nga: tekstiJoBosh(r.autori) ? r.autori : EMRAT_E_PREJARDHJES[p],
    url: r.lidhja,
    lloji,
    gjuha: r.gjuha,
    aftesite,
    certifikata: lloji === "certifikim" ? "falas" : p === "openlearn" ? "shiko-faqen" : "jo",
    pershkrimi: tekstiJoBosh(r.pershkrimi) ? r.pershkrimi : "",
    koha: typeof r.kohezgjatja === "number" && r.kohezgjatja > 0 ? koha(r.kohezgjatja) : undefined,
    shenim: shenimet[p],
    jokomerciale: jokomerciale || undefined,
    prejardhja: p,
    foto: tekstiJoBosh(r.foto) && r.foto.startsWith("https://") ? r.foto : undefined,
    fillestar: r.niveli === "beginner",
    renditja: typeof r.renditja === "number" ? r.renditja : 0,
    perditesuar,
  };
}

/** I njëjti material me link pak ndryshe (gjuha te adresa, parametrat e gjurmimit, "www") ka të njëjtin çelës. */
export function celesiILidhjes(url: string): string {
  const youtube = lexoLidhjenYouTube(url);
  if (youtube?.video) return "yt:" + youtube.video;
  if (youtube?.lista) return "ytl:" + youtube.lista;
  return url
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/[?#].*$/, "")
    .replace(/^(learn\.microsoft\.com)\/[a-z]{2}-[a-z]{2}(?=\/)/i, "$1")
    .replace(/\/content-section-(0|overview)$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

/** Të zgjedhurat me dorë të parat; nga të sjellat hiqen dyfishimet (me të zgjedhurat dhe mes vete). */
export function bashkoBurimet(teZgjedhura: readonly Burimi[], teSjella: readonly Burimi[]): Burimi[] {
  const pare = new Set(teZgjedhura.map((b) => celesiILidhjes(b.url)));
  const dalja = [...teZgjedhura];
  for (const b of teSjella) {
    const celesi = celesiILidhjes(b.url);
    if (pare.has(celesi)) continue;
    pare.add(celesi);
    dalja.push(b);
  }
  return dalja;
}

/** Etiketa e burimit që del te çdo artikull: platforma ku hapet. */
export function etiketaEPrejardhjes(b: Pick<Burimi, "url" | "nga" | "prejardhja">): string {
  if (b.prejardhja) return EMRAT_E_PREJARDHJES[b.prejardhja];
  if (eshteNeYouTube(b.url)) return "YouTube";
  if (b.url.startsWith("https://learn.microsoft.com/")) return "Microsoft Learn";
  if (b.url.startsWith("https://www.freecodecamp.org/")) return "freeCodeCamp";
  if (b.url.startsWith("https://www.open.edu/")) return "OpenLearn";
  return b.nga;
}

export const eshteNeYouTube = (url: string): boolean => lexoLidhjenYouTube(url) !== null;

// ---------- Renditja sipas mungesave të përdoruesit ----------

export type KontekstiIRenditjes = {
  /** aftësia → sa punë të synuara e kërkojnë dhe s'e ke (nga `gati`). */
  mungesat: ReadonlyMap<string, number>;
  /** Aftësitë që profili ("Na trego për veten", profili-kontekst.ts) thotë se i ke. */
  teProfilit: ReadonlySet<string>;
};

export function peshatEMungesave(punet: readonly PunaESynuar[], aftesite: readonly Aftesia[]): Map<string, number> {
  const peshat = new Map<string, number>();
  for (const puna of punet) {
    const tePunes = new Set(puna.mungon.flatMap((m) => aftesiteNgaTeksti(m.aftesia, aftesite)));
    for (const id of tePunes) peshat.set(id, (peshat.get(id) ?? 0) + 1);
  }
  return peshat;
}

/** Emrat e lirë të profilit ("React", "SQL") → id-të e aftësive të Mëso-s. */
export function aftesiteEProfilit(emrat: readonly string[], aftesite: readonly Aftesia[]): Set<string> {
  return new Set(emrat.flatMap((e) => aftesiteNgaTeksti(e, aftesite)));
}

/**
 * Së pari çka të mungon (ato që i kërkojnë më shumë punë të parat), pastaj tjerat; ato që profili thotë se i ke
 * shkojnë në fund të grupit të vet (mbase mungojnë vetëm te CV-ja). Brenda barazimit ruhet renditja hyrëse.
 */
export function renditSipasMungesave<T>(xs: readonly T[], idJa: (x: T) => string, k: KontekstiIRenditjes): T[] {
  return xs
    .map((x, i) => {
      const id = idJa(x);
      const pesha = k.mungesat.get(id) ?? 0;
      return { x, k: [pesha > 0 ? 0 : 1, k.teProfilit.has(id) ? 1 : 0, -pesha, i] };
    })
    .sort((a, b) => krahaso(a.k, b.k))
    .map((a) => a.x);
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

/** Riprovimi vlen si sukses vetëm kur serveri e ka të njëjtën certifikatë. */
export function certifikataENjejte(a: CertifikataERe, b: CertifikataERe): boolean {
  return a.emri === b.emri && a.leshuesi === b.leshuesi && a.data_leshimit === b.data_leshimit && a.url === b.url;
}
