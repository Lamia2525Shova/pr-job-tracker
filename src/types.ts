export type Status = "saved" | "applied" | "interview" | "offer" | "rejected";
export type WorkType = "employee" | "self-employed";

export interface JobInput {
  company: string;
  title: string;
  province: string; // two-letter code, e.g. "ON"
  teer: number | null; // 0-5, or null when the user is not sure yet
  workType: WorkType;
  citizensOrPrOnly: boolean;
  status: Status;
  link: string; // "" when there is none
}

export interface Job extends JobInput {
  id: string;
  createdAt: string; // ISO timestamp
}

/** One week of work at one job. */
export interface WeekInput {
  jobId: string;
  weekOf: string; // the Monday of that week, YYYY-MM-DD
  hours: number;
  fullTimeStudent: boolean;
}

export interface Week extends WeekInput {
  id: string;
}

export interface Data {
  jobs: Job[];
  weeks: Week[];
}
