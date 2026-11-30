// Një burim i Mëso-s si kartë e prekshme (bordi, ekrani 16): foto ose ikonë, titulli, kush e ofron, çka dihet për
// certifikatën dhe gjendja jote. Portokallia vetëm për "e nisur" (progres), e gjelbra për "e mbaruar".
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import Prekshme from "@/components/Prekshme";
import { Chip, IKONAT, Ikona, Karta, T } from "@/components/ui";
import type { Burimi, CertifikataEBurimit, LlojiIBurimit } from "@/data/meso/tipet";
import { rrugaMeso } from "@/lib/meso";
import { etiketaEPrejardhjes, idEVideos, type GjendjaEBurimit } from "@/lib/meso-logjika";
import { prekja } from "@/lib/prekja";
import { SHKALLA_TEKSTIT, useTema } from "@/lib/tema";

export const EMRAT_E_LLOJEVE_TE_BURIMIT: Record<LlojiIBurimit, string> = {
  video: "Video",
  playlist: "Seri videosh",
  kurs: "Kurs",
  udhezues: "Udhëzues",
  ushtrime: "Ushtrime",
  test: "Test",
  modul: "Modul",
  rruge: "Rrugë mësimi",
  certifikim: "Certifikim",
  seksion: "Seksion",
};

export const IKONAT_E_MESOS = {
  luaj: { ios: "play.fill", android: "play_arrow" },
  lista: { ios: "play.square.stack.fill", android: "playlist_play" },
  libri: { ios: "book.fill", android: "menu_book" },
  certifikata: { ios: "rosette", android: "workspace_premium" },
  ora: { ios: "clock.fill", android: "schedule" },
} as const;

export const ETIKETA_E_CERTIFIKATES: Record<CertifikataEBurimit, string | null> = {
  falas: "Certifikatë falas",
  "me-pagese": "Certifikata me pagesë",
  "shiko-faqen": "Certifikata: shiko faqen",
  jo: null,
};

export const meGjuhe = (g: Burimi["gjuha"]) => (g === "sq" ? "Shqip" : "Anglisht");

export const metaEBurimit = (b: Burimi) =>
  [EMRAT_E_LLOJEVE_TE_BURIMIT[b.lloji], meGjuhe(b.gjuha), b.koha].filter(Boolean).join(" · ");

const ikonaELlojit = (l: LlojiIBurimit) =>
  l === "video"
    ? IKONAT_E_MESOS.luaj
    : l === "playlist" || l === "rruge"
      ? IKONAT_E_MESOS.lista
      : l === "certifikim"
        ? IKONAT_E_MESOS.certifikata
        : IKONAT_E_MESOS.libri;

/** Fotoja që jep API-ja, ose e videos (img.youtube.com, pa çelës); null kur burimi s'ka foto. */
export function fotojaEBurimit(b: Burimi): string | null {
  if (b.foto) return b.foto;
  const videoId = idEVideos(b.url);
  return videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : null;
}

/** Pa internet ose te burimet pa foto mbetet ikona. */
export function Fotoja({ burimi, gjeresia, lartesia }: { burimi: Burimi; gjeresia: number; lartesia: number }) {
  const t = useTema();
  const foto = fotojaEBurimit(burimi);
  return (
    <View style={[styles.fotoja, { width: gjeresia, height: lartesia, backgroundColor: t.karta2 }]}>
      <Ikona emri={ikonaELlojit(burimi.lloji)} madhesia={20} ngjyra={t.zbehur} />
      {foto && (
        <Image
          source={{ uri: foto }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          accessible={false}
        />
      )}
    </View>
  );
}

export function ShenjaEGjendjes({ gjendja }: { gjendja: GjendjaEBurimit | undefined }) {
  const t = useTema();
  if (!gjendja) return null;
  const mbaruar = gjendja === "mbaruar";
  return (
    <View style={styles.shenja}>
      <Ikona emri={mbaruar ? IKONAT.check : IKONAT_E_MESOS.ora} madhesia={12} ngjyra={mbaruar ? t.ok : t.theksi} />
      <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.caption} ngjyra={mbaruar ? t.okTekst : t.theksi}>
        {mbaruar ? "E mbarove" : "E nisur"}
      </T>
    </View>
  );
}

export default function RreshtiBurimit({ burimi, gjendja }: { burimi: Burimi; gjendja?: GjendjaEBurimit }) {
  const t = useTema();
  const router = useRouter();
  const { puna } = useLocalSearchParams<{ puna?: string }>();
  const certifikata = ETIKETA_E_CERTIFIKATES[burimi.certifikata];
  // Çdo artikull thotë nga vjen; kur "nga" është vetë platforma, s'përsëritet.
  const platforma = etiketaEPrejardhjes(burimi);
  const nenTeksti = [burimi.nga === platforma ? null : burimi.nga, metaEBurimit(burimi)].filter(Boolean).join(" · ");
  return (
    <Prekshme
      onPress={() => {
        prekja.zgjedhje();
        // Puna (kur Mëso u hap për një punë) shkon me burimin: pas "E mbarova" rruga kthehet te ajo punë (UX #10).
        router.push(rrugaMeso(puna ? `/stervitja/meso/burimi/${burimi.id}?puna=${encodeURIComponent(puna)}` : `/stervitja/meso/burimi/${burimi.id}`));
      }}
      accessibilityRole="button"
      accessibilityLabel={[
        burimi.titulli,
        platforma,
        nenTeksti,
        burimi.prejardhja ? null : "E zgjedhur me dorë",
        certifikata,
        gjendja === "mbaruar" ? "E mbarove" : gjendja === "nisur" ? "E nisur" : null,
      ]
        .filter(Boolean)
        .join(". ")}
    >
      <Karta style={styles.karta}>
        <Fotoja burimi={burimi} gjeresia={76} lartesia={54} />
        <View style={styles.info}>
          <T pesha="trashe" madhesia={SHKALLA_TEKSTIT.body} numberOfLines={3}>
            {burimi.titulli}
          </T>
          <T zbehur madhesia={SHKALLA_TEKSTIT.caption}>
            {nenTeksti}
          </T>
          <View style={styles.etiketat}>
            <Chip teksti={platforma} />
            {!burimi.prejardhja && <Chip teksti="E zgjedhur" />}
            {certifikata && <Chip teksti={certifikata} />}
            <ShenjaEGjendjes gjendja={gjendja} />
          </View>
        </View>
        <Ikona emri={IKONAT.shigjeta} madhesia={13} ngjyra={t.zbehur} />
      </Karta>
    </Prekshme>
  );
}

const styles = StyleSheet.create({
  karta: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  fotoja: { borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 3 },
  etiketat: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 3 },
  shenja: { flexDirection: "row", alignItems: "center", gap: 4 },
});
