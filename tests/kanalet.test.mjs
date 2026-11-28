// A2: dy abonime të të njëjtit ekran s'duhet të ndajnë një kanal. Klienti është ai i vërtetë i realtime-js,
// me një socket të rremë: asnjë kërkesë në rrjet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

import { emriUnikIKanalit } from "../src/lib/kanalet.ts";

const { RealtimeClient } = createRequire(import.meta.url)("@supabase/realtime-js");

class SocketIRreme {
  readyState = 0;
  send() {}
  close() {}
}

// timeout i shkurtër: pa server, "leave" pret përgjigje deri në skadim.
const klientiIRi = () =>
  new RealtimeClient("ws://shembull.local/realtime/v1", { transport: SocketIRreme, timeout: 200, params: { apikey: "prove" } });
const FILTRI = { event: "INSERT", schema: "public", table: "punet" };
const abonohu = (klienti, emri) => klienti.channel(emri).on("postgres_changes", FILTRI, () => {}).subscribe();

test("emri i përsëritur: realtime-js kthen të njëjtin kanal dhe abonimi i dytë hedh gabim (shkaku i A2)", () => {
  const klienti = klientiIRi();
  const i_pari = abonohu(klienti, "njoftimi");
  assert.equal(klienti.channel("njoftimi"), i_pari);
  assert.throws(() => abonohu(klienti, "njoftimi"), /after `subscribe\(\)`/);
  klienti.disconnect();
});

test("me emra unikë dy abonime kanë dy kanale, dhe heqja e njërit s'e prek tjetrin", async () => {
  const klienti = klientiIRi();
  const a = abonohu(klienti, emriUnikIKanalit("njoftimi"));
  const b = abonohu(klienti, emriUnikIKanalit("njoftimi"));
  assert.notEqual(a, b);
  assert.notEqual(a.topic, b.topic);
  await klienti.removeChannel(a); // e njëjta thirrje që bën app-i kur ekrani mbyllet
  assert.deepEqual(klienti.getChannels().map((k) => k.topic), [b.topic]);
  klienti.disconnect();
});

test("degjoPunetERe e merr kanalin me emër unik", () => {
  const kodi = readFileSync(new URL("../src/lib/punet.ts", import.meta.url), "utf8");
  assert.match(kodi, /\.channel\(emriUnikIKanalit\(baza\)\)/);
});
