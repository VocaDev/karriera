// CV e shpikur për testet dhe për renderimin e mostrave (asnjë e dhënë e vërtetë personale).
export const CV_SHEMBULL = {
  emri: "Arta Krasniqi",
  titulli: "Studente e Shkencave Kompjuterike • Praktikante",
  qyteti: "Prizren, Kosovë",
  email: "arta.krasniqi@shembull.com",
  telefoni: "+383 44 000 000",
  datelindja: null,
  profili:
    "Studente e motivuar e Shkencave Kompjuterike me përvojë në analizë të dhënash dhe zhvillim web. Jam komunikuese e mirë dhe punoj mirë në grup. Kërkoj të kontribuoj aktivisht në projektet e Nova Labs Prishtina, duke sjellë angazhim të plotë.",
  arsimi: [{ programi: "Bachelor në Shkenca Kompjuterike", institucioni: "Universiteti i Prizrenit", periudha: "Tetor 2024 – Qershor 2027" }],
  pervoja: [
    {
      roli: "Praktikante — Analizë të Dhënash",
      vendi: "Ibri Tech — Prishtinë",
      periudha: "Nëntor 2025 – Shkurt 2026",
      pershkrimi:
        "- Pastrim i të dhënave dhe analizë eksploratore me Python dhe Pandas. - Ndërtova një model bazë për parashikimin e shitjeve. - Vizualizime me Matplotlib për ekipin.",
      nga_ai: false,
    },
  ],
  projektet: [
    {
      titulli: "Rezervo – platformë rezervimesh (projekt aktiv)",
      pershkrimi: "Platformë web për sallonet e vogla me rezervim online, ndërtuar me Next.js dhe Supabase.",
      linku: "github.com/arta-shembull/rezervo",
      nga_ai: false,
    },
    { titulli: "Faqja e një kafeneje", pershkrimi: "Faqe me menu dhe formular kontakti me HTML dhe CSS.", linku: null, nga_ai: false },
  ],
  aftesite: [
    "Python", "JavaScript", "TypeScript", "SQL", "HTML", "CSS", "Next.js", "React", "Tailwind CSS", "Pandas", "NumPy",
    "Matplotlib", "Git", "GitHub", "VSCode", "Supabase", "PostgreSQL", "Vercel",
  ],
  gjuhet: [
    { gjuha: "Shqip", niveli: "amtare" },
    { gjuha: "Anglisht", niveli: "C1" },
  ],
  lidhjet: { github: "https://github.com/arta-shembull", linkedin: null, portfolio: null },
};

/** Çka mund të kthejë AI-ja te "permireso" (me gabime që kontrollet duhet t'i kapin). */
export const AI_SHEMBULL = {
  titulli: "Data & Web Developer · Studente e Shkencave Kompjuterike",
  profili:
    "Studente e Shkencave Kompjuterike që ndërton produkte web dhe analizon të dhëna me Python. Gjatë praktikës te Ibri Tech pastroi dhe vizualizoi të dhëna reale shitjesh. Kërkoj të kontribuoj në projektet e Nova Labs Prishtina.",
  pervoja: [
    {
      pikat: [
        "Pastrova dhe analizova [sa rreshta të dhënash] të dhëna shitjesh me Python dhe Pandas",
        "Ndërtova një model bazë parashikimi që arriti saktësi 87% në të dhënat e testit",
        "Krijova vizualizime me Matplotlib që ekipi i përdori në takimet javore",
      ],
    },
  ],
  projektet: [
    {
      pershkrimi: "Platformë rezervimesh për sallonet e vogla në Kosovë",
      pikat: ["Ndërtova rezervimin online me Next.js dhe Supabase", "Vendosa faqen në Vercel për 12 biznese"],
      stack: ["Next.js", "Supabase", "Docker"],
      periudha: "2023",
      statusi: "aktiv",
    },
    { pershkrimi: "Faqe statike për një kafene", pikat: [], stack: ["HTML", "CSS"], periudha: null, statusi: null },
  ],
  aftesite_grupet: [
    { grupi: "programim", aftesite: ["Python", "SQL", "JavaScript", "TypeScript", "HTML", "CSS"] },
    { grupi: "te_dhenat", aftesite: ["Pandas", "NumPy", "Matplotlib", "PostgreSQL", "TensorFlow"] },
    { grupi: "framework", aftesite: ["Next.js", "React", "Tailwind CSS"] },
    { grupi: "mjetet", aftesite: ["Git", "GitHub", "Supabase", "Vercel", "VSCode"] },
  ],
  lidhjet: { github: "https://github.com/arta-shembull", linkedin: "https://linkedin.com/in/arta-e-shpikur", portfolio: null },
};
