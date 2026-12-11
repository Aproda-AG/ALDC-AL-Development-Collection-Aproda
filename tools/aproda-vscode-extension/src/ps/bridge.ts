import * as fs from "fs";
import * as path from "path";
import { pwshPath } from "../config";
import { Logger } from "../log";
import { run } from "../process";

export interface BootstrapResult {
    readonly changes?: number;
    readonly applied?: number;
}

export type MigrationStatus = "current" | "pending" | "unknown";

export interface DrvConfigDelete {
    readonly path: string;
    readonly gitClass: string;
    readonly recoverable: boolean;
}

// Init 6 (Migrate-AprodaDrvConfig.ps1 -WhatIf): the destructive removal of the retired Deploy-Run-Verify config.
export interface DrvMigrationPreview {
    readonly recognised: boolean;
    readonly deletes: readonly DrvConfigDelete[];
    readonly untracks: readonly string[];
    readonly manual: readonly string[];
    readonly syncMode: readonly string[];
}

export interface MigrationPreflight {
    readonly status: MigrationStatus;
    readonly actions: readonly string[];
    readonly manual: readonly string[];
    readonly drv?: DrvMigrationPreview;
    // Status of the Init 5 layout preview alone; `status` is the combined verdict once Init 6 is folded in.
    readonly layoutStatus?: MigrationStatus;
}

export async function runBootstrap(projectRoot: string, forkPath: string, preview: boolean, logger: Logger): Promise<BootstrapResult> {
    const syncDir = path.join(forkPath, "tools", "aproda-sync");
    const scriptPath = path.join(syncDir, "Bootstrap-AprodaProject.ps1");
    const command = [
        "[Console]::OutputEncoding=[Text.Encoding]::UTF8",
        `$env:APRODA_SYNC_SCRIPTDIR=${psQuote(syncDir)}`,
        `& ([ScriptBlock]::Create((Get-Content -LiteralPath ${psQuote(scriptPath)} -Raw))) -ProjectRoot ${psQuote(projectRoot)} -ForkPath ${psQuote(forkPath)}${preview ? " -WhatIf" : ""}`
    ].join("; ");

    logger.info(`Running ${preview ? "preview" : "initialization"} for ${projectRoot}.`);
    // Init 6 deletes files git cannot restore only on this path: the user confirmed the preview first (DEC-C13).
    const result = await run(pwshPath(), ["-NoProfile", "-NonInteractive", "-Command", command], { env: { PYTHONIOENCODING: "utf-8", APRODA_DRV_DELETE_UNRECOVERABLE: "1" } });
    if (result.stdout.trim()) {
        logger.info(result.stdout.trim());
    }
    if (result.stderr.trim()) {
        logger.info(result.stderr.trim());
    }
    if (result.code !== 0) {
        throw new Error(`PowerShell bootstrap failed with exit code ${result.code}.`);
    }
    const summary = /DRY-RUN complete — (\d+) change\(s\) would be applied\./.exec(result.stdout);
    return { changes: summary ? Number(summary[1]) : undefined, applied: parseAppliedCount(result.stdout) };
}

// The layout migration is the one part of an init that is one-way, so it is the only part worth
// interrupting for. Asking the migration itself keeps a single source of truth -- re-deriving
// "is a migration due?" in TypeScript would be a second enumeration drifting away from the first (B-43).
// Init 6 (the Deploy-Run-Verify config removal) is destructive too and is previewed the same way (E-010 Wave C, W-15).
export async function runMigrationPreflight(projectRoot: string, forkPath: string, logger: Logger): Promise<MigrationPreflight> {
    const syncDir = path.join(forkPath, "tools", "aproda-sync");
    const layout = await runLayoutPreflight(projectRoot, syncDir, logger);
    const drv = await runDrvPreview(projectRoot, syncDir, logger);
    return combineMigrationPreflight(layout, drv);
}

async function runPreviewScript(projectRoot: string, syncDir: string, scriptName: string): Promise<{ code: number | null; stdout: string; stderr: string }> {
    const scriptPath = path.join(syncDir, scriptName);
    const command = [
        "[Console]::OutputEncoding=[Text.Encoding]::UTF8",
        `$env:APRODA_SYNC_SCRIPTDIR=${psQuote(syncDir)}`,
        `& ([ScriptBlock]::Create((Get-Content -LiteralPath ${psQuote(scriptPath)} -Raw))) -ProjectRoot ${psQuote(projectRoot)} -WhatIf`
    ].join("; ");
    // Same flag as the confirmed run, so the preview lists exactly what Apply will delete.
    return run(pwshPath(), ["-NoProfile", "-NonInteractive", "-Command", command], { env: { PYTHONIOENCODING: "utf-8", APRODA_DRV_DELETE_UNRECOVERABLE: "1" } });
}

async function runLayoutPreflight(projectRoot: string, syncDir: string, logger: Logger): Promise<MigrationPreflight> {
    const result = await runPreviewScript(projectRoot, syncDir, "Migrate-AprodaProjectLayout.ps1");
    if (result.code !== 0) {
        logger.info(`Migration preflight could not run (exit code ${result.code}): ${result.stderr.trim() || result.stdout.trim()}`);
        return { status: "unknown", actions: [], manual: [] };
    }
    const preflight = parseMigrationPreflight(result.stdout);
    logger.info(`Migration preflight: ${preflight.status}${preflight.actions.length ? ` — ${preflight.actions.join("; ")}` : ""}`);
    for (const note of preflight.manual) {
        logger.info(`Migration preflight [manual]: ${note}`);
    }
    return preflight;
}

// `undefined`: the toolkit source predates Init 6, so nothing destructive of that kind will run either.
async function runDrvPreview(projectRoot: string, syncDir: string, logger: Logger): Promise<DrvMigrationPreview | undefined> {
    if (!fs.existsSync(path.join(syncDir, "Migrate-AprodaDrvConfig.ps1"))) {
        logger.info("Deploy-Run-Verify config preflight skipped: Migrate-AprodaDrvConfig.ps1 is not in this toolkit source.");
        return undefined;
    }
    const result = await runPreviewScript(projectRoot, syncDir, "Migrate-AprodaDrvConfig.ps1");
    if (result.code !== 0) {
        logger.info(`Deploy-Run-Verify config preflight could not run (exit code ${result.code}): ${result.stderr.trim() || result.stdout.trim()}`);
        return { recognised: false, deletes: [], untracks: [], manual: [], syncMode: [] };
    }
    const preview = parseDrvMigrationPreview(result.stdout);
    logger.info(`Deploy-Run-Verify config preflight: ${preview.deletes.length} delete(s), ${preview.untracks.length} untrack(s), ${preview.manual.length} manual.`);
    for (const note of preview.manual) {
        logger.info(`Deploy-Run-Verify config preflight [manual]: ${note}`);
    }
    return preview;
}

// Init 6 lines: `Init 6: [delete] <path> (<class>[; not recoverable from git])`, `[untrack] <path>[ (kept on disk)]`,
// `[manual] ...`, `[syncMode] ...`. Untracked and locally modified files cannot be restored from git (DEC-C13).
export function parseDrvMigrationPreview(stdout: string): DrvMigrationPreview {
    const deletes = [...stdout.matchAll(/^Init 6: \[delete\]\s+(.+?) \(([a-z-]+)(; not recoverable from git)?\)\s*$/gm)]
        .map((match): DrvConfigDelete => ({ path: match[1], gitClass: match[2], recoverable: !match[3] }));
    const untracks = [...stdout.matchAll(/^Init 6: \[untrack\]\s+(.+?)\s*$/gm)].map((match) => match[1]);
    const manual = [...stdout.matchAll(/^Init 6: \[manual\]\s+(.+?)\s*$/gm)].map((match) => match[1]);
    const syncMode = [...stdout.matchAll(/^Init 6: \[syncMode\]\s+(.+?)\s*$/gm)].map((match) => match[1]);
    return { recognised: /^Init 6: /m.test(stdout), deletes, untracks, manual, syncMode };
}

export function combineMigrationPreflight(layout: MigrationPreflight, drv: DrvMigrationPreview | undefined): MigrationPreflight {
    if (!drv) {
        return layout;
    }
    const layoutStatus = layout.status;
    if (!drv.recognised) {
        // A destructive step whose preview could not be read: never report "nothing to do".
        return { ...layout, status: layoutStatus === "pending" ? "pending" : "unknown", drv, layoutStatus };
    }
    if (drv.deletes.length > 0 || drv.untracks.length > 0) {
        return { ...layout, status: "pending", drv, layoutStatus };
    }
    return { ...layout, drv, layoutStatus };
}
// Only `[migrated]` may interrupt: those are the one-way writes. Every `[manual]` case the migration
// can emit is either "run a pull first" -- which is exactly what this run is about to do -- or "left
// untouched"; blocking on them would reintroduce the false alarm this confirmation replaced (B-44).
export function parseMigrationPreflight(stdout: string): MigrationPreflight {
    const actions = [...stdout.matchAll(/^Init 5: \[migrated\]\s+(.+?)\s*$/gm)].map((match) => match[1]);
    const manual = [...stdout.matchAll(/^Init 5: \[manual\]\s+(.+?)\s*$/gm)].map((match) => match[1]);
    if (actions.length > 0) {
        return { status: "pending", actions, manual };
    }
    if (manual.length > 0 || /^Init 5: project layout already current/m.test(stdout)) {
        return { status: "current", actions: [], manual };
    }
    // Neither shape recognised: the script changed, or it never got that far. Saying "current" here
    // would be a check reporting success without having determined anything (B-6).
    return { status: "unknown", actions: [], manual: [] };
}

export function parseAppliedCount(stdout: string): number | undefined {
    const summary = /Done — (\d+) file\(s\) copied \+ (\d+) dual-variant/.exec(stdout);
    return summary ? Number(summary[1]) + Number(summary[2]) : undefined;
}

function psQuote(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
}
