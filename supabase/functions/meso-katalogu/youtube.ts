// YouTube Data API v3 → rreshtat e meso_katalogu. `fetch` jepet nga thirrësi: tests/meso-katalogu.test.mjs.
//
// Kuota: VETËM playlistItems.list (1 njësi) dhe, për burimet "kanal", channels.list (1 njësi) për listën e ngarkimeve.
// KURRË search.list (100 njësi). Një faqe (deri 50 video) për burim: 30 burime ≈ 31 njësi nga 10.000 në ditë.
// Çelësi shkon te header-i x-goog-api-key, jo te URL-ja, që të mos dalë te log-et ose te mesazhet e gabimit.
//
// Rregullat e YouTube-it (Developer Policies, III.E.4 dhe branding):
//   · të dhënat pa leje të përdoruesit s'ruhen më gjatë se 30 ditë pa u rifreskuar: funksioni i rifreskon çdo javë,
//     cron-i "meso-youtube-30-dite" i fshin të vjetrat dhe RLS-i s'i kthen;
//   · titulli dhe fotoja ruhen siç vijnë, pa ndryshime; app-i e shkruan "YouTube" dhe emrin e kanalit te çdo video;
//   · video hapet te YouTube (app-i ose faqja), s'shkarkohet dhe s'luhet jashtë player-it të tyre;
//   · app-i lidh Kushtet e YouTube-it dhe Privatësinë e Google-it.
// Linku i gjallë kontrollohet me oEmbed (pa çelës, pa kuotë).
import type { Rreshti } from "./tipet.ts";

export const API = "https://www.googleapis.com/youtube/v3";

export type Kanali = {
  id: string;
  lloji: "kanal" | "playliste";
  emri: string;
  gjuha: "sq" | "en";
  aftesite: string[];
  maks: number;
};

type Marresi = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

const eshteTekst = (v: unknown): v is string => typeof v === "string";
const objekt = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

/** Gabimi i API-së me arsyen e vet (p.sh. "quotaExceeded"), pa URL dhe pa çelës. */
export class GabimYouTube extends Error {
  readonly status: number;
  readonly arsyeja: string;
  constructor(status: number, arsyeja: string) {
    super(`YouTube ${status}${arsyeja ? ` (${arsyeja})` : ""}`);
    this.name = "GabimYouTube";
    this.status = status;
    this.arsyeja = arsyeja;
  }
  /** Kuota mbaroi ose çelësi s'pranohet: s'ka kuptim të vazhdohet me burimet tjera. */
  get ndalon(): boolean {
    return /quota|keyInvalid|API_KEY|forbidden|accessNotConfigured/i.test(this.arsyeja) || this.status === 401;
  }
}

async function thirr(merr: Marresi, rruga: string, celesi: string): Promise<Record<string, unknown>> {
  const r = await merr(`${API}/${rruga}`, { headers: { "x-goog-api-key": celesi }, signal: AbortSignal.timeout(20_000) });
  const trupi = objekt(await r.json().catch(() => null));
  if (!r.ok) {
    const gabimi = objekt(trupi.error);
    const iPari = objekt(Array.isArray(gabimi.errors) ? gabimi.errors[0] : null);
    throw new GabimYouTube(r.status, eshteTekst(iPari.reason) ? iPari.reason : eshteTekst(gabimi.status) ? gabimi.status : "");
  }
  return trupi;
}

/** Lista e ngarkimeve të një kanali (channels.list, 1 njësi). */
export async function listaENgarkimeve(merr: Marresi, kanaliId: string, celesi: string): Promise<string> {
  const trupi = await thirr(merr, `channels?part=contentDetails&id=${encodeURIComponent(kanaliId)}`, celesi);
  const iPari = objekt(Array.isArray(trupi.items) ? trupi.items[0] : null);
  const ngarkimet = objekt(objekt(iPari.contentDetails).relatedPlaylists).uploads;
  if (!eshteTekst(ngarkimet) || !ngarkimet) throw new GabimYouTube(404, "channelNotFound");
  return ngarkimet;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Përgjigjja e playlistItems.list → rreshtat. Videot private ose të fshira s'hyjnë. */
export function rreshtatNgaPlaylista(trupi: unknown, kanali: Kanali): Rreshti[] {
  const items = objekt(trupi).items;
  if (!Array.isArray(items)) throw new Error("playlistItems.list s'ka formën e pritur (items).");
  return items.flatMap((v, i): Rreshti[] => {
    const snippet = objekt(objekt(v).snippet);
    const videoId = objekt(snippet.resourceId).videoId;
    const titulli = snippet.title;
    if (objekt(objekt(v).status).privacyStatus !== "public") return [];
    if (!eshteTekst(videoId) || !VIDEO_ID.test(videoId) || !eshteTekst(titulli) || !titulli.trim()) return [];
    const fotot = objekt(snippet.thumbnails);
    const foto = objekt(fotot.medium).url ?? objekt(fotot.default).url;
    return [
      {
        id: `yt.${videoId}`,
        burimi: "youtube",
        lloji: "video",
        titulli: titulli.slice(0, 300),
        pershkrimi: null, // vetëm sa i duhet listës
        lidhja: `https://www.youtube.com/watch?v=${videoId}`,
        kohezgjatja: null,
        niveli: null,
        gjuha: kanali.gjuha,
        aftesite: kanali.aftesite.slice(0, 8),
        autori: eshteTekst(snippet.videoOwnerChannelTitle) ? snippet.videoOwnerChannelTitle.slice(0, 200) : kanali.emri,
        foto: eshteTekst(foto) && foto.startsWith("https://") ? foto : null,
        jo_komerciale: false,
        renditja: i,
      },
    ];
  });
}

export async function videotEKanalit(merr: Marresi, kanali: Kanali, celesi: string): Promise<Rreshti[]> {
  const lista = kanali.lloji === "kanal" ? await listaENgarkimeve(merr, kanali.id, celesi) : kanali.id;
  const maks = Math.max(1, Math.min(50, Math.floor(kanali.maks)));
  const trupi = await thirr(
    merr,
    `playlistItems?part=snippet,status&maxResults=${maks}&playlistId=${encodeURIComponent(lista)}`,
    celesi,
  );
  return rreshtatNgaPlaylista(trupi, kanali);
}

/** E njëjta video në dy lista: një rresht, me aftësitë e të dyjave (renditja e së parës). */
export function bashkoVideot(rreshtat: readonly Rreshti[]): Rreshti[] {
  const harta = new Map<string, Rreshti>();
  for (const r of rreshtat) {
    const para = harta.get(r.id);
    if (!para) harta.set(r.id, { ...r, aftesite: [...r.aftesite] });
    else para.aftesite = [...new Set([...para.aftesite, ...r.aftesite])].slice(0, 8);
  }
  return [...harta.values()];
}

export type Gjallia = "gjalle" | "vdekur" | "e-panjohur";

/** oEmbed: 200 = hapet; 401/403/404 = private, e fshirë ose pa leje; çdo gjë tjetër (429, 5xx, rrjeti) = s'dihet. */
export async function kontrolloMeOEmbed(merr: Marresi, lidhja: string): Promise<Gjallia> {
  try {
    const r = await merr(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(lidhja)}`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (r.ok) return "gjalle";
    return r.status === 400 || r.status === 401 || r.status === 403 || r.status === 404 ? "vdekur" : "e-panjohur";
  } catch {
    return "e-panjohur";
  }
}
