// Zëri i telefonit (expo-speech, pjesë e Expo Go): thotë pyetjen kur serveri s'jep zë. Pa lëvizje buzësh: ekrani tregon
// unazën "po flet" (PaneliIZerit). Vendimet (kur, çka, cili zë) janë te zeriLokal.ts; këtu vetëm luajtja dhe ndalimi.
import * as Speech from "expo-speech";

import { kodiIGjuhes, zgjidhZerin } from "./zeriLokal";

type Gjuha = "sq" | "en" | "de";
export type FundiILuajtjes = "mbaroi" | "ndalur" | "gabim";

// Lista e zërave lexohet një herë për gjuhë (mund të zgjasë në Android); `null` = s'ka zë të veçantë, përdoret i sistemit.
const zeriPerGjuhe = new Map<Gjuha, Promise<string | undefined>>();

function zeriIGjuhes(gjuha: Gjuha): Promise<string | undefined> {
  let z = zeriPerGjuhe.get(gjuha);
  if (!z) {
    z = Speech.getAvailableVoicesAsync()
      .then((zerat) => zgjidhZerin(zerat, gjuha))
      .catch(() => undefined);
    zeriPerGjuhe.set(gjuha, z);
  }
  return z;
}

let eFundit = 0; // vetëm luajtja e fundit raporton fundin (një "stop" për të vjetrën s'e mbyll të renë)

/**
 * Thotë tekstin me zërin e telefonit. `kurMbaron` thirret më së shumti një herë: "mbaroi", "ndalur" (e ndali sistemi) ose
 * "gabim" (pa motor zëri). Pas `ndaloLokalisht` s'thirret: radhën e mbyll vetë ai që e ndali. Kthen kur luajtja është nisur.
 */
export async function folLokalisht(
  teksti: string,
  gjuha: Gjuha,
  kur: { kurFillon?: () => void; kurMbaron: (fundi: FundiILuajtjes) => void },
): Promise<void> {
  const id = ++eFundit;
  let iMbyllur = false;
  const mbyll = (fundi: FundiILuajtjes) => {
    if (iMbyllur || id !== eFundit) return;
    iMbyllur = true;
    kur.kurMbaron(fundi);
  };
  try {
    await Speech.stop(); // asnjë fjali e vjetër s'flet mbi të renë
    const voice = await zeriIGjuhes(gjuha);
    if (id !== eFundit) return;
    // Shqip pa zë shqip në telefon (iPhone-i s'ka): zëri i sistemit do ta lexonte si anglisht. Pyetja mbetet me shkrim.
    if (gjuha === "sq" && !voice) {
      mbyll("gabim");
      return;
    }
    Speech.speak(teksti, {
      language: kodiIGjuhes(gjuha),
      voice,
      rate: 0.95, // pak më ngadalë: një intervistues që flet qartë, jo një lexues lajmesh
      pitch: 1,
      onStart: () => {
        if (id === eFundit) kur.kurFillon?.();
      },
      onDone: () => mbyll("mbaroi"),
      onStopped: () => mbyll("ndalur"),
      onError: () => mbyll("gabim"),
    });
  } catch {
    mbyll("gabim");
  }
}

/** Ndal zërin e telefonit (Ndalo, dalja, app-i në sfond). */
export function ndaloLokalisht(): void {
  eFundit++; // edhe një nisje që ende pret listën e zërave anulohet (s'flet pas daljes)
  Speech.stop().catch(() => {});
}
