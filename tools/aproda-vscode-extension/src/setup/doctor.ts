import * as vscode from "vscode";
import { collectAlMcpFindings } from "../alMcp/doctorChecks";
import { collectExternalFindings } from "../external/doctorChecks";
import { channel, forkPath, repositoryUrl, sourceMode } from "../config";
import { Logger } from "../log";
import { run } from "../process";
import { bcqualityRepositoryUrl } from "../bcquality/install";
import { checkRepositoryAccess, describeRepositoryAccess } from "../source/gitAuth";
import { LayerSource } from "../source/layerSource";

export async function runDoctor(context: vscode.ExtensionContext, logger: Logger, source: LayerSource): Promise<void> {
    logger.info("Starting environment diagnostics.");
    const checks: Array<[string, string]> = [
        ["Git", "git"],
        ["PowerShell", "pwsh"],
        ["Node.js", "node"]
    ];

    for (const [name, executable] of checks) {
        try {
            const result = await run(executable, ["--version"]);
            logger.info(`${name}: ${result.code === 0 ? result.stdout.trim() : result.stderr.trim()}`);
        } catch {
            logger.error(`${name}: not found on PATH.`);
        }
    }

    logger.info(`Source mode: ${sourceMode()}`);
    logger.info(`Repository URL: ${repositoryUrl()}`);
    if (sourceMode() === "localFork") {
        logger.info(`Local fork path: ${forkPath() || "not configured"}`);
    }
    logger.info(`Extension global storage: ${context.globalStorageUri.fsPath}`);
    logger.info(`Managed toolkit cache path: ${source.managedCachePath}`);
    logger.info(`Channel: ${channel()}`);

    try {
        const status = await source.describe();
        logger.info(`Toolkit source: ${status.message}`);
    } catch (error) {
        logger.error(`Toolkit source: ${asMessage(error)}`);
    }

    for (const [name, url] of [["Toolkit repository", repositoryUrl()], ["BCQuality repository", bcqualityRepositoryUrl]] as const) {
        if (url) {
            logger.info(describeRepositoryAccess(name, url, await checkRepositoryAccess(url)));
        }
    }
    const session = await Promise.resolve(vscode.authentication.getSession("github", ["repo"], { silent: true })).catch(() => undefined);
    logger.info(session
        ? `VS Code GitHub session (repo scope): ${session.account.label}`
        : "VS Code GitHub session (repo scope): none yet; it is requested on the first extension self-update.");

    for (const finding of collectAlMcpFindings()) {
        logger.info(finding.level === "warning" ? `WARNING: ${finding.message}` : finding.message);
    }

    for (const finding of await collectExternalFindings()) {
        logger.info(finding.level === "warning" ? `WARNING: ${finding.message}` : finding.message);
    }

    logger.show();
}

export function asMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
