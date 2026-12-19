# Source layout

- `agents.mjs` defines the two Omega specialists and their sequential, checkpointed workflow.
- `repo-snapshot.mjs` collects a bounded, read-only view of repository text while excluding environment files and generated/dependency directories.
- `persistence.mjs` provides atomic JSON state/checkpoint writes and append-only JSONL activity logs.
- `shift.mjs` owns the six-hour scheduler, restart/resume behavior, morning report, and Tirion handoff generation.

Tests cover snapshot filtering and persistence helpers under `../test/`.