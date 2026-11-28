// Çdo lloj pune (WP7): fusha del nga puna, jo nga profili i kandidatit. Pa rrjet dhe pa AI.
//
//   deno test --node-modules-dir=none supabase/functions/_provat/kategorite-testet.ts
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { type Konteksti, type KthesaAI, vendosKthesen } from "../_shared/intervista-ai.ts";
import { type Kategoria, KATEGORITE, kategoriaEPunes, kategoriaNga, rolIKategorise } from "../_shared/kategorite.ts";

Deno.test("titulli e vendos fushën, edhe kur kolona roli thotë diçka tjetër", () => {
  const raste: [string, Kategoria][] = [
    ["Shitës/e në dyqan", "shitje"],
    ["Agjent i shitjes", "shitje"],
    ["Asistent i Shitjes", "shitje"],
    ["Sales Representative (Software)", "shitje"],
    ["Agjent/e në Call Center (gjermanisht)", "shitje"],
    ["Zhvillues i biznesit", "shitje"],
    ["Arkatare", "shitje"],
    ["Kamarier/e", "hoteleri"],
    ["Recepsionist/e në Hotel", "hoteleri"],
    ["Ndihmës kuzhinier", "hoteleri"],
    ["Banakier", "hoteleri"],
    ["Infermiere", "shendetesi"],
    ["Asistent/e Dentar/e", "shendetesi"],
    ["Teknik i farmacisë", "shendetesi"],
    ["Mësimdhënës i programimit", "arsim"],
    ["Edukatore në kopsht", "arsim"],
    ["Digital Marketing Specialist", "marketing"],
    ["Junior Frontend Developer", "teknologji"],
    ["Programer .NET", "teknologji"],
    ["QA Engineer", "teknologji"],
    ["IT Support Technician", "teknologji"],
    ["Administrator i rrjetit", "teknologji"],
    ["Kontabilist/e", "financa"],
    ["Shofer i kategorisë C", "transport"],
    ["Punëtor në depo", "transport"],
    ["Inxhinier i ndërtimit", "teknike"],
    ["Elektricist", "teknike"],
    ["Asistent/e Administrative", "zyre"],
    ["Recepsioniste", "zyre"],
    ["PR dhe Komunikim", "zyre"],
    ["Dizajner/e Grafik/e", "marketing"],
    ["Operator/e në Call Qendër", "shitje"],
    ["Agjent(e) i/e Shitjes", "shitje"],
    ["Agjent i sigurisë", "tjeter"],
    ["Staf për sezonin veror", "tjeter"],
  ];
  for (const [titulli, pritet] of raste) {
    assertEquals(kategoriaEPunes(titulli, "SWE"), pritet === "tjeter" ? "teknologji" : pritet, titulli);
    assertEquals(kategoriaEPunes(titulli), pritet, titulli);
  }
});

Deno.test("pa titull që e tregon fushën: vendos kolona roli, përndryshe tjeter", () => {
  assertEquals(kategoriaEPunes("Praktikant/e", "SWE"), "teknologji");
  assertEquals(kategoriaEPunes("Praktikant/e", "Asistent/PR"), "zyre");
  assertEquals(kategoriaEPunes("Praktikant/e", "Tjetër"), "tjeter");
  assertEquals(kategoriaEPunes("Praktikant/e", null), "tjeter");
});

Deno.test("roli i databazës mbetet te tri vlerat e check-ut", () => {
  assertEquals(rolIKategorise("teknologji"), "SWE");
  assertEquals(rolIKategorise("zyre"), "Asistent/PR");
  for (const k of Object.keys(KATEGORITE) as Kategoria[]) {
    assert(["SWE", "Asistent/PR", "Tjetër"].includes(rolIKategorise(k)), k);
  }
});

Deno.test("çdo fushë ka udhëzim dhe dy pyetje rezervë në çdo gjuhë", () => {
  for (const [k, f] of Object.entries(KATEGORITE)) {
    assert(f.emri && f.en && f.kompetencat && f.siPyet, k);
    for (const gjuha of ["sq", "en", "de"] as const) {
      assertEquals(f.rezerve[gjuha].length, 2, `${k} ${gjuha}`);
      assert(f.rezerve[gjuha].every((p) => p.trim().endsWith("?") || p.trim().endsWith(".")), `${k} ${gjuha}`);
    }
  }
});

const konteksti = (titulli: string, kategoria?: unknown): Konteksti => ({
  puna: {
    id: "p",
    titulli,
    kompania: "K",
    qyteti: "Prizren",
    roli: "SWE", // siç mbeti te intervistat e vjetra: roli i profilit, jo i punës
    pershkrimi: "",
    aftesite: [],
    ...(kategoria === undefined ? {} : { kategoria: kategoria as Kategoria }),
  },
  cv: null,
  gatishmeria: null,
});

Deno.test("konteksti: fusha e ruajtur ka përparësi; intervistat e vjetra e nxjerrin nga titulli", () => {
  assertEquals(kategoriaNga(konteksti("Kamarier/e", "shitje").puna), "shitje");
  assertEquals(kategoriaNga(konteksti("Kamarier/e").puna), "hoteleri");
  assertEquals(kategoriaNga(konteksti("Kamarier/e", "e-panjohur").puna), "hoteleri");
});

Deno.test("pyetja rezervë i përket fushës së punës", () => {
  const bosh: KthesaAI = {
    shprehja: "neutrale",
    vazhdo: true,
    lloji: "pyetje",
    qasja: "ngrohje",
    arsyeja_e_qasjes: "",
    reagimi: "",
    pyetja: "",
  };
  for (const [titulli, k] of [["Kamarier/e", "hoteleri"], ["Agjent i shitjes", "shitje"]] as const) {
    const r = vendosKthesen({
      ai: bosh,
      menyra: "vazhdo",
      lejohetVazhdim: true,
      konteksti: konteksti(titulli),
      gjuha: "sq",
      nrPyetjeve: 1,
      nrAktual: 1,
    });
    assert(KATEGORITE[k].rezerve.sq.includes(r.pyetja), `${titulli}: ${r.pyetja}`);
  }
});
