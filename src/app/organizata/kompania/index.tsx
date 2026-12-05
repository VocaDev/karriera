// Kompania (bordi, ekrani 66): kush jeni, çka thonë kandidatët e dukshëm për pozitat e tua, dhe llogaria.
// Analitika llogaritet vetëm nga të dhëna të vërteta (kandidatët anonimë + totalet e serverit).
// Plani me pagesë, ekipi dhe përmbledhja javore s'ekzistojnë ende: s'shfaqen (pa reklama për gjëra që s'punojnë).
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import ButoniDil from "@/components/ButoniDil";
import FshiLlogarine from "@/components/FshiLlogarine";
import { gjendjaEGabimit, PA_INTERNET_KANDIDATET, useKandidatet } from "@/components/Kandidatet";
import { useNjoftim } from "@/components/Njoftimet";
import { Aftesia, Aftesite, Inicialet, NumratTre } from "@/components/rolet/Bordi";
import { FletaEOrganizates, KartaEOrganizates, useOrganizata } from "@/components/rolet/Verifikimi";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { GradientiSiper } from "@/components/TabEkrani";
import { Butoni, Karta, T } from "@/components/ui";
import { aftesiteMeTeShpeshta, MAS_PAK_SE_K, PRAGU_GATI } from "@/lib/kandidatet";
import { partneritetetEMia, pergjigjuPartneritetit, type FtesaEPartneritetit } from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { HAPESIRA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function Kompania() {
  const t = useTema();
  const { sesioni, profili } = useSesioni();
  const te_dhenat = useKandidatet();
  const { punet, kandidatet, numrat, rifreskim, rifresko } = te_dhenat;
  const njofto = useNjoftim();
  // PP04: profili i kompanisë dhe verifikimi. Pa verifikim, analitika e kandidatëve s'ka të dhëna (serveri: KRV01).
  const org = useOrganizata();
  const [fletaOrg, setFletaOrg] = useState(false);
  const verifikuar = org.gjendja === "verifikuar";
  // PP15: ftesat e partneritetit nga qendrat e karrierës.
  const [partneritetet, setPartneritetet] = useState<FtesaEPartneritetit[]>([]);
  useFocusEffect(
    useCallback(() => {
      partneritetetEMia().then(setPartneritetet).catch(() => {});
    }, []),
  );
  async function pergjigju(p: FtesaEPartneritetit, pranon: boolean) {
    try {
      await pergjigjuPartneritetit(p.qendra_id, pranon);
      prekja.sukses();
      njofto(pranon ? `Tani je partner me ${p.emri}` : "Ftesa u refuzua", "sukses");
      setPartneritetet(await partneritetetEMia());
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt", "gabim");
    }
  }

  const analitika = useMemo(() => {
    if (!kandidatet) return null;
    // Kandidatura = kandidat × pozitë: serveri s'e lidh të njëjtin person mes pozitave, prandaj numërojmë kandidaturat.
    const mesatarja = kandidatet.length
      ? Math.round(kandidatet.reduce((s, k) => s + k.perqindja, 0) / kandidatet.length)
      : null;
    return {
      teGatshem: kandidatet.length,
      mesatarja,
      meIntervisten: kandidatet.filter((k) => k.intervista_nota !== null).length,
      mungojne: aftesiteMeTeShpeshta(kandidatet, "mungon"),
      kane: aftesiteMeTeShpeshta(kandidatet, "ke"),
    };
  }, [kandidatet]);
  // Kontrollet "A jam gati?" përfshijnë edhe kërkues pa pëlqim: serveri i jep vetëm kur një pozitë ka ≥ 5 (përndryshe null).
  // Mbledhim vetëm ato që erdhën; nëse disa pozita kanë më pak se 5, e themi "të paktën".
  const kontrolle = useMemo(() => {
    if (!numrat || numrat.size === 0) return null;
    const vlerat = [...numrat.values()].map((n) => n.kontrolluan);
    const teNjohura = vlerat.filter((v): v is number => v !== null);
    return { shuma: teNjohura.reduce((s, v) => s + v, 0), kaTeFshehura: teNjohura.length < vlerat.length };
  }, [numrat]);

  const gabimi = verifikuar ? gjendjaEGabimit(te_dhenat) : null;

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.faqja}
      refreshControl={<RefreshControl refreshing={rifreskim} onRefresh={rifresko} tintColor={t.zbehur} />}
    >
      <GradientiSiper />
      {kandidatet !== null && <ShiritiPaInternet teksti={PA_INTERNET_KANDIDATET.cfare} />}

      <KartaEOrganizates organizata={org.organizata} lloji="kompani" onNdrysho={() => setFletaOrg(true)} />
      <T zbehur madhesia={13} style={styles.kokaEGrupit}>
        {[profili?.emri, sesioni?.user.email, punet ? `${punet.length} ${punet.length === 1 ? "pozitë" : "pozita"} në Karriera` : null]
          .filter(Boolean)
          .join(" · ")}
      </T>

      {partneritetet.length > 0 && (
        <>
          <T pesha="gjysme" madhesia={13} zbehur style={styles.kokaEGrupit} accessibilityRole="header">
            Qendrat e karrierës
          </T>
          {partneritetet.map((p) => (
            <Karta key={p.qendra_id} style={styles.analitika}>
              <View style={styles.rreshtiQendres}>
                <Inicialet emri={p.emri} />
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.flex}>
                  {p.emri}
                  {p.universiteti ? ` · ${p.universiteti}` : ""}
                </T>
              </View>
              <T zbehur madhesia={13}>
                {p.gjendja === "pranuar"
                  ? "Partner. Qendra mund t'ua rekomandojë pozitat e tua aktive studentëve të vet. Ata i shohin si rekomandim, me lidhjen te \"A jam gati?\"."
                  : p.gjendja === "refuzuar"
                    ? "E refuzuat ftesën."
                    : "Të fton të bëhesh partner: qendra mund t'ua rekomandojë pozitat e tua aktive studentëve të vet. S'sheh kandidatët e tu."}
              </T>
              {p.gjendja === "ftuar" && (
                <View style={styles.butonat}>
                  <Butoni teksti="Prano" onPress={() => pergjigju(p, true)} style={styles.flex} />
                  <Butoni teksti="Jo tani" lloji="soft" onPress={() => pergjigju(p, false)} style={styles.flex} />
                </View>
              )}
            </Karta>
          ))}
        </>
      )}

      <T pesha="gjysme" madhesia={13} zbehur style={styles.kokaEGrupit} accessibilityRole="header">
        Kandidatët për pozitat e tua
      </T>
      {!verifikuar ? (
        <Karta style={styles.analitika}>
          <T zbehur madhesia={13.5}>
            Analitika e kandidatëve hapet pasi kompania të verifikohet.
          </T>
        </Karta>
      ) : gabimi ?? (
        <Karta style={styles.analitika}>
          {analitika === null ? (
            <Pulsi>
              <View style={styles.skeleti} accessible accessibilityLabel="Po llogaritet analitika">
                <Vije gjeresia="70%" lartesia={22} />
                <Vije gjeresia="90%" lartesia={13} />
                <Vije gjeresia="60%" lartesia={13} />
              </View>
            </Pulsi>
          ) : (
            <>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                Kërkesa dhe oferta · pozitat e tua
              </T>
              <NumratTre
                brendaKartes
                numrat={[
                  [`kandidatura gati (≥ ${PRAGU_GATI}%)`, analitika.teGatshem],
                  ["gatishmëria mes.", analitika.mesatarja !== null ? `${analitika.mesatarja}%` : null],
                  ["me intervistë", analitika.meIntervisten],
                ]}
              />
              {analitika.teGatshem === 0 ? (
                <T zbehur madhesia={13.5}>
                  Ende asnjë kandidat i dukshëm: s&apos;ka çka të krahasohet. Analitika mbushet sapo kandidatët të zgjedhin të duken.
                </T>
              ) : (
                <>
                  {analitika.mungojne.length > 0 && (
                    <View style={styles.grupi}>
                      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>Të rralla te kandidatët (u mungojnë më shpesh)</T>
                      <Aftesite>
                        {analitika.mungojne.map((a) => (
                          <Aftesia key={a.aftesia} teksti={`${a.aftesia} · ${a.numri}`} lloji="mungon" />
                        ))}
                      </Aftesite>
                    </View>
                  )}
                  {analitika.kane.length > 0 && (
                    <View style={styles.grupi}>
                      <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>Të zakonshme (i kanë më shpesh)</T>
                      <Aftesite>
                        {analitika.kane.map((a) => (
                          <Aftesia key={a.aftesia} teksti={`${a.aftesia} · ${a.numri}`} lloji="ka" />
                        ))}
                      </Aftesite>
                    </View>
                  )}
                </>
              )}
              {kontrolle !== null && (
                <T zbehur madhesia={12.5}>
                  {kontrolle.shuma === 0
                    ? `Kontrollet "A jam gati?" për pozitat e tua: ${MAS_PAK_SE_K} për secilën pozitë (nën 5 s'tregojmë numër, që të mos dallohet askush).`
                    : `${kontrolle.kaTeFshehura ? "Të paktën " : ""}${kontrolle.shuma} kontrolle "A jam gati?" për pozitat e tua (vetëm numri; pozitat me më pak se 5 s'numërohen).`}
                </T>
              )}
            </>
          )}
        </Karta>
      )}

      <ButoniDil />
      {/* Punëdhënësi s'ka tab Profili: fshirja e llogarisë (kërkesë e Google Play) jeton këtu, poshtë "Dil". */}
      <FshiLlogarine lloji="punedhenes" />
      {fletaOrg && (
        <FletaEOrganizates
          hapur
          lloji="kompani"
          organizata={org.organizata}
          onMbyll={() => setFletaOrg(false)}
          onRuajtur={(o) => {
            org.setOrganizata(o);
            setFletaOrg(false);
            org.rifresko();
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexGap: { flex: 1, gap: 3 },
  faqja: { padding: HAPESIRA.ekrani, gap: 12, paddingBottom: 120 },
  kokaEGrupit: { paddingHorizontal: 6, marginTop: 6 },
  analitika: { gap: 10 },
  skeleti: { gap: 10 },
  grupi: { gap: 6 },
  rreshtiQendres: { flexDirection: "row", alignItems: "center", gap: 12 },
  rreshti: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  butonat: { flexDirection: "row", gap: 8 },
});
