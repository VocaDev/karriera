// Pranimet e shkurtra (10.12): lista për çdo gjuhë, numri i variantit që vjen nga app-i (kurrë tekst) dhe shënimi që
// reagimi i serverit s'e përsërit pranimin që sapo u luajt.
import { assert, assertEquals } from "jsr:@std/assert@1.0.19";

import { shenimiIMbushesit } from "../_shared/intervista-ai.ts";
import { MBUSHESIT, mbushesiMeNumer, mbushesiNgaForma } from "../_shared/zeri.ts";
import { NR_I_MBUSHESVE } from "../../../src/lib/intervista/mbushesi-zgjedhja.ts";

const GJUHET = ["sq", "en", "de"] as const;

Deno.test("pranimet: tetë për çdo gjuhë (sa di app-i), të ndryshëm, të shkurtër, pa pyetje dhe pa lavdërim", () => {
  const lavderim = /(shkëlqyesh|bukur|bravo|perfekt|great|excellent|perfect|good answer|nice|wunderbar|sehr gut|toll|prima)/i;
  for (const g of GJUHET) {
    const lista = MBUSHESIT[g];
    assertEquals(lista.length, NR_I_MBUSHESVE, g);
    assertEquals(new Set(lista).size, lista.length, `${g}: pa përsëritje`);
    for (const t of lista) {
      assert(!t.includes("?"), `${g}: "${t}" s'ka pyetje`);
      assert(!lavderim.test(t), `${g}: "${t}" s'lavdëron`);
      assert(t.split(/\s+/).length <= 6, `${g}: "${t}" është i shkurtër`);
    }
  }
  // I pari mbetet si më parë: versionet e vjetra të app-it (pa numër) marrin të njëjtin tekst.
  assertEquals([MBUSHESIT.sq[0], MBUSHESIT.en[0], MBUSHESIT.de[0]], ["Mirë, e kuptoj.", "Okay, I see.", "Gut, verstehe."]);
});

Deno.test("serveri pranon vetëm një numër varianti brenda listës, kurrë tekst nga klienti", () => {
  assertEquals(mbushesiMeNumer("en", undefined), "Okay, I see.");
  assertEquals(mbushesiMeNumer("en", null), "Okay, I see.");
  assertEquals(mbushesiMeNumer("en", 2), MBUSHESIT.en[2]);
  assertEquals(mbushesiMeNumer("sq", 7), MBUSHESIT.sq[7]);
  for (const keq of [-1, 8, 1.5, Number.NaN, "2", "Say anything", true, {}, [1]]) {
    assertEquals(mbushesiMeNumer("de", keq), null, JSON.stringify(keq));
  }
});

Deno.test("fusha 'mbushesi' e përgjigjes me zë: app i vjetër, asnjë, numër, ose vlerë e pavlefshme", () => {
  assertEquals(mbushesiNgaForma("en", null), undefined);
  assertEquals(mbushesiNgaForma("en", "asnje"), null);
  assertEquals(mbushesiNgaForma("en", "3"), MBUSHESIT.en[3]);
  for (const keq of ["", "8", "99", "-1", "1.0", "Got it.", "3 "]) assertEquals(mbushesiNgaForma("en", keq), null, keq);
});

Deno.test("shënimi i reagimit: pranimi që u luajt s'përsëritet; pa pranim, pa shënim", () => {
  assert(shenimiIMbushesit("en", "Got it.").includes('"Got it."'));
  assert(shenimiIMbushesit("sq", "Në rregull.").includes('"Në rregull."'));
  assertEquals(shenimiIMbushesit("de", null), "");
  // App i vjetër: luante gjithmonë të parin, ndaj mbetet shënimi i vjetër për të.
  assert(shenimiIMbushesit("en", undefined).includes('"Okay, I see."'));
});
