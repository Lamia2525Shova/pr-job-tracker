/** Saves the data to one JSON file, for the server version. */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Store } from "./store.ts";
import type { Data } from "./types.ts";

export function openFileStore(file: string): Store {
  const data: Data = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { jobs: [], weeks: [] };

  // Write to a second file and rename it, so a crash can't leave half a file.
  return new Store(data, (changed) => {
    mkdirSync(dirname(file), { recursive: true });
    const temp = `${file}.tmp`;
    writeFileSync(temp, JSON.stringify(changed, null, 2));
    renameSync(temp, file);
  });
}
