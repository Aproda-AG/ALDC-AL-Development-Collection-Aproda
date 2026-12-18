# ALDC Skills Catalog

## What are Skills?

Skills are composable knowledge modules in markdown format that agents load on demand based on task context. They encapsulate domain-specific patterns, workflows, and best practices.

Skills follow the GitHub Copilot Agent Skills structure (`skills/{skill-name}/SKILL.md`). Copilot auto-loads skills based on their `description` frontmatter — agents no longer need `@file` references.

## Required Skills (MUST exist)

| Skill | Domain | Loaded by |
|-------|--------|-----------|
| [skill-api](skill-api/SKILL.md) | API design, OData/REST, versioning | architect, developer |
| [skill-copilot](skill-copilot/SKILL.md) | Copilot capability lifecycle | architect, developer |
| [skill-debug](skill-debug/SKILL.md) | Debugging, profiling, root cause | developer |
| [skill-performance](skill-performance/SKILL.md) | Performance patterns, triage | architect, developer |
| [skill-events](skill-events/SKILL.md) | Event subscriber/publisher patterns | architect, developer |
| [skill-permissions](skill-permissions/SKILL.md) | Permission sets, security | developer |
| [skill-testing](skill-testing/SKILL.md) | Test strategy, Given/When/Then | conductor, developer |

## Recommended Skills (SHOULD exist)

| Skill | Domain | Loaded by |
|-------|--------|-----------|
| [skill-migrate](skill-migrate/SKILL.md) | Version migration, breaking changes | developer |
| [skill-pages](skill-pages/SKILL.md) | Page types, UX patterns | developer |
| [skill-translate](skill-translate/SKILL.md) | XLF, multi-language | developer |
| [skill-estimation](skill-estimation/SKILL.md) | Project estimation, SWOT | presales |
| [skill-manifest](skill-manifest/SKILL.md) | Extension handoff manifest for CIRCE/DELFOS at pipeline end | conductor (final phase) |

## BC Agents Pack Skills (4)

For building Business Central agents (Agent SDK / Designer), not the extension itself:

| Skill | Domain | Loaded by |
|-------|--------|-----------|
| [skill-agent-toolkit](skill-agent-toolkit/SKILL.md) | Agent SDK/Designer architecture, interfaces (`IAgentFactory`, `IAgentMetadata`, `IAgentTaskExecution`), naming conventions | al-agent-builder, architect |
| [skill-agent-task-patterns](skill-agent-task-patterns/SKILL.md) | Agent Task Builder, task lifecycle, 8 SDK integration patterns | al-agent-builder, architect |
| [skill-agent-instructions](skill-agent-instructions/SKILL.md) | Authoring/reviewing agent instructions (Responsibilities-Guidelines-Instructions framework); also the `/skill-agent-instructions` workflow (replaces `al-agent.instructions` + `al-agent.build-instructions`) | al-agent-builder; user (slash command) |
| [skill-contribution-assistant](skill-contribution-assistant/SKILL.md) | Guides contributors designing/polishing/submitting new community skills for the AL Copilot Skill Collection | any (meta) |

## Aproda Layer Skills 🟦 (9)

The `.aproda.` fork customization on top of ALDC Core. See [`../readme.aproda.md`](../readme.aproda.md) + [`../decisions.aproda.md`](../decisions.aproda.md). **Adding/removing one of these is itself an ALDC-layer extension** — see [skill-aproda-aldc](skill-aproda-aldc/SKILL.md) → Step 2.5 before you touch this table.

| Skill | Domain | Loaded by |
|-------|--------|-----------|
| [skill-aproda-aldc](skill-aproda-aldc/SKILL.md) | Explain/extend the Aproda ALDC layer itself; entry to `site-profile.aproda.md` | any (meta) |
| [skill-aproda-aldc-release](skill-aproda-aldc-release/SKILL.md) | Prepare/release the Aproda layer or VS Code extension (fork-maintainer only) | fork maintainer only |
| [skill-aproda-deploy-run-verify](skill-aproda-deploy-run-verify/SKILL.md) | OnPrem Deploy-Run-Verify Cycle (build→deploy→run→review) | developer, conductor |
| [skill-aproda-ado](skill-aproda-ado/SKILL.md) | ADO work-item conventions, `req_name` derivation, controlled `az` CLI ops | conductor, architect, triage |
| [skill-aproda-fkh](skill-aproda-fkh/SKILL.md) | Fkh transport/target resolution for OnPrem BC containers | skill-aproda-deploy-run-verify |
| [skill-aproda-al-mcp](skill-aproda-al-mcp/SKILL.md) | Level-1 AL MCP access (`altool launchmcpserver`): target selection (`aldc.local.json`), starter, tool tiers — E-010 phase 2 | al-developer |
| [skill-aproda-bc-data-access](skill-aproda-bc-data-access/SKILL.md) | Live data of a customer's BC SaaS environment for support/RCA: browser sign-in, session-lived read-only helper app, table queries — E-012, D-55 | al-triage; any agent via description |
| [skill-aproda-al-source](skill-aproda-al-source/SKILL.md) | Source code of dependency objects (Base App etc.) via `bclsp_goToDefinition` or the AL language server (`al/previewDocument`); never unzip `.app` — D-58 | any agent via description |
| [skill-aproda-al-doc-update](skill-aproda-al-doc-update/SKILL.md) | **Workflow** — refresh per-module technical reference (EN) + de-CH handbook at the delivery boundary (D-14) | user: `/skill-aproda-al-doc-update`; al-developer, al-conductor |

## Workflow Skills (10)

Human-invoked workflows, run as slash commands (`/skill-al-spec-create`). They replaced the former `prompts/*.prompt.md` files (E-009, D-57): prompt files are not loaded by Copilot-harness sessions. Every workflow skill sets `disable-model-invocation: true` — agents never load them on their own — and starts with a **Required tools** check where it depends on specific tools.

| Skill | Replaces | When to use |
|-------|----------|-------------|
| [skill-al-spec-create](skill-al-spec-create/SKILL.md) | `al-spec.create` | Detailed technical specification (`{req_name}.spec.md`) before implementation |
| [skill-al-build](skill-al-build/SKILL.md) | `al-build` | Build, package, deploy |
| [skill-al-pr-prepare](skill-al-pr-prepare/SKILL.md) | `al-pr-prepare` | Delivery boundary: module docs, PR draft, ADO actions, close requirement |
| [skill-al-memory-create](skill-al-memory-create/SKILL.md) | `al-memory.create` | Generate/update `memory.md` |
| [skill-al-context-create](skill-al-context-create/SKILL.md) | `al-context.create` | Generate `context.md` for AI assistants |
| [skill-al-initialize](skill-al-initialize/SKILL.md) | `al-initialize` | Environment and workspace setup |
| [skill-al-agent-create](skill-al-agent-create/SKILL.md) | `al-agent.create` | BC Agents Pack: create a coded BC agent (Agent SDK) |
| [skill-al-agent-task](skill-al-agent-task/SKILL.md) | `al-agent.task` | BC Agents Pack: Agent SDK task integration code |
| [skill-al-agent-test](skill-al-agent-test/SKILL.md) | `al-agent.test` | BC Agents Pack: test codeunits for Agent SDK integrations |
| [skill-aproda-al-doc-update](skill-aproda-al-doc-update/SKILL.md) 🟦 | `al-doc-update.aproda` | Module docs refresh (also listed above) |

`al-agent.instructions` / `al-agent.build-instructions` (identical) were merged into [skill-agent-instructions](skill-agent-instructions/SKILL.md).


## Creating New Skills

1. Create folder `skills/skill-{domain}/`
2. Copy `docs/templates/skill-template.md` to `skills/skill-{domain}/SKILL.md`
3. Fill in all sections (including frontmatter with `name` and `description`)
4. Keep under 500 lines (context window optimization)
5. **Update the catalogs** — add the skill to this file (`skills/index.md`) and to `.github/copilot-instructions.md` → Skills table (mark 🟦 if it's an Aproda `skill-aproda-*` addition). See [skill-aproda-aldc](skill-aproda-aldc/SKILL.md) → Step 2.5 for the full list of catalogs that must stay in sync — this step has been missed repeatedly in practice and is not optional.
6. Submit PR (required skills need RFC approval)
