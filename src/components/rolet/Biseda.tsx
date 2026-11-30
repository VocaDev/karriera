// Biseda anonime e një ftese (plani 3.9, C2/E2): flluskat, mesazhet e sistemit dhe kompozitori me mesazhin e kontakteve.
// Flluskat e mia: ngjyra e tekstit si sfond; të tjerat: karta2. Portokallia s'përdoret këtu (vetëm për progresin).
// Realtime (INSERT) + rileximi kur kthehet app-i ose interneti; klienti_id e pengon dyfishimin pas rrjetit të dobët.
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AppState, StyleSheet, TextInput, View, type ScrollViewInstance } from "react-native";

import Prekshme from "@/components/Prekshme";
import { IKONAT, Ikona, T } from "@/components/ui";
import { Pulsi, Vije } from "@/components/Skeleti";
import { type CelesiIMesazhit } from "@/lib/bisedat-historia";
import { kaKontakt, mesazhiIKontaktit } from "@/lib/bisedat-kontakti";
import {
  bashkoMesazhet,
  degjoMesazhet,
  dergoMesazhin,
  mesazhetEFteses,
  shenojeLexuar,
  TEKSTET_E_DERGIMIT,
  type Mesazhi,
} from "@/lib/ftesat";
import type { Ana } from "@/lib/pipeline";
import { prekja } from "@/lib/prekja";
import { KOHA_E_LEXIMIT, meKohe, useRrjeti } from "@/lib/rrjeti";
import { hijaELehte, SHKRONJAT, useTema } from "@/lib/tema";
import { uuidIRi } from "@/lib/uuid";

type NeDergim = { klienti_id: string; teksti: string; gjendja: "po_dergohet" | "deshtoi" };

/** Mesazhet + dërgimi për një ftesë. `kurVjenSistemi`: një mesazh sistemi (faza, zbulimi, bllokimi) erdhi me Realtime. */
export function useBiseda(ftesaId: string, kurVjenSistemi?: () => void) {
  const sistemiRef = useRef(kurVjenSistemi);
  useEffect(() => {
    sistemiRef.current = kurVjenSistemi;
  }, [kurVjenSistemi]);
  const [mesazhet, setMesazhet] = useState<Mesazhi[] | null>(null);
  const [neDergim, setNeDergim] = useState<NeDergim[]>([]);
  const [gabimiILeximit, setGabimiILeximit] = useState<string | null>(null);
  const [gabimiIFaqes, setGabimiIFaqes] = useState(false);
  const [para, setPara] = useState<CelesiIMesazhit | null>(null);
  const [ngarkonMeHeret, setNgarkonMeHeret] = useState(false);
  const radha = useRef(0);
  const poLexonMeHeret = useRef(false);

  const lexo = useCallback(async () => {
    const kerkesa = ++radha.current;
    try {
      const m = await meKohe(mesazhetEFteses(ftesaId), KOHA_E_LEXIMIT);
      if (kerkesa !== radha.current) return;
      setMesazhet((v) => bashkoMesazhet(v ?? [], m.mesazhet));
      setPara(m.para);
      setNeDergim((d) => d.filter((x) => !m.mesazhet.some((r) => r.klienti_id === x.klienti_id)));
      setGabimiILeximit(null);
      shenojeLexuar(ftesaId).catch(() => {});
    } catch (e) {
      if (kerkesa === radha.current) setGabimiILeximit(e instanceof Error ? e.message : "S'u lexuan mesazhet");
    }
  }, [ftesaId]);

  async function lexoMeHeret() {
    if (!para || poLexonMeHeret.current) return;
    poLexonMeHeret.current = true;
    const kerkesa = radha.current;
    setNgarkonMeHeret(true);
    setGabimiIFaqes(false);
    try {
      const faqe = await meKohe(mesazhetEFteses(ftesaId, para), KOHA_E_LEXIMIT);
      setMesazhet((v) => bashkoMesazhet(v ?? [], faqe.mesazhet));
      if (kerkesa === radha.current) setPara(faqe.para);
    } catch {
      setGabimiIFaqes(true);
    } finally {
      poLexonMeHeret.current = false;
      setNgarkonMeHeret(false);
    }
  }

  // Leximi: kur hapet ekrani (dhe kur kthehet), kur app-i vjen në plan të parë dhe kur kthehet interneti.
  useFocusEffect(
    useCallback(() => {
      lexo();
    }, [lexo]),
  );

  useEffect(() => {
    const shkeputu = degjoMesazhet(ftesaId, (m) => {
      setMesazhet((v) => bashkoMesazhet(v ?? [], [m]));
      setNeDergim((d) => d.filter((x) => x.klienti_id !== m.klienti_id));
      shenojeLexuar(ftesaId).catch(() => {});
      if (m.ana === "sistemi") sistemiRef.current?.();
    });
    const aplikacioni = AppState.addEventListener("change", (g) => {
      if (g === "active") lexo();
    });
    return () => {
      shkeputu();
      aplikacioni.remove();
    };
  }, [ftesaId, lexo]);

  useRrjeti(() => {
    lexo();
  });

  return { mesazhet, neDergim, setNeDergim, setMesazhet, gabimiILeximit, lexo, lexoMeHeret, kaMeHeret: para !== null, ngarkonMeHeret, gabimiIFaqes };
}

export function Flluska({ mesazhi, imi }: { mesazhi: Mesazhi; imi: boolean }) {
  const t = useTema();
  if (mesazhi.ana === "sistemi") {
    return (
      <T zbehur madhesia={12.5} style={styles.sistemi} accessibilityRole="text">
        {mesazhi.teksti}
      </T>
    );
  }
  const ora = mesazhi.krijuar_me ? new Date(mesazhi.krijuar_me) : null;
  return (
    <View
      style={[styles.flluska, imi ? [styles.eMia, { backgroundColor: t.teksti }] : [styles.eTjetrit, { backgroundColor: t.karta, boxShadow: hijaELehte(t) }]]}
      accessible
      accessibilityLabel={`${imi ? "Ti" : "Pala tjetër"}: ${mesazhi.teksti}`}
    >
      <T madhesia={14.5} ngjyra={imi ? t.sfondi : t.teksti} selectable style={styles.rreshtimi}>
        {mesazhi.teksti}
      </T>
      {ora && !Number.isNaN(ora.getTime()) && (
        <T madhesia={12} ngjyra={imi ? t.sfondi : t.zbehur} style={styles.ora}>
          {`${String(ora.getHours()).padStart(2, "0")}:${String(ora.getMinutes()).padStart(2, "0")}`}
        </T>
      )}
    </View>
  );
}

export function FlluskaNeDergim({ d, onProvo }: { d: NeDergim; onProvo: () => void }) {
  const t = useTema();
  return (
    <View style={[styles.flluska, styles.eMia, { backgroundColor: t.teksti, opacity: 0.6 }]}>
      <T madhesia={14.5} ngjyra={t.sfondi} style={styles.rreshtimi}>
        {d.teksti}
      </T>
      {d.gjendja === "po_dergohet" ? (
        <T madhesia={12} ngjyra={t.sfondi} style={styles.ora}>
          Po dërgohet…
        </T>
      ) : (
        <Prekshme onPress={onProvo} accessibilityRole="button" accessibilityLabel="S'u dërgua. Provo përsëri" hitSlop={8}>
          <T pesha="gjysme" madhesia={12} ngjyra={t.sfondi} style={styles.ora}>
            S&apos;u dërgua · Provo përsëri
          </T>
        </Prekshme>
      )}
    </View>
  );
}

/** Kompozitori: fusha + butoni 44 pt. Kontaktet para zbulimit: teksti mbetet, mesazhi del poshtë (3.7). */
export function Kompozitori({
  ftesaId,
  ana,
  zbuluar,
  biseda,
  onNdajIdentitetin,
  scrollRef,
}: {
  ftesaId: string;
  ana: Ana;
  zbuluar: boolean;
  biseda: ReturnType<typeof useBiseda>;
  onNdajIdentitetin?: () => void;
  scrollRef?: RefObject<ScrollViewInstance | null>;
}) {
  const t = useTema();
  const [teksti, setTeksti] = useState("");
  const [paralajmerimi, setParalajmerimi] = useState<string | null>(null);
  const [kontakt, setKontakt] = useState(false);
  const duke = useRef(false);

  async function dergo(tekstiIDerguar: string, klientiId: string) {
    biseda.setNeDergim((d) => [...d.filter((x) => x.klienti_id !== klientiId), { klienti_id: klientiId, teksti: tekstiIDerguar, gjendja: "po_dergohet" }]);
    setTimeout(() => scrollRef?.current?.scrollToEnd({ animated: true }), 50);
    for (let prova = 0; prova < 3; prova++) {
      try {
        const r = await dergoMesazhin(ftesaId, tekstiIDerguar, klientiId);
        biseda.setNeDergim((d) => d.filter((x) => x.klienti_id !== klientiId));
        if (r.ok) {
          biseda.setMesazhet((v) => bashkoMesazhet(v ?? [], [r.mesazhi]));
          return true;
        }
        prekja.gabim();
        if (r.gabimi === "kontakt") {
          setKontakt(true);
          setParalajmerimi(mesazhiIKontaktit(ana));
        } else {
          setParalajmerimi(TEKSTET_E_DERGIMIT[r.gabimi]);
        }
        setTeksti(tekstiIDerguar);
        return false;
      } catch {
        await new Promise((ok) => setTimeout(ok, 800 * (prova + 1)));
      }
    }
    biseda.setNeDergim((d) => d.map((x) => (x.klienti_id === klientiId ? { ...x, gjendja: "deshtoi" } : x)));
    prekja.gabim();
    return false;
  }

  async function prekDergo() {
    const v = teksti.trim();
    if (!v || duke.current) return;
    if (!zbuluar && kaKontakt(v)) {
      prekja.gabim();
      setKontakt(true);
      setParalajmerimi(mesazhiIKontaktit(ana));
      return;
    }
    duke.current = true;
    setParalajmerimi(null);
    setKontakt(false);
    setTeksti("");
    await dergo(v, uuidIRi());
    duke.current = false;
  }

  return (
    <View style={[styles.kompozitori, { borderTopColor: t.vija, backgroundColor: t.sfondi }]}>
      <View style={styles.rreshtiIKompozitorit}>
        <TextInput
          value={teksti}
          onChangeText={(v) => {
            setTeksti(v);
            if (paralajmerimi) {
              setParalajmerimi(null);
              setKontakt(false);
            }
          }}
          placeholder="Shkruaj një mesazh"
          placeholderTextColor={t.zbehur}
          multiline
          maxLength={2000}
          accessibilityLabel="Mesazhi"
          style={[styles.fusha, { backgroundColor: t.karta, color: t.teksti, fontFamily: SHKRONJAT.normal, boxShadow: hijaELehte(t) }]}
        />
        <Prekshme
          onPress={prekDergo}
          accessibilityRole="button"
          accessibilityLabel="Dërgo"
          accessibilityState={{ disabled: !teksti.trim() }}
          shkalla={0.9}
          style={[styles.dergo, { backgroundColor: teksti.trim() ? t.teksti : t.karta2 }]}
        >
          <Ikona emri={{ ios: "arrow.up", android: "arrow_upward" }} madhesia={18} ngjyra={teksti.trim() ? t.sfondi : t.zbehur} />
        </Prekshme>
      </View>
      {paralajmerimi ? (
        <View style={styles.paralajmerimi} accessibilityLiveRegion="polite">
          <T madhesia={13} zbehur>
            {paralajmerimi}
          </T>
          {kontakt && ana === "kandidati" && onNdajIdentitetin ? (
            <Prekshme onPress={onNdajIdentitetin} accessibilityRole="button" hitSlop={6} style={styles.lidhja}>
              <T pesha="gjysme" madhesia={13.5}>
                Ndaj identitetin
              </T>
              <Ikona emri={IKONAT.shigjeta} madhesia={12} ngjyra={t.zbehur} />
            </Prekshme>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function NgarkimiIMesazheve() {
  return (
    // Skeleti në formën e bisedës (flluska majtas dhe djathtas), jo rrotë.
    <Pulsi>
      <View style={styles.ngarkimiSkelet} accessible accessibilityLabel="Po lexohen mesazhet">
        <View style={styles.skeletMajtas}>
          <Vije gjeresia="70%" lartesia={40} rrezja={14} />
        </View>
        <View style={styles.skeletDjathtas}>
          <Vije gjeresia="55%" lartesia={32} rrezja={14} />
        </View>
        <View style={styles.skeletMajtas}>
          <Vije gjeresia="62%" lartesia={52} rrezja={14} />
        </View>
      </View>
    </Pulsi>
  );
}

const styles = StyleSheet.create({
  sistemi: { textAlign: "center", marginVertical: 6, paddingHorizontal: 24 },
  // Bordi `.bub`: 84%, rreze 16, cepi i bishtit 4, 10/14, 14.5 me rresht 1.4. Të miat: ngjyra e tekstit; të tjerat: surface.
  flluska: { maxWidth: "84%", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  eMia: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  eTjetrit: { alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  rreshtimi: { lineHeight: 20 },
  ora: { alignSelf: "flex-end", opacity: 0.7 },
  kompozitori: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, gap: 6 },
  rreshtiIKompozitorit: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  fusha: {
    flex: 1,
    // Bordi `.field` (dir-d): surface, rreze 16, hije e lehtë, pa kufi; 50 lartë në një rresht.
    minHeight: 50,
    maxHeight: 140,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 16,
  },
  dergo: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  paralajmerimi: { gap: 4, paddingHorizontal: 6 },
  lidhja: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32 },
  ngarkimiSkelet: { paddingVertical: 16, paddingHorizontal: 16, gap: 10 },
  skeletMajtas: { alignItems: "flex-start" },
  skeletDjathtas: { alignItems: "flex-end" },
});
