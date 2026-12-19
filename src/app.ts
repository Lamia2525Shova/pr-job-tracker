import express, { type ErrorRequestHandler } from "express";
import { fileURLToPath } from "node:url";
import { checkJob, progress } from "./rules.ts";
import { ConflictError, NotFoundError, type Store } from "./store.ts";
import { InputError, parseJob, parseStatus, parseWeek } from "./validate.ts";

export function createApp(store: Store, today: () => string = localToday) {
  const app = express();
  app.use(express.json({ limit: "20kb" }));
  app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));

  app.get("/api/summary", (_req, res) => {
    res.json({
      jobs: store.data.jobs.map((job) => ({ ...job, check: checkJob(job) })),
      progress: progress(store.data, today()),
    });
  });

  app.post("/api/jobs", (req, res) => {
    const job = store.addJob(parseJob(req.body));
    res.status(201).json({ ...job, check: checkJob(job) });
  });

  app.patch("/api/jobs/:id", (req, res) => {
    res.json(store.setStatus(req.params.id, parseStatus(req.body?.status)));
  });

  app.delete("/api/jobs/:id", (req, res) => {
    store.deleteJob(req.params.id);
    res.status(204).end();
  });

  app.post("/api/weeks", (req, res) => {
    res.status(201).json(store.addWeek(parseWeek(req.body)));
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof InputError) res.status(400).json({ error: err.message });
    else if (err instanceof NotFoundError) res.status(404).json({ error: err.message });
    else if (err instanceof ConflictError) res.status(409).json({ error: err.message });
    else if (err?.type === "entity.parse.failed") res.status(400).json({ error: "Send valid JSON." });
    else {
      console.error(err);
      res.status(500).json({ error: "Something went wrong." });
    }
  };
  app.use(onError);
  return app;
}

/** Today in the computer's own time zone. "en-CA" formats dates as YYYY-MM-DD. */
function localToday(): string {
  return new Date().toLocaleDateString("en-CA");
}
