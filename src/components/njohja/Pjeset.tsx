// Pjesët e "Na trego për veten": të njëjtat redaktues për Njohjen (hap pas hapi) dhe "Ndrysho profilin" (të gjitha
// bashkë). Çdo redaktues merr profilin dhe `ndrysho(pjesa)`; gabimet vijnë nga gabimetEProfilit (profili-detajet-logjika.ts).
import { useState } from "react";
import { Modal, Platform, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";

import { Fusha, Udhezimi } from "@/components/Forma";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { celes, kerko, normalizoAftesine, sugjerimet } from "@/data/aftesite";
import { EMRAT_E_KATEGORIVE, KATEGORITE, type Kategoria } from "@/lib/kategorite";
import { useGjuha } from "@/i18n";
import { prekja } from "@/lib/prekja";
import {
  BREZAT_E_GJUHES,
  breziINivelit,
  emriINivelit,
  GJUHET_PER_ZGJEDHJE,
  KUFIJTE,
  LLOJET,
  NIVELET,
  PIKAT_E_FORTA,
  PRIORITETET,
  type GjuhaEProfilit,
  type NiveliIGjuhes,
  type ProfiliDetajet,
} from "@/lib/profili-detajet";
import { useTema } from "@/lib/tema";

export type Gabimet = Partial<Record<string, string>>;
export type Redaktuesi = { d: ProfiliDetajet; ndrysho: (p: Partial<ProfiliDetajet>) => void; gabimet: Gabimet };

/** Chip i zgjedhshëm: i zgjedhur = i errët (neutral; portokallia është vetëm për progres). 44 pt. */
export function ChipZgjedhjeje({
  teksti,
  zgjedhur,
  onPress,
  njeEVetme = false,
}: {
  teksti: string;
  zgjedhur: boolean;
  onPress: () => void;
  njeEVetme?: boolean;
}) {
  const t = useTema();
  return (
    <Prekshme
      accessibilityRole={njeEVetme ? "radio" : "checkbox"}
      accessibilityState={njeEVetme ? { selected: zgjedhur } : { checked: zgjedhur }}
      accessibilityLabel={teksti}
      onPress={() => {
        prekja.zgjedhje();
        onPress();
      }}
      style={[
        styles.chip,
        zgjedhur ? { backgroundColor: t.teksti, borderColor: t.teksti } : { backgroundColor: t.karta, borderColor: t.vija },
      ]}
    >
      {zgjedhur && <Ikona emri={IKONAT.check} madhesia={14} ngjyra={t.sfondi} />}
      <T pesha="gjysme" madhesia={14.5} ngjyra={zgjedhur ? t.sfondi : t.teksti}>
        {teksti}
      </T>
    </Prekshme>
  );
}

function ndryshoListen<T>(lista: T[], v: T, maks: number): T[] | null {
  if (lista.includes(v)) return lista.filter((x) => x !== v);
  if (lista.length >= maks) return null;
  return [...lista, v];
}

/** Shton ose heq nga lista; në kufi: prekje gabimi dhe asgjë s'ndryshon. */
function ndryshoMeKufi<T>(lista: T[], v: T, maks: number, vendos: (l: T[]) => void) {
  const e_re = ndryshoListen(lista, v, maks);
  if (e_re === null) {
    prekja.gabim();
    return;
  }
  vendos(e_re);
}

function Shenimi({ children }: { children: string }) {
  return (
    <T zbehur madhesia={13}>
      {children}
    </T>
  );
}

// Interesat (Flutura/Genti, 30.11): NJË fushë kryesore + deri në 2 të tjera. Ruhen në të njëjtën listë `fushat`:
// e para është kryesorja (renditja e Punëve dhe e intervistës e merr të parën), pastaj shtesat.
export function RedaktuesiIFushave({ d, ndrysho, gabimet }: Redaktuesi) {
  const { t: tr } = useGjuha();
  const kryesorja = d.fushat[0] ?? null;
  const shtesat = d.fushat.slice(1);
  const MAKS_SHTESA = KUFIJTE.fushat - 1;
  const vendos = (fushat: Kategoria[]) =>
    // Pa "Tjetër", teksti i lirë s'ka kuptim: hiqet bashkë me të.
    ndrysho(fushat.includes("tjeter") ? { fushat } : { fushat, fusha_tjeter: null });
  return (
    <View style={styles.grupi}>
      <T pesha="trashe" madhesia={15}>
        {tr("interesat.kryesore")}
      </T>
      <Shenimi>{tr("interesat.kryesoreShenim")}</Shenimi>
      <View style={styles.chipat}>
        {KATEGORITE.map((k: Kategoria) => (
          <ChipZgjedhjeje
            key={k}
            teksti={EMRAT_E_KATEGORIVE[k]}
            zgjedhur={kryesorja === k}
            onPress={() => vendos(kryesorja === k ? shtesat : [k, ...shtesat.filter((x) => x !== k)])}
          />
        ))}
      </View>
      {kryesorja !== null && (
        <>
          <T pesha="trashe" madhesia={15} style={styles.titulliIShtesave}>
            {tr("interesat.shtesa")}
          </T>
          <Shenimi>{tr("interesat.shtesaShenim", { n: MAKS_SHTESA })}</Shenimi>
          <View style={styles.chipat}>
            {KATEGORITE.filter((k) => k !== kryesorja).map((k: Kategoria) => (
              <ChipZgjedhjeje
                key={k}
                teksti={EMRAT_E_KATEGORIVE[k]}
                zgjedhur={shtesat.includes(k)}
                onPress={() => ndryshoMeKufi(shtesat, k, MAKS_SHTESA, (l) => vendos([kryesorja, ...l]))}
              />
            ))}
          </View>
        </>
      )}
      <Udhezimi shfaq={!!gabimet.fushat}>{gabimet.fushat ?? ""}</Udhezimi>
      {d.fushat.includes("tjeter") && (
        <>
          <Fusha
            value={d.fusha_tjeter ?? ""}
            onChangeText={(v) => ndrysho({ fusha_tjeter: v.length ? v : null })}
            placeholder="Tjetër: shkruaje vetë, p.sh. Fotografi"
            accessibilityLabel="Fusha tjetër, shkruaje vetë"
            maxLength={KUFIJTE.fushaTjeter}
            autoCapitalize="sentences"
            returnKeyType="done"
            gabim={!!gabimet.fusha_tjeter}
          />
          <Udhezimi shfaq={!!gabimet.fusha_tjeter}>{gabimet.fusha_tjeter ?? ""}</Udhezimi>
        </>
      )}
    </View>
  );
}

export function RedaktuesiINivelit({ d, ndrysho }: Redaktuesi) {
  return (
    <View style={styles.chipat} accessibilityRole="radiogroup">
      {NIVELET.map((n) => (
        <ChipZgjedhjeje
          key={n.kodi}
          njeEVetme
          teksti={n.emri}
          zgjedhur={d.niveli === n.kodi}
          onPress={() => ndrysho({ niveli: d.niveli === n.kodi ? null : n.kodi })}
        />
      ))}
    </View>
  );
}

export function RedaktuesiIStudimeve({ d, ndrysho, gabimet }: Redaktuesi) {
  // Vlera vjen gjithmonë nga `d` (edhe kur profili arrin më vonë): një shifër, s'ka nevojë për kopje lokale.
  const viti = d.viti === null ? "" : String(d.viti);
  return (
    <View style={styles.grupi}>
      <Fusha
        value={d.universiteti ?? ""}
        onChangeText={(v) => ndrysho({ universiteti: v || null })}
        placeholder="Universiteti, p.sh. UMIB"
        accessibilityLabel="Universiteti"
        maxLength={KUFIJTE.tekst}
        returnKeyType="next"
      />
      <Fusha
        value={d.fakulteti ?? ""}
        onChangeText={(v) => ndrysho({ fakulteti: v || null })}
        placeholder="Fakulteti ose programi"
        accessibilityLabel="Fakulteti ose programi"
        maxLength={KUFIJTE.tekst}
      />
      <Fusha
        value={viti}
        onChangeText={(v) => {
          const vetemShifra = v.replace(/\D/g, "").slice(0, 1);
          ndrysho({ viti: vetemShifra ? Number(vetemShifra) : null });
        }}
        placeholder="Viti (1–8)"
        accessibilityLabel="Viti i studimeve, nga 1 deri në 8"
        keyboardType="number-pad"
        gabim={!!gabimet.viti}
      />
      <Udhezimi shfaq={!!gabimet.viti}>{gabimet.viti ?? ""}</Udhezimi>
      <Shenimi>Studimet të lidhin më vonë me qendrën e karrierës të universitetit tënd.</Shenimi>
    </View>
  );
}

function RreshtiIZgjedhjes({ titulli, pershkrimi, vlera, ndrysho }: { titulli: string; pershkrimi: string; vlera: boolean; ndrysho: (v: boolean) => void }) {
  const t = useTema();
  return (
    <View style={[styles.rreshtiIZgjedhjes, { borderTopColor: t.vija }]}>
      <View style={styles.flex}>
        <T pesha="gjysme" madhesia={15}>
          {titulli}
        </T>
        <T zbehur madhesia={13}>
          {pershkrimi}
        </T>
      </View>
      {/* Çelësi i sistemit, i gjelbër (AGENTS.md #13). */}
      <Switch
        value={vlera}
        onValueChange={(v) => {
          prekja.zgjedhje();
          ndrysho(v);
        }}
        accessibilityLabel={titulli}
      />
    </View>
  );
}

export function RedaktuesiIQytetit({ d, ndrysho, gabimet }: Redaktuesi) {
  return (
    <View style={styles.grupi}>
      <Fusha
        value={d.qyteti ?? ""}
        onChangeText={(v) => ndrysho({ qyteti: v || null })}
        placeholder="Qyteti, p.sh. Mitrovicë"
        accessibilityLabel="Qyteti ku jeton"
        maxLength={KUFIJTE.tekst}
        gabim={!!gabimet.qyteti}
      />
      <Udhezimi shfaq={!!gabimet.qyteti}>{gabimet.qyteti ?? ""}</Udhezimi>
      <RreshtiIZgjedhjes
        titulli="Punë nga distanca"
        pershkrimi="Më interesojnë edhe punët remote"
        vlera={d.remote}
        ndrysho={(remote) => ndrysho({ remote })}
      />
      <RreshtiIZgjedhjes
        titulli="Mund të zhvendosem"
        pershkrimi="Për punën e duhur, në një qytet tjetër"
        vlera={d.zhvendosje}
        ndrysho={(zhvendosje) => ndrysho({ zhvendosje })}
      />
    </View>
  );
}

export function RedaktuesiILlojeve({ d, ndrysho }: Redaktuesi) {
  return (
    <View style={styles.chipat}>
      {LLOJET.map((l) => (
        <ChipZgjedhjeje
          key={l.kodi}
          teksti={l.emri}
          zgjedhur={d.llojet.includes(l.kodi)}
          onPress={() => ndryshoMeKufi(d.llojet, l.kodi, LLOJET.length, (llojet) => ndrysho({ llojet }))}
        />
      ))}
    </View>
  );
}

/**
 * Aftësitë (Genti: "PreMade"): sugjerime të gatshme sipas fushave që zgjodhe + aftësitë e buta, me një prekje shtohen
 * dhe hiqen; gjatë shkrimit dalin sugjerime nga lista lokale; çka mungon shkruhet me dorë dhe drejtshkruhet
 * ("java script" → "JavaScript"). Listat: src/data/aftesite.ts.
 */
export function RedaktuesiIAftesive({ d, ndrysho, gabimet }: Redaktuesi) {
  const t = useTema();
  const [e_re, setERe] = useState("");
  const plot = d.aftesite.length >= KUFIJTE.aftesite;
  const shtoAftesine = (hyrja: string) => {
    const a = normalizoAftesine(hyrja);
    if (!a) return false;
    if (a.length > KUFIJTE.aftesia || plot || d.aftesite.some((x) => celes(x) === celes(a))) {
      prekja.gabim();
      return false;
    }
    prekja.zgjedhje();
    ndrysho({ aftesite: [...d.aftesite, a] });
    return true;
  };
  const shto = () => {
    if (shtoAftesine(e_re)) setERe("");
  };
  const hiq = (a: string) => ndrysho({ aftesite: d.aftesite.filter((x) => x !== a) });
  const { sipasFushes, teButa } = sugjerimet(d.fushat, d.aftesite);
  const gjatShkrimit = e_re.trim() ? kerko(e_re, 6).filter((a) => !d.aftesite.some((x) => celes(x) === celes(a))) : [];
  return (
    <View style={styles.grupi}>
      <Shenimi>{`Prek për ta shtuar, prek përsëri për ta hequr. Deri në ${KUFIJTE.aftesite}.`}</Shenimi>

      {d.aftesite.length > 0 && (
        <>
          <T pesha="gjysme" madhesia={14} accessibilityRole="header">
            {`Të zgjedhura · ${d.aftesite.length}`}
          </T>
          <View style={styles.chipat}>
            {d.aftesite.map((a) => (
              <ChipZgjedhjeje key={a} teksti={a} zgjedhur onPress={() => hiq(a)} />
            ))}
          </View>
        </>
      )}

      <View style={styles.rreshtiShto}>
        <Fusha
          value={e_re}
          onChangeText={setERe}
          placeholder="Kërko ose shkruaj një aftësi"
          accessibilityLabel="Kërko ose shkruaj një aftësi"
          maxLength={KUFIJTE.aftesia}
          returnKeyType="done"
          autoCorrect={false}
          onSubmitEditing={shto}
          style={styles.flex}
        />
        <Prekshme accessibilityRole="button" accessibilityLabel="Shto aftësinë" onPress={shto} style={[styles.butoniShto, { borderColor: t.vija }]}>
          <Ikona emri={IKONAT.plus} madhesia={20} />
        </Prekshme>
      </View>
      {gjatShkrimit.length > 0 && (
        <View style={styles.chipat} accessibilityLabel="Sugjerime për çka po shkruan">
          {gjatShkrimit.map((a) => (
            <ChipZgjedhjeje
              key={a}
              teksti={a}
              zgjedhur={false}
              onPress={() => {
                if (shtoAftesine(a)) setERe("");
              }}
            />
          ))}
        </View>
      )}
      <Udhezimi shfaq={!!gabimet.aftesite}>{gabimet.aftesite ?? ""}</Udhezimi>

      {!plot && sipasFushes.length > 0 && (
        <>
          <T pesha="gjysme" madhesia={14} accessibilityRole="header" style={styles.titulliISugjerimeve}>
            {d.fushat.length ? "Për fushën tënde" : "Të shpeshta"}
          </T>
          <View style={styles.chipat}>
            {sipasFushes.map((a) => (
              <ChipZgjedhjeje key={a} teksti={a} zgjedhur={false} onPress={() => shtoAftesine(a)} />
            ))}
          </View>
        </>
      )}
      {!plot && teButa.length > 0 && (
        <>
          <T pesha="gjysme" madhesia={14} accessibilityRole="header" style={styles.titulliISugjerimeve}>
            Aftësi të buta dhe gjuhë
          </T>
          <View style={styles.chipat}>
            {teButa.map((a) => (
              <ChipZgjedhjeje key={a} teksti={a} zgjedhur={false} onPress={() => shtoAftesine(a)} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

export function RedaktuesiIPikave({ d, ndrysho, gabimet }: Redaktuesi) {
  return (
    <View style={styles.grupi}>
      <Shenimi>{`Zgjidh deri në ${KUFIJTE.pikat} që të përshkruajnë më mirë.`}</Shenimi>
      <View style={styles.chipat}>
        {PIKAT_E_FORTA.map((p) => (
          <ChipZgjedhjeje
            key={p}
            teksti={p}
            zgjedhur={d.pikat_e_forta.includes(p)}
            onPress={() => ndryshoMeKufi(d.pikat_e_forta, p as string, KUFIJTE.pikat, (pikat_e_forta) => ndrysho({ pikat_e_forta }))}
          />
        ))}
      </View>
      <Udhezimi shfaq={!!gabimet.pikat_e_forta}>{gabimet.pikat_e_forta ?? ""}</Udhezimi>
    </View>
  );
}

/** Shkronja e parë e madhe ("anglisht" → "Anglisht"); hapësirat e tepërta hiqen. */
function emriIGjuhes(hyrja: string): string {
  const s = hyrja.trim().replace(/\s+/g, " ").slice(0, 40);
  return s ? s[0].toLocaleUpperCase("sq") + s.slice(1) : "";
}

const njejte = (a: string, b: string) => a.trim().toLocaleLowerCase("sq") === b.trim().toLocaleLowerCase("sq");

/**
 * Gjuhët (Genti: "cilen gjuh dhe nivelin, jo me select"): rreshta "Anglisht · Mesatar (B1–B2)", prek për ta ndryshuar,
 * × për ta hequr; "+ Shto gjuhë" hap fletën e sistemit. Shqipja amtare vjen e shtuar herën e parë (te ekrani, jo këtu).
 */
export function RedaktuesiIGjuheve({ d, ndrysho, gabimet }: Redaktuesi) {
  const t = useTema();
  // null = fleta e mbyllur; "e_re" = gjuhë e re; ndryshe emri i gjuhës që po ndryshohet
  const [fleta, setFleta] = useState<null | "e_re" | string>(null);
  const plot = d.gjuhet.length >= KUFIJTE.gjuhet;
  const eNdryshuar = fleta && fleta !== "e_re" ? (d.gjuhet.find((g) => g.gjuha === fleta) ?? null) : null;

  const ruaj = (g: GjuhaEProfilit) => {
    // Ndryshim: zë vendin e së vjetrës (renditja mbetet). E re: në fund; e njëjta gjuhë dy herë s'shtohet.
    const vjetra = eNdryshuar?.gjuha ?? null;
    const pa = d.gjuhet.filter((x) => !njejte(x.gjuha, g.gjuha) || (vjetra !== null && x.gjuha === vjetra));
    const gjuhet = vjetra !== null ? pa.map((x) => (x.gjuha === vjetra ? g : x)) : [...pa, g];
    if (gjuhet.length > KUFIJTE.gjuhet) {
      prekja.gabim();
      return;
    }
    prekja.sukses();
    ndrysho({ gjuhet });
    setFleta(null);
  };
  const hiq = (gjuha: string) => {
    prekja.zgjedhje();
    ndrysho({ gjuhet: d.gjuhet.filter((x) => x.gjuha !== gjuha) });
  };

  return (
    <View style={styles.grupi}>
      {d.gjuhet.length > 0 && (
        <View>
          {d.gjuhet.map((g, i) => (
            <View
              key={g.gjuha}
              style={[styles.rreshtiGjuhes, i > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth }]}
            >
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={`${g.gjuha}, ${emriINivelit(g.niveli)}. Ndrysho nivelin`}
                shkalla={1}
                onPress={() => {
                  prekja.zgjedhje();
                  setFleta(g.gjuha);
                }}
                style={styles.tekstiGjuhes}
              >
                <T pesha="gjysme" madhesia={15}>
                  {g.gjuha}
                </T>
                <T zbehur madhesia={15}>
                  {` · ${emriINivelit(g.niveli)}`}
                </T>
              </Prekshme>
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={`Hiq ${g.gjuha}`}
                shkalla={0.9}
                onPress={() => hiq(g.gjuha)}
                style={styles.butoniHiq}
              >
                <Ikona emri={IKONAT.mbyll} madhesia={22} ngjyra={t.zbehur} />
              </Prekshme>
            </View>
          ))}
        </View>
      )}
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Shto gjuhë"
        accessibilityState={{ disabled: plot }}
        onPress={() => {
          if (plot) {
            prekja.gabim();
            return;
          }
          prekja.zgjedhje();
          setFleta("e_re");
        }}
        style={[styles.butoniShtoGjuhe, { borderColor: t.vija }, plot && styles.joAktiv]}
      >
        <Ikona emri={IKONAT.plus} madhesia={18} ngjyra={t.teksti} />
        <T pesha="gjysme" madhesia={15}>
          Shto gjuhë
        </T>
      </Prekshme>
      {plot && <Shenimi>{`Deri në ${KUFIJTE.gjuhet} gjuhë. Hiq një për të shtuar tjetër.`}</Shenimi>}
      <Udhezimi shfaq={!!gabimet.gjuhet}>{gabimet.gjuhet ?? ""}</Udhezimi>

      <FletaEGjuhes
        hapur={fleta !== null}
        fillimi={eNdryshuar}
        teShtuara={d.gjuhet.map((g) => g.gjuha)}
        kurMbyllet={() => setFleta(null)}
        kurRuhet={ruaj}
      />
    </View>
  );
}

type PropsEFletes = {
  hapur: boolean;
  /** Gjuha që po ndryshohet, ose null për gjuhë të re. */
  fillimi: GjuhaEProfilit | null;
  teShtuara: string[];
  kurMbyllet: () => void;
  kurRuhet: (g: GjuhaEProfilit) => void;
};

/** Fleta e sistemit (pageSheet në iPhone, si "Filtro"): 1) cila gjuhë, me kërkim · 2) niveli me fjalë, CEFR poshtë. */
function FletaEGjuhes(props: PropsEFletes) {
  return (
    <Modal
      visible={props.hapur}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      onRequestClose={props.kurMbyllet}
    >
      {/* Montohet vetëm kur hapet: fillon gjithmonë nga gjuha që prekët. */}
      {props.hapur && <PermbajtjaEFletes {...props} />}
    </Modal>
  );
}

function PermbajtjaEFletes({ fillimi, teShtuara, kurMbyllet, kurRuhet }: PropsEFletes) {
  const t = useTema();
  const [gjuha, setGjuha] = useState<string | null>(fillimi?.gjuha ?? null);
  const [niveli, setNiveli] = useState<NiveliIGjuhes | null>(fillimi?.niveli ?? null);
  const [kerkimi, setKerkimi] = useState("");
  const brezi = niveli ? breziINivelit(niveli) : null;
  const cefrIBrezit = BREZAT_E_GJUHES.find((b) => b.kodi === brezi)?.cefr ?? [];

  const lira = GJUHET_PER_ZGJEDHJE.filter((g) => !teShtuara.some((x) => njejte(x, g)));
  const q = kerkimi.trim().toLocaleLowerCase("sq");
  const tePershtatshme = q ? lira.filter((g) => g.toLocaleLowerCase("sq").includes(q)) : lira;
  const eShkruar = emriIGjuhes(kerkimi);
  const mundTeShtohetEShkruara =
    eShkruar.length >= 2 && !GJUHET_PER_ZGJEDHJE.some((g) => njejte(g, eShkruar)) && !teShtuara.some((x) => njejte(x, eShkruar));

  const titulli = fillimi ? "Ndrysho gjuhën" : gjuha ? gjuha : "Shto gjuhë";

  return (
    <View style={[styles.faqjaEFletes, { backgroundColor: t.sfondi }]}>
      <View style={[styles.kokaEFletes, { borderBottomColor: t.vija }]}>
        {gjuha && !fillimi ? (
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel="Zgjidh një gjuhë tjetër"
            onPress={() => {
              prekja.zgjedhje();
              setGjuha(null);
              setNiveli(null);
            }}
            style={styles.butoniKokes}
          >
            <T pesha="gjysme" madhesia={15}>
              Gjuhët
            </T>
          </Prekshme>
        ) : (
          <View style={styles.butoniKokes} />
        )}
        <T pesha="trashe" madhesia={17} accessibilityRole="header" numberOfLines={1} style={styles.titulliIFletes}>
          {titulli}
        </T>
        <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" onPress={kurMbyllet} style={styles.butoniKokes} shkalla={0.9}>
          <Ikona emri={IKONAT.mbyll} madhesia={28} ngjyra={t.zbehur} />
        </Prekshme>
      </View>

      {gjuha === null ? (
        <ScrollView contentContainerStyle={styles.permbajtjaEFletes} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          <View style={[styles.kerkimi, { backgroundColor: t.karta, borderColor: t.vija }]}>
            <Ikona emri={IKONAT.kerko} madhesia={17} ngjyra={t.zbehur} />
            <TextInput
              value={kerkimi}
              onChangeText={setKerkimi}
              placeholder="Kërko gjuhën"
              placeholderTextColor={t.zbehur}
              accessibilityLabel="Kërko gjuhën"
              autoCorrect={false}
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={() => {
                if (tePershtatshme.length === 1) setGjuha(tePershtatshme[0]);
                else if (tePershtatshme.length === 0 && mundTeShtohetEShkruara) setGjuha(eShkruar);
              }}
              style={[styles.fushaEKerkimit, { color: t.teksti }]}
            />
          </View>
          <View style={[styles.lista, { backgroundColor: t.karta }]}>
            {tePershtatshme.map((g, i) => (
              <Prekshme
                key={g}
                accessibilityRole="button"
                accessibilityLabel={g}
                shkalla={1}
                onPress={() => {
                  prekja.zgjedhje();
                  setGjuha(g);
                }}
                style={[styles.rreshtiIListes, i > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth }]}
              >
                <T madhesia={16} style={styles.flex}>
                  {g}
                </T>
                <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
              </Prekshme>
            ))}
            {mundTeShtohetEShkruara && (
              <Prekshme
                accessibilityRole="button"
                accessibilityLabel={`Shto ${eShkruar}`}
                shkalla={1}
                onPress={() => {
                  prekja.zgjedhje();
                  setGjuha(eShkruar);
                }}
                style={[
                  styles.rreshtiIListes,
                  tePershtatshme.length > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth },
                ]}
              >
                <Ikona emri={IKONAT.plus} madhesia={16} ngjyra={t.teksti} />
                <T madhesia={16} style={styles.flex}>
                  {`Shto “${eShkruar}”`}
                </T>
              </Prekshme>
            )}
          </View>
          {tePershtatshme.length === 0 && !mundTeShtohetEShkruara && (
            <Shenimi>{q ? "Kjo gjuhë është shtuar tashmë." : "Të gjitha gjuhët e listës janë shtuar."}</Shenimi>
          )}
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.permbajtjaEFletes}>
            {fillimi && (
              <T pesha="trashe" madhesia={20}>
                {gjuha}
              </T>
            )}
            <T pesha="trashe" madhesia={15} accessibilityRole="header">
              Sa mirë e flet?
            </T>
            <View style={[styles.lista, { backgroundColor: t.karta }]} accessibilityRole="radiogroup">
              {BREZAT_E_GJUHES.map((b, i) => {
                const zgjedhur = brezi === b.kodi;
                const cefr = b.cefr.length ? `${b.cefr[0]}–${b.cefr[b.cefr.length - 1]}` : "Gjuha e nënës";
                return (
                  <Prekshme
                    key={b.kodi}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: zgjedhur }}
                    accessibilityLabel={`${b.emri}, ${cefr}`}
                    shkalla={1}
                    onPress={() => {
                      prekja.zgjedhje();
                      // Brezi i ri pastron nivelin e saktë; i njëjti brez e mban.
                      if (!zgjedhur) setNiveli(b.kodi);
                    }}
                    style={[styles.rreshtiIListes, i > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth }]}
                  >
                    <View style={styles.flex}>
                      <T pesha="gjysme" madhesia={16}>
                        {b.emri}
                      </T>
                      <T zbehur madhesia={13}>
                        {cefr}
                      </T>
                    </View>
                    {zgjedhur && <Ikona emri={IKONAT.check} madhesia={18} ngjyra={t.teksti} />}
                  </Prekshme>
                );
              })}
            </View>

            {cefrIBrezit.length > 0 && (
              <View style={styles.grupi}>
                <T pesha="trashe" madhesia={15} accessibilityRole="header">
                  Saktëso
                </T>
                <Shenimi>Opsionale, nëse e di nivelin nga një test ose certifikatë.</Shenimi>
                <View style={styles.chipat} accessibilityRole="radiogroup">
                  {cefrIBrezit.map((c) => (
                    <ChipZgjedhjeje
                      key={c}
                      njeEVetme
                      teksti={c}
                      zgjedhur={niveli === c}
                      onPress={() => setNiveli(niveli === c ? breziINivelit(c) : c)}
                    />
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
          <View style={[styles.fundiIFletes, { borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
            <Prekshme
              accessibilityRole="button"
              accessibilityLabel={fillimi ? "Ruaj" : `Shto ${gjuha}`}
              accessibilityState={{ disabled: !niveli }}
              onPress={() => {
                if (!niveli) {
                  prekja.gabim();
                  return;
                }
                kurRuhet({ gjuha, niveli });
              }}
              style={[styles.kryesor, { backgroundColor: t.teksti }, !niveli && styles.joAktiv]}
            >
              <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
                {!niveli ? "Zgjidh nivelin" : fillimi ? "Ruaj" : `Shto · ${emriINivelit(niveli)}`}
              </T>
            </Prekshme>
          </View>
        </>
      )}
    </View>
  );
}

export function RedaktuesiIPrioriteteve({ d, ndrysho }: Redaktuesi) {
  return (
    <View style={styles.grupi}>
      <Shenimi>Çka ka më shumë rëndësi për ty te puna e parë? Zgjidh sa të duash.</Shenimi>
      <View style={styles.chipat}>
        {PRIORITETET.map((p) => (
          <ChipZgjedhjeje
            key={p.kodi}
            teksti={p.emri}
            zgjedhur={d.prioritetet.includes(p.kodi)}
            onPress={() => ndryshoMeKufi(d.prioritetet, p.kodi, PRIORITETET.length, (prioritetet) => ndrysho({ prioritetet }))}
          />
        ))}
      </View>
    </View>
  );
}

/** Paga: "Nga" / "Deri", neto në muaj, vetëm shifra; kontrolli Nga ≤ Deri del menjëherë nën fusha. */
export function RedaktuesiIPages({ d, ndrysho, gabimet }: Redaktuesi) {
  // null = s'u prek ende: shfaqet vlera e profilit (edhe kur profili mbërrin pasi u hap ekrani)
  const [min, setMin] = useState<string | null>(null);
  const [maks, setMaks] = useState<string | null>(null);
  const minIDukshem = min ?? (d.paga_min === null ? "" : String(d.paga_min));
  const maksIDukshem = maks ?? (d.paga_max === null ? "" : String(d.paga_max));
  const numer = (v: string) => {
    const s = v.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 5);
    return { s, n: s ? Number(s) : null };
  };
  // Menjëherë, pa pritur "Ruaj": Nga > Deri është gabim i dukshëm që në shkrim.
  const rendIGabuar = d.paga_min !== null && d.paga_max !== null && d.paga_min > d.paga_max;
  const gabimi = rendIGabuar ? "“Nga” duhet të jetë më e vogël ose e barabartë me “Deri”." : gabimet.paga_min;
  const fushat = [
    { etiketa: "Nga", vlera: minIDukshem, vendos: setMin, k: "paga_min" as const, a11y: "Paga nga, në euro neto në muaj" },
    { etiketa: "Deri", vlera: maksIDukshem, vendos: setMaks, k: "paga_max" as const, a11y: "Paga deri, në euro neto në muaj" },
  ];
  return (
    <View style={styles.grupi}>
      <Shenimi>Opsionale · vetëm ti e sheh.</Shenimi>
      <View style={styles.rreshtiIPages}>
        {fushat.map((f) => (
          <View key={f.k} style={styles.grupiINgushte}>
            <T pesha="gjysme" madhesia={14}>
              {f.etiketa}
            </T>
            <View>
              <Fusha
                value={f.vlera}
                onChangeText={(v) => {
                  const { s, n } = numer(v);
                  f.vendos(s);
                  ndrysho({ [f.k]: n });
                }}
                placeholder="0"
                accessibilityLabel={f.a11y}
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={5}
                gabim={!!gabimi}
                style={styles.fushaEPages}
              />
              <View style={styles.prapashtesa} pointerEvents="none">
                <T zbehur madhesia={13}>
                  € / muaj neto
                </T>
              </View>
            </View>
          </View>
        ))}
      </View>
      <Udhezimi shfaq={!!gabimi}>{gabimi ?? ""}</Udhezimi>
    </View>
  );
}

/** Kur ruajtja dështon: fjalia e qartë dhe "Provo sërish". Të dhënat mbeten në ekran dhe në telefon. */
export function GabimiIRuajtjes({ mesazhi, riprovo, duke_punuar }: { mesazhi: string; riprovo: () => void; duke_punuar: boolean }) {
  const t = useTema();
  return (
    <View style={[styles.gabimiIRuajtjes, { backgroundColor: t.karta2 }]} accessibilityLiveRegion="polite">
      <Ikona emri={IKONAT.info} madhesia={18} ngjyra={t.keq} />
      <T madhesia={14} style={styles.flex}>
        {mesazhi}
      </T>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel="Provo sërish"
        accessibilityState={{ disabled: duke_punuar }}
        disabled={duke_punuar}
        onPress={riprovo}
        style={styles.butoniRiprovo}
      >
        <T pesha="trashe" madhesia={14}>
          Provo sërish
        </T>
      </Prekshme>
    </View>
  );
}

export function RedaktuesiILinqeve({ d, ndrysho, gabimet }: Redaktuesi) {
  const fushat = [
    { k: "linkedin" as const, vendi: "https://www.linkedin.com/in/…", etiketa: "LinkedIn" },
    { k: "github" as const, vendi: "https://github.com/…", etiketa: "GitHub" },
    { k: "portfolio" as const, vendi: "https://…", etiketa: "Portfolio" },
  ];
  return (
    <View style={styles.grupi}>
      {fushat.map((f) => (
        <View key={f.k} style={styles.grupiINgushte}>
          <T pesha="gjysme" madhesia={14}>
            {f.etiketa}
          </T>
          <Fusha
            value={d.linqet[f.k] ?? ""}
            onChangeText={(v) => ndrysho({ linqet: { ...d.linqet, [f.k]: v } })}
            placeholder={f.vendi}
            accessibilityLabel={`Linku i ${f.etiketa}`}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            gabim={!!gabimet[f.k]}
          />
          <Udhezimi shfaq={!!gabimet[f.k]}>{gabimet[f.k] ?? ""}</Udhezimi>
        </View>
      ))}
      <Shenimi>Linqet janë vetëm për ty. Punëdhënësit s&apos;i shohin derisa ta zbulosh vetë identitetin.</Shenimi>
    </View>
  );
}

const styles = StyleSheet.create({
  titulliIShtesave: { marginTop: 10 },
  titulliISugjerimeve: { marginTop: 10 },
  flex: { flex: 1 },
  grupi: { gap: 10 },
  grupiINgushte: { gap: 6 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rreshtiIZgjedhjes: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  rreshtiShto: { flexDirection: "row", alignItems: "center", gap: 8 },
  butoniShto: { width: 52, height: 52, borderRadius: 16, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  joAktiv: { opacity: 0.45 },
  rreshtiGjuhes: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  tekstiGjuhes: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", minHeight: 44, paddingVertical: 8 },
  butoniHiq: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  butoniShtoGjuhe: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  faqjaEFletes: { flex: 1 },
  kokaEFletes: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: Platform.OS === "ios" ? 10 : 36,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titulliIFletes: { flexShrink: 1, textAlign: "center" },
  butoniKokes: { minWidth: 64, minHeight: 44, justifyContent: "center", alignItems: "center" },
  permbajtjaEFletes: { padding: 18, gap: 16, paddingBottom: 40 },
  kerkimi: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  fushaEKerkimit: { flex: 1, fontSize: 16, paddingVertical: 10 },
  lista: { borderRadius: 16, overflow: "hidden" },
  rreshtiIListes: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  fundiIFletes: { padding: 16, paddingBottom: 30, borderTopWidth: StyleSheet.hairlineWidth },
  kryesor: { minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  rreshtiIPages: { gap: 12 },
  fushaEPages: { paddingRight: 120 },
  prapashtesa: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
  gabimiIRuajtjes: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, paddingLeft: 14, paddingVertical: 4 },
  butoniRiprovo: { minHeight: 44, paddingHorizontal: 14, justifyContent: "center" },
});
