// Punët e ruajtura (Edonik, #23): lista private e punëve që ke ruajtur, me afatin e secilës. RLS-i kthen vetëm të miat.
// Afati më i afërt lart; ato që s'pranojnë më aplikime dalin në fund me shenjë "Mbyllur", jo të fshehura.
// Titulli i madh vjen nga Stack-u (src/app/_layout.tsx); lista e fundit ruhet në telefon për pa internet (ruajtura-kesh.ts).
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { etiketaEAfatit } from "@/components/afati";
import ShenjaERuajtjes from "@/components/ShenjaERuajtjes";
import Monograma from "@/components/Monograma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Chip, IKONAT, Ikona, T } from "@/components/ui";
import { paEmoji } from "@/lib/emoji";
import { PA_INTERNET_SHKURT, paInternet } from "@/lib/mesazhet";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { listoTeRuajturatMePune, ndryshoYllin, useYjet, type PunaERuajtur } from "@/lib/ruajtura";
import { lexoKeshinETeRuajturave, ruajKeshinETeRuajturave } from "@/lib/ruajtura-kesh";
import { useSesioni } from "@/lib/sesioni";
import { HAPESIRA, MIN_PREKJA, RREZJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const MBETET = "po t'i shfaqim punët e ruajtura që i pe herën e fundit";

export default function PunetERuajtura() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  const { ids: yjet } = useYjet(uid);
  const [sot] = useState(() => new Date());

  const [punet, setPunet] = useState<PunaERuajtur[] | null>(null);
  // true = lista erdhi nga telefoni (leximi dështoi): s'filtrohet me yjet, që s'janë lexuar ende nga serveri.
  const [ngaKeshi, setNgaKeshi] = useState(false);
  const [gabimi, setGabimi] = useState<unknown>(null);
  const [rifreskim, setRifreskim] = useState(false);
  const punetRef = useRef<PunaERuajtur[] | null>(null);

  /** Lexon listën nga Supabase; nëse dështon dhe s'ka ende listë në ekran, merr të fundit nga telefoni. */
  const ngarko = useCallback(async (): Promise<boolean> => {
    if (!uid) return false;
    try {
      const lista = await meKohe(listoTeRuajturatMePune(uid), KOHA_E_LEXIMIT);
      punetRef.current = lista;
      setPunet(lista);
      setNgaKeshi(false);
      setGabimi(null);
      return true;
    } catch (e) {
      setGabimi(e);
      if (punetRef.current === null) {
        const kesh = await lexoKeshinETeRuajturave();
        if (kesh !== null && punetRef.current === null) {
          punetRef.current = kesh;
          setPunet(kesh);
          setNgaKeshi(true);
        }
      }
      return false;
    }
  }, [uid]);

  // Lista e fundit nga telefoni del menjëherë, pa pritur rrjetin; leximi nga serveri e zëvendëson kur vjen.
  useEffect(() => {
    let aktiv = true;
    void lexoKeshinETeRuajturave().then((kesh) => {
      if (!aktiv || kesh === null || punetRef.current !== null) return;
      punetRef.current = kesh;
      setPunet(kesh);
      setNgaKeshi(true);
    });
    return () => {
      aktiv = false;
    };
  }, []);

  // Çdo herë që hapet ekrani (p.sh. pasi ruajte një punë te Punët) lista rilexohet në heshtje.
  useFocusEffect(
    useCallback(() => {
      void ngarko();
    }, [ngarko]),
  );
  // Interneti u kthye: rilexohet vetë.
  const { kaInternet } = useRrjeti(() => {
    void ngarko();
  });

  // Heqja (këtu ose te një ekran tjetër) e fsheh rreshtin menjëherë; "Zhbëje" e kthen në të njëjtin vend.
  const shfaqura = useMemo(
    () => (punet === null ? null : ngaKeshi ? punet : punet.filter((p) => yjet.has(p.puna_id))),
    [punet, ngaKeshi, yjet],
  );

  // Telefoni mban listën e fundit të konfirmuar nga serveri, që pa internet të mos dalë një punë e hequr.
  useEffect(() => {
    if (shfaqura !== null && !ngaKeshi) void ruajKeshinETeRuajturave(shfaqura);
  }, [shfaqura, ngaKeshi]);

  // Tërheqja poshtë: rrotullimi i sistemit qëndron sa zgjat leximi i vërtetë.
  async function rifresko() {
    if (!kaInternet) {
      prekja.gabim();
      njofto(PA_INTERNET_SHKURT, "gabim");
      return;
    }
    setRifreskim(true);
    const uLexua = await ngarko();
    setRifreskim(false);
    if (!uLexua && punetRef.current !== null) njofto("S'u rifreskuan punët e ruajtura. Provo përsëri.", "gabim");
  }

  // E njëjta rrugë si ylli te Punët (ndryshoYllin): dridhja e zgjedhjes, njoftimi me "Zhbëje".
  async function ndryshoRuajtjen(puna: PunaERuajtur, ruaje: boolean) {
    if (!uid) return;
    prekja.zgjedhje();
    try {
      const aktual = await ndryshoYllin(uid, puna.puna_id, ruaje);
      if (aktual && !ruaje) {
        njofto("U hoq nga të ruajturat", "info", { teksti: "Zhbëje", onPress: () => void ndryshoRuajtjen(puna, true) });
      }
    } catch (e) {
      prekja.gabim();
      njofto(e instanceof Error ? e.message : "S'u ruajt. Provo përsëri.", "gabim");
    }
  }

  const kurSkaPune =
    shfaqura === null && gabimi !== null ? (
      // Leximi dështoi dhe telefoni s'ka listë të ruajtur.
      <View style={styles.qendra}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
          {pamjaEGabimit(gabimi, "S'u lexuan punët e ruajtura", "s'kemi ende punë të ruajtura për t'i shfaqur").titulli}
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.qendroj} accessibilityLiveRegion="polite">
          {pamjaEGabimit(gabimi, "S'u lexuan punët e ruajtura", "s'kemi ende punë të ruajtura për t'i shfaqur").teksti}
        </T>
        <Prekshme
          accessibilityRole="button"
          onPress={() => {
            setGabimi(null);
            void ngarko();
          }}
          style={[styles.butoni, { backgroundColor: t.teksti }]}
        >
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
            Provo përsëri
          </T>
        </Prekshme>
      </View>
    ) : shfaqura === null ? (
      <SkeletiIListes />
    ) : (
      <View style={styles.qendra}>
        <ShenjaERuajtjes ruajtur madhesia={28} ngjyra={t.zbehur} />
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
          Ende s&apos;ke ruajtur asnjë punë
        </T>
        <T zbehur madhesia={SHKALLA_TEKSTIT.vogel} style={styles.qendroj}>
          Prek shenjën e ruajtjes te një punë dhe ajo del këtu, me afatin e saj. I sheh vetëm ti.
        </T>
        <Prekshme
          accessibilityRole="button"
          onPress={() => router.push("/pune" as Href)}
          style={[styles.butoni, { backgroundColor: t.teksti }]}
        >
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} ngjyra={t.sfondi}>
            Shiko punët
          </T>
        </Prekshme>
      </View>
    );

  const numri = shfaqura?.length ?? 0;
  return (
    <FlatList
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.lista}
      data={shfaqura ?? []}
      keyExtractor={(p) => p.puna_id}
      refreshing={rifreskim}
      onRefresh={rifresko}
      ListHeaderComponent={
        <View style={styles.koka}>
          {/* Pa internet: shiriti thotë që lista është ajo e fundit e parë. */}
          <ShiritiPaInternet teksti={shfaqura !== null ? paInternet(MBETET).cfare : undefined} />
          {numri > 0 && (
            <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
              {numri === 1 ? "1 punë" : `${numri} punë`} · afati më i afërt lart. I sheh vetëm ti.
            </T>
          )}
        </View>
      }
      ListEmptyComponent={kurSkaPune}
      renderItem={({ item, index }) => (
        <RreshtiIRuajtur
          puna={item}
          sot={sot}
          ipari={index === 0}
          ifundit={index === numri - 1}
          kurHapet={() => router.push(`/pune/${item.puna_id}` as Href)}
          kurHiqet={() => void ndryshoRuajtjen(item, false)}
        />
      )}
    />
  );
}

/** Një punë e ruajtur (stili i listës së iOS, si rreshtat e Profilit): prekja e hap, shenja djathtas e heq. */
function RreshtiIRuajtur({
  puna,
  sot,
  ipari,
  ifundit,
  kurHapet,
  kurHiqet,
}: {
  puna: PunaERuajtur;
  sot: Date;
  ipari: boolean;
  ifundit: boolean;
  kurHapet: () => void;
  kurHiqet: () => void;
}) {
  const t = useTema();
  const afati = etiketaEAfatit(puna, sot);
  const mbyllur = afati?.kaloi === true;
  const ngjyraEAfatit = afati?.kaloi ? t.keq : afati?.afer ? t.kujdes : t.zbehur;
  return (
    <View
      style={[
        styles.rreshtiJashte,
        { backgroundColor: t.karta },
        ipari && styles.iPari,
        ifundit && styles.iFundit,
        !ipari && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth },
      ]}
    >
      {/* Rreshti dhe shenja e ruajtjes janë dy butona fqinjë, jo njëri brenda tjetrit. */}
      <Pressable
        onPress={kurHapet}
        accessibilityRole="button"
        accessibilityLabel={`${puna.titulli}, ${puna.kompania}, ${puna.qyteti}. ${afati ? afati.pershkrimi : "Pa afat aplikimi"}`}
        accessibilityHint="Hap detajet e punës"
        android_ripple={{ color: t.vija }}
        style={({ pressed }) => [styles.rreshti, styles.zgjerohet, { backgroundColor: pressed ? t.karta2 : "transparent" }]}
      >
        <Monograma kompania={puna.kompania} madhesia={36} />
        <View style={styles.flex}>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.body} zbehur={mbyllur} numberOfLines={2}>
            {paEmoji(puna.titulli)}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption} numberOfLines={1}>
            {puna.kompania}, {puna.qyteti}
          </T>
          <View style={styles.afati}>
            {/* Gjendja me ikonë dhe fjalë, jo vetëm me ngjyrë (si te karta e punës): kaloi = keq, ≤ 3 ditë = kujdes. */}
            {(afati?.kaloi || afati?.afer) && (
              <Ikona emri={afati.kaloi ? IKONAT.mbyll : IKONAT.alarm} madhesia={12} ngjyra={ngjyraEAfatit} />
            )}
            <T pesha={afati?.kaloi || afati?.afer ? "gjysme" : "normal"} madhesia={SHKALLA_TEKSTIT.caption} ngjyra={ngjyraEAfatit}>
              {afati ? afati.teksti : "Pa afat aplikimi"}
            </T>
            {mbyllur && <Chip teksti="Mbyllur" />}
          </View>
        </View>
      </Pressable>
      <Prekshme
        hitSlop={6}
        shkalla={0.95}
        style={[styles.hiqe, { backgroundColor: t.karta2 }]}
        accessibilityRole="button"
        accessibilityLabel={`Hiqe ${puna.titulli} nga të ruajturat`}
        onPress={kurHiqet}
      >
        <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={t.theksi}>
          Hiqe
        </T>
      </Prekshme>
    </View>
  );
}

/** Skeleti në formën e rreshtave të vërtetë (monograma, titulli, kompania, afati), që asgjë s'kërcen kur vjen lista. */
function SkeletiIListes() {
  const t = useTema();
  return (
    <Pulsi>
      <View accessible accessibilityLabel="Po lexohen punët e ruajtura">
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[
              styles.rreshtiJashte,
              styles.rreshti,
              { backgroundColor: t.karta },
              i === 0 && styles.iPari,
              i === 2 && styles.iFundit,
              i > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <Vije gjeresia={36} lartesia={36} rrezja={9} />
            <View style={[styles.flex, styles.skeletiTekst]}>
              <Vije gjeresia={i === 1 ? "54%" : "68%"} lartesia={15} />
              <Vije gjeresia="42%" lartesia={12} />
              <Vije gjeresia="30%" lartesia={11} />
            </View>
          </View>
        ))}
      </View>
    </Pulsi>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  zgjerohet: { flex: 1 },
  lista: { paddingHorizontal: HAPESIRA.ekrani, paddingTop: 6, paddingBottom: 48, flexGrow: 1 },
  koka: { gap: 8, marginBottom: 12 },
  rreshtiJashte: { overflow: "hidden", flexDirection: "row", alignItems: "center", paddingRight: 6 },
  iPari: { borderTopLeftRadius: RREZJA.vogel, borderTopRightRadius: RREZJA.vogel },
  iFundit: { borderBottomLeftRadius: RREZJA.vogel, borderBottomRightRadius: RREZJA.vogel },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16, paddingRight: 4, paddingVertical: 12, minHeight: 64 },
  afati: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 2 },
  hiqe: { minWidth: MIN_PREKJA, height: MIN_PREKJA, paddingHorizontal: 10, borderRadius: RREZJA.kapsule, alignItems: "center", justifyContent: "center" },
  skeletiTekst: { gap: 7 },
  qendra: { alignItems: "center", gap: 8, paddingTop: 56, paddingHorizontal: 12 },
  qendroj: { textAlign: "center" },
  butoni: { marginTop: 10, borderRadius: RREZJA.kapsule, paddingVertical: 13, paddingHorizontal: 26, minHeight: MIN_PREKJA, justifyContent: "center" },
});
