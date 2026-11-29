// Fushat e punës (WP7): "A jam gati?" dhe intervista punojnë për çdo lloj pune, jo vetëm SWE dhe Asistent/PR.
// Fusha del nga PUNA (titulli, pastaj punet.roli), kurrë nga roli që kandidati zgjodhi te profili.
// Vetëm rregulla, pa AI, pa kolonë të re. Pa API të Deno-s.
import { normalizo } from "../portalet/harta.ts";

export type Kategoria =
  | "teknologji"
  | "zyre"
  | "shitje"
  | "hoteleri"
  | "shendetesi"
  | "arsim"
  | "marketing"
  | "financa"
  | "transport"
  | "teknike"
  | "tjeter";

type Fusha = {
  /** Emri në shqip, për prompt-et e intervistës. */
  emri: string;
  /** Emri në anglisht, për prompt-in e "A jam gati?". */
  en: string;
  kompetencat: string;
  /** Çka pyet një intervistues i vërtetë i kësaj fushe. */
  siPyet: string;
  /** Pyetje rezervë kur AI-ja kthen pyetje bosh ose të përsëritur. */
  rezerve: Record<"sq" | "en" | "de", [string, string]>;
};

export const KATEGORITE: Record<Kategoria, Fusha> = {
  teknologji: {
    emri: "Teknologji dhe softuer",
    en: "Technology and software",
    kompetencat: "zgjidhja e problemeve, njohuritë teknike, komunikimi, projektet, puna në ekip",
    siPyet: "Pyet për projekte, vendime teknike, gabime e testim dhe mjetet që kërkon shpallja.",
    rezerve: {
      sq: ["Si e organizoni punën kur keni një afat të shkurtër?", "Cili është një gabim nga i cili keni mësuar më shumë?"],
      en: ["How do you organise your work when a deadline is tight?", "What is a mistake you learned the most from?"],
      de: ["Wie organisieren Sie Ihre Arbeit bei einer knappen Frist?", "Aus welchem Fehler haben Sie am meisten gelernt?"],
    },
  },
  zyre: {
    emri: "Zyrë, administratë dhe PR",
    en: "Office, administration and PR",
    kompetencat: "komunikimi me shkrim e me gojë, organizimi, situatat me klientë, përpikëria, anglishtja",
    siPyet: "Jep situata reale zyre: shumë detyra njëherësh, një klient në telefon, një email i vështirë, dokumente dhe termine.",
    rezerve: {
      sq: ["Si do ta qetësonit një klient të pakënaqur?", "Si i organizoni detyrat kur ju vijnë shumë njëherësh?"],
      en: ["How would you calm down an unhappy client?", "How do you organise tasks when many arrive at once?"],
      de: ["Wie würden Sie einen unzufriedenen Kunden beruhigen?", "Wie organisieren Sie Aufgaben, wenn viele gleichzeitig kommen?"],
    },
  },
  shitje: {
    emri: "Shitje dhe shërbim ndaj klientit",
    en: "Sales and customer service",
    kompetencat: "bindja dhe dëgjimi i klientit, njohja e produktit, përballimi i refuzimit, objektivat e shitjes, shërbimi ndaj klientit",
    siPyet:
      "Jep situata reale shitjeje: një klient që thotë se çmimi është i lartë, një refuzim, një klient i pavendosur, një objektiv mujor; mund t'i kërkosh të të shesë diçka nga kjo punë.",
    rezerve: {
      sq: [
        "Një klient thotë se çmimi është shumë i lartë. Çfarë i thoni?",
        "Si reagoni kur disa klientë radhazi ju refuzojnë?",
      ],
      en: [
        "A customer says the price is too high. What do you tell them?",
        "How do you react when several customers in a row turn you down?",
      ],
      de: [
        "Ein Kunde sagt, der Preis sei zu hoch. Was sagen Sie ihm?",
        "Wie reagieren Sie, wenn mehrere Kunden hintereinander absagen?",
      ],
    },
  },
  hoteleri: {
    emri: "Hoteleri, gastronomi dhe turizëm",
    en: "Hospitality, food service and tourism",
    kompetencat: "mikpritja e mysafirit, puna nën presion në orët e ngarkuara, higjiena, puna në ekip dhe me ndërrime, gjuhët me mysafirë",
    siPyet:
      "Jep situata reale: një mysafir i pakënaqur, shumë porosi njëherësh, një porosi e gabuar, higjiena, puna në fundjavë dhe me ndërrime.",
    rezerve: {
      sq: [
        "Një mysafir ankohet se porosia është gabim. Çfarë bëni hap pas hapi?",
        "Salla është plot dhe të gjithë ju thërrasin njëherësh. Si vendosni ku të shkoni të parën herë?",
      ],
      en: [
        "A guest complains that the order is wrong. What do you do, step by step?",
        "The room is full and everyone calls you at once. How do you decide where to go first?",
      ],
      de: [
        "Ein Gast beschwert sich, dass die Bestellung falsch ist. Was tun Sie Schritt für Schritt?",
        "Der Saal ist voll und alle rufen gleichzeitig. Wie entscheiden Sie, wohin Sie zuerst gehen?",
      ],
    },
  },
  shendetesi: {
    emri: "Shëndetësi dhe farmaci",
    en: "Healthcare and pharmacy",
    kompetencat: "kujdesi dhe komunikimi me pacientin, saktësia, protokollet dhe higjiena, konfidencialiteti, puna në ekip",
    siPyet:
      "Jep situata reale: një pacient i shqetësuar, një protokoll higjiene, një dyshim që duhet raportuar. Mos kërko të japë diagnozë dhe mos pyet për shëndetin e vetë kandidatit.",
    rezerve: {
      sq: [
        "Si do t'i flisnit një pacienti që pret gjatë dhe është i shqetësuar?",
        "Çfarë bëni kur s'jeni të sigurt për një udhëzim apo procedurë?",
      ],
      en: [
        "How would you talk to a worried patient who has been waiting for a long time?",
        "What do you do when you are not sure about an instruction or a procedure?",
      ],
      de: [
        "Wie sprechen Sie mit einem besorgten Patienten, der lange wartet?",
        "Was tun Sie, wenn Sie sich bei einer Anweisung oder einem Ablauf nicht sicher sind?",
      ],
    },
  },
  arsim: {
    emri: "Arsim dhe trajnim",
    en: "Education and training",
    kompetencat: "shpjegimi i qartë, durimi, menaxhimi i grupit, përgatitja e orës, komunikimi me prindër ose pjesëmarrës",
    siPyet: "Jep situata reale: një nxënës që s'e kupton mësimin, një grup i zhurmshëm; mund t'i kërkosh të shpjegojë shkurt një gjë të lëndës.",
    rezerve: {
      sq: ["Si do t'ia shpjegonit një temë një nxënësi që s'e kupton?", "Si e ktheni vëmendjen e një grupi që s'po ju dëgjon?"],
      en: [
        "How would you explain a topic to a student who doesn't understand it?",
        "How do you win back the attention of a group that isn't listening?",
      ],
      de: [
        "Wie erklären Sie ein Thema jemandem, der es nicht versteht?",
        "Wie gewinnen Sie die Aufmerksamkeit einer unruhigen Gruppe zurück?",
      ],
    },
  },
  marketing: {
    emri: "Marketing dhe media",
    en: "Marketing and media",
    kompetencat: "ideja dhe shkrimi i përmbajtjes, njohja e audiencës, rrjetet sociale, matja e rezultateve, afatet",
    siPyet: "Kërko shembuj përmbajtjeje a fushate që ka bërë, ose jep një produkt të kësaj kompanie dhe pyet si do ta promovonte.",
    rezerve: {
      sq: ["Si do të vendosnit se çfarë të postoni për audiencën tonë?", "Si e dini nëse një postim apo fushatë ka pasur sukses?"],
      en: ["How would you decide what to post for our audience?", "How do you know whether a post or a campaign worked?"],
      de: [
        "Wie würden Sie entscheiden, was Sie für unsere Zielgruppe posten?",
        "Woran erkennen Sie, ob ein Beitrag oder eine Kampagne erfolgreich war?",
      ],
    },
  },
  financa: {
    emri: "Financë, kontabilitet dhe bankë",
    en: "Finance, accounting and banking",
    kompetencat: "saktësia me numra, bazat e kontabilitetit, Excel-i, afatet, ndershmëria dhe konfidencialiteti",
    siPyet: "Jep situata reale: një shumë që s'përputhet, një afat mbyllljeje, një klient me pyetje për pagesën; kontrollo si e verifikon punën e vet.",
    rezerve: {
      sq: ["Gjeni një shumë që s'përputhet. Si e kërkoni gabimin?", "Si kontrolloni që punën me numra e keni bërë saktë?"],
      en: ["You find an amount that doesn't match. How do you look for the mistake?", "How do you check that your work with figures is correct?"],
      de: [
        "Sie finden einen Betrag, der nicht stimmt. Wie suchen Sie den Fehler?",
        "Wie prüfen Sie, ob Ihre Arbeit mit Zahlen stimmt?",
      ],
    },
  },
  transport: {
    emri: "Transport, logjistikë dhe depo",
    en: "Transport, logistics and warehousing",
    kompetencat: "përpikëria, siguria në punë, organizimi i mallit dhe i rrugës, saktësia me dokumente, puna në ekip",
    siPyet: "Jep situata reale: një dërgesë me vonesë, një mall që mungon ose është dëmtuar, rregullat e sigurisë.",
    rezerve: {
      sq: ["Një dërgesë po vonohet. Çfarë bëni dhe kë e njoftoni?", "Si kujdeseni për sigurinë kur puna është e ngutshme?"],
      en: ["A delivery is running late. What do you do and whom do you tell?", "How do you stay safe when the work is rushed?"],
      de: [
        "Eine Lieferung verspätet sich. Was tun Sie und wen informieren Sie?",
        "Wie achten Sie auf Sicherheit, wenn es eilig ist?",
      ],
    },
  },
  teknike: {
    emri: "Inxhinieri, ndërtim dhe prodhim",
    en: "Engineering, construction and manufacturing",
    kompetencat: "njohuritë e zanatit ose të inxhinierisë, siguria në punë, leximi i skicave dhe udhëzimeve, zgjidhja e defekteve, puna në ekip",
    siPyet: "Pyet për punë praktike, siguri, një defekt a problem konkret dhe mjetet ose programet që kërkon shpallja.",
    rezerve: {
      sq: ["Si veproni kur gjeni një defekt që s'e keni parë më parë?", "Cilat rregulla sigurie i ndiqni gjithmonë në punë?"],
      en: ["What do you do when you find a fault you have never seen before?", "Which safety rules do you always follow at work?"],
      de: [
        "Wie gehen Sie vor, wenn Sie einen unbekannten Defekt finden?",
        "Welche Sicherheitsregeln befolgen Sie bei der Arbeit immer?",
      ],
    },
  },
  tjeter: {
    emri: "Pozitë fillestare",
    en: "Other (judge the field from the posting)",
    kompetencat: "motivimi, komunikimi, organizimi, puna në ekip, mësimi i gjërave të reja",
    siPyet: "Nxirre fushën nga shpallja dhe pyet për situatat e vërteta të asaj pune.",
    rezerve: {
      sq: ["Si e organizoni punën kur keni një afat të shkurtër?", "Më tregoni për një situatë kur keni punuar në ekip."],
      en: ["How do you organise your work when a deadline is tight?", "Tell me about a time you worked in a team."],
      de: [
        "Wie organisieren Sie Ihre Arbeit bei einer knappen Frist?",
        "Erzählen Sie von einer Situation, in der Sie im Team gearbeitet haben.",
      ],
    },
  },
};

// Titulli i normalizuar (pa ë/ç, pa shenja). Fiton rregulli i parë, ndaj renditja ka rëndësi:
// "Mësimdhënës i programimit" është arsim, "Sales (software)" është shitje, "Asistent dentar" është shëndetësi,
// dhe vendi i punës ("në hotel") vendos vetëm kur asnjë profesion s'u gjet ("Kontabilist në hotel" = financë).
const RREGULLAT: [Kategoria, RegExp][] = [
  // Gjermanisht (Bundesagentur, Ausbildung): fjalë që s'përplasen me shqipen/anglishten, ndaj vijnë të parat.
  ["shendetesi", /\b(zahnmedizin\w*|medizinisch\w*|mfa|pflegefach\w*|pflege\w*|horakustik\w*|orthopad\w*|gesundheits\w*|physiotherap\w*|apothek\w*|pharmazeutisch\w*)\b/],
  ["teknologji", /\b(fachinformatik\w*|informatik\w*|anwendungsentwickl\w*|systemintegration|digitalisierungsmanagement)\b/],
  ["shitje", /\b(verkauf\w*|verkaufer\w*|fachverkauf\w*|einzelhandel\w*|handelsfachwirt\w*|kundenberat\w*|kundenservice)\b/],
  ["financa", /\b(bankkauf\w*|steuerfachangestellt\w*|buchhalt\w*|versicherungs\w*|finanzwirt\w*)\b/],
  ["hoteleri", /\b(koch|kochin|koche|gastronom\w*|gastgewerbe|hotelfach\w*|restaurantfach\w*|fleischer\w*|backer\w*|konditor\w*)\b/],
  ["transport", /\b(lager\w*|logistik\w*|berufskraftfahr\w*|fachlagerist\w*|spedition\w*|umzug\w*)\b/],
  [
    "teknike",
    /\b(maler|lackierer\w*|metalltechnik\w*|metallbau\w*|elektroniker\w*|mechatronik\w*|anlagenmechanik\w*|industriemechanik\w*|tischler\w*|schreiner\w*|maurer\w*|zimmerer\w*|kfz|feinwerkmechanik\w*|orthopadietechnik\w*)\b/,
  ],
  ["arsim", /\b(erzieher\w*|heimerzieher\w*|kinderpfleg\w*|padagog\w*|sozialassistent\w*)\b/],
  ["marketing", /\b(mediengestalt\w*|marketingkommunikation)\b/],
  ["zyre", /\b(buro\w*|industriekauf\w*|kaufmann|kauffrau|kaufleute|verwaltungsfach\w*|notarfachangestellt\w*|rechtsanwaltsfachangestellt\w*|beamt\w*|betriebswirtschaft\w*)\b/],
  [
    "arsim",
    /\b(mesimdhen\w*|mesues\w*|profesor\w*|ligjerues\w*|teacher\w*|teaching|tutor|edukator\w*|kopsht(i|it)?|instruktor\w*|trainer|trajner\w*|shkoll\w*|school|e ?learning|instructional design|admissions|registrar|nanny|babysitter|dado|childcare|kujdes\w* (per|ndaj) femij\w*)\b/,
  ],
  [
    "shitje",
    /\b(shitj\w*|shites\w*|sales|telesales|call ?(center|centre|qend\w*)|call agent|arkatar\w*|cashier|agjent\w*\b(?! (i |te )?siguris)|agent(in)?|telefonagent\w*|outbound|inbound|kundenberat\w*|kundenservice|telephone service|telefon\w* (service|sherbim\w*)|zhvill\w* (i |e |te )?biznes\w*|business develop\w*|account (manager|executive)|(customer|client) (service|support|care|success|experience)|sherbim\w* (ndaj|me) klient\w*|perkrahje\w* (te |e )?klient\w*|sektorist\w*|merchandiser\w*|komercialist\w*|komercial\w*|store manager|menaxher\w* (i |e )*(dyqan\w*|pikes|shitore\w*|rajonal\w*)|kategori menaxher\w*|category manager|florist\w*|sherbyes\w* (i |e )?derivat\w*|leasing)\b/,
  ],
  [
    "hoteleri",
    /\b(kamarier\w*|waiter|waitress|banak\w*|barist\w*|bartender|shankist\w*|runner|kuzhin\w*|kitchen|chef|cook|picamjesht\w*|pastiqer\w*|furrtar\w*|hostes\w*|housekeep\w*|turiz\w*|turistik\w*|mikpritj\w*|hospitality|catering|pastrues\w*|pastrim\w*|higjienist\w*|cleaner|cleaning|sanitar\w*)\b/,
  ],
  [
    "shendetesi",
    /\b(infermier\w*|nurse|nursing|mjek\w*|doktor\w*|doctor|dentar\w*|dental|dentist\w*|stomatolog\w*|farmac\w*|pharma\w*|laborant\w*|laborator\w*|fizioterap\w*|mami|psikolog\w*|medic\w*|radiolog\w*|caregiver|kujdes\w* shendetes\w*|qkmf|klinik\w*|clinic\w*|spital\w*|hospital\w*|pflege\w*)\b/,
  ],
  [
    "marketing",
    /\b(marketing\w*|social media|media sociale|rrjete\w* sociale|copywriter|seo|content (creator|writer|sourcer)|creator content|graphic design\w*|(grafik\w* dizajn\w*|dizajn\w* grafik\w*)|brand manager|branding|video ?editor\w*|montazhier\w*|photographer|fotograf\w*|videographer|scriptwriter|gazetar\w*|journalist\w*|redaktor\w*)\b/,
  ],
  [
    "teknologji",
    /\b(developer\w*|zhvillues\w*|programer\w*|programues\w*|programmer\w*|programim\w*|software|softuer\w*|front ?end|back ?end|full ?stack|devops|android|ios|flutter|react|angular|vue|node|java|javascript|php|python|laravel|dotnet|c#|qa|quality assurance|(?<!product )tester|test automation|data (engineer|analyst|scientist)|machine learning|web dev\w*|cyber\w*|help ?desk|it support|technical support|support engineer|sysadmin|system admin\w*|system engineer\w*|network\w*|rrjet\w*|databaz\w*|database|it|ict|ti|tik|sap|salesforce|dynamics 365|microsoft bc|erp|business analyst|aplikacion\w*|application\w*|cloud|sistem\w* informativ\w*)\b/,
  ],
  [
    "financa",
    /\b(kontabil\w*|financ\w*|accountant|accounting|auditor\w*|audit\w*|bank\w*|kredi\w*|loan|teller|ekonomist\w*|tatim\w*|payroll|kalkulant\w*|kolektim\w*|collection\w*|asset\w*|aset\w*|pasuri\w*|m a|thesar\w*|treasury|sigurim\w* (jete|shendetesor|pasurie)|insurance)\b/,
  ],
  [
    "transport",
    /\b(shofer\w*|vozites\w*|driver|kurier\w*|korrier\w*|courier|delivery|liferues\w*|shperndar\w*|postier\w*|logjistik\w*|logistic\w*|magazin\w*|depo\w*|warehouse|stoq\w*|stock\w*|pranues\w* (i |e )?mall\w*|dispatcher|transport\w*|forklift)\b/,
  ],
  [
    "teknike",
    /\b(inxhinier\w*|engineer\w*|elektri\w*|elektroteknik\w*|mekanik\w*|mechanic\w*|ndertim\w*|construction|arkitekt\w*|architect\w*|montues\w*|monter\w*|montazh\w*|saldues\w*|welder|prodhim\w*|production|teknik\w*|technician|instalues\w*|hidroinstal\w*|instalim\w*|serviser\w*|mirembajt\w*|hidraulik\w*|marangoz\w*|zdrukthtar\w*|mobil\w*|mjesht\w*|operator\w* (ne |i |e )?(cnc|kanteric\w*|makin\w*)|cnc|rrobaqeps\w*|qendist\w*|patronist\w*|tekstil\w*|cable|jointer|facility|gardener|kopshtar\w*|fabrik\w*|factory|punetor\w* (ne |per )?(ferm\w*|paketim\w*|prodhim\w*))\b/,
  ],
  ["hoteleri", /\b(hotel\w*|restorant\w*|restaurant\w*)\b/],
  [
    "zyre",
    /\b(asistent\w*|assistant\w*|administrat\w*|zyre\w*|zyra|office|recepsion\w*|reception\w*|front desk|sekretar\w*|secretary|protokoll\w*|arkiv\w*|pr|public relations|marredhenie\w* me publik\w*|komunikim\w*|communication\w*|community manager|hr|human resources|burime\w* njerezore|data entry|perkthyes\w*|translator|koordinator\w*|coordinator|zyrtar\w*|officer|nepunes\w*|ligjor\w*|legal|jurist\w*|avokat\w*|lawyer|recruit\w*|rekrut\w*|hiring manager|prokurim\w*|procurement|project (manager|advisor|coordinator|officer)|menaxher\w* (i |e )*projekt\w*|document controller|operations|operacion\w*|property manager|drejtor\w*|director|manager|menaxher\w*|researcher|research analyst|analist\w*|analyst)\b/,
  ],
];

/** Fusha e një pune. `roli` = punet.roli, vetëm kur i besohet (jo te linqet private: ai është roli i kandidatit). */
export function kategoriaEPunes(titulli: string, roli?: string | null): Kategoria {
  // Format gjinore ("Dizajner/e Grafik/e", "Agjent(e)") hiqen, që të mos i ndajnë shprehjet me dy fjalë.
  const t = normalizo(titulli.replace(/(?<=\p{L})(\/(e|ja|re)|\((e|ja|re)\))(?!\p{L})/giu, ""));
  const gjetur = RREGULLAT.find(([, rregulli]) => rregulli.test(t))?.[0];
  if (gjetur) return gjetur;
  if (roli === "SWE") return "teknologji";
  if (roli === "Asistent/PR") return "zyre";
  return "tjeter";
}

export const eshteKategori = (v: unknown): v is Kategoria => typeof v === "string" && Object.hasOwn(KATEGORITE, v);

/** Fusha nga puna e ngrirë te intervistat.konteksti; intervistat e vjetra s'e kanë dhe e marrin nga titulli. */
export function kategoriaNga(puna: { titulli: string; roli?: string | null; kategoria?: unknown }): Kategoria {
  return eshteKategori(puna.kategoria) ? puna.kategoria : kategoriaEPunes(puna.titulli, puna.roli);
}

/** Vlera për kolonat `roli` (punet, intervistat), që pranojnë vetëm këto tri. */
export function rolIKategorise(k: Kategoria): "SWE" | "Asistent/PR" | "Tjetër" {
  return k === "teknologji" ? "SWE" : k === "zyre" ? "Asistent/PR" : "Tjetër";
}
