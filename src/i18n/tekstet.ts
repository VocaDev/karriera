// Tekstet e app-it në dy gjuhë (Genti, 30.11: zgjedhësi English / Shqip te Cilësimet, parazgjedhja nga telefoni).
// Burimi është shqipja; anglishtja duhet të ketë çdo çelës (TypeScript e kontrollon me `Record<CelesiITekstit, string>`).
// Faza e parë: vetëm ekranet e prekura më 30.11 (mirëseardhja, cilësimet e gjuhës, analiza e CV-së, interesat, rruga
// e CV-së). Pjesa tjetër e app-it mbetet në shqip derisa të kalojë këtu (shih docs/bordi-aplikacioni.md).
// Rregulli (09.12): një ekran është i tëri në një gjuhë. Një çelës shtohet këtu vetëm kur i gjithë ekrani i tij kalon
// në dy gjuhë; ekrani që është ende vetëm shqip i shkruan tekstet drejt, që telefoni anglisht të mos marrë gjysmë ekrani anglisht.

export const SHQIP = {
  "mireseardhja.titulli": "Dije sa je gati për punën që do.",
  "mireseardhja.rreshti": "Gjej punë, përmirëso CV-në dhe ushtrohu për intervistë.",
  "mireseardhja.shikoPunet": "Shiko punët",
  "mireseardhja.kamLlogari": "Kam llogari",
  "mireseardhja.gati": "gati",
  "mireseardhja.shembull": "Shembull",
  "cilesimet.gjuhaEApp": "Gjuha e app-it",
  "cilesimet.gjuhaShenim": "Parazgjedhja është gjuha e telefonit. Disa ekrane janë ende vetëm në shqip.",
  "cv.analiza.hapi1": "Po e lexoj CV-në",
  "cv.analiza.hapi2": "Po i gjej aftësitë dhe përvojën",
  "cv.analiza.hapi3": "Po i vlerësoj seksionet një nga një",
  "cv.analiza.hapi4": "Po i krahasoj me çka kërkojnë punëdhënësit",
  "cv.analiza.hapi5": "Po i shkruaj sugjerimet",
  "cv.analiza.hapi6": "Po kontrolloj që sugjerimet i përshtaten CV-së",
  "cv.analiza.koha": "{s} s · zakonisht deri në 1 minutë. Mos e mbyll ekranin.",
  "fjalekalimi.titulli": "Fjalëkalim i ri",
  "fjalekalimi.kodi.titulli": "Shkruaj kodin nga email-i",
  "fjalekalimi.kodi.pershkrimi": "Nëse ka llogari me {email}, të dërguam një kod me 6 shifra. Shiko edhe te Spam ose Promotions.",
  "fjalekalimi.kodi.etiketa": "Kodi",
  "fjalekalimi.kodi.udhezimi": "Shkruaj kodin me 6 shifra nga email-i.",
  "fjalekalimi.kodi.vazhdo": "Vazhdo",
  "fjalekalimi.kodi.ridergo": "Dërgoje kodin sërish",
  "fjalekalimi.kodi.ridergoPas": "Dërgoje sërish pas {s} s",
  "fjalekalimi.kodi.uRidergua": "Të dërguam një kod të ri",
  "fjalekalimi.kodi.linku": "Nëse e hap email-in në këtë telefon, mund të shtypësh edhe \"Hape në app\".",
  "fjalekalimi.kthehu": "Kthehu te hyrja",
  "fjalekalimi.poHapet": "Po hapet linku",
  "fjalekalimi.linkuSkadoi": "Linku ka skaduar ose është përdorur. Kërko një kod të ri te hyrja.",
  "fjalekalimi.forma.pershkrimi": "Zgjidh një fjalëkalim me të paktën 6 shkronja. Pas ruajtjes je brenda llogarisë.",
  "fjalekalimi.forma.iRi": "Fjalëkalimi i ri",
  "fjalekalimi.forma.iRiShembull": "Të paktën 6 shkronja",
  "fjalekalimi.forma.shkurt": "Fjalëkalimi duhet të ketë të paktën 6 shkronja.",
  "fjalekalimi.forma.perserit": "Përsërite",
  "fjalekalimi.forma.perseritShembull": "I njëjti fjalëkalim",
  "fjalekalimi.forma.ndryshe": "Dy fjalëkalimet s'janë njësoj.",
  "fjalekalimi.forma.ruaj": "Ruaj fjalëkalimin",
  "fjalekalimi.forma.uRuajt": "Fjalëkalimi u ndryshua",
  "fjalekalimi.shfaq": "Shfaq fjalëkalimin",
  "fjalekalimi.fshih": "Fshih fjalëkalimin",
  "rivendosja.gabim.kodi_gabim": "Kodi është gabim ose ka skaduar. Shiko email-in më të ri ose kërko një kod të ri.",
  "rivendosja.gabim.pa_internet": "S'ka internet. Kontrollo lidhjen dhe provo përsëri.",
  "rivendosja.gabim.shume_shpejt": "Shumë përpjekje njëra pas tjetrës. Prit një minutë dhe provo përsëri.",
  "rivendosja.gabim.email_pa_leje": "S'e dërguam dot email-in te kjo adresë tani. Provo më vonë.",
  "rivendosja.gabim.fjalekalimi_i_dobet": "Fjalëkalimi është shumë i dobët. Provo një më të gjatë.",
  "rivendosja.gabim.fjalekalimi_i_njejte": "Ky është fjalëkalimi yt i tanishëm. Zgjidh një tjetër.",
  "rivendosja.gabim.sesioni_mungon": "Koha mbaroi. Kërko një kod të ri te hyrja.",
  "rivendosja.gabim.tjeter": "Diçka shkoi keq. Provo përsëri.",
} as const;

export type CelesiITekstit = keyof typeof SHQIP;

export const ANGLISHT: Record<CelesiITekstit, string> = {
  "mireseardhja.titulli": "Know how ready you are for the job you want.",
  "mireseardhja.rreshti": "Find jobs, improve your CV and practise for the interview.",
  "mireseardhja.shikoPunet": "See jobs",
  "mireseardhja.kamLlogari": "I have an account",
  "mireseardhja.gati": "ready",
  "mireseardhja.shembull": "Example",
  "cilesimet.gjuhaEApp": "App language",
  "cilesimet.gjuhaShenim": "The default is your phone's language. Some screens are still only in Albanian.",
  "cv.analiza.hapi1": "Reading your CV",
  "cv.analiza.hapi2": "Finding your skills and experience",
  "cv.analiza.hapi3": "Reviewing each section",
  "cv.analiza.hapi4": "Comparing it with what employers ask for",
  "cv.analiza.hapi5": "Writing the suggestions",
  "cv.analiza.hapi6": "Checking that the suggestions fit your CV",
  "cv.analiza.koha": "{s} s · usually up to 1 minute. Keep this screen open.",
  "fjalekalimi.titulli": "New password",
  "fjalekalimi.kodi.titulli": "Enter the code from the email",
  "fjalekalimi.kodi.pershkrimi": "If there's an account for {email}, we sent it a 6-digit code. Check Spam or Promotions too.",
  "fjalekalimi.kodi.etiketa": "Code",
  "fjalekalimi.kodi.udhezimi": "Enter the 6-digit code from the email.",
  "fjalekalimi.kodi.vazhdo": "Continue",
  "fjalekalimi.kodi.ridergo": "Send the code again",
  "fjalekalimi.kodi.ridergoPas": "Send again in {s} s",
  "fjalekalimi.kodi.uRidergua": "We sent you a new code",
  "fjalekalimi.kodi.linku": "If you open the email on this phone, you can also tap \"Open in the app\".",
  "fjalekalimi.kthehu": "Back to sign in",
  "fjalekalimi.poHapet": "Opening the link",
  "fjalekalimi.linkuSkadoi": "This link has expired or was already used. Ask for a new code on the sign-in screen.",
  "fjalekalimi.forma.pershkrimi": "Choose a password with at least 6 characters. After saving, you're signed in.",
  "fjalekalimi.forma.iRi": "New password",
  "fjalekalimi.forma.iRiShembull": "At least 6 characters",
  "fjalekalimi.forma.shkurt": "The password needs at least 6 characters.",
  "fjalekalimi.forma.perserit": "Repeat it",
  "fjalekalimi.forma.perseritShembull": "The same password",
  "fjalekalimi.forma.ndryshe": "The two passwords don't match.",
  "fjalekalimi.forma.ruaj": "Save password",
  "fjalekalimi.forma.uRuajt": "Password changed",
  "fjalekalimi.shfaq": "Show password",
  "fjalekalimi.fshih": "Hide password",
  "rivendosja.gabim.kodi_gabim": "The code is wrong or has expired. Check the newest email or ask for a new code.",
  "rivendosja.gabim.pa_internet": "No internet. Check your connection and try again.",
  "rivendosja.gabim.shume_shpejt": "Too many attempts. Wait a minute and try again.",
  "rivendosja.gabim.email_pa_leje": "We couldn't send the email to this address right now. Please try again later.",
  "rivendosja.gabim.fjalekalimi_i_dobet": "That password is too weak. Try a longer one.",
  "rivendosja.gabim.fjalekalimi_i_njejte": "That's your current password. Choose a different one.",
  "rivendosja.gabim.sesioni_mungon": "This took too long. Ask for a new code on the sign-in screen.",
  "rivendosja.gabim.tjeter": "Something went wrong. Please try again.",
};

export type Gjuha = "sq" | "en";

/** Gjuha e parazgjedhur nga telefoni: shqip kur telefoni është në shqip, përndryshe anglisht. */
export function gjuhaNgaLokalja(lokalja: string | null | undefined): Gjuha {
  return (lokalja ?? "").toLowerCase().startsWith("sq") ? "sq" : "en";
}

/** Teksti për çelësin, me {emër} të zëvendësuar. */
export function perkthe(gjuha: Gjuha, celesi: CelesiITekstit, vlerat?: Record<string, string | number>): string {
  const baza = gjuha === "en" ? ANGLISHT[celesi] : SHQIP[celesi];
  if (!vlerat) return baza;
  return baza.replace(/\{(\w+)\}/g, (_, k: string) => (k in vlerat ? String(vlerat[k]) : `{${k}}`));
}
