// deno-lint-ignore no-import-prefix
import { assert, assertEquals } from "jsr:@std/assert@1";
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

Deno.test("repetitive model questions and short answers reproduce the production closure defect", async () => {
  const persona = (await loadPersonas()).find((p) => p.id === "nervous")!;
  await withHarness(
    { mock: true, pauseMs: 0, repeatMockQuestions: true },
    async (harness) => {
      const run = await runScenario(harness, {
        job: JOBS[0],
        persona,
        language: "en",
      });
      assertEquals(run.state, "incomplete");
      assertEquals(run.attempts.length, 24);
      assert(run.mainQuestions > 4);
      assert(
        run.findings.some((entry) =>
          entry.finding.includes("repeated a question")
        ),
      );
      assert(
        run.findings.some((entry) => entry.finding.includes("did not close")),
      );
    },
  );
});
