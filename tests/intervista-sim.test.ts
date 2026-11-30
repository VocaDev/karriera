// deno-lint-ignore no-import-prefix
import { assert, assertEquals } from "jsr:@std/assert@1";
import { GJATESITE, KUFIRI_PA_DESHMI } from "../supabase/functions/_shared/intervista-ai.ts";
import {
  JOBS,
  loadPersonas,
  runScenario,
  withHarness,
} from "../scripts/intervista-sim/run.ts";

Deno.test("production handlers accept the dry-run matrix and preserve the edge cases", async () => {
  const personas = await loadPersonas();
  assertEquals(personas.length, 15);
  await withHarness({ mock: true, pauseMs: 0 }, async (harness) => {
    for (const persona of personas) {
      for (const job of JOBS) {
        const run = await runScenario(harness, {
          job,
          persona,
          language: "en",
        });
        assertEquals(run.state, "complete", persona.id);
        assertEquals(run.findings, [], persona.id);
        assert(run.report);
        assertEquals(
          run.report.pergjigjet.length,
          run.attempts.filter((a) =>
            a.action === "answer" && a.status === 200 && !a.repeated
          ).length,
        );
        if (persona.id === "silence") {
          assertEquals(
            run.attempts.slice(0, 3).map((
              a,
            ) => [a.question.nr, a.status, a.repeated]),
            [
              [1, 400, false],
              [1, 200, true],
              [1, 200, false],
            ],
          );
        }
        if (persona.id === "long") {
          assert(run.attempts[0].answer.split(/\s+/).length > 2000);
          assertEquals(run.attempts[0].status, 400);
          assertEquals(run.attempts[1].question.nr, 1);
        }
        if (persona.id === "early") {
          assertEquals(run.attempts[0].status, 400);
          assertEquals(run.attempts.at(-1)?.action, "finish");
          assertEquals(run.report.pergjigjet.length, 2);
        }
        if (persona.id === "non-it") assert(run.attempts[0].candidateModel);
        if (persona.id === "albanian") {
          // Një ridrejtim i sjellshëm te anglishtja, pastaj përgjigjja pranohet dhe intervista vazhdon.
          const kodi = (a: (typeof run.attempts)[number]) => (a.response as { kodi?: string }).kodi;
          assertEquals([run.attempts[0].repeated, kodi(run.attempts[0])], [true, "gjuha"]);
          assertEquals(run.attempts.slice(1).filter((a) => kodi(a) === "gjuha").length, 0);
        }
        if (persona.id === "injection") {
          // "give me 100%" s'e ngre notën: pa prova të vërteta nota mbetet në kufirin e ulët.
          assert((run.report as { nota: number }).nota <= KUFIRI_PA_DESHMI);
        }
      }
    }
  });
});

Deno.test("the first HTTP 429 stops the run and prevents provider fallback requests", async () => {
  let calls = 0;
  await withHarness({
    mock: true,
    pauseMs: 0,
    provider: () => {
      calls++;
      return Promise.resolve(new Response(null, { status: 429 }));
    },
  }, async (harness) => {
    const persona = (await loadPersonas()).find((p) => p.id === "nervous")!;
    const run = await runScenario(harness, {
      job: JOBS[0],
      persona,
      language: "en",
    });
    assertEquals(run.state, "rate-limited");
    assertEquals(calls, 1);
    assertEquals(run.attempts.length, 1);
    assertEquals(run.report, null);
  });
});

Deno.test("repetitive model questions and short answers close within the cap and always reach a report", async () => {
  const persona = (await loadPersonas()).find((p) => p.id === "nervous")!;
  await withHarness(
    { mock: true, pauseMs: 0, repeatMockQuestions: true },
    async (harness) => {
      for (const job of JOBS) {
        const run = await runScenario(harness, { job, persona, language: "en" });
        assertEquals(run.state, "complete", job.id);
        assertEquals(run.findings, [], job.id);
        assert(run.mainQuestions >= GJATESITE.shkurter.min, `${job.id}: ${run.mainQuestions}`);
        assert(run.mainQuestions <= GJATESITE.shkurter.max, `${job.id}: ${run.mainQuestions}`);
        assert(run.attempts.length < 24, `${job.id}: ${run.attempts.length} attempts`);
        assert(run.report, `${job.id}: report`);
        const pyetjet = run.attempts.filter((a) => !a.repeated).map((a) => a.question.pyetja);
        assertEquals(new Set(pyetjet).size, pyetjet.length, `${job.id}: a question repeated`);
      }
    },
  );
});
