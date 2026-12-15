import * as fs from "fs/promises";
import * as path from "path";
import * as vscode from "vscode";
import { channel, forkPath, pinnedVersion, branchName, repositoryUrl, sourceMode } from "../config";
import { expectedLocalForkBranch } from "../setup/branchName";
import { Logger } from "../log";
import { run } from "../process";
import { offerGitSignIn } from "./authenticate";
import { GitAuthenticationError, isGitAuthFailure } from "./gitAuth";
import { isTagOnReleaseBranch, latestTrustedLayerTag, releaseBranchRef } from "./releaseTags";

export interface SourceStatus {
    readonly mode: "managed" | "localFork";
    readonly path: string;
    readonly reference?: string;
    readonly message: string;
}

export class LayerSource {
    private readonly cachePath: string;

    constructor(private readonly context: vscode.ExtensionContext, private readonly logger: Logger) {
        this.cachePath = path.join(context.globalStorageUri.fsPath, "layer-cache", "fork");
    }

    // Exposed so diagnostics report the path actually in use instead of rebuilding it from the same parts.
    get managedCachePath(): string {
        return this.cachePath;
    }

    async ensure(): Promise<SourceStatus> {
        if (sourceMode() === "localFork") {
            return this.ensureLocalFork();
        }

        return this.ensureManagedCache();
    }

    async repair(): Promise<void> {
        if (sourceMode() === "localFork") {
            throw new Error("Repair Toolkit Cache is available only in managed source mode.");
        }

        this.logger.info(`Removing managed toolkit cache: ${this.cachePath}`);
        await fs.rm(this.cachePath, { recursive: true, force: true });
        await this.ensureManagedCache();
    }

    async clearCache(): Promise<void> {
        this.logger.info(`Removing managed toolkit cache: ${this.cachePath}`);
        await fs.rm(this.cachePath, { recursive: true, force: true });
    }

    async describe(): Promise<SourceStatus> {
        if (sourceMode() === "localFork") {
            return this.ensureLocalFork(false);
        }

        const exists = await pathExists(path.join(this.cachePath, ".git"));
        return {
            mode: "managed",
            path: this.cachePath,
            message: exists ? "Managed toolkit cache is available." : "Managed toolkit cache has not been created yet."
        };
    }

    private async ensureManagedCache(): Promise<SourceStatus> {
        const repository = repositoryUrl();
        if (!repository) {
            throw new Error("The managed toolkit repository URL is not configured.");
        }

        await fs.mkdir(path.dirname(this.cachePath), { recursive: true });
        if (!await pathExists(path.join(this.cachePath, ".git"))) {
            await this.cloneManagedCache(repository);
        } else if (await this.isPartialClone(this.cachePath)) {
            // Partial clones (--filter=blob:none) lazy-fetch blobs during checkout; that
            // on-demand fetch is unreliable on networks that mangle Git's smart-HTTP
            // negotiation (proxies, TLS inspection). Self-heal transparently: no developer
            // should have to diagnose or hand-edit Git config for this.
            this.logger.info("Managed toolkit cache is a partial clone; rebuilding as a full clone to avoid unreliable lazy blob fetches.");
            await fs.rm(this.cachePath, { recursive: true, force: true });
            await this.cloneManagedCache(repository);
        }

        const fetch = await this.git(["fetch", "--tags", "--prune"], this.cachePath, true);
        if (fetch.code !== 0) {
            const output = fetch.stderr.trim() || fetch.stdout.trim();
            if (isGitAuthFailure(output)) {
                offerGitSignIn(repository, "Aproda ALDC cannot read the toolkit repository. Sign in to GitHub with an account that has access, then retry.", this.logger);
                throw new GitAuthenticationError("Updating the toolkit cache requires GitHub sign-in with access to the toolkit repository.", repository);
            }
            throw new Error("Git command failed: git fetch --tags --prune");
        }
        const reference = await this.resolveReference(this.cachePath);
        await this.git(["checkout", "--detach", reference], this.cachePath, false);
        await this.git(["reset", "--hard", reference], this.cachePath, false);
        await this.git(["clean", "-xfd"], this.cachePath, false);
        this.logger.info(`Managed toolkit cache is ready at ${this.cachePath} (${reference}).`);

        return {
            mode: "managed",
            path: this.cachePath,
            reference,
            message: "Managed toolkit cache is ready."
        };
    }

    private async cloneManagedCache(repository: string): Promise<void> {
        this.logger.info("Creating managed toolkit cache using stored Git credentials.");
        // Full clone (no --filter=blob:none): a partial clone must lazy-fetch blobs during
        // checkout, and that on-demand fetch is unreliable on networks that mangle Git's
        // smart-HTTP negotiation (proxies, TLS inspection) - see the promisor-remote fetch
        // failures this caused. A full clone costs more time/disk once, but every later
        // checkout/reset is fully local and cannot fail on the network.
        const initialClone = await run("git", ["clone", "--no-checkout", repository, this.cachePath], {
            env: { GIT_TERMINAL_PROMPT: "0" }
        });
        if (initialClone.code === 0) {
            this.logger.info("Managed toolkit cache clone completed without interactive authentication.");
            return;
        }

        this.logger.info(initialClone.stderr.trim() || initialClone.stdout.trim());
        const terminal = vscode.window.createTerminal({ name: "Aproda ALDC: Authenticate Toolkit Source" });
        const command = [
            `$ErrorActionPreference = 'Stop'`,
            `Remove-Item -LiteralPath ${psQuote(this.cachePath)} -Recurse -Force -ErrorAction SilentlyContinue`,
            `New-Item -ItemType Directory -Force -Path ${psQuote(path.dirname(this.cachePath))} | Out-Null`,
            `git clone --no-checkout ${psQuote(repository)} ${psQuote(this.cachePath)}`
        ].join("; ");

        this.logger.info("Opening a terminal for the initial managed-cache clone.");
        terminal.show(true);
        terminal.sendText(`pwsh -NoProfile -Command ${psQuote(command)}`, true);
        const selection = await vscode.window.showInformationMessage(
            "Git credentials were not available for the managed toolkit cache. Complete authentication in the Aproda ALDC terminal, then run Repair Toolkit Cache again.",
            "Show Log"
        );
        if (selection === "Show Log") {
            this.logger.show();
        }
        throw new Error("Managed toolkit cache clone requires Git authentication. Complete the terminal command, then run Repair Toolkit Cache again.");
    }

    private async ensureLocalFork(validate = true): Promise<SourceStatus> {
        const localPath = forkPath();
        if (!localPath) {
            throw new Error("Set Aproda ALDC: Source Fork Path before using localFork mode.");
        }
        if (!await pathExists(path.join(localPath, ".git"))) {
            throw new Error(`Local fork is not a Git repository: ${localPath}`);
        }
        if (!await pathExists(path.join(localPath, "tools", "aproda-sync", "Bootstrap-AprodaProject.ps1"))) {
            throw new Error(`Local fork does not contain the Aproda sync engine: ${localPath}`);
        }

        if (validate) {
            // Advisory only -- never await these. An awaited notification stalls the whole command
            // until it is dismissed, and one parked in the notification bell never resolves at all.
            const status = await this.git(["status", "--porcelain"], localPath, true);
            if (status.stdout.trim()) {
                void vscode.window.showWarningMessage("The local Aproda fork has uncommitted changes.", "Show Log").then((selection) => {
                    if (selection === "Show Log") {
                        this.logger.show();
                    }
                });
            }
            const branch = await this.git(["branch", "--show-current"], localPath, true);
            const expected = expectedLocalForkBranch(channel(), branchName());
            if (branch.stdout.trim() !== expected) {
                void vscode.window.showWarningMessage(`The local Aproda fork is on "${branch.stdout.trim() || "detached HEAD"}", not "${expected}".`);
            }
            const behind = await this.git(["rev-list", "--count", "HEAD..@{upstream}"], localPath, true);
            if (behind.code === 0 && Number(behind.stdout.trim()) > 0) {
                void vscode.window.showWarningMessage(`The local Aproda fork is ${behind.stdout.trim()} commit(s) behind its upstream.`);
            }
        }

        return { mode: "localFork", path: localPath, message: "Local fork is ready." };
    }

    private async isPartialClone(cwd: string): Promise<boolean> {
        const result = await this.git(["config", "--get", "remote.origin.promisor"], cwd, true);
        return result.stdout.trim() === "true";
    }

    private async resolveReference(cwd: string): Promise<string> {
        if (channel() === "edge") {
            return "origin/aproda";
        }
        if (channel() === "branch") {
            const branch = branchName();
            if (!branch) {
                throw new Error("Set Aproda ALDC: Branch Name before using the branch channel.");
            }
            return `origin/${branch}`;
        }
        if (channel() === "pinned") {
            const version = pinnedVersion();
            if (!version) {
                throw new Error("Set Aproda ALDC: Pinned Version before using the pinned channel.");
            }
            const pinned = `v${version}`;
            if (!await isTagOnReleaseBranch(cwd, pinned)) {
                throw new Error(`Pinned toolkit version ${pinned} is not a release on ${releaseBranchRef} (missing tag, or its commit is not on the release branch).`);
            }
            return pinned;
        }

        const tags = await this.git(["tag", "--list", "v*_aproda.*"], cwd, false);
        const latest = await latestTrustedLayerTag(cwd, tags.stdout.trim().split(/\r?\n/).filter(Boolean), this.logger);
        if (!latest) {
            throw new Error(`No Aproda toolkit release tag on ${releaseBranchRef} was found in the managed cache.`);
        }
        return latest;
    }

    private async git(args: readonly string[], cwd: string, allowFailure: boolean): Promise<{ code: number; stdout: string; stderr: string }> {
        this.logger.info(`git ${args.join(" ")} (${cwd})`);
        const result = await run("git", [...args], { cwd, env: { GIT_TERMINAL_PROMPT: "0" } });
        if (result.code !== 0 && !allowFailure) {
            this.logger.error(result.stderr || result.stdout);
            throw new Error(`Git command failed: git ${args.join(" ")}`);
        }
        if (result.stdout.trim()) {
            this.logger.info(result.stdout.trim());
        }
        if (result.stderr.trim()) {
            this.logger.info(result.stderr.trim());
        }
        return result;
    }
}

function psQuote(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
}

async function pathExists(candidate: string): Promise<boolean> {
    try {
        await fs.access(candidate);
        return true;
    } catch {
        return false;
    }
}
