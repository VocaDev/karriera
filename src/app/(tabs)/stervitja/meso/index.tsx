// Mëso (bordi, ekrani 16 dhe hapi "Mëso" i rrugës). Tri pamje nga e njëjta rrugë:
//   /meso                      "për punët e tua" (mungesat e kontrolleve të fundit), progresi, certifikatat, fushat
//   /meso?aftesi=<kërkesa>     burimet për një mungesë (teksti i `gati`, p.sh. "Testimi (Jest)"); `puna` = id, vetëm konteksti
//   /meso?puna=<id>            të gjitha mungesat e një pune dhe sa prej tyre janë mbuluar
// Burimet e zgjedhura me dorë janë në app (shfletimi punon edhe pa internet); me llogari u shtohen artikujt e
// meso_katalogu (Microsoft Learn, YouTube, freeCodeCamp, OpenLearn), të renditur sipas asaj që të mungon.
import { Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { TabScroll } from "@/components/TabEkrani";
import Atribuimi from "@/components/meso/Atribuimi";
import { ButoniIVogel, KartaEGabimit, KartaPerMysafirin, SkeletiIBurimeve } from "@/components/meso/Gjendjet";
import ListaEBurimeve, { PaBurimeShtese } from "@/components/meso/ListaEBurimeve";
import { ListaEGrupuar, RreshtiIGrupit } from "@/components/meso/ListaEGrupuar";
import { useKatalogun, useKontekstinERenditjes } from "@/components/meso/useKatalogun";
import RreshtiBurimit, { IKONAT_E_MESOS } from "@/components/meso/RreshtiBurimit";
import Vizatimi from "@/components/Vizatimi";
import { Butoni, IKONAT, Ikona, Karta, Progresi, T, Titulli } from "@/components/ui";
import { KONTROLLUAR_ME } from "@/data/meso/burimet";
import { KATALOGU } from "@/data/meso/katalogu";
import { FUSHAT } from "@/data/meso/kategorite";
import { lexoProgresinMeso, mesoPerPunen, punetESynuara, rrugaMeso, rrugaMesoMe } from "@/lib/meso";
import { useLeximin } from "@/lib/meso-leximi";
import {
  aftesiteNgaTeksti,
  burimetPerAftesite,
  dataShqip,
  numriIBurimeveTeFushes,
  peshatEMungesave,
  renditSipasMungesave,
  zgjedhjetPerPunet,
  type KerkesaMeso,
  type ProgresiMeso,
  type PunaESynuar,
} from "@/lib/meso-logjika";
import { rrugaPraktikes } from "@/lib/praktika";
import { prekja } from "@/lib/prekja";
import { eshteGabimRrjeti } from "@/lib/rrjeti";
import { useSesioni } from "@/lib/sesioni";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

const PA_PROGRES: ProgresiMeso = new Map();
const PA_INTERNET = "Burimet po i shfaqim nga telefoni; progresi dhe zgjedhjet duan internet";

// Numrat e burimeve sipas fushës: katalogu është i paketuar, prandaj llogariten një herë.
const NUMRAT = new Map(FUSHAT.map((f) => [f.id, numriIBurimeveTeFushes(f.id, KATALOGU)]));

type Parametrat = { aftesi?: string; puna?: string };

export default function Meso() {
  const p = useLocalSearchParams<Parametrat>();
  // Parametrat mund të vijnë nga një link i jashtëm: teksti vetëm shfaqet dhe krahasohet, i shkurtuar.
  const aftesi = typeof p.aftesi === "string" ? p.aftesi.trim().slice(0, 80) : "";
  const puna = typeof p.puna === "string" ? p.puna : "";
  const { sesioni, mysafir } = useSesioni();
  const uid = sesioni?.user.id ?? "mysafir";

  const progresi = useLeximin(lexoProgresinMeso, uid, !mysafir);
  const lexoPunet = useCallback(() => punetESynuara(5, puna || undefined), [puna]);
  const lexuesiIPuneve = useLeximin(lexoPunet, `${uid}:${puna}`, !mysafir);
  const punet = {
    ...lexuesiIPuneve,
    rifresko: () => {
      lexuesiIPuneve.rifresko();
      progresi.rifresko();
    },
  };

  return (
    <TabScroll onRefresh={mysafir ? undefined : punet.rifresko} refreshing={progresi.rifreskon || punet.rifreskon}>
      {/* Titulli i madh "Mëso" është te koka e tab-it; për një aftësi ose punë, titulli është në përmbajtje. */}
      <Stack.Screen options={{ title: aftesi || puna ? "" : "Mëso" }} />
      <ShiritiPaInternet teksti={PA_INTERNET} />
      {aftesi ? (
        <PerNjeAftesi
          aftesi={aftesi}
          puna={puna || undefined}
          mungon={punet.teDhenat?.find((x) => x.puna_id === puna)?.mungon}
          titulliIPunes={punet.teDhenat?.find((x) => x.puna_id === puna)?.titulli}
          progresi={progresi.teDhenat ?? PA_PROGRES}
          uid={uid}
          mysafir={mysafir}
        />
      ) : puna && !mysafir ? (
        <PerNjePune puna={puna} punet={punet} progresi={progresi} />
      ) : (
        <Kreu mysafir={mysafir} punet={punet} progresi={progresi} />
      )}
      {/* Kur dështojnë të dy leximet (p.sh. pa internet), mjafton karta e punëve: "Provo përsëri" i rilexon të dy. */}
      {progresi.gabimi !== null && !mysafir && !(punet.gabimi !== null && punet.teDhenat === null && !aftesi) && (
        <KartaEGabimit
          gabimi={progresi.gabimi}
          mbetet={progresi.teDhenat ? "po e shfaqim progresin e fundit që lexuam" : "progresi yt s'shfaqet tani"}
          provo={progresi.rifresko}
        />
      )}
    </TabScroll>
  );
}

type Leximet = {
  punet: ReturnType<typeof useLeximin<PunaESynuar[]>>;
  progresi: ReturnType<typeof useLeximin<Map<string, "nisur" | "mbaruar">>>;
};

function TeGjithaButoni() {
  const router = useRouter();
  return <ButoniIVogel teksti="Shiko gjithë Mëso-n" onPress={() => router.push(rrugaMeso("/stervitja/meso"))} />;
}

// ---------- /meso?aftesi=… ----------

function PerNjeAftesi({
  aftesi,
  puna,
  mungon,
  titulliIPunes,
  progresi,
  uid,
  mysafir,
}: {
  aftesi: string;
  puna?: string;
  /** Mungesat e punës (nga "A jam gati?"): nga to del "Hapi n nga N" dhe hapi tjetër (bordi 16). */
  mungon?: readonly { aftesia: string }[];
  titulliIPunes?: string;
  progresi: ProgresiMeso;
  uid: string;
  mysafir: boolean;
}) {
  const idte = aftesiteNgaTeksti(aftesi, KATALOGU.aftesite);
  const { katalogu, leximi } = useKatalogun(idte, uid, !mysafir);
  const burimet = burimetPerAftesite(idte, katalogu.burimet);
  const router = useRouter();
  // Bordi 16: "Mëso: <aftësia> · 1 nga 3 hapa" — vendi i kësaj mungese mes mungesave të punës.
  const i = mungon ? mungon.findIndex((m) => m.aftesia.trim().toLowerCase() === aftesi.toLowerCase()) : -1;
  const tjetra = mungon && i >= 0 ? mungon[i + 1]?.aftesia : undefined;
  return (
    <>
      <Titulli>Mëso: {aftesi}</Titulli>
      {mungon && i >= 0 && (
        <View style={styles.hapat} accessible accessibilityLabel={`Hapi ${i + 1} nga ${mungon.length}`}>
          <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.vogel}>
            {i + 1} nga {mungon.length} hapa
          </T>
          <Progresi vlera={(i + 1) / mungon.length} />
        </View>
      )}
      {titulliIPunes && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
          Për: {titulliIPunes}
        </T>
      )}
      {burimet.length === 0 ? (
        <Karta style={styles.bosh}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            S&apos;kemi burim të zgjedhur për këtë
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            Disa kërkesa, si diploma ose vitet e përvojës, s&apos;mbyllen me një kurs. Për të tjerat, shiko fushat te Mëso.
          </T>
        </Karta>
      ) : (
        <>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            Mjafton një burim i mbaruar për ta shënuar këtë mungesë si të mbuluar. Shqipja është e para.
          </T>
          {leximi.gabimi !== null && <PaBurimeShtese gabimi={leximi.gabimi} provo={leximi.rifresko} />}
          <ListaEBurimeve key={aftesi} burimet={burimet} progresi={progresi} />
        </>
      )}
      {/* Bordi 16: detyra e vogël dhe mbyllja e ciklit mëso → praktiko. */}
      <Karta style={styles.detyra}>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
          Detyrë e vogël
        </T>
        <T madhesia={SHKALLA_TEKSTIT.body}>
          Pasi ta mbarosh një burim, provoje {aftesi} në një shembull të vogël tëndin dhe shkruaj në 2–3 fjali çka bëre.
          Kjo të ndihmon ta tregosh me fjalët e tua në intervistë.
        </T>
      </Karta>
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        Kur ta mbarosh, intervista e radhës pyet edhe për këtë, dhe përputhja rillogaritet kur kontrollon sërish.
      </T>
      {!mysafir && (
        <Butoni
          teksti="I mbarova, praktiko përsëri"
          ikona={IKONAT.mikrofoni}
          onPress={() => {
            prekja.zgjedhje();
            router.push((puna ? { pathname: "/intervista", params: { puna } } : "/intervista") as Href);
          }}
        />
      )}
      {tjetra && (
        <Butoni
          teksti={`Hapi tjetër: ${tjetra}`}
          lloji="ghost"
          onPress={() => router.push(rrugaMesoMe({ aftesi: tjetra, puna }))}
        />
      )}
      <TeGjithaButoni />
    </>
  );
}

// ---------- /meso?puna=… ----------

const GJENDJET: Record<KerkesaMeso["gjendja"], string> = {
  mbaruar: "E mbuluar",
  nisur: "E nisur",
  "pa-nisur": "Pa nisur",
  "pa-burim": "Pa burim këtu",
};

function PerNjePune({ puna, punet, progresi }: { puna: string } & Leximet) {
  const router = useRouter();
  const t = useTema();
  if (punet.teDhenat === null) {
    return punet.gabimi !== null ? (
      <KartaEGabimit gabimi={punet.gabimi} mbetet="mungesat e kësaj pune s'shfaqen tani" provo={punet.rifresko} />
    ) : (
      <SkeletiIBurimeve etiketa="Po lexohen mungesat e punës" />
    );
  }
  const kjo = punet.teDhenat.find((x) => x.puna_id === puna);
  if (!kjo) {
    return (
      <>
        <Karta style={styles.bosh}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            S&apos;e gjetëm kontrollin e kësaj pune
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            Hape punën dhe prek &quot;A jam gati?&quot;, pastaj kthehu këtu.
          </T>
        </Karta>
        <TeGjithaButoni />
      </>
    );
  }
  if (progresi.teDhenat === null) {
    return progresi.gabimi !== null ? null : <SkeletiIBurimeve etiketa="Po lexohet progresi" />;
  }
  const m = mesoPerPunen(kjo.mungon, progresi.teDhenat);
  return (
    <>
      <Titulli>Mëso: {kjo.titulli}</Titulli>
      <View style={styles.numrat}>
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
          {m.gjithsej === 0
            ? "Asnjë mungesë me burim"
            : `${m.mbuluar} nga ${m.gjithsej} mungesa të mbuluara`}
        </T>
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={m.gati ? t.okTekst : t.zbehur}>
          {m.gati ? "Mëso u krye" : `${kjo.perqindja}% gati`}
        </T>
      </View>
      {m.gjithsej > 0 && <Progresi vlera={m.mbuluar / m.gjithsej} />}
      {m.kerkesat.map((k) => {
        const hapet = k.burimet.length > 0;
        const rreshti = (
          <Karta style={styles.rresht}>
            <View style={[styles.kutia, k.gjendja === "mbaruar" ? { backgroundColor: t.ok, borderColor: t.ok } : { borderColor: t.vija }]}>
              {k.gjendja === "mbaruar" && <Ikona emri={IKONAT.check} madhesia={13} ngjyra={t.sfondi} />}
            </View>
            <View style={styles.flex}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                {k.aftesia}
              </T>
              <T zbehur={k.gjendja !== "nisur"} madhesia={SHKALLA_TEKSTIT.caption} ngjyra={k.gjendja === "nisur" ? t.theksi : undefined}>
                {GJENDJET[k.gjendja]}
                {hapet ? ` · ${k.burimet.length === 1 ? "1 burim" : `${k.burimet.length} burime`}` : ""}
              </T>
            </View>
            {hapet && <Ikona emri={IKONAT.shigjeta} madhesia={13} ngjyra={t.zbehur} />}
          </Karta>
        );
        return hapet ? (
          <Prekshme
            key={k.aftesia}
            onPress={() => {
              prekja.zgjedhje();
              router.push(rrugaMesoMe({ aftesi: k.aftesia, puna }));
            }}
            accessibilityRole="button"
            accessibilityLabel={`${k.aftesia}. ${GJENDJET[k.gjendja]}`}
          >
            {rreshti}
          </Prekshme>
        ) : (
          <View key={k.aftesia} accessible accessibilityLabel={`${k.aftesia}. ${GJENDJET[k.gjendja]}`}>
            {rreshti}
          </View>
        );
      })}
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        Shenjat i vendos ti. Përqindja ndryshon vetëm kur &quot;A jam gati?&quot; llogaritet përsëri ose pas intervistës.
      </T>
      <ButoniIVogel
        plot
        teksti='Hap "A jam gati?"'
        onPress={() => router.push(rrugaMeso(`/gati/${encodeURIComponent(puna)}`))}
      />
      <TeGjithaButoni />
    </>
  );
}

// ---------- /meso ----------

function TitulliISeksionit({ children }: { children: string }) {
  return (
    <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline} accessibilityRole="header" style={styles.seksioni}>
      {children}
    </T>
  );
}

function PerPunetETua({ punet, progresi }: Leximet) {
  const router = useRouter();
  const { sesioni } = useSesioni();
  const uid = sesioni?.user.id ?? null;
  // Artikujt e katalogut vetëm për aftësitë që mungojnë; renditja: ato që i kërkojnë më shumë punë të parat, ato që
  // profili thotë se i ke në fund (mbase mungojnë vetëm te CV-ja).
  const konteksti = useKontekstinERenditjes(punet.teDhenat, uid);
  const teMunguara = useMemo(() => [...peshatEMungesave(punet.teDhenat ?? [], KATALOGU.aftesite).keys()], [punet.teDhenat]);
  const { katalogu, leximi } = useKatalogun(teMunguara, uid ?? "mysafir", uid !== null);
  if (punet.teDhenat === null) {
    // Pa internet (UX #9): burimet e shfletimit më poshtë punojnë; kartat e praktikës po ashtu.
    if (punet.gabimi !== null && eshteGabimRrjeti(punet.gabimi)) {
      return (
        <View style={styles.boshMeVizatim}>
          <Vizatimi lloji="offline" />
          <T pesha="trashe" madhesia={16} style={styles.qendroj}>
            Pa internet. Kartat e praktikës punojnë edhe kështu.
          </T>
          <ButoniIVogel teksti="Praktiko pa internet" onPress={() => router.push(rrugaPraktikes("/praktika"))} />
        </View>
      );
    }
    return punet.gabimi !== null ? (
      <KartaEGabimit gabimi={punet.gabimi} mbetet="zgjedhjet për punët e tua s'shfaqen tani" provo={punet.rifresko} />
    ) : (
      <SkeletiIBurimeve sa={2} etiketa="Po lexohen punët e tua" />
    );
  }
  // Pa progresin do të propozonim edhe çka e ke mbaruar: presim leximin. Kur dështon, karta e gabimit del më poshtë.
  if (progresi.teDhenat === null && progresi.gabimi === null) return <SkeletiIBurimeve sa={2} etiketa="Po lexohet progresi" />;

  if (punet.teDhenat.length === 0) {
    // Gjendja bosh (UX #9): vizatimi, çka është ky vend, një veprim.
    return (
      <View style={styles.boshMeVizatim}>
        <Vizatimi lloji="meso" />
        <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} style={styles.qendroj}>
          Pasi të kontrollosh një punë, këtu dalin burime falas për çka të mungon.
        </T>
        <ButoniIVogel teksti="Kontrollo një punë" onPress={() => router.push("/pune")} />
      </View>
    );
  }

  const zgjedhjet = renditSipasMungesave(
    zgjedhjetPerPunet(punet.teDhenat, progresi.teDhenat ?? PA_PROGRES, katalogu),
    (z) => z.aftesia.id,
    konteksti,
  );
  // UX #7: një hero (mungesa e parë, me shiritin e progresit të punës që e kërkon), pjesa tjetër listë e grupuar.
  const [hero, ...tjerat] = zgjedhjet;
  const punaEHeroit = hero ? punet.teDhenat.find((x) => hero.punet.includes(x.titulli)) : undefined;
  const mHeroit = punaEHeroit && progresi.teDhenat ? mesoPerPunen(punaEHeroit.mungon, progresi.teDhenat) : null;
  return (
    <>
      {leximi.gabimi !== null && <PaBurimeShtese gabimi={leximi.gabimi} provo={leximi.rifresko} />}
      {!hero ? (
        <Karta style={styles.bosh}>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            Për mungesat e punëve të fundit s&apos;ka diçka të re këtu: i ke mbuluar, ose s&apos;mbyllen me kurs.
          </T>
        </Karta>
      ) : (
        <Karta style={styles.hero}>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            Tani
          </T>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.headline}>
            {hero.aftesia.emri}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            E kërkon: {hero.punet.join(", ")}
          </T>
          {mHeroit && punaEHeroit && mHeroit.gjithsej > 0 && (
            <View style={styles.progresiIHeroit} accessible accessibilityLabel={`${mHeroit.mbuluar} nga ${mHeroit.gjithsej} mungesa të mbuluara për ${punaEHeroit.titulli}`}>
              <Progresi vlera={mHeroit.mbuluar / mHeroit.gjithsej} />
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                {mHeroit.mbuluar} nga {mHeroit.gjithsej} të mbuluara për {punaEHeroit.titulli}
              </T>
            </View>
          )}
          <RreshtiBurimit burimi={hero.burimi} gjendja={progresi.teDhenat?.get(hero.burimi.id)} />
          <Prekshme
            onPress={() => {
              prekja.zgjedhje();
              router.push(rrugaMesoMe({ aftesi: hero.kerkesa }));
            }}
            accessibilityRole="button"
            accessibilityLabel={`Të gjitha burimet për ${hero.aftesia.emri}`}
            style={styles.lidhja}
          >
            <T pesha="gjysme" madhesia={SHKALLA_TEKSTIT.caption}>
              Të gjitha për këtë
            </T>
            <Ikona emri={IKONAT.shigjeta} madhesia={11} />
          </Prekshme>
        </Karta>
      )}

      {tjerat.length > 0 && (
        <>
          <TitulliISeksionit>Më pas</TitulliISeksionit>
          <ListaEGrupuar>
            {tjerat.map((z) => (
              <RreshtiIGrupit
                key={z.aftesia.id}
                ikona={IKONAT_E_MESOS.libri}
                titulli={z.aftesia.emri}
                nen={`E kërkon: ${z.punet.join(", ")}`}
                onPress={() => router.push(rrugaMesoMe({ aftesi: z.kerkesa }))}
              />
            ))}
          </ListaEGrupuar>
        </>
      )}

      <TitulliISeksionit>Punët që synon</TitulliISeksionit>
      <ListaEGrupuar>
        {punet.teDhenat.map((x) => {
          const m = progresi.teDhenat ? mesoPerPunen(x.mungon, progresi.teDhenat) : null;
          return (
            <RreshtiIGrupit
              key={x.puna_id}
              ikona={IKONAT.canta}
              titulli={x.titulli}
              nen={
                m === null
                  ? `${x.perqindja}% gati`
                  : m.gati
                    ? `${x.perqindja}% gati · Mëso u krye`
                    : m.gjithsej === 0
                      ? `${x.perqindja}% gati · asnjë mungesë me burim`
                      : `${x.perqindja}% gati · ${m.mbuluar} nga ${m.gjithsej} të mbuluara`
              }
              onPress={() => router.push(rrugaMesoMe({ puna: x.puna_id }))}
            />
          );
        })}
      </ListaEGrupuar>
    </>
  );
}

function Kreu({ mysafir, punet, progresi }: { mysafir: boolean } & Leximet) {
  const router = useRouter();
  const vlerat = [...(progresi.teDhenat?.values() ?? [])];
  const mbaruar = vlerat.filter((v) => v === "mbaruar").length;
  const nisur = vlerat.length - mbaruar;
  return (
    <>
      <T zbehur madhesia={SHKALLA_TEKSTIT.body}>
        Burime falas për çka të mungon: video, kurse dhe disa certifikata.
      </T>

      {/* Heroi (UX #7): mungesa e tanishme e punëve të tua; gjithçka tjetër është listë e grupuar. */}
      {mysafir ? (
        <KartaPerMysafirin teksti="Me llogari, Mëso të tregon burimet për çka të mungon te punët që synon dhe e ruan progresin." />
      ) : (
        <PerPunetETua punet={punet} progresi={progresi} />
      )}

      {!mysafir && (
        <>
          <TitulliISeksionit>Të miat</TitulliISeksionit>
          <ListaEGrupuar>
            <RreshtiIGrupit
              ikona={IKONAT.grafiku}
              titulli="Progresi im"
              nen={progresi.teDhenat === null ? "Çka ke nisur dhe mbaruar" : `${nisur} të nisura · ${mbaruar} të mbaruara`}
              onPress={() => router.push(rrugaMeso("/stervitja/meso/progresi"))}
            />
            <RreshtiIGrupit
              ikona={IKONAT_E_MESOS.certifikata}
              titulli="Certifikatat e mia"
              nen="Shto çka ke fituar, si dëshmi te profili yt"
              onPress={() => router.push(rrugaMeso("/stervitja/meso/certifikatat"))}
            />
          </ListaEGrupuar>
        </>
      )}

      <TitulliISeksionit>Shfleto sipas fushës</TitulliISeksionit>
      <ListaEGrupuar>
        {FUSHAT.map((f) => (
          <RreshtiIGrupit
            key={f.id}
            ikona={f.ikona}
            titulli={f.emri}
            nen={`${NUMRAT.get(f.id)} të zgjedhura me dorë`}
            onPress={() => router.push(rrugaMeso(`/stervitja/meso/fusha/${f.id}`))}
          />
        ))}
      </ListaEGrupuar>
      <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
        Linket e zgjedhura me dorë u kontrolluan më {dataShqip(KONTROLLUAR_ME)}; çmimet dhe certifikatat mund të ndryshojnë.
      </T>
      <Atribuimi />
    </>
  );
}

const styles = StyleSheet.create({
  hapat: { gap: 6 },
  detyra: { gap: 6 },
  flex: { flex: 1, gap: 2 },
  bosh: { gap: 10 },
  boshMeVizatim: { alignItems: "center", gap: 10, paddingVertical: 16, paddingHorizontal: 8 },
  qendroj: { textAlign: "center" },
  hero: { gap: 8 },
  progresiIHeroit: { gap: 6, marginTop: 4 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  ikona: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  seksioni: { marginTop: 10 },
  zgjedhja: { gap: 8 },
  lidhja: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, alignSelf: "flex-start", marginTop: -8, marginBottom: -6 },
  numrat: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  kutia: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
