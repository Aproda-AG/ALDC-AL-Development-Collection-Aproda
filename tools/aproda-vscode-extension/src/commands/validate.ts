import * as fs from "fs/promises";
import * as path from "path";
import * as vscode from "vscode";
import { repositoryUrl, sourceMode } from "../config";
import { resolveTargetRepo } from "../env/gitRoot";
import { Logger } from "../log";
import { run } from "../process";
import { offerGitSignIn } from "../source/authenticate";
import { checkRepositoryAccess, describeRepositoryAccess } from "../source/gitAuth";

// npm has no .exe on Windows, and since Node 18.20 spawning a .cmd shim without a shell fails outright
// with EINVAL (CVE-2024-27980). Hence a shell -- safe here only because this string is a constant:
// nothing user-influenced is ever concatenated into it, and no argument array is passed alongside.
export const npmInstallCommand = "npm install --omit=dev --no-package-lock";

export async function validateInstallation(logger: Logger): Promise<void> {
    const repositoryRoot = await resolveTargetRepo();
    if (!repositoryRoot) {
        return;
    }
    const validatorRoot = path.join(repositoryRoot, ".github", "tools", "aldc-validate");
    const validator = path.join(validatorRoot, "index.js");
    if (!await pathExists(validator)) {
        void vscode.window.showErrorMessage("Aproda ALDC validator was not found. Apply the toolkit to this project first.");
        return;
    }
    // Updates of this project depend on reading the toolkit repository; check it alongside, without
    // holding back the validation result (E-013 G-4).
    void reportToolkitAccess(logger);

    try {
        const result = await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: "Validating Aproda ALDC installation" },
            async (progress) => {
                if (!await pathExists(path.join(validatorRoot, "node_modules", "js-yaml"))) {
                    progress.report({ message: "Installing validator dependencies" });
                    const install = await run(npmInstallCommand, [], { cwd: validatorRoot, shell: true });
                    logResult(logger, install.stdout, install.stderr);
                    if (install.code !== 0) {
                        throw new Error("Could not install ALDC validator dependencies.");
                    }
                }
                progress.report({ message: "Running validation" });
                // No --config: the validator resolves <toolkitRoot>/aldc.yaml itself (two-rung default).
                return run("node", [validator], { cwd: repositoryRoot });
            }
        );
        logResult(logger, result.stdout, result.stderr);
        await showResult(result, logger);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error(`ALDC validation failed to run: ${message}`);
        const selection = await vscode.window.showErrorMessage(`Aproda ALDC validation failed: ${message}`, "Show Log");
        if (selection === "Show Log") {
            logger.show();
        }
    }
}

async function showResult(result: { code: number; stdout: string; stderr: string }, logger: Logger): Promise<void> {
    const warnings = Number(/COMPLIANT \((\d+) warning\(s\)\)/.exec(result.stdout)?.[1] ?? 0);
    const message = result.code === 0
        ? warnings === 0 ? "Aproda ALDC installation is valid." : `Aproda ALDC installation is valid with ${warnings} warning${warnings === 1 ? "" : "s"}.`
        : "Aproda ALDC validation found errors.";
    const selection = result.code === 0
        ? await vscode.window.showInformationMessage(message, "Show Log")
        : await vscode.window.showWarningMessage(message, "Show Log");
    if (selection === "Show Log") {
        logger.show();
    }
}

function logResult(logger: Logger, stdout: string, stderr: string): void {
    for (const output of [stdout, stderr]) {
        if (output.trim()) {
            logger.info(output.trim());
        }
    }
}

async function reportToolkitAccess(logger: Logger): Promise<void> {
    try {
        const repository = repositoryUrl();
        if (sourceMode() !== "managed" || !repository) {
            return;
        }
        const result = await checkRepositoryAccess(repository);
        logger.info(describeRepositoryAccess("Toolkit repository", repository, result));
        if (result.access === "authentication") {
            offerGitSignIn(repository, "Aproda ALDC cannot read the toolkit repository, so this project will not receive updates. Sign in to GitHub with an account that has access.", logger);
        }
    } catch (error) {
        logger.error(`Toolkit repository access check failed: ${error instanceof Error ? error.message : String(error)}`);
    }
}

async function pathExists(candidate: string): Promise<boolean> {
    try {
        await fs.access(candidate);
        return true;
    } catch {
        return false;
    }
}