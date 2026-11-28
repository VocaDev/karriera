// Testet e RLS-it për punëdhënësin, ftesat, bisedën anonime dhe qendrën (PP04, PP11, §3, PP15).
// VETËM kundër një stack-u LOKAL të Supabase (`supabase start` + `supabase db reset` me migrimet e reja).
// Skripti refuzon çdo URL që s'është localhost / 127.0.0.1: s'nis kurrë kundër projektit live.
//
// Nisja (nga rrënja e projektit):
//   supabase start          (Docker)
//   supabase db reset       (aplikon supabase/migrations/ në bazën lokale; j6-hyrja-rls.sql duhet para tyre, shih PP02)
//   LOCAL_SUPABASE_URL=http://127.0.0.1:54321 LOCAL_SUPABASE_ANON_KEY=... LOCAL_SUPABASE_SERVICE_KEY=... node scripts/test-rolet.mjs
// Çelësat lokalë i jep `supabase status`. Çelësi i shërbimit përdoret vetëm për të sajuar të dhënat që në prodhim i shkruan
// serveri (gatishmëria, verifikimi, lloji "qender") dhe për pastrimin; çdo provë bëhet me klientin e app-it (anon + JWT).
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

const URL_LOKAL = process.env.LOCAL_SUPABASE_URL;
const ANON = process.env.LOCAL_SUPABASE_ANON_KEY;
const SHERBIMI = process.env.LOCAL_SUPABASE_SERVICE_KEY;
if (!URL_LOKAL || !ANON || !SHERBIMI) {
  throw new Error("Mungojnë LOCAL_SUPABASE_URL / LOCAL_SUPABASE_ANON_KEY / LOCAL_SUPABASE_SERVICE_KEY (nga `supabase status`).");
}
const host = new URL(URL_LOKAL).hostname;
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
  throw new Error(`Refuzohet: ${host} s'është stack lokal. Ky skript s'niset kurrë kundër projektit live.`);
}

const opsionet = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_LOKAL, SHERBIMI, opsionet);
const klienti = () => createClient(URL_LOKAL, ANON, opsionet);
const koha = Date.now();
const FJALEKALIMI = `${randomBytes(18).toString("base64url")}aA1!`;
const teKrijuarat = [];
let kaluan = 0;
let deshtuan = 0;

function prove(emri, ok, detaj = "") {
  if (ok) kaluan++;
  else deshtuan++;
  console.log(`${ok ? "✅" : "❌"} ${emri}${detaj ? `  (${detaj})` : ""}`);
}

async function llogari(emri, lloji = "kerkues") {
  const k = klienti();
  const email = `rolet-${koha}-${emri}@karriera-test.com`;
  const { data, error } = await k.auth.signUp({
    email,
    password: FJALEKALIMI,
    options: { data: { emri: `Emri ${emri}`, lloji: lloji === "qender" ? "kerkues" : lloji } },
  });
  if (data?.user?.id) teKrijuarat.push(data.user.id);
  if (error || !data.session) throw new Error(`S'u krijua ${emri}: ${error?.message ?? "pa sesion"}`);
  if (lloji === "qender") {
    const { error: e } = await admin.from("profiles").update({ lloji: "qender" }).eq("id", data.user.id);
    if (e) throw e;
  }
  return { k, id: data.user.id, email };
}

/** Asnjë uuid apo email i kërkuesit në një përgjigje që e lexon tjetri. */
function paIdentitet(vlera, ...sekretet) {
  const s = JSON.stringify(vlera ?? null).toLowerCase();
  return sekretet.every((x) => !s.includes(String(x).toLowerCase()));
}

async function gatishmeri(userId, punaId, perqindja) {
  const { error } = await admin.from("gatishmeria").insert({
    user_id: userId,
    puna_id: punaId,
    burimi: "cv",
    perqindja,
    ke: [{ aftesia: "React Native", deshmia: "Praktika te Firma Sekrete" }, { aftesia: "Punova te Firma Sekrete 2019-2023" }],
    mungon: [{ aftesia: "Testimi", pse: "x", si: "y" }],
    arsyeja: "Arsye sekrete",
    modeli: "test",
  });
  if (error) throw error;
}

async function puneE(k, titulli) {
  const id = crypto.randomUUID();
  const { error } = await k.from("punet").insert({ id, titulli, kompania: "Test SH.P.K.", qyteti: "Mitrovicë", burimi: "perdoruesi" });
  if (error) throw error;
  return id;
}

async function main() {
  // ---------- Kontaktet: e njëjta përgjigje si në app ----------
  const rastet = JSON.parse(readFileSync(new URL("../tests/kontakti-rastet.json", import.meta.url), "utf8"));
  const S1 = await llogari("s1");
  let gabimeParitet = [];
  for (const [lista, pritet] of [[rastet.kontakt, true], [rastet.pa_kontakt, false]]) {
    for (const r of lista) {
      const { data, error } = await S1.k.rpc("ka_kontakt", { p_teksti: r });
      if (error || data !== pritet) gabimeParitet.push(`${r} → ${error?.message ?? data}`);
    }
  }
  prove("ka_kontakt() në SQL = kaKontakt() në app për të gjitha rastet", gabimeParitet.length === 0, gabimeParitet.join(" | "));

  // ---------- PP04: verifikimi ----------
  const E1 = await llogari("e1", "punedhenes");
  const E2 = await llogari("e2", "punedhenes");
  const nrb1 = String(810000000 + (koha % 99999999)).slice(0, 9);
  const r1 = await E1.k.rpc("regjistro_organizaten", {
    p_emri: "Test SH.P.K.", p_numri_biznesit: nrb1, p_domeni: "karriera-test.com", p_qyteti: "Mitrovicë",
  });
  prove("punëdhënësi e regjistron kompaninë (e paverifikuar)", !r1.error && r1.data?.verifikuar === false, r1.error?.message);
  const dyfish = await E2.k.rpc("regjistro_organizaten", {
    p_emri: "Kopje", p_numri_biznesit: nrb1, p_domeni: "kopje.com", p_qyteti: "Prishtinë",
  });
  prove("i njëjti numër biznesi s'regjistrohet nga llogari tjetër", dyfish.error?.code === "23505", dyfish.error?.code);
  const ndrysho = await E1.k.from("organizatat").update({ verifikuar: true }).eq("llogaria_id", E1.id).select();
  prove("app-i s'e vendos dot 'verifikuar'", !!ndrysho.error || (ndrysho.data ?? []).length === 0, ndrysho.error?.code);
  const vetvetja = await E1.k.rpc("verifiko_organizaten", { p_id: r1.data?.id, p_po: true });
  prove("punëdhënësi s'e thërret verifiko_organizaten()", !!vetvetja.error, vetvetja.error?.code);

  const puna1 = await puneE(E1.k, "Junior Developer");
  const puna2 = await puneE(E1.k, "Asistent/e zyre");
  await S1.k.rpc("vendos_dukshmerine", { p_anonim: true });
  await gatishmeri(S1.id, puna1, 82);
  const S2 = await llogari("s2");
  await S2.k.rpc("vendos_dukshmerine", { p_anonim: true });
  await gatishmeri(S2.id, puna1, 70);

  const paVerifikim = await E1.k.rpc("kandidatet_anonim", { p_puna_id: puna1 });
  prove("i paverifikuari s'sheh kandidatë (KRV01)", paVerifikim.error?.code === "KRV01", paVerifikim.error?.code);
  const r2 = await E2.k.rpc("regjistro_organizaten", {
    p_emri: "Tjetër SH.P.K.", p_numri_biznesit: String(Number(nrb1) + 1), p_domeni: "tjeter.com", p_qyteti: "Pejë",
  });
  await admin.rpc("verifiko_organizaten", { p_id: r1.data.id, p_po: true });
  await admin.rpc("verifiko_organizaten", { p_id: r2.data.id, p_po: true });

  const lista = await E1.k.rpc("kandidatet_e_pozites", { p_puna_id: puna1 });
  prove("i verifikuari sheh 2 kandidatë të renditur", !lista.error && lista.data?.length === 2 && lista.data[0].perqindja === 82, lista.error?.message);
  prove("lista s'ka uuid, email, emër apo citate nga CV-ja", paIdentitet(lista.data, S1.id, S2.id, S1.email, "Emri s1", "Sekret"));
  const tjetri = await E2.k.rpc("kandidatet_anonim", { p_puna_id: puna1 });
  prove("punëdhënësi tjetër s'sheh kandidatët e pozitës sime", !tjetri.error && tjetri.data?.length === 0);

  // ---------- Pozitat: ndrysho dhe mbyll vetëm të miat ----------
  const huaj = await E2.k.rpc("mbyll_poziten", { p_id: puna1, p_mbyll: true });
  prove("s'mbyll dot pozitën e tjetrit", !!huaj.error, huaj.error?.code);
  const ruaj = await E1.k.rpc("ruaj_poziten", {
    p_id: puna1, p_titulli: "Junior Developer", p_qyteti: "Mitrovicë", p_roli: "SWE", p_pershkrimi: "Ekip i vogël.",
    p_aftesite: ["React", "Git"], p_kerkesat: { kerkesat: ["1 vit përvojë"], gjuhet: ["Anglisht B2"], hack: "x" },
  });
  const { data: pas } = await admin.from("punet").select("kerkesat").eq("id", puna1).single();
  prove("ruaj_poziten ruan kërkesat dhe hedh çelësat e panjohur", !ruaj.error && !("hack" in (pas?.kerkesat ?? {})), ruaj.error?.message);

  // ---------- Ftesa ----------
  const kodi1 = lista.data.find((x) => x.perqindja === 82).kodi;
  const kodi2 = lista.data.find((x) => x.perqindja === 70).kodi;
  const meKontakt = await E1.k.rpc("fto_kandidatin", { p_puna_id: puna1, p_kodi: kodi1, p_lloji: "bisede", p_mesazhi: "Na shkruaj në 044 123 456" });
  prove("ftesa me kontakt refuzohet (KRK01)", meKontakt.error?.code === "KRK01", meKontakt.error?.code);
  const ftesa = await E1.k.rpc("fto_kandidatin", { p_puna_id: puna1, p_kodi: kodi1, p_lloji: "bisede", p_mesazhi: "Përshëndetje! Do të donim të bisedonim." });
  prove("punëdhënësi i verifikuar fton kandidatin nga kodi", !ftesa.error && typeof ftesa.data === "string", ftesa.error?.message);
  const id = ftesa.data;
  const direkt = await E1.k.from("ftesat").select("*");
  prove("tabela ftesat s'lexohet drejtpërdrejt", !!direkt.error || (direkt.data ?? []).length === 0, direkt.error?.code);
  const listaE = await E1.k.rpc("ftesat_e_punedhenesit", {});
  prove("ftesat e punëdhënësit pa uuid/email të kandidatit", !listaE.error && paIdentitet(listaE.data, S1.id, S1.email, "Emri s1"));
  const listaS = await S1.k.rpc("ftesat_e_mia");
  prove("kandidati e sheh ftesën", !listaS.error && listaS.data?.some((f) => f.id === id));

  const para = await E1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "A jeni aty?" });
  prove("punëdhënësi s'shkruan sërish para pranimit", para.data?.ok === false && para.data?.gabimi === "pret", JSON.stringify(para.data ?? para.error));
  const praniPunedhenesi = await E1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "pranuar" });
  prove("punëdhënësi s'e pranon ftesën në vend të kandidatit", praniPunedhenesi.error?.code === "KRP01", praniPunedhenesi.error?.code);
  const prano = await S1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "pranuar" });
  prove("kandidati e pranon ftesën", !prano.error && prano.data === "pranuar", prano.error?.message);

  const tel = await E1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "Na telefono: 0 4 4 1 2 3 4 5 6" });
  prove("kontakti i punëdhënësit bllokohet para zbulimit", tel.data?.gabimi === "kontakt", JSON.stringify(tel.data));
  const em = await S1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "emri at gmail dot com" });
  prove("kontakti i kandidatit bllokohet para zbulimit", em.data?.gabimi === "kontakt", JSON.stringify(em.data));
  const klientiId = crypto.randomUUID();
  const ok1 = await S1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "Faleminderit, jam i interesuar.", p_klienti_id: klientiId });
  const ok2 = await S1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "Faleminderit, jam i interesuar.", p_klienti_id: klientiId });
  prove("mesazhi dërgohet dhe s'dyfishohet me të njëjtin klienti_id", ok1.data?.ok && ok2.data?.mesazhi?.id === ok1.data?.mesazhi?.id);
  const mesazhet = await E1.k.from("ftesa_mesazhet").select("*").eq("ftesa_id", id);
  prove("punëdhënësi lexon mesazhet, pa id të dërguesit", !mesazhet.error && mesazhet.data.length >= 3 && paIdentitet(mesazhet.data, S1.id));
  const futje = await S1.k.from("ftesa_mesazhet").insert({ ftesa_id: id, ana: "punedhenesi", teksti: "falsifikim" });
  prove("insert i drejtpërdrejtë te mesazhet refuzohet", !!futje.error, futje.error?.code);
  const huajMesazhe = await E2.k.from("ftesa_mesazhet").select("*").eq("ftesa_id", id);
  prove("punëdhënësi tjetër s'lexon asnjë mesazh", !huajMesazhe.error && huajMesazhe.data.length === 0);
  const huajDetaj = await E2.k.rpc("ftesa_e_detajuar", { p_id: id });
  prove("punëdhënësi tjetër s'e hap ftesën", huajDetaj.error?.code === "42501", huajDetaj.error?.code);

  // ---------- Zbulimi ----------
  const detajPara = await E1.k.rpc("ftesa_e_detajuar", { p_id: id });
  prove("para zbulimit: pa identitet", !detajPara.error && detajPara.data.identiteti === null && paIdentitet(detajPara.data, S1.id, S1.email));
  const zbuloE = await E1.k.rpc("zbulo_identitetin", { p_id: id, p_emri: true, p_email: true });
  prove("vetëm kandidati e ndan identitetin", zbuloE.error?.code === "42501", zbuloE.error?.code);
  const zbulo = await S1.k.rpc("zbulo_identitetin", { p_id: id, p_emri: true, p_email: true, p_telefoni: null });
  prove("kandidati e ndan emrin dhe email-in", !zbulo.error, zbulo.error?.message);
  const detajPas = await E1.k.rpc("ftesa_e_detajuar", { p_id: id });
  prove("pas zbulimit punëdhënësi sheh vetëm çka u nda", detajPas.data?.identiteti?.email === S1.email && detajPas.data?.identiteti?.telefoni === null && paIdentitet(detajPas.data, S1.id));
  const pasKontakt = await E1.k.rpc("dergo_mesazhin", { p_id: id, p_teksti: "Na shkruani te hr@karriera-test.com" });
  prove("pas zbulimit kontaktet lejohen", pasKontakt.data?.ok === true, JSON.stringify(pasKontakt.data));

  // ---------- Pipeline-i deri te punësimi ----------
  const kaperce = await E1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "punesuar" });
  prove("s'kapërcehet nga pranuar te punësuar", kaperce.error?.code === "KRP01", kaperce.error?.code);
  const h1 = await E1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "interviste" });
  const h2 = await E1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "oferte" });
  const h3 = await S1.k.rpc("ndrysho_fazen", { p_id: id, p_faza: "punesuar" });
  prove("intervistë → ofertë → punësuar", !h1.error && !h2.error && h3.data === "punesuar", [h1.error, h2.error, h3.error].map((e) => e?.message).join(" "));

  // ---------- Raporto dhe blloko ----------
  const ftesa2 = await E1.k.rpc("fto_kandidatin", { p_puna_id: puna1, p_kodi: kodi2, p_lloji: "apliko" });
  const raport = await S2.k.rpc("raporto_ftesen", { p_id: ftesa2.data, p_arsyeja: "spam", p_shenimi: "test" });
  prove("kandidati raporton", !raport.error, raport.error?.message);
  const lexoRaport = await S2.k.from("raportimet").select("*");
  prove("raportimet s'lexohen nga app-i", !!lexoRaport.error || lexoRaport.data.length === 0);
  const blloko = await S2.k.rpc("blloko_ftesen", { p_id: ftesa2.data });
  prove("kandidati bllokon kompaninë", !blloko.error, blloko.error?.message);
  const pasBllokimit = await E1.k.rpc("kandidatet_anonim", { p_puna_id: puna1 });
  prove("i bllokuari s'del më te lista e atij punëdhënësi", !pasBllokimit.error && pasBllokimit.data.every((x) => x.kodi !== kodi2));
  const pasBllokimitMesazh = await E1.k.rpc("dergo_mesazhin", { p_id: ftesa2.data, p_teksti: "Përshëndetje" });
  prove("s'dërgohet mesazh pas bllokimit", pasBllokimitMesazh.data?.gabimi === "mbyllur" || pasBllokimitMesazh.data?.gabimi === "pret");

  // ---------- Qendra (PP15) ----------
  const C1 = await llogari("c1", "qender");
  const rc = await C1.k.rpc("regjistro_organizaten", {
    p_emri: "Qendra e Karrierës Test", p_numri_biznesit: null, p_domeni: "karriera-test.com", p_qyteti: "Mitrovicë", p_universiteti: "Universiteti Test",
  });
  prove("qendra e regjistron profilin", !rc.error, rc.error?.message);
  const paneliPara = await C1.k.rpc("paneli_i_qendres", {});
  prove("qendra e paverifikuar s'sheh panelin (KRV01)", paneliPara.error?.code === "KRV01", paneliPara.error?.code);
  await admin.rpc("verifiko_organizaten", { p_id: rc.data.id, p_po: true });

  const studentet = [S1, S2];
  for (let i = 3; i <= 5; i++) studentet.push(await llogari(`s${i}`));
  for (const [i, s] of studentet.slice(0, 4).entries()) {
    await s.k.rpc("bashkohu_me_qendren", { p_qendra_id: rc.data.id, p_fusha: "teknologji", p_viti: 3 });
    if (i >= 2) await gatishmeri(s.id, puna1, 60 + i * 5);
  }
  const kater = await C1.k.rpc("paneli_i_qendres", {});
  prove("me 4 studentë s'del asnjë numër (k ≥ 5)", !kater.error && kater.data.mjaft === false && kater.data.studentet === null, kater.error?.message);
  await studentet[4].k.rpc("bashkohu_me_qendren", { p_qendra_id: rc.data.id, p_fusha: "teknologji", p_viti: 3 });
  await gatishmeri(studentet[4].id, puna1, 90);
  const pese = await C1.k.rpc("paneli_i_qendres", {});
  prove("me 5 studentë del paneli", !pese.error && pese.data.mjaft === true && pese.data.studentet === 5, pese.error?.message);
  prove("paneli s'ka uuid apo email studentësh", paIdentitet(pese.data, ...studentet.map((s) => s.id), ...studentet.map((s) => s.email)));
  const kohortaEVogel = await C1.k.rpc("paneli_i_qendres", { p_fusha: "zyre" });
  prove("kohorta nën 5 s'jep numra", !kohortaEVogel.error && kohortaEVogel.data.mjaft === false);
  const kerkuesPanel = await S1.k.rpc("paneli_i_qendres", {});
  prove("kërkuesi s'e hap panelin", kerkuesPanel.error?.code === "42501", kerkuesPanel.error?.code);
  // Diferencimi: një student vetëm në grupin e vet (zyrë, viti 1) s'numërohet dhe s'izolohet dot me zbritje kohortash.
  const iVetmi = await llogari("s7");
  await iVetmi.k.rpc("bashkohu_me_qendren", { p_qendra_id: rc.data.id, p_fusha: "zyre", p_viti: 1 });
  await gatishmeri(iVetmi.id, puna1, 99);
  const meIVetmin = await C1.k.rpc("paneli_i_qendres", {});
  const vetemZyre = await C1.k.rpc("paneli_i_qendres", { p_fusha: "zyre" });
  prove(
    "grupi nën 5 s'numërohet as te totali, as te filtri",
    meIVetmin.data?.studentet === 5 && vetemZyre.data?.mjaft === false && !meIVetmin.data?.grupet?.fushat?.some((g) => g.fusha === "zyre"),
    JSON.stringify(meIVetmin.data?.grupet),
  );
  const anetaretDirekt = await C1.k.from("qendra_anetaret").select("*");
  prove("qendra s'lexon anëtarët një nga një", !anetaretDirekt.error && anetaretDirekt.data.length === 0);

  const rek = await C1.k.rpc("rekomando_kohortes", {
    p_fusha: "teknologji", p_viti: null, p_titulli: "Testimi për fillestarë", p_teksti: "Fillo me këtë.", p_aftesia: "Testimi", p_kategoria: "teknologji",
  });
  const rekS = await S1.k.rpc("rekomandimet_per_mua");
  prove("studenti i kohortës e sheh rekomandimin", !rek.error && rekS.data?.some((r) => r.id === rek.data));
  const jashte = await llogari("s6");
  const rekJ = await jashte.k.rpc("rekomandimet_per_mua");
  prove("studenti jashtë qendrës s'e sheh", !rekJ.error && rekJ.data.length === 0);

  const pt = await C1.k.rpc("fto_partnerin", { p_organizata_id: r1.data.id });
  const ptE = await E1.k.rpc("partneritetet_e_mia");
  const ptP = await E1.k.rpc("pergjigju_partneritetit", { p_qendra_id: rc.data.id, p_pranon: true });
  prove("qendra fton kompaninë, kompania pranon", !pt.error && ptE.data?.length === 1 && ptP.data === "pranuar", pt.error?.message ?? ptP.error?.message);

  // QA: totalet s'numërojnë punët private dhe të mbyllurat.
  const n0 = (await C1.k.rpc("numrat_e_qendres")).data?.[0]?.punet;
  await E1.k.rpc("mbyll_poziten", { p_id: puna2, p_mbyll: true });
  const n1 = (await C1.k.rpc("numrat_e_qendres")).data?.[0]?.punet;
  prove("numrat e qendrës s'numërojnë pozitat e mbyllura", Number(n1) === Number(n0) - 1, `${n0} → ${n1}`);
}

async function pastro() {
  for (const id of teKrijuarat) await admin.auth.admin.deleteUser(id);
}

try {
  await main();
} catch (e) {
  deshtuan++;
  console.error("❌ Testi u ndal:", e?.message ?? e);
} finally {
  await pastro();
  console.log(`\n${kaluan} kaluan, ${deshtuan} dështuan.`);
  process.exitCode = deshtuan ? 1 : 0;
}
