/**
 * Replaces public/api.js in the GitHub Pages version, where there is no server.
 * It uses the same rules and checks, and saves in this browser only.
 */
import { checkJob, localToday, summary } from "./rules.ts";
import { Store } from "./store.ts";
import type { Data } from "./types.ts";
import { parseJob, parseStatus, parseWeek } from "./validate.ts";

const KEY = "pr-job-tracker";

/** Read before every request, so a second open tab can't overwrite the first. */
function open(): Store {
  const saved = localStorage.getItem(KEY);
  const data: Data = saved ? JSON.parse(saved) : { jobs: [], weeks: [] };
  return new Store(data, (changed) => localStorage.setItem(KEY, JSON.stringify(changed)));
}

export async function api(method: string, path: string, body?: any): Promise<unknown> {
  const store = open();
  const id = path.split("/")[3] ?? "";
  switch (`${method} /${path.split("/")[2]}`) {
    case "GET /summary":
      return summary(store.data, localToday());
    case "POST /jobs": {
      const job = store.addJob(parseJob(body));
      return { ...job, check: checkJob(job) };
    }
    case "PATCH /jobs":
      return store.setStatus(id, parseStatus(body?.status));
    case "DELETE /jobs":
      store.deleteJob(id);
      return null;
    case "POST /weeks":
      return store.addWeek(parseWeek(body));
    default:
      throw new Error("Unknown request.");
  }
}
