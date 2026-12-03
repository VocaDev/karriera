// Paneli i Fol-it: avatari lart, statusi ("Po flet Arta · Po të dëgjoj · Arta po mendon… · Radha jote"),
// transkripti i të dyve (children: biseda e ekranit) dhe poshtë: "Përsërit pyetjen" · mikrofoni · "Ndalo".
// Vizatohet vetëm në Fol: kur kandidati kalon te Shkruaj, hiqet bashkë me avatarin dhe mikrofonin.
import { CameraView } from "expo-camera";
import { createContext, useEffect, useRef, type ReactNode } from "react";
import { ActivityIndicator, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { Pulsi } from "@/components/Skeleti";
import { prekja } from "@/lib/prekja";
import { Ikona, T } from "@/components/ui";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

import { Avatari, type AvatariRef } from "./Avatari";
import { useDebug } from "./zeri-debug";
import { LejaModal } from "./LejaModal";
import { useKamera } from "./useKamera";
import type { Gjendja } from "./gjendja";
import { PAMJA_E_INTERVISTUESIT, type Intervistuesi } from "./tipet";
import type { RezultatiIZerit, ZeriRrjedhe } from "./useIntervista";
import { useZeri } from "./useZeri";

const MIKROFONI = { ios: "mic.fill", android: "mic" };
const NDALO = { ios: "stop.fill", android: "stop" };
const PERSERIT = { ios: "arrow.counterclockwise", android: "replay" };
const HESHT = { ios: "forward.end.fill", android: "skip_next" };
const ANULO = { ios: "xmark", android: "close" };
const KAMERA = { ios: "camera.fill", android: "photo_camera" };
const KAMERA_E_FIKUR = { ios: "video.slash.fill", android: "videocam_off" };
const VALA = { ios: "waveform", android: "graphic_eq" };

/**
 * A po flet intervistuesi tani (me zë). Transkripti e lexon që flluska e fundit e Artës të mos shfaqë gjithë tekstin
 * ndërsa ajo ende flet (Flutura, 30.11): teksti del i plotë kur ajo mbaron. Me shkrim s'ka Provider: gjithmonë false.
 */
export const FletIntervistuesiKontekst = createContext(false);

export function PaneliIZerit({
  intervistaId,
  gjendja,
  intervistuesi,
  kaInternet,
  dergoZerin,
  uPyet,
  kaloTeShkruaj,
  njofto,
  onRaportiGati,
  poshte,
  kompakt = false,
  children,
}: {
  intervistaId: string;
  gjendja: Gjendja;
  intervistuesi: Intervistuesi;
  kaInternet: boolean;
  dergoZerin: (uri: string, zeri: ZeriRrjedhe) => Promise<RezultatiIZerit>;
  uPyet: () => void;
  kaloTeShkruaj: (mesazhi: string | null) => void;
  njofto: (teksti: string, lloji?: "sukses" | "info" | "gabim") => void;
  onRaportiGati: () => void;
  /** Hapësira poshtë (safe area). */
  poshte: number;
  /** Biseda e hapur (bordi 14b): avatari zvogëlohet që pyetjet dhe përgjigjet të kenë vend; mikrofoni mbetet. */
  kompakt?: boolean;
  children: ReactNode;
}) {
  const { height } = useWindowDimensions();
  const avatari = useRef<AvatariRef>(null);
  const z = useZeri({
    avatari,
    intervistaId,
    gjendja,
    intervistuesi,
    kaInternet,
    dergoZerin,
    uPyet,
    kaloTeShkruaj,
    njofto,
    onRaportiGati,
  });
  const t = useTema();
  const debug = useDebug();
  const k = useKamera({ avatari, intervistaId, faqjaGati: z.faqjaGati, njofto });
  const emri = PAMJA_E_INTERVISTUESIT[intervistuesi].emri;
  const mbaroi = gjendja.faza === "perfundon" || gjendja.faza === "raporti";

  return (
    <View style={styles.flex}>
      {/* Bordi 14: avatari zë pjesën kryesore të ekranit; poshtë vetëm pyetja aktuale. */}
      <View style={[styles.avatari, { height: Math.round(height * (kompakt ? 0.22 : 0.4)) }]}>
        <Avatari
          ref={avatari}
          intervistuesi={intervistuesi}
          onGati={z.onGati}
          onFoliFilloi={z.onFoliFilloi}
          onFoliMbaroi={z.onFoliMbaroi}
          onPrek={z.onPrek}
          onGabim={z.onGabim}
          onKamera={k.onKamera}
          onRinisje={z.onRinisje}
          style={styles.flex}
        />
        {/* Zëri i telefonit (kuota/pa internet): s'ka buzë që lëvizin, prandaj një unazë që pulson tregon "po flet". */}
        {z.lokal && <UnazaEFolesit emri={emri} />}
        {/* Kamera: opsionale. Pamja e kandidatit vjen nga faqja (matje) ose, si rezervë, nga kamera native (vetëm pasqyrë). */}
        {k.menyra === "native" && (
          <View style={styles.pasqyra} pointerEvents="none" accessibilityLabel="Pamja jote nga kamera">
            <CameraView style={styles.flex} facing="front" mirror />
          </View>
        )}
        {k.aktive && k.menyra === "faqja" && k.gjendja !== "ne_rregull" && (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={k.gjendja === "u_shkeput" ? "Kamera u shkëput. Prek për ta rilidhur" : "Po rilidhet kamera"}
            accessibilityState={{ disabled: k.gjendja !== "u_shkeput", busy: k.gjendja === "po_rilidhet" }}
            disabled={k.gjendja !== "u_shkeput"}
            onPress={k.rilidh}
            style={[styles.gjendjaKameres, { backgroundColor: t.karta, borderColor: t.vija }]}
          >
            <T pesha="gjysme" madhesia={12.5}>
              {k.gjendja === "u_shkeput" ? "Kamera u shkëput · prek për ta rilidhur" : "Po rilidhet kamera…"}
            </T>
          </Prekshme>
        )}
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={k.aktive ? "Fik kamerën" : "Ndiz kamerën"}
          accessibilityHint={k.aktive ? "Kamera fiket; intervista vazhdon me zë" : "Të tregon veten dhe mat kontaktin me sy; videoja nuk ruhet"}
          accessibilityState={{ selected: k.aktive }}
          onPress={() => {
            prekja.zgjedhje();
            void k.ndrysho();
          }}
          style={[styles.butoniKamera, { backgroundColor: k.aktive ? t.teksti : t.karta, borderColor: t.vija }]}
        >
          <Ikona emri={k.aktive ? KAMERA : KAMERA_E_FIKUR} madhesia={16} ngjyra={k.aktive ? t.sfondi : t.teksti} />
          <T pesha="gjysme" madhesia={13} ngjyra={k.aktive ? t.sfondi : t.teksti}>
            Kamera
          </T>
        </Prekshme>
      </View>
      <LejaModal
        lloji="kamera"
        faza={k.leja}
        emri={emri}
        onVazhdo={k.lejaVazhdo}
        onJo={k.lejaJo}
        onHapCilesimet={k.lejaHapCilesimet}
        onVazhdoMeShkrim={k.lejaVazhdoPaKamere}
      />
      <LejaModal
        faza={z.leja}
        emri={emri}
        onVazhdo={z.lejaVazhdo}
        onJo={z.lejaJo}
        onHapCilesimet={z.lejaHapCilesimet}
        onVazhdoMeShkrim={z.lejaVazhdoMeShkrim}
      />
      {k.aktive && k.menyra === "faqja" && k.analiza && !mbaroi && <ShiritiIVemendjes perqind={k.vemendja} larg={k.larg} />}
      <Statusi teksti={z.statusi} radha={z.radha} mendon={z.mendon} />
      {__DEV__ && debug !== "" && (
        <T madhesia={11} zbehur style={{ paddingHorizontal: 20 }}>
          {debug}
        </T>
      )}
      {/* Një shënim i qetë në vend të njoftimeve të grumbulluara; i riu zëvendëson të vjetrin. */}
      {z.shenimi && (
        <View style={styles.shenimi} accessibilityLiveRegion="polite" accessible accessibilityLabel={z.shenimi.teksti}>
          <Ikona
            emri={z.shenimi.lloji === "gabim" ? { ios: "exclamationmark.circle", android: "error_outline" } : { ios: "info.circle", android: "info" }}
            madhesia={15}
            ngjyra={z.shenimi.lloji === "gabim" ? t.keq : t.zbehur}
          />
          <T madhesia={SHKALLA_TEKSTIT.vogel} zbehur={z.shenimi.lloji !== "gabim"} style={styles.flex}>
            {z.shenimi.teksti}
          </T>
        </View>
      )}
      {z.lokal && Platform.OS === "ios" && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.keshillaEZerit}>
          S&apos;po dëgjon gjë? Ngrije zërin dhe kontrollo çelësin e heshtjes anash iPhone-it.
        </T>
      )}
      <FletIntervistuesiKontekst.Provider value={z.flet}>{children}</FletIntervistuesiKontekst.Provider>
      {!mbaroi && (
        <ShiritiPoshte
          regjistron={z.regjistron}
          radhaJote={z.radhaJote}
          mundTePerserise={z.lokal || z.radhaJote}
          flet={z.flet}
          mendon={z.mendon}
          kaInternet={z.kaInternet}
          niveli={z.niveli}
          emri={emri}
          onMikrofoni={z.prekMikrofonin}
          onPerserit={z.perseritPyetjen}
          onAnulo={z.anuloRegjistrimin}
          onNdalo={z.ndaloFolesin}
          onShkruaj={() => kaloTeShkruaj(null)}
          poshte={poshte}
        />
      )}
    </View>
  );
}

/**
 * Vëmendja te kamera (vlerësim i përafërt, gjatë përgjigjeve; llogaritet në telefon). I qetë: pa zë, pa dridhje, pa ngjyra
 * alarmi; pas ~3 s pa shikim teksti bëhet "Shiko kamerën". Shiriti është neutral (portokallia është vetëm për progres).
 */
function ShiritiIVemendjes({ perqind, larg }: { perqind: number | null; larg: boolean }) {
  const t = useTema();
  const vlera = perqind === null ? "po matet…" : `≈ ${perqind}%`;
  const teksti = larg ? "Shiko kamerën" : "Shikimi te kamera";
  return (
    <View
      style={[styles.vemendja, { backgroundColor: larg ? t.karta2 : "transparent", borderColor: larg ? t.teksti : t.vija }]}
      accessible
      accessibilityLiveRegion={larg ? "polite" : "none"}
      accessibilityLabel={`${teksti}. ${perqind === null ? "Po matet" : `Rreth ${perqind} për qind e kohës gjatë përgjigjeve`}`}
    >
      <T pesha={larg ? "trashe" : "gjysme"} madhesia={13}>
        {teksti}
      </T>
      <View style={[styles.vemendjaBari, { backgroundColor: t.vija }]}>
        <View style={[styles.vemendjaMbushja, { backgroundColor: t.zbehur, width: `${perqind ?? 0}%` }]} />
      </View>
      <T zbehur madhesia={12.5} style={styles.vemendjaVlera}>
        {vlera}
      </T>
    </View>
  );
}

/** Kush e ka radhën: pika portokalli kur është radha jote; tri pika që pulsojnë kur intervistuesi mendon. */
function Statusi({ teksti, radha, mendon }: { teksti: string; radha: "ai" | "ti" | "askush"; mendon: boolean }) {
  const t = useTema();
  return (
    <View style={[styles.statusi, { borderBottomColor: t.vija }]} accessibilityLiveRegion="polite" accessibilityLabel={teksti}>
      {mendon ? (
        <Pulsi>
          <View style={styles.pikat}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={[styles.pikaE, { backgroundColor: t.zbehur }]} />
            ))}
          </View>
        </Pulsi>
      ) : (
        <View style={[styles.pika, { backgroundColor: radha === "ti" ? t.theksi : radha === "ai" ? t.zbehur : t.vija }]} />
      )}
      <T pesha={radha === "ti" ? "trashe" : "gjysme"} madhesia={14.5} ngjyra={radha === "ti" ? t.teksti : t.zbehur}>
        {teksti}
      </T>
    </View>
  );
}

/**
 * "Po flet" me zërin e telefonit: unazë neutrale që pulson ngadalë mbi avatarin (jo e kuqe: e kuqja është mikrofoni yt;
 * jo portokalli: ajo është vetëm për progres). Me "Reduce Motion": unazë e palëvizshme, kuptimi mbetet te teksti.
 */
function UnazaEFolesit({ emri }: { emri: string }) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const pulsi = useSharedValue(0);
  useEffect(() => {
    if (qetesi) return;
    pulsi.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(pulsi);
  }, [qetesi, pulsi]);
  const vala = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulsi.get() * 0.18 }],
    opacity: 0.55 - pulsi.get() * 0.35,
  }));
  return (
    <View style={styles.folesi} pointerEvents="none" accessible accessibilityLabel={`Po flet ${emri}, me zërin e telefonit`}>
      <View style={styles.folesiQendra}>
        <Animated.View style={[styles.folesiVala, { borderColor: t.teksti }, vala]} />
        <View style={[styles.folesiRrethi, { backgroundColor: t.karta, borderColor: t.teksti }]}>
          <Ikona emri={VALA} madhesia={28} ngjyra={t.teksti} />
        </View>
      </View>
      <View style={[styles.folesiEtiketa, { backgroundColor: t.karta }]}>
        <T pesha="gjysme" madhesia={12.5}>
          Po flet {emri} · zëri i telefonit
        </T>
      </View>
    </View>
  );
}


/**
 * Poshtë (bordi 14): një buton i gjerë kapsulë që e thotë gjendjen me fjalë dhe ngjyrë, dhe lidhjet e vogla poshtë tij.
 *   radha jote → portokalli "Prek dhe fol" · regjistron → i kuq "Ndalo dhe dërgo" (pulson me zërin) ·
 *   flet Arta → gri "Po flet Arta" · mendon → gri "Po e analizoj…" (rrotë)
 */
function ShiritiPoshte({
  regjistron,
  radhaJote,
  mundTePerserise,
  flet,
  mendon,
  kaInternet,
  niveli,
  emri,
  onMikrofoni,
  onPerserit,
  onAnulo,
  onNdalo,
  onShkruaj,
  poshte,
}: {
  regjistron: boolean;
  radhaJote: boolean;
  mundTePerserise: boolean;
  flet: boolean;
  mendon: boolean;
  kaInternet: boolean;
  niveli: SharedValue<number>;
  emri: string;
  onMikrofoni: () => void;
  onPerserit: () => void;
  onAnulo: () => void;
  onNdalo: () => void;
  onShkruaj: () => void;
  poshte: number;
}) {
  const t = useTema();
  const qetesi = useReducedMotion();
  // Gjatë regjistrimit kapsula "merr frymë" me zërin: kandidati sheh që po dëgjohet.
  const pulsi = useAnimatedStyle(() => ({
    transform: [{ scale: qetesi || !regjistron ? 1 : 1 + niveli.get() * 0.04 }],
  }));
  const aktiv = regjistron || (radhaJote && kaInternet);
  const ngjyra = regjistron ? t.keq : aktiv ? t.theksi : t.karta2;
  const ngjyraETekstit = aktiv ? "#FFFFFF" : t.zbehur;
  const etiketa = regjistron
    ? "Ndalo dhe dërgo"
    : radhaJote
      ? kaInternet
        ? "Prek dhe fol"
        : "Pa internet"
      : flet
        ? `Po flet ${emri}`
        : mendon
          ? "Po e analizoj…"
          : `Prit ${emri}`;
  return (
    <View style={[styles.shiriti, { paddingBottom: poshte }]}>
      <Animated.View style={pulsi}>
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={regjistron ? "Ndalo dhe dërgo përgjigjen" : radhaJote ? "Fol përgjigjen" : etiketa}
          accessibilityHint={regjistron ? "Përgjigjja dërgohet dhe kthehet në tekst" : radhaJote ? "Hap mikrofonin" : undefined}
          accessibilityState={{ disabled: !aktiv, busy: mendon }}
          onPress={onMikrofoni}
          style={[styles.kapsula, { backgroundColor: ngjyra }]}
        >
          {mendon && !aktiv ? (
            <ActivityIndicator color={t.zbehur} />
          ) : (
            <Ikona emri={regjistron ? NDALO : flet ? FLET : MIKROFONI} madhesia={20} ngjyra={ngjyraETekstit} />
          )}
          <T pesha="trashe" madhesia={17} ngjyra={ngjyraETekstit}>
            {etiketa}
          </T>
        </Prekshme>
      </Animated.View>
      <View style={styles.lidhjet}>
        {mundTePerserise && !regjistron && (
          <Lidhja ikona={PERSERIT} teksti="Përsërite pyetjen" pershkrimi={`${emri} e thotë pyetjen sërish`} onPress={onPerserit} />
        )}
        {regjistron && <Lidhja ikona={ANULO} teksti="Anulo" pershkrimi="Hedh poshtë regjistrimin pa e dërguar" onPress={onAnulo} />}
        {flet && <Lidhja ikona={HESHT} teksti="Ndalo" pershkrimi={`${emri} hesht dhe radha kalon te ti`} onPress={onNdalo} />}
        {/* "Shkruaj": kalimi te përgjigjja me shkrim, kur s'flet askush. */}
        {!flet && !regjistron && <Lidhja ikona={TASTIERA} teksti="Shkruaj" pershkrimi="Vazhdo intervistën me shkrim" onPress={onShkruaj} />}
      </View>
    </View>
  );
}

/** Lidhje e vogël poshtë kapsulës (bordi 14: "Përsërite pyetjen · Shiko rezultatet"). */
function Lidhja({
  ikona,
  teksti,
  onPress,
  pershkrimi,
}: {
  ikona: { ios: string; android: string };
  teksti: string;
  onPress: () => void;
  pershkrimi: string;
}) {
  const t = useTema();
  return (
    <Prekshme accessibilityRole="button" accessibilityLabel={teksti} accessibilityHint={pershkrimi} onPress={onPress} hitSlop={6} style={styles.lidhja}>
      <Ikona emri={ikona} madhesia={15} ngjyra={t.zbehur} />
      <T pesha="gjysme" madhesia={14} zbehur>
        {teksti}
      </T>
    </Prekshme>
  );
}

const FLET = { ios: "waveform", android: "graphic_eq" } as const;

const TASTIERA = { ios: "keyboard", android: "keyboard" } as const;

const styles = StyleSheet.create({
  shenimi: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingHorizontal: 20, paddingVertical: 6 },
  flex: { flex: 1 },
  gjendjaKameres: {
    position: "absolute",
    left: 8,
    bottom: 8,
    maxWidth: "70%",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  vemendja: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 8,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
  },
  vemendjaBari: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  vemendjaMbushja: { height: 4, borderRadius: 2 },
  vemendjaVlera: { minWidth: 64, textAlign: "right" },
  pasqyra: { position: "absolute", right: 10, bottom: 10, width: 84, height: 112, borderRadius: 14, overflow: "hidden" },
  butoniKamera: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  qendroj: { textAlign: "center" },
  keshillaEZerit: { paddingHorizontal: 20, paddingTop: 2 },
  folesi: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", gap: 10 },
  folesiQendra: { width: 112, height: 112, alignItems: "center", justifyContent: "center" },
  folesiVala: { position: "absolute", width: 112, height: 112, borderRadius: 56, borderWidth: 2 },
  folesiRrethi: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  folesiEtiketa: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  avatari: { marginHorizontal: 16, marginTop: 10, borderRadius: 24, overflow: "hidden" },
  statusi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pika: { width: 9, height: 9, borderRadius: 5 },
  pikat: { flexDirection: "row", gap: 4 },
  pikaE: { width: 6, height: 6, borderRadius: 3 },
  shiriti: { gap: 8, paddingTop: 10, paddingHorizontal: 20 },
  kapsula: { minHeight: 58, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 20 },
  lidhjet: { flexDirection: "row", justifyContent: "center", gap: 22, minHeight: 36 },
  lidhja: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36 },
});
