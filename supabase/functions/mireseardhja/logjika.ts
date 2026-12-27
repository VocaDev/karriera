// mireseardhja: rregullat, pa Deno.serve dhe pa rrjet (testet japin varësi të rreme).
import { type Emaili, type LlojiILlogarise, ndertoEmailin } from "./emaili.ts";

/** Vetëm llogaritë e reja: kush e ka hapur para më shumë se një dite s'merr "mirë se erdhe". */
export const MOSHA_MAKS_MS = 24 * 60 * 60 * 1000;
/**
 * Gmail-i lejon rreth 500 email në ditë dhe nga i njëjti shkojnë edhe kodet e fjalëkalimit. Kur në 24 orë hapen më shumë
 * llogari se kaq, mirëseardhja ndalet, që kodet të vazhdojnë.
 */
export const LLOGARI_MAKS_NE_DITE = 200;

/** Vetëm adresa të thjeshta: pa thonjëza, komente, presje ose hapësira, që email-i të shkojë saktësisht te një marrës. */
const ADRESA = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

export type Llogaria = {
  id: string;
  email: string | null;
  krijuarMe: string;
  emri: unknown;
  organizata: unknown;
  lloji: LlojiILlogarise | null; // nga public.profiles, jo nga kërkesa
  derguar: boolean;
};

export type Varesite = {
  kush(jwt: string): Promise<Llogaria | null>;
  llogariTeReja(ngaKur: string): Promise<number>;
  /** Shënon llogarinë para dërgimit, që dy thirrje të njëpasnjëshme të mos dërgojnë dy herë. */
  sheno(id: string, derguar: boolean): Promise<void>;
  dergo(te: string, e: Emaili): Promise<void>;
  tani(): number;
  shenoGabimin(hapi: string): void;
};

export type Pergjigjja = { status: number; trupi: { derguar: boolean; arsyeja?: string } };
const jo = (status: number, arsyeja: string): Pergjigjja => ({ status, trupi: { derguar: false, arsyeja } });

export async function trajto(metoda: string, autorizimi: string | null, v: Varesite): Promise<Pergjigjja> {
  if (metoda !== "POST") return jo(405, "metoda");
  const jwt = autorizimi?.startsWith("Bearer ") ? autorizimi.slice(7).trim() : "";
  if (!jwt) return jo(401, "sesioni");
  try {
    const l = await v.kush(jwt);
    if (!l) return jo(401, "sesioni");
    if (!l.email || !ADRESA.test(l.email) || !l.lloji) return jo(200, "pa_adrese");
    if (l.derguar) return jo(200, "derguar_me_pare");
    const mosha = v.tani() - Date.parse(l.krijuarMe);
    if (!(mosha >= -60_000 && mosha <= MOSHA_MAKS_MS)) return jo(200, "llogari_e_vjeter");
    if ((await v.llogariTeReja(new Date(v.tani() - MOSHA_MAKS_MS).toISOString())) > LLOGARI_MAKS_NE_DITE) return jo(200, "kufiri");

    await v.sheno(l.id, true);
    try {
      await v.dergo(l.email, ndertoEmailin({ lloji: l.lloji, emri: String(l.emri ?? ""), organizata: String(l.organizata ?? "") }));
    } catch {
      v.shenoGabimin("dergimi");
      await v.sheno(l.id, false);
      return jo(502, "dergimi");
    }
    return { status: 200, trupi: { derguar: true } };
  } catch {
    v.shenoGabimin("te_dhenat");
    return jo(500, "gabim");
  }
}
