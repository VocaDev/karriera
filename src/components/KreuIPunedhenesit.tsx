// Kreu i punëdhënësit (bordi, ekrani 59): emri i kompanisë me "E verifikuar", tre numrat që i duhen HR-it
// (.stats3), veprimi kryesor me kufi portokalli dhe "Më të mirët për …" si listë e grupuar me renditjen.
// Të gjitha nga të dhëna të vërteta. Bordi tregon edhe "Sill shpalljen nga linku", intervistën e nesërme dhe kohën e
// përgjigjes: leximi i linkut për kompanitë (PP24), oraret dhe koha e përgjigjes s'ekzistojnë ende, ndaj s'shfaqen.
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import {
  gjendjaEGabimit,
  MesazhiNeQender,
  PA_INTERNET_KANDIDATET,
  ShenimiIPrivatesise,
  SkeletiIKandidateve,
  TEKSTI_PA_KANDIDATE,
  useKandidatet,
} from "@/components/Kandidatet";
import Prekshme from "@/components/Prekshme";
import { ChipGjendjeje, KartaEVeprimit, NumratTre, Renditja } from "@/components/rolet/Bordi";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { GradientiSiper } from "@/components/TabEkrani";
import { IKONAT, Lista, Rreshti, T } from "@/components/ui";
import { ftesatEPunedhenesit } from "@/lib/ftesat";
import type { Kandidati } from "@/lib/kandidatet";
import { useSesioni } from "@/lib/sesioni";
import { HAPESIRA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

/** "84% · intervistë 72 · React, Git" (bordi: "84% · simulim 78 ✓ · anglisht C1 ✓ · Mitrovicë"). */
export function pershkrimiIKandidatit(k: Kandidati): string {
  const pjeset = [`${k.perqindja}%`];
  pjeset.push(k.intervista_nota !== null ? `intervistë ${k.intervista_nota}` : "pa intervistë");
  if (k.ke.length) pjeset.push(k.ke.slice(0, 2).join(", "));
  return pjeset.join(" · ");
}

export default function KreuIPunedhenesit() {
  const t = useTema();
  const router = useRouter();
  const { profili } = useSesioni();
  const te_dhenat = useKandidatet();
  const { punet, kandidatet, rifreskim, rifresko } = te_dhenat;
  // "Ftesa pranuar": ftesat që kandidati i pranoi (dhe çdo fazë pas saj).
  const [pranuar, setPranuar] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      ftesatEPunedhenesit()
        .then((f) => setPranuar(f.filter((x) => ["pranuar", "interviste", "oferte", "punesuar"].includes(x.faza)).length))
        .catch(() => setPranuar(null));
    }, []),
  );

  // Pozita që shfaqet: më e reja që ka të paktën një kandidat (punet vjen nga më e reja).
  const pozita = useMemo(() => {
    if (!punet || !kandidatet) return null;
    return punet.find((p) => kandidatet.some((k) => k.puna_id === p.id)) ?? null;
  }, [punet, kandidatet]);
  const top3 = useMemo(
    () => (pozita && kandidatet ? kandidatet.filter((k) => k.puna_id === pozita.id).slice(0, 3) : []),
    [pozita, kandidatet],
  );
  const aktive = punet ? punet.filter((p) => p.aktive).length : null;

  const gabimi = gjendjaEGabimit(te_dhenat);

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.faqja}
      refreshControl={<RefreshControl refreshing={rifreskim} onRefresh={rifresko} tintColor={t.zbehur} />}
    >
      <GradientiSiper />
      {kandidatet !== null && <ShiritiPaInternet teksti={PA_INTERNET_KANDIDATET.cfare} />}
      <View style={styles.koka}>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.flex} numberOfLines={1}>
          {profili?.organizata || profili?.emri || " "}
        </T>
        <ChipGjendjeje teksti="E verifikuar" />
      </View>

      <NumratTre
        numrat={[
          ["pozita aktive", aktive],
          ["kandidatura gati", kandidatet?.length ?? null],
          ["ftesa pranuar", pranuar],
        ]}
      />

      <KartaEVeprimit
        href="/pune/shto"
        ikona={IKONAT.plus}
        titulli="Shto një pozitë"
        nentitulli="Kandidatët e shohin menjëherë dhe e kontrollojnë sa janë gati për të."
      />

      <View style={styles.koka}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} style={styles.flex} accessibilityRole="header">
          {pozita ? `Më të mirët për ${pozita.titulli}` : "Më të mirët"}
        </T>
        {top3.length > 0 && (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Renditja e kandidatëve"
            hitSlop={8}
            onPress={() => router.navigate("/organizata/kandidatet")}
            style={styles.lidhja}
          >
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel} ngjyra={t.theksiTekst}>
              Renditja
            </T>
          </Prekshme>
        )}
      </View>

      {gabimi ??
        (kandidatet === null ? (
          <SkeletiIKandidateve />
        ) : punet?.length === 0 ? (
          <MesazhiNeQender
            titulli="Fillo me pozitën e parë"
            teksti="Shto një pozitë me kartën lart. Më të mirët për të, pa emër, dalin këtu sapo kandidatët të jenë gati."
          />
        ) : top3.length === 0 ? (
          <MesazhiNeQender titulli="Ende asnjë kandidat i dukshëm" teksti={TEKSTI_PA_KANDIDATE} />
        ) : (
          <Lista>
            {top3.map((k, i) => (
              <Rreshti
                key={k.kodi}
                ndares={i > 0}
                etiketa={`${i + 1}. ${k.etiketa}, ${pershkrimiIKandidatit(k)}. Hap raportin anonim`}
                onPress={() => router.push({ pathname: "/kandidati/[kodi]", params: { kodi: k.kodi, puna: k.puna_id } })}
                titulli={
                  <View style={styles.rreshti}>
                    <Renditja nr={i + 1} />
                    <View style={styles.flex}>
                      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                        {k.etiketa}
                      </T>
                      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={1}>
                        {pershkrimiIKandidatit(k)}
                      </T>
                    </View>
                  </View>
                }
              />
            ))}
          </Lista>
        ))}

      <ShenimiIPrivatesise />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: HAPESIRA.ekrani, gap: 12, paddingBottom: 120 },
  koka: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  lidhja: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "flex-end" },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
});
