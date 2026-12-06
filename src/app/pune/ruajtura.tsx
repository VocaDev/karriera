import { useCallback, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import { Faqja, T } from "@/components/ui";
import { KartaSkelet } from "@/components/Skeleti";
import { useNjoftim } from "@/components/Njoftimet";
import {
  hiqeNgaTeRuajturat,
  listoTeRuajturatMePune,
  ruajPunen,
  type PunaERuajtur,
} from "@/lib/ruajtura";
import {
  lexoKeshinETeRuajturave,
  ruajKeshinETeRuajturave,
} from "@/lib/ruajtura-kesh";
import {
  KOHA_E_LEXIMIT,
  meKohe,
  useRrjeti,
} from "@/lib/rrjeti";
import { useTema } from "@/lib/tema";

type EHequr = {
  puna: PunaERuajtur;
  indeksi: number;
};

function formatoAfatin(afati: string): string {
  const data = new Date(`${afati}T12:00:00`);
  return data.toLocaleDateString("sq-AL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function kaSkaduar(afati: string): boolean {
  const sot = new Date();
  const sotISO = [
    sot.getFullYear(),
    String(sot.getMonth() + 1).padStart(2, "0"),
    String(sot.getDate()).padStart(2, "0"),
  ].join("-");

  return afati < sotISO;
}

export default function PunetERuajtura() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();

  const [punet, setPunet] = useState<PunaERuajtur[] | null>(null);
  const [ngarkon, setNgarkon] = useState(true);
  const [rifreskim, setRifreskim] = useState(false);
  const [gabimi, setGabimi] = useState(false);
  const [eHequr, setEHequr] = useState<EHequr | null>(null);
  const punetRef = useRef<PunaERuajtur[] | null>(null);

  const ngarko = useCallback(async () => {
  try {
    const lista = await meKohe(
      listoTeRuajturatMePune(),
      KOHA_E_LEXIMIT,
    );

    punetRef.current = lista;
    setPunet(lista);
    setGabimi(false);
    await ruajKeshinETeRuajturave(lista);
  } catch {
    setGabimi(true);

    if (punetRef.current === null) {
      const kesh = await lexoKeshinETeRuajturave();

      if (kesh !== null) {
        punetRef.current = kesh;
        setPunet(kesh);
      }
    }
  } finally {
    setNgarkon(false);
    setRifreskim(false);
  }
}, []);
  const { kaInternet } = useRrjeti(() => {
    void ngarko();
  });

  useFocusEffect(
    useCallback(() => {
      void ngarko();
    }, [ngarko]),
  );

  const rifresko = useCallback(() => {
    if (!kaInternet) {
      njofto("Nuk ke lidhje me internetin.", "info");
      return;
    }

    setRifreskim(true);
    void ngarko();
  }, [kaInternet, ngarko, njofto]);

 const hiqe = useCallback(
  async (puna: PunaERuajtur) => {
    try {
      await hiqeNgaTeRuajturat(puna.puna_id);

      const aktualja = punetRef.current ?? [];
      const indeksi = aktualja.findIndex(
        (p) => p.puna_id === puna.puna_id,
      );

      const eReja = aktualja.filter(
        (p) => p.puna_id !== puna.puna_id,
      );

      punetRef.current = eReja;
      setPunet(eReja);
      setEHequr({ puna, indeksi });

      await ruajKeshinETeRuajturave(eReja);
    } catch {
      njofto("Puna nuk u hoq. Provo përsëri.", "gabim");
    }
  },
  [njofto],
);

  const zhbëj = useCallback(async () => {
    if (!eHequr) return;

    try {
      await ruajPunen(eHequr.puna.puna_id);
      setEHequr(null);
      await ngarko();
      njofto("Puna u rikthye.", "sukses");
    } catch {
      njofto("Puna nuk u rikthye. Provo përsëri.", "gabim");
    }
  }, [eHequr, ngarko, njofto]);

  const renderPuna = useCallback(
    ({ item }: { item: PunaERuajtur }) => (
      <ReanimatedSwipeable
        overshootRight={false}
        renderRightActions={() => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Hiqe ${item.titulli} nga punët e ruajtura`}
            onPress={() => void hiqe(item)}
            style={[styles.veprimiHiq, { backgroundColor: t.keq }]}
          >
            <T ngjyra="#FFFFFF" pesha="gjysme">
              Hiqe
            </T>
          </Pressable>
        )}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.titulli}, ${item.kompania}, ${item.qyteti}. Hap detajet`}
          onPress={() => router.push(`/pune/${item.puna_id}`)}
          style={({ pressed }) => [
            styles.karta,
            {
              backgroundColor: t.karta,
              borderColor: t.vija,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <View style={styles.rreshti}>
            <View style={styles.permbajtja}>
              <T pesha="gjysme" madhesia={16} ngjyra={t.teksti}>
                {item.titulli}
              </T>

              <T madhesia={13} ngjyra={t.zbehur}>
                {item.kompania}
              </T>

              <T madhesia={13} ngjyra={t.zbehur}>
                {item.qyteti}
              </T>
            </View>

            <T madhesia={18} ngjyra={t.zbehur}>
              ›
            </T>
          </View>

          <View style={[styles.ndaresi, { backgroundColor: t.vija }]} />

          {item.afati ? (
            <T
              madhesia={12}
              pesha="gjysme"
              ngjyra={kaSkaduar(item.afati) ? t.keq : t.zbehur}
            >
              Afati: {formatoAfatin(item.afati)}
              {kaSkaduar(item.afati) ? " · Ka skaduar" : ""}
            </T>
          ) : (
            <T madhesia={12} ngjyra={t.zbehur}>
              Pa afat aplikimi
            </T>
          )}
        </Pressable>
      </ReanimatedSwipeable>
    ),
    [hiqe, router, t],
  );

  return (
    <Faqja pa_scroll>
      <View style={styles.koka}>
        <T madhesia={13} ngjyra={t.zbehur}>
          PUNËT E TUA
        </T>
        <T madhesia={25} pesha="trashe" ngjyra={t.teksti}>
          Punët e ruajtura
        </T>
        <T madhesia={13} ngjyra={t.zbehur}>
          Punët që ke ruajtur për t’i parë më vonë.
        </T>
      </View>

      {eHequr ? (
        <View style={[styles.banner, { backgroundColor: t.karta2 }]}>
          <View style={styles.bannerTeksti}>
            <T madhesia={13} ngjyra={t.teksti}>
              Puna u hoq nga lista.
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zhbëj heqjen e punës"
            onPress={() => void zhbëj()}
            style={styles.zhbëj}
          >
            <T pesha="gjysme" ngjyra={t.theksi}>
              Zhbëj
            </T>
          </Pressable>
        </View>
      ) : null}

      {ngarkon && punet === null ? (
        <View style={styles.listaSkelet}>
          <KartaSkelet />
          <KartaSkelet />
          <KartaSkelet />
        </View>
      ) : gabimi && punet === null ? (
        <View style={styles.qendra}>
          <T madhesia={16} pesha="gjysme" ngjyra={t.teksti}>
            Nuk mund t’i ngarkojmë punët e ruajtura.
          </T>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setNgarkon(true);
              void ngarko();
            }}
            style={[styles.butoni, { backgroundColor: t.theksi }]}
          >
            <T ngjyra="#FFFFFF" pesha="gjysme">
              Provo përsëri
            </T>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={punet ?? []}
          keyExtractor={(item) => item.puna_id}
          renderItem={renderPuna}
          contentContainerStyle={styles.lista}
          refreshing={rifreskim}
          onRefresh={rifresko}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.qendra}>
              <T madhesia={17} pesha="gjysme" ngjyra={t.teksti}>
                S&apos;ke ruajtur asnjë punë ende
              </T>
              <T madhesia={13} ngjyra={t.zbehur}>
                Ruaji punët që të interesojnë dhe kthehu t’i shohësh këtu.
              </T>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/pune")}
                style={[styles.butoni, { backgroundColor: t.theksi }]}
              >
                <T ngjyra="#FFFFFF" pesha="gjysme">
                  Shiko punët
                </T>
              </Pressable>
            </View>
          }
        />
      )}
    </Faqja>
  );
}

const styles = StyleSheet.create({
  koka: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 5,
  },
  lista: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 10,
    flexGrow: 1,
  },
  listaSkelet: {
    paddingHorizontal: 16,
    gap: 10,
  },
  karta: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  rreshti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  permbajtja: {
    flex: 1,
    gap: 5,
  },
  ndaresi: {
    height: 1,
  },
  veprimiHiq: {
    width: 82,
    marginBottom: 10,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerTeksti: {
    flex: 1,
  },
  zhbëj: {
    padding: 6,
  },
  qendra: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 12,
  },
  butoni: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
});

