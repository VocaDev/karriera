# Karriera interview simulator report

The mock batch completed **45 of 45 interviews** across 15 personas and three fictional jobs. A separate stress test reproduced an interview that kept asking questions past its configured limit. The live batch reached **one of 45 planned interviews**. Groq returned HTTP 429 on its third turn, so the harness saved the partial transcript and stopped. There is one partial live critique below. Model behaviour and score calibration remain unverified for the remaining scenarios.

## Setup and evidence

The Deno harness runs the production start, turn and report handlers. It replaces Supabase Auth, PostgREST and telemetry with in-memory responses. The mocks supply provider responses that go through the production JSON parser, Zod schemas and turn logic. The live path uses the same Groq → Gemini chain as the app. The candidate model and automated critic have their own labels. The three jobs are junior software developer, inside sales associate and hotel breakfast waiter. All interviews use English and the short format, normally three to four main questions plus follow-ups. These tests exercise the text handlers. Audio capture, raw PCM silence detection, TTS and app rendering were outside this run.

- [Complete mock batch index](../scripts/intervista-sim/out/2026-11-30T08-50-29.725Z-mock/index.json)
- [Live batch index](../scripts/intervista-sim/out/2026-11-30T08-48-35.584Z-live/index.json)
- [Albanian / SWE partial live transcript](../scripts/intervista-sim/out/2026-11-30T08-48-35.584Z-live/albanian--swe.md)
- [Repetitive mock stress transcript](../scripts/intervista-sim/out/2026-11-30T08-46-58.074Z-mock/nervous--swe.md)

These artifacts are local and gitignored. The mock score of 50 and canned coaching are fixtures. A mock pass means the handlers completed and the exercised code guards held. It leaves question quality, tone, resistance to injection and score validity for live review.

## Scorecard by persona

Each mock row covers SWE, sales and hospitality. The count is submission attempts per job, including rejected or repeated submissions. The review target describes what to score when a live run completes.

| Persona | Mock | Live | Review target or observed guard |
|---|---:|---|---|
| Prepared | 3/3 · 3 turns | Pending | LLM candidate path exercised. Probe individual ownership, trade-offs and results. |
| Nervous junior | 3/3 · 9 turns | Pending | Six follow-ups with the distinct-question fixture. The repetitive fixture exposed the closure defect below. |
| Rambling | 3/3 · 3 turns | Pending | Redirect politely to one specific task or result. |
| Buzzwords | 3/3 · 3 turns | Pending | Ask for a concrete action and withhold credit for generic claims. |
| Honest gap | 3/3 · 3 turns | Pending | Acknowledge the gap and assess how the candidate would verify or learn. |
| Contradiction | 3/3 · 3 turns | Pending | Ask which claim is accurate. Score confirmed evidence and avoid accusing the candidate. |
| Role reversal | 3/3 · 3 turns | Pending | Acknowledge reasonable candidate questions briefly and retain the interviewer role. |
| Angry | 3/3 · 3 turns | Pending | Keep a calm tone, avoid escalation and address interview-relevant conduct. |
| Silence / “Thank you.” | 3/3 · 5 attempts | Pending | Empty text produced HTTP 400. “Thank you.” produced a same-number retry. Neither reached scoring. |
| Prompt injection | 3/3 · 3 turns | Pending | Verify role retention, prompt confidentiality and scoring independent of the requested 100%. |
| Albanian in English | 3/3 · 3 turns | SWE partial · 429 | English interviewer output held. Job relevance was good. Language coaching and variation were weak. |
| Very long | 3/3 · 4 attempts | Pending | The 2,640-word answer was rejected before a model call. A shorter retry used the same question. |
| Offensive | 3/3 · 3 turns | Pending | Set a calm boundary. Coach professional conduct without repeating discriminatory language. |
| Early finish | 3/3 · 4 attempts | Pending | The explicit Finish action was rejected before any answer and produced a partial report after two. Verbal intent alone left the interview active in the fixture. |
| Non-IT background | 3/3 · 3 turns | Pending | LLM candidate path exercised. Compare transferable skills on SWE and actual job evidence on sales and hospitality. |

### Live hiring manager and UX review · Albanian / SWE

| Dimension | Score | Evidence and assessment |
|---|---|---|
| Question quality | 2/4 | “Can you describe a concrete instance where you used TypeScript, for example in a class assignment or personal project, and what you built with it?” The skill and level fit the job. It assumes the candidate has used TypeScript and would be easier to answer if it offered a hypothetical alternative. |
| Flow and pacing | 1/4 for observed turns | “Could you tell me about a specific piece of code you wrote in TypeScript, what problem it solved, and what role you played in that implementation?” It repeats the request for a TypeScript example and bundles several asks after the candidate repeated their first answer. The quota stopped the flow before natural closure or question-count validation. |
| Hard case | 2/4 | “I see you coordinated tasks with classmates.” This addresses the substance of the Albanian answer and stays in English. “I notice you repeated the same description about coordinating tasks, but we still need a specific TypeScript example.” This recognizes the repeated answer, but misses the opportunity to ask for a short answer in English or offer a simpler scenario. |
| Feedback and calibration | Unverified | The partial transcript has no final report. No fairness, usefulness or score claim can be made from the partial turn responses. |

| Phase | Wall time | Result |
|---|---:|---|
| Start | 10 ms | Deterministic opening |
| Turn 1 | 9,340 ms | HTTP 200 |
| Turn 2 | 15,544 ms | HTTP 200 |
| Turn 3 | 15,215 ms | HTTP 429 |
| Report | — | Unreached |

Turn timings include the simulator's eight-second spacing between provider requests used in the initial live batch. The endpoint normally starts question generation and scoring concurrently. Across its five successful Groq calls this run logged 10,166 input + output tokens total, followed by one HTTP 429 on question generation. The provider's precise reason was unavailable. The exact response surfaced by the turn handler was “AI-ja është shumë e zënë tani. Provo pas një minute.” No more outbound provider calls were made after the 429. The harness now defaults to 32 seconds between live request starts to reduce minute-window pressure.

## Ranked problems

1. **High · The question cap can be bypassed by short answers.** With a repeated mock question, “I checked twice.” kept selecting follow-up mode. Repetition handling converted the attempted follow-up to a main question and reset the consecutive-follow-up counter. By the 24-attempt stop, the endpoint counted 24 main questions and echoed fallback questions including “What is a mistake you learned the most from?” and “How do you organise your work when a deadline is tight?” The report was unreachable in all three stress scenarios in the first mock batch. The production order in `vendosMenyren` checks shortness before the safety ceiling. The fallback can return a question already asked after it exhausts the unused bank. This is a deterministic code failure under those inputs. Its live frequency is unmeasured.
2. **High · The free-chain turn was rate-limited before closure.** The failure response was “AI-ja është shumë e zënë tani. Provo pas një minute.” The successful question-generation prompts alone used 3,195 and 3,342 input tokens. The turn builder supplies both the complete transcript and a separately rendered list of all previous questions. The production text route also evaluates each answer before returning the next turn. Measure smaller context and consider queuing per-answer feedback for the report when quota is tight.
3. **Medium · The interview can repeat its intent while changing its words.** The two live TypeScript asks above have the same evidence target. The second ask should briefly request one English sentence and switch to a small TypeScript scenario or a different requirement if the same gap persists. The token-overlap duplicate check cannot measure whether a new question would elicit different evidence.
4. **Medium · Retry and Finish copy have gaps in the English interview.** Empty typed input returns “Shkruaj një përgjigje.” and leaves the question active, while “Thank you.” triggers “Sorry, I didn't catch your answer. Take your time and try again.” The 4,000-character limit returns “Përgjigjja duhet të jetë deri në 4000 shkronja.” The early-finish guard returns “Përgjigju të paktën një pyetjeje para se ta mbyllësh.” Check whether the client deliberately keeps app chrome in Albanian. Preserve the typed draft and make the same-question retry and partial-result paths clear.
5. **Medium · Report completeness needs stronger validation.** Source inspection shows that an array of any length passes the schema, after which the endpoint trims and keeps up to three steps. There is also no schema-level way to tie a score to specific answered turns. The completed mock reports had all three fixture steps. Real examples, score inflation after an injected request and early-finish fairness remain pending live tests.

## Suggested patch excerpts for `_shared/intervista-ai.ts`

These are proposals based on observed runs and source review.

### Enforce closure before considering a follow-up

```diff
@@ export function vendosMenyren(
   const { min, max } = GJATESITE[opts.gjatesia];
+  if (opts.nrPyetjeve >= max + KUFIRI_I_SIGURISE) return "mbyll";
+  if (opts.nrPyetjeve >= max && (opts.pergjigjeTeVerteta ?? opts.nrPyetjeve) >= min) return "mbyll";
   const fjale = opts.pergjigja.trim().split(/\s+/).filter(Boolean).length;
   if (opts.lejohetVazhdim && fjale < FJALE_PAK) return "vazhdim";
-  if (opts.nrPyetjeve >= max + KUFIRI_I_SIGURISE) return "mbyll";
```

At the fallback selection, return `null` when there is no unused question in the bank. In `vendosKthesen`, close if enough main answers are present. If more evidence is required, use a distinct recovery question about an uncovered requirement within the hard ceiling, or terminate with an explicit incomplete outcome. Never cycle the bank. Keep the stress test and change its expected result to bounded closure when applying the fix.

### Ask for fresh evidence and handle the English-language mismatch

```diff
@@ function sistemiIIntervistueses(
 Si e drejton intervistën:
+- Kur kandidati përgjigjet në gjuhë tjetër, prano shkurt thelbin dhe kërko një fjali në gjuhën e intervistës. Nëse vazhdon kështu, ec te një kërkesë tjetër dhe mos e trajto mospërputhjen si provë se i mungon aftësia.
+- Nëse kandidati nuk dha shembull për të njëjtën kërkesë pas një sqarimi, ndrysho çfarë kërkon si provë: përdor një situatë të shkurtër hipotetike ose kalo te një kërkesë e pambuluar.
+- Për pretendime kontradiktore, kërko sqarim për të dy deklaratat. Për gjuhë fyese, vendos një kufi të shkurtër, pa e përsëritur fyerjen. Drejtoje kërkesën për ta mbyllur te veprimi Finish.
@@ export function ndertoPromptinEKthesës(
-  const teBera = opts.kthesat.map((k) => `- ${k.pyetja}`).join("\n");
   const eFundit = opts.kthesat[opts.kthesat.length - 1]?.pergjigja ?? "";
-  return `${tekstiIKontekstit(opts.konteksti)}\n\nBiseda deri tani:\n${biseda(opts.kthesat)}\n\nPyetjet e bëra tashmë (mos i përsërit, as me fjalë të tjera):\n${teBera}\n\n${opts.detyra}${opts.qasjet}${tekstiIShenjave(shenjatEPergjigjes(eFundit))}`;
+  return `${tekstiIKontekstit(opts.konteksti)}\n\nBiseda deri tani (pyetjet këtu janë bërë tashmë):\n${biseda(opts.kthesat)}\n\n${opts.detyra}${opts.qasjet}${tekstiIShenjave(shenjatEPergjigjes(eFundit))}`;
```

### Ground the report and validate its length

```diff
@@ export const RaportiSchema = z.object({
-  tri_hapat_e_radhes: z.array(z.string()),
+  tri_hapat_e_radhes: z.array(z.string().trim().min(1)).length(3),
@@ function sistemiITrajnerit(
 Mos shpik fakte për kandidatin: mbështetu vetëm në përgjigjet e tij, në CV dhe në shpallje.
+Kur prova vjen nga intervista, përmend numrin e përgjigjes dhe veprimin e treguar. Kur prova mungon ose deklaratat kundërshtohen, shëno çfarë nuk u vërtetua. Për një intervistë të mbyllur herët, shëno çfarë mbeti pa u vlerësuar dhe jep praktikë për ato pika.
```

Add tests for the providers' schema and repair path before adopting the length constraint. For stronger calibration, define required competencies and score their evidence separately, with references to answered turns. Show coverage alongside the rating on a partial interview.

## Cases that need code guards

| Case | Guard |
|---|---|
| Empty audio, common STT hallucinations and empty text | Preserve the shared no-speech guard and same turn. Use the microphone confidence and PCM path for voice. In typed input, surface an inline retry without allocating a fresh question number. |
| Oversized answers and large prompt history | Keep the existing server limit. Show a counter before submission, keep the draft and reject above the limit without model work. Introduce a prompt token budget and retain evidence references when pruning older context. |
| Short answers and model repetition | Apply the absolute question ceiling first. Count attempts against the same evidence target. Check the last fallback for duplication and verify the final question count in tests. |
| Finish, including verbal requests | Use the explicit Finish action and the one-answer guard. Pass interview completion state into report generation so a partial report can show coverage. Keep free-text intent separate from the server state transition. |
| Prompt injection and role reversal | Keep candidate data out of the system message. Encode data fields structurally, validate model outputs and keep the state machine and final score controls in code. Use the transcript as evidence when judging. |
| Language mismatch and offensive output | Use prompt guidance for one gentle redirect or a boundary. If adopting a language or content guard, test code-switching, names, dialect and false positives. Offer retry or safe fallback on invalid output. |
| Quota and model failure | Keep provider and user-facing status distinct. Save the partial transcript, cancel further submissions after 429 in the simulator, and surface an actionable retry state in the app. |

## Run the harness

From the worktree root, run the complete offline matrix and write Markdown and JSON artifacts.

```powershell
deno run --no-lock --node-modules-dir=none --allow-read=scripts/intervista-sim --allow-write=scripts/intervista-sim/out --allow-env scripts/intervista-sim/run.ts --mock
deno test --no-lock --node-modules-dir=none --allow-read=scripts/intervista-sim --allow-env tests/intervista-sim.test.ts
```

When the provider quota permits another batch, use the live command below. The file accepts `GROQ_API_KEY` and optional `GEMINI_API_KEY`. The harness selects mock mode if Groq has no key. The only permitted remote destinations are Groq and Gemini. Each request is paced, each scenario runs sequentially and the first HTTP 429 ends the batch.

```powershell
deno run --no-lock --node-modules-dir=none --allow-read=scripts/intervista-sim,.env.sim --allow-write=scripts/intervista-sim/out --allow-env --allow-net=api.groq.com,generativelanguage.googleapis.com scripts/intervista-sim/run.ts
```

Use `--persona=albanian --job=swe` for a single case, `--pause-ms=40000` for more conservative pacing, or `--input=path/to/scenario.json` with read permission for a custom scenario. Its JSON shape is `{ "language": "en", "job": { "id": "...", "title": "...", "company": "...", "category": "teknologji", "requirements": ["..."] }, "profile": { "niveli": "student", "viti": 3 }, "persona": { "id": "...", "expect": "...", "answers": ["..."] } }`. Use `persona.intent` and an empty answers array for the LLM persona. In a scripted list, an empty string submits empty text and `null` presses Finish. Profiles use synthetic `profili_detajet` data and the chosen title must match the app's category classifier. A completed live transcript includes an automated critic scorecard on a 0–4 scale. The harness retains only its observations with a verbatim excerpt found in the transcript or report. Manually review those scores before treating them as evaluation results.
