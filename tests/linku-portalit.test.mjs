// "Sill linkun tënd": e njëjta shpallje e portalit me linqe të ndryshme, dhe faqet që s'janë shpallje (pa thirrje AI).
import assert from "node:assert/strict";
import { test } from "node:test";

import { eshteFaqeJoShpallje, shpalljaNgaLinku } from "../src/lib/linku-portalit.ts";

test("id-ja e shpalljes nga linku i portalit", () => {
  assert.deepEqual(shpalljaNgaLinku("https://kosovajob.com/jobs?id=72152"), { portali: "kosovajob", id_e_jashtme: "72152" });
  assert.deepEqual(shpalljaNgaLinku("https://www.kosovajob.com/jobs?ref=x&id=72152"), { portali: "kosovajob", id_e_jashtme: "72152" });
  assert.equal(shpalljaNgaLinku("https://kosovajob.com/agrokor/asistente-ne-administrate"), null, "slug-u s'ka id");
  assert.deepEqual(
    shpalljaNgaLinku("https://jobs.telegrafi.com/companies/mandeta/jobs/menaxher-senior-i-shitjeve-ddadf49e2685488386d1d5d6dab56410"),
    { portali: "telegrafi", id_e_jashtme: "ddadf49e2685488386d1d5d6dab56410" },
  );
  assert.deepEqual(shpalljaNgaLinku("https://aprk.rks-gov.net/JobSeeker/VacancyDetailsOpen/72"), { portali: "aprk", id_e_jashtme: "72" });
  assert.deepEqual(shpalljaNgaLinku("https://portalpune.com/jobs/1234-zhvillues"), { portali: "portalpune", id_e_jashtme: "1234" });
  assert.equal(shpalljaNgaLinku("https://shembull.com/jobs?id=5"), null);
});

test("faqet që s'janë shpallje njihen para leximit", () => {
  for (const linku of [
    "https://kosovajob.com",
    "https://kosovajob.com/jobs",
    "https://jobs.telegrafi.com",
    "https://jobs.telegrafi.com/companies/mandeta",
    "https://jobs.telegrafi.com/jobs/post-a-job",
    "https://aprk.rks-gov.net/JobSeeker/Vacancies",
    "https://www.linkedin.com/jobs",
    "https://kompania.com",
  ]) {
    assert.ok(eshteFaqeJoShpallje(linku), linku);
  }
  for (const linku of [
    "https://kosovajob.com/jobs?id=72152",
    "https://kosovajob.com/agrokor/asistente-ne-administrate",
    "https://jobs.telegrafi.com/companies/mandeta/jobs/menaxher-ddadf49e2685488386d1d5d6dab56410",
    "https://aprk.rks-gov.net/JobSeeker/VacancyDetailsOpen/72",
    "https://www.linkedin.com/jobs/view/123",
    "https://kompania.com/karriera/zhvillues",
  ]) {
    assert.equal(eshteFaqeJoShpallje(linku), null, linku);
  }
});
