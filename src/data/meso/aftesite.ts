// Aftësitë që Mëso di t'i mbyllë. Secila ka një shprehje që e njeh te teksti i "çka të mungon" i funksionit `gati`
// (mungon[].aftesia: kërkesa siç e thotë shpallja, në shqip, anglisht ose gjermanisht).
// Shprehjet punojnë mbi tekstin e normalizuar (normalizoTekstin te perputhja.ts): pa theksa, shkronja të vogla.
// Renditja ka rëndësi: më specifikja e para (React Native para React).
// Vetëm import tipesh, që testet me node ta hapin drejtpërdrejt.
import type { Aftesia } from "./tipet";

export const AFTESITE: readonly Aftesia[] = [
  // ---------- Teknologji ----------
  { id: "react-native", emri: "React Native", kategorite: ["teknologji"], modeli: /react[ -]?native|\bexpo\b/ },
  { id: "react", emri: "React", kategorite: ["teknologji"], modeli: /\breact(\.?js)?\b(?![ -]?native)/ },
  { id: "typescript", emri: "TypeScript", kategorite: ["teknologji"], modeli: /typescript/ },
  { id: "javascript", emri: "JavaScript", kategorite: ["teknologji"], modeli: /javascript|\bjs\b|ecmascript/ },
  {
    id: "html-css",
    emri: "HTML dhe CSS",
    kategorite: ["teknologji"],
    modeli: /\bhtml5?\b|\bcss3?\b|front[ -]?end|responsive|web (design|dizajn|development)|zhvillim\w* (i )?web|faqe(ve)? (te )?internetit|\bwebentwicklung/,
  },
  {
    id: "testimi",
    emri: "Testimi i softuerit",
    kategorite: ["teknologji"],
    modeli: /\btesting\b|\bjest\b|unit[ -]?tests?\b|automated tests?|test(im|imi|imin|imit) (automatik|i |te |e )?(softuer|aplikacion|kod|njesi)|\btestim\w*\b|quality assurance|\bqa\b|softwaretests?/,
  },
  { id: "git", emri: "Git dhe GitHub", kategorite: ["teknologji"], modeli: /\bgit\b|github|gitlab|version control|kontroll\w* (i )?version\w*|versionsverwaltung/ },
  {
    id: "sql",
    emri: "SQL dhe bazat e të dhënave",
    kategorite: ["teknologji"],
    modeli: /\bsql\b|mysql|postgre\w*|databaz\w*|baz\w* (e )?(te )?te dhenave|\bdatabases?\b|datenbank/,
  },
  {
    id: "api",
    emri: "REST API dhe back-end",
    kategorite: ["teknologji"],
    modeli: /\brest\b|\brestful\b|\bapis?\b|back[ -]?end|\bnode(\.?js)?\b|express\.?js|server[ -]side/,
  },
  { id: "python", emri: "Python", kategorite: ["teknologji"], modeli: /\bpython\b|django|\bflask\b/ },
  {
    id: "csharp",
    emri: "C# dhe .NET",
    kategorite: ["teknologji"],
    modeli: /(^|[^a-z])c#|\bc sharp\b|(^|[^a-z])\.net\b|\bdotnet\b|asp\.net/,
  },
  {
    id: "programim",
    emri: "Bazat e programimit",
    kategorite: ["teknologji"],
    modeli: /program(im|imi|imit|imin|ming)\b|\bprogrammier\w*|algorit\w*|\boop\b|object[ -]oriented|orientuar ne objekte|software develop\w*|zhvillim\w* (i )?softuer\w*|computer science|shkenca kompjuterike|\bjava\b/,
  },
  {
    id: "rrjetet",
    emri: "Rrjetet kompjuterike",
    kategorite: ["teknologji"],
    modeli: /rrjet\w* kompjuterik\w*|(administr|konfigur|mirembajt)\w* (i |e |te )?rrjet\w*(?! sociale)|computer network\w*|\bnetworking\b(?! (skills|events|and relationship))|network (admin|engineer|security|config)\w*|\btcp\/?ip\b|\brouting\b|\brouters?\b|\bswitching\b|\bccna\b|netzwerktechnik|\bnetzwerke\b/,
  },
  {
    id: "siguria-kibernetike",
    emri: "Siguria kibernetike",
    kategorite: ["teknologji"],
    modeli: /cyber ?securit\w*|siguri\w* kibernetik\w*|siguri\w* (e )?informacion\w*|information security|\bit security\b|network security|it-sicherheit/,
  },
  {
    id: "cloud-devops",
    emri: "Cloud dhe DevOps",
    kategorite: ["teknologji"],
    modeli: /\bdocker\b|kubernetes|\bcloud\b|\bazure\b|\baws\b|devops|ci\/cd|continuous integration/,
  },
  {
    id: "mbeshtetje-it",
    emri: "Mbështetje IT",
    kategorite: ["teknologji"],
    modeli: /\bit[ -]support\b|mbeshtetje\w* (teknike|it)|help ?desk|technical support|troubleshoot\w*|mirembajtje\w* (e |te )?(sistem|kompjuter|pajisje\w* kompjuterik)|\bhardware\b|windows server|sistem\w* operativ\w*/,
  },
  {
    id: "analiza-te-dhenave",
    emri: "Analiza e të dhënave",
    kategorite: ["teknologji", "financa", "marketing"],
    modeli: /data analy\w*|analiz\w* (e |te )?te dhenave|power ?bi|\btableau\b|datenanalyse|\banalytics\b/,
  },

  // ---------- Zyra ----------
  { id: "excel", emri: "Excel", kategorite: ["zyre", "financa"], modeli: /\bexcel\b|spreadsheet\w*|tabela\w* llogaritese|tabellenkalkulation/ },
  {
    id: "word-office",
    emri: "Word dhe programet e zyrës",
    kategorite: ["zyre"],
    modeli: /\bword\b|(ms|microsoft) ?office|office (suite|package|365|tools)|\boffice-?(paket|kenntnisse|programme)\b|(paket|program)\w* (e )?(office|zyres)|aftesi\w* kompjuterike|njohuri\w* (baze )?(te )?kompjuterit|computer (skills|literacy)|digital skills/,
  },
  {
    id: "shtypja",
    emri: "Shtypja dhe futja e të dhënave",
    kategorite: ["zyre"],
    modeli: /\btyping\b|shtypj\w* (e )?(shpejt|ne tastier)\w*|shpejtesi\w* (e )?shtypj\w*|data entry|futj\w* (e )?te dhenave|dateneingabe|tastschreib\w*/,
  },
  {
    id: "pr",
    emri: "Marrëdhënie me publikun (PR)",
    kategorite: ["zyre", "marketing"],
    modeli: /\bpr\b|public relations|marredhenie\w* (me )?publik\w*|media relations|offentlichkeitsarbeit/,
  },

  // ---------- Shitja dhe mikpritja ----------
  {
    id: "shitja",
    emri: "Shitja",
    kategorite: ["shitje"],
    modeli: /shitj\w*|\bsales\b|\bselling\b|\bupsell\w*|verkauf\w*|vertrieb\w*|negoci\w*|negotiat\w*|objeksion\w*|objection\w*|bindj\w* (e )?klient\w*/,
  },
  {
    id: "klientet",
    emri: "Shërbimi ndaj klientit",
    kategorite: ["shitje", "hoteleri"],
    modeli: /klient(?!e?-?server)\w*|\bcustomers?\b(?! data)|\bclients?\b(?![ -](side|server))|kundenservice|kundenbetreuung|kundenorientier\w*|\bkunden\b|ankesa\w*|mysafir\w*|\bguests?\b|call ?cent(er|re)/,
  },
  {
    id: "restorant",
    emri: "Shërbimi në restorant",
    kategorite: ["hoteleri"],
    modeli: /kamarier\w*|\bwait(er|ress|ing)\b|restorant\w*|restaurant\w*|mikpritj\w*|hospitality|gastronomi\w*|table service|sherbim\w* (ne salle|ne restorant|i ushqimit)|\bkellner\w*/,
  },
  { id: "barista", emri: "Barista dhe kafeja", kategorite: ["hoteleri"], modeli: /barist\w*|\bcoffee\b|pergatitj\w* (e )?(kafes|kafeve|pijeve)|banakier\w*|bartend\w*|\bbanaku?n?\b/ },
  {
    id: "higjiena-ushqimit",
    emri: "Higjiena dhe siguria e ushqimit",
    kategorite: ["hoteleri"],
    modeli: /\bhaccp\b|food (safety|hygiene|handl\w*)|siguri\w* (e )?ushqim\w*|lebensmittelhygiene|higjien\w*|\bhygiene\b/,
  },

  // ---------- Shëndetësia dhe arsimi ----------
  {
    id: "infeksionet",
    emri: "Higjiena dhe kontrolli i infeksioneve",
    kategorite: ["shendetesi"],
    modeli: /infeksion\w*|\binfection\b|dezinfekt\w*|disinfect\w*|sterili\w*|higjien\w* (e )?(duarve|spitalore|klinike)|hand hygiene|infektion\w*/,
  },
  {
    id: "kujdesi",
    emri: "Kujdesi për njerëzit",
    kategorite: ["shendetesi"],
    modeli: /pacient\w*|\bpatients?\b|infermier\w*|\bnursing\b|social care|kujdes\w* shendetesor\w*|kujdes\w* (ndaj |per )(pacient|te moshuar|femij|njerez)\w*|healthcare|\bpflege\w*/,
  },
  {
    id: "mesimdhenia",
    emri: "Mësimdhënia dhe menaxhimi i klasës",
    kategorite: ["arsim"],
    modeli: /mesimdhen\w*|\bteaching\b|pedagog\w*|menaxhim\w* (i )?klases|classroom|\bunterricht\w*|didaktik\w*|\btutoring\b/,
  },

  // ---------- Marketingu ----------
  {
    id: "rrjetet-sociale",
    emri: "Rrjetet sociale dhe përmbajtja",
    kategorite: ["marketing"],
    modeli: /rrjet\w* sociale|social media|media\w* sociale|content (creat\w*|writ\w*|market\w*)|krijim\w* (i )?permbajtje\w*|copywrit\w*|soziale[n]? medien/,
  },
  {
    id: "marketing",
    emri: "Marketingu digjital",
    kategorite: ["marketing"],
    modeli: /marketing\w*|\bseo\b|\bsem\b|google ads|meta ads|reklam(?!acion)\w*|advertis\w*|fushata\w* (marketing|promovuese)\w*/,
  },
  {
    id: "dizajn-grafik",
    emri: "Dizajni grafik",
    kategorite: ["marketing"],
    modeli: /\bcanva\b|dizajn\w* grafik\w*|grafik\w* dizajn\w*|graphic design\w*|photoshop|illustrator|\bindesign\b|grafikdesign/,
  },

  // ---------- Financat ----------
  {
    id: "kontabiliteti",
    emri: "Kontabiliteti",
    kategorite: ["financa"],
    modeli: /kontab\w*|accounting|bookkeep\w*|buchhaltung|mbajtj\w* (e )?librave|pasqyra\w* financiare|financial statements?|\bpayroll\b|tatim\w*|faturim\w*/,
  },
  { id: "financat", emri: "Bazat e financave", kategorite: ["financa"], modeli: /financ\w*|\bfinance\b|\bbanka?\b|bankar\w*|\bbanking\b|\bkredi(a|ve|t|te|tim\w*)?\b|finanz\w*/ },

  // ---------- Transporti dhe puna teknike ----------
  {
    id: "forklift",
    emri: "Puna me pirun (forklift)",
    kategorite: ["transport"],
    modeli: /fork ?lift|viljushk\w*|karroca?\w* me pirun|gabelstapler|staplerschein/,
  },
  {
    id: "logjistika",
    emri: "Logjistika dhe depoja",
    kategorite: ["transport"],
    modeli: /logjistik\w*|logistic\w*|logistik\w*|magazin\w*|\bdepo(ja|s|ne|n|ve|t)?\b|warehous\w*|inventar\w*|\binventory\b|supply chain|zinxhir\w* (te |i )?furnizim\w*|\blager\w*/,
  },
  { id: "autocad", emri: "AutoCAD dhe vizatimi teknik", kategorite: ["teknike"], modeli: /auto ?cad|\bcad\b|vizatim\w* teknik\w*|technical drawing\w*|technische[sn]? zeichn\w*/ },
  {
    id: "siguria-elektrike",
    emri: "Siguria në punë me rrymë",
    kategorite: ["teknike"],
    modeli: /siguri\w* elektrik\w*|electrical safety|instalim\w* elektrik\w*|elektricist\w*|elektroinstal\w*|elektrik\w*|\belectrical\b/,
  },

  // ---------- Për çdo punë ----------
  { id: "cv", emri: "CV-ja", kategorite: ["tjeter"], modeli: /\bcv\b|curriculum vitae|\bresume\b|lebenslauf|letr\w* motivuese|cover letter/ },
  { id: "intervista", emri: "Intervista e punës", kategorite: ["tjeter"], modeli: /intervist\w*|\binterview\w*|vorstellungsgesprach/ },
  { id: "anglisht", emri: "Anglishtja", kategorite: ["tjeter"], modeli: /anglisht\w*|angleze?\b|\benglish\b|englisch\w*/ },
  { id: "gjermanisht", emri: "Gjermanishtja", kategorite: ["tjeter"], modeli: /gjerman\w*|\bgerman\b|\bdeutsch\w*/ },
  {
    id: "email",
    emri: "Shkrimi profesional dhe email-i",
    kategorite: ["tjeter", "zyre"],
    modeli: /\be-?mail\w*|korrespondenc\w*|correspondence|shkres\w*|written (communication|skills)|business writing|me shkrim\b|shkrim\w* (profesional|zyrtar|biznesor)\w*|schriftlich\w*/,
  },
  {
    id: "komunikimi",
    emri: "Komunikimi",
    kategorite: ["tjeter", "zyre"],
    modeli: /\bkomunik\w*|communicat\w*|kommunikat\w*|prezantim\w*|presentation\w*|prasentation\w*|te folur\w* publik\w*|public speaking/,
  },
  {
    id: "ekipi",
    emri: "Puna në ekip",
    kategorite: ["tjeter"],
    modeli: /\bekip\w*|team ?work\w*|work\w* in (a )?team|teamfahig\w*|teamarbeit|bashkepun\w*|collaborat\w*/,
  },
  {
    id: "koha",
    emri: "Organizimi dhe menaxhimi i kohës",
    kategorite: ["tjeter", "zyre"],
    modeli: /menaxhim\w* (i |te )?kohes|time management|organizativ\w*|aftesi\w* (per )?organizim\w*|organi[sz]ational\b|organi[sz]ation skills|prioritiz\w*|prioriti[sz]\w*|prioriteti\w*|multi[ -]?task\w*|afate?v?e? (te )?(shkurtra|kohore)|\bdeadlines?\b|zeitmanagement|organisationstalent/,
  },
];
