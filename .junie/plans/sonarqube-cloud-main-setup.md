---
sessionId: session-261219-152314-ub0s
---

# Requirements

### Goal
Connect the public NightShift GitHub repository to SonarQube Cloud and obtain a passing quality gate for `main`.

### Scope
- Import the existing public repository into SonarQube Cloud.
- Configure the repository-level GitHub variables `SONAR_PROJECT_KEY` and `SONAR_ORGANIZATION`, plus secret `SONAR_TOKEN`.
- Run the existing quality workflow and resolve failures until SonarQube Cloud reports the `main` branch gate as passing.
- Keep the token secret; never add it to `.env`, source, workflow files, or logs.

### Completion criteria
The GitHub `Quality checks` workflow has successful `tests` and `sonar` jobs for a push to `main`, and SonarQube Cloud shows a passing quality gate for that branch.

# Technical Design

### Existing integration
- `.github/workflows/quality.yml` runs on pushes to `main`, pull requests, and manual dispatch. The `tests` job runs `npm ci`, `npm run check`, and `npm test`; `sonar` depends on it.
- The Sonar job is skipped unless `vars.SONAR_PROJECT_KEY` is non-empty. It passes `vars.SONAR_PROJECT_KEY`, `vars.SONAR_ORGANIZATION`, and `secrets.SONAR_TOKEN` to `SonarSource/sonarqube-scan-action@v8.5.1`, with `sonar.qualitygate.wait=true` so the action waits for the gate result.
- `sonar-project.properties` sets sources to `src,scripts`, tests to `test`, test inclusions to `test/**/*.test.mjs`, and excludes `vendor/**`, `runs/**`, `node_modules/**`, and `src/frontend/**`.
- `README.md` and `docs/SETUP.md` document importing the public repository and adding those two variables and one secret in GitHub repository settings.

### Setup and troubleshooting approach
Import the correct public NightShift repository into SonarQube Cloud and confirm its analyzed main branch corresponds to GitHub `main`. Copy the exact project key and organization identifier from the SonarQube Cloud project settings into GitHub Actions repository variables; create a Sonar token with analysis permission and store it only as `SONAR_TOKEN` under repository Actions secrets. Then push a reviewed commit to `main` or use the workflow's manual dispatch. First ensure `tests` passes; if the scan is skipped, check the project-key variable, and if scanning fails, use the action log to correct configuration, token permissions, or reported code-quality issues, rerunning until the gate passes.

# Delivery Steps

### ✓ Step 1: Import NightShift into SonarQube Cloud
The SonarQube Cloud project is linked to the public NightShift GitHub repository and recognizes its `main` branch.

- Sign in to SonarQube Cloud and import the public GitHub repository.
- Confirm the imported repository and organization are the intended ones.
- Locate the project's exact project key and organization identifier for the GitHub Actions configuration.

### ✓ Step 2: Configure GitHub Actions credentials
The repository has the required Sonar project variables and protected analysis token available to the workflow.

- In GitHub repository settings, add Actions repository variable `SONAR_PROJECT_KEY` using the exact key shown by SonarQube Cloud.
- Add Actions repository variable `SONAR_ORGANIZATION` using the exact organization identifier shown by SonarQube Cloud.
- Add Actions repository secret `SONAR_TOKEN` with a SonarQube analysis token; do not commit or print its value.

### ✓ Step 3: Run the main-branch quality workflow
The `Quality checks` workflow completes its tests and performs a Sonar scan for `main`.

- Push a reviewed commit to `main`, or manually dispatch `Quality checks` from GitHub Actions.
- Verify the `tests` job passes its `npm ci`, `npm run check`, and `npm test` steps before expecting Sonar to run.
- Verify the `sonar` job runs rather than being skipped, then check the corresponding SonarQube Cloud analysis for the main-branch result.

### ✓ Step 4: Resolve failures and confirm the gate
SonarQube Cloud reports a passing quality gate on `main`, with the successful workflow run retained as evidence.

- If Sonar is skipped, verify `SONAR_PROJECT_KEY` is configured as a repository Actions variable and the workflow is running in the correct repository.
- If scanning fails, inspect the failing action step and validate project key, organization identifier, and token permissions without exposing the token.
- If the quality gate fails on findings, fix the reported issues, run `npm run check` and `npm test`, push the fix, and repeat until the gate passes.