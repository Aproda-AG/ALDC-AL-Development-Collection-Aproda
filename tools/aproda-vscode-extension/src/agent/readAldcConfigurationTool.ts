import * as fs from "fs";
import * as vscode from "vscode";
import YAML from "yaml";
import { resolveAldcRepository } from "../env/gitRoot";
import { resolveBcquality } from "../bcquality/resolve";
import { getLocalSelection, toLocalBlock } from "../alMcp/localSelection";
import { alMcpStartMode, externalMount } from "../config";
import { junctionPath, junctionState } from "../external/mountState";

const toolName = "aprodaAldc_readConfiguration";

// Spec §4.6 (X-65, Wave B): how agents treat level 1 by start mode. Level 1 is switched off with VS Code's native
// MCP server disable, which agents only see as absent tools (DEC-1 revised 2026-12-10, no `off` mode).
export const alMcpGuidance = "`local.alMcp.startMode`: `auto` -> use `al-mcp` for interactive single steps; if its tools are missing, call `aprodaag.aproda-aldc/startAlMcp` once per session, on failure use the DRV engine for the rest of the session; `manual` -> never start it and never ask; use `al-mcp` tools only if they are visible (the developer started the server), otherwise the DRV engine; if `al-mcp` tools are absent (for example disabled in VS Code), use the DRV engine. The DRV loop (build -> package cache -> publish -> tests) always runs through the engine. Never ask the user about `al-mcp`; always report the route. Missing `alMcp` (older extension) -> treat as `manual`.";

type ConfigurationRecord = Record<string, unknown>;

export function registerReadAldcConfigurationTool(context: vscode.ExtensionContext, isStartRequested: () => boolean = () => false): void {
    context.subscriptions.push(vscode.lm.registerTool(toolName, new ReadAldcConfigurationTool(isStartRequested)));
}

class ReadAldcConfigurationTool implements vscode.LanguageModelTool<Record<string, never>> {
    constructor(private readonly isStartRequested: () => boolean) { }

    async prepareInvocation(): Promise<vscode.PreparedToolInvocation> {
        return { invocationMessage: "Reading the ALDC configuration" };
    }

    async invoke(
        _options: vscode.LanguageModelToolInvocationOptions<Record<string, never>>,
        _token: vscode.CancellationToken
    ): Promise<vscode.LanguageModelToolResult> {
        const resolution = await resolveAldcRepository();
        if (resolution.state !== "configured") {
            return this.result(resolution);
        }

        try {
            const document = YAML.parse(fs.readFileSync(resolution.configurationPath, "utf8"));
            if (!isRecord(document)) {
                return this.result({
                    state: "invalidConfiguration",
                    repositoryRoot: resolution.repositoryRoot,
                    configurationPath: resolution.configurationPath,
                    message: "The file must contain a YAML mapping. Do not infer ALDC configuration values."
                });
            }

            const external = isRecord(document.external) ? document.external : undefined;
            const bcquality = external && isRecord(external.bcquality) ? external.bcquality : undefined;
            const plans = isRecord(document.plans) ? document.plans : undefined;
            const aproda = isRecord(document.aproda) ? document.aproda : undefined;
            const bcqualityResolution = await resolveBcquality(resolution);
            const mount = externalMount();
            // The virtual mount is only offered while the source is active (mount != none, not disabled) and verified.
            const mountActive = mount !== "none" && bcqualityResolution.enabled !== false && bcqualityResolution.verified;
            const diskPath = await junctionState(resolution.repositoryRoot) === "readable" ? junctionPath(resolution.repositoryRoot) : undefined;

            return this.result({
                state: "configured",
                repositoryRoot: resolution.repositoryRoot,
                configurationPath: resolution.configurationPath,
                toolkitRoot: stringValue(document.toolkitRoot),
                copilotEntrypoint: stringValue(document.copilotEntrypoint),
                plansRoot: plans ? stringValue(plans.root) : undefined,
                layerVersion: aproda ? stringValue(aproda.layerVersion) : undefined,
                // On the moving channels layerVersion is frozen and this is the identity of what was
                // actually delivered (D-50); without it the tool answers "what is installed" with the wrong field.
                appliedRef: aproda ? stringValue(aproda.appliedRef) : undefined,
                bcquality: bcquality ? {
                    enabled: bcquality.enabled,
                    home: stringValue(bcquality.home),
                    entryPoint: stringValue(bcquality.entryPoint),
                    url: stringValue(bcquality.url),
                    pinnedCommit: stringValue(bcquality.pinnedCommit),
                    pilotSkills: bcquality.pilotSkills,
                    resolvedHome: bcqualityResolution.root,
                    resolvedFrom: bcqualityResolution.resolvedFrom,
                    verified: bcqualityResolution.verified,
                    mounted: bcqualityResolution.candidates.some((candidate) => candidate.source === "workspaceFolder" && candidate.verdict === "verified"),
                    mount,
                    mountUri: mountActive ? "aldc-external:/bcquality/" : undefined,
                    diskPath
                } : undefined,
                // Never merged with aldc.yaml values: the git-ignored per-developer AL target selection.
                local: {
                    ...toLocalBlock(getLocalSelection(resolution.repositoryRoot)),
                    // No running state: there is no public VS Code API for it; the agent checks its own tool list.
                    alMcp: { startMode: alMcpStartMode(), startRequested: this.isStartRequested() }
                },
                guidance: "This is the authoritative configuration for the current ALDC repository. Use these values; do not guess missing values. For bcquality, `home` is only the static declared default: `resolvedHome`/`resolvedFrom`/`verified` come from the live resolver (user setting, mounted workspace folder, environment, devRoot, then this file) and are authoritative. `local` is a selection only, not an environment acknowledgement. `absent`, `invalid` or `stale` means: ask the user, never infer a target. Pass `targetBundle` unchanged to every `al_publish`/`al_run_tests` call. BCQuality access rule: (1) use the `#bcquality` tool (read/list) whenever it is available; (2) if it is missing or fails, read through a reachable mount: (a) `mountUri` -- `aldc-external:/bcquality/<path>` (one or three slashes after the scheme, never two); (b) the `resolvedHome` path; (c) `diskPath` / `.external/bcquality` (junction mode); (3) never block: if nothing is reachable, apply `external.bcquality.fallback` (skills-mode) and record the reason. " + alMcpGuidance
            });
        } catch (error) {
            return this.result({
                state: "invalidConfiguration",
                repositoryRoot: resolution.repositoryRoot,
                configurationPath: resolution.configurationPath,
                message: `Unable to parse aldc.yaml: ${error instanceof Error ? error.message : String(error)}`
            });
        }
    }

    private result(value: unknown): vscode.LanguageModelToolResult {
        return new vscode.LanguageModelToolResult([
            new vscode.LanguageModelTextPart(JSON.stringify(value, undefined, 2))
        ]);
    }
}

function isRecord(value: unknown): value is ConfigurationRecord {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
}
