// Ngjyrat e markës për kontrollet e sistemit (tab bar-i, segmentet), që Android të mos dalë me ngjyrën
// blu-lejla të Material-it (raporti i QA-së, 28.11). iOS mban pamjen e vet: aty jep vetëm ngjyrën e zgjedhjes.
// Çelësat (Switch) mbeten të sistemit, siç e do AGENTS.md (#13).
import { Platform } from "react-native";

import { SHKRONJAT, type Tema } from "@/lib/tema";

/** Props-et e përbashkëta të NativeTabs: emrat gjithmonë të dukshëm në Android, treguesi portokalli i butë. */
export function opsionetETabeve(t: Tema) {
  return {
    tintColor: t.theksi,
    badgeBackgroundColor: t.theksi,
    ...(Platform.OS === "android"
      ? {
          labelVisibilityMode: "labeled" as const,
          backgroundColor: t.karta,
          indicatorColor: t.theksiButë,
          rippleColor: t.theksiButë,
          badgeTextColor: "#FFFFFF",
          iconColor: { default: t.zbehur, selected: t.theksi },
          labelStyle: {
            default: { color: t.zbehur, fontFamily: SHKRONJAT.gjysme, fontSize: 12 },
            selected: { color: t.teksti, fontFamily: SHKRONJAT.trashe, fontSize: 12 },
          },
        }
      : {}),
  };
}

/** Ngjyra e segmentit të zgjedhur: në Android sfondi portokalli i butë; në iOS pamja e sistemit (undefined). */
export function ngjyraESegmentit(t: Tema): string | undefined {
  return Platform.OS === "android" ? t.theksiButë : undefined;
}
