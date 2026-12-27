import { emriIKompanise, emriIPare, ndertoEmailin } from "./emaili.ts";
import { type Llogaria, LLOGARI_MAKS_NE_DITE, trajto, type Varesite } from "./logjika.ts";

function barazi(a: unknown, b: unknown) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
}
const TANI = Date.parse("2026-12-27T10:00:00Z");
function rremet(l: Partial<Llogaria> | null, tjera: Partial<Varesite> = {}) {
  const ngjarjet: string[] = [];
  const v: Varesite = {
    kush: () => Promise.resolve(l && { id: "u1", email: "a@shembull.com", krijuarMe: "2026-12-27T09:59:00Z", emri: "Anila Hoxha", organizata: "", lloji: "kerkues", derguar: false, ...l }),
    llogariTeReja: () => Promise.resolve(3),
    sheno: (_i, d) => (ngjarjet.push(`sheno:${d}`), Promise.resolve()),
    dergo: (te, e) => (ngjarjet.push(`dergo:${te}:${e.subjekti}`), Promise.resolve()),
    tani: () => TANI,
    shenoGabimin: (h) => void ngjarjet.push(`gabim:${h}`),
    ...tjera,
  };
  return { v, ngjarjet };
}

Deno.test("llogari e re: shënohet, pastaj dërgohet vetëm te adresa e vet", async () => {
  const { v, ngjarjet } = rremet({});
  barazi(await trajto("POST", "Bearer x", v), { status: 200, trupi: { derguar: true } });
  barazi(ngjarjet, ["sheno:true", "dergo:a@shembull.com:Anila, mirë se erdhe në Karriera 👋"]);
});
Deno.test("s'dërgohet: pa sesion, dy herë, llogari e vjetër, qendër, kufiri", async () => {
  for (const [l, auth, arsyeja, tjera] of [
    [{}, null, "sesioni", {}],
    [null, "Bearer x", "sesioni", {}],
    [{ derguar: true }, "Bearer x", "derguar_me_pare", {}],
    [{ krijuarMe: "2026-12-20T09:00:00Z" }, "Bearer x", "llogari_e_vjeter", {}],
    [{ lloji: null }, "Bearer x", "pa_adrese", {}],
    [{ email: '"a>b"@shembull.com' }, "Bearer x", "pa_adrese", {}],
    [{ email: "a@shembull.com,b@tjeter.com" }, "Bearer x", "pa_adrese", {}],
    [{ email: "a(x)@shembull.com" }, "Bearer x", "pa_adrese", {}],
    [{}, "Bearer x", "kufiri", { llogariTeReja: () => Promise.resolve(LLOGARI_MAKS_NE_DITE + 1) }],
  ] as [Partial<Llogaria> | null, string | null, string, Partial<Varesite>][]) {
    const { v, ngjarjet } = rremet(l, tjera);
    barazi((await trajto("POST", auth, v)).trupi, { derguar: false, arsyeja });
    barazi(ngjarjet, []);
  }
});
Deno.test("dërgimi dështon: shenja hiqet, që të provohet sërish", async () => {
  const { v, ngjarjet } = rremet({}, { dergo: () => Promise.reject(new Error("smtp")) });
  barazi((await trajto("POST", "Bearer x", v)).status, 502);
  barazi(ngjarjet, ["sheno:true", "gabim:dergimi", "sheno:false"]);
});
Deno.test("emrat: linqet dhe HTML-ja s'hyjnë në email", () => {
  barazi(["Anila Hoxha", " Çlirim ", "O'Neil", "<b>x</b>", "www.x.com", "http://x.y", "A", 7].map(emriIPare), ["Anila", "Çlirim", "O'Neil", "", "", "", "", ""]);
  barazi(
    ["Ura Digital", "Demo Kompania SH.P.K.", "A & B Studio", "fito.com tani", "https://x.y", "a@b.com", "<img>", ""].map(emriIKompanise),
    ["Ura Digital", "Demo Kompania SH.P.K.", "A & B Studio", "", "", "", "", ""],
  );
  const e = ndertoEmailin({ lloji: "punedhenes", emri: "", organizata: "A & B Studio" });
  if (!e.html.includes("Mirë se erdhët, A &amp; B Studio!") || !e.teksti.includes("A & B Studio")) throw new Error("emri");
});
Deno.test("email-i: nën 100 KB (Gmail e pret), me tekst të thjeshtë dhe alt", () => {
  for (const lloji of ["kerkues", "punedhenes"] as const) {
    const e = ndertoEmailin({ lloji, emri: "Anila", organizata: "Ura Digital" });
    if (new TextEncoder().encode(e.html).length > 100_000) throw new Error("i madh");
    if (!e.teksti.includes("Hape Karrierën: https://") || /<img(?![^>]*\balt=)/.test(e.html)) throw new Error("alt/tekst");
  }
});
