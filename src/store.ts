/** Keeps the data in one JSON file. Simple on purpose: this app has one user. */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Data, Job, JobInput, Status, Week, WeekInput } from "./types.ts";

export class ConflictError extends Error {}
export class NotFoundError extends Error {}

export class Store {
  readonly data: Data;
  private readonly file: string;

  constructor(file: string) {
    this.file = file;
    this.data = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Data) : { jobs: [], weeks: [] };
  }

  addJob(input: JobInput): Job {
    const same = this.data.jobs.some(
      (job) => key(job.company) === key(input.company) && key(job.title) === key(input.title),
    );
    if (same) throw new ConflictError("You already added this job.");
    const job: Job = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    this.data.jobs.push(job);
    this.save();
    return job;
  }

  setStatus(id: string, status: Status): Job {
    const job = this.findJob(id);
    job.status = status;
    this.save();
    return job;
  }

  deleteJob(id: string): void {
    const job = this.findJob(id);
    if (this.data.weeks.some((week) => week.jobId === id)) {
      throw new ConflictError("This job has logged hours, so it can't be deleted.");
    }
    this.data.jobs.splice(this.data.jobs.indexOf(job), 1);
    this.save();
  }

  /** A double click or a retried request must not count the same week twice. */
  addWeek(input: WeekInput): Week {
    this.findJob(input.jobId);
    const same = this.data.weeks.some((week) => week.jobId === input.jobId && week.weekOf === input.weekOf);
    if (same) throw new ConflictError("You already logged this week for this job.");
    const week: Week = { ...input, id: randomUUID() };
    this.data.weeks.push(week);
    this.save();
    return week;
  }

  private findJob(id: string): Job {
    const job = this.data.jobs.find((j) => j.id === id);
    if (!job) throw new NotFoundError("Job not found.");
    return job;
  }

  /** Write to a second file and rename it, so a crash can't leave half a file. */
  private save(): void {
    mkdirSync(dirname(this.file), { recursive: true });
    const temp = `${this.file}.tmp`;
    writeFileSync(temp, JSON.stringify(this.data, null, 2));
    renameSync(temp, this.file);
  }
}

function key(text: string): string {
  return text.trim().toLowerCase();
}
