import * as vscode from "vscode";
import { resolveTargetRepo } from "../env/gitRoot";
import { Logger } from "../log";
import { repositoryUrl } from "../config";
import { offerGitSignIn, openGitAuthenticationTerminal } from "../source/authenticate";
import { isGitAuthenticationError } from "../source/gitAuth";
import { LayerUpdateResult, VersionService } from "../version/service";

const lastCheckKeyPrefix = "lastLayerUpdateCheck";
const skipKey = "skippedLayerVersion";
const disabledKey = "layerUpdateChecksDisabled";
const signInHintKey = "lastGitSignInHint";
const signInHintIntervalMs = 24 * 60 * 60 * 1000;

export async function checkForLayerUpdates(context: vscode.ExtensionContext, logger: Logger, manual: boolean): Promise<void> {
    if (!manual && context.workspaceState.get<boolean>(disabledKey)) {
        return;
    }
    const repoRoot = await resolveTargetRepo();
    if (!repoRoot) {
        return;
    }
    const service = new VersionService(logger);
    try {
        const result = await service.check(repoRoot);
        if (manual) {
            await showManualResult(result, logger);
            return;
        }
        await showStartupResult(context, result);
    } catch (error) {
        logger.error(error instanceof Error ? error.message : String(error));
        if (manual) {
            void vscode.window.showErrorMessage("Aproda ALDC update check failed. Sign in to GitHub, then retry the check.", "Sign In / Retry", "Show Log").then((selection) => {
                if (selection === "Sign In / Retry") {
                    openGitAuthenticationTerminal(repositoryUrl(), logger);
                }
                if (selection === "Show Log") {
                    logger.show();
                }
            });
            return;
        }
        // The automatic check used to fail silently; against a private repository that means a machine
        // without a credential never hears about an update again (E-013 G-2). Network errors stay silent.
        if (isGitAuthenticationError(error) && shouldShowSignInHint(context, Date.now())) {
            await context.globalState.update(signInHintKey, Date.now());
            offerGitSignIn(error.repository, "Aproda ALDC cannot check for toolkit updates. Sign in to GitHub with an account that can read the toolkit repository.", logger);
        }
    }
}

// At most once a day: the startup check runs in every window, and a sign-in nag per window is noise.
export function shouldShowSignInHint(context: vscode.ExtensionContext, now: number): boolean {
    const last = context.globalState.get<number>(signInHintKey, 0);
    return now - last >= signInHintIntervalMs;
}

export function shouldRunStartupCheck(context: vscode.ExtensionContext, repoRoot: string, intervalHours: number): boolean {
    const lastCheck = context.globalState.get<number>(lastCheckKey(repoRoot), 0);
    return Date.now() - lastCheck >= intervalHours * 60 * 60 * 1000;
}

export async function markStartupCheckComplete(context: vscode.ExtensionContext, repoRoot: string): Promise<void> {
    await context.globalState.update(lastCheckKey(repoRoot), Date.now());
}

export async function resetUpdateCheckState(context: vscode.ExtensionContext): Promise<void> {
    // Keyed per repository (D-50 §3.5): checking project A must not suppress project B's own interval.
    const keys = context.globalState.keys();
    const perRepositoryKeys = keys.filter((key) => key.startsWith(`${lastCheckKeyPrefix}:`));
    await Promise.all([
        ...perRepositoryKeys.map((key) => context.globalState.update(key, undefined)),
        context.globalState.update(signInHintKey, undefined),
        context.workspaceState.update(skipKey, undefined),
        context.workspaceState.update(disabledKey, undefined)
    ]);
}

function lastCheckKey(repoRoot: string): string {
    return `${lastCheckKeyPrefix}:${repoRoot.toLocaleLowerCase()}`;
}

async function showManualResult(result: Awaited<ReturnType<VersionService["check"]>>, logger: Logger): Promise<void> {
    if (result.status === "outdated") {
        await showUpdateActions(result.message, logger);
        return;
    }
    const selection = await vscode.window.showInformationMessage(result.message, "Show Log");
    if (selection === "Show Log") {
        logger.show();
    }
}

export interface StartupPrompt {
    readonly kind: "install" | "apply" | "update";
    readonly message: string;
    readonly actions: readonly string[];
}

// Pure, so "which states speak up at startup" is testable without the window API. `unknown` must not
// stay silent: on a moving channel it is only resolvable by a user action, and silence there is
// indistinguishable from "up to date" (B-6 class). `unavailable`/`invalid`/`ahead` stay silent --
// they are transient or informational, and a popup before every window would be noise.
export function startupPrompt(result: LayerUpdateResult, skippedVersion: string | undefined): StartupPrompt | undefined {
    if (result.status === "notInstalled") {
        return { kind: "install", message: result.message, actions: ["Install", "Later", "Never for this project"] };
    }
    if (result.status === "unknown") {
        return { kind: "apply", message: result.message, actions: ["Apply Toolkit", "Later", "Never for this project"] };
    }
    if (result.status === "outdated" && skippedVersion !== result.available) {
        return { kind: "update", message: result.message, actions: ["Update", "Preview Changes", "Later", "Skip this version"] };
    }
    return undefined;
}

async function showStartupResult(context: vscode.ExtensionContext, result: LayerUpdateResult): Promise<void> {
    const prompt = startupPrompt(result, context.workspaceState.get<string>(skipKey));
    if (!prompt) {
        return;
    }
    const selection = await vscode.window.showInformationMessage(prompt.message, ...prompt.actions);
    if (selection === "Install" || selection === "Apply Toolkit" || selection === "Update") {
        void vscode.commands.executeCommand("aprodaAldc.initProject");
    }
    if (selection === "Preview Changes") {
        void vscode.commands.executeCommand("aprodaAldc.previewChanges");
    }
    if (selection === "Never for this project") {
        await context.workspaceState.update(disabledKey, true);
    }
    if (selection === "Skip this version" && result.available) {
        await context.workspaceState.update(skipKey, result.available);
    }
}

async function showUpdateActions(message: string, logger: Logger): Promise<void> {
    const selection = await vscode.window.showInformationMessage(message, "Update", "Preview Changes", "Show Log");
    if (selection === "Update") {
        void vscode.commands.executeCommand("aprodaAldc.initProject");
    }
    if (selection === "Preview Changes") {
        void vscode.commands.executeCommand("aprodaAldc.previewChanges");
    }
    if (selection === "Show Log") {
        logger.show();
    }
}
