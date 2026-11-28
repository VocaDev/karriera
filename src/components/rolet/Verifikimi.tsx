// PP04 · Verifikimi i organizatës (bordi, ekrani 58): profili i kompanisë ose i qendrës, gjendja "në verifikim" dhe porta
// që i mban ekranet e kandidatëve, ftesave dhe panelit të mbyllura derisa ekipi ta verifikojë. Vendimi është i serverit
// (KRV01); këtu vetëm e tregojmë qartë.
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import Fleta from "@/components/rolet/Fleta";
import { Pulsi, Vije } from "@/components/Skeleti";
import { GradientiSiper } from "@/components/TabEkrani";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { useDridhja } from "@/lib/levizja";
import {
  GabimPaAktivizim,
  kontrolloOrganizaten,
  merrOrganizatenTime,
  regjistroOrganizaten,
  type Organizata,
  type TeDhenatEOrganizates,
} from "@/lib/organizata";
import { prekja } from "@/lib/prekja";
import { useSesioni } from "@/lib/sesioni";
import { useTema } from "@/lib/tema";

export type GjendjaEOrganizates = "ngarkim" | "pa_profil" | "ne_verifikim" | "verifikuar" | "pa_aktivizim" | "gabim";

/** Organizata ime + gjendja. Rilexon kur hapet ekrani. */
export function useOrganizata() {
  const [organizata, setOrganizata] = useState<Organizata | null>(null);
  const [gjendja, setGjendja] = useState<GjendjaEOrganizates>("ngarkim");
  const [gabimi, setGabimi] = useState<string | null>(null);

  const ngarko = useCallback(async () => {
    try {
      const o = await merrOrganizatenTime();
      setOrganizata(o);
      setGjendja(o === null ? "pa_profil" : o.verifikuar ? "verifikuar" : "ne_verifikim");
      setGabimi(null);
    } catch (e) {
      if (e instanceof GabimPaAktivizim) setGjendja("pa_aktivizim");
      else {
        setGjendja((g) => (g === "ngarkim" ? "gabim" : g));
        setGabimi(e instanceof Error ? e.message : "Gabim i panjohur");
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );

  return { organizata, gjendja, gabimi, rifresko: ngarko, setOrganizata };
}

/** Karta e gjendjes: kush jeni, a jeni verifikuar, dhe "Ndrysho". */
export function KartaEOrganizates({
  organizata,
  lloji,
  onNdrysho,
}: {
  organizata: Organizata | null;
  lloji: Organizata["lloji"];
  onNdrysho: () => void;
}) {
  const t = useTema();
  const kompani = lloji === "kompani";
  const gjendja = organizata === null ? "pa_profil" : organizata.verifikuar ? "verifikuar" : "ne_verifikim";
  return (
    <Karta style={styles.karta}>
      <View style={styles.rreshti}>
        <View style={[styles.avatari, { backgroundColor: t.teksti }]}>
          <Ikona emri={kompani ? IKONAT.canta : IKONAT.shkolla} madhesia={22} ngjyra={t.sfondi} />
        </View>
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={17}>
            {organizata?.emri ?? (kompani ? "Kompania jote" : "Qendra jote")}
            {organizata?.verifikuar ? " ✓" : ""}
          </T>
          <T zbehur madhesia={13}>
            {organizata
              ? [organizata.universiteti, organizata.qyteti, organizata.numri_biznesit ? `NRB ${organizata.numri_biznesit}` : null]
                  .filter(Boolean)
                  .join(" · ")
              : kompani
                ? "Plotëso profilin që ta verifikojmë."
                : "Plotëso profilin e qendrës që ta verifikojmë."}
          </T>
        </View>
      </View>
      <View
        style={[styles.gjendja, { backgroundColor: gjendja === "verifikuar" ? t.okButë : gjendja === "ne_verifikim" ? t.kujdesButë : t.karta2 }]}
        accessible
        accessibilityLabel={gjendja === "verifikuar" ? "E verifikuar" : gjendja === "ne_verifikim" ? "Në verifikim" : "Pa profil"}
      >
        <Ikona
          emri={gjendja === "verifikuar" ? IKONAT.check : IKONAT.info}
          madhesia={16}
          ngjyra={gjendja === "verifikuar" ? t.ok : gjendja === "ne_verifikim" ? t.kujdes : t.teksti}
        />
        <T madhesia={13.5} style={styles.flex}>
          {gjendja === "verifikuar"
            ? kompani
              ? "E verifikuar. Shih kandidatët, fto dhe bisedo."
              : "E verifikuar. Paneli i studentëve është i hapur."
            : gjendja === "ne_verifikim"
              ? `Në verifikim. Ekipi kontrollon ${kompani ? "numrin e biznesit dhe domenin e email-it" : "domenin e universitetit"}, zakonisht brenda 1 dite pune. Ndërkohë ${kompani ? "shto pozitat: kandidatët shfaqen sapo të verifikohesh" : "paneli mbetet i mbyllur"}.`
              : "Pa profil. Pa verifikim s'sheh kandidatë dhe s'fton askënd."}
        </T>
      </View>
      {organizata?.shenimi_ekipit ? (
        <T madhesia={13.5}>
          <T pesha="gjysme" madhesia={13.5}>
            Shënimi i ekipit:{" "}
          </T>
          {organizata.shenimi_ekipit}
        </T>
      ) : null}
      <Prekshme
        onPress={onNdrysho}
        accessibilityRole="button"
        style={[styles.butoniDyte, { backgroundColor: t.karta2 }]}
      >
        <T pesha="gjysme" madhesia={15}>
          {organizata ? (organizata.verifikuar ? "Ndrysho qytetin" : "Ndrysho profilin") : "Plotëso profilin"}
        </T>
      </Prekshme>
    </Karta>
  );
}

/** Fleta me formularin e organizatës (numri i biznesit, domeni, qyteti; universiteti për qendrën). */
export function FletaEOrganizates({
  hapur,
  lloji,
  organizata,
  onMbyll,
  onRuajtur,
}: {
  hapur: boolean;
  lloji: Organizata["lloji"];
  organizata: Organizata | null;
  onMbyll: () => void;
  onRuajtur: (o: Organizata) => void;
}) {
  const njofto = useNjoftim();
  const { profili } = useSesioni();
  const { stili, dridhu } = useDridhja();
  const kompani = lloji === "kompani";
  const iKyçur = organizata?.verifikuar === true;
  const [d, setD] = useState<TeDhenatEOrganizates>(() => ({
    emri: organizata?.emri ?? profili?.organizata ?? "",
    numri_biznesit: organizata?.numri_biznesit ?? "",
    domeni: organizata?.domeni ?? "",
    qyteti: organizata?.qyteti ?? "",
    universiteti: organizata?.universiteti ?? "",
  }));
  const [provoi, setProvoi] = useState(false);
  const [dukeRuajtur, setDukeRuajtur] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const mungon = kontrolloOrganizaten(d, lloji);
  const valid = !Object.values(mungon).some(Boolean);

  async function ruaj() {
    setProvoi(true);
    if (!valid) {
      prekja.gabim();
      dridhu();
      return;
    }
    setDukeRuajtur(true);
    setGabimi(null);
    try {
      const o = await regjistroOrganizaten(d);
      prekja.sukses();
      njofto(organizata ? "Profili u ruajt" : "Profili u dërgua për verifikim", "sukses");
      onRuajtur(o);
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "S'u ruajt. Provo përsëri.");
    } finally {
      setDukeRuajtur(false);
    }
  }

  const ndrysho = (k: keyof TeDhenatEOrganizates) => (v: string) => setD((x) => ({ ...x, [k]: v }));

  return (
    <Fleta
      hapur={hapur}
      onMbyll={onMbyll}
      titulli={kompani ? "Profili i kompanisë" : "Profili i qendrës"}
      nentitulli={
        iKyçur
          ? "E verifikuar: ndryshon vetëm qyteti. Për të tjerat, shkruaji ekipit."
          : kompani
            ? "Një llogari për kompani. E verifikojmë me dorë, zakonisht brenda 1 dite pune, para se të shohësh kandidatë."
            : "E verifikojmë me domenin e universitetit para se të hapet paneli."
      }
      poshte={
        <Animated.View style={stili}>
          <ButoniKryesor
            teksti={organizata ? "Ruaj" : "Dërgo për verifikim"}
            duke_punuar={dukeRuajtur}
            joValid={!valid}
            onPress={ruaj}
          />
        </Animated.View>
      }
    >
      <Etiketa>{kompani ? "Emri i kompanisë" : "Emri i qendrës"}</Etiketa>
      <Fusha value={d.emri} onChangeText={ndrysho("emri")} editable={!iKyçur} maxLength={80} gabim={provoi && mungon.emri} placeholder={kompani ? "p.sh. Dardania Soft SH.P.K." : "p.sh. Qendra e Karrierës"} />
      <Udhezimi shfaq={provoi && mungon.emri}>Shkruaj emrin (të paktën 2 shkronja).</Udhezimi>
      {kompani ? (
        <>
          <Etiketa>Numri unik i biznesit (ARBK)</Etiketa>
          <Fusha value={d.numri_biznesit} onChangeText={ndrysho("numri_biznesit")} editable={!iKyçur} keyboardType="number-pad" maxLength={12} gabim={provoi && mungon.numri_biznesit} placeholder="8–10 shifra" />
          <Udhezimi shfaq={provoi && mungon.numri_biznesit}>Numri i biznesit ka 8–10 shifra.</Udhezimi>
        </>
      ) : (
        <>
          <Etiketa>Universiteti ose fakulteti</Etiketa>
          <Fusha value={d.universiteti ?? ""} onChangeText={ndrysho("universiteti")} editable={!iKyçur} maxLength={120} gabim={provoi && mungon.universiteti} placeholder="p.sh. Universiteti i Mitrovicës" />
          <Udhezimi shfaq={provoi && mungon.universiteti}>Shkruaj universitetin.</Udhezimi>
        </>
      )}
      <Etiketa>{kompani ? "Domeni i email-it të kompanisë" : "Domeni i universitetit"}</Etiketa>
      <Fusha value={d.domeni} onChangeText={ndrysho("domeni")} editable={!iKyçur} autoCapitalize="none" autoCorrect={false} keyboardType="url" gabim={provoi && mungon.domeni} placeholder={kompani ? "p.sh. kompania.com" : "p.sh. umib.net"} />
      <Udhezimi shfaq={provoi && mungon.domeni}>{'Domeni duket si "kompania.com".'}</Udhezimi>
      <Etiketa>Qyteti</Etiketa>
      <Fusha value={d.qyteti} onChangeText={ndrysho("qyteti")} maxLength={60} gabim={provoi && mungon.qyteti} placeholder="p.sh. Prishtinë" />
      <Udhezimi shfaq={provoi && mungon.qyteti}>Shkruaj qytetin.</Udhezimi>
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
      <T zbehur madhesia={12.5} style={styles.shenimi}>
        Verifikimi bëhet me dorë dhe është falas. Email-i i llogarisë duhet të jetë në domenin që shkruan; përndryshe ekipi të shkruan para se ta pranojë.
      </T>
    </Fleta>
  );
}

/**
 * Porta: ekranet që kërkojnë organizatë të verifikuar. Kur s'është, tregon gjendjen dhe formularin në vend të përmbajtjes,
 * me të njëjtën kokë, që asgjë të mos kërcejë kur verifikohet.
 */
export function PortaEVerifikimit({ lloji, children }: { lloji: Organizata["lloji"]; children: ReactNode }) {
  const t = useTema();
  const { organizata, gjendja, gabimi, rifresko, setOrganizata } = useOrganizata();
  const [hapur, setHapur] = useState(false);
  const [rifreskim, setRifreskim] = useState(false);

  if (gjendja === "verifikuar") return <>{children}</>;

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: t.sfondi }]}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.faqja}
      refreshControl={
        <RefreshControl
          refreshing={rifreskim}
          onRefresh={async () => {
            setRifreskim(true);
            await rifresko();
            setRifreskim(false);
          }}
          tintColor={t.zbehur}
        />
      }
    >
      <GradientiSiper />
      {gjendja === "ngarkim" ? (
        <Karta>
          <Pulsi>
            <View style={styles.skeleti} accessible accessibilityLabel="Po lexohet profili">
              <Vije gjeresia="60%" lartesia={16} />
              <Vije gjeresia="90%" lartesia={12} />
              <Vije gjeresia="100%" lartesia={44} rrezja={12} />
            </View>
          </Pulsi>
        </Karta>
      ) : gjendja === "pa_aktivizim" ? (
        <MesazhiNeQender
          titulli="Verifikimi s'është aktivizuar ende"
          teksti="Pjesa e verifikimit s'është ndezur ende në server. Sapo të ndizet, e plotësoni profilin këtu."
          butoni="Provo përsëri"
          onPress={rifresko}
        />
      ) : gjendja === "gabim" ? (
        <MesazhiNeQender titulli="S'u lexua profili" teksti={gabimi ?? "Provo përsëri."} butoni="Provo përsëri" onPress={rifresko} />
      ) : (
        <>
          <KartaEOrganizates organizata={organizata} lloji={lloji} onNdrysho={() => setHapur(true)} />
          <Karta style={styles.karta}>
            <T pesha="trashe" madhesia={16} accessibilityRole="header">
              {lloji === "kompani" ? "Pse verifikojmë" : "Pse verifikojmë qendrën"}
            </T>
            <T zbehur madhesia={13.5}>
              {lloji === "kompani"
                ? "Kandidatët ndajnë me ty gatishmërinë dhe aftësitë e tyre. Verifikimi siguron që pas çdo ftese është një kompani e vërtetë, jo dikush që mbledh të dhëna. Pozitat mund t'i shtosh që tani."
                : "Studentët ndajnë me qendrën gatishmërinë e tyre (vetëm të grumbulluar). Verifikimi siguron që paneli i shkon vetëm qendrës së vërtetë të universitetit."}
            </T>
          </Karta>
        </>
      )}
      {hapur && (
        <FletaEOrganizates
          hapur
          lloji={lloji}
          organizata={organizata}
          onMbyll={() => setHapur(false)}
          onRuajtur={(o) => {
            setOrganizata(o);
            setHapur(false);
            rifresko();
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 18, gap: 12, paddingBottom: 120 },
  karta: { gap: 12 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatari: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  gjendja: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 14, padding: 12 },
  butoniDyte: { borderRadius: 999, minHeight: 48, alignItems: "center", justifyContent: "center" },
  skeleti: { gap: 12 },
  shenimi: { marginTop: 8 },
});
