// dergo-njoftim: logjika (pa Deno.serve, që testet ta thërrasin me varësi të rreme).
//
// Kush e thërret: VETËM baza e të dhënave (trigger-at dhe cron-i te migrimi 20261129140000_njoftimet.sql, përmes pg_net),
// me header-in "x-njoftimet-sekreti" = sekreti NJOFTIMET_SEKRETI (Edge) = njoftimet_sekreti (Vault). App-i s'e thërret.
//
// Çfarë bën: merr token-at Expo të përdoruesve (tabela pajisjet, vetëm njoftimet_aktive), dërgon një push me Expo Push
// API (falas) në grupe deri në 100, dhe fshin token-at që Expo i kthen "DeviceNotRegistered" (app-i u çinstalua).
//
// Privatësia: teksti i push-it është FIKS sipas llojit dhe s'ka asnjë të dhënë personale (as kompaninë, as emrin, as
// tekstin e mesazhit), sepse shfaqet në ekranin e kyçur. Të dhënat shtesë kanë vetëm llojin dhe id-në e ftesës (uuid).

export const URL_EXPO = "https://exp.host/--/api/v2/push/send";
/** Expo pranon deri në 100 mesazhe në një kërkesë. */
export const MADHESIA_E_GRUPIT = 100;
/** Sa përdorues në një thirrje (cron-i i punëve dërgon shumë njëherësh). */
export const MAKS_PERDORUES = 1000;

export type LlojiINjoftimit = "ftese" | "mesazh" | "punet";

export const TEKSTET: Record<LlojiINjoftimit, { title: string; body: string }> = {
  ftese: { title: "Ftesë e re", body: "Ke një ftesë të re nga një kompani." },
  mesazh: { title: "Mesazh i ri", body: "Mesazh i ri në bisedë." },
  punet: { title: "Punë të reja për ty", body: "Sot ka punë të reja që i përshtaten profilit tënd." },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,}\]$/;

export type KerkesaENjoftimit = { lloji: LlojiINjoftimit; user_ids: string[]; ftesa_id: string | null };

/** Trupi i kërkesës, i kontrolluar; string = gabimi për përgjigjen 400. */
export function lexoKerkesen(v: unknown): KerkesaENjoftimit | string {
  if (typeof v !== "object" || v === null) return "Trupi duhet të jetë JSON.";
  const o = v as Record<string, unknown>;
  if (typeof o.lloji !== "string" || !(o.lloji in TEKSTET)) return "Lloji s'njihet.";
  if (!Array.isArray(o.user_ids) || o.user_ids.length === 0) return "Mungojnë përdoruesit.";
  const ids = [...new Set(o.user_ids.filter((x): x is string => typeof x === "string" && UUID.test(x)))];
  if (ids.length === 0 || ids.length !== new Set(o.user_ids).size) return "Një id përdoruesi s'është e vlefshme.";
  if (ids.length > MAKS_PERDORUES) return `Maksimumi ${MAKS_PERDORUES} përdorues në një thirrje.`;
  const ftesa = o.ftesa_id;
  if (ftesa !== undefined && ftesa !== null && (typeof ftesa !== "string" || !UUID.test(ftesa))) return "ftesa_id s'është e vlefshme.";
  return { lloji: o.lloji as LlojiINjoftimit, user_ids: ids, ftesa_id: typeof ftesa === "string" ? ftesa : null };
}

/** Krahasim me kohë konstante (si te portalet): sekreti s'zbulohet shkronjë pas shkronje. */
export function teBarabarta(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let ndryshimi = 0;
  for (let i = 0; i < ea.length; i++) ndryshimi |= ea[i] ^ eb[i];
  return ndryshimi === 0;
}

export function copa<T>(xs: T[], n: number): T[][] {
  const dalja: T[][] = [];
  for (let i = 0; i < xs.length; i += n) dalja.push(xs.slice(i, i + n));
  return dalja;
}

export type RaportiIDergimit = { derguar: number; gabime: number; teHequr: number; grupe: number };

/**
 * Dërgon një push për çdo token, në grupe deri në 100. Kthen token-at që Expo i shënoi "DeviceNotRegistered"
 * (përgjigjja e Expo-s ka të njëjtin rend si mesazhet). Një grup që dështon krejt s'i ndal grupet e tjera.
 */
export async function dergoTeExpo(opts: {
  tokenat: string[];
  lloji: LlojiINjoftimit;
  ftesaId: string | null;
  fetchFn: typeof fetch;
  celesiExpo?: string;
}): Promise<{ raporti: RaportiIDergimit; teSkaduar: string[] }> {
  const tekstet = TEKSTET[opts.lloji];
  const data = opts.ftesaId ? { lloji: opts.lloji, ftesa_id: opts.ftesaId } : { lloji: opts.lloji };
  const teVlefshem = [...new Set(opts.tokenat.filter((t) => TOKEN.test(t)))];
  const raporti: RaportiIDergimit = { derguar: 0, gabime: 0, teHequr: 0, grupe: 0 };
  const teSkaduar: string[] = [];
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate",
    "Content-Type": "application/json",
  };
  if (opts.celesiExpo) headers.Authorization = `Bearer ${opts.celesiExpo}`;

  for (const grupi of copa(teVlefshem, MADHESIA_E_GRUPIT)) {
    raporti.grupe++;
    const mesazhet = grupi.map((to) => ({ to, title: tekstet.title, body: tekstet.body, sound: "default", priority: "high", data }));
    let trupi: unknown;
    try {
      const r = await opts.fetchFn(URL_EXPO, {
        method: "POST",
        headers,
        body: JSON.stringify(mesazhet),
        signal: AbortSignal.timeout(15_000),
      });
      trupi = await r.json().catch(() => null);
      if (!r.ok) {
        raporti.gabime += grupi.length;
        console.error(`[dergo-njoftim] Expo ktheu HTTP ${r.status} për një grup prej ${grupi.length}.`);
        continue;
      }
    } catch {
      raporti.gabime += grupi.length;
      console.error(`[dergo-njoftim] Expo s'u përgjigj për një grup prej ${grupi.length}.`);
      continue;
    }
    const biletat = (trupi as { data?: unknown } | null)?.data;
    if (!Array.isArray(biletat)) {
      raporti.gabime += grupi.length;
      continue;
    }
    grupi.forEach((token, i) => {
      const b = biletat[i] as { status?: unknown; details?: { error?: unknown } } | undefined;
      if (b?.status === "ok") {
        raporti.derguar++;
        return;
      }
      raporti.gabime++;
      if (b?.details?.error === "DeviceNotRegistered") teSkaduar.push(token);
    });
  }
  raporti.teHequr = teSkaduar.length;
  return { raporti, teSkaduar };
}

/** Varësitë që index.ts i jep me Supabase dhe fetch të vërtetë, dhe testet me të rreme. */
export type Varesite = {
  sekreti: string | undefined;
  /** Token-at aktivë (njoftimet_aktive) të këtyre përdoruesve. */
  lexoTokenat: (userIds: string[]) => Promise<string[]>;
  fshiTokenat: (tokenat: string[]) => Promise<void>;
  fetchFn: typeof fetch;
  celesiExpo?: string;
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/** I gjithë funksioni: auth me sekretin, leximi i token-ave, dërgimi, pastrimi. Asnjë id apo token në log. */
export async function trajto(req: Request, v: Varesite): Promise<Response> {
  if (req.method !== "POST") return json({ error: "Vetëm POST." }, 405);
  if (!v.sekreti) return json({ error: "Mungon NJOFTIMET_SEKRETI." }, 500);
  if (!teBarabarta(req.headers.get("x-njoftimet-sekreti") ?? "", v.sekreti)) return json({ error: "Jo i autorizuar." }, 401);

  let trupi: unknown;
  try {
    trupi = await req.json();
  } catch {
    return json({ error: "Trupi duhet të jetë JSON." }, 400);
  }
  const k = lexoKerkesen(trupi);
  if (typeof k === "string") return json({ error: k }, 400);

  let tokenat: string[];
  try {
    tokenat = await v.lexoTokenat(k.user_ids);
  } catch {
    console.error("[dergo-njoftim] Token-at s'u lexuan.");
    return json({ error: "Token-at s'u lexuan." }, 500);
  }
  if (tokenat.length === 0) return json({ derguar: 0, gabime: 0, teHequr: 0, grupe: 0 });

  const { raporti, teSkaduar } = await dergoTeExpo({
    tokenat,
    lloji: k.lloji,
    ftesaId: k.ftesa_id,
    fetchFn: v.fetchFn,
    celesiExpo: v.celesiExpo,
  });
  if (teSkaduar.length) {
    try {
      await v.fshiTokenat(teSkaduar);
    } catch {
      console.error("[dergo-njoftim] Token-at e skaduar s'u fshinë; provohen herën tjetër.");
    }
  }
  return json(raporti);
}
