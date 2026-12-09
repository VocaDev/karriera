// PDF-ja e CV-së: krijohet me expo-print dhe ndahet me fletën e sistemit (expo-sharing).
//
// Pse jo `shareAsync(file.uri)` direkt: në Android (Expo Go) skedari i expo-print-it shkruhet në cache-in e app-it pritës,
// jashtë dosjeve të lejuara për projektin, dhe expo-sharing e refuzon ("Not allowed to read file under given URL").
// Prandaj PDF-ja kthehet si base64 dhe e shkruajmë vetë me expo-file-system te `Paths.cache` (dosja e projektit),
// me një emër të lexueshëm. Çdo hap ka gabimin e vet, që mesazhi të thotë çka dështoi.
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { A4 } from "@/lib/cv-dizajnet";

export type HapiIPdf = "krijimi" | "ndarja";

export class GabimPdf extends Error {
  constructor(
    readonly hapi: HapiIPdf,
    message: string,
  ) {
    super(message);
    this.name = "GabimPdf";
  }
}

export const MESAZHET_E_PDF: Record<HapiIPdf | "paNdarje", string> = {
  krijimi: "S'u krijua PDF-ja. Provo përsëri.",
  ndarja: "PDF-ja u krijua, por s'u hap fleta për ta ruajtur ose ndarë. Provo përsëri.",
  paNdarje: "Ky telefon s'e lejon ndarjen e skedarëve nga app-i.",
};

// Vetëm në zhvillim: kodi dhe mesazhi i modulit (shtigje skedarësh), kurrë HTML-ja ose përmbajtja e CV-së.
function regjistro(hapi: string, e: unknown) {
  if (!__DEV__) return;
  const g = e as { code?: string; message?: string };
  console.warn("[cv-pdf]", hapi, g?.code ?? "", g?.message ?? String(e));
}

/** Shkruan PDF-në te cache-i i projektit me emrin `emri`. Kthen uri-në, ose null nëse s'u shkrua (përdoret origjinali). */
async function ruajNeCache(base64: string, emri: string): Promise<string | null> {
  try {
    const skedari = new File(Paths.cache, emri);
    skedari.create({ overwrite: true });
    await skedari.write(base64, { encoding: "base64" });
    return skedari.uri;
  } catch (e) {
    regjistro("ruajtja", e);
    return null;
  }
}

/** Krijon PDF-në nga `html` dhe hap fletën e sistemit (Ruaj te Skedarët / Drive, WhatsApp, Email…). */
export async function krijoDheNdajPdf(html: string, emri: string, titulli: string): Promise<void> {
  let rezultati: Print.FilePrintResult;
  try {
    rezultati = await Print.printToFileAsync({ html, ...A4, base64: true });
  } catch (e) {
    regjistro("krijimi", e);
    throw new GabimPdf("krijimi", MESAZHET_E_PDF.krijimi);
  }

  const uri = (rezultati.base64 ? await ruajNeCache(rezultati.base64, emri) : null) ?? rezultati.uri;
  if (uri !== rezultati.uri) {
    try {
      new File(rezultati.uri).delete(); // kopja e expo-print-it s'duhet më
    } catch {
      // sistemi e pastron cache-in vetë
    }
  }

  if (!(await Sharing.isAvailableAsync())) throw new GabimPdf("ndarja", MESAZHET_E_PDF.paNdarje);
  try {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: titulli, UTI: "com.adobe.pdf" });
  } catch (e) {
    regjistro("ndarja", e);
    throw new GabimPdf("ndarja", MESAZHET_E_PDF.ndarja);
  }
}
