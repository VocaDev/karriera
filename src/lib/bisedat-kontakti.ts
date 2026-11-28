// Kontaktet para zbulimit (plani i plotë, 3.7): para se kërkuesi ta ndajë identitetin, serveri refuzon çdo mesazh me
// telefon, email, link apo llogari sociale, nga cilado anë. Ky është i njëjti kontroll si public.ka_kontakt() në
// supabase/migrations/20261129110000_ftesat.sql, rregull për rregull, që app-i ta tregojë mesazhin pa pritur serverin.
// Vendimi është gjithmonë i serverit. Rastet e përbashkëta: tests/kontakti-rastet.json (testohen në të dyja anët).
//
// Asnjë filtër s'është i plotë: çka kalon raportohet ("kontakt_para_zbulimit") dhe rasti shtohet te testet.

const THEKSET: Record<string, string> = {
  ë: "e", ç: "c", é: "e", è: "e", ê: "e", á: "a", à: "a", â: "a", ä: "a", í: "i", ì: "i", î: "i",
  ó: "o", ò: "o", ô: "o", ö: "o", ú: "u", ù: "u", û: "u", ü: "u", ß: "ss",
};

/** Shkronja të vogla, pa theks, pa shenja të padukshme, hapësirat e shumta një. */
export function normalizoTekstin(s: string): string {
  return s
    .toLowerCase()
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/[ëçéèêáàâäíìîóòôöúùûüß]/g, (c) => THEKSET[c] ?? c)
    .replace(/\s+/g, " ")
    .trim();
}

const TLD = "com|net|org|al|de|io|me|co|info|biz|xyz|app|dev|eu|ch|at|uk|us|ks|rks|link|ly|to|gg|page|site|online|store|tech";

/** Fjalët e numrave (shqip, anglisht, gjermanisht), pa theks, me shifrën e tyre. */
export const FJALET_E_NUMRAVE: readonly (readonly [string, string])[] = [
  ["zero", "0"], ["nje", "1"], ["dy", "2"], ["tre", "3"], ["kater", "4"], ["pese", "5"], ["gjashte", "6"], ["shtate", "7"], ["tete", "8"], ["nente", "9"],
  ["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"], ["five", "5"], ["six", "6"], ["seven", "7"], ["eight", "8"], ["nine", "9"],
  ["null", "0"], ["eins", "1"], ["zwei", "2"], ["drei", "3"], ["vier", "4"], ["funf", "5"], ["fuenf", "5"], ["sechs", "6"], ["sieben", "7"], ["acht", "8"], ["neun", "9"],
];
const FJALET = FJALET_E_NUMRAVE.map(([f]) => f).join("|");

export type ArsyejaEKontaktit = "email" | "link" | "rrjeti" | "telefoni" | "numrat_me_fjale";

/** Çfarë u gjet (për testet dhe për log-e pa tekst). null = s'ka kontakt. */
export function arsyejaEKontaktit(teksti: string): ArsyejaEKontaktit | null {
  let t = normalizoTekstin(teksti);
  // Përjashtimet teknike që përndryshe duken si domene: ASP.NET, .NET, Socket.IO.
  t = t.replace(/asp\.net/g, "aspnet").replace(/(^|[\s#(])\.net\b/g, "$1dotnet").replace(/socket\.io/g, "socketio");

  if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/.test(t)) return "email";
  if (/[([{]\s*(at|et|dot|pike|punkt|punt)\s*[)\]}]/.test(t)) return "email";
  if (new RegExp(`\\s(at|et|ett)\\s+[a-z0-9-]+\\s*(\\.|\\s(dot|pike|punkt|punt)\\s)\\s*(${TLD})\\b`).test(t)) return "email";
  if (new RegExp(`\\b(dot|pike|punkt|punt)\\s+(${TLD})\\b`).test(t)) return "email";
  if (/\b(gmail|hotmail|yahoo|icloud|protonmail|gmx)\b/.test(t)) return "email";

  if (/(https?:\/\/|www\.|\bt\.me\/|\bwa\.me\/)/.test(t)) return "link";
  if (new RegExp(`\\b[a-z0-9-]{2,}\\.(${TLD})\\b`).test(t)) return "link";

  if (/(^|[^a-z0-9])@(?=[a-z0-9_.]{2,})[a-z0-9_.]*[a-z]/.test(t)) return "rrjeti";
  if (
    /\b(whatsapp|whats app|watsap|wotsap|viber|instagram|insta|telegram|linkedin|linked in|facebook|fb|tiktok|tik tok|snapchat|messenger|skype|discord)\b/.test(
      t,
    )
  )
    return "rrjeti";

  if (new RegExp(`(\\b(${FJALET})\\b[\\s,.-]*){6,}`).test(t)) return "numrat_me_fjale";

  // Telefoni: datat hiqen (01.12.2026 s'është numër), fjalët bëhen shifra, ndarësit mes shifrave hiqen.
  let d = t.replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g, " ").replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, " ");
  for (const [fjala, shifra] of FJALET_E_NUMRAVE) d = d.replace(new RegExp(`\\b${fjala}\\b`, "g"), shifra);
  d = d.replace(/\+\s+(?=\d)/g, "+").replace(/(\d)[\s.\-()/]{1,3}(?=\d)/g, "$1");
  if (/(\+\d{7,}|(^|[^0-9])0\d{7,}|\d{9,})/.test(d)) return "telefoni";

  return null;
}

/** A ka telefon, email, link ose llogari sociale (edhe të fshehur me hapësira ose me fjalë)? */
export function kaKontakt(teksti: string): boolean {
  return arsyejaEKontaktit(teksti) !== null;
}

/** Mesazhi poshtë kompozitorit (3.7), sipas anës. Teksti mbetet në fushë që ta ndryshojë. */
export function mesazhiIKontaktit(ana: "kandidati" | "punedhenesi"): string {
  return ana === "kandidati"
    ? "Numrat, email-et dhe linqet s'dërgohen para se ta ndash identitetin. Nëse do t'ia japësh kompanisë, prek Ndaj identitetin."
    : "Kontaktet s'dërgohen derisa kandidati ta ndajë identitetin. Bisedoni këtu; ai vendos kur zbulohet.";
}
