// Motori "pas" i simulatorit njerëzor: e njëjta rrjedhë si perpunoKthesen pas ndryshimeve të 05.12
// (_shared/intervista-kthesa.ts): përshëndetja sipas orës, fazat, pyetjet e kandidatit në fund dhe mbyllja me AI.
// Pa DB dhe pa vlerësim (vleresoPergjigjen s'ndikon te biseda).
import type * as AI from "../../supabase/functions/_shared/intervista-ai.ts";
import type * as KTH from "../../supabase/functions/_shared/intervista-kthesa.ts";
import { eshtePergjigjeBosh } from "../../supabase/functions/_shared/zeri-pa-ze.ts";

type Gjuha = "sq" | "en" | "de";
type Gjendja = { konteksti: AI.Konteksti; kthesat: AI.KthesaDB[]; gjuha: Gjuha; ora: Date };

export function motoriPas(ai: typeof AI, kthesaMod: typeof KTH, _mbyllja: Record<Gjuha, string>) {
  return {
    hapja: (k: AI.Konteksti, gjuha: Gjuha, ora: Date) => ai.pyetjaEPare(gjuha, k.puna.titulli, k.puna.kompania, "arta", ora),
    async kthesa(gj: Gjendja, pergjigja: string) {
      const { kthesat, gjuha } = gj;
      const aktuale = kthesat[kthesat.length - 1];
      const nrPyetjeve = kthesat.filter((k) => k.lloji === "pyetje" && !ai.eshteKthesaEPyetjeveTeKandidatit(gj.konteksti, k.nr)).length;
      const { max } = ai.GJATESITE.shkurter;
      if (eshtePergjigjeBosh(pergjigja)) {
        return { fund: false, reagimi: "(përsëritje)", pyetja: aktuale.pyetja, meta: "pa_ze", perseritje: true };
      }
      if (gjuha !== "sq" && gj.konteksti.gjuha_ridrejtuar !== true && ai.duketShqip(pergjigja)) {
        gj.konteksti = { ...gj.konteksti, gjuha_ridrejtuar: true };
        return { fund: false, reagimi: ai.RIDREJTIMI_I_GJUHES[gjuha], pyetja: aktuale.pyetja, meta: "gjuha", perseritje: true };
      }
      const meKete = kthesat.map((k) => (k.id === aktuale.id ? { ...k, pergjigja } : k));

      if (ai.eshteKthesaEPyetjeveTeKandidatit(gj.konteksti, aktuale.nr)) {
        const m = await ai.gjeneroMbylljen({ konteksti: gj.konteksti, intervistuesi: "arta", gjuha, kthesat: meKete, meZe: true });
        aktuale.pergjigja = pergjigja;
        return { fund: true, reagimi: ai.reagimiIMbylljes(m, gjuha), meta: `mbyllja shprehja=${m.shprehja}` };
      }

      const lejohetVazhdim = ai.vazhdimetRadhazi(kthesat) < ai.MAKS_VAZHDIME;
      const menyra = ai.vendosMenyren({
        nrPyetjeve,
        gjatesia: "shkurter",
        lejohetVazhdim,
        pergjigja,
        pergjigjeTeVerteta: kthesaMod.pergjigjeTeVerteta(kthesat, aktuale),
      });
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
      const v = ai.kaloTePyetjetEKandidatit(
        ai.vendosKthesen({
          ai: kthesaAI,
          menyra,
          lejohetVazhdim,
          konteksti: gj.konteksti,
          gjuha,
          nrPyetjeve,
          nrAktual: aktuale.nr,
          pyetjetEMeparshme: kthesat.map((k) => k.pyetja),
          maksPyetje: max + ai.KUFIRI_I_SIGURISE,
        }),
        { konteksti: gj.konteksti, gjuha, nrAktual: aktuale.nr, kandidatiPyeti: ai.shenjatEBisedes(pergjigja).pyeti },
      );
      aktuale.pergjigja = pergjigja;
      const meta = `menyra=${menyra} qasja=${v.qasja?.qasja ?? "-"} shprehja=${v.pyetjetEKandidatit ? "buzeqeshje" : kthesaAI.shprehja}${v.pyetjetEKandidatit ? " pyetjet_e_kandidatit" : ""}`;
      if (v.qasja) gj.konteksti = ai.meQasjen(gj.konteksti, v.qasja);
      if (v.pyetjetEKandidatit) gj.konteksti = { ...gj.konteksti, pyetjet_e_kandidatit: aktuale.nr + 1 };
      if (!v.vazhdon) return { fund: true, reagimi: v.reagimi, meta };
      kthesat.push({
        id: `k${aktuale.nr + 1}`,
        nr: aktuale.nr + 1,
        lloji: v.lloji,
        reagimi: v.reagimi,
        pyetja: v.pyetja,
        pergjigja: null,
        vleresimi: null,
        pergjigjur_me: null,
      });
      return { fund: false, reagimi: v.reagimi, pyetja: v.pyetja, meta: `${v.lloji} ${meta}` };
    },
  };
}
