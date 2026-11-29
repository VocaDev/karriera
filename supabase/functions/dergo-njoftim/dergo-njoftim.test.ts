// Testet e dergo-njoftim (29.11): auth me sekretin, grupet e Expo-s, pastrimi i DeviceNotRegistered, teksti pa të dhëna.
// Pa rrjet. Komanda: npm run test:deno.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import {
  DITET_E_KUFIRIT,
  KUFIRI_I_PUNEVE,
  KUFIRI_JAVOR,
  lexoKerkesen,
  MADHESIA_E_GRUPIT,
  TEKSTET,
  trajto,
  URL_EXPO,
  type Varesite,
  zbatoKufirin,
} from "./dergimi.ts";

const SEKRETI = "sekret-prove-32-shenja-xxxxxxxxxxx";
const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const FTESA = "33333333-3333-4333-8333-333333333333";
const U3 = "44444444-4444-4444-8444-444444444444";
const TANI = new Date("2026-11-29T18:00:00Z");
const token = (i: number) => `ExponentPushToken[tok${String(i).padStart(6, "0")}abc]`;

type Grupi = { url: string; headers: Record<string, string>; mesazhet: Record<string, unknown>[] };

function varesite(opts: {
  /** Token-a (të U1) ose çifte token / përdorues. */
  tokenat?: (string | { token: string; user_id: string })[];
  pergjigjet?: ((mesazhet: Record<string, unknown>[]) => Response)[];
  sekreti?: string | undefined;
  /** Push-et me kufi të 7 ditëve për përdorues. */
  numrat?: Record<string, number>;
  /** Ose push-et e 7 ditëve një nga një: atëherë numërohen sipas llojeve të kërkuara, si në bazë. */
  pushet?: { user_id: string; lloji: string }[];
}) {
  const pushet = opts.pushet ? [...opts.pushet] : null;
  const grupet: Grupi[] = [];
  const teFshira: string[][] = [];
  const teKerkuar: string[][] = [];
  const numerime: { ids: string[]; nga: Date; llojet: string[] }[] = [];
  const regjistrime: { ids: string[]; lloji: string }[] = [];
  const pergjigjet = [...(opts.pergjigjet ?? [])];
  const rreshtat = (opts.tokenat ?? []).map((t) => (typeof t === "string" ? { token: t, user_id: U1 } : t));
  const v: Varesite = {
    sekreti: "sekreti" in opts ? opts.sekreti : SEKRETI,
    tani: () => TANI,
    lexoTokenat: (ids) => {
      teKerkuar.push(ids);
      return Promise.resolve(rreshtat.filter((r) => ids.includes(r.user_id)));
    },
    numeroPushet: (ids, nga, llojet) => {
      numerime.push({ ids, nga, llojet: [...llojet] });
      if (!pushet) return Promise.resolve(opts.numrat ?? {});
      const n: Record<string, number> = {};
      for (const p of pushet) if (ids.includes(p.user_id) && (llojet as readonly string[]).includes(p.lloji)) n[p.user_id] = (n[p.user_id] ?? 0) + 1;
      return Promise.resolve(n);
    },
    regjistroPushet: (ids, lloji) => {
      regjistrime.push({ ids, lloji });
      pushet?.push(...ids.map((user_id) => ({ user_id, lloji })));
      return Promise.resolve();
    },
    fshiTokenat: (t) => {
      teFshira.push(t);
      return Promise.resolve();
    },
    fetchFn: ((url: string, init: RequestInit) => {
      const mesazhet = JSON.parse(init.body as string) as Record<string, unknown>[];
      grupet.push({ url, headers: init.headers as Record<string, string>, mesazhet });
      const p = pergjigjet.shift();
      return Promise.resolve(p ? p(mesazhet) : Response.json({ data: mesazhet.map(() => ({ status: "ok", id: "x" })) }));
    }) as typeof fetch,
  };
  return { v, grupet, teFshira, teKerkuar, numerime, regjistrime };
}

const kerkesa = (trupi: unknown, sekreti: string | null = SEKRETI, method = "POST") =>
  new Request("https://x/functions/v1/dergo-njoftim", {
    method,
    headers: sekreti === null ? { "Content-Type": "application/json" } : { "Content-Type": "application/json", "x-njoftimet-sekreti": sekreti },
    body: method === "POST" ? JSON.stringify(trupi) : undefined,
  });

// ---------- Auth ----------

Deno.test("auth: pa sekret në Edge 500, pa header ose me sekret të gabuar 401, GET 405; asgjë s'lexohet", async () => {
  const trupi = { lloji: "ftese", user_ids: [U1] };
  const a = varesite({ sekreti: undefined });
  assertEquals((await trajto(kerkesa(trupi), a.v)).status, 500);
  const b = varesite({ tokenat: [token(1)] });
  assertEquals((await trajto(kerkesa(trupi, null), b.v)).status, 401);
  assertEquals((await trajto(kerkesa(trupi, SEKRETI + "x"), b.v)).status, 401);
  assertEquals((await trajto(kerkesa(trupi, "s"), b.v)).status, 401);
  assertEquals((await trajto(kerkesa(trupi, SEKRETI, "GET"), b.v)).status, 405);
  assertEquals([b.teKerkuar.length, b.grupet.length], [0, 0], "pa auth s'lexohen token-a dhe s'dërgohet asgjë");
  assertEquals((await trajto(kerkesa(trupi), b.v)).status, 200);
});

Deno.test("kërkesa: lloji i panjohur, id e pavlefshme, ftesa_id e pavlefshme → 400", async () => {
  assertEquals(typeof lexoKerkesen({ lloji: "reklame", user_ids: [U1] }), "string");
  assertEquals(typeof lexoKerkesen({ lloji: "ftese", user_ids: [] }), "string");
  assertEquals(typeof lexoKerkesen({ lloji: "ftese", user_ids: [U1, "jo-uuid"] }), "string");
  assertEquals(typeof lexoKerkesen({ lloji: "ftese", user_ids: [U1], ftesa_id: "x" }), "string");
  assertEquals(lexoKerkesen({ lloji: "mesazh", user_ids: [U1, U1, U2], ftesa_id: FTESA }), {
    lloji: "mesazh",
    user_ids: [U1, U2],
    ftesa_id: FTESA,
  });
  const { v } = varesite({});
  assertEquals((await trajto(kerkesa({ lloji: "reklame", user_ids: [U1] }), v)).status, 400);
});

// ---------- Grupet ----------

Deno.test("grupet: 250 token-a → 3 kërkesa (100, 100, 50) te Expo, me tekstin fiks dhe pa të dhëna personale", async () => {
  const tokenat = Array.from({ length: 250 }, (_, i) => token(i));
  const { v, grupet, teKerkuar } = varesite({ tokenat });
  const r = await trajto(kerkesa({ lloji: "ftese", user_ids: [U1, U2], ftesa_id: FTESA }), v);
  assertEquals(r.status, 200);
  assertEquals(await r.json(), { derguar: 250, gabime: 0, teHequr: 0, grupe: 3, mbiKufi: 0 });
  assertEquals(teKerkuar, [[U1, U2]]);
  assertEquals(grupet.map((g) => g.mesazhet.length), [MADHESIA_E_GRUPIT, MADHESIA_E_GRUPIT, 50]);
  assert(grupet.every((g) => g.url === URL_EXPO && g.headers["Content-Type"] === "application/json"));
  const m = grupet[0].mesazhet[0];
  assertEquals([m.title, m.body], [TEKSTET.ftese.title, TEKSTET.ftese.body]);
  assertEquals(m.data, { lloji: "ftese", ftesa_id: FTESA });
  assert(!JSON.stringify(grupet).includes(U1), "id e përdoruesit s'shkon te Expo");
});

Deno.test("token-at e pavlefshëm dhe të dyfishtë s'dërgohen; pa token-a s'ka asnjë kërkesë", async () => {
  const a = varesite({ tokenat: [token(1), token(1), "abc", "ExponentPushToken[]"] });
  const r = await trajto(kerkesa({ lloji: "mesazh", user_ids: [U1] }), a.v);
  assertEquals((await r.json()).derguar, 1);
  const b = varesite({ tokenat: [] });
  assertEquals(await (await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), b.v)).json(), { derguar: 0, gabime: 0, teHequr: 0, grupe: 0, mbiKufi: 0 });
  assertEquals(b.grupet.length, 0);
});

// ---------- DeviceNotRegistered ----------

Deno.test("DeviceNotRegistered: vetëm ata token-a fshihen; gabimet e tjera numërohen, s'fshihen", async () => {
  const tokenat = [token(1), token(2), token(3), token(4)];
  const { v, teFshira } = varesite({
    tokenat,
    pergjigjet: [
      () =>
        Response.json({
          data: [
            { status: "ok", id: "a" },
            { status: "error", message: "not registered", details: { error: "DeviceNotRegistered" } },
            { status: "error", message: "too big", details: { error: "MessageTooBig" } },
            { status: "error", message: "not registered", details: { error: "DeviceNotRegistered" } },
          ],
        }),
    ],
  });
  const r = await trajto(kerkesa({ lloji: "mesazh", user_ids: [U1], ftesa_id: FTESA }), v);
  assertEquals(await r.json(), { derguar: 1, gabime: 3, teHequr: 2, grupe: 1, mbiKufi: 0 });
  assertEquals(teFshira, [[token(2), token(4)]]);
});

Deno.test("një grup që dështon (HTTP 500) s'i ndal të tjerët dhe s'fshin asgjë", async () => {
  const tokenat = Array.from({ length: 150 }, (_, i) => token(i));
  const { v, teFshira, grupet } = varesite({
    tokenat,
    pergjigjet: [() => new Response("gabim", { status: 500 })],
  });
  const r = await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), v);
  assertEquals(await r.json(), { derguar: 50, gabime: 100, teHequr: 0, grupe: 2, mbiKufi: 0 });
  assertEquals(grupet.length, 2);
  assertEquals(teFshira.length, 0);
});

Deno.test("EXPO_ACCESS_TOKEN (opsional) shkon si Bearer; pa të s'ka Authorization", async () => {
  const a = varesite({ tokenat: [token(1)] });
  await trajto(kerkesa({ lloji: "ftese", user_ids: [U1] }), a.v);
  assert(!("Authorization" in a.grupet[0].headers));
  const b = varesite({ tokenat: [token(1)] });
  await trajto(kerkesa({ lloji: "ftese", user_ids: [U1] }), { ...b.v, celesiExpo: "expo-prove" });
  assertEquals(b.grupet[0].headers.Authorization, "Bearer expo-prove");
});

Deno.test("tekstet e push-it s'kanë emra, kompani apo përmbajtje mesazhi", () => {
  for (const t of Object.values(TEKSTET)) {
    assert(t.title.length <= 40 && t.body.length <= 80);
    assert(!/[{}<>@]/.test(t.title + t.body));
  }
});

// ---------- Kufiri javor: maks. 2 push me kufi (punet / afati / java) në 7 ditë ----------

Deno.test("zbatoKufirin: kalojnë vetëm ata nën 2 në 7 ditë", () => {
  assertEquals(KUFIRI_JAVOR, 2);
  assertEquals(zbatoKufirin([U1, U2, U3], { [U1]: 2, [U2]: 1 }), [U2, U3]);
  assertEquals(zbatoKufirin([U1], { [U1]: 5 }), []);
  assertEquals(zbatoKufirin([U1, U2], {}), [U1, U2]);
});

Deno.test("kufiri: përdoruesi me 2 push në 7 ditë s'merr push; të tjerët marrin dhe numërohen", async () => {
  const { v, numerime, teKerkuar, regjistrime, grupet } = varesite({
    tokenat: [
      { token: token(1), user_id: U1 },
      { token: token(2), user_id: U2 },
      { token: token(3), user_id: U3 },
      { token: token(4), user_id: U3 }, // dy telefona: një push numërohet një herë
    ],
    numrat: { [U1]: 2, [U2]: 1 },
  });
  const r = await trajto(kerkesa({ lloji: "afati", user_ids: [U1, U2, U3] }), v);
  assertEquals(await r.json(), { derguar: 3, gabime: 0, teHequr: 0, grupe: 1, mbiKufi: 1 });
  assertEquals(numerime.length, 1);
  assertEquals(numerime[0].nga.getTime(), TANI.getTime() - DITET_E_KUFIRIT * 24 * 60 * 60 * 1000);
  assertEquals(teKerkuar, [[U2, U3]], "token-at e U1 s'lexohen fare");
  assertEquals(grupet[0].mesazhet.map((m) => m.to), [token(2), token(3), token(4)]);
  assertEquals(regjistrime, [{ ids: [U2, U3], lloji: "afati" }]);
});

Deno.test("kufiri: ftesat dhe mesazhet s'numërohen dhe s'ndalen nga kufiri", async () => {
  for (const lloji of ["ftese", "mesazh"]) {
    const { v, numerime, regjistrime } = varesite({ tokenat: [token(1)], numrat: { [U1]: 9 } });
    const r = await trajto(kerkesa({ lloji, user_ids: [U1], ftesa_id: FTESA }), v);
    assertEquals((await r.json()).derguar, 1);
    assertEquals([numerime.length, regjistrime.length], [0, 0]);
  }
});

Deno.test("kufiri: kur Expo s'e mori asnjë push, s'harxhohet asgjë nga kufiri; të gjithë mbi kufi → asnjë kërkesë", async () => {
  const a = varesite({ tokenat: [token(1)], pergjigjet: [() => new Response("x", { status: 503 })] });
  await trajto(kerkesa({ lloji: "java", user_ids: [U1] }), a.v);
  assertEquals(a.regjistrime.length, 0);

  const b = varesite({ tokenat: [token(1)], numrat: { [U1]: 2 } });
  const r = await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), b.v);
  assertEquals(await r.json(), { derguar: 0, gabime: 0, teHequr: 0, grupe: 0, mbiKufi: 1 });
  assertEquals([b.teKerkuar.length, b.grupet.length], [0, 0]);
});

Deno.test("përmbledhja e punëve shkon me push vetëm 1 herë në 7 ditë, edhe kur kërkohet çdo ditë", async () => {
  assertEquals(KUFIRI_I_PUNEVE, 1);
  const a = varesite({ tokenat: [token(1)], pushet: [] });
  const raportet = [];
  for (let dita = 0; dita < 5; dita++) raportet.push(await (await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), a.v)).json());
  assertEquals(raportet.map((r) => r.derguar), [1, 0, 0, 0, 0]);
  assertEquals(raportet.map((r) => r.mbiKufi), [0, 1, 1, 1, 1]);
  assertEquals(a.regjistrime.length, 1);
});

Deno.test("afati ka përparësi: pas përmbledhjes së punëve mbetet gjithmonë vend për kujtesën e afatit", async () => {
  const a = varesite({ tokenat: [token(1)], pushet: [] });
  for (let dita = 0; dita < 3; dita++) await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), a.v);
  assertEquals((await (await trajto(kerkesa({ lloji: "afati", user_ids: [U1] }), a.v)).json()).derguar, 1);
  assertEquals(a.regjistrime.map((r) => r.lloji), ["punet", "afati"]);
  // Kufiri i përbashkët (2) vlen ende për të gjitha.
  assertEquals((await (await trajto(kerkesa({ lloji: "afati", user_ids: [U1] }), a.v)).json()).mbiKufi, 1);
});

Deno.test("kufiri i punëve s'prek llojet e tjera; secili përdorues numërohet veç", async () => {
  const pushet = [{ user_id: U1, lloji: "punet" }, { user_id: U2, lloji: "afati" }];
  const a = varesite({ tokenat: [{ token: token(1), user_id: U1 }, { token: token(2), user_id: U2 }], pushet });
  await trajto(kerkesa({ lloji: "punet", user_ids: [U1, U2] }), a.v);
  assertEquals(a.teKerkuar, [[U2]], "U1 e mori përmbledhjen këtë javë; U2 jo");
  assertEquals(a.numerime.map((n) => n.llojet), [["punet", "afati", "java"], ["punet"]]);
  const b = varesite({ tokenat: [token(1)], pushet: [{ user_id: U1, lloji: "punet" }] });
  assertEquals((await (await trajto(kerkesa({ lloji: "java", user_ids: [U1] }), b.v)).json()).derguar, 1);
  assertEquals(b.numerime.length, 1);
});
