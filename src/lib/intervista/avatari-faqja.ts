// Faqja e avatarit për WebView-in e intervistës me zë (portuar nga prototipi Karriera-Intervista,
// app/src/spike/intervista-faqja.ts, 10.11). AGENTS.md: avatari (TalkingHead 3D) jeton qëllimisht në WebView.
//
// Çka bën kjo faqe: VETËM flet. Mikrofoni, transkripti, butonat dhe gjendjet janë native (ekrani [id].tsx);
// pa kamerë, pa MediaPipe, pa mikrofon këtu. Faqja s'flet me internetin për intervistën: audio vjen nga app-i
// (postMessage), dhe ngarkon vetëm three.js, TalkingHead dhe modelin nga jsDelivr (versione të ngrira).
//
// Lip-sync: Gemini TTS kthen vetëm audio (WAV), pa vizema dhe pa kohët e fjalëve që jepte edge-tts. Faqja e di
// kohëzgjatjen e saktë të audios pas dekodimit dhe e ndan mes fjalëve sipas peshës (numri i vizemave + pushim te presja
// dhe te fundi i fjalisë), pastaj ia jep TalkingHead-it si në prototip (docs/zeri-ne-app.md §3). Pa thirrje shtesë.
//
// Arbër: s'ka ende model 3D mashkullor, ndaj një unazë neutrale pulson me zërin (pa fytyrë femërore).
// Nëse avatari s'ngarkohet (pa WebGL, pa internet për CDN-në), e njëjta unazë, me zë.
//
// Kujdes: brenda faqes s'përdoren backtick as "${", sepse e gjithë faqja është një String.raw.

import { SFONDI_I_ZYRES } from "./sfondi-zyra";

/** Modeli i Artës: i njëjti skedar si assets/avatar/arta.glb (blob 01d4e1b), i publikuar te commit-i i ngrirë. */
export const URL_I_MODELIT =
  "https://cdn.jsdelivr.net/gh/VocaDev/karriera@461cbaa47946cba42a087ec58db022fc512b69d0/spike/mpfb-opt.glb";

export const FAQJA_E_AVATARIT = String.raw`<!doctype html>
<html lang="sq">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<title>Intervistuesi</title>
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@0.186.0/build/three.module.js",
  "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.186.0/examples/jsm/",
  "talkinghead": "https://cdn.jsdelivr.net/gh/met4citizen/TalkingHead@1.8/modules/talkinghead.mjs"
} }
</script>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-user-select: none; user-select: none; }
  html, body { height: 100%; overflow: hidden; background: var(--sfondi, #F5F5F4); }
  /* Zyra prapa Artës: vizatim yni (sfondi-zyra.ts), me mjegullim të lehtë (thellësi fushe); në temën e errët zbehet si në mbrëmje. */
  #zyra { position: fixed; inset: -8px; filter: blur(2.4px) saturate(0.95); }
  #zyra svg { width: 100%; height: 100%; display: block; }
  body.erret #zyra { filter: blur(2.4px) brightness(0.42) saturate(0.7); }
  #avatar { position: fixed; inset: 0; pointer-events: none; touch-action: none; }
  #unaza { position: fixed; left: 50%; top: 50%; width: 132px; height: 132px; margin: -66px 0 0 -66px; border-radius: 50%;
    border: 9px solid var(--unaza, #A8A29E); display: flex; align-items: center; justify-content: center;
    font: 700 20px -apple-system, system-ui, sans-serif; color: var(--teksti, #1C1917); will-change: transform; }
  #prek { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); min-height: 44px; padding: 0 20px;
    border: 0; border-radius: 22px; font: 600 15px -apple-system, system-ui, sans-serif;
    background: var(--teksti, #1C1917); color: var(--sfondi, #F5F5F4); }
  #kamera { position: fixed; right: 10px; bottom: 10px; width: 84px; height: 112px; object-fit: cover; border-radius: 14px;
    transform: scaleX(-1); background: #000; border: 2px solid rgba(255,255,255,0.85); box-shadow: 0 2px 10px rgba(0,0,0,0.25); }
  [hidden] { display: none !important; }
</style>
</head>
<body>
<div id="zyra" aria-hidden="true" hidden>__SFONDI_I_ZYRES__</div>
<div id="avatar"></div>
<div id="unaza" hidden></div>
<button id="prek" hidden>Prek për ta dëgjuar</button>
<video id="kamera" playsinline muted autoplay hidden></video>

<script type="module">
const $ = (id) => document.getElementById(id);
const pritje = (ms) => new Promise((r) => setTimeout(r, ms));
const URL_MODELI = "__URL_I_MODELIT__";

function teApp(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
window.addEventListener("error", (e) => teApp({ lloji: "gabim", kodi: "faqja", mesazhi: String(e.message || "").slice(0, 200) }));
window.addEventListener("unhandledrejection", (e) => teApp({ lloji: "gabim", kodi: "faqja", mesazhi: String((e.reason && e.reason.message) || e.reason || "").slice(0, 200) }));

// ---------- Zëri: një AudioContext; iPhone-it i themi "play-and-record" (altoparlanti, edhe në Silent) ----------
let head = null, ctxRezerve = null;
function ctx() {
  const c = head ? head.audioCtx : (ctxRezerve || (ctxRezerve = new (window.AudioContext || window.webkitAudioContext)()));
  if (c && !c.vezhguar) {
    // Sistemi mund ta pezullojë kontekstin (ndërrimi i sesionit të audios, një njoftim, telefonata): sa po flitet, rinise.
    c.vezhguar = true;
    c.addEventListener("statechange", () => { if (c.state !== "running" && rr) c.resume().catch(() => {}); });
  }
  return c;
}
function sesioni(tipi) {
  // WebKit e vendos menjëherë këtë kategori te sesioni i app-it (sesioni-audio.ts). Kur Arta flet: "playback" (altoparlanti
  // poshtë, edhe në Silent); "play-and-record" këtu zgjidhte modin e thirrjes dhe zëri dilte nga receptori (30.11).
  // Para regjistrimit app-i kërkon "play-and-record", që WebKit të mos e heqë mikrofonin gjatë përgjigjes.
  try { if (navigator.audioSession && navigator.audioSession.type !== tipi) navigator.audioSession.type = tipi; } catch (e) { /* s'ka gjë */ }
  return navigator.audioSession ? navigator.audioSession.type : "";
}
function prekje() {
  return new Promise((r) => {
    $("prek").hidden = false;
    teApp({ lloji: "prek" });
    $("prek").onclick = () => { $("prek").hidden = true; ctx().resume().finally(r); };
  });
}
async function gatiPerTeFolur() {
  sesioni("playback");
  try { await ctx().resume(); } catch (e) { /* provojmë me prekje */ }
  if (ctx().state !== "running") await prekje();
}

// ---------- Shkronja → vizema (shqip; anglisht/gjermanisht përdorin të njëjtën hartë, mjafton për ritmin) ----------
const DIG = { dh: "TH", th: "TH", gj: "kk", ll: "nn", nj: "nn", rr: "RR", sh: "CH", xh: "CH", zh: "CH", ch: "CH", sch: "CH" };
const ONE = { a: "aa", "ä": "E", e: "E", "ë": "E", i: "I", y: "U", o: "O", "ö": "O", u: "U", "ü": "U",
  b: "PP", p: "PP", m: "PP", f: "FF", v: "FF", w: "FF", d: "DD", t: "DD", n: "nn", l: "nn", k: "kk", g: "kk", q: "kk",
  c: "SS", "ç": "CH", x: "SS", s: "SS", "ß": "SS", z: "SS", r: "RR", j: "I", h: "kk" };
function vizemat(fjala) {
  const w = fjala.toLowerCase().replace(/[^a-zëçäöüß]/g, ""), out = [];
  for (let i = 0; i < w.length; i++) {
    const tre = w.slice(i, i + 3), dy = w.slice(i, i + 2);
    if (DIG[tre]) { out.push(DIG[tre]); i += 2; continue; }
    if (DIG[dy]) { out.push(DIG[dy]); i++; continue; }
    if (ONE[w[i]]) out.push(ONE[w[i]]);
  }
  return out;
}

// Kohët e vlerësuara të fjalëve (ms) brenda një fjalie me kohëzgjatje të njohur.
const HESHTJA_PARA_MS = 80, HESHTJA_PAS_MS = 120;
function kohetEFjaleve(teksti, kohezgjatjaMs) {
  const fjalet = teksti.split(/\s+/).filter((w) => vizemat(w).length > 0);
  const flet = fjalet.map((w) => Math.max(1, vizemat(w).length));
  // Pushimet: një audio mbulon gjithë kthesën (reagimi + pyetja), ndaj fundi i fjalisë ka pushimin më të gjatë.
  const pushim = fjalet.map((w, i) => (i >= fjalet.length - 1 ? 0 : /[.?!…]["”»]?$/.test(w) ? 5 : /[,;:—–-]$/.test(w) ? 2.5 : 0));
  const gjithsej = flet.reduce((a, b) => a + b, 0) + pushim.reduce((a, b) => a + b, 0);
  const koha = Math.max(200, kohezgjatjaMs - HESHTJA_PARA_MS - HESHTJA_PAS_MS);
  const njesia = gjithsej > 0 ? koha / gjithsej : 0;
  const r = { words: [], wtimes: [], wdurations: [], visemes: [], vtimes: [], vdurations: [] };
  let t = HESHTJA_PARA_MS;
  fjalet.forEach((w, i) => {
    const d = flet[i] * njesia;
    r.words.push(w); r.wtimes.push(t); r.wdurations.push(d);
    const v = vizemat(w), hapi = d / v.length;
    v.forEach((x, k) => { r.visemes.push(x); r.vtimes.push(t + k * hapi); r.vdurations.push(hapi); });
    t += d + pushim[i] * njesia;
  });
  return r;
}
function neBajte(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }

// ---------- Unaza (Arbër, ose kur avatari s'ngarkohet) ----------
let analizuesi = null;
function pulsoUnazen() {
  const t = new Uint8Array(analizuesi.fftSize);
  const hap = () => {
    analizuesi.getByteTimeDomainData(t);
    let s = 0;
    for (const v of t) s += ((v - 128) / 128) ** 2;
    $("unaza").style.transform = "scale(" + (1 + Math.min(Math.sqrt(s / t.length) * 2.4, 0.3)).toFixed(3) + ")";
    requestAnimationFrame(hap);
  };
  hap();
}
function tregoUnazen(emri) {
  $("zyra").hidden = true;
  if (head) { try { head.stop(); } catch (e) { /* s'ka gjë */ } head = null; }
  $("avatar").hidden = true;
  $("unaza").textContent = emri;
  $("unaza").hidden = false;
}

// ---------- Mimika ----------
function avatari(fn) { if (head) { try { fn(head); } catch (e) { /* avatari s'e ndal zërin */ } } }
function shpreh(sh) {
  avatari((h) => {
    if (sh === "buzeqeshje") h.setMood("happy");
    else if (sh === "interesim") { h.setMood("neutral"); h.playGesture("😊", 1.8); }
    else if (sh === "empati") { h.setMood("happy"); h.playGesture("yes", 1.3); }
    else h.setMood("neutral");
  });
}

// ---------- Të folurit ----------
let zinxhiri = Promise.resolve();
let burimet = [];        // burimet e unazës, për "ndalo"
let fundiPaAvatar = 0;   // kur mbaron zëri i fundit i unazës
let radha = 0;           // çdo "fol" e re anulon të vjetrën

function poFlet() {
  if (rr && ctx().currentTime < rr.fundi) return true;
  if (head) return head.isSpeaking || head.speechQueue.length > 0;
  return ctx().currentTime < fundiPaAvatar;
}
function lidhUnazen() {
  if (!analizuesi) { analizuesi = ctx().createAnalyser(); analizuesi.fftSize = 256; analizuesi.connect(ctx().destination); pulsoUnazen(); }
  return analizuesi;
}
async function luaj(f, para) {
  const buf = await ctx().decodeAudioData(neBajte(f.audio_base64));
  if (head) {
    if (para) head.speakMarker(para);
    const k = kohetEFjaleve(f.teksti || "", buf.duration * 1000);
    head.speakAudio(Object.assign({ audio: buf }, k), {});
  } else {
    const burimi = ctx().createBufferSource();
    burimi.buffer = buf;
    burimi.connect(lidhUnazen());
    const fillo = Math.max(ctx().currentTime, fundiPaAvatar);
    burimi.start(fillo);
    burimet.push(burimi);
    fundiPaAvatar = fillo + buf.duration;
  }
}
// ---------- Zëri në rrjedhë: PCM nga serveri, luhet sapo vjen copa e parë ----------
// Copat (~200 ms) planifikohen njëra pas tjetrës në orën e AudioContext (pa pushim). Gemini i krijon më shpejt se koha reale
// pas byte-it të parë, ndaj nuk ka mungesë. Gojën e lëvizim nga vala e vërtetë e zërit: çdo kornizë 60 ms me energji
// bëhet një vizemë zanore në kohën e saj të saktë (nuk kemi tekst të ndarë me kohë për audion që vjen pjesë-pjesë).
let rr = null;           // rrjedha aktuale: { id, fundi, fillimi, mbaroi, gati }
let niveliMax = 0.02;    // pika më e lartë e fundit e zërit, për të normalizuar energjinë
let vizemaNr = 0;
const KORNIZA_S = 0.06;
const ZANORET = ["aa", "E", "O", "I", "aa", "U", "E"];
function rrNdalo() {
  rr = null;
  avatari((h) => { h.animQueue = h.animQueue.filter((x) => x.template.name !== "viseme"); });
}
function vizemaPerCopen(mostrat, shkalla, kohaFillimit) {
  if (!head) return;
  const n = Math.max(1, Math.floor(shkalla * KORNIZA_S));
  const tani = ctx().currentTime;
  for (let i = 0; i + n <= mostrat.length; i += n) {
    let s = 0;
    for (let k = i; k < i + n; k++) { const x = mostrat[k] / 32768; s += x * x; }
    const rms = Math.sqrt(s / n);
    niveliMax = Math.max(rms, niveliMax * 0.997);
    const l = Math.min(1, rms / (niveliMax * 0.8));
    if (l < 0.12) continue;
    const t = head.animClock + (kohaFillimit + i / shkalla - tani) * 1000;
    const d = KORNIZA_S * 1000;
    const v = ZANORET[vizemaNr++ % ZANORET.length];
    head.animQueue.push({ template: { name: "viseme" }, ts: [t - d * 0.6, t + d * 0.4, t + d * 1.4], vs: { ["viseme_" + v]: [null, 0.25 + 0.55 * l, 0] } });
  }
}
function rrFillo(m) {
  // Pa ndalo() të plotë: pranimi i shkurtër që po thuhet s'duhet prerë; vetëm një rrjedhë e mëparshme ndalon.
  radha++;
  if (rr) rr.burimet.forEach((x) => { try { x.stop(); } catch (e) { /* s'ka gjë */ } });
  rrNdalo();
  const r = { id: m.id, fundi: 0, fillimi: false, mbaroi: false, gati: null, burimet: [] };
  rr = r;
  // Nëse pranimi i shkurtër ("Mirë, e kuptoj.") po thuhet ende, prit pak që të mos pritet në mes.
  r.gati = (async () => {
    await gatiPerTeFolur();
    for (let i = 0; i < 30 && head && (head.isSpeaking || head.speechQueue.length > 0) && rr === r; i++) await pritje(100);
    if (rr === r && head) { head.setMood("neutral"); shpreh(m.shprehja); if (m.pershendetje) avatari((h) => h.playGesture("👋", 1.8)); }
  })();
}
async function rrPcm(m) {
  const r = rr;
  if (!r || r.id !== m.id) return;
  await r.gati;
  if (rr !== r) return;
  if (ctx().state !== "running") await gatiPerTeFolur();
  if (rr !== r) return;
  const b = new Uint8Array(neBajte(m.b));
  const mostrat = new Int16Array(b.buffer, 0, b.length >> 1);
  if (mostrat.length === 0) return;
  const buf = ctx().createBuffer(1, mostrat.length, m.s);
  const kanali = buf.getChannelData(0);
  for (let k = 0; k < mostrat.length; k++) kanali[k] = mostrat[k] / 32768;
  const burimi = ctx().createBufferSource();
  burimi.buffer = buf;
  burimi.connect(head ? ctx().destination : lidhUnazen());
  const tani = ctx().currentTime;
  const fillo = r.fillimi ? Math.max(tani + 0.02, r.fundi) : Math.max(tani + 0.15, head ? 0 : fundiPaAvatar);
  burimi.start(fillo);
  burimet.push(burimi);
  r.burimet.push(burimi);
  burimi.onended = () => { burimet = burimet.filter((x) => x !== burimi); };
  r.fundi = fillo + buf.duration;
  vizemaPerCopen(mostrat, m.s, fillo);
  if (!r.fillimi) {
    r.fillimi = true;
    avatari((h) => { h.isSpeaking = true; h.stateName = "speaking"; try { h.speakWithHands(); } catch (e) { /* s'ka gjë */ } });
    teApp({ lloji: "foli_filloi", id: r.id });
  }
}
async function rrMbaroi(m) {
  const r = rr;
  if (!r || r.id !== m.id) return;
  await r.gati;
  r.mbaroi = true;
  let koha = ctx().currentTime, ngeci = 0;
  for (;;) {
    if (rr !== r) return;
    const mbetur = r.fundi - ctx().currentTime;
    if (mbetur <= 0.05) break;
    const hapi = Math.max(60, Math.min(250, mbetur * 1000));
    await pritje(hapi);
    // Ora e audios s'ecën ndërsa ka ende zë: konteksti u pezullua në mes të fjalisë. Rinise (ose kërko prekje).
    if (ctx().currentTime === koha) {
      ngeci += hapi;
      if (ngeci >= 1500) { ngeci = 0; await gatiPerTeFolur(); }
    } else {
      ngeci = 0;
      koha = ctx().currentTime;
    }
  }
  rr = null;
  avatari((h) => { h.isSpeaking = false; h.stateName = "idle"; });
  teApp({ lloji: "foli_mbaroi", id: r.id });
}

function ndalo() {
  radha++;
  rrNdalo();
  avatari((h) => h.stopSpeaking());
  burimet.forEach((b) => { try { b.stop(); } catch (e) { /* s'ka gjë */ } });
  burimet = [];
  fundiPaAvatar = 0;
}
// "shto": pjesa vjen pas asaj që po thuhet (p.sh. pyetja pas reagimit), pa e ndërprerë; përndryshe zëvendëson gjithçka.
function fol(m) {
  if (!m.shto) ndalo();
  const kjo = radha;
  const fjalite = Array.isArray(m.fjalite) ? m.fjalite : [];
  zinxhiri = zinxhiri.then(async () => {
    if (kjo !== radha) return;
    await gatiPerTeFolur();
    teApp({ lloji: "foli_filloi", id: m.id });
    let ePara = true;
    for (const f of fjalite) {
      if (kjo !== radha) return;
      if (typeof f.audio_base64 !== "string") continue;
      let para = null;
      if (ePara) {
        ePara = false;
        const sh = m.shprehja;
        para = m.pershendetje ? () => avatari((h) => { h.setMood("happy"); h.playGesture("👋", 1.8); }) : () => shpreh(sh);
      } else if (String(f.teksti || "").trim().endsWith("?") && Math.random() < 0.5) {
        para = () => avatari((h) => h.playGesture(Math.random() < 0.6 ? "side" : "index", 1.6, Math.random() < 0.5));
      }
      try { await luaj(f, para); } catch (e) { teApp({ lloji: "gabim", kodi: "zeri", mesazhi: "Një fjali s'u luajt." }); }
    }
    for (;;) {
      if (kjo !== radha) return;
      if (!poFlet()) { await pritje(200); if (!poFlet()) break; }
      await pritje(100);
    }
    if (kjo === radha) teApp({ lloji: "foli_mbaroi", id: m.id });
  }).catch(() => teApp({ lloji: "foli_mbaroi", id: m.id }));
}

// Kur kandidati flet: avatari e shikon; kur pret përgjigjen e serverit: shikon anash, "po mendon".
function degjon(po) {
  kamFlet = po;
  if (!po) { kamRaporto(); kamVemendjaNga0(); }
  // App-i e ndërron sesionin e audios rreth çdo përgjigjeje; nëse WebKit e vendosi pamjen në pauzë, rinise shpejt.
  if (kamFlux) setTimeout(() => { const v = $("kamera"); if (kamFlux && v.paused) v.play().catch(() => {}); }, 700);
  avatari((h) => { if (po) { h.setMood("neutral"); h.makeEyeContact(4000); } }); }
function mendon() { avatari((h) => { h.lookAhead(900); h.playGesture("🤔", 1.4); }); }

// ---------- Kamera e kandidatit (getUserMedia + MediaPipe) ----------
// Ndizet vetëm kur app-i e kërkon, pasi kandidati e lejoi. Videoja s'del nga kjo faqe dhe s'ruhet: kalojnë vetëm tri numra.
// Sasia që matim: sa kornizave GJATË PËRGJIGJES SË KANDIDATIT u pa fytyra dhe sa prej tyre shikonin përafërsisht kamerën
// (blendshape-et e syve nën 0,45, si te prototipi). Numërohet vetëm kur app-i thotë "degjon" (kandidati po flet).
// Nëse getUserMedia s'funksionon në këtë WebView, app-i merr "kamera_gabim" dhe tregon kamerën native (pa analizë).
const KAM_MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.0";
const KAM_MODELI = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
let kamFlux = null, kamSesioni = 0, kamMP = null, kamFlet = false, kamRaporti = null;
const kamNr = { kornizat: 0, fytyra: 0, sy: 0 };
const kamDerguar = { kornizat: 0, fytyra: 0, sy: 0 }; // çka i është dhënë app-it tashmë: raportohen vetëm shtesat (deltat)
// App-i i mbledh deltat te totalet e ruajtura; kështu një rinisje e faqes (WebView ringarkohet) s'i fshin matjet e mëparshme.
// Thirret çdo 3 s, kur përgjigjja e kandidatit mbaron (degjon false) dhe kur kamera ndalet: asnjë kornizë s'humbet.
function kamRaporto() {
  const d = { kornizat: kamNr.kornizat - kamDerguar.kornizat, fytyra: kamNr.fytyra - kamDerguar.fytyra, sy: kamNr.sy - kamDerguar.sy };
  if (d.kornizat <= 0) return;
  kamDerguar.kornizat = kamNr.kornizat; kamDerguar.fytyra = kamNr.fytyra; kamDerguar.sy = kamNr.sy;
  teApp({ lloji: "kamera_statistika", kornizat: d.kornizat, fytyra: d.fytyra, sy: d.sy });
}
// ---------- Vëmendja te kamera (25.11) ----------
// Gjatë përgjigjes së kandidatit: nëse shikimi (ose fytyra) mungon për ~3 s radhazi, app-it i thuhet "larg" që të shfaqë
// butësisht "Shiko kamerën"; dy korniza radhazi me shikim e heqin. Pa zë, pa asgjë të ruajtur: vetëm ky sinjal në çast.
const KAM_LARG_MS = 3000;
let kamLargQe = null, kamLarg = false, kamShikimeRresht = 0;
function kamVemendja(shikon, tani) {
  if (shikon) {
    if (++kamShikimeRresht < 2) return;
    kamLargQe = null;
    if (kamLarg) { kamLarg = false; teApp({ lloji: "kamera_vemendja", larg: false }); }
    return;
  }
  kamShikimeRresht = 0;
  if (kamLargQe === null) kamLargQe = tani;
  else if (!kamLarg && tani - kamLargQe >= KAM_LARG_MS) { kamLarg = true; teApp({ lloji: "kamera_vemendja", larg: true }); }
}
function kamVemendjaNga0() {
  kamLargQe = null;
  kamShikimeRresht = 0;
  if (kamLarg) { kamLarg = false; teApp({ lloji: "kamera_vemendja", larg: false }); }
}

async function kamNgarkoMP(vetemCPU) {
  if (kamMP) return;
  const v = await import(KAM_MP + "/vision_bundle.mjs");
  const files = await v.FilesetResolver.forVisionTasks(KAM_MP + "/wasm");
  const opts = (delegate) => ({ baseOptions: { modelAssetPath: KAM_MODELI, delegate }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true });
  if (!vetemCPU) {
    try { kamMP = await v.FaceLandmarker.createFromOptions(files, opts("GPU")); return; } catch (e) { /* bie te CPU */ }
  }
  kamMP = await v.FaceLandmarker.createFromOptions(files, opts("CPU"));
}

// ---------- Mbikëqyrja e kamerës (25.11) ----------
// Në iPhone pamja ngrin ose gjurma ndalet kur sistemi e ndërpret kapjen (p.sh. kur app-i e ndërron sesionin e audios mes
// regjistrimit dhe luajtjes, ose kur app-i shkon në sfond). WebKit atëherë e vendos <video> në pauzë, e hesht gjurmën
// (mute) ose e mbyll (ended), dhe asgjë s'e rinis vetë: prandaj ndalej edhe matja. Këtu ndiqen kornizat e reja
// (requestVideoFrameCallback): pauza → play(); pa korniza të reja, mute i zgjatur ose gjurmë e mbyllur → rrjedhë e re.
// Numrat e matjes s'preken: mbahen te kamNr dhe buklla e njohjes vazhdon me të njëjtin <video>.
const KAM_NGRIRE_MS = 4000, KAM_MUTE_MS = 2500, KAM_PROVAT = 3, KAM_KUFIRI_GABIMEVE_MP = 40;
let kamMbikqyresi = null, kamKornizaFundit = 0, kamKohaFundit = -1, kamProva = 0, kamDukeRilidhur = false, kamShkeputur = false;
function kamGjendja(g) { teApp({ lloji: "kamera_gjendje", gjendja: g }); }
function kamMerrFluxin() {
  return navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 640 } }, audio: false });
}
async function kamLidh(flux, sesioni) {
  kamFlux = flux;
  const video = $("kamera");
  video.srcObject = flux;
  video.hidden = false;
  kamKornizaFundit = performance.now();
  kamKohaFundit = -1;
  flux.getVideoTracks().forEach((t) => {
    t.addEventListener("ended", () => { if (sesioni === kamSesioni && kamFlux === flux) kamRilidh(sesioni, "ended"); });
    t.addEventListener("unmute", () => { video.play().catch(() => {}); });
  });
  if (video.requestVideoFrameCallback) {
    const korniza = () => {
      if (sesioni !== kamSesioni || kamFlux !== flux) return;
      kamKornizaFundit = performance.now();
      video.requestVideoFrameCallback(korniza);
    };
    video.requestVideoFrameCallback(korniza);
  }
  await video.play().catch(() => {});
}
function kamKontrollo(sesioni) {
  if (sesioni !== kamSesioni || kamDukeRilidhur || kamShkeputur) return;
  const video = $("kamera"), tani = performance.now();
  if (document.visibilityState === "hidden") { kamKornizaFundit = tani; return; } // në sfond s'ka korniza; s'është prishje
  if (!video.requestVideoFrameCallback && video.currentTime !== kamKohaFundit) { kamKohaFundit = video.currentTime; kamKornizaFundit = tani; }
  if (video.paused) video.play().catch(() => {});
  const gjurma = kamFlux && kamFlux.getVideoTracks()[0];
  const ngrire = tani - kamKornizaFundit;
  if (!gjurma || gjurma.readyState === "ended") kamRilidh(sesioni, "ended");
  else if (gjurma.muted && ngrire > KAM_MUTE_MS) kamRilidh(sesioni, "mute");
  else if (ngrire > KAM_NGRIRE_MS) kamRilidh(sesioni, "ngrire");
  else if (kamProva > 0 && ngrire < 1500) { kamProva = 0; kamGjendja("ne_rregull"); }
}
async function kamRilidh(sesioni, arsye) {
  if (sesioni !== kamSesioni || kamDukeRilidhur || kamShkeputur) return;
  kamDukeRilidhur = true;
  kamProva++;
  if (kamProva > KAM_PROVAT) {
    // S'u rikuperua: app-i e tregon me fjalë dhe ofron rilidhje me një prekje (kamera nga e para).
    kamShkeputur = true;
    kamDukeRilidhur = false;
    $("kamera").hidden = true;
    kamGjendja("u_shkeput");
    return;
  }
  kamGjendja("po_rilidhet");
  teApp({ lloji: "gabim", kodi: "faqja", mesazhi: "kamera: rilidhje (" + arsye + "), prova " + kamProva });
  if (kamFlux) { kamFlux.getTracks().forEach((t) => t.stop()); kamFlux = null; }
  await pritje(400 * kamProva * kamProva); // 0,4 s, 1,6 s, 3,6 s
  if (sesioni === kamSesioni) {
    try {
      const flux = await kamMerrFluxin();
      if (sesioni === kamSesioni) await kamLidh(flux, sesioni);
      else flux.getTracks().forEach((t) => t.stop());
    } catch (e) { /* pa gjurmë: kontrolli i radhës provon sërish */ }
  }
  kamDukeRilidhur = false;
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !kamFlux) return;
  kamKornizaFundit = performance.now();
  $("kamera").play().catch(() => {});
});
function kamBuklla(sesioni) {
  const video = $("kamera");
  let fundit = 0, kohaPare = -1, gabime = 0, riprovuarMP = false;
  const hap = () => {
    if (sesioni !== kamSesioni) return;
    const tani = performance.now();
    if (kamMP && kamFlet && tani - fundit >= 120 && video.readyState >= 2 && video.currentTime !== kohaPare) {
      fundit = tani; kohaPare = video.currentTime;
      try {
        const r = kamMP.detectForVideo(video, tani);
        gabime = 0;
        kamNr.kornizat++;
        let shikon = false;
        if (r.faceLandmarks && r.faceLandmarks.length >= 1) {
          kamNr.fytyra++;
          const b = r.faceBlendshapes && r.faceBlendshapes[0];
          if (b) {
            const m = {};
            b.categories.forEach((c) => { m[c.categoryName] = c.score; });
            const largon = Math.max(m.eyeLookOutLeft || 0, m.eyeLookOutRight || 0, m.eyeLookInLeft || 0, m.eyeLookInRight || 0,
              m.eyeLookDownLeft || 0, m.eyeLookDownRight || 0, m.eyeLookUpLeft || 0, m.eyeLookUpRight || 0);
            if (largon < 0.45) { kamNr.sy++; shikon = true; }
          }
        }
        kamVemendja(shikon, tani);
      } catch (e) {
        // Shumë gabime radhazi (p.sh. konteksti i GPU-së humbi): MediaPipe rihapet një herë, vetëm në CPU.
        if (++gabime > KAM_KUFIRI_GABIMEVE_MP && !riprovuarMP) {
          riprovuarMP = true;
          gabime = 0;
          kamMP = null;
          kamNgarkoMP(true).catch(() => teApp({ lloji: "kamera_gati", analiza: false }));
        }
      }
    }
    requestAnimationFrame(hap);
  };
  hap();
  kamRaporti = setInterval(() => {
    if (sesioni !== kamSesioni) { clearInterval(kamRaporti); return; }
    kamRaporto();
  }, 3000);
}
function kameraNdal() {
  kamRaporto(); // çka mbeti pa dërguar (deri në 3 s)
  kamVemendjaNga0();
  kamNr.kornizat = 0; kamNr.fytyra = 0; kamNr.sy = 0;
  kamDerguar.kornizat = 0; kamDerguar.fytyra = 0; kamDerguar.sy = 0;
  kamSesioni++;
  if (kamMbikqyresi) { clearInterval(kamMbikqyresi); kamMbikqyresi = null; }
  kamProva = 0; kamDukeRilidhur = false; kamShkeputur = false;
  if (kamRaporti) { clearInterval(kamRaporti); kamRaporti = null; }
  if (kamFlux) { kamFlux.getTracks().forEach((t) => t.stop()); kamFlux = null; }
  $("kamera").srcObject = null;
  $("kamera").hidden = true;
}
async function kameraNis() {
  kameraNdal();
  const sesioni = kamSesioni;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("getUserMedia s'ekziston në këtë WebView");
    const flux = await kamMerrFluxin();
    if (sesioni !== kamSesioni) { flux.getTracks().forEach((t) => t.stop()); return; }
    await kamLidh(flux, sesioni);
    kamMbikqyresi = setInterval(() => kamKontrollo(sesioni), 1000);
  } catch (e) {
    kamFlux = null;
    teApp({ lloji: "kamera_gabim", mesazhi: String((e && e.name) || "") + " " + String((e && e.message) || "") });
    return;
  }
  teApp({ lloji: "kamera_gati", analiza: false }); // pamja punon; matja vjen pasi MediaPipe ngarkohet
  try { await kamNgarkoMP(); } catch (e) { return; /* vetëm pamja, pa matje */ }
  if (sesioni !== kamSesioni) return;
  teApp({ lloji: "kamera_gati", analiza: true });
  kamBuklla(sesioni);
}

// ---------- Nisja ----------
async function nis(m) {
  const r = document.documentElement.style;
  if (m.ngjyrat) {
    r.setProperty("--sfondi", m.ngjyrat.sfondi);
    r.setProperty("--teksti", m.ngjyrat.teksti);
    r.setProperty("--unaza", m.ngjyrat.unaza);
  }
  document.body.classList.toggle("erret", m.erret === true);
  if (m.intervistuesi !== "arta") { tregoUnazen(m.emri || ""); teApp({ lloji: "gati", avatari: false }); return; }
  $("zyra").hidden = false;
  try {
    const { TalkingHead } = await import("talkinghead");
    // Kuadri: koka dhe supet, sytë rreth një të tretës nga lart (matur 25.11 me projektimin e eshtrave të syve: 0,32–0,34
    // në kornizën 358×254 të telefonit; supet brenda kornizës).
    head = new TalkingHead($("avatar"), { lipsyncModules: ["fi"], cameraView: "upper", cameraDistance: -1.15, cameraY: -0.07,
      cameraRotateEnable: false,
      cameraPanEnable: false, cameraZoomEnable: false, avatarIdleEyeContact: 0.6, avatarSpeakingEyeContact: 0.8 });
    await head.showAvatar({ url: URL_MODELI, body: "F", avatarMood: "neutral", lipsyncLang: "fi", avatarListeningEyeContact: 0.9 });
    teApp({ lloji: "gati", avatari: true });
  } catch (e) {
    tregoUnazen(m.emri || "");
    teApp({ lloji: "gati", avatari: false });
  }
}

function ngaApp(e) {
  let m;
  try { m = JSON.parse(e.data); } catch (er) { return; }
  if (!m || typeof m.lloji !== "string") return;
  if (m.lloji === "nis") nis(m);
  else if (m.lloji === "fol") fol(m);
  else if (m.lloji === "rrjedhe_fillo") rrFillo(m);
  else if (m.lloji === "rrjedhe_pcm") rrPcm(m);
  else if (m.lloji === "rrjedhe_mbaroi") rrMbaroi(m);
  else if (m.lloji === "kamera") { if (m.po === true) kameraNis(); else kameraNdal(); }
  else if (m.lloji === "ndalo") ndalo();
  else if (m.lloji === "degjon") degjon(m.po === true);
  else if (m.lloji === "mendon") mendon();
  else if (m.lloji === "sesioni" && (m.tipi === "playback" || m.tipi === "play-and-record")) {
    teApp({ lloji: "sesioni_gati", tipi: m.tipi, aktual: sesioni(m.tipi) });
  }
}
window.addEventListener("message", ngaApp);
document.addEventListener("message", ngaApp);
teApp({ lloji: "ngarkuar" });
</script>
</body>
</html>`
  .replace("__URL_I_MODELIT__", URL_I_MODELIT)
  .replace("__SFONDI_I_ZYRES__", () => SFONDI_I_ZYRES);
