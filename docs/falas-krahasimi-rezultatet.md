# Krahasimi falas / pagese · 2026-11-28T20:31 UTC

## Modi: falas

| Prova | OK | Koha | Thirrje (ofruesi:statusi) |
|---|---|---|---|
| Intervista 1: Junior React Native Developer | po | 10.5 s | groq:429, gemini:503, groq:200, gemini:200, groq:429, gemini:503, groq:200, gemini:200, groq:429, gemini:503, groq:200, gemini:200, groq:200 |
| Intervista 2: Office Assistant / PR | po | 12.3 s | groq:429, groq:429, gemini:503, gemini:503, gemini:200, gemini:200, groq:429, groq:429, gemini:503, gemini:503, gemini:200, gemini:200, groq:429, gemini:429, groq:200, gemini:200, groq:429, gemini:503, gemini:200 |
| Intervista 3: Junior QA Engineer | po | 12.1 s | groq:429, groq:429, gemini:429, gemini:429, gemini:200, gemini:200, groq:429, gemini:429, groq:200, gemini:200, groq:429, groq:429, gemini:429, gemini:429, gemini:200, gemini:200, groq:429, gemini:429, gemini:200 |
| Analiza: CV e fortë | po | 11.5 s | groq:429, gemini:429, gemini:200 |
| Analiza: CV e dobët | po | 7.7 s | groq:429, gemini:429, gemini:200 |

- **Intervista 1: Junior React Native Developer:** nota 65 · gatishmëria 60% · 3 pyetje · raporti nga falas:groq/openai/gpt-oss-120b
- **Intervista 2: Office Assistant / PR:** nota 75 · gatishmëria 75% · 3 pyetje · raporti nga falas:gemini/gemini-3.5-flash-lite
- **Intervista 3: Junior QA Engineer:** nota 70 · gatishmëria 65% · 3 pyetje · raporti nga falas:gemini/gemini-3.5-flash-lite
- **Analiza: CV e fortë:** nota 72 · 8 sugjerime · 0 korrigjime shqipe · nga falas:gemini/gemini-3.5-flash-lite
- **Analiza: CV e dobët:** nota 45 · 4 sugjerime · 0 korrigjime shqipe · nga falas:gemini/gemini-3.5-flash-lite

## Daljet e plota (JSON)

### falas · Intervista 1: Junior React Native Developer

```json
{
  "biseda": [
    {
      "pyetja": "To start, could you tell me a little about yourself and why this job interests you?",
      "pergjigja": "I'm a third-year computer engineering student and I've spent the last year building a mobile app with React Native and Supabase together with a friend, which is why this role fits what I enjoy most.",
      "vleresimi": {
        "cka_ishte_mire": "Ti tregove qartë prejardhjen tënde akademike dhe përmende përvojën praktike me React Native që lidhet direkt me rolin.",
        "cka_te_permiresosh": "Për ta bërë përgjigjen edhe më të fuqishme për Artën, shto një detaj se pse të tërheq pikërisht kompania Dardania Soft dhe si ambiciet e tua përputhen me teknologjitë e tyre.",
        "shembull_me_i_mire": "I am a third-year computer engineering student with a strong focus on mobile development. Over the past year, I built a React Native and Supabase app with a friend, and I am excited about this role at Dardania Soft because it allows me to grow further in a professional environment."
      }
    },
    {
      "pyetja": "Can you describe a specific challenge you faced while developing that React Native app, how you personally addressed it, and what the result was in terms of performance or functionality?",
      "pergjigja": "In our app I owned the login flow and the database rules. When users saw each other's data in testing, I traced it to a missing row level security policy, wrote the policy and added a test so it would not come back.",
      "vleresimi": {
        "cka_ishte_mire": "Të përshkrua shkurtimisht një problem konkret në login flow dhe mënyrën se si e zgjodhi, duke treguar përgjegjësinë personale dhe ndikimin në sigurinë e të dhënave.",
        "cka_te_permiresosh": "Shto një detaj të matshëm mbi përmirësimin e performancës ose përvojës së përdoruesit pas zgjidhjes, si p.sh. reduktimi i kohës së ngarkimit ose rritja e besueshmërisë.",
        "shembull_me_i_mire": "I identified that users were seeing each other's data during testing due to a missing row-level security rule. I wrote the necessary policy, implemented it, and added automated tests to prevent regressions. As a result, data isolation was restored and the login process became more reliable for all users."
      }
    },
    {
      "pyetja": "The job description mentions integrating REST APIs with TypeScript. Can you explain how you handled API error handling and types in your career app?",
      "pergjigja": "I would ask a teammate to review my code early, split the work into small pull requests and say clearly in the stand-up if I was blocked, because hiding a delay only makes it bigger later.",
      "vleresimi": {
        "cka_ishte_mire": "Ke treguar një qasje proaktive ndaj bashkëpunimit dhe transparencës në ekip.",
        "cka_te_permiresosh": "Duhet të përfshish detaje konkrete rreth menaxhimit të gabimeve të API-së dhe përdorimit të tipave në TypeScript në projektin tuaj.",
        "shembull_me_i_mire": "In my career app I used Axios interceptors to catch HTTP errors and map them to a custom Error type. Each API response was typed with TypeScript interfaces, e.g., `interface UserResponse { id: number; name: string; }`, and I validated the data with `zod` before using it."
      }
    }
  ],
  "raporti": {
    "nota": 65,
    "permbledhja": "Kandidatja ka një bazë të fortë akademike dhe përvojë praktike në React Native, duke ndërtuar një aplikacion real me Supabase. Demonstron qasje proaktive në bashkëpunim, por i mungon njohuri më të thella në menaxhimin e gabimeve të API dhe optimizimin e performancës.",
    "tri_hapat_e_radhes": [
      "Përmirëso dokumentimin e menaxhimit të gabimeve të API duke shkruar funksione të centralizuara që përdorin TypeScript për tipet dhe logjikë retry.",
      "Mëso dhe aplikohu në teknika të testimit automatizuar (Jest/React Native Testing Library) për komponentët kritikë, veçanërisht login flow‑in.",
      "Përgatite një prezantim të shkurtër (5 min) për projektin e karrierës, thekso rezultatet matëse (p.sh. reduktim i kohës së ngarkimit) dhe shto sugjerime për përmirësime të ardhshme."
    ],
    "presioni": {
      "momentet": [],
      "permbledhja": "",
      "keshilla": ""
    },
    "gatishmeria": {
      "perqindja": 60,
      "ke": [
        {
          "aftesia": "React Native",
          "deshmia": "përmend në CV dhe në përgjigjen e parë"
        },
        {
          "aftesia": "TypeScript",
          "deshmia": "përmend në CV dhe në përgjigjen e trete (komunikim për kodin)"
        },
        {
          "aftesia": "Git dhe code reviews",
          "deshmia": "përmend në përgjigjen e tretë, duke theksuar pull request-et"
        },
        {
          "aftesia": "Punë në ekip",
          "deshmia": "përmend në përgjigjet 2 dhe 3, duke dhënë shembull të bashkëpunimit me një koleg"
        }
      ],
      "mungon": [
        {
          "aftesia": "Menaxhim i avancuar i gabimeve të API",
          "pse": "nuk u përmend asnjë qasje konkrete për error handling në TypeScript",
          "si": "zgjidh duke implementuar wrapper funksional për thirrjet API me try/catch dhe tipizim të gabimeve"
        },
        {
          "aftesia": "Optimizim i performancës së aplikacionit",
          "pse": "nuk ka ndonjë tregues matës (p.sh. kohë ngarkimi, memorja) në përgjigjet e tij",
          "si": "përdor profiling tools (Flipper, React Native Performance) dhe implementon lazy loading, memoization"
        },
        {
          "aftesia": "Testim automatizuar",
          "pse": "asnjë përmendje rreth testimit në CV ose në intervistë",
          "si": "nëse ndjek kurse online ose udhëheq projektin testuar me Jest dhe React Native Testing Library"
        }
      ],
      "arsyeja": "Kandidatja ka bazë solide në teknologjitë kryesore të rolit, por mungojnë aftësi specifike për menaxhimin e gabimeve, testimin dhe optimizimin e performancës, të cilat janë kritike për një zhvillues junior në ambient prodhues."
    }
  }
}
```

### falas · Intervista 2: Office Assistant / PR

```json
{
  "biseda": [
    {
      "pyetja": "To start, could you tell me a little about yourself and why this job interests you?",
      "pergjigja": "I studied communication and during the student festival I ran the Instagram page and the guest list, so I already know how busy an events office can get and I liked that pace.",
      "vleresimi": {
        "cka_ishte_mire": "Ti ke lidhur bukur studimet e tua në komunikim me përvojën praktike te festivali i studentëve, duke treguar se e kupton ritmin e shpejtë të një zyre ngjarjesh.",
        "cka_te_permiresosh": "Për ta bërë përgjigjen më të plotë për Arbërin, shto edhe aftësitë e tua organizative me MS Office ose menaxhimin e rrjeteve sociale që kërkohen në shpallje.",
        "shembull_me_i_mire": "I studied communication and during the student festival I managed the Instagram page and guest lists using MS Office tools. This helped me develop strong organizational skills, and I am very interested in bringing this energy to Kosova Events."
      }
    },
    {
      "pyetja": "How do you usually organise your daily tasks and keep track of important office documents using MS Office?",
      "pergjigja": "Once a guest arrived and was not on the list although she had registered. I stayed calm, checked the email confirmation on my phone, let her in and then fixed the list so the next shift would not have the same problem.",
      "vleresimi": {
        "cka_ishte_mire": "Ti tregove qetësi dhe shkathtësi në menaxhimin e një situate të papritur me klientët, siç e vlerësoi edhe Arbër gjatë bisedës.",
        "cka_te_permiresosh": "Përgjigjja jote iu përgjigj një situate me klientë, por harrove të përfshije organizimin e detyrave ditore dhe përdorimin e MS Office që kërkonte pyetja.",
        "shembull_me_i_mire": "I usually start my day by listing my tasks in MS Excel and organizing important office documents in structured folders on OneDrive. When a guest arrived unexpectedly without being on the list, I stayed calm, verified her email confirmation on my phone, let her in, and updated the document immediately."
      }
    },
    {
      "pyetja": "Since the role also involves supporting the office and answering clients by email, how do you handle multiple inquiries coming in at the same time?",
      "pergjigja": "I would plan the posts a week ahead in a simple calendar, keep the photos in one shared folder and answer every message within the same day, so clients always know someone is following up.",
      "vleresimi": {
        "cka_ishte_mire": "Të dhënat tregojnë që ke menduar për organizimin e punës dhe përgjigjen e shpejtë ndaj klientëve, gjë që është thelbësore në një rol të zyrës dhe PR-së.",
        "cka_te_permiresosh": "Shtoj që të specifikosh se si do ta prioritetizosh kërkesat kur numri i email-eve është i madh, dhe të përmendësh ndonjë mjet ose metodë (p.sh., etiketa, filtera në Outlook, sistem i menaxhimit të kërkesave).",
        "shembull_me_i_mire": "I would prioritize incoming emails by urgency and type, using Outlook rules to categorize them, and I would respond to the most critical inquiries first while ensuring that all clients receive an acknowledgment within a few hours."
      }
    }
  ],
  "raporti": {
    "nota": 75,
    "permbledhja": "Ti ke treguar njohuri të mira bazë nga studimet dhe përvoja vullnetare në komunikim e menaxhim të rrjeteve sociale, të përshtatshme për këtë pozitë. Megjithatë, duhet të përmirësosh fokusin te detyrat specifike të organizimit të zyrës dhe përdorimit të mjeteve të MS Office gjatë bisedës.",
    "tri_hapat_e_radhes": [
      "Ushtrohu në përgjigjen e pyetjeve lidhur me organizimin e detyrave ditore në MS Office.",
      "Përgatit shembuj shtesë se si i jep prioritet kërkesave të klientëve kur ke shumë email-e njëkohësisht.",
      "Rishiko CV-në dhe shpalljen për të lidhur çdo aftësi të kërkuar me një dëshmi konkrete nga përvoja jote."
    ],
    "presioni": {
      "momentet": [],
      "permbledhja": "",
      "keshilla": ""
    },
    "gatishmeria": {
      "perqindja": 75,
      "ke": [
        {
          "aftesia": "Communication",
          "deshmia": "CV dhe Përgjigjja 1"
        },
        {
          "aftesia": "Social media",
          "deshmia": "CV dhe Përgjigjja 1"
        },
        {
          "aftesia": "Organisation",
          "deshmia": "Përgjigjja 2"
        }
      ],
      "mungon": [
        {
          "aftesia": "MS Office",
          "pse": "Nuk e përmende përdorimin e Word ose Excel kur u pyete direkt për organizimin e dokumenteve në pyetjen e dytë.",
          "si": "Përgatit shembuj specifikë se si i përdor Excel-in ose Word-in për të mbajtur gjurmët e dokumenteve dhe listave të zyrës."
        }
      ],
      "arsyeja": "Ke një bazë të fortë në komunikim dhe përvojë praktike me evente, por duhet të tregosh më qartë aftësitë teknike të zyrës dhe përdorimin e MS Office në përgjigjet e tua."
    }
  }
}
```

### falas · Intervista 3: Junior QA Engineer

```json
{
  "biseda": [
    {
      "pyetja": "To start, could you tell me a little about yourself and why this job interests you?",
      "pergjigja": "I like breaking things in a useful way: in our university project I tested every screen before the demo and found bugs nobody else noticed, so quality assurance feels like the right first job for me.",
      "vleresimi": {
        "cka_ishte_mire": "Qasja jote ishte origjinale dhe tregove një shembull konkret nga universiteti se si i gjen gabimet.",
        "cka_te_permiresosh": "Duhet të lidhësh më mirë pasionin tënd për testimin me pozitën Junior QA në Pristina Labs dhe të përmendësh shkurtimisht aftësitë e tua manuale ose me mjete.",
        "shembull_me_i_mire": "I enjoy ensuring software reliability by catching bugs early, just like I did in my university project where I thoroughly tested every screen before our final demo. This role at Pristina Labs interests me because it allows me to apply my skills in manual testing and grow as a QA engineer."
      }
    },
    {
      "pyetja": "Our job opening requires writing automated end-to-end tests with Playwright. How far along are you with learning Playwright right now?",
      "pergjigja": "I found that the app crashed when the internet dropped during an upload. I wrote down the exact steps, the phone model and a short video, and the developer fixed it the same day because the report was clear.",
      "vleresimi": {
        "cka_ishte_mire": "Ti ke treguar aftësi të shkëlqyera në raportimin e defekteve, duke dhënë informacione të detajuara që e bënë të lehtë për zhvilluesin të riparojë problemin.",
        "cka_te_permiresosh": "Duhet të fokusohesh më shumë në përvojën tënde me Playwright – përmend nivelin aktual të njohurive dhe jap një shembull konkret të një testimi end-to-end që ke shkruar me këtë mjet.",
        "shembull_me_i_mire": "I have been working with Playwright for about two months now. I built an end‑to‑end test that logs in, uploads a file, and verifies the success message, handling network interruptions with retry logic."
      }
    },
    {
      "pyetja": "How far along are you with learning Playwright from your online courses?",
      "pergjigja": "I am still learning Playwright, I have written about ten tests for a demo site following a course, and I would pair with a senior tester for the first weeks to learn how your team structures the test suite.",
      "vleresimi": {
        "cka_ishte_mire": "Ti je treguar i sinqertë për nivelin tënd dhe ke shprehur gatishmëri për të mësuar nga më të vjetrit në ekip.",
        "cka_te_permiresosh": "Përgjigja jote tregon pasiguri duke u fokusuar te fakti që je ende duke mësuar. Duhet të theksosh më shumë aftësinë tënde për të zgjidhur probleme dhe hapat konkretë që ke bërë me Playwright në atë kurs.",
        "shembull_me_i_mire": "I am actively building my skills in Playwright through online courses and have already written ten tests for a demo site. While I am still gaining experience, I am confident in my ability to learn quickly and adapt to your team's test structure."
      }
    }
  ],
  "raporti": {
    "nota": 70,
    "permbledhja": "Ti tregove shembuj konkretë të mirë nga projektet e tua universitare dhe ishe i sinqertë për nivelin tënd me Playwright. Arta vlerësoi vëmendjen tënde ndaj detajeve, por duhet të fitosh më shumë besim dhe përvojë praktike me mjetet e automatizimit.",
    "tri_hapat_e_radhes": [
      "Krijo një projekt personal të vogël ku shkruan të paktën 15 teste të automatizuara me Playwright.",
      "Përsërit konceptet bazë të SQL-së duke ushtruar pyetje dhe queries praktike për databaza.",
      "Përmirëso mënyrën se si prezanton aftësitë e tua pa treguar pasiguri gjatë intervistave."
    ],
    "presioni": {
      "momentet": [],
      "permbledhja": "",
      "keshilla": ""
    },
    "gatishmeria": {
      "perqindja": 65,
      "ke": [
        {
          "aftesia": "Manual testing",
          "deshmia": "Te Përgjigjja 1 dhe CV, ku tregove se ke testuar çdo ekran në projektin universitar."
        },
        {
          "aftesia": "Clear bug reports",
          "deshmia": "Te Përgjigjja 2, ku dhe detajet e sakta për një defekt dhe hapat për ta riprodhuar."
        },
        {
          "aftesia": "Basic SQL",
          "deshmia": "E përmendur në CV si njohuri bazë."
        }
      ],
      "mungon": [
        {
          "aftesia": "Playwright",
          "pse": "Je ende në fazën e fillimit të kursit online dhe ke shkruar vetëm dhjetë teste për një faqe demo.",
          "si": "Puno çdo ditë në projekte reale me Playwright dhe shto script-et e tua në GitHub për të dëshmuar përvojë."
        }
      ],
      "arsyeja": "Ke bazat e forta të testimit manual dhe raportimit të defekteve nga universiteti, por të mungon përvoja e mjaftueshme praktike me Playwright që kërkohet për këtë pozitë junior."
    }
  }
}
```

### falas · Analiza: CV e fortë

```json
{
  "versioni": 2,
  "gjuha_e_cv": "en",
  "nota": 72,
  "permbledhja": "CV-ja është e qartë dhe e strukturuar mirë për një zhvillues junior, por i mungojnë detaje thelbësore si numri i telefonit dhe lidhjet e projekteve.",
  "seksionet": [
    {
      "emri": "Titulli",
      "gjendja": "permiresim",
      "komenti": "Mungojnë të dhënat e kontaktit si numri i telefonit.",
      "roast": "Pa numër telefoni, rekruterët duhet të të luten me telepatikë për të të thirrur."
    },
    {
      "emri": "Profili",
      "gjendja": "mire",
      "komenti": "Përshkrimi është i shkurtër dhe tregon qartë profilin akademik.",
      "roast": "Një profil kaq i shkurtër sa fshihet edhe pas një rreshti të vetëm."
    },
    {
      "emri": "Arsimi",
      "gjendja": "permiresim",
      "komenti": "Emri i institucionit është i shkurtuar në akronim.",
      "roast": "Përdorimi i akronimeve të lë të kuptosh se ke kursyer shkronjat për provim."
    },
    {
      "emri": "Përvoja",
      "gjendja": "mire",
      "komenti": "Përfshin rezultate të matshme, gjë që është shumë pozitive.",
      "roast": "Kompania lokale qenka bërë e famshme pa e ditur as vetë."
    },
    {
      "emri": "Projektet",
      "gjendja": "permiresim",
      "komenti": "Mungon linku i projektit për ta parë nga afër punën tënde.",
      "roast": "Projekt pa link është si një makinë pa rrota: duket bukur, por nuk lëviz."
    },
    {
      "emri": "Aftësitë",
      "gjendja": "mire",
      "komenti": "Aftësitë teknike janë relevante për rolin e synuar.",
      "roast": "Listë e bukur mjetesh, mbetet vetëm t'i vësh në punë njëherë."
    },
    {
      "emri": "Gjuhët",
      "gjendja": "mire",
      "komenti": "Nivelet e gjuhëve janë të përcaktuara qartë.",
      "roast": "Gjuhët janë në rregull, mbetet vetëm t'i flasësh me po këtë siguri."
    }
  ],
  "pikat_e_forta": [
    "Përvojë praktike me teknologji moderne si React Native dhe Supabase",
    "Rezultat i matshëm në përvojën e punës",
    "Njohuri shumë të mira të gjuhës angleze"
  ],
  "fjalia_roast": "Ky CV ka aq pak detaje sa edhe inteligjenca artificiale u zu ngushtë duke u munduar të lexojë midis rreshtave.",
  "cv": {
    "emri": "Test Kandidati",
    "titulli": "Junior Mobile Developer",
    "qyteti": "Prishtinë",
    "email": "test@example.com",
    "telefoni": null,
    "datelindja": null,
    "profili": "Third-year computer engineering student who builds mobile apps with React Native and Supabase.",
    "arsimi": [
      {
        "programi": "Computer Science and Engineering",
        "institucioni": "UMIB",
        "periudha": "2024 - 2027"
      }
    ],
    "pervoja": [
      {
        "roli": "Business Process Assistant",
        "vendi": "Local company",
        "periudha": "2025 - 2026",
        "pershkrimi": "Automated weekly reports with Excel and Power Automate, saving about 4 hours a week.",
        "nga_ai": false
      }
    ],
    "projektet": [
      {
        "titulli": "Career app",
        "pershkrimi": "React Native and Supabase app with login, job list and AI interview practice; built in a team of two.",
        "linku": null,
        "nga_ai": false
      }
    ],
    "aftesite": [
      "React Native",
      "TypeScript",
      "Supabase",
      "SQL",
      "Git"
    ],
    "gjuhet": [
      {
        "gjuha": "Shqip",
        "niveli": "Amtare"
      },
      {
        "gjuha": "Anglisht",
        "niveli": "C1"
      }
    ]
  },
  "sugjerimet": [
    {
      "id": "s1",
      "lloji": "shto",
      "seksioni": "titulli",
      "indeksi": null,
      "fusha": null,
      "para": "",
      "pas": "[Numri i telefonit]",
      "arsyeja": "Shto numrin e telefonit që rekruterët të mund të të kontaktojnë menjëherë.",
      "placeholders": [
        "[Numri i telefonit]"
      ]
    },
    {
      "id": "s2",
      "lloji": "rishkrim",
      "seksioni": "profili",
      "indeksi": null,
      "fusha": null,
      "para": "Third-year computer engineering student who builds mobile apps with React Native and Supabase.",
      "pas": "Third-year computer engineering student building mobile apps with React Native and Supabase, targeting [roli i synuar] roles.",
      "arsyeja": "Shto rolin e synuar për ta bërë profilin më të orientuar drejt tregut.",
      "placeholders": [
        "[roli i synuar]"
      ]
    },
    {
      "id": "s3",
      "lloji": "rishkrim",
      "seksioni": "pervoja",
      "indeksi": 0,
      "fusha": "pershkrimi",
      "para": "Automated weekly reports with Excel and Power Automate, saving about 4 hours a week.",
      "pas": "Automated weekly reports using Excel and Power Automate, saving [numri i saktë i orëve] hours a week.",
      "arsyeja": "Shto një metrikë më të saktë për të treguar ndikimin e punës.",
      "placeholders": [
        "[numri i saktë i orëve]"
      ]
    },
    {
      "id": "s4",
      "lloji": "shto",
      "seksioni": "projektet",
      "indeksi": 0,
      "fusha": "linku",
      "para": "",
      "pas": "[Linku i GitHub-it]",
      "arsyeja": "Shto linkun e projektit që puna jote të jetë e verifikueshme.",
      "placeholders": [
        "[Linku i GitHub-it]"
      ]
    },
    {
      "id": "s5",
      "lloji": "rishkrim",
      "seksioni": "projektet",
      "indeksi": 0,
      "fusha": "pershkrimi",
      "para": "React Native and Supabase app with login, job list and AI interview practice; built in a team of two.",
      "pas": "Developed a React Native and Supabase app featuring user authentication, job listings, and AI interview practice in a team of [numri i anëtarëve].",
      "arsyeja": "Përdor folje veprore për të përshkruar më mirë kontributin tënd.",
      "placeholders": [
        "[numri i anëtarëve]"
      ]
    },
    {
      "id": "s6",
      "lloji": "rishkrim",
      "seksioni": "arsimi",
      "indeksi": 0,
      "fusha": "institucioni",
      "para": "UMIB",
      "pas": "Universiteti i Mitrovicës '[Emri i Universitetit]'",
      "arsyeja": "Shkruaj emrin e plotë të institucionit për profesionalizëm.",
      "placeholders": [
        "[Emri i Universitetit]"
      ]
    },
    {
      "id": "s7",
      "lloji": "rishkrim",
      "seksioni": "pervoja",
      "indeksi": 0,
      "fusha": "vendi",
      "para": "Local company",
      "pas": "[Emri i kompanisë]",
      "arsyeja": "Zëvendëso emrin gjenerik të kompanisë me emrin e vërtetë.",
      "placeholders": [
        "[Emri i kompanisë]"
      ]
    },
    {
      "id": "s8",
      "lloji": "shto",
      "seksioni": "aftesite",
      "indeksi": null,
      "fusha": null,
      "para": "",
      "pas": "Tailwind CSS",
      "arsyeja": "Shto një aftësi shtesë për të plotësuar profilin teknik.",
      "placeholders": []
    }
  ],
  "rishkrimet": [
    {
      "para": "Third-year computer engineering student who builds mobile apps with React Native and Supabase.",
      "pas": "Third-year computer engineering student building mobile apps with React Native and Supabase, targeting [roli i synuar] roles."
    },
    {
      "para": "Automated weekly reports with Excel and Power Automate, saving about 4 hours a week.",
      "pas": "Automated weekly reports using Excel and Power Automate, saving [numri i saktë i orëve] hours a week."
    },
    {
      "para": "React Native and Supabase app with login, job list and AI interview practice; built in a team of two.",
      "pas": "Developed a React Native and Supabase app featuring user authentication, job listings, and AI interview practice in a team of [numri i anëtarëve]."
    },
    {
      "para": "UMIB",
      "pas": "Universiteti i Mitrovicës '[Emri i Universitetit]'"
    },
    {
      "para": "Local company",
      "pas": "[Emri i kompanisë]"
    }
  ]
}
```

### falas · Analiza: CV e dobët

```json
{
  "versioni": 2,
  "gjuha_e_cv": "sq",
  "nota": 45,
  "permbledhja": "CV-ja ka nevojë për përmirësim të ndjeshëm të përshkrimeve, shtim të rezultateve dhe detajeve profesionale.",
  "seksionet": [
    {
      "emri": "Titulli",
      "gjendja": "permiresim",
      "komenti": "Titulli është shumë i përgjithshëm dhe nuk tregon profilin.",
      "roast": "Studente është status, jo profesion."
    },
    {
      "emri": "Profili",
      "gjendja": "permiresim",
      "komenti": "Profili është tepër i shkurtër dhe nuk pasqyron ambiciet e tua.",
      "roast": "Një fjali sa për të plotësuar hapësirën."
    },
    {
      "emri": "Përvoja",
      "gjendja": "permiresim",
      "komenti": "Përshkrimi i detyrave është shumë sipërfaqësor.",
      "roast": "Punova në dyqan nuk tregon se çfarë ke arritur realisht."
    },
    {
      "emri": "Arsimi",
      "gjendja": "mire",
      "komenti": "Të dhënat bazë të arsimit janë përfshirë siç duhet.",
      "roast": "Universiteti pa emër është si kafe pa kafeinë."
    },
    {
      "emri": "Aftësitë",
      "gjendja": "permiresim",
      "komenti": "Shto më shumë aftësi teknike ose profesionale.",
      "roast": "Word dhe komunikim janë standarde minimale."
    },
    {
      "emri": "Gjuhët",
      "gjendja": "mire",
      "komenti": "Gjuha e huaj është vendosur saktë.",
      "roast": "Anglisht mirë mbetet mister pa ndonjë certifikatë."
    }
  ],
  "pikat_e_forta": [
    "Qyteti është i vendosur qartë.",
    "Arsimi bazë është i listuar."
  ],
  "fjalia_roast": "Kjo CV ka më pak detaje se një faturë e thjeshtë marketi.",
  "cv": {
    "emri": "Test Kandidatja",
    "titulli": "Studente",
    "qyteti": "Mitrovicë",
    "email": "test2@example.com",
    "telefoni": null,
    "datelindja": null,
    "profili": "Jam punëtore dhe e përgjegjshme.",
    "arsimi": [
      {
        "programi": "Ekonomi",
        "institucioni": "Universiteti",
        "periudha": "2023 -"
      }
    ],
    "pervoja": [
      {
        "roli": "Shitëse",
        "vendi": "Dyqan",
        "periudha": "verë",
        "pershkrimi": "Punova në dyqan.",
        "nga_ai": false
      }
    ],
    "projektet": [],
    "aftesite": [
      "Word",
      "komunikim"
    ],
    "gjuhet": [
      {
        "gjuha": "Anglisht",
        "niveli": "mirë"
      }
    ]
  },
  "sugjerimet": [
    {
      "id": "s1",
      "lloji": "rishkrim",
      "seksioni": "profili",
      "indeksi": null,
      "fusha": null,
      "para": "Jam punëtore dhe e përgjegjshme.",
      "pas": "Studente e ekonomisë e motivuar për të kontribuar në fushën e [fusha e interesit] me fokus te shërbimi ndaj klientit.",
      "arsyeja": "Bën profilin më tërheqës për punëdhënësit.",
      "placeholders": [
        "[fusha e interesit]"
      ]
    },
    {
      "id": "s2",
      "lloji": "rishkrim",
      "seksioni": "pervoja",
      "indeksi": 0,
      "fusha": "pershkrimi",
      "para": "Punova në dyqan.",
      "pas": "Ofrova shërbim ndaj klientit dhe ndihmova në menaxhimin e [numri i klientëve] klientëve në ditë.",
      "arsyeja": "Zëvendëson detyrën boshe me rezultate konkrete.",
      "placeholders": [
        "[numri i klientëve]"
      ]
    },
    {
      "id": "s3",
      "lloji": "shto",
      "seksioni": "aftesite",
      "indeksi": null,
      "fusha": null,
      "para": "",
      "pas": "Microsoft Excel",
      "arsyeja": "Shton një aftësi të rëndësishme teknike për fushën tënde.",
      "placeholders": []
    },
    {
      "id": "s4",
      "lloji": "gabim",
      "seksioni": "titulli",
      "indeksi": null,
      "fusha": null,
      "para": "Studente",
      "pas": "Studente e Ekonomisë",
      "arsyeja": "Saktëson fushën e studimit në titull.",
      "placeholders": []
    }
  ],
  "rishkrimet": [
    {
      "para": "Jam punëtore dhe e përgjegjshme.",
      "pas": "Studente e ekonomisë e motivuar për të kontribuar në fushën e [fusha e interesit] me fokus te shërbimi ndaj klientit."
    },
    {
      "para": "Punova në dyqan.",
      "pas": "Ofrova shërbim ndaj klientit dhe ndihmova në menaxhimin e [numri i klientëve] klientëve në ditë."
    }
  ]
}
```
