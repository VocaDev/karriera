// Zgjedhësit e app-it (09.12, bordi 54d–54e): një rregull për çdo grup zgjedhjesh, në vend të mureve me pill-a.
//   2–4, vetëm një           → SegmentedControl i sistemit (thirrësi e vendos vetë; shih menyraEZgjedhesit)
//   deri në 6 (disa)         → ChipatEZgjedhjes: chip-a të vegjël, i zgjedhuri i butë me ✓ (jo bllok i bardhë)
//   më shumë se 6            → ZgjedhjaNeFlete: rresht me zgjedhjen aktuale + "Ndrysho", fleta me listë dhe kërkim
//   kryesore + edhe n        → ZgjedhjaNeFlete me `kryesore`: një listë, e para "Kryesore", të tjerat "Edhe"
// Rregullat e pastra (dhe testet) janë te src/lib/zgjedhesi.ts; kërkimi pa shenja te src/lib/kerko-opsionet.ts (PR #25).
import { useState, type ReactNode } from "react";
import { Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import FushaEKerkimit from "@/components/FushaEKerkimit";
import Prekshme from "@/components/Prekshme";
import { MbiTastiere, ScrollMeFusha, useKufijte } from "@/components/Tastiera";
import { IKONAT, Ikona, T } from "@/components/ui";
import { duhetKerkim, filtroOpsionet } from "@/lib/kerko-opsionet";
import { prekja } from "@/lib/prekja";
import { MIN_PREKJA, SHKALLA_TEKSTIT, useTema } from "@/lib/tema";
import { bejeKryesore, ndryshoZgjedhjen, permbledhja, teZgjedhuratLart } from "@/lib/zgjedhesi";

export type Opsioni<V> = {
  vlera: V;
  emri: string;
  /** Emrat e tjerë për kërkimin ("Pristina" gjen Prishtinën). Pa to kërkohet vetëm `emri`. */
  tekstet?: readonly string[];
};

const LARTESIA_CHIPIT = 36;

/**
 * Chip i zgjedhshëm i vogël (36 pt, hapësira e prekjes 44/48). I zgjedhuri: sfond i butë, kornizë dhe ✓, që gjendja të mos
 * varet vetëm nga ngjyra. Portokallia mbetet vetëm për progres.
 */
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
  const shtese = Math.max(0, Math.ceil((MIN_PREKJA - LARTESIA_CHIPIT) / 2));
  return (
    <Prekshme
      accessibilityRole={njeEVetme ? "radio" : "checkbox"}
      accessibilityState={njeEVetme ? { selected: zgjedhur } : { checked: zgjedhur }}
      accessibilityLabel={teksti}
      hitSlop={{ top: shtese, bottom: shtese, left: 2, right: 2 }}
      onPress={onPress}
      style={[
        styles.chip,
        zgjedhur
          ? { backgroundColor: t.karta2, borderColor: t.teksti, borderWidth: 1.5 }
          : { backgroundColor: t.karta, borderColor: t.vija, borderWidth: StyleSheet.hairlineWidth },
      ]}
    >
      {zgjedhur && <Ikona emri={IKONAT.check} madhesia={13} ngjyra={t.teksti} />}
      <T pesha={zgjedhur ? "trashe" : "gjysme"} madhesia={14} maxFontSizeMultiplier={1.4}>
        {teksti}
      </T>
    </Prekshme>
  );
}

/** Grup i shkurtër (deri në 6): chip-a që mbështillen. Në kufi: dridhja e gabimit dhe asgjë s'ndryshon. */
export function ChipatEZgjedhjes<V>({
  opsionet,
  zgjedhur,
  ndrysho,
  maks,
  njeEVetme = false,
  etiketa,
}: {
  opsionet: readonly Opsioni<V>[];
  zgjedhur: readonly V[];
  ndrysho: (lista: V[]) => void;
  maks?: number;
  njeEVetme?: boolean;
  /** Emri i grupit për lexuesin e ekranit. */
  etiketa: string;
}) {
  return (
    <View style={styles.chipat} accessibilityRole={njeEVetme ? "radiogroup" : undefined} accessibilityLabel={etiketa}>
      {opsionet.map((o) => (
        <ChipZgjedhjeje
          key={String(o.vlera)}
          teksti={o.emri}
          njeEVetme={njeEVetme}
          zgjedhur={zgjedhur.includes(o.vlera)}
          onPress={() => {
            const e_re = ndryshoZgjedhjen(zgjedhur, o.vlera, { maks, njeEVetme });
            if (e_re === null) {
              prekja.gabim();
              return;
            }
            prekja.zgjedhje();
            ndrysho(e_re);
          }}
        />
      ))}
    </View>
  );
}

/** Kreu i fletës, si "Filtro": veprimi majtas (Pastro ose ‹ mbrapa), titulli, X djathtas. */
export function KokaEFletes({
  titulli,
  majtas,
  mbyll,
}: {
  titulli: string;
  majtas?: { teksti: string; etiketa?: string; zbehur?: boolean; onPress: () => void };
  mbyll: () => void;
}) {
  const t = useTema();
  const kufijte = useSafeAreaInsets();
  return (
    <View style={[styles.koka, { borderBottomColor: t.vija, paddingTop: Platform.OS === "ios" ? 10 : kufijte.top + 8 }]}>
      {majtas ? (
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={majtas.etiketa ?? majtas.teksti}
          onPress={() => {
            prekja.zgjedhje();
            majtas.onPress();
          }}
          style={styles.butoniKokes}
        >
          <T pesha="gjysme" madhesia={15} zbehur={majtas.zbehur} numberOfLines={1}>
            {majtas.teksti}
          </T>
        </Prekshme>
      ) : (
        <View style={styles.butoniKokes} />
      )}
      <T pesha="trashe" madhesia={17} accessibilityRole="header" numberOfLines={1} style={styles.titulliIKokes}>
        {titulli}
      </T>
      <Prekshme accessibilityRole="button" accessibilityLabel="Mbyll" onPress={mbyll} style={styles.butoniKokes} shkalla={0.9}>
        <Ikona emri={IKONAT.mbyll} madhesia={28} ngjyra={t.zbehur} />
      </Prekshme>
    </View>
  );
}

/**
 * Lista e zgjedhjes (brenda fletës): kërkim kur ka më shumë se 8, rreshta 52 pt me ✓, të zgjedhurat lart kur hapet
 * (s'kërcejnë gjatë prekjes). Me `kryesore`, e para shënohet "Kryesore", të tjerat "Edhe" me "Bëje kryesore".
 */
export function ListaEZgjedhjes<V>({
  opsionet,
  zgjedhur,
  onPrek,
  kryesore = false,
  onBejeKryesore,
  njeEVetme = false,
  asnjeTeksti,
  placeholder,
  etiketaEKerkimit,
}: {
  opsionet: readonly Opsioni<V>[];
  zgjedhur: readonly V[];
  onPrek: (v: V) => void;
  kryesore?: boolean;
  onBejeKryesore?: (v: V) => void;
  njeEVetme?: boolean;
  /** Rreshti i parë për zgjedhjen bosh ("Kudo", "Të gjitha"); `onPress` e pastron zgjedhjen te thirrësi. */
  asnjeTeksti?: { teksti: string; onPress: () => void };
  placeholder: string;
  etiketaEKerkimit: string;
}) {
  const t = useTema();
  const [kerkimi, setKerkimi] = useState("");
  // Renditja llogaritet një herë kur hapet lista.
  const [renditja] = useState(() => teZgjedhuratLart(opsionet, (o) => o.vlera, zgjedhur));
  const kaKerkim = duhetKerkim(opsionet.length);
  const r = filtroOpsionet(renditja, kaKerkim ? kerkimi : "", (o) => o.tekstet ?? [o.emri], (o) => zgjedhur.includes(o.vlera));

  const rreshtat: { celesi: string; rreshti: ReactNode }[] = [];
  if (asnjeTeksti && !r.kerkon) {
    const z = zgjedhur.length === 0;
    rreshtat.push({
      celesi: "__asnje",
      rreshti: <RreshtiIListes teksti={asnjeTeksti.teksti} zgjedhur={z} njeEVetme onPress={asnjeTeksti.onPress} />,
    });
  }
  for (const o of r.lista) {
    const indeksi = zgjedhur.indexOf(o.vlera);
    const z = indeksi >= 0;
    rreshtat.push({
      celesi: String(o.vlera),
      rreshti: (
      <RreshtiIListes
        teksti={o.emri}
        zgjedhur={z}
        njeEVetme={njeEVetme}
        etiketa={kryesore && z ? (indeksi === 0 ? "Kryesore" : "Edhe") : undefined}
        bejeKryesore={kryesore && z && indeksi > 0 && onBejeKryesore ? () => onBejeKryesore(o.vlera) : undefined}
        onPress={() => onPrek(o.vlera)}
      />
      ),
    });
  }

  return (
    <View style={styles.seksioni}>
      {kaKerkim && (
        <FushaEKerkimit vlera={kerkimi} onChangeText={setKerkimi} placeholder={placeholder} accessibilityLabel={etiketaEKerkimit} />
      )}
      {rreshtat.length > 0 && (
        <View style={[styles.lista, { backgroundColor: t.karta }]} accessibilityRole={njeEVetme ? "radiogroup" : undefined}>
          {rreshtat.map((rr, i) => (
            <View key={rr.celesi} style={i > 0 ? { borderTopColor: t.vija, borderTopWidth: StyleSheet.hairlineWidth } : undefined}>
              {rr.rreshti}
            </View>
          ))}
        </View>
      )}
      {r.paRezultat && (
        <T zbehur madhesia={14} accessibilityLiveRegion="polite">
          {`S'ka rezultat për “${kerkimi.trim()}”`}
        </T>
      )}
    </View>
  );
}

function RreshtiIListes({
  teksti,
  zgjedhur,
  njeEVetme = false,
  etiketa,
  bejeKryesore,
  onPress,
}: {
  teksti: string;
  zgjedhur: boolean;
  njeEVetme?: boolean;
  etiketa?: "Kryesore" | "Edhe";
  bejeKryesore?: () => void;
  onPress: () => void;
}) {
  const t = useTema();
  return (
    <View style={styles.rreshti}>
      <Prekshme
        accessibilityRole={njeEVetme ? "radio" : "checkbox"}
        accessibilityState={njeEVetme ? { selected: zgjedhur } : { checked: zgjedhur }}
        accessibilityLabel={etiketa ? `${teksti}, ${etiketa.toLowerCase()}` : teksti}
        shkalla={1}
        onPress={onPress}
        style={styles.rreshtiIPrekshem}
      >
        <View style={styles.tekstiIRreshtit}>
          <T madhesia={16} pesha={zgjedhur ? "gjysme" : "normal"}>
            {teksti}
          </T>
          {etiketa && (
            <View style={[styles.etiketa, etiketa === "Kryesore" ? { backgroundColor: t.teksti } : { backgroundColor: t.karta2 }]}>
              <T pesha="trashe" madhesia={11.5} ngjyra={etiketa === "Kryesore" ? t.sfondi : t.teksti} maxFontSizeMultiplier={1.3}>
                {etiketa}
              </T>
            </View>
          )}
        </View>
      </Prekshme>
      {bejeKryesore && (
        <Prekshme
          accessibilityRole="button"
          accessibilityLabel={`Bëje ${teksti} fushën kryesore`}
          shkalla={0.95}
          onPress={bejeKryesore}
          style={styles.butoniKryesore}
        >
          <T pesha="gjysme" madhesia={13.5} style={styles.nenvizuar}>
            Bëje kryesore
          </T>
        </Prekshme>
      )}
      <View style={styles.vendiICheck} pointerEvents="none">
        {zgjedhur && <Ikona emri={IKONAT.check} madhesia={18} ngjyra={t.teksti} />}
      </View>
    </View>
  );
}

/** Fleta e zgjedhjes: pageSheet në iPhone, faqe e plotë në Android (si "Filtro" dhe "Shto gjuhë"). */
function Fleta({ hapur, mbyll, children }: { hapur: boolean; mbyll: () => void; children: ReactNode }) {
  return (
    <Modal
      visible={hapur}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      onRequestClose={mbyll}
    >
      {hapur && children}
    </Modal>
  );
}

/**
 * Grup i gjatë (më shumë se 6): rresht me zgjedhjen aktuale + "Ndrysho"; prekja hap fletën. Disa zgjedhje ruhen me
 * "Gati" (X i lë siç ishin); një e vetme ruhet sapo preket dhe fleta mbyllet.
 */
export function ZgjedhjaNeFlete<V>({
  titulli,
  shenimi,
  opsionet,
  zgjedhur,
  ndrysho,
  maks,
  njeEVetme = false,
  kryesore = false,
  bosh,
  emriINjesise,
  placeholder,
  gabim = false,
}: {
  /** Titulli i fletës dhe emri i rreshtit për lexuesin e ekranit, p.sh. "Fushat". */
  titulli: string;
  shenimi?: string;
  opsionet: readonly Opsioni<V>[];
  zgjedhur: readonly V[];
  ndrysho: (lista: V[]) => void;
  maks?: number;
  njeEVetme?: boolean;
  kryesore?: boolean;
  /** Teksti i rreshtit kur s'ka zgjedhje, p.sh. "Zgjidh fushën". */
  bosh: string;
  /** Për butonin "Gati · 2 fusha": [njëjës, shumës]. */
  emriINjesise?: [string, string];
  placeholder: string;
  gabim?: boolean;
}) {
  const t = useTema();
  const [hapur, setHapur] = useState(false);
  const emri = (v: V) => opsionet.find((o) => o.vlera === v)?.emri ?? String(v);
  const emrat = zgjedhur.map(emri);
  const kryesorja = kryesore && emrat.length > 0 ? emrat[0] : null;
  const rreshtiKryesor = kryesorja ?? permbledhja(emrat, bosh);
  const rreshtiDyte = kryesorja
    ? emrat.length > 1
      ? `Edhe: ${emrat.slice(1).join(", ")}`
      : "Kryesore"
    : maks && !njeEVetme && emrat.length > 0
      ? `${emrat.length} nga ${maks}`
      : null;

  return (
    <>
      <Prekshme
        accessibilityRole="button"
        accessibilityLabel={`${titulli}: ${emrat.length ? emrat.join(", ") : bosh}`}
        accessibilityHint="Hap listën për ta ndryshuar"
        shkalla={0.98}
        onPress={() => {
          prekja.zgjedhje();
          setHapur(true);
        }}
        style={[
          styles.rreshtiIZgjedhjes,
          { backgroundColor: t.karta2 },
          gabim && { borderColor: t.keq, borderWidth: 1.5 },
        ]}
      >
        <View style={styles.flex}>
          <T pesha="gjysme" madhesia={16} zbehur={emrat.length === 0}>
            {rreshtiKryesor}
          </T>
          {rreshtiDyte && (
            <T zbehur madhesia={13}>
              {rreshtiDyte}
            </T>
          )}
        </View>
        <T zbehur pesha="gjysme" madhesia={15}>
          {emrat.length ? "Ndrysho" : "Zgjidh"}
        </T>
        <Ikona emri={IKONAT.shigjeta} madhesia={14} ngjyra={t.zbehur} />
      </Prekshme>
      <Fleta hapur={hapur} mbyll={() => setHapur(false)}>
        <PermbajtjaEFletes
          titulli={titulli}
          shenimi={shenimi}
          opsionet={opsionet}
          fillimi={zgjedhur}
          maks={maks}
          njeEVetme={njeEVetme}
          kryesore={kryesore}
          emriINjesise={emriINjesise}
          placeholder={placeholder}
          mbyll={() => setHapur(false)}
          ruaj={(l) => {
            ndrysho(l);
            setHapur(false);
          }}
        />
      </Fleta>
    </>
  );
}

function PermbajtjaEFletes<V>({
  titulli,
  shenimi,
  opsionet,
  fillimi,
  maks,
  njeEVetme,
  kryesore,
  emriINjesise,
  placeholder,
  mbyll,
  ruaj,
}: {
  titulli: string;
  shenimi?: string;
  opsionet: readonly Opsioni<V>[];
  fillimi: readonly V[];
  maks?: number;
  njeEVetme: boolean;
  kryesore: boolean;
  emriINjesise?: [string, string];
  placeholder: string;
  mbyll: () => void;
  ruaj: (l: V[]) => void;
}) {
  const t = useTema();
  const kufijte = useKufijte();
  const [draft, setDraft] = useState<V[]>([...fillimi]);
  const [neKufi, setNeKufi] = useState(false);
  const prek = (v: V) => {
    const e_re = ndryshoZgjedhjen(draft, v, { maks, njeEVetme });
    if (e_re === null) {
      prekja.gabim();
      setNeKufi(true);
      return;
    }
    prekja.zgjedhje();
    setNeKufi(false);
    if (njeEVetme) {
      ruaj(e_re);
      return;
    }
    setDraft(e_re);
  };
  const [njesi, shumes] = emriINjesise ?? ["", ""];
  const teksti =
    draft.length === 0 ? "Gati" : emriINjesise ? `Gati · ${draft.length} ${draft.length === 1 ? njesi : shumes}` : `Gati · ${draft.length}`;

  return (
    <MbiTastiere style={{ backgroundColor: t.sfondi }}>
      <KokaEFletes
        titulli={titulli}
        majtas={njeEVetme ? undefined : { teksti: "Pastro", etiketa: `Pastro ${titulli.toLowerCase()}`, zbehur: draft.length === 0, onPress: () => setDraft([]) }}
        mbyll={mbyll}
      />
      <ScrollMeFusha contentContainerStyle={styles.permbajtja}>
        {shenimi && (
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {shenimi}
          </T>
        )}
        <ListaEZgjedhjes
          opsionet={opsionet}
          zgjedhur={draft}
          onPrek={prek}
          kryesore={kryesore}
          onBejeKryesore={(v) => {
            prekja.zgjedhje();
            setDraft((d) => bejeKryesore(d, v));
          }}
          njeEVetme={njeEVetme}
          placeholder={placeholder}
          etiketaEKerkimit={placeholder.replace(/…$/, "")}
        />
        {neKufi && maks !== undefined && (
          <T madhesia={13} ngjyra={t.keq} accessibilityLiveRegion="polite">
            {`Deri në ${maks}. Hiq një për të zgjedhur tjetër.`}
          </T>
        )}
      </ScrollMeFusha>
      {!njeEVetme && (
        <View style={[styles.fundi, { borderTopColor: t.vija, backgroundColor: t.sfondi, paddingBottom: Math.max(kufijte.bottom, 16) }]}>
          <Prekshme
            accessibilityRole="button"
            accessibilityLabel={teksti}
            onPress={() => {
              prekja.sukses();
              ruaj(draft);
            }}
            style={[styles.kryesor, { backgroundColor: t.teksti }]}
          >
            <T pesha="trashe" madhesia={16} ngjyra={t.sfondi}>
              {teksti}
            </T>
          </Prekshme>
        </View>
      )}
    </MbiTastiere>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chipat: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: LARTESIA_CHIPIT,
    minWidth: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  koka: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titulliIKokes: { flexShrink: 1, textAlign: "center" },
  butoniKokes: { minWidth: 72, minHeight: MIN_PREKJA, justifyContent: "center", alignItems: "center" },
  permbajtja: { padding: 18, gap: 14, paddingBottom: 40 },
  seksioni: { gap: 10 },
  lista: { borderRadius: 16, overflow: "hidden" },
  rreshti: { flexDirection: "row", alignItems: "center", minHeight: 52 },
  rreshtiIPrekshem: { flex: 1, minHeight: 52, justifyContent: "center", paddingLeft: 16, paddingVertical: 8 },
  tekstiIRreshtit: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  etiketa: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  butoniKryesore: { minHeight: MIN_PREKJA, justifyContent: "center", paddingHorizontal: 8 },
  nenvizuar: { textDecorationLine: "underline" },
  vendiICheck: { width: 44, alignItems: "center", justifyContent: "center" },
  rreshtiIZgjedhjes: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  fundi: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  kryesor: { minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
});
