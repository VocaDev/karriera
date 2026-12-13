// Faqet ligjore publike (GitHub Pages nga docs/ligjore/, .github/workflows/pages.yml).
// Të njëjtat URL shkojnë te Google Play Console: politika e privatësisë dhe kërkesa për fshirjen e llogarisë.
import * as WebBrowser from "expo-web-browser";

const BAZA = "https://vocadev.github.io/karriera";

export const FAQET_LIGJORE = {
  privatesia: `${BAZA}/privatesia.html`,
  fshirja: `${BAZA}/fshi-llogarine.html`,
} as const;

/** Hap faqen në shfletuesin brenda app-it. Hedh gabim kur s'hapet; ekrani e tregon me njoftim. */
export async function hapFaqenLigjore(faqja: keyof typeof FAQET_LIGJORE): Promise<void> {
  await WebBrowser.openBrowserAsync(FAQET_LIGJORE[faqja]);
}
