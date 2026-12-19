# Acknowledgements

## Libraries and frameworks

| Name | Source | Usage |
| --- | --- | --- |
| Omega Core | [Future AGI Omega](https://github.com/future-agi/omega) | Agent workflow, durable checkpoints, and orchestration (`@future-agi/omega-core`) |
| Omega SDK | [Future AGI Omega](https://github.com/future-agi/omega) | Installed as part of the Omega starter dependency set (`@future-agi/omega-sdk`) |
| Omega Memory | [Future AGI Omega](https://github.com/future-agi/omega) | Installed for the team's planned cross-run memory extension (`@future-agi/omega-memory`); not currently used by the workflow |

## Services

| Service | Source | Usage |
| --- | --- | --- |
| Model provider | Configured through Omega's supported providers | Runs the two review agents; the selected provider may bill usage |
| SonarQube Cloud | [SonarSource](https://sonarcloud.io/) | Code analysis and quality-gate validation when configured by the team |

Tirion is the planned human-reviewed coding-agent handoff; the starter writes a prompt file but does not invoke Tirion automatically. Add any further tools or services that the team uses directly.

## Datasets

None.
