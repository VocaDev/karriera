// "Ndërro punën" (10.12): fletë e shkurtër nga karta "Hapi i radhës" te Kreu. Listohen vetëm punët me rezultat "A jam gati?"
// (titulli · kompania · %), e tanishmja me ✓. Prekja e një rreshti ndërron kartën dhe e mbyll fletën: pa njoftim, pa sukses.
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { kontrolletEFundit } from "@/lib/gati";
import { punaEHeroit, punetPerNderrim } from "@/lib/kreu-logjika";
import { prekja } from "@/lib/prekja";
import { listaPerNderrim, usePunaEZgjedhur, zgjidhPunenEKreut, type PunaPerNderrim } from "@/lib/puna-e-kreut";
import { KOHA_E_LEXIMIT, meKohe } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { RREZJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function NderroPunen() {
  const t = useTema();
  const router = useRouter();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const zgjedhur = usePunaEZgjedhur(uid);
  const ngaKreu = listaPerNderrim(uid);
  // Rasti i rrallë kur fleta hapet pa Kreun (p.sh. faqja u rifreskua në web): i lexojmë vetë kontrollet e fundit.
  const [eLexuar, setELexuar] = useState<readonly PunaPerNderrim[] | null | "gabim">(null);
  useEffect(() => {
    if (ngaKreu) return;
    let aktiv = true;
    meKohe(kontrolletEFundit(10), KOHA_E_LEXIMIT)
      .then((v) => aktiv && setELexuar(punetPerNderrim(v)))
      .catch(() => aktiv && setELexuar("gabim"));
    return () => {
      aktiv = false;
    };
  }, [ngaKreu]);

  const punet = ngaKreu ?? (Array.isArray(eLexuar) ? eLexuar : null);
  const eTanishmja = punet ? punaEHeroit(punet, zgjedhur)?.puna_id ?? null : null;
  const mbyll = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <View style={[styles.faqja, { backgroundColor: t.sfondi }]}>
      <Stack.Screen options={{ title: "Ndërro punën" }} />
      <View style={styles.koka}>
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={22} accessibilityRole="header">
            Ndërro punën
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>Karta &quot;Hapi i radhës&quot; ndjek punën që zgjedh.</T>
        </View>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel="Mbyll"
          hitSlop={8}
          onPress={mbyll}
          style={[styles.mbyll, { backgroundColor: t.karta2 }]}
        >
          <Ikona emri={{ ios: "xmark", android: "close" }} madhesia={16} ngjyra={t.teksti} />
        </Prekshme>
      </View>

      {punet === null ? (
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
          {eLexuar === "gabim" ? "S'u lexuan punët e tua. Mbylle dhe provo përsëri nga Kreu." : "Po lexohen punët e tua…"}
        </T>
      ) : (
        <ScrollView style={[styles.lista, { backgroundColor: t.karta }]} bounces={false}>
          {punet.map((p, i) => {
            const aktive = p.puna_id === eTanishmja;
            return (
              <Prekshme
                key={p.puna_id}
                shkalla={1}
                accessibilityRole="button"
                accessibilityState={{ selected: aktive }}
                accessibilityLabel={`${p.titulli}, ${p.kompania}, ${p.perqindja} për qind gati`}
                onPress={() => {
                  prekja.zgjedhje();
                  if (uid && !aktive) zgjidhPunenEKreut(uid, p.puna_id);
                  mbyll();
                }}
              >
                <View style={[styles.rreshti, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.vija }]}>
                  <View style={styles.flex}>
                    <T madhesia={SHKALLA_TEKSTIT.body} pesha={aktive ? "gjysme" : undefined} numberOfLines={2}>
                      {p.titulli}
                    </T>
                    <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} numberOfLines={1}>
                      {p.kompania}
                    </T>
                  </View>
                  <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body} style={styles.perqindja}>
                    {p.perqindja}%
                  </T>
                  <View style={styles.shenja}>
                    {aktive && <Ikona emri={IKONAT.check} madhesia={18} ngjyra={t.teksti} />}
                  </View>
                </View>
              </Prekshme>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 22, gap: 16 },
  koka: { flexDirection: "row", alignItems: "center", gap: 12 },
  mbyll: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  lista: { flexGrow: 0, borderRadius: RREZJA.karta },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16, minHeight: 56 },
  perqindja: { fontVariant: ["tabular-nums"] },
  shenja: { width: 20, alignItems: "center" },
});
