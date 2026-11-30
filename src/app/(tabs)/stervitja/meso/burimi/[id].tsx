// Mëso: detajet e një burimi. Hapet te faqja e ofruesit (shfletuesi brenda app-it); "e nisa / e mbarova" e shënon
// vetë përdoruesi, hapja e linkut s'e shënon asgjë.
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Share, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { ButoniKryesor } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Vije, Pulsi } from "@/components/Skeleti";
import { TabScroll } from "@/components/TabEkrani";
import { LidhjetEYouTube } from "@/components/meso/Atribuimi";
import { ButoniIVogel, KartaEGabimit, KartaPerMysafirin, SkeletiIBurimeve } from "@/components/meso/Gjendjet";
import { Fotoja, fotojaEBurimit, IKONAT_E_MESOS, metaEBurimit } from "@/components/meso/RreshtiBurimit";
import { useKatalogun } from "@/components/meso/useKatalogun";
import { RrugaEMadhe } from "@/components/RrugaEGatishmerise";
import { Chip, IKONAT, Ikona, Karta, T, Titulli } from "@/components/ui";
import { KONTROLLUAR_ME } from "@/data/meso/burimet";
import { emriIAftesise, gjejBurimin } from "@/data/meso/katalogu";
import type { Burimi } from "@/data/meso/tipet";
import { lexoProgresinMeso, mesoPerPunen, punetESynuara, ruajGjendjenEBurimit, rrugaCertifikatesSeRe, rrugaMeso } from "@/lib/meso";
import { fjaliaEBravos, hapiUKryeTani, numratEAftesise } from "@/lib/meso-bravo";
import { eshteIdEKatalogut, lexoArtikujtEKatalogut } from "@/lib/meso-katalogu";
import { useLeximin } from "@/lib/meso-leximi";
import { dataShqip, eshteNeYouTube, etiketaEPrejardhjes, type GjendjaEBurimit } from "@/lib/meso-logjika";
import { KOHA, LEHTESIMI } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

const GJENDJET: readonly { vlera: GjendjaEBurimit | null; etiketa: string }[] = [
  { vlera: null, etiketa: "Pa nisur" },
  { vlera: "nisur", etiketa: "E nisa" },
  { vlera: "mbaruar", etiketa: "E mbarova" },
];

function tekstiICertifikates(b: Burimi): string {
  if (b.certifikata === "falas") return "Certifikatë ose dëshmi pjesëmarrjeje falas.";
  if (b.certifikata === "me-pagese") return "Certifikata është me pagesë.";
  if (b.certifikata === "shiko-faqen") return "Për certifikatën dhe çmimin e saj shiko te faqja e ofruesit.";
  return "Pa certifikatë.";
}

export default function BurimiIMesos() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { sesioni, mysafir } = useSesioni();
  const zgjedhur = gjejBurimin(id);
  // Artikujt e meso_katalogu lexohen nga serveri (me llogari).
  const idEKatalogut = !zgjedhur && typeof id === "string" && eshteIdEKatalogut(id) ? id : "";
  const lexo = useCallback(() => lexoArtikujtEKatalogut(idEKatalogut ? [idEKatalogut] : []), [idEKatalogut]);
  const nga = useLeximin(lexo, `${sesioni?.user.id ?? "mysafir"}:${idEKatalogut}`, !mysafir && idEKatalogut !== "");
  const burimi = zgjedhur ?? nga.teDhenat?.[0];

  if (!burimi && idEKatalogut && !mysafir && nga.teDhenat === null) {
    return (
      <TabScroll>
        <Stack.Screen options={{ title: "" }} />
        {nga.gabimi !== null ? (
          <KartaEGabimit gabimi={nga.gabimi} mbetet="ky burim s'shfaqet tani" provo={nga.rifresko} />
        ) : (
          <SkeletiIBurimeve sa={1} etiketa="Po lexohet burimi" />
        )}
      </TabScroll>
    );
  }

  if (!burimi) {
    return (
      <TabScroll>
        <Stack.Screen options={{ title: "" }} />
        <Titulli>Burimi s&apos;u gjet</Titulli>
        <T zbehur madhesia={14}>
          Ky burim s&apos;është më te lista. Mund të jetë hequr sepse linku s&apos;punonte.
        </T>
        <ButoniIVogel teksti="Kthehu te Mëso" onPress={() => router.replace(rrugaMeso("/stervitja/meso"))} />
      </TabScroll>
    );
  }
  return <Detajet burimi={burimi} />;
}

function Detajet({ burimi }: { burimi: Burimi }) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const router = useRouter();
  const { puna } = useLocalSearchParams<{ puna?: string }>();
  const njofto = useNjoftim();
  const { width } = useWindowDimensions();
  const { sesioni, mysafir } = useSesioni();
  const progresi = useLeximin(lexoProgresinMeso, sesioni?.user.id ?? "mysafir", !mysafir);
  // I njëjti katalog si listat (të zgjedhurat + artikujt e serverit), që "1 nga N" te lavdërimi t'i numërojë edhe ata.
  const { katalogu } = useKatalogun(burimi.aftesite.slice(0, 1), sesioni?.user.id ?? "mysafir", !mysafir);
  const [duke_ruajtur, setDukeRuajtur] = useState(false);
  const zene = useRef(false);
  // Puna nga vjen (?puna=): mungesat e saj, që të dimë kur "E mbarova" e kryen hapin Mëso të rrugës (UX #10).
  const lexoPunen = useCallback(() => punetESynuara(5, puna || undefined), [puna]);
  const punet = useLeximin(lexoPunen, `${sesioni?.user.id ?? "mysafir"}:${puna ?? ""}`, !mysafir && !!puna);
  const punaESynuar = puna ? punet.teDhenat?.find((x) => x.puna_id === puna) : undefined;
  const [hapiUKrye, setHapiUKrye] = useState(false);

  const gjendja = progresi.teDhenat?.get(burimi.id) ?? null;
  const kaFoto = fotojaEBurimit(burimi) !== null;
  const neYouTube = eshteNeYouTube(burimi.url);
  const platforma = etiketaEPrejardhjes(burimi);
  const gjeresiaEFotos = Math.min(width - 36, 520);

  async function hape() {
    prekja.zgjedhje();
    const deshtoi = () => njofto("S'u hap burimi. Provo përsëri.", "gabim");
    // YouTube: te app-i i tyre kur është i instaluar (rregullat e YouTube-it: video luhet te player-i i vet).
    const [e_para, rezerva] = neYouTube
      ? [() => Linking.openURL(burimi.url), () => WebBrowser.openBrowserAsync(burimi.url)]
      : [() => WebBrowser.openBrowserAsync(burimi.url), () => Linking.openURL(burimi.url)];
    try {
      await e_para();
    } catch {
      await rezerva().catch(deshtoi);
    }
  }

  async function shenjo(e_re: GjendjaEBurimit | null) {
    const e_vjetra = gjendja;
    if (e_re === e_vjetra || zene.current) return;
    const para = progresi.teDhenat ?? new Map<string, GjendjaEBurimit>();
    zene.current = true;
    setDukeRuajtur(true);
    prekja.zgjedhje();
    const vendose = (g: GjendjaEBurimit | null) =>
      progresi.vendos((para) => {
        const harta = new Map(para);
        if (g === null) harta.delete(burimi.id);
        else harta.set(burimi.id, g);
        return harta;
      });
    vendose(e_re); // menjëherë në ekran; kthehet mbrapsht nëse ruajtja dështon
    try {
      await ruajGjendjenEBurimit(burimi.id, e_re, burimi.prejardhja ? burimi.aftesite : []);
      if (e_re === "mbaruar") {
        prekja.sukses();
        // Zëri i trajnerit (UX #6): lavdëron gjënë konkrete, me numrat e vërtetë.
        njofto(fjaliaEBravos(numratEAftesise(burimi, katalogu, para)), "sukses");
        if (punaESynuar) {
          const pas = new Map(para).set(burimi.id, "mbaruar" as const);
          setHapiUKrye(hapiUKryeTani(mesoPerPunen(punaESynuar.mungon, para).gati, mesoPerPunen(punaESynuar.mungon, pas).gati));
        }
      } else {
        setHapiUKrye(false);
      }
    } catch (e) {
      vendose(e_vjetra);
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt. Provo përsëri.", "gabim");
    } finally {
      zene.current = false;
      setDukeRuajtur(false);
    }
  }

  return (
    <TabScroll onRefresh={mysafir ? undefined : progresi.rifresko} refreshing={progresi.rifreskon}>
      <Stack.Screen options={{ title: "" }} />
      <ShiritiPaInternet teksti="Për ta hapur burimin duhet internet" />

      {kaFoto && (
        <Prekshme onPress={hape} accessibilityRole="button" accessibilityLabel={`Luaj videon: ${burimi.titulli}`} style={styles.fotoja}>
          <Fotoja burimi={burimi} gjeresia={gjeresiaEFotos} lartesia={Math.round((gjeresiaEFotos * 9) / 16)} />
          <View style={styles.luajVendi} pointerEvents="none">
            <View style={styles.luaj}>
              <Ikona emri={IKONAT_E_MESOS.luaj} madhesia={22} ngjyra="#FFFFFF" />
            </View>
          </View>
        </Prekshme>
      )}

      <Titulli>{burimi.titulli}</Titulli>
      <T zbehur madhesia={14}>
        {burimi.nga === platforma ? metaEBurimit(burimi) : `${burimi.nga} · ${metaEBurimit(burimi)}`}
      </T>
      {burimi.pershkrimi !== "" && (
        <T madhesia={15.5} style={styles.pershkrimi}>
          {burimi.pershkrimi}
        </T>
      )}
      <View style={styles.aftesite}>
        <Chip teksti={platforma} aktiv />
        {burimi.aftesite.map((a) => (
          <Chip key={a} teksti={emriIAftesise(a)} />
        ))}
      </View>

      <Karta style={styles.karta}>
        <View style={styles.rresht}>
          <Ikona emri={IKONAT_E_MESOS.certifikata} madhesia={18} />
          <T pesha="gjysme" madhesia={14.5} style={styles.flex}>
            {tekstiICertifikates(burimi)}
          </T>
        </View>
        {burimi.shenim && (
          <T zbehur madhesia={13.5}>
            {burimi.shenim}
          </T>
        )}
        {burimi.meKufizime && (
          <T zbehur madhesia={13.5}>
            Hyrja falas ka kufizime: para se të nisësh, kontrollo çka hapet pa pagesë.
          </T>
        )}
        <T zbehur madhesia={12.5}>
          {!burimi.prejardhja
            ? `Zgjedhur me dorë. Linku u kontrollua më ${dataShqip(KONTROLLUAR_ME)}.`
            : burimi.perditesuar && burimi.prejardhja !== "openlearn"
              ? `Nga ${platforma}, lexuar më ${dataShqip(burimi.perditesuar)}.`
              : `Nga ${platforma}.`}
        </T>
      </Karta>

      <ButoniKryesor
        teksti={neYouTube ? "Hap te YouTube" : "Hap burimin"}
        accessibilityHint="Hapet te faqja e ofruesit"
        onPress={hape}
      />
      {neYouTube && <LidhjetEYouTube />}
      <ButoniIVogel
        teksti="Ndaje linkun"
        onPress={() => {
          Share.share({ message: `${burimi.titulli}\n${burimi.url}` }).catch(() => {});
        }}
      />

      {mysafir ? (
        <KartaPerMysafirin teksti="Me llogari e shënon çka ke nisur dhe mbaruar, dhe e sheh te hapi Mëso i çdo pune." />
      ) : progresi.teDhenat === null ? (
        progresi.gabimi !== null ? (
          <KartaEGabimit gabimi={progresi.gabimi} mbetet="progresi yt s'shfaqet tani" provo={progresi.rifresko} />
        ) : (
          <Karta>
            <Pulsi>
              <Vije gjeresia="100%" lartesia={32} rrezja={10} />
            </Pulsi>
          </Karta>
        )
      ) : (
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={15.5}>
            Progresi im
          </T>
          <View pointerEvents={duke_ruajtur ? "none" : "auto"}>
            <SegmentedControl
              values={GJENDJET.map((g) => g.etiketa)}
              selectedIndex={Math.max(0, GJENDJET.findIndex((g) => g.vlera === gjendja))}
              onChange={(e) => {
                shenjo(GJENDJET[e.nativeEvent.selectedSegmentIndex]?.vlera ?? null);
              }}
              appearance={t.errët ? "dark" : "light"}
              accessibilityLabel="Progresi im me këtë burim"
            />
          </View>
          <T zbehur madhesia={13}>
            E shënon vetë, kur e ke bërë vërtet.
          </T>
          {/* Pas "E mbarova": hapi tjetër, jo rrugë qorre (UX #10). */}
          {gjendja === "mbaruar" && hapiUKrye && puna && punaESynuar && (
            <HapiMesoUKrye puna={puna} titulli={punaESynuar.titulli} />
          )}
          {gjendja === "mbaruar" && !hapiUKrye && (
            // Orientimi: hapat pas "E mbarova" hyjnë me zbehje (220 ms), jo papritur; Reduce Motion: menjëherë.
            <Animated.View entering={qetesi ? undefined : FadeIn.duration(KOHA.mesme).easing(LEHTESIMI.hyrje)} style={styles.paMbarimit}>
            {puna ? (
              <>
                <ButoniIVogel
                  teksti="Praktiko intervistën përsëri"
                  onPress={() => router.push({ pathname: "/intervista", params: { puna } } as unknown as Href)}
                />
                <ButoniIVogel
                  teksti="Kthehu te puna"
                  onPress={() => router.push({ pathname: "/pune/[id]", params: { id: puna } })}
                />
              </>
            ) : (
              <ButoniIVogel teksti="Kthehu te Mëso" onPress={() => router.back()} />
            )}
            </Animated.View>
          )}
          {gjendja === "mbaruar" && burimi.certifikata !== "jo" && (
            <ButoniIVogel
              teksti="E more certifikatën? Shtoje"
              onPress={() =>
                router.push(rrugaCertifikatesSeRe({ emri: burimi.titulli, leshuesi: burimi.nga }))
              }
            />
          )}
        </Karta>
      )}
    </TabScroll>
  );
}

/**
 * Hapi Mëso u krye (UX #10): karta rrëshqet lart, rruga tregon Mëso ✓ dhe Gati si hapin tjetër, ✓ pulson një herë
 * (1 → 1.15 → 1). Reduce Motion: shfaqet menjëherë, pa lëvizje. Butoni çon te "A jam gati?" për këtë punë.
 */
function HapiMesoUKrye({ puna, titulli }: { puna: string; titulli: string }) {
  const t = useTema();
  const router = useRouter();
  const qetesi = useReducedMotion();
  const zhvendosja = useSharedValue(qetesi ? 0 : 28);
  const dukshmeria = useSharedValue(qetesi ? 1 : 0);
  const shkalla = useSharedValue(1);
  useEffect(() => {
    if (qetesi) return;
    zhvendosja.set(withTiming(0, { duration: KOHA.mesme + 80, easing: LEHTESIMI.hyrje }));
    dukshmeria.set(withTiming(1, { duration: KOHA.mesme, easing: LEHTESIMI.hyrje }));
    shkalla.set(
      withSequence(
        withTiming(1, { duration: KOHA.mesme }),
        withTiming(1.15, { duration: 140, easing: LEHTESIMI.hyrje }),
        withTiming(1, { duration: 180, easing: LEHTESIMI.hyrje }),
      ),
    );
  }, [qetesi, zhvendosja, dukshmeria, shkalla]);
  const stiliIKartes = useAnimatedStyle(() => ({ opacity: dukshmeria.get(), transform: [{ translateY: zhvendosja.get() }] }));
  const stiliIShenjes = useAnimatedStyle(() => ({ transform: [{ scale: shkalla.get() }] }));
  return (
    <Animated.View style={[styles.hapiUKrye, { backgroundColor: t.karta2 }, stiliIKartes]} accessibilityLiveRegion="polite">
      <View style={styles.rresht}>
        <Animated.View style={[styles.shenja, { backgroundColor: t.okButë }, stiliIShenjes]}>
          <Ikona emri={IKONAT.check} madhesia={16} ngjyra={t.okTekst} />
        </Animated.View>
        <T pesha="trashe" madhesia={16} style={styles.flex}>
          Hapi Mëso u krye për {titulli}
        </T>
      </View>
      <RrugaEMadhe tani={4} />
      <ButoniKryesor
        teksti="Kontrollo përsëri sa je gati"
        onPress={() => {
          prekja.zgjedhje();
          router.push({ pathname: "/gati/[id]", params: { id: puna } } as unknown as Href);
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  paMbarimit: { gap: 10 },
  hapiUKrye: { gap: 12, borderRadius: 14, padding: 14 },
  shenja: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  fotoja: { alignSelf: "center", borderRadius: 12, overflow: "hidden" },
  luajVendi: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  luaj: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(0,0,0,0.62)", alignItems: "center", justifyContent: "center" },
  pershkrimi: { lineHeight: 22 },
  aftesite: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  karta: { gap: 10 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 10 },
});
