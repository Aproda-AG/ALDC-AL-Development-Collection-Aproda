import * as vscode from "vscode";

export { isValidBranchName } from "./setup/branchName";

export type SourceMode = "managed" | "localFork";
export type Channel = "release" | "edge" | "pinned" | "branch";

const section = "aprodaAldc";

export const globalSettingKeys = [
    "devRoot",
    "bcquality.path",
    "bcquality.setEnvInWorkspace",
    "bcquality.autoFixWorkspacePath",
    "bcquality.autoReconcile",
    "external.mount",
    "gettingStartedUrl",
    "source.mode",
    "source.forkPath",
    "source.repositoryUrl",
    "channel",
    "pinnedVersion",
    "branchName",
    "pwshPath",
    "alMcp.start",
    "startupCheck.enabled",
    "startupCheck.intervalHours",
    "extensionUpdate.enabled"
] as const;

export function devRoot(): string {
    return vscode.workspace.getConfiguration(section).get<string>("devRoot", "").trim();
}

export function bcqualityPath(): string {
    return vscode.workspace.getConfiguration(section).get<string>("bcquality.path", "").trim();
}

export function setBcqualityEnvInWorkspace(): boolean {
    return vscode.workspace.getConfiguration(section).get<boolean>("bcquality.setEnvInWorkspace", true);
}

// "autoFixWorkspacePath" is deprecated (kept only so existing user settings do not silently change meaning):
// honour it as a fallback when the new key was never explicitly set.
export function autoReconcileBcquality(): boolean {
    const configuration = vscode.workspace.getConfiguration(section);
    if (!hasConfiguredValue("bcquality.autoReconcile") && hasConfiguredValue("bcquality.autoFixWorkspacePath")) {
        return configuration.get<boolean>("bcquality.autoFixWorkspacePath", true);
    }
    return configuration.get<boolean>("bcquality.autoReconcile", true);
}

export type ExternalMount = "virtual" | "junction" | "none";

export function externalMount(): ExternalMount {
    const value = vscode.workspace.getConfiguration(section).get<string>("external.mount", "virtual");
    return value === "junction" || value === "none" ? value : "virtual";
}

export function gettingStartedUrl(): string {
    return vscode.workspace.getConfiguration(section).get<string>("gettingStartedUrl", "").trim();
}

export function sourceMode(): SourceMode {
    return vscode.workspace.getConfiguration(section).get<SourceMode>("source.mode", "managed");
}

export function forkPath(): string {
    return vscode.workspace.getConfiguration(section).get<string>("source.forkPath", "").trim();
}

export function repositoryUrl(): string {
    return vscode.workspace.getConfiguration(section).get<string>("source.repositoryUrl", "").trim();
}

export function channel(): Channel {
    return vscode.workspace.getConfiguration(section).get<Channel>("channel", "release");
}

export function pinnedVersion(): string {
    return vscode.workspace.getConfiguration(section).get<string>("pinnedVersion", "").trim();
}

export function branchName(): string {
    return vscode.workspace.getConfiguration(section).get<string>("branchName", "").trim();
}

export function pwshPath(): string {
    return vscode.workspace.getConfiguration(section).get<string>("pwshPath", "pwsh").trim() || "pwsh";
}

export type AlMcpStartMode = "auto" | "manual";

export function alMcpStartMode(): AlMcpStartMode {
    return vscode.workspace.getConfiguration(section).get<string>("alMcp.start", "auto") === "manual" ? "manual" : "auto";
}

export function startupChecksEnabled(): boolean {
    return vscode.workspace.getConfiguration(section).get<boolean>("startupCheck.enabled", true);
}

export function startupCheckIntervalHours(): number {
    return vscode.workspace.getConfiguration(section).get<number>("startupCheck.intervalHours", 24);
}

export function extensionUpdateChecksEnabled(): boolean {
    return vscode.workspace.getConfiguration(section).get<boolean>("extensionUpdate.enabled", true);
}

export function hasConfiguredValue(key: string): boolean {
    const value = vscode.workspace.getConfiguration(section).inspect(key);
    return value?.globalValue !== undefined || value?.workspaceValue !== undefined || value?.workspaceFolderValue !== undefined;
}

export function updateGlobal<T>(key: string, value: T): Thenable<void> {
    return vscode.workspace.getConfiguration(section).update(key, value, vscode.ConfigurationTarget.Global);
}

export async function resetGlobalSettings(): Promise<void> {
    const configuration = vscode.workspace.getConfiguration(section);
    await Promise.all(globalSettingKeys.map((key) => configuration.update(key, undefined, vscode.ConfigurationTarget.Global)));
}
