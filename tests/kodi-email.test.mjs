import { test } from "node:test";
import assert from "node:assert/strict";

import {
  GJATESIA_MAKS,
  PRITJA_E_RIDERGIMIT,
  gabimiFshihetTeDergimi,
  kodiEshteIPlote,
  linkuKaSesion,
  llojiIGabimit,
  pastroKodin,
  sekondaDerisaTeRidergohet,
} from "../src/lib/kodi-email.ts";

test("pastroKodin: mban vetëm shifrat nga teksti i ngjitur", () => {
  assert.equal(pastroKodin("123456"), "123456");
  assert.equal(pastroKodin(" 123 456 "), "123456");
  assert.equal(pastroKodin("123-456"), "123456");
  assert.equal(pastroKodin("Kodi yt: 654321."), "654321");
  assert.equal(pastroKodin("12a3"), "123");
  assert.equal(pastroKodin(""), "");
});

test("pastroKodin: s'kalon gjatësinë maksimale", () => {
  assert.equal(pastroKodin("1234567890123").length, GJATESIA_MAKS);
  assert.equal(pastroKodin("1234567890"), "12345678");
});

test("kodiEshteIPlote: 6 deri në 8 shifra", () => {
  assert.equal(kodiEshteIPlote("12345"), false);
  assert.equal(kodiEshteIPlote("123456"), true);
  assert.equal(kodiEshteIPlote("12345678"), true);
  assert.equal(kodiEshteIPlote("123456789"), false);
  assert.equal(kodiEshteIPlote("12345a"), false);
  assert.equal(kodiEshteIPlote(""), false);
});

test("sekondaDerisaTeRidergohet: numëron mbrapsht nga 60 dhe ndalet te 0", () => {
  const t0 = 1_000_000;
  assert.equal(sekondaDerisaTeRidergohet(null, t0), 0);
  assert.equal(sekondaDerisaTeRidergohet(t0, t0), PRITJA_E_RIDERGIMIT);
  assert.equal(sekondaDerisaTeRidergohet(t0, t0 + 1_500), 59);
  assert.equal(sekondaDerisaTeRidergohet(t0, t0 + 60_000), 0);
  assert.equal(sekondaDerisaTeRidergohet(t0, t0 + 3_600_000), 0);
  // Ora e telefonit u kthye mbrapsht: s'kalon kurrë pritjen e plotë.
  assert.equal(sekondaDerisaTeRidergohet(t0, t0 - 10_000), PRITJA_E_RIDERGIMIT);
  assert.equal(sekondaDerisaTeRidergohet(t0, t0 + 5_000, 30), 25);
});

test("llojiIGabimit: kodet e Supabase Auth", () => {
  assert.equal(llojiIGabimit({ code: "otp_expired", status: 403 }), "kodi_gabim");
  assert.equal(llojiIGabimit({ status: 403, message: "Token has expired or is invalid" }), "kodi_gabim");
  assert.equal(llojiIGabimit({ code: "over_email_send_rate_limit", status: 429 }), "shume_shpejt");
  assert.equal(llojiIGabimit({ status: 429 }), "shume_shpejt");
  assert.equal(llojiIGabimit({ code: "email_address_not_authorized", status: 400 }), "email_pa_leje");
  assert.equal(llojiIGabimit({ code: "weak_password", status: 422 }), "fjalekalimi_i_dobet");
  assert.equal(llojiIGabimit({ code: "same_password", status: 422 }), "fjalekalimi_i_njejte");
  assert.equal(llojiIGabimit({ code: "session_not_found", status: 403 }), "sesioni_mungon");
  assert.equal(llojiIGabimit({ name: "AuthRetryableFetchError", status: 0 }), "pa_internet");
  assert.equal(llojiIGabimit({ message: "TypeError: fetch failed: timeout" }), "pa_internet");
  assert.equal(llojiIGabimit({ code: "unexpected_failure", status: 500 }), "tjeter");
  assert.equal(llojiIGabimit(null), "tjeter");
});

test("gabimiFshihetTeDergimi: s'zbulon a ekziston llogaria, por tregon internetin dhe kufirin", () => {
  assert.equal(gabimiFshihetTeDergimi("tjeter"), true);
  assert.equal(gabimiFshihetTeDergimi("kodi_gabim"), true);
  assert.equal(gabimiFshihetTeDergimi("pa_internet"), false);
  assert.equal(gabimiFshihetTeDergimi("shume_shpejt"), false);
  assert.equal(gabimiFshihetTeDergimi("email_pa_leje"), false);
});

test("linkuKaSesion: tokenat, kodi ose gabimi nga linku", () => {
  assert.equal(linkuKaSesion(null), false);
  assert.equal(linkuKaSesion("karriera:///fjalekalimi-i-ri"), false);
  assert.equal(linkuKaSesion("karriera:///fjalekalimi-i-ri#access_token=a&refresh_token=b&type=recovery"), true);
  assert.equal(linkuKaSesion("exp://192.168.1.5:8081/--/fjalekalimi-i-ri?code=abc"), true);
  assert.equal(linkuKaSesion("karriera:///fjalekalimi-i-ri#error=access_denied&error_description=expired"), true);
  assert.equal(linkuKaSesion("karriera:///fjalekalimi-i-ri?barcode=1"), false);
});
