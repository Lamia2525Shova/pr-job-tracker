/**
 * The PR rules, kept apart from the server so they are easy to read and test.
 * Source: canada.ca, "Canadian Experience Class". This is a planning aid, not
 * immigration advice, and the rules can change.
 */
import type { Data, Job, JobInput } from "./types.ts";

export const HOURS_NEEDED = 1560; // one year at 30 hours a week
export const MAX_HOURS_PER_WEEK = 30; // extra hours in a week do not count
export const WINDOW_YEARS = 3; // the work must be from the last 3 years

export type Verdict = "likely" | "check" | "no";

export interface Check {
  verdict: Verdict;
  reasons: string[];
}

/** Could work in this job count toward the Canadian Experience Class? */
export function checkJob(job: Pick<JobInput, "teer" | "workType" | "citizensOrPrOnly" | "province">): Check {
  const no: string[] = [];
  const check: string[] = [];

  if (job.workType === "self-employed") no.push("Self-employed work does not count.");
  if (job.citizensOrPrOnly) no.push("Only open to citizens and permanent residents.");
  if (job.teer === null) check.push("Find the TEER level from the job duties, not the title.");
  else if (job.teer > 3) no.push(`TEER ${job.teer} does not count. It must be 0, 1, 2 or 3.`);
  if (job.province === "QC") check.push("You must plan to live outside Quebec to use this program.");

  if (no.length > 0) return { verdict: "no", reasons: [...no, ...check] };
  if (check.length > 0) return { verdict: "check", reasons: check };
  return { verdict: "likely", reasons: [`TEER ${job.teer} paid employee work can count.`] };
}

export interface Progress {
  countedHours: number;
  hoursNeeded: number;
  percent: number; // rounded down, so it never says 100 too early
  notCountedHours: number;
}

/** Add up the hours that count, as of a given day (YYYY-MM-DD). */
export function progress(data: Data, today: string): Progress {
  const jobs = new Map<string, Job>(data.jobs.map((job) => [job.id, job]));
  const windowStart = yearsBefore(today, WINDOW_YEARS);
  const hoursByWeek = new Map<string, number>();
  let total = 0;

  for (const week of data.weeks) {
    total += week.hours;
    const job = jobs.get(week.jobId);
    if (!job || week.fullTimeStudent) continue;
    if (week.weekOf < windowStart || week.weekOf > today) continue;
    if (job.workType === "self-employed" || job.teer === null || job.teer > 3) continue;
    hoursByWeek.set(week.weekOf, (hoursByWeek.get(week.weekOf) ?? 0) + week.hours);
  }

  // The cap is per week across all jobs, so it is applied after adding them up.
  let counted = 0;
  for (const hours of hoursByWeek.values()) counted += Math.min(hours, MAX_HOURS_PER_WEEK);

  return {
    countedHours: round(counted),
    hoursNeeded: HOURS_NEEDED,
    percent: Math.min(100, Math.floor((counted / HOURS_NEEDED) * 100)),
    notCountedHours: round(total - counted),
  };
}

/** Everything the page shows. */
export function summary(data: Data, today: string) {
  return {
    jobs: data.jobs.map((job) => ({ ...job, check: checkJob(job) })),
    progress: progress(data, today),
  };
}

/** Today in the computer's own time zone. "en-CA" formats dates as YYYY-MM-DD. */
export function localToday(): string {
  return new Date().toLocaleDateString("en-CA");
}

// YYYY-MM-DD strings sort in date order, so they can be compared as text.
function yearsBefore(day: string, years: number): string {
  return `${Number(day.slice(0, 4)) - years}${day.slice(4)}`;
}

// Avoids results such as 37.50000001 when adding decimals.
function round(hours: number): number {
  return Math.round(hours * 100) / 100;
}
