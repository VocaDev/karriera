// B1, B2, B8: afati i shpalljes, burimi i punës dhe radha e shkrimeve të ⭐.
import assert from "node:assert/strict";
import { test } from "node:test";

import { afatiIHapur, dataLokale, filtriIAfatit } from "../src/lib/afati.ts";
import { etiketaEBurimit } from "../src/lib/etiketat.ts";
import { krijoRadheSipasCelesit } from "../src/lib/radha-sipas-celesit.ts";

test("afati: i kaluari fshihet, sot dhe pa afat mbeten", () => {
  const sot = "2026-11-28";
  assert.equal(afatiIHapur("2026-11-20", sot), false);
  assert.equal(afatiIHapur("2026-11-28", sot), true);
  assert.equal(afatiIHapur("2026-12-01", sot), true);
  assert.equal(afatiIHapur(null, sot), true);
  assert.equal(filtriIAfatit(sot), "afati.is.null,afati.gte.2026-11-28");
});

test("data është ajo lokale, me zero përpara", () => {
  assert.equal(dataLokale(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
  assert.equal(dataLokale(new Date(2026, 10, 28, 23, 59)), "2026-11-28");
});

const PORTALET = { kosovajob: "KosovaJob", portalpune: "PortalPune" };

test("burimi i punës: portali me emrin e vet, jo 'Karriera'", () => {
  assert.equal(etiketaEBurimit({ private: false, burimi: "portal", portali: "kosovajob" }, PORTALET), "KosovaJob");
  assert.equal(etiketaEBurimit({ private: false, burimi: "portal", portali: null }, PORTALET), "Nga një portal");
  assert.equal(etiketaEBurimit({ private: false, burimi: "perdoruesi", portali: null }, PORTALET), "Nga një punëdhënës në Karriera");
  assert.equal(etiketaEBurimit({ private: true, burimi: "perdoruesi", portali: null }, PORTALET), "Vetëm ti e sheh · e shtove me link");
  assert.equal(etiketaEBurimit({ private: false, burimi: "seed", portali: null }, PORTALET), "Karriera");
});

test("⭐: tri prekje të shpejta kryhen sipas rendit, edhe kur njëra vonon ose dështon", async () => {
  const neRadhe = krijoRadheSipasCelesit();
  const serveri = [];
  const shkrimi = (emri, ms, deshton = false) => () =>
    new Promise((zgjidh, refuzo) =>
      setTimeout(() => {
        serveri.push(emri);
        if (deshton) refuzo(new Error(emri));
        else zgjidh(emri);
      }, ms),
    );
  const a = neRadhe("puna-1", shkrimi("ruaj", 40));
  const b = neRadhe("puna-1", shkrimi("hiq", 5, true));
  const c = neRadhe("puna-1", shkrimi("ruaj-2", 1));
  const tjeter = neRadhe("puna-2", shkrimi("tjetra", 1));
  assert.equal(await tjeter, "tjetra"); // çelësi tjetër s'pret
  assert.equal(await a, "ruaj");
  await assert.rejects(b, /hiq/);
  assert.equal(await c, "ruaj-2");
  assert.deepEqual(serveri, ["tjetra", "ruaj", "hiq", "ruaj-2"]);
});
