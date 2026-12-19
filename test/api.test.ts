import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createApp } from "../src/app.ts";
import { openFileStore } from "../src/file.ts";

const dir = mkdtempSync(join(tmpdir(), "pr-job-tracker-"));
const file = join(dir, "tracker.json");
let base = "";
let server: ReturnType<ReturnType<typeof createApp>["listen"]>;

before(async () => {
  server = createApp(openFileStore(file), () => "2026-12-18").listen(0, "127.0.0.1");
  await new Promise((done) => server.once("listening", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => {
  server.close();
  rmSync(dir, { recursive: true });
});

async function send(method: string, path: string, body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return { status: res.status, body: res.status === 204 ? null : ((await res.json()) as any) };
}
const good = { company: "Acme", title: "Analyst", province: "ON", teer: 1, workType: "employee", status: "applied" };

test("add a job, log a week, and keep both after a restart", async () => {
  const job = await send("POST", "/api/jobs", good);
  assert.equal(job.status, 201);
  assert.equal(job.body.check.verdict, "likely");

  const week = { jobId: job.body.id, weekOf: "2026-12-07", hours: 37.5 };
  assert.equal((await send("POST", "/api/weeks", week)).status, 201);
  assert.equal((await send("POST", "/api/weeks", week)).status, 409, "the same week twice is refused");
  assert.equal((await send("GET", "/api/summary")).body.progress.countedHours, 30);

  assert.equal((await send("DELETE", `/api/jobs/${job.body.id}`)).status, 409, "a job with hours is kept");
  assert.equal(openFileStore(file).data.weeks.length, 1);
});

test("the same company and title is refused, whatever the capitals", async () => {
  assert.equal((await send("POST", "/api/jobs", { ...good, company: " ACME " })).status, 409);
});

test("change a status, then delete the job", async () => {
  const { body } = await send("POST", "/api/jobs", { ...good, company: "Beta" });
  assert.equal((await send("PATCH", `/api/jobs/${body.id}`, { status: "interview" })).body.status, "interview");
  assert.equal((await send("PATCH", `/api/jobs/${body.id}`, { status: "hired" })).status, 400);
  assert.equal((await send("DELETE", `/api/jobs/${body.id}`)).status, 204);
  assert.equal((await send("DELETE", `/api/jobs/${body.id}`)).status, 404);
});

test("bad input gets a 400, never a 500", async () => {
  for (const bad of [
    {}, [], "not json", { ...good, company: "  " }, { ...good, teer: 9 }, { ...good, teer: "1" },
    { ...good, province: "XX" }, { ...good, link: "javascript:alert(1)" },
  ]) {
    assert.equal((await send("POST", "/api/jobs", bad)).status, 400, JSON.stringify(bad));
  }
  for (const bad of [
    { weekOf: "2026-12-08", hours: 10 }, { weekOf: "2026-02-30", hours: 10 },
    { weekOf: "2026-12-07", hours: 0 }, { weekOf: "2026-12-07", hours: 200 },
  ]) {
    assert.equal((await send("POST", "/api/weeks", { jobId: "x", ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await send("PATCH", "/api/jobs/x")).status, 400);
});
