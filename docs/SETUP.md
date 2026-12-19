# Setup

## Requirements

- Node.js `22.18.0` or later (required by Omega `1.5.0`).
- npm, installed with Node.js.
- An API key for the model configured in `OMEGA_MODEL`; the sample `.env.example` uses OpenAI.
- Tirion installed if you want to review the generated handoff and propose a change.

## Install

```powershell
npm install
Copy-Item .env.example .env
```

Set the model provider credentials in `.env`. The `.env` file is ignored by Git. Do not paste credentials into source files, run logs, or public issue reports.

## Configure SonarQube Cloud

Import the public GitHub repository into SonarQube Cloud. In GitHub repository settings, configure:

- Variable `SONAR_PROJECT_KEY`.
- Variable `SONAR_ORGANIZATION`.
- Secret `SONAR_TOKEN`.

The Sonar scan waits for the quality gate. Its job is skipped until `SONAR_PROJECT_KEY` is present; set all three values before relying on the scan or requiring its status for merges.

## Validate locally

```powershell
npm run check
npm test
```

The repository tests run without a model key. The live Omega workflow requires the selected model credentials.
