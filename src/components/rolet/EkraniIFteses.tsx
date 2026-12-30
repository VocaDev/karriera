// Një ftesë, për të dyja anët (PP11 + plani 3.9: C2/C3/C4/C5/C6 për kërkuesin, E2 për punëdhënësin):
// koka me fazën dhe hapat e lejuar, kërkesa (pranoje / jo tani), identiteti pas zbulimit, biseda, dhe menyja ⋯
// (Çka shohin · Ndaj identitetin · Raporto · Blloko). Çdo vendim e merr serveri; këtu vetëm e tregojmë.
import { Link, Stack, useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  type ScrollViewInstance,
} from "react-native";

import { EtiketaEAftesise, MesazhiNeQender } from "@/components/Kandidatet";
import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import { Flluska, FlluskaNeDergim, Kompozitori, NgarkimiIMesazheve, useBiseda } from "@/components/rolet/Biseda";
import { Inicialet } from "@/components/rolet/Bordi";
import Fleta, { RreshtZgjedhjeje } from "@/components/rolet/Fleta";
import { Pulsi, Vije } from "@/components/Skeleti";
import { MbiTastiere } from "@/components/Tastiera";
import { Butoni, GatiVogel, IKONAT, Ikona, Karta, PillGjendjeje, Progresi, T } from "@/components/ui";
import {
  ARSYET_E_RAPORTIMIT,
  bllokoFtesen,
  dergoMesazhin,
  ftesaEDetajuar,
  ndryshoFazen,
  raportoFtesen,
  zbuloIdentitetin,
  type ArsyejaERaportimit,
  type FtesaEDetajuar,
} from "@/lib/ftesat";
import { GabimPaAktivizim } from "@/lib/organizata";
import { EMRAT_E_FAZAVE, emriIHapit, FAZAT_AKTIVE, pershkrimiIFazes, type Faza } from "@/lib/pipeline";
import { prekja } from "@/lib/prekja";
import { useRrjeti } from "@/lib/rrjeti";
import { MIN_PREKJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export default function EkraniIFteses({ id }: { id: string }) {
  return <Ftesa key={id} id={id} />;
}

function Ftesa({ id }: { id: string }) {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  // Koka e sistemit (pa titull të madh): shiriti i statusit + 44 pt. Që tastiera të mos e mbulojë kompozitorin.
  const [ftesa, setFtesa] = useState<FtesaEDetajuar | null>(null);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [dukeNdryshuar, setDukeNdryshuar] = useState<Faza | null>(null);
  const [fleta, setFleta] = useState<"cka_shohin" | "zbulo" | "raporto" | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const iFunditIKapur = useRef<string | null>(null);
  const ngarko = useCallback(async () => {
    try {
      setFtesa(await ftesaEDetajuar(id));
      setGabimi(null);
    } catch (e) {
      setGabimi(e instanceof GabimPaAktivizim ? "Ftesat s'janë aktivizuar ende në server." : e instanceof Error ? e.message : "S'u lexua ftesa");
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      ngarko();
    }, [ngarko]),
  );
  // Interneti u kthye: rilexon vetë.
  useRrjeti(() => {
    void ngarko();
  });
  // Një mesazh sistemi nga pala tjetër (faza e re, zbulimi, bllokimi) do të thotë që koka ka ndryshuar: e rilexojmë.
  const biseda = useBiseda(id, ngarko);

  async function ndrysho(faza: Faza) {
    if (!ftesa) return;
    const zbatoje = async () => {
      setDukeNdryshuar(faza);
      try {
        await ndryshoFazen(id, faza);
        prekja.sukses();
        await Promise.all([ngarko(), biseda.lexo()]);
        if (faza === "pranuar" && ftesa.ana === "kandidati") {
          njofto("Ftesa u pranua", "sukses");
        }
      } catch (e) {
        prekja.gabim();
        njofto(e instanceof Error ? e.message : "S'u ndryshua", "gabim");
      } finally {
        setDukeNdryshuar(null);
      }
    };
    if (faza === "refuzuar") {
      Alert.alert(
        ftesa.ana === "kandidati" ? "Ta mbyllësh procesin?" : "Ta mbyllni procesin me këtë kandidat?",
        ftesa.ana === "kandidati"
          ? "Kompania sheh vetëm: \"Kandidati s'është i lirë tani.\" Biseda mbetet vetëm për lexim."
          : "Kandidati e sheh që procesi u mbyll. S'kthehet mbrapsht.",
        [
          { text: "Anulo", style: "cancel" },
          { text: emriIHapit("refuzuar", ftesa.ana), style: "destructive", onPress: zbatoje },
        ],
      );
      return;
    }
    await zbatoje();
  }

  function hapMenyne() {
    if (!ftesa) return;
    const veprimet: { teksti: string; bej: () => void; shkaterruese?: boolean }[] = [];
    if (ftesa.ana === "kandidati") veprimet.push({ teksti: "Çka shohin", bej: () => setFleta("cka_shohin") });
    if (ftesa.ana === "kandidati" && mundTeZbulohet(ftesa)) veprimet.push({ teksti: "Ndaj identitetin", bej: () => setFleta("zbulo") });
    if (ftesa.ana === "punedhenesi" && ftesa.kodi)
      veprimet.push({
        teksti: "Raporti anonim",
        bej: () => router.push({ pathname: "/kandidati/[kodi]", params: { kodi: ftesa.kodi as string, puna: ftesa.puna_id } }),
      });
    veprimet.push({ teksti: "Raporto", bej: () => setFleta("raporto") });
    if (!ftesa.bllokuar) veprimet.push({ teksti: "Blloko", bej: konfirmoBllokimin, shkaterruese: true });
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...veprimet.map((v) => v.teksti), "Anulo"],
          cancelButtonIndex: veprimet.length,
          destructiveButtonIndex: veprimet.findIndex((v) => v.shkaterruese),
        },
        (i) => veprimet[i]?.bej(),
      );
    } else {
      Alert.alert("Biseda", undefined, [
        ...veprimet.map((v) => ({ text: v.teksti, onPress: v.bej, style: v.shkaterruese ? ("destructive" as const) : ("default" as const) })),
        { text: "Anulo", style: "cancel" as const },
      ]);
    }
  }

  function konfirmoBllokimin() {
    if (!ftesa) return;
    Alert.alert(
      ftesa.ana === "kandidati" ? `Ta bllokosh ${ftesa.kompania}?` : `Ta bllokosh ${ftesa.pseudonimi}?`,
      ftesa.ana === "kandidati"
        ? "Biseda mbyllet menjëherë dhe kompania s'të sheh më te kandidatët e saj."
        : "Biseda mbyllet menjëherë dhe kandidati s'të shfaqet më.",
      [
        { text: "Anulo", style: "cancel" },
        {
          text: "Blloko",
          style: "destructive",
          onPress: async () => {
            try {
              await bllokoFtesen(id);
              njofto("U bllokua", "sukses");
              await Promise.all([ngarko(), biseda.lexo()]);
            } catch (e) {
              njofto(e instanceof Error ? e.message : "S'u bllokua", "gabim");
            }
          },
        },
      ],
    );
  }

  const titulli = ftesa ? (ftesa.ana === "kandidati" ? ftesa.kompania : (ftesa.identiteti?.emri ?? ftesa.pseudonimi)) : "";

  if (gabimi && !ftesa) {
    return (
      <View style={[styles.flex, { backgroundColor: t.sfondi }]}>
        <Stack.Screen options={{ title: "" }} />
        <MesazhiNeQender titulli="S'u hap ftesa" teksti={gabimi} butoni="Provo përsëri" onPress={ngarko} />
      </View>
    );
  }

  const mundTeShkruaje = !!ftesa && !ftesa.bllokuar && ftesa.faza !== "ftuar" && ftesa.faza !== "refuzuar";

  return (
    // Tastiera (bordi 54f): biseda ngushtohet sa mbulon tastiera, në të dy platformat; fusha e mesazhit mbetet mbi të.
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <Stack.Screen
        options={{
          title: titulli,
          headerLargeTitleEnabled: false,
          // undefined derisa të lexohet ftesa: në iOS 26 një buton që kthen null lë kapsulë bosh.
          headerRight: ftesa
            ? () => (
              <Prekshme onPress={hapMenyne} accessibilityRole="button" accessibilityLabel="Më shumë veprime" hitSlop={8} style={styles.menyja}>
                <Ikona emri={{ ios: "ellipsis.circle", android: "more_vert" }} madhesia={22} />
              </Prekshme>
              )
            : undefined,
        }}
      />
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.permbajtja}
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        keyboardShouldPersistTaps="handled"
        // Kur tastiera e ngushton bisedën, mesazhi i fundit mbetet i dukshëm.
        onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
        onContentSizeChange={() => {
          const iFundit = biseda.mesazhet?.at(-1)?.id ?? null;
          if (iFundit && iFunditIKapur.current !== iFundit) scrollRef.current?.scrollToEnd({ animated: false });
          iFunditIKapur.current = iFundit;
        }}
      >
        {ftesa === null ? (
          <Karta>
            <Pulsi>
              <View style={styles.skeleti} accessible accessibilityLabel="Po hapet ftesa">
                <Vije gjeresia="50%" lartesia={16} />
                <Vije gjeresia="80%" lartesia={12} />
                <Vije gjeresia="100%" lartesia={8} rrezja={4} />
              </View>
            </Pulsi>
          </Karta>
        ) : (
          <>
            <KokaEFteses ftesa={ftesa} dukeNdryshuar={dukeNdryshuar} onNdrysho={ndrysho} />
            {ftesa.ana === "kandidati" && !ftesa.zbuluar && ftesa.faza !== "refuzuar" && (
              <Prekshme
                onPress={() => setFleta("cka_shohin")}
                accessibilityRole="button"
                style={[styles.shiriti, { backgroundColor: t.karta2 }]}
              >
                <Ikona emri={IKONAT.kycja} madhesia={15} ngjyra={t.zbehur} />
                <T madhesia={13} style={styles.flex}>
                  {`Je anonim · ${ftesa.kompania} të sheh si ${ftesa.pseudonimi}`}
                </T>
                <Ikona emri={IKONAT.shigjeta} madhesia={12} ngjyra={t.zbehur} />
              </Prekshme>
            )}
            {ftesa.identiteti && <KartaEIdentitetit ftesa={ftesa} />}
            {ftesa.ana === "kandidati" && ftesa.lloji === "praktike" && ftesa.faza !== "refuzuar" && ftesa.pozita_aktive && (
              <Karta style={styles.praktika}>
                <T pesha="trashe">Ftesë për intervistë praktike</T>
                <T zbehur madhesia={13}>
                  Kompania sheh vetëm notën e intervistës për këtë pozitë, jo përgjigjet. Mund ta praktikosh sa herë të duash.
                </T>
                <Butoni
                  teksti="Praktiko intervistën"
                  onPress={() => router.push({ pathname: "/intervista", params: { puna: ftesa.puna_id } } as unknown as Href)}
                />
              </Karta>
            )}
          </>
        )}

        <View style={styles.mesazhet}>
          {biseda.kaMeHeret && (
            <Prekshme
              accessibilityRole="button"
              accessibilityState={{ busy: biseda.ngarkonMeHeret }}
              disabled={biseda.ngarkonMeHeret}
              onPress={() => void biseda.lexoMeHeret()}
              style={{ minHeight: MIN_PREKJA, justifyContent: "center" }}
            >
              <T zbehur madhesia={SHKALLA_TEKSTIT.body} style={styles.qender}>
                {biseda.ngarkonMeHeret ? "Po lexohen mesazhet…" : biseda.gabimiIFaqes ? "S’u lexuan mesazhet. Provo përsëri" : "Shfaq mesazhet e mëparshme"}
              </T>
            </Prekshme>
          )}
          {biseda.mesazhet === null ? (
            biseda.gabimiILeximit ? (
              <T zbehur madhesia={13} style={styles.qender}>
                {biseda.gabimiILeximit}
              </T>
            ) : (
              <NgarkimiIMesazheve />
            )
          ) : (
            biseda.mesazhet.map((m) => <Flluska key={m.id} mesazhi={m} imi={!!ftesa && m.ana === ftesa.ana} />)
          )}
          {biseda.neDergim.map((d) => (
            <FlluskaNeDergim
              key={d.klienti_id}
              d={d}
              onProvo={async () => {
                biseda.setNeDergim((x) => x.map((y) => (y.klienti_id === d.klienti_id ? { ...y, gjendja: "po_dergohet" } : y)));
                try {
                  const r = await dergoMesazhin(id, d.teksti, d.klienti_id);
                  biseda.setNeDergim((x) => x.filter((y) => y.klienti_id !== d.klienti_id));
                  if (r.ok) biseda.lexo();
                } catch {
                  biseda.setNeDergim((x) => x.map((y) => (y.klienti_id === d.klienti_id ? { ...y, gjendja: "deshtoi" } : y)));
                }
              }}
            />
          ))}
        </View>
      </ScrollView>

      {ftesa && mundTeShkruaje ? (
        <Kompozitori
          ftesaId={id}
          ana={ftesa.ana}
          zbuluar={ftesa.zbuluar}
          biseda={biseda}
          scrollRef={scrollRef}
          onNdajIdentitetin={mundTeZbulohet(ftesa) ? () => setFleta("zbulo") : undefined}
        />
      ) : ftesa ? (
        <View style={[styles.mbyllur, { borderTopColor: t.vija }]}>
          <T zbehur madhesia={13} style={styles.qender}>
            {ftesa.bllokuar
              ? "Kjo bisedë është mbyllur."
              : ftesa.faza === "ftuar"
                ? ftesa.ana === "kandidati"
                  ? "Prano ftesën që të bisedoni. Mbetesh anonim edhe pas pranimit."
                  : "Biseda hapet kur kandidati ta pranojë ftesën."
                : "Procesi u mbyll. Biseda mbetet vetëm për lexim."}
          </T>
        </View>
      ) : null}

      {ftesa && fleta === "cka_shohin" && <FletaCkaShohin ftesa={ftesa} onMbyll={() => setFleta(null)} />}
      {ftesa && fleta === "zbulo" && (
        <FletaEZbulimit
          ftesa={ftesa}
          onMbyll={() => setFleta(null)}
          onZbuluar={async () => {
            setFleta(null);
            prekja.sukses();
            njofto("Identiteti u nda", "sukses");
            await Promise.all([ngarko(), biseda.lexo()]);
          }}
        />
      )}
      {ftesa && fleta === "raporto" && (
        <FletaERaportimit
          ftesa={ftesa}
          onMbyll={() => setFleta(null)}
          onDerguar={async (bllokoi) => {
            setFleta(null);
            njofto(bllokoi ? "U raportua dhe u bllokua" : "U raportua. Ekipi e shqyrton brenda 48 orësh.", "sukses");
            await Promise.all([ngarko(), biseda.lexo()]);
          }}
        />
      )}
    </MbiTastiere>
  );
}

const mundTeZbulohet = (f: FtesaEDetajuar) =>
  f.ana === "kandidati" && !f.zbuluar && !f.bllokuar && f.faza !== "ftuar" && f.faza !== "refuzuar";

/** Koka: kompania ✓ / pseudonimi, puna, faza si rrugë dhe hapat e lejuar për këtë anë. */
function KokaEFteses({
  ftesa,
  dukeNdryshuar,
  onNdrysho,
}: {
  ftesa: FtesaEDetajuar;
  dukeNdryshuar: Faza | null;
  onNdrysho: (f: Faza) => void;
}) {
  const t = useTema();
  const kandidati = ftesa.ana === "kandidati";
  const iFazes = FAZAT_AKTIVE.indexOf(ftesa.faza);
  const perpara = ftesa.kalimet.filter((f) => f !== "refuzuar");
  const mbyll = ftesa.kalimet.includes("refuzuar");
  return (
    <Karta style={styles.koka}>
      {/* Bordi 69 / 65: inicialet (ose renditja), emri me ✓, puna dhe, për kompaninë, gatishmëria e vogël djathtas. */}
      <View style={styles.rreshti}>
        <Inicialet emri={kandidati ? ftesa.kompania : (ftesa.identiteti?.emri ?? ftesa.pseudonimi.replace("Kandidati ", ""))} />
        <View style={styles.flex}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
            {kandidati ? `${ftesa.kompania}${ftesa.kompania_verifikuar ? " ✓" : ""}` : (ftesa.identiteti?.emri ?? ftesa.pseudonimi)}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.vogel}>
            {kandidati
              ? [ftesa.titulli, ftesa.qyteti].filter(Boolean).join(" · ")
              : ftesa.zbuluar
                ? `${ftesa.pseudonimi} · ${ftesa.titulli} · identiteti u nda`
                : `${ftesa.titulli} · anonim derisa të vendosë vetë`}
          </T>
        </View>
        {!kandidati && ftesa.profili && <GatiVogel perqindja={ftesa.profili.perqindja} />}
      </View>

      {ftesa.faza !== "refuzuar" && (
        <View style={styles.fazat} accessible accessibilityLabel={`Faza: ${EMRAT_E_FAZAVE[ftesa.faza]}`}>
          {FAZAT_AKTIVE.map((f, i) => (
            <View key={f} style={styles.faza}>
              <View style={[styles.vijaEFazes, { backgroundColor: i <= iFazes ? t.teksti : t.vija }]} />
              <T madhesia={12} pesha={i === iFazes ? "trashe" : "normal"} zbehur={i !== iFazes} numberOfLines={1}>
                {EMRAT_E_FAZAVE[f]}
              </T>
            </View>
          ))}
        </View>
      )}
      {/* Bordi `.pill-live`: gjendja e procesit; e gjelbër kur u pranua ose u punësua. */}
      <PillGjendjeje
        teksti={pershkrimiIFazes(ftesa.faza, ftesa.ana, ftesa.refuzoi)}
        ok={ftesa.faza === "pranuar" || ftesa.faza === "punesuar"}
      />
      {!ftesa.pozita_aktive && ftesa.faza !== "punesuar" && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
          Pozita është mbyllur për kandidatë të rinj; ky proces vazhdon.
        </T>
      )}

      {(perpara.length > 0 || mbyll) && (
        <View style={styles.veprimet}>
          {perpara.map((f) => (
            <Butoni
              key={f}
              teksti={emriIHapit(f, ftesa.ana)}
              duke_punuar={dukeNdryshuar === f}
              onPress={() => onNdrysho(f)}
            />
          ))}
          {mbyll && <Butoni lloji="soft" teksti={emriIHapit("refuzuar", ftesa.ana)} onPress={() => onNdrysho("refuzuar")} />}
        </View>
      )}
    </Karta>
  );
}

/** Punëdhënësi pas zbulimit: vetëm çka zgjodhi kandidati, me veprimet e sistemit (email, telefon). */
function KartaEIdentitetit({ ftesa }: { ftesa: FtesaEDetajuar }) {
  const t = useTema();
  const njofto = useNjoftim();
  const i = ftesa.identiteti;
  if (!i) return null;
  const kandidati = ftesa.ana === "kandidati";
  return (
    <Karta style={styles.grupi}>
      <T pesha="trashe" madhesia={15} accessibilityRole="header">
        {kandidati ? `Çka ndave me ${ftesa.kompania}` : "Identiteti i ndarë"}
      </T>
      {i.emri && <T madhesia={15}>{i.emri}</T>}
      {[
        { vlera: i.email, linku: "mailto:" + (i.email ?? ""), etiketa: "Hap emailin", ikona: IKONAT.email },
        { vlera: i.telefoni, linku: "tel:" + (i.telefoni ?? "").replace(/[^0-9+]/g, ""), etiketa: "Hap telefonin", ikona: { ios: "phone.fill", android: "call" } },
      ].map(({ vlera, linku, etiketa, ikona }) => vlera && (
        <View key={etiketa} style={styles.kontakti}>
          {!kandidati && (
            <Prekshme
              onPress={() => void Linking.openURL(linku).catch(() =>
                njofto("Kontakti s’u hap. Mbaje shtypur tekstin për ta kopjuar.", "gabim"),
              )}
              accessibilityRole="link"
              accessibilityLabel={etiketa}
              style={{ minWidth: MIN_PREKJA, minHeight: MIN_PREKJA, alignItems: "center", justifyContent: "center" }}
            >
              <Ikona emri={ikona} madhesia={17} ngjyra={t.zbehur} />
            </Prekshme>
          )}
          <T madhesia={SHKALLA_TEKSTIT.body} style={styles.flex} selectable>
            {vlera}
          </T>
        </View>
      ))}
      <T zbehur madhesia={12.5}>
        {kandidati ? "Kompania i sheh këto. Mund ta fshish bisedën, por çka panë, e panë." : "Kandidati i ndau vetë këto. Përdori vetëm për këtë proces."}
      </T>
    </Karta>
  );
}

/** C4: e njëjta kartë që sheh kompania (plani 3.5), me çka s'u tregohet. */
function FletaCkaShohin({ ftesa, onMbyll }: { ftesa: FtesaEDetajuar; onMbyll: () => void }) {
  const p = ftesa.profili;
  return (
    <Fleta hapur titulli="Çka sheh kompania" nentitulli={`${ftesa.kompania} të sheh si ${ftesa.pseudonimi}`} onMbyll={onMbyll}>
      <Karta style={styles.grupi}>
        {p ? (
          <>
            <T pesha="trashe" madhesia={28}>
              {p.perqindja}% gati
            </T>
            <Progresi vlera={p.perqindja / 100} />
            <T zbehur madhesia={13}>
              {p.intervista_nota !== null ? `Intervista praktike: ${p.intervista_nota}/100` : "Pa intervistë praktike për këtë punë"}
            </T>
            <View style={styles.aftesite}>
              {p.ke.map((a) => (
                <EtiketaEAftesise key={`ke-${a}`} teksti={a} ka />
              ))}
              {p.mungon.map((a) => (
                <EtiketaEAftesise key={`mu-${a}`} teksti={a} ka={false} />
              ))}
            </View>
          </>
        ) : (
          <T zbehur madhesia={14}>
            Pa kontroll gatishmërie për këtë punë.
          </T>
        )}
      </Karta>
      <Karta style={styles.grupi}>
        <T pesha="gjysme" madhesia={15}>
          Kjo s&apos;u tregohet
        </T>
        <T zbehur madhesia={13.5}>
          Emri, email-i, telefoni, fotoja, CV-ja, universiteti dhe përgjigjet e intervistës. Vetëm ti vendos kur ndahen, te &quot;Ndaj identitetin&quot;.
        </T>
      </Karta>
    </Fleta>
  );
}

/** C5: Ndaj identitetin. Çelësat e sistemit (jeshilë), pamja paraprake, paralajmërimi, butoni poshtë. */
function FletaEZbulimit({ ftesa, onMbyll, onZbuluar }: { ftesa: FtesaEDetajuar; onMbyll: () => void; onZbuluar: () => void }) {
  const t = useTema();
  const [emri, setEmri] = useState(true);
  const [email, setEmail] = useState(true);
  const [telefoni, setTelefoni] = useState("");
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const telGabim = telefoni.trim() !== "" && !/^\+?[0-9 ()-]{6,24}$/.test(telefoni.trim());
  const asgje = !emri && !email && telefoni.trim() === "";

  async function ndaje() {
    if (asgje || telGabim) {
      prekja.gabim();
      return;
    }
    setDuke(true);
    setGabimi(null);
    try {
      await zbuloIdentitetin(ftesa.id, { emri, email, telefoni });
      onZbuluar();
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "S'u nda. Provo përsëri.");
    } finally {
      setDuke(false);
    }
  }

  return (
    <Fleta
      hapur
      titulli="Ndaj identitetin"
      nentitulli={`Vetëm me ${ftesa.kompania}, vetëm në këtë bisedë.`}
      onMbyll={onMbyll}
      poshte={<ButoniKryesor teksti={`Ndaje me ${ftesa.kompania}`} duke_punuar={duke} joValid={asgje || telGabim} onPress={ndaje} />}
    >
      <Karta style={styles.grupi}>
        <View style={styles.celesi}>
          <T madhesia={15} style={styles.flex}>
            Emri
          </T>
          <Switch value={emri} onValueChange={setEmri} accessibilityLabel="Ndaj emrin" />
        </View>
        <View style={styles.celesi}>
          <T madhesia={15} style={styles.flex}>
            Email-i i llogarisë
          </T>
          <Switch value={email} onValueChange={setEmail} accessibilityLabel="Ndaj email-in" />
        </View>
      </Karta>
      <Etiketa>Telefoni (opsional)</Etiketa>
      <Fusha value={telefoni} onChangeText={setTelefoni} keyboardType="phone-pad" placeholder="+383 4x xxx xxx" maxLength={24} gabim={telGabim} />
      <Udhezimi shfaq={telGabim}>Numri duket si +383 44 123 456.</Udhezimi>
      <Udhezimi shfaq={asgje}>Zgjidh të paktën një gjë.</Udhezimi>
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
      <View style={[styles.paralajmerim, { backgroundColor: t.karta2 }]}>
        <Ikona emri={IKONAT.info} madhesia={16} ngjyra={t.zbehur} />
        <T madhesia={13.5} style={styles.flex}>
          Kompania do t&apos;i shohë këto. S&apos;kthehet mbrapsht: mund ta fshish bisedën, por çka panë, e panë.
        </T>
      </View>
    </Fleta>
  );
}

/** C6: Raporto (dhe opsionalisht blloko). Arsyet si listë zgjedhjeje, shënim opsional. */
function FletaERaportimit({
  ftesa,
  onMbyll,
  onDerguar,
}: {
  ftesa: FtesaEDetajuar;
  onMbyll: () => void;
  onDerguar: (bllokoi: boolean) => void;
}) {
  const [arsyeja, setArsyeja] = useState<ArsyejaERaportimit | null>(null);
  const [shenimi, setShenimi] = useState("");
  const [blloko, setBlloko] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  async function dergo() {
    if (!arsyeja) {
      prekja.gabim();
      return;
    }
    setDuke(true);
    setGabimi(null);
    try {
      await raportoFtesen(ftesa.id, arsyeja, shenimi);
      if (blloko && !ftesa.bllokuar) await bllokoFtesen(ftesa.id);
      onDerguar(blloko);
    } catch (e) {
      setGabimi(e instanceof Error ? e.message : "S'u dërgua. Provo përsëri.");
    } finally {
      setDuke(false);
    }
  }

  return (
    <Fleta
      hapur
      titulli="Raporto"
      nentitulli="Ekipi sheh mesazhet e fundit të kësaj bisede, jo më shumë."
      onMbyll={onMbyll}
      poshte={<ButoniKryesor teksti="Dërgo raportimin" duke_punuar={duke} joValid={!arsyeja} onPress={dergo} />}
    >
      {ARSYET_E_RAPORTIMIT.map(([celesi, teksti]) => (
        <RreshtZgjedhjeje key={celesi} teksti={teksti} zgjedhur={arsyeja === celesi} onPress={() => setArsyeja(celesi)} />
      ))}
      <Etiketa>Shënim (opsional)</Etiketa>
      <Fusha value={shenimi} onChangeText={setShenimi} multiline maxLength={500} placeholder="Çka ndodhi?" style={styles.shenimi} />
      {!ftesa.bllokuar && (
        <View style={styles.celesi}>
          <T madhesia={15} style={styles.flex}>
            {ftesa.ana === "kandidati" ? "Blloko edhe kompaninë" : "Blloko edhe kandidatin"}
          </T>
          <Switch value={blloko} onValueChange={setBlloko} accessibilityLabel="Blloko" />
        </View>
      )}
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
    </Fleta>
  );
}

/** Lidhja te raporti anonim (punëdhënësi), për ekranet që e duan si buton. */
export function LidhjaERaportit({ kodi, puna }: { kodi: string; puna: string }) {
  return (
    <Link href={{ pathname: "/kandidati/[kodi]", params: { kodi, puna } }} asChild>
      <Prekshme accessibilityRole="link" hitSlop={6}>
        <T pesha="gjysme" madhesia={14}>
          Raporti anonim
        </T>
      </Prekshme>
    </Link>
  );
}

const styles = StyleSheet.create({
  praktika: { gap: 10 },
  flex: { flex: 1 },
  permbajtja: { padding: 16, gap: 10, paddingBottom: 24 },
  skeleti: { gap: 10 },
  koka: { gap: 10 },
  rreshti: { flexDirection: "row", alignItems: "center", gap: 12 },
  fazat: { flexDirection: "row", gap: 4 },
  faza: { flex: 1, gap: 4 },
  vijaEFazes: { height: 3, borderRadius: 2 },
  veprimet: { gap: 8 },
  shiriti: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, paddingHorizontal: 12, minHeight: 44 },
  grupi: { gap: 8 },
  kontakti: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  mesazhet: { gap: 6, marginTop: 6 },
  qender: { textAlign: "center" },
  mbyllur: { borderTopWidth: StyleSheet.hairlineWidth, padding: 14 },
  menyja: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  aftesite: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  celesi: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  paralajmerim: { flexDirection: "row", gap: 10, borderRadius: 14, padding: 12, marginTop: 8 },
  shenimi: { minHeight: 90, textAlignVertical: "top" },
});
