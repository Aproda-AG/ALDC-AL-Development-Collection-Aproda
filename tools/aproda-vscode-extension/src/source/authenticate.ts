import * as vscode from "vscode";
import { Logger } from "../log";

export function openGitAuthenticationTerminal(repository: string, logger: Logger): void {
    const terminal = vscode.window.createTerminal({ name: "Aproda ALDC: Sign In to GitHub" });
    // `github login` first: a re-run of ls-remote alone never re-prompts when Git already holds a credential
    // for an account without access (GitHub answers 404, not 401), so the user could never switch accounts.
    const command = [
        `Write-Host 'Sign in with your Aproda GitHub account (also when another account is already stored).'`,
        "git credential-manager github login",
        `git ls-remote --tags ${psQuote(repository)}`
    ].join("; ");
    terminal.show(true);
    terminal.sendText(`pwsh -NoProfile -Command ${psQuote(command)}`, true);
    logger.info("Opened an interactive terminal for GitHub authentication.");
}

// Advisory and never awaited by callers' error paths: a parked notification must not stall the command.
export function offerGitSignIn(repository: string, message: string, logger: Logger): void {
    void vscode.window.showWarningMessage(message, "Sign In", "Show Log").then((selection) => {
        if (selection === "Sign In") {
            openGitAuthenticationTerminal(repository, logger);
        }
        if (selection === "Show Log") {
            logger.show();
        }
    });
}

function psQuote(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
}