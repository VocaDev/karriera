import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ruajIntervisten } from "@/lib/snapshot";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";

import Prekshme from "@/components/Prekshme";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Chip, Faqja, GatiVogel, IKONAT, Ikona, Karta, NumriIGatishmerise, Progresi, T, Titulli } from "@/components/ui";
import {
  GabimIIntervistes,
  krijoRaportin,
  lexoIntervisten,
  listoIntervistatEPerfunduara,
  type PerMbledhjeIntervistes,
} from "@/lib/intervista/klienti";
import { PAMJA_E_INTERVISTUESIT, type IntervistaInfo, type Raporti, type RreshtiIBisedes } from "@/lib/intervista/tipet";
import { AvatariIntervistuesit, Butoni, KartaEGabimit } from "@/lib/intervista/ui";
import { lexoStatistiken, vleresoKameren, type VleresimiIKameres } from "@/lib/intervista/kamera";
import { KOHA } from "@/lib/levizja";
import { rrugaMesoMe } from "@/lib/meso";
import ShpjegimiINumrit from "@/components/ShpjegimiINumrit";
import { ngjyraESegmentit } from "@/components/ngjyratESistemit";
import { fjaliaENdryshimit } from "@/lib/gati-momentet";
import RaportoAI from "@/components/RaportoAI";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

// Rezultatet (bordi, ekranet 15 dhe 26). Lajmi kryesor është gatishmëria për punën (para → pas), pastaj nota,
// feedback-u për çdo përgjigje ("mirë / përmirëso / shembull më i mirë") dhe tri hapat. Parametri: ?id=<intervista>.
// Nëse raporti s'është bërë ende, ky ekran e kërkon (serveri e bën vetëm një herë dhe e kthen të ruajtur pas kësaj).

type Gjendja =
  | { lloji: "ngarkon" }
  | { lloji: "pret" }
  // iRi: raporti u krijua tani (pas intervistës), jo u lexua më vonë: vetëm atëherë numri numëron lart (UX #2).
  | { lloji: "gati"; raporti: Raporti; info: IntervistaInfo; biseda: RreshtiIBisedes[]; iRi?: boolean }
  | { lloji: "aktive" }
  | { lloji: "nuk_u_gjet" }
  | { lloji: "bosh" }
  | { lloji: "gabim"; mesazhi: string; riprovohet: boolean };

const PRITJA_MS = 4000; // kur raporti po shkruhet nga një kërkesë tjetër
const MAKS_PRITJE = 12;

/** Lexon raportin; nëse intervista ka mbaruar por raporti s'është bërë ende, e kërkon (dhe pret nëse po shkruhet). */
async function ngarkoRezultatet(id: string, iGjalle: () => boolean, vendos: (g: Gjendja) => void): Promise<void> {
  try {
    const lexuar = await lexoIntervisten(id);
    if (!iGjalle()) return;
    if (!lexuar || lexuar.info.id !== id) return vendos({ lloji: "nuk_u_gjet" });
    if (lexuar.raporti) {
      return vendos({ lloji: "gati", raporti: lexuar.raporti, info: lexuar.info, biseda: lexuar.biseda });
    }
    if (lexuar.info.gjendja === "aktive") return vendos({ lloji: "aktive" });

    vendos({ lloji: "pret" });
    for (let prova = 0; prova < MAKS_PRITJE; prova++) {
      try {
        const raporti = await krijoRaportin(id);
        if (!iGjalle()) return;
        // Kur gatishmëria u rrit, haptiku vjen kur numri arrin te vlera e re (unaza); përndryshe menjëherë.
        const g = raporti.gatishmeria;
        if (!(g.para !== null && g.pas !== null && g.pas > g.para)) prekja.sukses();
        return vendos({ lloji: "gati", raporti, info: lexuar.info, biseda: lexuar.biseda, iRi: true });
      } catch (e) {
        // Një kërkesë tjetër (ekrani i intervistës) po e shkruan raportin: prit dhe pyet sërish.
        if (e instanceof GabimIIntervistes && e.kodi === "po_perpunohet") {
          await new Promise((r) => setTimeout(r, PRITJA_MS));
          if (!iGjalle()) return;
          continue;
        }
        throw e;
      }
    }
    throw new GabimIIntervistes("Raporti po zgjat më shumë se zakonisht. Provo përsëri pas pak.", "po_perpunohet");
  } catch (e) {
    if (!iGjalle()) return;
    prekja.gabim();
    vendos({
      lloji: "gabim",
      mesazhi: e instanceof Error ? e.message : "Rezultatet s'u lexuan. Provo përsëri.",
      riprovohet: !(e instanceof GabimIIntervistes) || e.riprovohet,
    });
  }
}

export default function RezultatetEkrani() {
  const t = useTema();
  const router = useRouter();
  const { id: idNgaRruga } = useLocalSearchParams<{ id?: string }>();
  const [pergjigjja, setPergjigjja] = useState<{ id: string | null; gjendja: Gjendja } | null>(null);
  // Pa ?id (kafja "Rezultatet" nga ballina): lista e intervistave të përfunduara, e para e hapur.
  const [lista, setLista] = useState<PerMbledhjeIntervistes[]>([]);
  const [zgjedhur, setZgjedhur] = useState<string | null>(null);
  const id = idNgaRruga ?? zgjedhur;
  const gjendja: Gjendja = pergjigjja?.id === id ? pergjigjja.gjendja : { lloji: "ngarkon" };

  const [rilexo, setRilexo] = useState(0);
  const [rilexoListen, setRilexoListen] = useState(0); // vetëm kur vetë lista dështoi
  useEffect(() => {
    if (idNgaRruga) return;
    let aktiv = true;
    listoIntervistatEPerfunduara()
      .then((rreshtat) => {
        if (!aktiv) return;
        setLista(rreshtat);
        if (rreshtat.length === 0) setPergjigjja({ id: null, gjendja: { lloji: "bosh" } });
        else setZgjedhur((p) => p ?? rreshtat[0].id);
      })
      .catch((e: unknown) => {
        if (!aktiv) return;
        prekja.gabim();
        setPergjigjja({ id: null, gjendja: {
          lloji: "gabim",
          mesazhi: e instanceof Error ? e.message : "Rezultatet s'u lexuan. Provo përsëri.",
          riprovohet: true,
        } });
      });
    return () => {
      aktiv = false;
    };
  }, [idNgaRruga, rilexoListen]);

  useEffect(() => {
    if (!id) return;
    let aktiv = true;
    ngarkoRezultatet(
      id,
      () => aktiv,
      (g) => {
        if (aktiv) setPergjigjja({ id, gjendja: g });
      },
    );
    return () => {
      aktiv = false;
    };
  }, [id, rilexo]);

  // Rezultati i lexuar me sukses ruhet në telefon (Përmbledhja ime). Një intervistë e vjetër e zgjedhur nga lista s'e zëvendëson "të fundit".
  useEffect(() => {
    if (pergjigjja?.id !== id || !id || pergjigjja.gjendja.lloji !== "gati") return;
    if (!idNgaRruga && id !== lista[0]?.id) return;
    const { raporti, biseda } = pergjigjja.gjendja;
    void ruajIntervisten(id, raporti, biseda);
  }, [pergjigjja, id, idNgaRruga, lista]);

  const zgjedhesi =
  !idNgaRruga && lista.length > 1 ? (
      <View style={styles.lista} accessibilityLabel="Intervistat e mëparshme">
        {lista.slice(0, 5).map((i) => (
          <Prekshme
            key={i.id}
            accessibilityRole="button"
            accessibilityState={{ selected: i.id === id }}
            onPress={() => {
              if (i.id === id) return;
              prekja.zgjedhje();
              setZgjedhur(i.id);
            }}
            style={[styles.listaRresht, { backgroundColor: i.id === id ? t.karta2 : "transparent", borderColor: t.vija }]}
          >
            <T pesha={i.id === id ? "trashe" : "gjysme"} madhesia={13.5} style={styles.flex} numberOfLines={1}>
              {i.puna ?? "Punë e hequr"}
            </T>
            <T zbehur madhesia={12.5}>
              {formatoDaten(i.data)}
              {i.nota !== null ? ` · ${i.nota}/100` : ""}
            </T>
          </Prekshme>
        ))}
      </View>
    ) : null;

  if (gjendja.lloji === "ngarkon" || gjendja.lloji === "pret") {
    return <PoPergatitet pret={gjendja.lloji === "pret"}>{zgjedhesi}</PoPergatitet>;
  }

  if (gjendja.lloji === "bosh") {
    return (
      <Faqja>
        <Titulli>Rezultatet</Titulli>
        <Karta style={styles.karta}>
          <T pesha="trashe" madhesia={16}>
            S&apos;ke bërë ende intervistë
          </T>
          <T zbehur madhesia={14} style={styles.rreshtat}>
            Pas intervistës së parë, këtu shihni notën, vlerësimin për çdo përgjigje dhe gatishmërinë e re.
          </T>
        </Karta>
        <Butoni teksti="Fillo një intervistë" onPress={() => router.push("/intervista")} />
      </Faqja>
    );
  }

  if (gjendja.lloji === "gabim" || gjendja.lloji === "nuk_u_gjet" || gjendja.lloji === "aktive") {
    return (
      <Faqja>
        {zgjedhesi}
        {gjendja.lloji === "gabim" && (
          <KartaEGabimit
            titulli="Rezultatet s'u përgatitën"
            mesazhi={gjendja.mesazhi}
            riprovo={
              gjendja.riprovohet
                ? () => {
                    setPergjigjja(null);
                    if (!idNgaRruga && !zgjedhur) setRilexoListen((n) => n + 1);
                    else setRilexo((n) => n + 1);
                  }
                : undefined
            }
          />
        )}
        {gjendja.lloji === "nuk_u_gjet" && (
          <KartaEGabimit titulli="Intervista nuk u gjet" mesazhi="Mund të jetë fshirë, ose s'është e jotja." />
        )}
        {gjendja.lloji === "aktive" && (
          <>
            <KartaEGabimit
              titulli="Intervista s'ka mbaruar ende"
              mesazhi="Përgjigju pyetjeve të mbetura, ose prek “Dil” → “Përfundo dhe shiko rezultatet”."
            />
            <Butoni
              teksti="Vazhdo intervistën"
              onPress={() => id && router.replace({ pathname: "/intervista/[id]", params: { id } })}
            />
          </>
        )}
      </Faqja>
    );
  }

  const { raporti, biseda, info, iRi = false } = gjendja;
  const intervistuesi = PAMJA_E_INTERVISTUESIT[info.intervistuesi];
  const g = raporti.gatishmeria;
  const ndryshimi = g.para !== null && g.pas !== null ? g.pas - g.para : null;
  const rritjeTani = iRi && ndryshimi !== null && ndryshimi > 0;
  // "+8 nga kjo intervistë. Je më afër." / "E njëjta si herën e kaluar…" / rënia e shpjeguar (UX #2, #12).
  const fjalia = fjaliaENdryshimit({
    delta: ndryshimi,
    burimi: "intervista",
    ngaIntervista: true,
    mungon: g.mungon.map((m) => m.aftesia),
  });
  const pergjigjet = new Map(biseda.map((k) => [k.nr, k.pergjigja]));

  return (
    <Faqja>
      {zgjedhesi}
      <Titulli>{rritjeTani ? "Intervista mbaroi. Je më afër." : "Intervista mbaroi"}</Titulli>
      <T zbehur madhesia={15}>
        {raporti.puna.titulli} · {raporti.puna.kompania}
      </T>
      <View style={styles.rresht} accessible accessibilityLabel={`Intervistoi ${intervistuesi.emri}`}>
        <AvatariIntervistuesit intervistuesi={info.intervistuesi} madhesia={22} />
        <T zbehur madhesia={13.5}>
          Intervistoi {intervistuesi.emri}
        </T>
      </View>

      {/* 1 · Gatishmëria për punën: lajmi kryesor */}
      {g.pas !== null ? (
        <Karta style={styles.karta}>
          {/* Bordi 15: "Gatishmëria" · 62% › 70% · "+8 nga kjo intervistë" · shiriti i vogël djathtas. Pa unazë. */}
          <View style={styles.gatiRresht}>
            <View style={styles.flex}>
              <View style={styles.rresht}>
                <T zbehur madhesia={14}>Gatishmëria</T>
                <ShpjegimiINumrit lloji="gatishmeria" />
              </View>
              <View
                style={styles.ngaTe}
                accessible
                accessibilityLabel={g.para !== null ? `Nga ${g.para} në ${g.pas} për qind` : `${g.pas} për qind`}
              >
                {g.para !== null && (
                  <>
                    <NumriIGatishmerise perqindja={g.para} madhesia={22} ngjyra={t.zbehur} />
                    <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
                  </>
                )}
                <NumriIGatishmerise perqindja={g.pas} madhesia={28} />
              </View>
              {ndryshimi !== null && ndryshimi > 0 && (
                <T pesha="trashe" madhesia={14} ngjyra={t.okTekst}>
                  +{ndryshimi} nga kjo intervistë
                </T>
              )}
            </View>
            <GatiVogel perqindja={g.pas} />
          </View>
          {fjalia && (
            <T pesha="gjysme" madhesia={15} style={styles.qendroj}>
              {fjalia}
            </T>
          )}
          <T zbehur madhesia={13.5} style={styles.rreshtat}>
            {g.para === null ? "Hera e parë që matet për këtë punë. " : ""}
            {g.arsyeja}
          </T>
        </Karta>
      ) : (
        <Karta style={styles.karta}>
          <T zbehur madhesia={13.5}>
            Gatishmëria për këtë punë s&apos;u përditësua këtë herë. Vlerësimin e përgjigjeve e ke më poshtë.
          </T>
        </Karta>
      )}

      {/* Bordi 15: skedat Përgjigjet · Gjuha e trupit · Integriteti. Del vetëm skeda që ka të dhëna: gjuha e trupit kur
          kamera matoi vërtet; integriteti s'matet ende në app, prandaj s'del (pa skeda bosh). */}
      <SkedatERezultateve
        intervistaId={info.id}
        pergjigjet={
          <>

          {/* 2 · Nota e intervistës */}
          <Karta style={styles.karta}>
            <View style={styles.rreshtiINumrave}>
              <T pesha="shumeTrashe" madhesia={34} maxFontSizeMultiplier={1.2} accessibilityLabel={`Nota ${raporti.nota} nga 100`}>
                {raporti.nota}
              </T>
              <T zbehur madhesia={15} style={styles.flex}>
                /100 · nota e intervistës
              </T>
              <ShpjegimiINumrit lloji="intervista" />
            </View>
            <T madhesia={15} style={styles.rreshtat}>
              {raporti.permbledhja}
            </T>
            <T zbehur madhesia={12}>
              Vlerësim praktik nga AI-ja, jo parashikim punësimi.
            </T>
            <RaportoAI burimi="raporti" objektId={info.id} pjesa="Përmbledhja e raportit" teksti={raporti.permbledhja} />
          </Karta>

          {/* 3 · Çdo përgjigje: rreshta të mbyllur (pyetja), që hapen me prekje (bordi 15). Pa "mur teksti". */}
          <T pesha="trashe" madhesia={18} style={styles.seksioni}>
            Përgjigjet · {raporti.pergjigjet.length}
          </T>
          <Karta style={styles.listaEPergjigjeve}>
            {raporti.pergjigjet.map((p, i) => (
              <RreshtiIPergjigjes
                key={p.nr}
                intervistaId={info.id}
                pergjigja={p}
                ePerdoruesit={pergjigjet.get(p.nr) ?? null}
                iFundit={i === raporti.pergjigjet.length - 1}
              />
            ))}
          </Karta>

          {/* 3b · Si e përballove presionin (vetëm kur intervistuesi të sfidoi ose të provokoi) */}
          {raporti.presioni && Array.isArray(raporti.presioni.momentet) && raporti.presioni.momentet.length > 0 && (
            <>
              <T pesha="trashe" madhesia={18} style={styles.seksioni}>
                Si e përballove presionin
              </T>
              <Karta style={styles.karta}>
                {raporti.presioni.permbledhja ? (
                  <T madhesia={14.5} style={styles.rreshtat}>
                    {raporti.presioni.permbledhja}
                  </T>
                ) : null}
                {raporti.presioni.momentet.map((m) => (
                  <View key={`p${m.nr}`} style={styles.mungon}>
                    <View style={styles.rresht}>
                      <T pesha="gjysme" madhesia={14}>
                        Pyetja {m.nr}
                      </T>
                      <Chip teksti={m.qasja === "sfide" ? "Sfidë" : "Provokim"} />
                    </View>
                    <T zbehur madhesia={13.5} style={styles.rreshtat}>
                      {m.si_u_pergjigj}
                    </T>
                  </View>
                ))}
                {raporti.presioni.keshilla ? (
                  <View style={[styles.shembulli, { backgroundColor: t.karta2 }]}>
                    <T pesha="trashe" madhesia={12.5} zbehur>
                      Këshillë
                    </T>
                    <T madhesia={14.5} style={styles.rreshtat}>
                      {raporti.presioni.keshilla}
                    </T>
                  </View>
                ) : null}
              </Karta>
            </>
          )}

          {/* 4 · Çka mungon */}
          {g.mungon.length > 0 && (
            <>
              <T pesha="trashe" madhesia={18} style={styles.seksioni}>
                Çka të mungon për këtë punë
              </T>
              <Karta style={styles.karta}>
                {g.mungon.slice(0, 4).map((m, i) => (
                  <View key={`m${i}`} style={styles.mungon}>
                    <T pesha="gjysme" madhesia={14.5}>
                      {m.aftesia}
                    </T>
                    <T zbehur madhesia={13.5} style={styles.rreshtat}>
                      {m.si}
                    </T>
                  </View>
                ))}
              </Karta>
            </>
          )}

          {/* 5 · Tri hapat */}
          {raporti.tri_hapat_e_radhes.length > 0 && (
            <>
              <T pesha="trashe" madhesia={18} style={styles.seksioni}>
                Hapat e radhës
              </T>
              <Karta style={styles.karta}>
                {raporti.tri_hapat_e_radhes.map((h, i) => (
                  <View key={`h${i}`} style={styles.hapi}>
                    <View style={[styles.numri, { backgroundColor: t.theksiButë }]}>
                      <T pesha="trashe" madhesia={13} ngjyra={t.theksiTekst}>
                        {i + 1}
                      </T>
                    </View>
                    <T madhesia={14.5} style={[styles.flex, styles.rreshtat]}>
                      {h}
                    </T>
                  </View>
                ))}
              </Karta>
            </>
          )}
          </>
        }
      />

      {/* Bordi 15: "Mëso çka të mungon" (kryesori kur ka mungesa) · "Praktiko përsëri". */}
      <View style={styles.butonat}>
        {g.mungon.length > 0 && (
          <Butoni teksti="Mëso çka të mungon" onPress={() => router.push(rrugaMesoMe({ puna: raporti.puna.id }))} />
        )}
        <Butoni
          teksti="Praktiko përsëri"
          lloji={g.mungon.length > 0 ? "dytesor" : "kryesor"}
          pershkrimi="Intervistë e re për të njëjtën punë"
          onPress={() =>
            router.replace({ pathname: "/intervista", params: { puna: raporti.puna.id, gjuha: raporti.gjuha } })
          }
        />
        <Butoni
          teksti="Kthehu te puna"
          lloji="dytesor"
          onPress={() => router.replace({ pathname: "/pune/[id]", params: { id: raporti.puna.id } })}
        />
      </View>
    </Faqja>
  );
}

type Pergjigja = Raporti["pergjigjet"][number];

/** Një pyetje: e mbyllur tregon pyetjen; e hapur, përgjigjen tënde, "Mirë", "Përmirëso" dhe shembullin. */
function RreshtiIPergjigjes({
  intervistaId,
  pergjigja: p,
  ePerdoruesit,
  iFundit,
}: {
  intervistaId: string;
  pergjigja: Pergjigja;
  ePerdoruesit: string | null;
  iFundit: boolean;
}) {
  const t = useTema();
  const qetesi = useReducedMotion();
  const [hapur, setHapur] = useState(false);
  return (
    <View style={!iFundit && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.vija }}>
      <Prekshme
        accessibilityRole="button"
        accessibilityState={{ expanded: hapur }}
        accessibilityLabel={`Pyetja ${p.nr}${p.lloji === "vazhdim" ? ", vazhduese" : ""}: ${p.pyetja}`}
        accessibilityHint={hapur ? "Mbyll vlerësimin" : "Hap vlerësimin për këtë përgjigje"}
        onPress={() => {
          prekja.zgjedhje();
          setHapur((v) => !v);
        }}
        style={styles.pyetjaRresht}
      >
        <View style={styles.flex}>
          <View style={styles.rresht}>
            <T pesha="trashe" madhesia={14.5}>
              Pyetja {p.nr}
            </T>
            {p.lloji === "vazhdim" && <Chip teksti="Vazhduese" />}
          </View>
          <T zbehur madhesia={13.5} numberOfLines={hapur ? undefined : 2} style={styles.rreshtat}>
            {p.pyetja}
          </T>
        </View>
        <View style={{ transform: [{ rotate: hapur ? "90deg" : "0deg" }] }}>
          <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
        </View>
      </Prekshme>
      {hapur && (
        <Animated.View entering={qetesi ? undefined : FadeIn.duration(KOHA.mesme)} style={styles.pergjigjaEHapur}>
          {ePerdoruesit ? (
            <View style={[styles.ePerdoruesit, { borderLeftColor: t.vija }]}>
              <T zbehur madhesia={13} accessibilityLabel={`Përgjigjja jote: ${ePerdoruesit}`}>
                {ePerdoruesit}
              </T>
            </View>
          ) : null}
          <Pika ngjyra={t.ok} etiketa="Mirë" teksti={p.cka_ishte_mire} />
          <Pika ngjyra={t.theksi} etiketa="Përmirëso" teksti={p.cka_te_permiresosh} />
          {p.shembull_me_i_mire !== "—" && (
            <View style={[styles.shembulli, { backgroundColor: t.karta2 }]}>
              <T pesha="trashe" madhesia={12.5} zbehur>
                Shembull më i mirë
              </T>
              <T madhesia={14.5} style={styles.rreshtat}>
                “{p.shembull_me_i_mire}”
              </T>
            </View>
          )}
          <RaportoAI
            etiketa="Raporto këtë vlerësim"
            burimi="raporti"
            objektId={intervistaId}
            pjesa={`Pyetja ${p.nr} · vlerësimi`}
            teksti={[`Mirë: ${p.cka_ishte_mire}`, `Përmirëso: ${p.cka_te_permiresosh}`, p.shembull_me_i_mire !== "—" ? `Shembull: ${p.shembull_me_i_mire}` : ""].filter(Boolean).join("\n")}
          />
        </Animated.View>
      )}
    </View>
  );
}

function Pika({ ngjyra, etiketa, teksti }: { ngjyra: string; etiketa: string; teksti: string }) {
  return (
    <View style={styles.pikaRresht} accessible accessibilityLabel={`${etiketa}: ${teksti}`}>
      <View style={[styles.pika, { backgroundColor: ngjyra }]} />
      <T madhesia={14} style={[styles.flex, styles.rreshtat]}>
        <T pesha="trashe" madhesia={14}>
          {etiketa}:{" "}
        </T>
        {teksti}
      </T>
    </View>
  );
}

/** Ekrani 26: gjatë pritjes skeleti ka formën e rezultateve, që asgjë të mos kërcejë kur vijnë. */
function PoPergatitet({ pret, children }: { pret: boolean; children?: ReactNode }) {
  return (
    <Faqja>
      {children}
      <View accessibilityLiveRegion="polite" style={styles.pritja}>
        <T pesha="trashe" madhesia={22}>
          {pret ? "Po i përgatis rezultatet" : "Po hapen rezultatet"}
        </T>
        {pret && (
          <T zbehur madhesia={14.5} style={styles.rreshtat}>
            AI-ja po i lexon përgjigjet e tua edhe një herë. Zakonisht 10–30 sekonda.
          </T>
        )}
      </View>
      <Pulsi>
        <View style={styles.skeleti} accessibilityLabel="Po ngarkohen rezultatet">
          <Karta style={styles.karta}>
            <Vije gjeresia="45%" lartesia={13} />
            <Vije gjeresia={120} lartesia={36} rrezja={10} />
            <Vije gjeresia="100%" lartesia={6} rrezja={3} />
          </Karta>
          <Karta style={styles.karta}>
            <Vije gjeresia="30%" lartesia={28} rrezja={8} />
            <Vije gjeresia="90%" lartesia={13} />
            <Vije gjeresia="70%" lartesia={13} />
          </Karta>
        </View>
      </Pulsi>
    </Faqja>
  );
}

/** Gjuha e trupit nga kamera: numrat vijnë nga kornizat e vërteta gjatë përgjigjeve; pa matje të mjaftueshme s'tregohet. */
/**
 * Skedat e rezultateve (bordi 15). Pa matje të kamerës s'ka skeda: vetëm përgjigjet. Me matje: "Përgjigjet · Gjuha e trupit".
 */
function SkedatERezultateve({ intervistaId, pergjigjet }: { intervistaId: string; pergjigjet: ReactNode }) {
  const t = useTema();
  const [v, setV] = useState<VleresimiIKameres | null>(null);
  const [skeda, setSkeda] = useState(0);
  useEffect(() => {
    let aktiv = true;
    lexoStatistiken(intervistaId).then((s) => {
      if (aktiv) setV(vleresoKameren(s));
    });
    return () => {
      aktiv = false;
    };
  }, [intervistaId]);
  if (!v) return <>{pergjigjet}</>;
  return (
    <>
      <SegmentedControl
        values={["Përgjigjet", "Gjuha e trupit"]}
        selectedIndex={skeda}
        onChange={(e) => {
          prekja.zgjedhje();
          setSkeda(e.nativeEvent.selectedSegmentIndex);
        }}
        appearance={t.errët ? "dark" : "light"}
        tintColor={ngjyraESegmentit(t)}
        accessibilityLabel="Rezultatet: përgjigjet ose gjuha e trupit"
      />
      {skeda === 0 ? pergjigjet : <KartaEKameres v={v} />}
    </>
  );
}

function KartaEKameres({ v }: { v: VleresimiIKameres }) {
  return (
    <Karta style={styles.karta}>
      <T pesha="trashe" madhesia={14} zbehur>
        Vëmendja te kamera · vlerësim i përafërt
      </T>
      <View style={styles.rresht} accessible accessibilityLabel={`Vlerësim i përafërt: rreth ${v.sy} për qind e kohës shikoje kamerën`}>
        <T pesha="shumeTrashe" madhesia={30} maxFontSizeMultiplier={1.2}>
          ≈ {v.sy}%
        </T>
        <T zbehur madhesia={14} style={styles.flex}>
          e kohës me fytyrë të dukshme shikoje kamerën
        </T>
      </View>
      <Progresi vlera={v.sy / 100} />
      <T zbehur madhesia={13.5}>
        Fytyra ishte e dukshme {v.fytyra}% e kohës gjatë përgjigjeve.
      </T>
      {v.keshilla.map((k) => (
        <T key={k} madhesia={14.5} style={styles.rreshtat}>
          {k}
        </T>
      ))}
      <T zbehur madhesia={12}>
        Vlerësim i përafërt nga kamera e telefonit (drejtimi i syve), vetëm gjatë përgjigjeve të tua; llogaritur në telefon. Nuk
        është gjykim, nuk hyn te nota, dhe asnjë imazh s&apos;u ruajt.
      </T>
    </Karta>
  );
}

function formatoDaten(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("sq-AL", { day: "numeric", month: "short" });
}

const styles = StyleSheet.create({
  gatiRresht: { flexDirection: "row", alignItems: "center", gap: 12 },
  ngaTe: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  lista: { gap: 6, marginBottom: 6 },
  listaRresht: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  flex: { flex: 1 },
  karta: { gap: 10 },
  rresht: { flexDirection: "row", alignItems: "center", gap: 8 },
  rreshtiINumrave: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  unaza: { alignItems: "center", gap: 8 },
  ndihmaEUnazes: { position: "absolute", right: 0, top: 0, zIndex: 1 },
  qendroj: { textAlign: "center" },
  rreshtat: { lineHeight: 20 },
  seksioni: { marginTop: 10 },
  ePerdoruesit: { borderLeftWidth: 3, paddingLeft: 10 },
  pikaRresht: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  pika: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  shembulli: { borderRadius: 14, padding: 12, gap: 4 },
  mungon: { gap: 2 },
  hapi: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  numri: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  butonat: { gap: 10, marginTop: 14 },
  listaEPergjigjeve: { paddingVertical: 0, paddingHorizontal: 16 },
  pyetjaRresht: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, minHeight: 56 },
  pergjigjaEHapur: { gap: 10, paddingBottom: 16 },
  pritja: { gap: 6, marginBottom: 6 },
  skeleti: { gap: 12 },
});
