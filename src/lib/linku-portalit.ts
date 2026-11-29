// Linqet e portaleve që Karriera i importon (KosovaJob, Telegrafi Jobs, APRK): cila shpallje është, dhe a është fare
// shpallje. Pa asnjë import (testet e Node-it e provojnë direkt). Linku vjen i kanonizuar nga kontrolloLinkun (punet.ts).

export type PortaliILinkut = "kosovajob" | "telegrafi" | "aprk" | "portalpune" | "ofertapune";

/** Shpallja e një portali të njohur: e njëjta si punet.portali + punet.id_e_jashtme te importi. */
export type ShpalljaEPortalit = { portali: PortaliILinkut; id_e_jashtme: string };

function pjeset(linku: string): { hosti: string; rruga: string; pyetja: string } | null {
  const m = /^https:\/\/([^/?#:]+)(?::\d+)?([^?#]*)(\?[^#]*)?/i.exec(linku);
  return m ? { hosti: m[1].toLowerCase().replace(/^www\./, ""), rruga: m[2] || "/", pyetja: m[3] ?? "" } : null;
}

/**
 * Id-ja e shpalljes nga linku, kur linku e ka: kosovajob.com/jobs?id=N, jobs.telegrafi.com/…/jobs/<titulli>-<32 hex>,
 * aprk.rks-gov.net/JobSeeker/VacancyDetailsOpen/N, portalpune.com/jobs/N-…. Linku me slug te KosovaJob
 * (/kompania/titulli) s'e ka id-në: null (krahasohet vetëm sipas linkut, ose sipas id-së që kthen serveri).
 */
export function shpalljaNgaLinku(linku: string): ShpalljaEPortalit | null {
  const p = pjeset(linku);
  if (!p) return null;
  if (p.hosti === "kosovajob.com" && /^\/jobs\/?$/.test(p.rruga)) {
    const id = /[?&]id=(\d{1,10})(?:&|$)/.exec(p.pyetja)?.[1];
    return id ? { portali: "kosovajob", id_e_jashtme: id } : null;
  }
  if (p.hosti === "jobs.telegrafi.com") {
    const id = /^\/companies\/[a-z0-9-]+\/jobs\/[a-z0-9-]*?-?([0-9a-f]{32})$/.exec(p.rruga)?.[1];
    return id ? { portali: "telegrafi", id_e_jashtme: id } : null;
  }
  if (p.hosti === "aprk.rks-gov.net") {
    const id = /^\/jobseeker\/vacancydetailsopen\/(\d{1,10})$/i.exec(p.rruga)?.[1];
    return id ? { portali: "aprk", id_e_jashtme: id } : null;
  }
  if (p.hosti === "portalpune.com") {
    const id = /^\/jobs\/(\d{1,10})-/.exec(p.rruga)?.[1];
    return id ? { portali: "portalpune", id_e_jashtme: id } : null;
  }
  return null;
}

/**
 * Faqe që qartë s'janë një shpallje e vetme (faqja kryesore, listat, kërkimi, profili i kompanisë): s'ia vlen një
 * lexim me AI. Kthen fjalinë për përdoruesin, ose null kur linku mund të jetë shpallje.
 */
export function eshteFaqeJoShpallje(linku: string): string | null {
  const p = pjeset(linku);
  if (!p) return null;
  const rruga = p.rruga.replace(/\/+$/, "") || "/";
  const lista = "Ky link është një listë punësh, jo një shpallje. Hape shpalljen që të intereson dhe kopjo linkun e saj.";
  if (rruga === "/" && !/[?&]id=\d/.test(p.pyetja)) {
    return "Ky është linku i faqes kryesore, jo i një shpallje. Hape shpalljen dhe kopjo linkun e saj.";
  }
  if (p.hosti === "kosovajob.com" && (rruga === "/jobs" ? !/[?&]id=\d/.test(p.pyetja) : /^\/(search|kerko|kategori\w*|qyteti?|city|companies|kompanit\w*)(\/|$)/i.test(rruga))) {
    return lista;
  }
  if (p.hosti === "jobs.telegrafi.com" && !/^\/companies\/[^/]+\/jobs\/[^/]+$/.test(rruga)) return lista;
  if (p.hosti === "aprk.rks-gov.net" && !/^\/jobseeker\/vacancydetailsopen\/\d+$/i.test(rruga)) return lista;
  if (/(^|\.)linkedin\.com$/.test(p.hosti) && /^\/jobs\/?(search|collections)?\/?$/.test(rruga)) return lista;
  return null;
}
