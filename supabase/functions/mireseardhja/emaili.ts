// Email-i i mirëseardhjes: një letër e shkurtër nga ekipi, me tre hapa (27.12). Pa emra të zhvilluesve. Funksion i pastër: pa rrjet.
// Tabela dhe stile inline (Gmail, Outlook). Vizatimet lexohen nga repo-ja publike: supabase/templates/mireseardhja/.
// Historia e katër muajve është e vërtetë: BISEDAT.md, Biseda 1.

export type LlojiILlogarise = "kerkues" | "punedhenes";
export type Marresi = { lloji: LlojiILlogarise; emri: string; organizata: string };
export type Emaili = { subjekti: string; html: string; teksti: string };

const FIGURAT = "https://raw.githubusercontent.com/VocaDev/karriera/main/supabase/templates";
const HAP_APPIN = "https://vocadev.github.io/karriera/hap.html";
const PRIVATESIA = "https://vocadev.github.io/karriera/privatesia.html";

/**
 * Emri i shkruan vetë kush regjistrohet, prandaj s'i besohet: vetëm shkronja, hapësirë, apostrof dhe vizë. Kështu askush
 * s'e përdor email-in tonë për të dërguar linqe ose tekst të vetin te një adresë e huaj.
 */
export function emriIPare(v: unknown): string {
  if (typeof v !== "string") return "";
  const pjesa = v.normalize("NFC").trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}][\p{L}'’-]{1,23}$/u.test(pjesa) ? pjesa : "";
}

/** Emri i kompanisë: shkronja, numra dhe pak shenja; diçka që duket si link ose email → bosh. */
export function emriIKompanise(v: unknown): string {
  if (typeof v !== "string") return "";
  const e = v.normalize("NFC").trim().replace(/\s+/g, " ");
  if (e.length < 2 || e.length > 48 || /https?|www|\/|@|\p{L}\.\p{Ll}{2,}/iu.test(e.replace(/\b(sh\.?p\.?k|sh\.?a|l\.?l\.?c)\b\.?/giu, ""))) return "";
  return /^[\p{L}\p{N}][\p{L}\p{N} .&'’-]*$/u.test(e) ? e : "";
}

export function pastro(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type Permbajtja = {
  subjekti: string;
  paraqitja: string; // rreshti që shihet te lista e email-eve
  figura: string;
  alt: string;
  titulli: string;
  letra: string[];
  hapat: { figura: string; titulli: string; teksti: string }[];
  keshilla: { titulli: string; teksti: string };
  mbyllja: string[];
  ps: string;
  anglisht: string;
  pse: string;
};

export function permbajtja(m: Marresi): Permbajtja {
  if (m.lloji === "punedhenes") {
    const k = emriIKompanise(m.organizata);
    return {
      subjekti: k ? `Mirë se erdhët në Karriera, ${k} 👋` : "Mirë se erdhët në Karriera 👋",
      paraqitja: "Dy fjalë nga ne dhe tre hapa deri te kandidati i parë.",
      figura: "hero-punedhenes.gif",
      alt: "Unaza e Karrierës ju përshëndet",
      titulli: k ? `Mirë se erdhët, ${k}!` : "Mirë se erdhët!",
      letra: [
        "Karrierën e ndërtuam ne, dy studentë në Mitrovicë. Na vjen mirë që jeni këtu.",
        "Një CV tregon pak. Në Karriera shihni sa është gati një kandidat për pozitën tuaj, çka di dhe çka i mungon. Emri i tij mbetet i fshehur derisa ta pranojë vetë ftesën.",
      ],
      hapat: [
        { figura: "kompania.png", titulli: "Na tregoni kush jeni", teksti: "Numri i biznesit dhe domeni. Çdo kompani e kontrollojmë me dorë." },
        { figura: "pozita.png", titulli: "Shtoni pozitën e parë", teksti: "Çka do të bëjë personi dhe çka duhet të dijë." },
        { figura: "ftesa.png", titulli: "Ftoni kandidatët", teksti: "Pas verifikimit, me një prekje. Bisedoni brenda app-it." },
      ],
      keshilla: {
        titulli: "Një këshillë e vogël",
        teksti: "Shkruani vetëm çka ju duhet vërtet. Pesë kërkesa të qarta thonë më shumë se pesëmbëdhjetë.",
      },
      mbyllja: ["Keni pyetje për verifikimin, ose diçka s'punon? Thjesht përgjigjuni këtu. I lexojmë të gjitha."],
      ps: "Nëse punësoni dikë përmes Karrierës, na tregoni. Do të na bëhet dita.",
      anglisht: "Welcome to Karriera! Add your company details, post your first position and, once verified, invite candidates. Questions? Just reply.",
      pse: "Ky email ju erdhi vetëm një herë, sepse hapët një llogari kompanie në Karriera.",
    };
  }
  const e = emriIPare(m.emri);
  return {
    subjekti: e ? `${e}, mirë se erdhe në Karriera 👋` : "Mirë se erdhe në Karriera 👋",
    paraqitja: "Dy fjalë nga ne dhe tre hapa për të nisur.",
    figura: "hero-kerkues.gif",
    alt: "Unaza e Karrierës të përshëndet",
    titulli: e ? `Hej ${e}, mirë se erdhe!` : "Hej, mirë se erdhe!",
    letra: [
      "Karrierën e ndërtuam ne, dy studentë në Mitrovicë.",
      "Para se ta nisnim, folëm me njerëz që kërkonin punë. Njëri kishte kaluar katër muaj duke u përgatitur për një vend pune, dhe vetëm në fund e kuptoi që s'ishte për të. Karriera është këtu që kjo të mos të ndodhë ty.",
    ],
    hapat: [
      { figura: "cv.png", titulli: "Ngarko CV-në", teksti: "Të themi çka është mirë dhe çka duhet ndrequr. Pa të gjykuar." },
      { figura: "pune.png", titulli: "Zgjidh një punë", teksti: "Shih sa je gati dhe çka të mungon, para se të aplikosh." },
      { figura: "intervista.png", titulli: "Fol me Artën", teksti: "Intervistë prove. Gabo këtu, që të mos gabosh atje." },
    ],
    keshilla: {
      titulli: "Këshilla e parë",
      teksti: "Në intervistë lejohet të thuash «Më lër pak ta mendoj». Është shenjë qetësie, jo dobësie.",
    },
    mbyllja: ["Diçka s'punon, ose do vetëm të na tregosh si po shkon? Thjesht përgjigju këtu. I lexojmë të gjitha."],
    ps: "Kur ta marrësh punën, na shkruaj. Do të na bëhet dita.",
    anglisht: "Welcome to Karriera! Upload your CV, pick a job to see how ready you are, and practise the interview with Arta. Questions? Just reply.",
    pse: "Ky email të erdhi vetëm një herë, sepse hape një llogari në Karriera.",
  };
}

const F = "font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;";

export function ndertoEmailin(m: Marresi): Emaili {
  const p = permbajtja(m);
  const h = pastro;
  const paragraf = (t: string, poshte = 16) =>
    `<tr><td class="k-teksti" style="${F}font-size:16px;line-height:26px;color:#141414;padding-bottom:${poshte}px;">${h(t)}</td></tr>`;
  const hapi = (x: Permbajtja["hapat"][number], i: number) => `
<tr><td style="padding-bottom:18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="88" valign="middle"><img src="${FIGURAT}/mireseardhja/${x.figura}" width="72" height="72" alt="" style="display:block;width:72px;height:72px;border:0;"></td>
<td valign="middle" class="k-teksti" style="${F}color:#141414;"><div style="font-size:17px;line-height:24px;font-weight:700;"><span class="k-num" style="color:#B93F0A;">${i + 1}.</span> ${h(x.titulli)}</div><div class="k-zbehur" style="font-size:15px;line-height:22px;color:#66635E;">${h(x.teksti)}</div></td>
</tr></table></td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="sq"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${h(p.titulli)}</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700;800&amp;display=swap" rel="stylesheet">
<style>
@media (max-width:520px){.k-trupi{padding:28px 22px 26px 22px !important;}.k-titulli{font-size:26px !important;line-height:32px !important;}}
@media (prefers-color-scheme:dark){.k-sfondi{background-color:#0E0E0F !important;}.k-karta{background-color:#1A1A1C !important;}.k-teksti,.k-titulli{color:#F4F4F5 !important;}.k-zbehur{color:#A9A9B0 !important;}.k-num{color:#FF7A3D !important;}.k-vija{border-color:#2E2E31 !important;}.k-shenim{background-color:#2B1A10 !important;}.k-butoni{background-color:#F4F4F5 !important;}.k-butoni a{color:#0E0E0F !important;}}
</style></head>
<body class="k-sfondi" style="margin:0;padding:0;background-color:#F5F5F4;">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#F5F5F4;opacity:0;">${h(p.paraqitja)}${"&#8199;&#847;".repeat(40)}</div>
<table role="presentation" class="k-sfondi" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5F5F4;"><tr><td align="center" style="padding:28px 12px 36px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td style="padding:0 6px 16px 6px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px;"><img src="${FIGURAT}/unaza-96.png" width="30" height="30" alt="" style="display:block;width:30px;height:30px;border-radius:8px;border:0;"></td>
<td class="k-teksti" style="${F}font-size:19px;line-height:24px;font-weight:800;letter-spacing:-0.4px;color:#141414;">Karriera</td></tr></table></td></tr>
<tr><td class="k-karta" style="background-color:#FFFFFF;border-radius:24px;overflow:hidden;">
<img src="${FIGURAT}/mireseardhja/${p.figura}" width="600" alt="${h(p.alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:24px 24px 0 0;${F}font-size:16px;color:#66635E;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="k-trupi" style="padding:36px 40px 34px 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td class="k-titulli" style="${F}font-size:30px;line-height:37px;font-weight:800;letter-spacing:-0.8px;color:#141414;padding-bottom:16px;">${h(p.titulli)}</td></tr>
${p.letra.map((t, i) => paragraf(t, i === p.letra.length - 1 ? 28 : 12)).join("\n")}
${p.hapat.map(hapi).join("")}
<tr><td align="center" style="padding:10px 0 32px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" class="k-butoni" bgcolor="#141414" style="background-color:#141414;border-radius:999px;"><a href="${HAP_APPIN}" target="_blank" style="display:inline-block;padding:16px 36px;${F}font-size:16px;line-height:20px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:999px;">Hape Karrierën</a></td></tr></table></td></tr>
<tr><td style="padding-bottom:28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="k-shenim" style="background-color:#FDE8DA;border-radius:18px;padding:18px 20px;"><div class="k-num" style="${F}font-size:14px;line-height:20px;font-weight:700;color:#B93F0A;padding-bottom:4px;">${h(p.keshilla.titulli)}</div><div class="k-teksti" style="${F}font-size:16px;line-height:25px;color:#141414;">${h(p.keshilla.teksti)}</div></td></tr></table></td></tr>
${p.mbyllja.map((t) => paragraf(t, 18)).join("\n")}
<tr><td style="padding-bottom:22px;"><img src="${FIGURAT}/mireseardhja/firma.png" width="250" alt="Ekipi i Karrierës" style="display:block;width:250px;height:auto;border:0;margin-left:-4px;${F}font-size:22px;color:#141414;"></td></tr>
<tr><td class="k-zbehur k-vija" style="border-top:1px solid #E4E2DE;padding-top:18px;${F}font-size:15px;line-height:23px;color:#66635E;"><strong class="k-teksti" style="color:#141414;">P.S.</strong> ${h(p.ps)}</td></tr>
</table></td></tr></table></td></tr>
<tr><td class="k-zbehur" lang="en" style="padding:22px 6px 0 6px;${F}font-size:13px;line-height:20px;color:#66635E;"><strong class="k-teksti" style="color:#141414;">English:</strong> ${h(p.anglisht)}</td></tr>
<tr><td class="k-zbehur" style="padding:14px 6px 0 6px;${F}font-size:12px;line-height:18px;color:#66635E;">${h(p.pse)}<br><a href="${PRIVATESIA}" class="k-zbehur" style="color:#66635E;">Politika e privatësisë</a></td></tr>
</table></td></tr></table></body></html>`;

  const teksti = [
    p.titulli, "", ...p.letra.flatMap((t) => [t, ""]),
    ...p.hapat.map((x, i) => `${i + 1}. ${x.titulli}: ${x.teksti}`), "",
    `Hape Karrierën: ${HAP_APPIN}`, "", `${p.keshilla.titulli}: ${p.keshilla.teksti}`, "",
    ...p.mbyllja, "", "Ekipi i Karrierës", "", `P.S. ${p.ps}`, "", `English: ${p.anglisht}`, "", p.pse,
  ].join("\n");
  return { subjekti: p.subjekti, html, teksti };
}
