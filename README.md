# PR Job Tracker

Job postings almost never say whether the work could count toward Canadian permanent
residence. This app tracks job applications, checks each job against the main work rules of
the Canadian Experience Class (CEC), and adds up the hours that count toward the 1,560 needed.

> A planning aid, not immigration advice. Check the current rules on
> [canada.ca](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html).

## Try it

Live version: https://lamia2525shova.github.io/pr-job-tracker/

It has no server. What you enter is saved in your own browser and is never sent anywhere.

## Run it yourself

Needs Node.js 20 or newer.

```bash
npm install
npm start        # then open http://localhost:3000
npm test
```

This version runs a small server and keeps your data in `data/tracker.json`, which Git ignores.

## What it checks

| Rule | In the app |
|---|---|
| The job must be TEER 0, 1, 2 or 3 | TEER 4 and 5 don't count. Unknown TEER says "Check first" |
| Self-employed work doesn't count | Left out of the hours |
| Work done as a full-time student doesn't count | Left out of the hours |
| At most 30 hours a week count | Applied to the week's total across all jobs |
| The work must be from the last 3 years | Older weeks drop out |
| You must plan to live outside Quebec | Quebec jobs say "Check first" |

## How it is built

Node.js, TypeScript and Express, with a plain HTML page. The rules are pure functions in
`src/rules.ts`, so they can be tested without a server.

`npm run build` makes the live version: the same page, rules and checks, with the server
replaced by `src/browser.ts`. Every push to `main` is tested, built and published by
`.github/workflows/pages.yml`.

Cases the tests cover include two jobs in one week, the same week logged twice, 1,559 hours
not showing as 100%, dates that don't exist, and unsafe links.

## Built with AI

Claude wrote the first version of the code and tests. `CLAUDE.md` holds the project
instructions that Claude Code reads when working here.

## Not included yet

- Editing a job, or correcting a logged week
- Language scores, admissibility and the other CEC requirements
