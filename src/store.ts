/**
 * Holds the jobs and weeks, and refuses duplicates. It doesn't know where the
 * data is kept: file.ts saves to a file, and browser.ts saves in the browser.
 */
import type { Data, Job, JobInput, Status, Week, WeekInput } from "./types.ts";

export class ConflictError extends Error {}
export class NotFoundError extends Error {}

export class Store {
  readonly data: Data;
  private readonly save: (data: Data) => void;

  constructor(data: Data, save: (data: Data) => void) {
    this.data = data;
    this.save = save;
  }

  addJob(input: JobInput): Job {
    const same = this.data.jobs.some(
      (job) => key(job.company) === key(input.company) && key(job.title) === key(input.title),
    );
    if (same) throw new ConflictError("You already added this job.");
    const job: Job = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    this.data.jobs.push(job);
    this.save(this.data);
    return job;
  }

  setStatus(id: string, status: Status): Job {
    const job = this.findJob(id);
    job.status = status;
    this.save(this.data);
    return job;
  }

  deleteJob(id: string): void {
    const job = this.findJob(id);
    if (this.data.weeks.some((week) => week.jobId === id)) {
      throw new ConflictError("This job has logged hours, so it can't be deleted.");
    }
    this.data.jobs.splice(this.data.jobs.indexOf(job), 1);
    this.save(this.data);
  }

  /** A double click or a retried request must not count the same week twice. */
  addWeek(input: WeekInput): Week {
    this.findJob(input.jobId);
    const same = this.data.weeks.some((week) => week.jobId === input.jobId && week.weekOf === input.weekOf);
    if (same) throw new ConflictError("You already logged this week for this job.");
    const week: Week = { ...input, id: crypto.randomUUID() };
    this.data.weeks.push(week);
    this.save(this.data);
    return week;
  }

  private findJob(id: string): Job {
    const job = this.data.jobs.find((j) => j.id === id);
    if (!job) throw new NotFoundError("Job not found.");
    return job;
  }

}

function key(text: string): string {
  return text.trim().toLowerCase();
}
