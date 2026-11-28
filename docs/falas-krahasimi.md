# Krahasimi falas / pagese (28.11)

Vendimi i Gentit: gjatë zhvillimit gjithë AI-ja shkon te ofruesit falas, dhe matim sa zgjat falas para se të vendosim ku paguajmë. Ky dokument tregon si krahasohen dy modet me të njëjtat prova.

## Çka provohet

| Prova | Funksioni që imitohet | Thirrje AI |
|---|---|---|
| 3 intervista në anglisht (3 pyetje secila) | `intervista-kthesa` + `intervista-raporti` | ~3 kthesa + 3 vlerësime + 1 raport secila |
| 2 analiza CV-je (një e fortë, një e dobët) | `cv-review` (CV e krijuar në app, JSON) | 1 secila (+ riparim nëse duhet) |

Punët: Junior React Native Developer, Office Assistant / PR, Junior QA Engineer. Përgjigjet e kandidatit dhe CV-të janë të shpikura (asnjë e dhënë e vërtetë). Prompt-et janë ato të funksioneve (`_shared/intervista-ai.ts`, `cv-review/prompt.ts`), pa ndryshim.

## Si ekzekutohet

Skripti: `supabase/functions/_provat/falas-krahasimi.ts`. Kërkon `GROQ_API_KEY` dhe `GEMINI_API_KEY` (modi falas) dhe `ANTHROPIC_API_KEY` (modi pagese) në një skedar `.env` lokal. Çelësat s'shkruhen kurrë; `SUPABASE_URL` hiqet, që matësi të mos shkruajë në DB-në e vërtetë.

```powershell
deno run --node-modules-dir=none --env-file=..\..\..\.env --allow-env --allow-read --allow-write=docs --allow-net=api.groq.com,generativelanguage.googleapis.com,api.anthropic.com supabase/functions/_provat/falas-krahasimi.ts te-dy docs/falas-krahasimi-rezultatet.md
```

- `falas`: vetëm Groq → Gemini (pa kosto).
- `pagese`: vetëm Claude (Sonnet 5.5 për intervistën, Haiku 5.5 për CV-në; ~25 thirrje, harxhon pak para).
- `te-dy`: të dyja, njëra pas tjetrës, në të njëjtin raport.

Raporti (`docs/falas-krahasimi-rezultatet.md`) ka për çdo provë: a kaloi skemën, kohën, cilët ofrues u thirrën me çfarë statusi (p.sh. `groq:429, gemini:200` = ra te rezerva), një rresht përmbledhje (nota, gatishmëria, sugjerimet) dhe JSON-in e plotë për ta lexuar me sy.

## Si krahasohen (me sy, 10 minuta)

Për çdo provë, lexo dy daljet krah për krah dhe shëno 1–5:

1. **Intervistuesi:** a i reagon përgjigjes konkretisht (jo "Great answer!")? A është pyetja e radhës një pyetje e vetme, e lidhur me punën dhe me atë që tha kandidati?
2. **Vlerësimi:** a është "çka të përmirësosh" konkrete? A shpik shembulli përvoja që kandidati s'i ka?
3. **Raporti:** a përputhet nota me cilësinë e përgjigjeve? A janë tri hapat të zbatueshëm këtë javë?
4. **Shqipja:** feedback-u (vlerësimi, raporti, analiza e CV-së) është në shqip: a është i rrjedhshëm, pa fjalë të përkthyera fjalë për fjalë?
5. **Analiza e CV-së:** a dallon CV-ja e fortë nga e dobëta (diferencë e qartë në notë)? A i drejtohen sugjerimet fushave të sakta?

Rregulli i vendimit: nëse modi falas merr mesatarisht ≥ 4 në pikat 1–3 dhe 5, dhe ≥ 3 në shqip, mbetet falas. Përndryshe paguajmë vetëm atë pjesë që bie (p.sh. vetëm raporti me Claude), jo gjithçka.

## Sa zgjat falas (matësi)

Pas deploy-it, çdo thirrje e vërtetë shkruan një rresht te `public.perdorimi_ai`. Pyetjet janë te `supabase/sql/perdorimi.sql`:

1. thirrjet për ofrues dhe model, për ditë (ok / 429 / gabim, tokenat, sekondat e audios, vonesa mediane)
2. përqindja e 429 për ofrues
3. **kufiri i parë i goditur** çdo ditë: kur, pas sa thirrjeve OK dhe sa tokenave
4. sa herë ra zinxhiri te rezerva, sipas funksionit
5. kulmi i kërkesave në minutë (afër 30 = kufiri i minutës te Groq, jo i ditës)

Kufijtë falas të njohur (28.11.2026): Groq `openai/gpt-oss-120b` 30 RPM · 1K RPD · 8K TPM · 200K TPD; Groq `whisper-large-v3` 20 RPM · 2K RPD · 28.8K sekonda audio në ditë; Gemini: kufijtë falas s'janë publikë (shihen te aistudio.google.com/rate-limit pas hyrjes); Gemini TTS ~10 kërkesa në ditë për projekt (parë në prodhim). Në nivelin falas Google i përdor të dhënat për t'i përmirësuar produktet: mos dërgo CV të vërteta gjatë provave.

## Rezultatet

Shih `docs/falas-krahasimi-rezultatet.md` (i krijuar nga skripti). Ekzekutimi i parë (28.11) ishte vetëm `falas`; `pagese` pret OK-në e Gentit, sepse harxhon para.
