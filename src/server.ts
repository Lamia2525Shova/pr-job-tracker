import { createApp } from "./app.ts";
import { openFileStore } from "./file.ts";

const port = Number(process.env.PORT ?? 3000);
const store = openFileStore(process.env.DATA_FILE ?? "data/tracker.json");

// Only this computer can open the app, because it has no login.
createApp(store).listen(port, "127.0.0.1", () => {
  console.log(`PR Job Tracker is running at http://localhost:${port}`);
});
