// Fshirja e llogarisë: rregullat, pa asnjë import, që testet t'i provojnë pa rrjet. index.ts i lidh me Supabase-in.
//
// Rregulli kryesor: id-ja që fshihet vjen VETËM nga sesioni i verifikuar i thirrësit. Trupi i kërkesës s'zgjedh dot
// asgjë; ai mban vetëm fjalën e konfirmimit, që një thirrje e rastësishme të mos fshijë llogari.

export const KONFIRMIMI = "FSHIJE";
/** Bucket-et private ku çdo përdorues ka dosjen e vet "<user_id>/…": CV-të, fotoja e profilit dhe Dosja ime. */
export const BUCKETS = ["cv", "fotot", "dokumentet"] as const;
export type Bucket = (typeof BUCKETS)[number];
const MESAZHI_I_BUCKETIT: Record<Bucket, string> = {
  cv: "Llogaria s'u fshi: skedarët e CV-së s'u fshinë. Provo përsëri.",
  fotot: "Llogaria s'u fshi: fotoja e profilit s'u fshi. Provo përsëri.",
  dokumentet: "Llogaria s'u fshi: dokumentet e Dosjes s'u fshinë. Provo përsëri.",
};
const FAQJA = 100;
const MAKS_FAQE = 100; // 10 000 skedarë për llogari: më shumë se kaq do të thotë se diçka s'po fshihet
const MAKS_THELLESIA = 5;

export const KOKAT = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

export type Zeri = { emri: string; dosje: boolean };

export type Varesite = {
  /** Pyet serverin e Auth-it kush është pas këtij tokeni; null kur tokeni s'vlen. */
  kushEshte(jwt: string): Promise<{ id: string; email: string | null } | null>;
  /** Hyrjet e para të një dosjeje te Storage (gjithmonë nga fillimi). Hedh gabim kur leximi dështon. */
  listo(bucket: Bucket, dosja: string, kufiri: number): Promise<Zeri[]>;
  /** Hedh gabim kur fshirja dështon. */
  fshiSkedaret(bucket: Bucket, rruget: string[]): Promise<void>;
  /** Fshin përdoruesin te Auth; tabelat e tij zhduken me "on delete cascade". Hedh gabim kur dështon. */
  fshiPerdoruesin(id: string): Promise<void>;
  /** Email-at (me shkronja të vogla) që s'fshihen dot nga app-i, p.sh. llogaritë demo. */
  teMbrojtura: readonly string[];
  shenoGabimin?(hapi: string, gabimi: unknown): void;
};

const pergjigje = (trupi: unknown, status: number) => new Response(JSON.stringify(trupi), { status, headers: KOKAT });
const gabim = (mesazhi: string, status: number) => pergjigje({ error: mesazhi }, status);

/** Fshin çdo skedar brenda dosjes (edhe nëndosjet). Kthen sa skedarë u fshinë. */
export async function fshiDosjen(v: Varesite, bucket: Bucket, dosja: string, thellesia = 0): Promise<number> {
  if (thellesia > MAKS_THELLESIA) throw new Error("Dosje shumë e thellë.");
  let fshire = 0;
  for (let faqja = 0; faqja < MAKS_FAQE; faqja++) {
    const zerat = await v.listo(bucket, dosja, FAQJA);
    if (zerat.length === 0) return fshire;
    for (const z of zerat.filter((z) => z.dosje)) fshire += await fshiDosjen(v, bucket, `${dosja}/${z.emri}`, thellesia + 1);
    const skedaret = zerat.filter((z) => !z.dosje).map((z) => `${dosja}/${z.emri}`);
    if (skedaret.length > 0) {
      await v.fshiSkedaret(bucket, skedaret);
      fshire += skedaret.length;
    }
  }
  throw new Error("Skedarët s'po mbarojnë: ndalim para se të fshihet llogaria.");
}

export async function trajto(req: Request, v: Varesite): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: KOKAT });
  if (req.method !== "POST") return gabim("Metoda s'lejohet.", 405);

  const header = req.headers.get("Authorization") ?? "";
  const jwt = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  if (!jwt) return gabim("Hyr në llogari për ta përdorur këtë.", 401);

  let perdoruesi: { id: string; email: string | null } | null;
  try {
    perdoruesi = await v.kushEshte(jwt);
  } catch (e) {
    v.shenoGabimin?.("auth", e);
    return gabim("S'u verifikua llogaria. Provo përsëri.", 500);
  }
  if (!perdoruesi) return gabim("Sesioni ka skaduar. Hyr përsëri.", 401);

  const trupi: unknown = await req.json().catch(() => null);
  const konfirmo = trupi && typeof trupi === "object" ? (trupi as Record<string, unknown>).konfirmo : undefined;
  if (konfirmo !== KONFIRMIMI) return gabim("Mungon konfirmimi i fshirjes.", 400);

  // Pa listë, llogaritë demo s'do të mbroheshin dot: fshirja mbetet e mbyllur për të gjithë (fail safe).
  if (v.teMbrojtura.length === 0) {
    v.shenoGabimin?.("konfigurimi", "mungon LLOGARI_TE_MBROJTURA");
    return gabim("Fshirja e llogarisë s'është gati ende.", 503);
  }

  if (perdoruesi.email && v.teMbrojtura.includes(perdoruesi.email.toLowerCase())) {
    return gabim("Kjo është llogari prove dhe s'mund të fshihet nga app-i.", 403);
  }
  // Dosja e Storage-it = id-ja (policy "cv_storage_shto_own"). Një id bosh ose me "/" do të prekte dosje të tjera.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(perdoruesi.id)) {
    v.shenoGabimin?.("id", "id e papritur");
    return gabim("Llogaria s'u fshi. Provo përsëri.", 500);
  }

  // Skedarët e parë (CV-të, pastaj fotoja): nëse dështojnë, llogaria mbetet dhe prova tjetër i gjen. E kundërta do të
  // linte PDF ose foto pa pronar.
  for (const bucket of BUCKETS) {
    try {
      await fshiDosjen(v, bucket, perdoruesi.id);
    } catch (e) {
      v.shenoGabimin?.(`storage:${bucket}`, e);
      return gabim(MESAZHI_I_BUCKETIT[bucket], 500);
    }
  }
  try {
    await v.fshiPerdoruesin(perdoruesi.id);
  } catch (e) {
    v.shenoGabimin?.("perdoruesi", e);
    return gabim("Llogaria s'u fshi. Provo përsëri.", 500);
  }
  return pergjigje({ fshire: true }, 200);
}
