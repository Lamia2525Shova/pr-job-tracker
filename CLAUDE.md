# PR Job Tracker

A small local app: track job applications, check whether a job could count toward
the Canadian Experience Class (CEC), and add up the hours that count.

## Commands
- `npm start`: run at http://localhost:3000
- `npm test`: run all tests
- `npm run typecheck`: check types
- `npm run build`: make the GitHub Pages version in `dist/`

Run `npm run typecheck` and `npm test` before saying a change is done.

## Where things are
- `src/rules.ts`: the PR rules. Pure functions, with no files or network
- `src/validate.ts`: every request body goes through here first
- `src/store.ts`: the jobs and weeks, and the duplicate checks
- `src/file.ts`: saves to a JSON file (server version)
- `src/browser.ts`: saves in the browser (GitHub Pages version). It has the same routes as `src/app.ts`, so change both together
- `src/app.ts`: the routes. `src/server.ts` only starts it
- `public/`: the page, in plain HTML, CSS and JavaScript

## Rules for changes
- Change a PR rule only with a canada.ca source, and add a test for it.
- Never tell the user a job "counts" for certain. Use "likely", "check" or "no", with the reason.
- The same job or week sent twice must be refused, not counted twice.
- Show user text with `textContent`, never `innerHTML`.
- Never commit `data/`. It holds someone's real job search.
- Ask before adding a dependency. Keep changes small enough to review line by line.
