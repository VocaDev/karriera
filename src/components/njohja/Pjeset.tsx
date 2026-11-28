// Pjesët e "Na trego për veten": të njëjtat redaktues për Njohjen (hap pas hapi) dhe "Ndrysho profilin" (të gjitha
// bashkë). Çdo redaktues merr profilin dhe `ndrysho(pjesa)`; gabimet vijnë nga gabimetEProfilit (profili-detajet-logjika.ts).
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { Fusha, Udhezimi } from "@/components/Forma";
import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { celes, kerko, normalizoAftesine, sugjerimet } from "@/data/aftesite";
import { EMRAT_E_KATEGORIVE, KATEGORITE, type Kategoria } from "@/lib/kategorite";
import { prekja } from "@/lib/prekja";
import {
  KUFIJTE,
  LLOJET,
  NIVELET,
  NIVELET_E_GJUHES,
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

export function RedaktuesiIFushave({ d, ndrysho, gabimet }: Redaktuesi) {
  return (
    <View style={styles.grupi}>
      <Shenimi>{`Deri në ${KUFIJTE.fushat}. Punët e këtyre fushave dalin të parat te Punët.`}</Shenimi>
      <View style={styles.chipat}>
        {KATEGORITE.map((k: Kategoria) => (
          <ChipZgjedhjeje
            key={k}
            teksti={EMRAT_E_KATEGORIVE[k]}
            zgjedhur={d.fushat.includes(k)}
            onPress={() => ndryshoMeKufi(d.fushat, k, KUFIJTE.fushat, (fushat) => ndrysho({ fushat }))}
          />
        ))}
      </View>
      <Udhezimi shfaq={!!gabimet.fushat}>{gabimet.fushat ?? ""}</Udhezimi>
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
  const [viti, setViti] = useState(d.viti === null ? "" : String(d.viti));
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
          setViti(vetemShifra);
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

const GJUHET_E_SHPESHTA = ["Shqip", "Anglisht", "Gjermanisht", "Serbisht", "Turqisht", "Italisht", "Frëngjisht"];

export function RedaktuesiIGjuheve({ d, ndrysho, gabimet }: Redaktuesi) {
  const t = useTema();
  const vendos = (gjuha: string, niveli: NiveliIGjuhes | null) => {
    const tjerat = d.gjuhet.filter((g) => g.gjuha !== gjuha);
    const gjuhet: GjuhaEProfilit[] = niveli ? [...tjerat, { gjuha, niveli }] : tjerat;
    if (gjuhet.length > KUFIJTE.gjuhet) {
      prekja.gabim();
      return;
    }
    ndrysho({ gjuhet });
  };
  return (
    <View style={styles.grupi}>
      <Shenimi>Prek nivelin për çdo gjuhë që flet. Prek sërish për ta hequr.</Shenimi>
      {GJUHET_E_SHPESHTA.map((gjuha, i) => {
        const niveli = d.gjuhet.find((g) => g.gjuha === gjuha)?.niveli ?? null;
        return (
          <View key={gjuha} style={[styles.gjuha, i > 0 && { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth }]}>
            <T pesha="gjysme" madhesia={15}>
              {gjuha}
            </T>
            <View style={styles.chipat} accessibilityRole="radiogroup" accessibilityLabel={`Niveli në ${gjuha}`}>
              {NIVELET_E_GJUHES.map((n) => (
                <ChipZgjedhjeje
                  key={n}
                  njeEVetme
                  teksti={n === "amtare" ? "Amtare" : n}
                  zgjedhur={niveli === n}
                  onPress={() => vendos(gjuha, niveli === n ? null : n)}
                />
              ))}
            </View>
          </View>
        );
      })}
      <Udhezimi shfaq={!!gabimet.gjuhet}>{gabimet.gjuhet ?? ""}</Udhezimi>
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

export function RedaktuesiIPages({ d, ndrysho, gabimet }: Redaktuesi) {
  const [min, setMin] = useState(d.paga_min === null ? "" : String(d.paga_min));
  const [maks, setMaks] = useState(d.paga_max === null ? "" : String(d.paga_max));
  const numer = (v: string) => {
    const s = v.replace(/\D/g, "").slice(0, 5);
    return { s, n: s ? Number(s) : null };
  };
  return (
    <View style={styles.grupi}>
      <Shenimi>Opsionale. Neto në muaj, në euro. Mbetet vetëm te ti.</Shenimi>
      <View style={styles.rreshtiShto}>
        <Fusha
          value={min}
          onChangeText={(v) => {
            const { s, n } = numer(v);
            setMin(s);
            ndrysho({ paga_min: n });
          }}
          placeholder="Nga (€)"
          accessibilityLabel="Paga minimale në euro"
          keyboardType="number-pad"
          gabim={!!gabimet.paga_min}
          style={styles.flex}
        />
        <Fusha
          value={maks}
          onChangeText={(v) => {
            const { s, n } = numer(v);
            setMaks(s);
            ndrysho({ paga_max: n });
          }}
          placeholder="Deri (€)"
          accessibilityLabel="Paga maksimale në euro"
          keyboardType="number-pad"
          gabim={!!gabimet.paga_min}
          style={styles.flex}
        />
      </View>
      <Udhezimi shfaq={!!gabimet.paga_min}>{gabimet.paga_min ?? ""}</Udhezimi>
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
  gjuha: { gap: 8, paddingVertical: 8 },
});
