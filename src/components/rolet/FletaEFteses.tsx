// PP11 ekrani 63 + plani 3.9 E3 + bordi 64b · "Fto kandidatin": lloji (bisedë / apliko / praktiko intervistën), mesazhi i parë me 3 shabllone dhe rregulli
// i anonimitetit. Kontaktet në mesazh i refuzon serveri (KRK01); këtu e tregojmë para se të dërgohet.
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ButoniKryesor, Etiketa, Fusha, Udhezimi } from "@/components/Forma";
import { useNjoftim } from "@/components/Njoftimet";
import Prekshme from "@/components/Prekshme";
import Fleta, { RreshtZgjedhjeje } from "@/components/rolet/Fleta";
import { IKONAT, Ikona, T } from "@/components/ui";
import { kaKontakt, mesazhiIKontaktit } from "@/lib/bisedat-kontakti";
import { ftoKandidatin, type LlojiIFteses } from "@/lib/ftesat";
import { prekja } from "@/lib/prekja";
import { useTema } from "@/lib/tema";

const SHABLLONET = [
  "Përshëndetje! Profili juaj përputhet mirë me këtë pozitë. A jeni i/e interesuar ta diskutojmë?",
  "Na pëlqeu gatishmëria juaj për këtë rol. Do të donim t'ju ftonim të aplikoni.",
  "Kemi disa pyetje për përvojën tuaj me aftësitë e kësaj pozite. Kur keni kohë për një bisedë të shkurtër këtu?",
];
const SHABLLONI_PRAKTIKE =
  "Përshëndetje! Para një bisede, a do ta praktikonit intervistën për këtë pozitë te Karriera? Ne shohim vetëm notën.";

export default function FletaEFteses({
  punaId,
  titulliIPunes,
  kodi,
  etiketa,
  onMbyll,
  onFtuar,
}: {
  punaId: string;
  titulliIPunes: string;
  kodi: string;
  etiketa: string;
  onMbyll: () => void;
  onFtuar: (ftesaId: string) => void;
}) {
  const t = useTema();
  const router = useRouter();
  const njofto = useNjoftim();
  const [lloji, setLloji] = useState<LlojiIFteses>("bisede");
  const [mesazhi, setMesazhi] = useState(SHABLLONET[0]);
  const [duke, setDuke] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const meKontakt = kaKontakt(mesazhi);

  async function fto() {
    if (meKontakt) {
      prekja.gabim();
      return;
    }
    setDuke(true);
    setGabimi(null);
    try {
      const id = await ftoKandidatin(punaId, kodi, lloji, mesazhi);
      prekja.sukses();
      njofto("Ftesa u dërgua", "sukses");
      onFtuar(id);
      router.push({ pathname: "/organizata/ftesat/[id]", params: { id } });
    } catch (e) {
      prekja.gabim();
      setGabimi(e instanceof Error ? e.message : "S'u dërgua. Provo përsëri.");
    } finally {
      setDuke(false);
    }
  }

  return (
    <Fleta
      hapur
      titulli={`Fto ${etiketa}`}
      nentitulli={titulliIPunes}
      onMbyll={onMbyll}
      poshte={<ButoniKryesor teksti="Dërgo ftesën" duke_punuar={duke} joValid={meKontakt} onPress={fto} />}
    >
      <RreshtZgjedhjeje
        teksti="Bisedë"
        pershkrimi="Pyet diçka para se ta ftosh të aplikojë."
        zgjedhur={lloji === "bisede"}
        onPress={() => {
          prekja.zgjedhje();
          setLloji("bisede");
        }}
      />
      <RreshtZgjedhjeje
        teksti="Fto të aplikojë"
        pershkrimi="Kandidati e pranon dhe procesi nis në pipeline."
        zgjedhur={lloji === "apliko"}
        onPress={() => {
          prekja.zgjedhje();
          setLloji("apliko");
        }}
      />
      <RreshtZgjedhjeje
        teksti="Praktiko intervistën"
        pershkrimi="Kandidati praktikon intervistën për këtë pozitë. Ti sheh vetëm notën, jo përgjigjet."
        zgjedhur={lloji === "praktike"}
        onPress={() => {
          prekja.zgjedhje();
          setLloji("praktike");
          if (mesazhi === SHABLLONET[0]) setMesazhi(SHABLLONI_PRAKTIKE);
        }}
      />
      <Etiketa>Mesazhi i parë</Etiketa>
      <Fusha value={mesazhi} onChangeText={setMesazhi} multiline maxLength={500} gabim={meKontakt} style={styles.mesazhi} />
      <Udhezimi shfaq={meKontakt}>{mesazhiIKontaktit("punedhenesi")}</Udhezimi>
      <View style={styles.shabllonet}>
        {SHABLLONET.map((s, i) => (
          <Prekshme
            key={s}
            onPress={() => {
              prekja.zgjedhje();
              setMesazhi(s);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Shablloni ${i + 1}`}
            style={[styles.shablloni, { backgroundColor: t.karta2 }]}
          >
            <T madhesia={13} numberOfLines={2}>
              {s}
            </T>
          </Prekshme>
        ))}
      </View>
      {gabimi ? <Udhezimi shfaq>{gabimi}</Udhezimi> : null}
      <View style={[styles.rregulli, { backgroundColor: t.karta2 }]}>
        <Ikona emri={IKONAT.kycja} madhesia={15} ngjyra={t.zbehur} />
        <T madhesia={13} style={styles.flex}>
          Kandidati mbetet anonim derisa të vendosë vetë. Mos kërko kontakt këtu: numrat, email-et dhe linqet s&apos;dërgohen para zbulimit. Një mesazh deri sa të pranojë.
        </T>
      </View>
    </Fleta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mesazhi: { minHeight: 110, textAlignVertical: "top" },
  shabllonet: { gap: 8 },
  shablloni: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: "center" },
  rregulli: { flexDirection: "row", gap: 10, borderRadius: 14, padding: 12, marginTop: 6 },
});
