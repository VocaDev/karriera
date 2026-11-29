// Krediti i burimeve. YouTube (Developer Policies III.A): app-i duhet t'i lidhë Kushtet e YouTube-it dhe
// Privatësinë e Google-it, dhe të tregojë që videot vijnë nga YouTube. freeCodeCamp dhe OpenLearn: vetëm linke, me kredit.
import * as WebBrowser from "expo-web-browser";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { T } from "@/components/ui";
import { useTema } from "@/lib/tema";

export const KUSHTET_E_YOUTUBE = "https://www.youtube.com/t/terms";
export const PRIVATESIA_E_GOOGLE = "https://policies.google.com/privacy";

function Lidhja({ teksti, url }: { teksti: string; url: string }) {
  const t = useTema();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={teksti}
      onPress={() => {
        WebBrowser.openBrowserAsync(url).catch(() => {
          Linking.openURL(url).catch(() => {});
        });
      }}
      style={styles.lidhja}
    >
      <T pesha="gjysme" madhesia={12.5} ngjyra={t.teksti} style={styles.nenvizuar}>
        {teksti}
      </T>
    </Pressable>
  );
}

export function LidhjetEYouTube() {
  return (
    <View>
      <T zbehur madhesia={12.5}>
        Videot vijnë nga YouTube (YouTube API Services). Duke i hapur, pranon Kushtet e YouTube-it.
      </T>
      <View style={styles.lidhjet}>
        <Lidhja teksti="Kushtet e YouTube-it" url={KUSHTET_E_YOUTUBE} />
        <Lidhja teksti="Privatësia e Google-it" url={PRIVATESIA_E_GOOGLE} />
      </View>
    </View>
  );
}

export default function Atribuimi() {
  return (
    <View style={styles.atribuimi}>
      <T zbehur madhesia={12.5}>
        Burimet janë të ofruesve të tyre dhe hapen te faqet e tyre: Microsoft Learn, YouTube, freeCodeCamp
        (© freeCodeCamp.org) dhe OpenLearn (© The Open University). Karriera s&apos;lidhet me ta.
      </T>
      <LidhjetEYouTube />
    </View>
  );
}

const styles = StyleSheet.create({
  atribuimi: { gap: 8, marginTop: 6 },
  lidhjet: { flexDirection: "row", flexWrap: "wrap", columnGap: 18 },
  lidhja: { minHeight: 44, justifyContent: "center" },
  nenvizuar: { textDecorationLine: "underline" },
});
