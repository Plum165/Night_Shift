# Project Context and Continuity Note

This document records the project intent and important boundaries so a future contributor or assistant can resume work without confusing this repository with Omega itself or with the teammate's League project.

## The combined goal

The user wants to make progress on two related goals at once:

1. Build a credible entry for the Night Shift hackathon: a small overnight agent crew built with Tirion and run on Omega, with durable checkpoints, an honest activity log, and a useful morning handoff.
2. Make the project useful to a teammate working on a separate League of Legends scouting and draft-analysis repository by providing an optional agent for summarizing bounded analysis results.

The League analyst is an adjacent, optional workflow; it does not turn the teammate's data pipeline into part of this repository. Do not assume the two repositories share code or data.

## Which repository is this?

The current checkout is `NightShift`, a Node.js project using `@future-agi/omega-core`, `@future-agi/omega-sdk`, and `@future-agi/omega-memory`. It is the hackathon project, not the upstream `future-agi/omega` framework repository. Use this project's npm scripts and Node.js requirements; the earlier Omega upstream quickstart and its pnpm prerequisite are not the setup for this checkout.

The separate League project described by the user concerns League of Legends macro scouting and draft management. Its supplied project summary describes a GRID-based data pipeline with feed loading and validation, historical draft reconstruction, source-action comparison, game-validity checks, preliminary winner validation, and bounded sample checks. Those pipeline files and licensed feeds are not part of this NightShift checkout.

## Current NightShift design

- The main workflow uses a Repository Auditor and a Documentation Drift Reviewer on a bounded, read-only repository snapshot. It checkpoints workflow progress and produces a morning report and a Tirion handoff; it does not edit or merge repository files.
- The optional League Data Analyst accepts a small, validated JSON summary from the external League pipeline. It is a one-shot, read-only Omega run and does not use the resumable night-shift checkpoints.
- The League input/output contract and data-safety rules are documented in [`LEAGUE_ANALYSIS.md`](LEAGUE_ANALYSIS.md). Keep licensed GRID feeds, copied metadata, derived data, summaries, and reports outside this repository. Do not make the NightShift agent read raw feed files.
- The current starter generates a Tirion handoff but does not invoke Tirion automatically. Human review remains necessary; no change is automatically committed, pushed, or merged.

## Hackathon requirements to keep in view

The user-provided brief describes the WeMakeDevs Night Shift hackathon, sponsored by Sonar and Future AGI, running December 17–23, 2026, with submissions closing December 23 at 11:59 PM IST. The stated qualification requirements are:

- Build the project with Tirion and connect the public GitHub repository to SonarQube Cloud, with the main-branch quality gate passing.
- Run Omega agents unattended for at least six hours and retain genuine, timestamped run logs.
- Demonstrate stopping the process mid-job and restarting it with completed work resumed from checkpoints rather than repeated.
- Submit a demo video of at most three minutes showing the tools and pull-the-plug test, plus the sponsor feedback form.

The README explicitly says this repository is a starter and that the six-hour run, SonarQube result, Tirion build/demo evidence, and final video remain to be produced. Treat these as pending until actual evidence is available; never fabricate logs, test outcomes, or sponsor-tool usage. A particularly strong integration would have Omega route proposed code changes through Tirion and require SonarQube checks before a human-approved merge, but that is not what the current starter does.

## Continuation guidance

- Start with the root [`README.md`](../README.md), then consult [`USAGE.md`](USAGE.md) for running/restarting a shift and [`LEAGUE_ANALYSIS.md`](LEAGUE_ANALYSIS.md) for the League summary workflow.
- Keep the NightShift application and the teammate's League pipeline separate. Work with approved, bounded summary data only, and keep paths and outputs external as required by the League guide.
- Verify current code and actual run evidence before describing features or hackathon criteria as complete. Do not request or set an API key unless the user asks to run a live model workflow.
- Never store model credentials in committed files or run logs.