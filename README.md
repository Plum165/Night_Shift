# Night Shift: Repository Health Crew

Night Shift Repo Health Crew is a starter for an overnight repository-health shift designed to be built with Tirion and powered by Omega. Two specialist agents review a bounded, read-only snapshot: the Repository Auditor identifies evidence-backed maintenance risks, then the Documentation Drift Reviewer checks whether the docs match the code. Their checkpointed run produces a morning report and a Tirion handoff; agents do not edit or merge repository files. An optional, separate League Data Analyst can summarize a bounded report from an external League pipeline without reading feed files or writing derived results into this repository.

This is the project starter, not a completed hackathon submission. A real six-hour run, SonarQube Cloud quality-gate result, Tirion build/demo evidence, and the final video still need to be produced by the team.

For the project's goals, the relationship to the separate League analysis project, and the hackathon evidence still required, see [Project Context](docs/PROJECT_CONTEXT.md).

## Requirements

- Node.js `22.18.0` or later.
- An Omega-supported model provider and its API key (the example uses OpenAI).
- Tirion installed for the team's reviewed change handoff; this starter does not invoke Tirion automatically.
- A public GitHub repository connected to SonarQube Cloud for the judging requirements.

## Setup

```powershell
npm install
Copy-Item .env.example .env
```

Set `OPENAI_API_KEY` in `.env`, or change `OMEGA_MODEL` and supply the matching provider credentials. Never commit `.env`.

```powershell
npm run check
npm test
npm run doctor
npm run shift -- --duration-hours 6 --interval-minutes 30
```

The worker reviews this repository by default. To review another local checkout, pass `--repo C:\path\to\repository`. It records timestamped events, atomic workflow checkpoints, reports, and Tirion handoffs under `runs/`. Press `Ctrl+C` to simulate a process interruption; rerun the same command to resume the active shift from its saved checkpoint. A running shift keeps its original deadline and repository path on restart.

For a quick single-cycle smoke run, use `npm run shift -- --once`. That is not evidence of the required six-hour run.

## Agent workflow and safety

1. The host collects up to 35 text files (up to 5 KB per file), excluding environment files, symlinks, dependency/build folders, `vendor/`, and generated `runs/` data; it redacts common inline key, token, password, and authorization assignments.
2. Omega runs the repository audit step, checkpoints it to disk, and passes its result and the same snapshot to the documentation reviewer.
3. Each checkpoint is written atomically before the next workflow step; after a crash, Omega resumes the unfinished step rather than replaying completed steps.
4. The host writes a JSONL activity log, a morning report, and a Tirion prompt handoff. The handoff is a proposal for a person to review, not an automatic patch.
5. A human confirms findings, uses Tirion for any change, runs checks, and waits for SonarQube Cloud's quality gate before considering a merge.

Agent output can be wrong. Reports must be checked against the cited source files; nothing is automatically committed, pushed, or merged.

## Optional League data analysis

Generate a versioned JSON summary with the external League pipeline, then run `npm run analyze:league -- --summary <absolute-external-json-path> --output <absolute-external-report-path>`. Both paths must be outside this repository; the summary is size-limited, and the report destination must not already exist. The analysis is a one-shot Omega run and does not use or write the resumable `runs/` checkpoints. See [`docs/LEAGUE_ANALYSIS.md`](docs/LEAGUE_ANALYSIS.md) for the schema, safety boundary, and a synthetic example. Only provide information approved for the configured model provider; all findings need human review.

## SonarQube Cloud

The GitHub workflow always runs the Node checks. After importing the public repository into SonarQube Cloud, add repository variable `SONAR_PROJECT_KEY`, repository variable `SONAR_ORGANIZATION`, and repository secret `SONAR_TOKEN`. The Sonar job is skipped until `SONAR_PROJECT_KEY` is configured; it waits for the quality gate once enabled. Confirm the gate is passing on `main` before submission.

## Team

This repo is prepared for three contributors. See [`docs/TEAM.md`](docs/TEAM.md); the two teammate names and contacts remain to be filled in.

## Hackathon evidence checklist

- [ ] Use Tirion during project implementation and capture that in the demo.
- [ ] Connect this public repo to SonarQube Cloud and pass the main-branch quality gate.
- [ ] Run the worker unattended for at least six hours and retain the actual `runs/` logs.
- [ ] Demonstrate stopping and restarting mid-work; show that completed steps are not repeated.
- [ ] Record a demo of three minutes or less and complete the sponsor feedback form.

See [`docs/USAGE.md`](docs/USAGE.md) for the pull-the-plug demo sequence and [`demo/OVERVIEW.md`](demo/OVERVIEW.md) for the presentation outline.
