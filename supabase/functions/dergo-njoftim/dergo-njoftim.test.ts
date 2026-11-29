// Testet e dergo-njoftim (29.11): auth me sekretin, grupet e Expo-s, pastrimi i DeviceNotRegistered, teksti pa të dhëna.
// Pa rrjet. Komanda: npm run test:deno.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { lexoKerkesen, MADHESIA_E_GRUPIT, TEKSTET, trajto, URL_EXPO, type Varesite } from "./dergimi.ts";

const SEKRETI = "sekret-prove-32-shenja-xxxxxxxxxxx";
const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
const FTESA = "33333333-3333-4333-8333-333333333333";
const token = (i: number) => `ExponentPushToken[tok${String(i).padStart(6, "0")}abc]`;

type Grupi = { url: string; headers: Record<string, string>; mesazhet: Record<string, unknown>[] };

function varesite(opts: {
  tokenat?: string[];
  pergjigjet?: ((mesazhet: Record<string, unknown>[]) => Response)[];
  sekreti?: string | undefined;
}) {
  const grupet: Grupi[] = [];
  const teFshira: string[][] = [];
  const teKerkuar: string[][] = [];
  const pergjigjet = [...(opts.pergjigjet ?? [])];
  const v: Varesite = {
    sekreti: "sekreti" in opts ? opts.sekreti : SEKRETI,
    lexoTokenat: (ids) => {
      teKerkuar.push(ids);
      return Promise.resolve(opts.tokenat ?? []);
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
  return { v, grupet, teFshira, teKerkuar };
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
  assertEquals(await r.json(), { derguar: 250, gabime: 0, teHequr: 0, grupe: 3 });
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
  assertEquals(await (await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), b.v)).json(), { derguar: 0, gabime: 0, teHequr: 0, grupe: 0 });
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
  assertEquals(await r.json(), { derguar: 1, gabime: 3, teHequr: 2, grupe: 1 });
  assertEquals(teFshira, [[token(2), token(4)]]);
});

Deno.test("një grup që dështon (HTTP 500) s'i ndal të tjerët dhe s'fshin asgjë", async () => {
  const tokenat = Array.from({ length: 150 }, (_, i) => token(i));
  const { v, teFshira, grupet } = varesite({
    tokenat,
    pergjigjet: [() => new Response("gabim", { status: 500 })],
  });
  const r = await trajto(kerkesa({ lloji: "punet", user_ids: [U1] }), v);
  assertEquals(await r.json(), { derguar: 50, gabime: 100, teHequr: 0, grupe: 2 });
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
