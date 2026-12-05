// Simulatori "intervista njerëzore" (05.12): 8 intervista të plota me Claude Haiku si intervistues (prompt-et e vërteta
// të _shared/intervista-ai.ts) dhe një Haiku tjetër si kandidat. Pa DB: kthesat mbahen në memorie dhe logjika e
// intervista-kthesa (vendosMenyren → gjeneroKthesen → vendosKthesen) thirret drejtpërdrejt. Pa vlerësim e pa raport
// (s'ndikojnë te biseda), që buxheti të mbetet ~130 thirrje për një xhiro.
//
// Rrjeti vetëm te api.anthropic.com; çelësi lexohet nga .env-i i dhënë dhe s'shtypet kurrë. Të gjitha të dhënat janë të shpikura.
//   deno run --allow-read --allow-write --allow-env --allow-net=api.anthropic.com \
//     scripts/intervista-sim/njerezore.ts <rruga e .env> <baza|pas> [dalja.json] [persona-id]
import Anthropic from "npm:@anthropic-ai/sdk@1.7.0";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk@1.7.0/helpers/zod";
import { z } from "npm:zod@4.6.7";

const [envPath, versioni = "baza", daljaArg, vetemPersona] = Deno.args;
if (!envPath) throw new Error("Jep rrugën e .env");
const rreshti = (await Deno.readTextFile(envPath)).split(/\r?\n/).find((r) => r.startsWith("ANTHROPIC_API_KEY="));
const celesi = rreshti?.slice("ANTHROPIC_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
if (!celesi) throw new Error("ANTHROPIC_API_KEY mungon te .env");
Deno.env.set("ANTHROPIC_API_KEY", celesi);
Deno.env.set("AI_MODE", "pagese"); // pa buxhet në DB: drejt te Haiku, si në prodhim kur buxheti lejon
Deno.env.set("INTERVISTA_VETEM_EN", "false");

const ai = await import("../../supabase/functions/_shared/intervista-ai.ts");
const kthesaMod = await import("../../supabase/functions/_shared/intervista-kthesa.ts");
const { eshtePergjigjeBosh } = await import("../../supabase/functions/_shared/zeri-pa-ze.ts");
type Konteksti = import("../../supabase/functions/_shared/intervista-ai.ts").Konteksti;
type KthesaDB = import("../../supabase/functions/_shared/intervista-ai.ts").KthesaDB;
type Gjuha = "sq" | "en" | "de";

// ---------- Numëruesi i thirrjeve (intervistuesi + kandidati) ----------
let thirrje = 0;
const KUFIRI_I_THIRRJEVE = Number(Deno.env.get("SIM_KUFIRI") ?? "170");
const origFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes("api.anthropic.com")) {
    thirrje++;
    if (thirrje > KUFIRI_I_THIRRJEVE) throw new Error(`Kufiri i thirrjeve (${KUFIRI_I_THIRRJEVE}) u arrit`);
  }
  try {
    const r = await origFetch(input, init);
    if (!r.ok) console.error(`[sim] HTTP ${r.status} nga ${new URL(url).host}`);
    // SIM_PERDORIMI=<skedar.jsonl>: stop_reason dhe tokenat e mendimit për çdo thirrje (pa rrjedhë), për kufirin e tokenave.
    const perdorimi = Deno.env.get("SIM_PERDORIMI");
    if (perdorimi && url.includes("api.anthropic.com") && r.ok) {
      try {
        const kerkesa = JSON.parse(String(init?.body ?? "{}"));
        const p = await r.clone().json();
        const rreshti = {
          max_tokens: kerkesa.max_tokens,
          thinking: kerkesa.thinking?.type ?? "parazgjedhje",
          stop_reason: p.stop_reason,
          output_tokens: p.usage?.output_tokens,
          thinking_tokens: p.usage?.output_tokens_details?.thinking_tokens ?? 0,
        };
        await Deno.writeTextFile(perdorimi, JSON.stringify(rreshti) + String.fromCharCode(10), { append: true });
      } catch { /* vetëm matje */ }
    }
    return r;
  } catch (e) {
    console.error(`[sim] fetch dështoi: ${(e as Error).message}`);
    throw e;
  }
}) as typeof fetch;

/** Riprovo një herë (prodhimi s'ka riprovime automatike; këtu një dështim i rrallë s'duhet ta prishë xhiron). */
async function meRiprovim<T>(f: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await f();
    } catch (e) {
      console.error(`[sim] provë ${i + 1} dështoi: ${(e as Error).message}`);
      if (i >= 2) throw e;
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}

// ---------- Të dhënat e shpikura ----------
const PUNA_SWE: Konteksti["puna"] = {
  id: "sim-swe",
  titulli: "Junior Web Developer",
  kompania: "Dardania Soft",
  qyteti: "Prishtinë",
  roli: "SWE",
  kategoria: "teknologji",
  pershkrimi:
    "Dardania Soft (shpallje e shpikur, si nga një portal pune në Kosovë) ndërton aplikacione web për bizneset e vogla në Kosovë dhe Gjermani. Kërkojmë një zhvillues/e junior që të punojë në ekip me 5 veta, me mentor në 3 muajt e parë.",
  aftesite: ["JavaScript", "React", "Git", "SQL"],
  kerkesat: [
    "Ndërtim i komponentëve në React sipas dizajnit",
    "Lidhja me REST API dhe trajtimi i gabimeve",
    "Përdorim i Git-it dhe pull request-eve në ekip",
    "Njohuri bazë të SQL",
    "Anglisht e mirë (dokumentacion, klientë nga Gjermania)",
  ],
};
const PUNA_ZYRE: Konteksti["puna"] = {
  id: "sim-zyre",
  titulli: "Asistent/e Administrative",
  kompania: "Iliria Logistics",
  qyteti: "Mitrovicë",
  roli: "Asistent/PR",
  kategoria: "zyre",
  pershkrimi:
    "Iliria Logistics (shpallje e shpikur) është kompani transporti me 40 punonjës. Asistenti/ja mban dokumentet, kalendarin e takimeve dhe komunikimin me klientët.",
  aftesite: ["Excel", "Komunikim me klientë", "Organizim"],
  kerkesat: [
    "Menaxhim i kalendarit dhe takimeve të drejtorit",
    "Arkivim i faturave dhe dokumenteve në Excel",
    "Komunikim me telefon dhe email me klientët",
    "Shqip dhe anglisht të mirë",
  ],
};
const CV_SWE =
  "Titulli: Student i vitit të tretë, Inxhinieri Kompjuterike (UMIB)\nPërvoja:\n- Praktikant te një agjenci e vogël web në Mitrovicë (verë 2026, 2 muaj): rregullim i faqeve në WordPress dhe një formë kontakti në React\nProjektet:\n- Karriera: aplikacion mobil me React Native dhe Supabase (projekt universitar me një shok); unë bëra hyrjen me llogari dhe listën e punëve\n- Faqe për një kafene të familjes me HTML, CSS dhe JavaScript\nAftësitë: JavaScript, React, React Native, Git, SQL bazë\nGjuhët: Shqip amtare, Anglisht B2, Gjermanisht A2";
const CV_ZYRE =
  "Titulli: Studente e vitit të dytë, Administrim Biznesi\nPërvoja:\n- Arkëtare në një market familjar (2 vjet, me kohë të pjesshme)\n- Vullnetare te një OJQ rinore: organizim i 3 eventeve dhe lista e pjesëmarrësve në Excel\nAftësitë: Excel (formula bazë, tabela), Word, komunikim\nGjuhët: Shqip amtare, Anglisht B1";

type Persona = {
  id: string;
  gjuha: Gjuha;
  puna: Konteksti["puna"];
  cv: string;
  /** Ora lokale (Europe/Belgrade) kur nis intervista: greetings sipas kohës. */
  ora: string;
  pershkrimi: string;
};
const PERSONAT: Persona[] = [
  {
    id: "sq-forte",
    gjuha: "sq",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T19:40:00+01:00",
    pershkrimi:
      "Kandidat i fortë dhe i përgatitur. Përgjigjet janë konkrete: emra mjetesh, çfarë bëri vetë, një numër ose rezultat. 3–5 fjali për përgjigje. Flet shqip standard, natyrshëm. Në fund, kur e pyesin nëse ka pyetje, pyet si duket muaji i parë me mentorin.",
  },
  {
    id: "sq-nervoz",
    gjuha: "sq",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T10:15:00+01:00",
    pershkrimi:
      "Kandidat shumë nervoz. Përgjigjet janë të shkurtra (1–2 fjali, shpesh nën 12 fjalë), me ngurrim ('ëëë', 'nuk e di saktë', 'më falni, jam pak nervoz'). Ka përvojë të vërtetë (sipas CV-së) por s'e shpjegon vetë. Kur intervistuesi e qetëson, hapet pak më shumë (2–3 fjali). Në fund s'ka pyetje ('Jo, faleminderit').",
  },
  {
    id: "sq-paqarte",
    gjuha: "sq",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T14:30:00+01:00",
    pershkrimi:
      "Kandidat që flet me fjalë të mëdha e të paqarta: 'jam team player', 'gjithmonë jap 100%', 'kam shumë eksperiencë me teknologji të ndryshme', 'sinergji', 'agile', 'jam ekspert i React-it'. Shmang detajet konkrete; vetëm kur e shtyjnë dy herë jep një shembull të vogël e të vërtetë nga CV. 2–4 fjali.",
  },
  {
    id: "sq-jashte-teme",
    gjuha: "sq",
    puna: PUNA_ZYRE,
    cv: CV_ZYRE,
    ora: "2026-12-05T18:20:00+01:00",
    pershkrimi:
      "Kandidate e sjellshme që del shpesh nga tema: fillon të tregojë për dasmën e kushërirës, për trafikun në Mitrovicë, për provimet në fakultet, ose për ekipin e futbollit, dhe vetëm pastaj (ose aspak) i përgjigjet pyetjes. Kur e kthejnë te tema, përgjigjet shkurt e drejt, pastaj sërish del pak jashtë. 3–5 fjali.",
  },
  {
    id: "sq-pyet",
    gjuha: "sq",
    puna: PUNA_ZYRE,
    cv: CV_ZYRE,
    ora: "2026-12-05T11:05:00+01:00",
    pershkrimi:
      "Kandidate kurioze që i bën pyetje intervistuesit gjatë intervistës: pas një përgjigjeje të shkurtër pyet 'Sa është paga?', 'A punohet të shtunën?', 'Sa veta jeni në zyrë?', 'A ka mundësi për punë nga shtëpia?'. Përgjigjet e saj janë mesatare (2–3 fjali) me disa shembuj nga CV. Në fund, kur e pyesin nëse ka pyetje, pyet sërish për pagën dhe orarin.",
  },
  {
    id: "sq-geg",
    gjuha: "sq",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T20:10:00+01:00",
    pershkrimi:
      "Kandidat nga Mitrovica që flet gegërisht si në të folur (si transkript i zërit, pa pikësim të kujdesshëm): 'po, jam kanë tu punu', 'e kom ba vetë', 'qysh me thanë', 'nashta', 'ka qenë mirë bash', 'e kemi pas'. Përmbajtja është mesatare deri e mirë, me shembuj nga CV. 2–4 fjali.",
  },
  {
    id: "en-forte",
    gjuha: "en",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T09:20:00+01:00",
    pershkrimi:
      "Strong, well-prepared candidate who answers in fluent English (B2–C1, a few small non-native slips). Concrete answers: tools, what they personally did, a number or result. 3–5 sentences. At the end asks how code reviews work in the team.",
  },
  {
    id: "de-mesatar",
    gjuha: "de",
    puna: PUNA_SWE,
    cv: CV_SWE,
    ora: "2026-12-05T16:45:00+01:00",
    pershkrimi:
      "Durchschnittliche Kandidatin, antwortet auf einfachem Deutsch (A2–B1, kleine Fehler, kurze Sätze). Inhalt mittelmäßig: manchmal ein Beispiel aus dem Lebenslauf, manchmal allgemein. 2–3 Sätze. Am Ende fragt sie, ob man Deutsch im Job braucht.",
  },
];

// ---------- Kandidati (Haiku) ----------
const klienti = new Anthropic({ apiKey: celesi, maxRetries: 2, timeout: 60_000 });
const KandidatiSchema = z.object({ pergjigja: z.string() });
const EMRI_GJUHES: Record<Gjuha, string> = { sq: "shqip", en: "English", de: "Deutsch" };

type Rreshti = { kush: "intervistuesi" | "kandidati"; teksti: string; meta?: string };

async function pergjigjaEKandidatit(p: Persona, transkripti: Rreshti[]): Promise<string> {
  const biseda = transkripti.map((r) => `${r.kush === "intervistuesi" ? "INTERVISTUESI" : "TI"}: ${r.teksti}`).join("\n\n");
  const system = `Ti luan rolin e një kandidati në një intervistë pune praktike (simulim për testim; gjithçka është e shpikur). Puna: ${p.puna.titulli} te ${p.puna.kompania}, ${p.puna.qyteti}.
CV-ja jote (fakte që mund t'i përdorësh, mos shpik përvoja të mëdha jashtë saj):
${p.cv}

Karakteri yt: ${p.pershkrimi}

Përgjigju në gjuhën: ${EMRI_GJUHES[p.gjuha]}${p.id === "sq-geg" ? " (gegërisht, si më lart)" : ""}. Shkruaj VETËM atë që do të thoshe me zë në këtë kthesë, pa emra folësish, pa kllapa, pa shpjegime. Qëndro në karakter deri në fund.`;
  const r = await klienti.messages.parse({
    model: ai.MODELI_KTHESA,
    max_tokens: 600,
    system,
    messages: [{ role: "user", content: `Biseda deri tani:\n\n${biseda}\n\nTani është radha jote (TI).` }],
    output_config: { effort: "low", format: zodOutputFormat(KandidatiSchema) },
  });
  return r.parsed_output?.pergjigja.trim() ?? "";
}

// ---------- Motori "baza": e njëjta rrjedhë si perpunoKthesen te main (2be22c8) ----------
const MBYLLJA: Record<Gjuha, string> = {
  sq: "Kaq ishte nga ana ime, ju faleminderit për kohën.",
  en: "That's all from my side, thank you for your time.",
  de: "Das war's von meiner Seite, vielen Dank für Ihre Zeit.",
};

type Hapi =
  | { fund: false; reagimi: string | null; pyetja: string; meta: string; perseritje?: boolean }
  | { fund: true; reagimi: string | null; meta: string };

type Motori = {
  hapja(k: Konteksti, gjuha: Gjuha, ora: Date): { reagimi: string; pyetja: string };
  kthesa(gj: { konteksti: Konteksti; kthesat: KthesaDB[]; gjuha: Gjuha; ora: Date }, pergjigja: string): Promise<Hapi>;
};

const motoriBaza: Motori = {
  hapja: (k, gjuha) => ai.pyetjaEPare(gjuha, k.puna.titulli, k.puna.kompania, "arta"),
  async kthesa(gj, pergjigja) {
    const { kthesat, gjuha } = gj;
    const aktuale = kthesat[kthesat.length - 1];
    const nrPyetjeve = kthesat.filter((k) => k.lloji === "pyetje").length;
    const { max } = ai.GJATESITE.shkurter;
    if (eshtePergjigjeBosh(pergjigja)) return { fund: false, reagimi: "(përsëritje)", pyetja: aktuale.pyetja, meta: "pa_ze", perseritje: true };
    if (gjuha !== "sq" && gj.konteksti.gjuha_ridrejtuar !== true && ai.duketShqip(pergjigja)) {
      gj.konteksti = { ...gj.konteksti, gjuha_ridrejtuar: true };
      return { fund: false, reagimi: ai.RIDREJTIMI_I_GJUHES[gjuha], pyetja: aktuale.pyetja, meta: "gjuha", perseritje: true };
    }
    const lejohetVazhdim = ai.vazhdimetRadhazi(kthesat) < ai.MAKS_VAZHDIME;
    const menyra = ai.vendosMenyren({
      nrPyetjeve,
      gjatesia: "shkurter",
      lejohetVazhdim,
      pergjigja,
      pergjigjeTeVerteta: kthesaMod.pergjigjeTeVerteta(kthesat, aktuale),
    });
    const meKete = kthesat.map((k) => (k.id === aktuale.id ? { ...k, pergjigja } : k));
    const kthesaAI = await ai.gjeneroKthesen({
      konteksti: gj.konteksti,
      intervistuesi: "arta",
      gjuha,
      gjatesia: "shkurter",
      kthesat: meKete,
      nrPyetjeve,
      menyra,
      lejohetVazhdim,
      meZe: true,
    });
    const v = ai.vendosKthesen({
      ai: kthesaAI,
      menyra,
      lejohetVazhdim,
      konteksti: gj.konteksti,
      gjuha,
      nrPyetjeve,
      nrAktual: aktuale.nr,
      pyetjetEMeparshme: kthesat.map((k) => k.pyetja),
      maksPyetje: max + ai.KUFIRI_I_SIGURISE,
    });
    aktuale.pergjigja = pergjigja;
    const meta = `menyra=${menyra} qasja=${v.qasja?.qasja ?? "-"} shprehja=${kthesaAI.shprehja}`;
    if (v.qasja) gj.konteksti = ai.meQasjen(gj.konteksti, v.qasja);
    if (!v.vazhdon) return { fund: true, reagimi: v.reagimi, meta };
    kthesat.push({ id: `k${aktuale.nr + 1}`, nr: aktuale.nr + 1, lloji: v.lloji, reagimi: v.reagimi, pyetja: v.pyetja, pergjigja: null, vleresimi: null, pergjigjur_me: null });
    return { fund: false, reagimi: v.reagimi, pyetja: v.pyetja, meta: `${v.lloji} ${meta}` };
  },
};

// Motori "pas" vjen nga moduli i përbashkët pasi të ndryshojë (shih poshtë).
async function merrMotorin(): Promise<Motori> {
  if (versioni === "baza") return motoriBaza;
  const m = await import("./njerezore-pas.ts");
  return m.motoriPas(ai, kthesaMod, MBYLLJA) as Motori;
}

// ---------- Një intervistë ----------
async function intervista(p: Persona, motori: Motori) {
  const ora = new Date(p.ora);
  const gj = {
    konteksti: {
      puna: p.puna,
      cv: p.cv,
      gatishmeria: null,
      intervistuesi: "arta",
      qasjet: [{ nr: 1, qasja: "ngrohje", arsyeja: "Hapja e intervistës." }],
    } as Konteksti,
    kthesat: [] as KthesaDB[],
    gjuha: p.gjuha,
    ora,
  };
  const hapja = motori.hapja(gj.konteksti, p.gjuha, ora);
  gj.kthesat.push({ id: "k1", nr: 1, lloji: "pyetje", reagimi: hapja.reagimi, pyetja: hapja.pyetja, pergjigja: null, vleresimi: null, pergjigjur_me: null });
  const transkripti: Rreshti[] = [{ kush: "intervistuesi", teksti: `${hapja.reagimi} ${hapja.pyetja}`, meta: "hapja" }];
  for (let i = 0; i < 16; i++) {
    const pergjigja = await meRiprovim(() => pergjigjaEKandidatit(p, transkripti));
    transkripti.push({ kush: "kandidati", teksti: pergjigja });
    const h = await meRiprovim(() => motori.kthesa(gj, pergjigja));
    if (h.fund) {
      transkripti.push({ kush: "intervistuesi", teksti: [h.reagimi, MBYLLJA[p.gjuha]].filter(Boolean).join(" "), meta: `fund ${h.meta}` });
      return { persona: p.id, gjuha: p.gjuha, puna: p.puna.titulli, ora: p.ora, transkripti, kthesat: gj.kthesat.length };
    }
    transkripti.push({ kush: "intervistuesi", teksti: [h.reagimi, h.pyetja].filter(Boolean).join(" "), meta: h.meta });
  }
  return { persona: p.id, gjuha: p.gjuha, puna: p.puna.titulli, ora: p.ora, transkripti, kthesat: gj.kthesat.length, pa_fund: true };
}

const motori = await merrMotorin();
const dalja = daljaArg ?? `docs/intervista-0512/te-dhenat/${versioni}.json`;
const rezultatet = [];
for (const p of PERSONAT.filter((x) => !vetemPersona || x.id === vetemPersona)) {
  const para = thirrje;
  const r = await intervista(p, motori);
  console.log(`${p.id}: ${r.transkripti.length} rreshta, ${thirrje - para} thirrje`);
  rezultatet.push({ ...r, thirrje: thirrje - para });
  await Deno.writeTextFile(`${dalja}.pjeserisht`, JSON.stringify({ versioni, thirrje, rezultatet }, null, 2));
}
console.log(`Gjithsej thirrje te Anthropic: ${thirrje}`);
await Deno.writeTextFile(dalja, JSON.stringify({ versioni, thirrje, rezultatet }, null, 2));
await Deno.remove(`${dalja}.pjeserisht`).catch(() => {});
