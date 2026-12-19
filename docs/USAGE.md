# Usage Guide

## Run a shift

From the repository root, start the default six-hour shift:

```powershell
npm run shift -- --duration-hours 6 --interval-minutes 30
```

To inspect a different local checkout, pass its path:

```powershell
npm run shift -- --duration-hours 6 --interval-minutes 30 --repo C:\path\to\repository
```

For a quick single-cycle check (not hackathon run evidence):

```powershell
npm run shift -- --once
```

The default model is `openai:gpt-4o-mini`; set its API key in `.env`. Change `OMEGA_MODEL` and supply the matching provider key to use another supported model.

For the optional League summary analysis command, use an external pipeline summary and output location; see [`LEAGUE_ANALYSIS.md`](LEAGUE_ANALYSIS.md). It is isolated from the resumable shift so League-derived inputs and reports are not stored under `runs/`.

## Pull-the-plug test

1. Start a shift and wait until the JSONL log records a workflow checkpoint.
2. Stop the process with `Ctrl+C` while a workflow is active.
3. Rerun the same command before its saved end time.
4. Confirm the log reports a resume, the saved checkpoint is reused, and already completed workflow steps are not repeated.
5. Keep the actual log and checkpoint files under `runs/` as demo evidence. Do not create or edit logs to simulate a successful run.

Shift metadata is stored in `runs/active-shift.json`; per-shift activity is appended to `runs/<shift-id>.jsonl`. Checkpoints, morning reports, and `*-tirion-handoff.md` prompts are also written under `runs/`.

## Review with Tirion

The Omega agents are read-only. Review the report and cited repository files first, then open the generated Tirion handoff in Tirion and ask it to propose the smallest justified fix. Review the diff, run `npm run check` and `npm test`, and confirm SonarQube Cloud passes before merging. The starter does not invoke Tirion or merge changes automatically.

## Demo checklist

- Show the project being built with Tirion and the Omega agents working.
- Show timestamped logs and the two-agent handover.
- Stop the process mid-run and restart it to demonstrate checkpoint resume.
- Show the passing SonarQube Cloud quality gate.
- Keep the final video to three minutes or less.
