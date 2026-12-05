// Karta e kandidatit anonim te lista e ngushtë e një pozite (bordi 61, `.cand`): renditja në rreth të zi, etiketa,
// "84% përputhje · …" dhe butoni i vogël "Fto" djathtas; poshtë "pse"-ja si `.skill`: çka ka (✓ jeshile), intervista
// dhe CV-ja (neutrale), çka i mungon (e kuqe). Kur është ftuar, butoni bëhet faza e ftesës. Prekja e kartës hap raportin.
import { Link } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Aftesia, Aftesite, ChipGjendjeje, Renditja } from "@/components/rolet/Bordi";
import { T } from "@/components/ui";
import type { KandidatIPozites } from "@/lib/ftesat";
import { EMRAT_E_FAZAVE } from "@/lib/pipeline";
import { arsyejaERenditjes } from "@/lib/renditja";
import { hijaEKartes, RREZJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export function pershkrimiICV(k: KandidatIPozites): string | null {
  if (!k.cv) return null;
  const pjeset = [
    `CV ${k.cv.nota}/100`,
    `${k.cv.pervoja} ${k.cv.pervoja === 1 ? "përvojë" : "përvoja"}`,
    `${k.cv.projektet} ${k.cv.projektet === 1 ? "projekt" : "projekte"}`,
  ];
  if (k.cv.gjuhet.length) pjeset.push(k.cv.gjuhet.join(", "));
  return pjeset.join(" · ");
}

/** Rreshti i vogël nën emrin (bordi: "84% përputhje · i lirë nga 1.12"): vetëm çka dimë. */
function rreshtiIVogel(k: KandidatIPozites): string {
  const pjeset = [`${k.perqindja}% përputhje`];
  pjeset.push(k.llogaritur_kur === "kete_jave" ? "kontrolli këtë javë" : k.llogaritur_kur === "kete_muaj" ? "kontrolli këtë muaj" : "kontroll më i vjetër");
  return pjeset.join(" · ");
}

export default function KartaEKandidatit({
  kandidati,
  renditja,
  iRi = false,
  onFto,
}: {
  kandidati: KandidatIPozites;
  renditja: number;
  /** Bordi 61c: u shfaq te lista që nga vizita e fundit e kësaj pozite. */
  iRi?: boolean;
  onFto: () => void;
}) {
  const t = useTema();
  const cv = pershkrimiICV(kandidati);
  const iFtuar = !!(kandidati.ftesa_id && kandidati.faza);
  return (
    <View style={[styles.karta, { backgroundColor: t.karta, boxShadow: hijaEKartes(t) }]}>
      <View style={styles.lart}>
        <Link href={{ pathname: "/kandidati/[kodi]", params: { kodi: kandidati.kodi, puna: kandidati.puna_id } }} asChild>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={`${renditja}. ${kandidati.etiketa}${iRi ? ", i ri" : ""}. ${arsyejaERenditjes(kandidati)}${cv ? `. ${cv}` : ""}`}
            accessibilityHint="Hap raportin anonim"
            style={styles.emri}
          >
            <Renditja nr={renditja} />
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                {kandidati.etiketa}
              </T>
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
                {rreshtiIVogel(kandidati)}
              </T>
            </View>
            {iRi && <ChipGjendjeje teksti="E re" lloji="neutral" />}
          </Prekshme>
        </Link>
        {iFtuar && kandidati.ftesa_id && kandidati.faza ? (
          <Link href={{ pathname: "/organizata/ftesat/[id]", params: { id: kandidati.ftesa_id } }} asChild>
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel={`Ftesa: ${EMRAT_E_FAZAVE[kandidati.faza]}. Hap bisedën`}
              hitSlop={6}
              style={StyleSheet.flatten([styles.butoniVogel, { backgroundColor: t.karta2 }])}
            >
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={kandidati.faza === "punesuar" ? t.okTekst : t.teksti}>
                {EMRAT_E_FAZAVE[kandidati.faza]}
              </T>
            </Prekshme>
          </Link>
        ) : (
          <Prekshme
            onPress={onFto}
            accessibilityRole="button"
            accessibilityLabel={`Fto ${kandidati.etiketa}`}
            hitSlop={6}
            style={[styles.butoniVogel, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.sfondi}>
              Fto
            </T>
          </Prekshme>
        )}
      </View>
      <Aftesite>
        {kandidati.intervista_nota !== null && (
          <Aftesia
            teksti={`${kandidati.intervista_nr} ${kandidati.intervista_nr === 1 ? "intervistë" : "intervista"} · ${kandidati.intervista_nota}`}
          />
        )}
        {kandidati.cv && <Aftesia teksti={`CV ${kandidati.cv.nota}`} />}
        {kandidati.cv?.gjuhet.slice(0, 1).map((g) => <Aftesia key={`gj-${g}`} teksti={g} />)}
        {kandidati.ke.slice(0, 3).map((a) => (
          <Aftesia key={`ke-${a}`} teksti={a} lloji="ka" />
        ))}
        {kandidati.mungon.slice(0, 2).map((a) => (
          <Aftesia key={`mu-${a}`} teksti={a} lloji="mungon" />
        ))}
      </Aftesite>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  karta: { gap: 8, borderRadius: RREZJA.karta, paddingVertical: 12, paddingHorizontal: 14 },
  lart: { flexDirection: "row", alignItems: "center", gap: 10 },
  emri: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  butoniVogel: { height: 36, borderRadius: RREZJA.kapsule, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", minWidth: 64 },
});
