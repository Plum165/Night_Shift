---
sessionId: session-261219-132242-1ejx
---

# Requirements

### Goal
Turn the existing Night Shift Repo Health Crew starter into a verified hackathon submission, with responsibilities divided across the three-person team.

### In scope
- Confirm teammate identities and assign the proposed roles in `docs/TEAM.md`.
- Meet the Node.js `22.18.0+` requirement and configure local model credentials without committing secrets.
- Confirm the public repository has a README and open-source license, contains no committed secrets, and uses no employer code, data, or secrets.
- Verify the project code, agents, and SonarQube project were created during the official hackathon window (Dec 17, 12:01 AM IST through Dec 23, 11:59 PM IST); do not present recycled work or staged evidence as qualifying work.
- Validate the existing two-agent workflow, including a real stop/restart recovery demonstration.
- Use Tirion during project work, connect SonarQube Cloud, keep the event quality gate unchanged, and pass it on `main`.
- Capture an unattended six-hour run, its generated evidence, and a demo video of three minutes or less; complete the sponsor feedback form.

### Optional prizes
- Before submissions close, star Omega on GitHub for the HomeView draw and publish qualifying posts on both X and LinkedIn for the social-media prize; these are optional and separate from the core qualification checks.

### Intentionally unchanged
Keep the Repository Auditor and Documentation Drift Reviewer. They already perform complementary, bounded, read-only reviews and hand results to a human/Tirion rather than editing the repository themselves.

### Suggested commit message
`chore(hackathon): complete Night Shift qualification checklist`

# Technical Design

### Current implementation
`src/agents.mjs` defines a two-step Omega workflow: `repository-auditor` produces evidence-based findings, then `documentation-reviewer` checks documentation against the same snapshot and audit output. Both have no tools and are instructed not to edit files. `src/shift.mjs` creates timestamped JSONL activity logs, morning reports, and a Tirion handoff under `runs/`; `src/workflow-execution.mjs` resumes an existing Omega checkpoint. `README.md` documents `npm run check`, `npm test`, the smoke-run command, six-hour run, and interruption procedure. `docs/TEAM.md` has the three-person role split, with the two teammate identities still as placeholders.

### Decisions and execution approach
- Retain the current two-agent design; no agent redesign is needed for the repository-health chore.
- Assign the lead to Omega workflow and audit, teammate two to restart validation/run evidence, and teammate three to Tirion, SonarQube Cloud, and the demo; confirm names and contacts first.
- Use the existing checks (`npm run check`, `npm test`) and one-cycle smoke run before attempting a long run. A smoke run does not count as six-hour evidence.
- Upgrade the previously observed local Node `22.16.0` to the required `22.18.0+` before running `npm run doctor` or starting shifts.
- Treat agent findings as unverified. Only use Tirion for changes confirmed by a human, then verify the exact diff and SonarQube quality gate.

### Evidence and configuration
SonarQube setup is documented in `docs/SETUP.md` and `README.md`: configure `SONAR_PROJECT_KEY`, `SONAR_ORGANIZATION`, and `SONAR_TOKEN` in GitHub Actions settings. Keep model credentials in the ignored `.env`; retain actual run artifacts in `runs/` as required by the submission.

# Validation

### Acceptance checks
- `npm run doctor`, `npm run check`, and `npm test` pass on Node.js `22.18.0+`.
- The public repository has a README and open-source license (the current repo has an MIT `LICENSE`), and contains no committed secrets or employer code/data/secrets.
- The team verifies that the project code, agents, and SonarQube project were created during the official hackathon window; no recycled work or fabricated/staged evidence is presented.
- A single-cycle run produces its expected log/report/handoff; an interrupted multi-step run resumes from its saved checkpoint without replaying completed steps.
- Tirion use is visible in the project work/demo, and the unmodified SonarQube Cloud quality gate passes on the main branch.
- A genuine unattended run of at least six hours has readable timestamped evidence; the final demo is at most three minutes and shows the workflow, interruption/recovery, and required tools.
- The three contributors' details are complete in `docs/TEAM.md`, and the sponsor feedback form is submitted.

# Delivery Steps

### * Step 1: Finalize team ownership and runtime readiness
The three contributors and their responsibilities are confirmed, and the local environment meets the project's runtime requirements.

- Replace the two teammate placeholders in `docs/TEAM.md` with names and contacts; confirm the proposed role split with the team.
- Install Node.js `22.18.0` or later (the previously observed local version was `22.16.0`) and install dependencies with `npm install`.
- Configure the chosen model credentials in the ignored `.env`; do not commit secrets.
- Run `npm run doctor`, `npm run check`, and `npm test`.

###   Step 2: Verify the Omega shift and crash recovery
The existing agent workflow completes a smoke run and resumes correctly after an intentional interruption.

- Use `npm run shift -- --once` to confirm the auditor-to-documentation-reviewer handoff and generated files under `runs/`.
- Start a normal shift, interrupt it during work, and rerun the same command to verify checkpoint recovery through `src/shift.mjs` and `src/workflow-execution.mjs`.
- Inspect the timestamped log and morning report to confirm completed steps are not repeated and reported findings remain human-review items.
- Keep the smoke/recovery evidence distinct from the required six-hour run evidence.

###   Step 3: Complete Tirion and SonarQube qualification
The project has documented Tirion use and a passing, unmodified SonarQube Cloud quality gate on the main branch; the team has also verified project-creation timing.

- Have the assigned teammate use Tirion for any human-confirmed improvement and capture that work for the demo; do not make agents auto-edit the repo.
- Connect the public GitHub repository to a SonarQube Cloud project created during the official hackathon window, and configure `SONAR_PROJECT_KEY`, `SONAR_ORGANIZATION`, and `SONAR_TOKEN` as documented in `docs/SETUP.md`.
- Do not change or weaken the event quality gate; run the GitHub checks and resolve substantiated findings through Tirion, then verify the gate passes on `main`.

###   Step 4: Produce run evidence and submission demo
The team has the real six-hour evidence and all remaining submission materials ready.

- Run the worker unattended for at least six hours and retain the actual timestamped logs and reports in `runs/`.
- Record a demo of three minutes or less showing Tirion project work, the agents running, the interruption/restart recovery, and the morning handoff.
- Complete the sponsor feedback form and assemble the public repository, SonarQube Cloud link, run evidence, and demo for submission.
- If entering the optional prizes, star Omega and publish the required posts on both X and LinkedIn before the deadline.