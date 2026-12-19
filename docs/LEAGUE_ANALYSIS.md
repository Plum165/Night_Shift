# League Summary Analysis

The optional League Data Analyst consumes a small JSON summary produced by a separate League pipeline. This NightShift repository does not include a GRID feed adapter or the League `ml/data` pipeline; the analyst never reads feed files directly.

## Data boundary

- Keep licensed GRID feeds, copied metadata, derived data, summaries, and analysis reports outside this repository, including `runs/`.
- Supply absolute paths to an existing external summary file and a new report file whose parent directory already exists. The command rejects paths inside the repository, summary files over 128 KiB, symlinked input/output files, and an output path that already exists.
- The League analysis runs once without the NightShift checkpoint/report pipeline. Its summary and model response are not written to local shift logs or checkpoints.
- The validated summary is sent to the model configured by `OMEGA_MODEL`. Only include information that may be shared with that provider; do not include credentials, personal data, feed records, or local paths.
- The agent is read-only and has no tools. Treat its conclusions as hypotheses for human review, not as validated scouting, draft, or winner predictions.

## Summary format

The JSON object must use `schemaVersion: 1`, an ISO 8601 `generatedAt`, and at least one named section. Only the fields shown below are accepted:

```json
{
  "schemaVersion": 1,
  "competition": "League of Legends",
  "generatedAt": "2026-12-19T10:00:00.000Z",
  "scope": "Synthetic example only; no real competition data.",
  "sections": {
    "boundedSampleCheck": {
      "status": "inconclusive",
      "summary": "Synthetic placeholder; no scouting conclusion.",
      "evidence": []
    }
  }
}
```

Allowed section names are `validation`, `draftReconstruction`, `sourceActionComparison`, `gameValidity`, `winnerValidation`, and `boundedSampleCheck`. Each section requires a `status` (`pass`, `warning`, `fail`, `inconclusive`, or `not_run`) and a non-empty `summary` of at most 4,000 characters; `evidence` is optional and may contain up to 10 strings, each at most 1,000 characters. Top-level `competition` is limited to 120 characters and `scope` to 1,000 characters. Unknown fields are rejected.

Use the fields to report pipeline results and limitations, not to embed raw feed records. Leave unavailable sections out rather than inventing results. The analyst cites the available JSON fields, notes missing validation and sample constraints, and distinguishes evidence from interpretation.

## Run the analysis

Configure the model and provider key in the ignored `.env`, then run from PowerShell with external absolute paths:

```powershell
npm run analyze:league -- --summary 'D:\league-data\pipeline-summary.json' --output 'D:\league-reports\analysis.md'
```

The output file is created only if it does not already exist. The command prints a success message without the local paths; any errors are reported without writing summary contents to `runs/`.