// Diagnostika e zërit (Genti, 30.11: zëri është "e gjithë pika e app-it"): ngjarje pa përmbajtje kur zëri dështon në
// telefona të vërtetë. Vetëm emri, kodi i shkurtër i shkakut (`burimi`) dhe platforma (`menyra`): asnjë audio, asnjë tekst.
// Kërkon migrimin 20261130140000_ngjarjet_zeri.sql; pa të serveri i refuzon dhe radha i hedh (s'prish asgjë).
import { Platform } from "react-native";

import { ngjarje } from "@/lib/analitika";

export type NgjarjaEZerit = "zeri_tts_deshtoi" | "zeri_regjistrimi_bosh" | "zeri_ngarkimi_deshtoi" | "zeri_pa_ze";

/** `shkaku`: kod i shkurtër pa hapësira (p.sh. "kuota", "telefoni", "bosh", "rrjeti"). */
export function diagnozoZerin(emri: NgjarjaEZerit, shkaku: string): void {
  ngjarje(emri, { burimi: shkaku.replace(/[^a-z0-9_]/gi, "_").slice(0, 30), menyra: Platform.OS });
}
