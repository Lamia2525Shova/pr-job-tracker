/** Turns unknown request bodies into safe, typed values, or throws InputError. */
import type { JobInput, Status, WeekInput } from "./types.ts";

export class InputError extends Error {}

const PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"];
const STATUSES: Status[] = ["saved", "applied", "interview", "offer", "rejected"];

export function parseJob(body: unknown): JobInput {
  const b = asObject(body);
  const province = text(b.province, "Province", 2).toUpperCase();
  if (!PROVINCES.includes(province)) throw new InputError("Choose a province or territory.");
  if (b.workType !== "employee" && b.workType !== "self-employed") throw new InputError("Choose a work type.");

  return {
    company: text(b.company, "Company", 100),
    title: text(b.title, "Job title", 100),
    province,
    teer: parseTeer(b.teer),
    workType: b.workType,
    citizensOrPrOnly: b.citizensOrPrOnly === true,
    status: parseStatus(b.status),
    link: parseLink(b.link),
  };
}

export function parseStatus(value: unknown): Status {
  const status = STATUSES.find((s) => s === value);
  if (!status) throw new InputError("Choose a status.");
  return status;
}

export function parseWeek(body: unknown): WeekInput {
  const b = asObject(body);
  const hours = b.hours;
  if (typeof hours !== "number" || !Number.isFinite(hours) || hours <= 0 || hours > 168) {
    throw new InputError("Hours must be more than 0 and at most 168.");
  }
  return {
    jobId: text(b.jobId, "Job", 100),
    weekOf: parseMonday(b.weekOf),
    hours,
    fullTimeStudent: b.fullTimeStudent === true,
  };
}

function parseTeer(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 5) {
    throw new InputError("TEER must be a whole number from 0 to 5.");
  }
  return value;
}

/** Only web links: a "javascript:" link would run code when clicked. */
function parseLink(value: unknown): string {
  if (value === undefined || value === "") return "";
  const link = text(value, "Link", 2000);
  if (!URL.canParse(link) || !/^https?:$/.test(new URL(link).protocol)) {
    throw new InputError("The link must start with http:// or https://.");
  }
  return link;
}

function parseMonday(value: unknown): string {
  const day = text(value, "Week", 10);
  const date = new Date(`${day}T00:00:00Z`);
  // The second check rejects dates such as 2026-02-30, which Date moves to March.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) {
    throw new InputError("Enter the week as YYYY-MM-DD.");
  }
  if (date.getUTCDay() !== 1) throw new InputError("The week must start on a Monday.");
  return day;
}

function text(value: unknown, name: string, max: number): string {
  if (typeof value !== "string" || value.trim() === "") throw new InputError(`${name} is required.`);
  if (value.trim().length > max) throw new InputError(`${name} is too long.`);
  return value.trim();
}

function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new InputError("Send a JSON object.");
  return body as Record<string, unknown>;
}
