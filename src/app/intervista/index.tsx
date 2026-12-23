import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { CkaNdodh, PunaEZgjedhur, ZgjedhjaEIntervistuesit } from "@/components/intervista/ParaNisjes";
import { ZgjedhjaMeKarta } from "@/components/intervista/ZgjedhjaMeKarta";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import ShiritiPaInternet from "@/components/ShiritiPaInternet";
import { Pulsi, Vije } from "@/components/Skeleti";
import { Faqja, IKONAT, Karta, T, Titulli } from "@/components/ui";
import { ngjyraESegmentit } from "@/components/ngjyratESistemit";
import { gatishmeriaPerPune } from "@/lib/gati";
import { ckaNdodh, minutatERreth } from "@/lib/intervista/heroi";
import { lexoIntervistenEPambaruar, nisIntervisten } from "@/lib/intervista/klienti";
import type { IntervistaEPambaruar } from "@/lib/intervista/vazhdimi";
import {
  GJATESITE,
  GJUHET_E_INTERVISTES,
  EMRAT_E_GJUHEVE,
  gjuhaEIntervistes,
  PAMJA_E_INTERVISTUESIT,
  type Gjatesia,
  type Gjuha,
} from "@/lib/intervista/tipet";
import { useIntervistuesiIZgjedhur } from "@/lib/intervista/intervistuesi";
import { renditOpsionet } from "@/lib/intervista/renditja-e-opsioneve";
import { mbeshtetetZeri } from "@/lib/intervista/useRegjistruesi";
import { Butoni, KartaEGabimit } from "@/lib/intervista/ui";
import { useDridhja } from "@/lib/levizja";
import { prekja } from "@/lib/prekja";
import { paInternet, tekstiIPlote } from "@/lib/mesazhet";
import { KOHA_E_LEXIMIT, meKohe, pamjaEGabimit, useRrjeti } from "@/lib/rrjeti";
import { gjePunen, listoPunet } from "@/lib/punet";
import { listoTeRuajturatMePune } from "@/lib/ruajtura";
import { useSesioni } from "@/lib/sesioni";
import { perputhja } from "@/lib/filtri-punet";
import { EMRAT_E_KATEGORIVE, kategoriaEPunes } from "@/lib/kategorite";
import { useProfiliDetajet } from "@/lib/profili-detajet";
import { kontekstiNgaProfili } from "@/lib/profili-kontekst";
import { eshteAferMeje } from "@/lib/qytetet";
import { SHKALLA_TEKSTIT, hijaEKartes, useTema } from "@/lib/tema";

// Para nisjes (bordi 34, përzierja finale 30.11): intervistuesi, puna, gjatësia, Shkruaj · Fol dhe "Çka ndodh".
// Parametrat: ?puna=<id>&gjuha=sq|en|de (Stërvitja dhe detajet e punës e hapin me to). Fol = avatari me zë
// (docs/zeri-ne-app.md); në web vetëm Shkruaj.
// Kur puna e zgjedhur ka një intervistë të pambaruar (vazhdimi.ts), butoni bëhet dy zgjedhje (bordi 34b):
// "Vazhdo intervistën e fundit" (ekrani i intervistës vazhdon te pyetja pa përgjigje) ose "Fillo një të re".

type Opsioni = { id: string; titulli: string; kompania: string; qyteti: string; eRuajtur: boolean };

const GJATESITE_RENDI: Gjatesia[] = ["shkurter", "plote"];
type Menyra = "shkruaj" | "fol";
const MENYRAT: Menyra[] = ["shkruaj", "fol"];
const EMRAT_E_MENYRAVE: Record<Menyra, string> = { shkruaj: "Shkruaj", fol: "Fol" };
const IKONAT_E_MENYRAVE: Record<Menyra, { ios: string; android: string }> = {
  shkruaj: { ios: "keyboard", android: "keyboard" },
  fol: IKONAT.mikrofoni,
};
const IKONAT_E_GJATESISE: Record<Gjatesia, { ios: string; android: string }> = {
  shkurter: { ios: "bolt.fill", android: "bolt" },
  plote: { ios: "list.bullet", android: "format_list_bulleted" },
};
// Sa punë të reja lexohen si kandidate; renditja sipas profilit i nxjerr më të përshtatshmet lart (Flutura, 30.11:
// mori "Viva Fresh" në vend të IT-së, sepse lista ishin thjesht 8 punët më të reja).
const SA_TE_REJA = 60;
const PERPUTHJA = {
  kategoria: (p: { titulli: string }) => kategoriaEPunes(p.titulli),
  emriIKategorise: (k: keyof typeof EMRAT_E_KATEGORIVE) => EMRAT_E_KATEGORIVE[k],
  neQytet: eshteAferMeje,
};

/** Të ruajturat (⭐) të parat, pastaj punët më të reja; puna nga parametri del e para edhe nëse s'është te lista. */
async function lexoOpsionet(punaNgaParametri: string | undefined): Promise<Opsioni[]> {
  const [teRuajturat, teRejat] = await Promise.all([listoTeRuajturatMePune(), listoPunet()]);
  const lista: Opsioni[] = teRuajturat.map((p) => ({
    id: p.puna_id,
    titulli: p.titulli,
    kompania: p.kompania,
    qyteti: p.qyteti,
    eRuajtur: true,
  }));
  const teNjohura = new Set(lista.map((o) => o.id));
  for (const p of teRejat) {
    if (lista.length >= teRuajturat.length + SA_TE_REJA) break;
    if (teNjohura.has(p.id)) continue;
    lista.push({ id: p.id, titulli: p.titulli, kompania: p.kompania, qyteti: p.qyteti, eRuajtur: false });
    teNjohura.add(p.id);
  }
  if (punaNgaParametri && !teNjohura.has(punaNgaParametri)) {
    const p = await gjePunen(punaNgaParametri);
    if (p) lista.unshift({ id: p.id, titulli: p.titulli, kompania: p.kompania, qyteti: p.qyteti, eRuajtur: false });
  }
  return lista;
}

export default function ZgjidhIntervisten() {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const { profili, sesioni } = useSesioni();
  const { stili: stiliIButonit, dridhu } = useDridhja();
  const params = useLocalSearchParams<{ puna?: string; gjuha?: string }>();

  const [opsionet, setOpsionet] = useState<Opsioni[] | null>(null);
  const [gabimiListes, setGabimiListes] = useState<string | null>(null);
  const [punaId, setPunaId] = useState<string | null>(params.puna ?? null);
  const [gjuha, setGjuha] = useState<Gjuha>(
    gjuhaEIntervistes(params.gjuha, profili?.gjuha),
  );
  const [gjatesia, setGjatesia] = useState<Gjatesia>("shkurter");
  // Shkruaj si parazgjedhje: Fol varet nga zëri në server (Groq + Gemini) dhe nga leja e mikrofonit.
  const [menyra, setMenyra] = useState<Menyra>("shkruaj");
  const { intervistuesi, zgjidh: zgjidhIntervistuesin } = useIntervistuesiIZgjedhur();
  const emriIntervistuesit = PAMJA_E_INTERVISTUESIT[intervistuesi].emri;
  const [duke_nisur, setDukeNisur] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);

  const [rilexo, setRilexo] = useState(0);
  // Interneti u kthye pas një leximi të dështuar: lista e punëve rilexohet vetë.
  const { kaInternet } = useRrjeti(() => {
    if (gabimiListes) {
      setGabimiListes(null);
      setRilexo((n) => n + 1);
    }
  });
  useEffect(() => {
    let aktiv = true;
    meKohe(lexoOpsionet(params.puna), KOHA_E_LEXIMIT)
      .then((lista) => {
        if (!aktiv) return;
        setGabimiListes(null);
        setOpsionet(lista);
      })
      .catch((e: unknown) => {
        if (aktiv) setGabimiListes(e instanceof Error ? e.message : "Punët s'u lexuan. Provo përsëri.");
      });
    return () => {
      aktiv = false;
    };
  }, [params.puna, rilexo]);

  // Pa punë nga parametri dhe pa zgjedhje: e para e ruajtur, përndryshe ajo që i përshtatet më shumë profilit
  // (profili-kontekst.ts: fusha, vendi, lloji). Pa asnjërën: asgjë e zgjedhur, si më parë.
  const { profili: detajet } = useProfiliDetajet(sesioni?.user.id ?? null);
  const parazgjedhja = useMemo(() => {
    if (!opsionet?.length) return null;
    const eRuajtur = opsionet.find((o) => o.eRuajtur);
    if (eRuajtur) return eRuajtur.id;
    const k = kontekstiNgaProfili(detajet);
    if (!k || k.bosh) return null;
    let mE: { id: string; pike: number } | null = null;
    for (const o of opsionet) {
      const { pike } = perputhja({ id: o.id, titulli: o.titulli, qyteti: o.qyteti, burimi: "portal", private: false }, k, PERPUTHJA);
      if (pike > 0 && (!mE || pike > mE.pike)) mE = { id: o.id, pike };
    }
    return mE?.id ?? null;
  }, [opsionet, detajet]);
  const zgjedhuraId = punaId ?? parazgjedhja;
  const puna = opsionet?.find((o) => o.id === zgjedhuraId) ?? null;
  // Lista e shkurtër: e zgjedhura e para, pastaj deri në 3 gjithsej; opsionet poshtë (gjuha, gjatësia) mbeten afër (QA).
  const [teGjitha, setTeGjitha] = useState(false);
  // Puna e zgjedhur del si një kartë; lista hapet me "Ndrysho" (ose vetë, kur s'ka asnjë të zgjedhur).
  const [ndryshoPunen, setNdryshoPunen] = useState(false);
  // Gatishmëria e fundit e çdo pune (pa AI): "62% gati" te karta dhe te "Çka ndodh". Pa lexim: s'del asnjë numër.
  const [gatishmeria, setGatishmeria] = useState<Map<string, number>>(new Map());
  useEffect(() => {
    let aktiv = true;
    meKohe(gatishmeriaPerPune(), KOHA_E_LEXIMIT)
      .then((m) => aktiv && setGatishmeria(m))
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, []);
  const [gabimiIPunes, setGabimiIPunes] = useState(false);
  // Renditja e qëndrueshme (renditja-e-opsioneve.ts): lart vetëm puna me të cilën u hap ekrani, jo ajo e prekur tani.
  const lart = params.puna ?? parazgjedhja;
  const renditura = useMemo(() => {
    if (opsionet === null) return [];
    const k = kontekstiNgaProfili(detajet);
    const kryesorja = detajet?.fushat[0] ?? null; // fusha kryesore (interesat: 1 + 2)
    const piket = new Map(
      opsionet.map((o) => [
        o.id,
        k && !k.bosh
          ? perputhja({ id: o.id, titulli: o.titulli, qyteti: o.qyteti, burimi: "portal", private: false }, k, PERPUTHJA).pike
          : 0,
      ]),
    );
    return renditOpsionet(
      opsionet,
      lart,
      (o) => piket.get(o.id) ?? 0,
      (o) => kategoriaEPunes(o.titulli) === kryesorja,
    );
  }, [opsionet, detajet, lart]);
  const teDukshmet = teGjitha ? renditura : renditura.slice(0, LIMITI_I_LISTES);

  // Intervista e pambaruar për punën e zgjedhur; leximi dështoi ose s'ka = nis si zakonisht.
  const punaEZgjedhur = puna?.id ?? null;
  // Përgjigjja mbahet me punën që e kërkoi: kur ndërrohet puna, e vjetra s'shfaqet as për një çast.
  const [vazhdimi, setVazhdimi] = useState<{ punaId: string; v: IntervistaEPambaruar | null } | null>(null);
  const ePambaruar = vazhdimi && vazhdimi.punaId === punaEZgjedhur ? vazhdimi.v : null;
  useEffect(() => {
    if (!punaEZgjedhur) return;
    let aktiv = true;
    lexoIntervistenEPambaruar(punaEZgjedhur)
      .then((v) => {
        if (aktiv) setVazhdimi({ punaId: punaEZgjedhur, v });
      })
      .catch(() => {});
    return () => {
      aktiv = false;
    };
  }, [punaEZgjedhur]);

  function vazhdo() {
    if (!ePambaruar) return;
    prekja.zgjedhje();
    router.replace({ pathname: "/intervista/[id]", params: { id: ePambaruar.id, menyra } });
  }

  async function nis(eRe = false) {
    if (!puna) {
      prekja.gabim();
      dridhu();
      setGabimiIPunes(true); // mesazhi del poshtë listës së punëve, aty ku duhet zgjedhur (QA B9)
      return;
    }
    if (!kaInternet) {
      // Zgjedhjet (puna, gjuha, intervistuesi) mbeten: "Fillo" provohet kur të lidhesh.
      prekja.gabim();
      dridhu();
      setGabimi(tekstiIPlote(paInternet("zgjedhjet e tua mbeten aty", false)));
      return;
    }
    setGabimi(null);
    setDukeNisur(true);
    try {
      const n = await nisIntervisten({ punaId: puna.id, gjuha, gjatesia, intervistuesi, eRe });
      if (n.rifilluar) njofto("Vazhdon intervistën që kishe nisur", "info");
      router.replace({ pathname: "/intervista/[id]", params: { id: n.intervista.id, menyra } });
    } catch (e) {
      prekja.gabim();
      dridhu();
      setGabimi(e instanceof Error ? e.message : "Intervista s'u nis. Provo përsëri.");
      setDukeNisur(false);
    }
  }

  const listaEPuneve =
    opsionet === null ? (
      gabimiListes ? (
        <KartaEGabimit
          titulli={pamjaEGabimit(gabimiListes, "Punët s'u lexuan", "s'kemi ende punë për t'i shfaqur").titulli}
          mesazhi={pamjaEGabimit(gabimiListes, "Punët s'u lexuan", "s'kemi ende punë për t'i shfaqur").teksti}
          riprovo={() => {
            setGabimiListes(null);
            setRilexo((n) => n + 1);
          }}
        />
      ) : (
        <Karta style={styles.listaKarta}>
          <Pulsi>
            <View style={styles.skeleti} accessibilityLabel="Po ngarkohen punët">
              {[0, 1, 2].map((i) => (
                <View key={i} style={styles.skeletiRresht}>
                  <Vije gjeresia="70%" lartesia={15} />
                  <Vije gjeresia="45%" lartesia={12} />
                </View>
              ))}
            </View>
          </Pulsi>
        </Karta>
      )
    ) : opsionet.length === 0 ? (
      <Karta style={styles.bosh}>
        <T pesha="trashe" madhesia={15.5}>
          S&apos;ka ende punë
        </T>
        <T zbehur madhesia={14}>
          Ruaj me ⭐ një punë te &quot;Punët&quot; dhe kthehu këtu për ta praktikuar intervistën për të.
        </T>
      </Karta>
    ) : (
      <View style={styles.opsionet}>
        {teDukshmet.map((o) => {
          const zgjedhur = o.id === zgjedhuraId;
          return (
            <Prekshme
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: zgjedhur }}
              accessibilityLabel={`${o.titulli}, ${o.kompania}, ${o.qyteti}${o.eRuajtur ? ", e ruajtur" : ""}`}
              onPress={() => {
                prekja.zgjedhje();
                setGabimi(null);
                setGabimiIPunes(false);
                setPunaId(o.id);
                setNdryshoPunen(false);
              }}
              style={[
                styles.opsioni,
                { backgroundColor: t.karta, borderColor: zgjedhur ? t.teksti : "transparent" },
                !zgjedhur && { boxShadow: hijaEKartes(t) },
              ]}
            >
              <View style={styles.flex}>
                <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} numberOfLines={2}>
                  {o.titulli}
                </T>
                <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                  {o.kompania} · {o.qyteti}
                  {o.eRuajtur ? " · e ruajtur" : ""}
                </T>
              </View>
              <View style={[styles.radio, { borderColor: zgjedhur ? t.teksti : t.vija }]}>
                {zgjedhur && <View style={[styles.radioPika, { backgroundColor: t.teksti }]} />}
              </View>
            </Prekshme>
          );
        })}
      </View>
    );

  const perqindja = puna ? (gatishmeria.get(puna.id) ?? null) : null;

  // Fundi i ngulur: një veprim kryesor. Me intervistë të pambaruar, dy zgjedhjet e 34b zënë vendin e butonit.
  const fundi = (
    <>
      {gabimi && (
        <T madhesia={14} ngjyra={t.keq} accessibilityRole="alert" style={styles.gabimi}>
          {gabimi}
        </T>
      )}
      <Animated.View style={stiliIButonit}>
        {ePambaruar && puna ? (
          <Karta style={styles.vazhdimi}>
            <View accessible accessibilityRole="text" style={styles.vazhdimiTeksti}>
              <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body}>
                Ke një intervistë të pambaruar për këtë punë
              </T>
              <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
                {pershkrimiIVazhdimit(ePambaruar)}
              </T>
            </View>
            <Butoni
              teksti="Vazhdo intervistën e fundit"
              ikona={IKONAT.mikrofoni}
              pershkrimi={`Vazhdon te pyetja ${ePambaruar.pyetjaNr}; përgjigjet e mëparshme mbeten`}
              joaktiv={duke_nisur}
              onPress={vazhdo}
            />
            <Butoni
              lloji="dytesor"
              teksti={duke_nisur ? "Po niset…" : "Fillo një të re"}
              duke_punuar={duke_nisur}
              pershkrimi={`Nis nga pyetja 1, ${menyra === "fol" ? "me zë" : "me shkrim"}, në ${EMRAT_E_GJUHEVE[gjuha]}, me ${emriIntervistuesit}`}
              onPress={() => nis(true)}
            />
          </Karta>
        ) : (
          <Butoni
            teksti={duke_nisur ? "Po niset…" : "Nis intervistën"}
            ikona={IKONAT.mikrofoni}
            duke_punuar={duke_nisur}
            joaktiv={opsionet === null}
            pershkrimi={
              puna
                ? `Intervistë ${menyra === "fol" ? "me zë" : "me shkrim"} për ${puna.titulli} në ${EMRAT_E_GJUHEVE[gjuha]}, me ${emriIntervistuesit}`
                : "Zgjidh më parë një punë"
            }
            onPress={() => nis()}
          />
        )}
      </Animated.View>
      {!ePambaruar && (
        <T zbehur madhesia={SHKALLA_TEKSTIT.caption} style={styles.kufiri}>
          Deri në 3 intervista të reja në ditë dhe 30 minuta zë.
        </T>
      )}
    </>
  );

  return (
    <Faqja fundi={fundi}>
      {opsionet !== null && <ShiritiPaInternet teksti={paInternet("po t'i shfaqim punët që i pe herën e fundit").cfare} />}
      <Titulli>Intervista</Titulli>

      <ZgjedhjaEIntervistuesit vlera={intervistuesi} onZgjidh={zgjidhIntervistuesin} />

      {puna && !ndryshoPunen ? (
        <PunaEZgjedhur
          titulli={puna.titulli}
          nentitulli={`${puna.kompania} · ${perqindja === null ? puna.qyteti : `${perqindja}% gati`}`}
          onNdrysho={() => setNdryshoPunen(true)}
        />
      ) : (
        <>
          <T pesha="trashe" madhesia={17} accessibilityRole="header">
            Për cilën punë?
          </T>
          {listaEPuneve}
          {opsionet !== null && !teGjitha && opsionet.length > LIMITI_I_LISTES && (
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel={`Shiko të gjitha punët, ${opsionet.length}`}
              onPress={() => {
                prekja.zgjedhje();
                setTeGjitha(true);
              }}
              style={styles.teGjitha}
            >
              <T pesha="gjysme" madhesia={14}>
                Shiko të gjitha ({opsionet.length})
              </T>
            </Prekshme>
          )}
        </>
      )}
      {gabimiIPunes && (
        <T madhesia={14} ngjyra={t.keq} accessibilityRole="alert">
          Zgjidh një punë për intervistën.
        </T>
      )}

      <ZgjedhjaMeKarta
        titulli="Sa e gjatë?"
        mundesite={GJATESITE_RENDI.map((g) => ({
          vlera: g,
          emri: GJATESITE[g].emri,
          pershkrimi: `${GJATESITE[g].min}–${GJATESITE[g].max} pyetje · rreth ${minutatERreth(GJATESITE[g].max)} min`,
          ikona: IKONAT_E_GJATESISE[g],
        }))}
        vlera={gjatesia}
        onZgjidh={setGjatesia}
      />

      {/* Me një gjuhë të vetme (VETEM_ANGLISHT te tipet.ts) s'ka kontroll: gjuha thuhet te "Çka ndodh". */}
      {GJUHET_E_INTERVISTES.length > 1 && (
        <SegmentedControl
          values={GJUHET_E_INTERVISTES.map((g) => EMRAT_E_GJUHEVE[g])}
          selectedIndex={GJUHET_E_INTERVISTES.indexOf(gjuha)}
          onChange={(e) => {
            const g = GJUHET_E_INTERVISTES[e.nativeEvent.selectedSegmentIndex];
            if (g) {
              prekja.zgjedhje();
              setGjuha(g);
            }
          }}
          appearance={t.errët ? "dark" : "light"}
          tintColor={ngjyraESegmentit(t)}
          accessibilityLabel="Gjuha e intervistës"
        />
      )}

      {mbeshtetetZeri ? (
        <>
          <ZgjedhjaMeKarta
            titulli="Si përgjigjesh?"
            mundesite={MENYRAT.map((m) => ({
              vlera: m,
              emri: EMRAT_E_MENYRAVE[m],
              pershkrimi: m === "fol" ? `Me zë, me ${emriIntervistuesit}` : "Me shkrim, si në chat",
              ikona: IKONAT_E_MENYRAVE[m],
            }))}
            vlera={menyra}
            onZgjidh={setMenyra}
          />
          <T zbehur madhesia={12.5}>
            {menyra === "fol"
              ? "Mikrofoni hapet vetëm kur e prek; zëri kthehet në tekst dhe s'ruhet."
              : "Pyetjet dhe përgjigjet me shkrim, si në chat. Mund të kalosh te Fol gjatë intervistës."}
          </T>
        </>
      ) : (
        <T zbehur madhesia={13}>Në shfletues intervista është me shkrim. Me zë dhe avatar, hape në telefon.</T>
      )}

      {!ePambaruar && (
        <>
          <T pesha="trashe" madhesia={17} accessibilityRole="header">
            Çka ndodh
          </T>
          <CkaNdodh
            hapat={ckaNdodh({
              min: GJATESITE[gjatesia].min,
              max: GJATESITE[gjatesia].max,
              gjuha,
              perqindja,
              meZe: mbeshtetetZeri,
            })}
          />
        </>
      )}
    </Faqja>
  );
}

const LIMITI_I_LISTES = 3;

/** "2 përgjigje deri tani · vazhdon te pyetja 3 · English · E shkurtër" */
function pershkrimiIVazhdimit(v: IntervistaEPambaruar): string {
  const gjuha = (EMRAT_E_GJUHEVE as Record<string, string>)[v.gjuha] ?? v.gjuha;
  const gjatesia = (GJATESITE as Record<string, { emri: string }>)[v.gjatesia]?.emri ?? v.gjatesia;
  return `${v.pergjigjur} përgjigje deri tani · vazhdon te pyetja ${v.pyetjaNr} · ${gjuha} · ${gjatesia}`;
}

const styles = StyleSheet.create({
  opsionet: { gap: 10 },
  opsioni: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, borderWidth: 2, paddingVertical: 12, paddingHorizontal: 14, minHeight: 60 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  radioPika: { width: 10, height: 10, borderRadius: 5 },
  teGjitha: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  flex: { flex: 1 },
  listaKarta: { padding: 0, overflow: "hidden" },
  skeleti: { padding: 16, gap: 18 },
  skeletiRresht: { gap: 8 },
  bosh: { gap: 6 },
  gabimi: { textAlign: "center" },
  kufiri: { textAlign: "center" },
  vazhdimi: { gap: 12 },
  vazhdimiTeksti: { gap: 4 },
});
