import assert from "node:assert/strict";
import { test } from "node:test";
import { checkJob, progress } from "../src/rules.ts";
import type { Data, Job, Week } from "../src/types.ts";

const TODAY = "2026-12-18";

function job(over: Partial<Job> = {}): Job {
  return {
    id: "a", createdAt: "", company: "Acme", title: "Analyst", province: "ON", teer: 1,
    workType: "employee", citizensOrPrOnly: false, status: "offer", link: "", ...over,
  };
}
function week(over: Partial<Week> = {}): Week {
  return { id: "w", jobId: "a", weekOf: "2026-12-07", hours: 30, fullTimeStudent: false, ...over };
}
const counted = (data: Data) => progress(data, TODAY).countedHours;

test("TEER 0 to 3 is likely, 4 and 5 are not", () => {
  for (const teer of [0, 1, 2, 3]) assert.equal(checkJob(job({ teer })).verdict, "likely");
  for (const teer of [4, 5]) assert.equal(checkJob(job({ teer })).verdict, "no");
});

test("an unknown TEER and a Quebec job need a check", () => {
  assert.equal(checkJob(job({ teer: null })).verdict, "check");
  assert.equal(checkJob(job({ province: "QC" })).verdict, "check");
});

test("self-employed and citizen-only jobs do not count, and every reason is shown", () => {
  const result = checkJob(job({ workType: "self-employed", citizensOrPrOnly: true, teer: 5 }));
  assert.equal(result.verdict, "no");
  assert.equal(result.reasons.length, 3);
});

test("a week is capped at 30 hours", () => {
  assert.equal(counted({ jobs: [job()], weeks: [week({ hours: 45 })] }), 30);
});

test("the cap covers two jobs in the same week", () => {
  const data = { jobs: [job(), job({ id: "b" })], weeks: [week({ hours: 20 }), week({ jobId: "b", hours: 20 })] };
  assert.equal(counted(data), 30);
});

test("student, self-employed and TEER 4 hours are left out", () => {
  const jobs = [job(), job({ id: "b", workType: "self-employed" }), job({ id: "c", teer: 4 })];
  const weeks = [week({ fullTimeStudent: true }), week({ jobId: "b" }), week({ jobId: "c" })];
  assert.deepEqual(progress({ jobs, weeks }, TODAY), {
    countedHours: 0, hoursNeeded: 1560, percent: 0, notCountedHours: 90,
  });
});

test("only the last 3 years count, and future weeks do not", () => {
  const weeks = [week({ weekOf: "2023-12-11" }), week({ weekOf: "2023-12-18" }), week({ weekOf: "2026-12-21" })];
  assert.equal(counted({ jobs: [job()], weeks }), 30);
});

test("decimals add up cleanly", () => {
  const weeks = [week({ hours: 0.1 }), week({ weekOf: "2026-11-30", hours: 0.2 })];
  assert.equal(counted({ jobs: [job()], weeks }), 0.3);
});

test("1,559 hours is 99%, not 100%", () => {
  const weeks = Array.from({ length: 52 }, (_, i) => {
    const day = new Date(Date.UTC(2025, 0, 6 + i * 7)).toISOString().slice(0, 10);
    return week({ weekOf: day, hours: i === 0 ? 29 : 30 });
  });
  assert.equal(progress({ jobs: [job()], weeks }, TODAY).percent, 99);
});
