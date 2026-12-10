// Fjalëkalim i ri (UX #1, PP03). Dy rrugë hyrjeje:
//   1. Kodi: hyrja dërgon email-in dhe hap këtë ekran; përdoruesi shkruan kodin me 6 shifra (verifyOtp "recovery").
//      Punon edhe kur email-i lexohet në laptop, dhe në Expo Go.
//   2. Linku: butoni "Hape në app" i email-it hap këtë ekran me tokenat ose `?code=`.
// Pastaj vendoset fjalëkalimi i ri me updateUser. I gjithë ekrani është në shqip ose anglisht (src/i18n/tekstet.ts).
import * as Linking from "expo-linking";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import Animated from "react-native-reanimated";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { MbiTastiere, ScrollMeFusha } from "@/components/Tastiera";
import { IKONAT, Ikona, Karta, T } from "@/components/ui";
import { useGjuha, type CelesiITekstit } from "@/i18n";
import {
  emailiIRivendosjes,
  hapSesioninNgaLinku,
  kerkoRivendosjen,
  llojiNgaGabimi,
  vendosEmailinERivendosjes,
  vendosFjalekaliminERi,
  verifikoKodin,
} from "@/lib/hyrja";
import { kodiEshteIPlote, linkuKaSesion, pastroKodin, sekondaDerisaTeRidergohet, type LlojiIGabimit } from "@/lib/kodi-email";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { SHKRONJAT, useTema } from "@/lib/tema";

const IKONA_SHFAQ = { ios: "eye", android: "visibility" } as const;
const IKONA_FSHIH = { ios: "eye.slash", android: "visibility_off" } as const;

type Gjendja =
  | { lloji: "po_hapet" }
  | { lloji: "kodi"; email: string }
  | { lloji: "forma" }
  | { lloji: "gabim"; mesazhi: CelesiITekstit };

const celesiIGabimit = (l: LlojiIGabimit): CelesiITekstit => `rivendosja.gabim.${l}`;

export default function FjalekalimiIRi() {
  const t = useTema();
  const { t: tr } = useGjuha();
  const router = useRouter();
  const njofto = useNjoftim();
  const url = Linking.useURL();
  const { stili, dridhu } = useDridhja();
  const perseritRef = useRef<TextInputInstance>(null);
  const [gjendja, setGjendja] = useState<Gjendja>(() => {
    const email = emailiIRivendosjes();
    return email ? { lloji: "kodi", email } : { lloji: "po_hapet" };
  });
  const [kodi, setKodi] = useState("");
  // Hyrja sapo e dërgoi email-in: "Dërgoje sërish" pret 60 s nga tani.
  const [dergimiIFundit, setDergimiIFundit] = useState<number | null>(() => (emailiIRivendosjes() ? Date.now() : null));
  const [tani, setTani] = useState(() => Date.now());
  const [fjalekalimi, setFjalekalimi] = useState("");
  const [perserit, setPerserit] = useState("");
  const [shfaq, setShfaq] = useState(false);
  const [provoi, setProvoi] = useState(false);
  const [duke_punuar, setDukePunuar] = useState(false);
  const [duke_riderguar, setDukeRiderguar] = useState(false);
  const [gabimi, setGabimi] = useState<CelesiITekstit | null>(null);

  // Email-i mbahet vetëm sa je në këtë ekran.
  useEffect(() => () => vendosEmailinERivendosjes(null), []);

  // Linku i email-it (tokenat ose ?code=) ka përparësi; pa link, ekrani i kodit mbetet. Një herë për çdo URL.
  useEffect(() => {
    const ngaLinku = linkuKaSesion(url);
    if (!ngaLinku && emailiIRivendosjes()) return;
    let aktiv = true;
    let ora: ReturnType<typeof setTimeout> | null = null;
    const skadoi = () => setGjendja({ lloji: "gabim", mesazhi: "fjalekalimi.linkuSkadoi" });
    hapSesioninNgaLinku(ngaLinku ? url : null)
      .then((ka) => {
        if (!aktiv) return;
        if (ka) return setGjendja({ lloji: "forma" });
        // useURL e jep linkun pak më vonë: pa të, pritet pak para se të thuhet "skadoi".
        if (url) skadoi();
        else ora = setTimeout(() => aktiv && skadoi(), 3000);
      })
      .catch(() => {
        if (aktiv) skadoi();
      });
    return () => {
      aktiv = false;
      if (ora) clearTimeout(ora);
    };
  }, [url]);

  // Numëruesi i "Dërgoje sërish": një tik në sekondë vetëm sa pritet.
  const mbeten = sekondaDerisaTeRidergohet(dergimiIFundit, tani);
  useEffect(() => {
    if (gjendja.lloji !== "kodi" || mbeten === 0) return;
    const id = setInterval(() => setTani(Date.now()), 1000);
    return () => clearInterval(id);
  }, [gjendja.lloji, mbeten]);

  function deshtoi(lloji: LlojiIGabimit) {
    prekja.gabim();
    setGabimi(celesiIGabimit(lloji));
  }

  async function provoKodin() {
    if (duke_punuar || gjendja.lloji !== "kodi") return;
    if (!kodiEshteIPlote(kodi)) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukePunuar(true);
    setGabimi(null);
    try {
      await verifikoKodin(gjendja.email, kodi);
      vendosEmailinERivendosjes(null);
      prekja.sukses();
      setProvoi(false);
      setGjendja({ lloji: "forma" });
    } catch (e) {
      deshtoi(llojiNgaGabimi(e));
    } finally {
      setDukePunuar(false);
    }
  }

  async function ridergo() {
    if (duke_riderguar || mbeten > 0 || gjendja.lloji !== "kodi") return;
    setDukeRiderguar(true);
    setGabimi(null);
    try {
      await kerkoRivendosjen(gjendja.email);
      const tash = Date.now();
      setDergimiIFundit(tash);
      setTani(tash);
      setKodi("");
      setProvoi(false);
      prekja.sukses();
      njofto(tr("fjalekalimi.kodi.uRidergua"), "sukses");
    } catch (e) {
      deshtoi(llojiNgaGabimi(e));
    } finally {
      setDukeRiderguar(false);
    }
  }

  const mungon = { fjalekalimi: fjalekalimi.length < 6, perserit: perserit !== fjalekalimi };
  const valide = !mungon.fjalekalimi && !mungon.perserit;

  async function ruaj() {
    if (duke_punuar) return;
    if (!valide) {
      setProvoi(true);
      prekja.gabim();
      dridhu();
      return;
    }
    setDukePunuar(true);
    setGabimi(null);
    try {
      await vendosFjalekaliminERi(fjalekalimi);
      prekja.sukses();
      njofto(tr("fjalekalimi.forma.uRuajt"), "sukses");
      router.replace("/" as Href);
    } catch (e) {
      deshtoi(llojiNgaGabimi(e));
      setDukePunuar(false);
    }
  }

  function kthehuTeHyrja() {
    prekja.zgjedhje();
    vendosEmailinERivendosjes(null);
    if (router.canGoBack()) router.back();
    else router.replace("/hyrja" as Href);
  }

  const kutiaEGabimit = gabimi && (
    <View style={[styles.gabimi, { backgroundColor: t.karta }]} accessibilityLiveRegion="polite">
      <Ikona emri={IKONAT.alarm} madhesia={18} ngjyra={t.keq} />
      <T madhesia={14} ngjyra={t.keq} style={styles.flex}>
        {tr(gabimi)}
      </T>
    </View>
  );

  return (
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <ScrollMeFusha contentContainerStyle={styles.faqja}>
        <T pesha="trashe" madhesia={26} accessibilityRole="header">
          {gjendja.lloji === "kodi" ? tr("fjalekalimi.kodi.titulli") : tr("fjalekalimi.titulli")}
        </T>

        {gjendja.lloji === "po_hapet" && (
          <Pulsi>
            <View style={styles.skeleti} accessibilityLabel={tr("fjalekalimi.poHapet")}>
              <Vije gjeresia="60%" lartesia={14} />
              <Vije gjeresia="100%" lartesia={48} rrezja={16} />
              <Vije gjeresia="100%" lartesia={48} rrezja={16} />
            </View>
          </Pulsi>
        )}

        {gjendja.lloji === "gabim" && (
          <Karta style={styles.karta}>
            <T madhesia={15} accessibilityLiveRegion="polite">
              {tr(gjendja.mesazhi)}
            </T>
            <ButoniKryesor teksti={tr("fjalekalimi.kthehu")} onPress={() => router.replace("/hyrja" as Href)} />
          </Karta>
        )}

        {gjendja.lloji === "kodi" && (
          <>
            <T zbehur madhesia={14}>
              {tr("fjalekalimi.kodi.pershkrimi", { email: gjendja.email })}
            </T>
            <Etiketa>{tr("fjalekalimi.kodi.etiketa")}</Etiketa>
            <Fusha
              value={kodi}
              onChangeText={(v) => {
                setKodi(pastroKodin(v));
                if (gabimi) setGabimi(null);
              }}
              placeholder="000000"
              keyboardType="number-pad"
              inputMode="numeric"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              autoCorrect={false}
              autoFocus
              editable={!duke_punuar}
              gabim={provoi && !kodiEshteIPlote(kodi)}
              returnKeyType="done"
              onSubmitEditing={provoKodin}
              accessibilityLabel={tr("fjalekalimi.kodi.etiketa")}
              accessibilityHint={tr("fjalekalimi.kodi.udhezimi")}
              style={styles.fushaEKodit}
            />
            <Udhezimi shfaq={provoi && !kodiEshteIPlote(kodi)}>{tr("fjalekalimi.kodi.udhezimi")}</Udhezimi>
            {kutiaEGabimit}
            <Animated.View style={[stili, styles.butoni]}>
              <ButoniKryesor
                teksti={tr("fjalekalimi.kodi.vazhdo")}
                onPress={provoKodin}
                duke_punuar={duke_punuar}
                joValid={!kodiEshteIPlote(kodi)}
              />
            </Animated.View>
            <Prekshme
              onPress={ridergo}
              disabled={mbeten > 0 || duke_riderguar}
              accessibilityRole="button"
              accessibilityState={{ disabled: mbeten > 0 || duke_riderguar, busy: duke_riderguar }}
              accessibilityLabel={
                mbeten > 0 ? tr("fjalekalimi.kodi.ridergoPas", { s: mbeten }) : tr("fjalekalimi.kodi.ridergo")
              }
              style={styles.lidhja}
            >
              <T pesha="trashe" madhesia={14} zbehur={mbeten > 0 || duke_riderguar}>
                {mbeten > 0 ? tr("fjalekalimi.kodi.ridergoPas", { s: mbeten }) : tr("fjalekalimi.kodi.ridergo")}
              </T>
            </Prekshme>
            <T zbehur madhesia={13} style={styles.shenimi}>
              {tr("fjalekalimi.kodi.linku")}
            </T>
            <Prekshme onPress={kthehuTeHyrja} accessibilityRole="button" style={styles.lidhja}>
              <T pesha="trashe" madhesia={14}>
                {tr("fjalekalimi.kthehu")}
              </T>
            </Prekshme>
          </>
        )}

        {gjendja.lloji === "forma" && (
          <>
            <T zbehur madhesia={14}>
              {tr("fjalekalimi.forma.pershkrimi")}
            </T>
            <Etiketa>{tr("fjalekalimi.forma.iRi")}</Etiketa>
            <View style={styles.fushaMeSy}>
              <Fusha
                value={fjalekalimi}
                onChangeText={setFjalekalimi}
                placeholder={tr("fjalekalimi.forma.iRiShembull")}
                secureTextEntry={!shfaq}
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                autoFocus
                editable={!duke_punuar}
                gabim={provoi && mungon.fjalekalimi}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => perseritRef.current?.focus()}
                style={styles.fushaPerSyrin}
              />
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={shfaq ? tr("fjalekalimi.fshih") : tr("fjalekalimi.shfaq")}
                accessibilityState={{ selected: shfaq }}
                shkalla={0.9}
                onPress={() => {
                  prekja.zgjedhje();
                  setShfaq((v) => !v);
                }}
                style={styles.syri}
              >
                <Ikona emri={shfaq ? IKONA_FSHIH : IKONA_SHFAQ} madhesia={20} ngjyra={t.zbehur} />
              </Prekshme>
            </View>
            <Udhezimi shfaq={provoi && mungon.fjalekalimi}>{tr("fjalekalimi.forma.shkurt")}</Udhezimi>

            <Etiketa>{tr("fjalekalimi.forma.perserit")}</Etiketa>
            <Fusha
              ref={perseritRef}
              value={perserit}
              onChangeText={setPerserit}
              placeholder={tr("fjalekalimi.forma.perseritShembull")}
              secureTextEntry={!shfaq}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!duke_punuar}
              gabim={provoi && mungon.perserit}
              returnKeyType="done"
              onSubmitEditing={ruaj}
            />
            <Udhezimi shfaq={provoi && mungon.perserit}>{tr("fjalekalimi.forma.ndryshe")}</Udhezimi>

            {kutiaEGabimit}

            <Animated.View style={[stili, styles.butoni]}>
              <ButoniKryesor
                teksti={tr("fjalekalimi.forma.ruaj")}
                onPress={ruaj}
                duke_punuar={duke_punuar}
                joValid={!valide}
              />
            </Animated.View>
          </>
        )}
      </ScrollMeFusha>
    </MbiTastiere>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  faqja: { padding: 22, paddingTop: 56, gap: 8, paddingBottom: 60 },
  skeleti: { gap: 12, marginTop: 12 },
  karta: { gap: 12, marginTop: 8 },
  fushaMeSy: { justifyContent: "center" },
  fushaPerSyrin: { paddingRight: 52 },
  fushaEKodit: { fontFamily: SHKRONJAT.trashe, fontSize: 26, letterSpacing: 8, textAlign: "center" },
  syri: { position: "absolute", right: 4, minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  gabimi: { flexDirection: "row", gap: 8, alignItems: "center", borderRadius: 14, padding: 12, marginTop: 12 },
  butoni: { marginTop: 8 },
  lidhja: { minHeight: 44, justifyContent: "center", alignSelf: "center", paddingHorizontal: 8 },
  shenimi: { textAlign: "center" },
});
