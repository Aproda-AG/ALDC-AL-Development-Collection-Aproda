const assert = require("assert");
const Module = require("module");

const vscodeMock = {};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    return request === "vscode" ? vscodeMock : originalLoad.call(this, request, parent, isMain);
};
const { buildMigrationConfirmation, describeInitResult } = require("../dist/commands/initProject");
const { parseMigrationPreflight, parseAppliedCount, parseDrvMigrationPreview, combineMigrationPreflight } = require("../dist/ps/bridge");
Module._load = originalLoad;

// Both literals are READ from the PowerShell that produces them, so a reworded message breaks this
// test instead of silently breaking the feature (the language-boundary approach from bridge-dryrun-count).
const fs = require("fs");
const migrateSource = fs.readFileSync(require("path").join(__dirname, "..", "..", "aproda-sync", "Migrate-AprodaProjectLayout.ps1"), "utf8");
const drvSource = fs.readFileSync(require("path").join(__dirname, "..", "..", "aproda-sync", "Migrate-AprodaDrvConfig.ps1"), "utf8");
const syncSource = fs.readFileSync(require("path").join(__dirname, "..", "..", "aproda-sync", "Sync-AprodaLayer.ps1"), "utf8");

function testParserMatchesTheRealCurrentLine() {
    const line = /Write-Host "(Init 5: project layout already current[^"]*)"/.exec(migrateSource);
    assert.ok(line, "expected the 'already current' line in Migrate-AprodaProjectLayout.ps1");
    const preflight = parseMigrationPreflight(`${line[1]}\nInit 5: dry-run -- no files were changed.\n`);
    assert.strictEqual(preflight.status, "current");
    assert.deepStrictEqual([...preflight.actions], []);
}

function testPendingCollectsMigratedOnly() {
    const stdout = [
        "Init 5: [migrated] Removed stale root aldc.yaml (superseded by .github/aldc.yaml).",
        "Init 5: [current]  No *.code-workspace file found.",
        "Init 5: [manual]   Root aldc.yaml is still present, but .github/aldc.yaml is missing.",
        "Init 5: dry-run -- no files were changed."
    ].join("\r\n");
    const preflight = parseMigrationPreflight(stdout);
    assert.strictEqual(preflight.status, "pending");
    assert.deepStrictEqual([...preflight.actions], ["Removed stale root aldc.yaml (superseded by .github/aldc.yaml)."]);
    assert.strictEqual(preflight.manual.length, 1, "manual notes are kept for the log");
    assert.ok(!preflight.actions.some((a) => a.includes("No *.code-workspace")), "[current] must not be reported as pending work");
}

// Measured on a real pre-migration project (straub-medical-ag-base, 2026-09-29): the preflight runs
// BEFORE the pull, and every [manual] case the script can emit is either "run a pull first" -- which
// this very run does -- or "left untouched". Blocking on them would be a false alarm.
function testManualAloneDoesNotInterrupt() {
    const stdout = [
        "Init 5: [manual]   Root aldc.yaml is still present, but .github/aldc.yaml is missing -- run a pull first.",
        "Init 5: dry-run -- no files were changed."
    ].join("\r\n");
    const preflight = parseMigrationPreflight(stdout);
    assert.strictEqual(preflight.status, "current", "a manual note alone must not stop the run");
    assert.strictEqual(preflight.manual.length, 1, "but it must still be reported");
    assert.strictEqual(buildMigrationConfirmation(preflight), undefined);
}

// An unrecognised output must never read as "nothing to migrate" -- that is the B-6 class.
function testUnrecognisedOutputIsUnknown() {
    assert.strictEqual(parseMigrationPreflight("").status, "unknown");
    assert.strictEqual(parseMigrationPreflight("some unrelated output\n").status, "unknown");
}

function testConfirmationOnlyInterruptsWhenItShould() {
    assert.strictEqual(buildMigrationConfirmation({ status: "current", actions: [], manual: [] }), undefined, "a routine update must not ask");

    const pending = buildMigrationConfirmation({ status: "pending", actions: ["Removed stale root aldc.yaml."], manual: [] });
    assert.ok(pending, "a pending migration must ask");
    assert.ok(/one-way/i.test(pending.message), "the user must be told it cannot be undone");
    assert.ok(pending.message.includes("Removed stale root aldc.yaml."), "the concrete action must be named, not just counted");

    const unknown = buildMigrationConfirmation({ status: "unknown", actions: [], manual: [] });
    assert.ok(unknown, "not knowing must ask");
    assert.ok(/could not determine/i.test(unknown.message));
    assert.notStrictEqual(unknown.message, pending.message, "uncertainty must not be dressed up as a known plan");
}

function testAppliedCountMatchesTheRealDoneLine() {
    const line = /Write-Host "(Done — \$copied file\(s\) copied \+ \$dualCount dual-variant[^"]*)"/.exec(syncSource);
    assert.ok(line, "expected the 'Done —' summary in Sync-AprodaLayer.ps1");
    const rendered = line[1].replace("$copied", "135").replace("$dualCount", "2").replace("($Direction)", "(pull)");
    assert.strictEqual(parseAppliedCount(rendered), 137, `failed to read the count from: ${rendered}`);
    assert.strictEqual(parseAppliedCount("no summary here"), undefined);
}

function testResultMessage() {
    assert.ok(describeInitResult(1, "the managed toolkit cache").includes("1 file "), "singular");
    assert.ok(describeInitResult(137, "the managed toolkit cache").includes("137 files"), "plural");
    // No count parsed: never invent a zero.
    assert.ok(!/\d/.test(describeInitResult(undefined, "the local fork at C:\\x")), "an unknown count must not be reported as a number");
}

// Init 6 (E-010 Wave C, W-15): the preview of the destructive Deploy-Run-Verify config removal.
const drvDryRun = [
    "Init 6: [untrack] deploy-run-verify.config.jsonc",
    "Init 6: [delete] deploy-run-verify.config.jsonc (tracked-clean)",
    "Init 6: [delete] Test App/testloop.config.jsonc (untracked; not recoverable from git)",
    "Init 6: [delete] other (1)/deploy-run-verify.config.jsonc (tracked-modified; not recoverable from git)",
    "Init 6: [untrack] .github/tools/aproda-sync/Start-Pull.ps1 (kept on disk)",
    "Init 6: [manual] .vscode/tasks.json still references Invoke-AprodaDeployRunVerify -- remove or adapt this task manually (not edited).",
    "Init 6: [syncMode] fkhSyncMode not applied: no valid AL target selection in aldc.local.json.",
    "Init 6: dry-run -- no files were changed."
].join("\r\n");

function testDrvPreviewFormatIsProducedByTheScript() {
    assert.ok(drvSource.includes('"Init 6: [$($entry.Tag)] $($entry.Text)"'), "the Init 6 line prefix moved in Migrate-AprodaDrvConfig.ps1");
    assert.ok(drvSource.includes("; not recoverable from git"), "the not-recoverable marker moved in Migrate-AprodaDrvConfig.ps1");
}

function testDrvPreviewParsesDeletesUntracksAndManual() {
    const preview = parseDrvMigrationPreview(drvDryRun);
    assert.strictEqual(preview.recognised, true);
    assert.deepStrictEqual(preview.deletes.map((d) => [d.path, d.gitClass, d.recoverable]), [
        ["deploy-run-verify.config.jsonc", "tracked-clean", true],
        ["Test App/testloop.config.jsonc", "untracked", false],
        ["other (1)/deploy-run-verify.config.jsonc", "tracked-modified", false]
    ]);
    assert.strictEqual(preview.untracks.length, 2);
    assert.strictEqual(preview.manual.length, 1);
    assert.strictEqual(preview.syncMode.length, 1);
    assert.strictEqual(parseDrvMigrationPreview("nothing here").recognised, false);
}

function testDrvWorkMakesThePreflightPendingAndTheDialogFlagsUnrecoverableFiles() {
    const layoutCurrent = { status: "current", actions: [], manual: [] };
    const preflight = combineMigrationPreflight(layoutCurrent, parseDrvMigrationPreview(drvDryRun));
    assert.strictEqual(preflight.status, "pending", "Init 6 deletions must interrupt even when the layout is current");
    const confirmation = buildMigrationConfirmation(preflight);
    assert.ok(confirmation, "a destructive Init 6 must ask");
    assert.ok(/2 of them cannot be restored from git/.test(confirmation.message), "the message counts the unrecoverable files");
    assert.ok(confirmation.detail.includes("delete deploy-run-verify.config.jsonc (tracked-clean)\n") || confirmation.detail.includes("delete deploy-run-verify.config.jsonc (tracked-clean)"));
    assert.ok(confirmation.detail.includes("delete Test App/testloop.config.jsonc (untracked) — NOT RECOVERABLE FROM GIT"));
    assert.ok(!/tracked-clean\) — NOT RECOVERABLE/.test(confirmation.detail), "a recoverable file must not be flagged");
    assert.ok(confirmation.detail.includes("untrack .github/tools/aproda-sync/Start-Pull.ps1"));
    assert.ok(confirmation.detail.includes("Manual follow-ups:") && confirmation.detail.includes(".vscode/tasks.json"), "tasks.json follow-ups are listed");
    assert.ok(!confirmation.actions.includes("Cancel"), "the modal dialog supplies Cancel itself");
}

function testDrvPreflightEdgeCases() {
    const layoutCurrent = { status: "current", actions: [], manual: [] };
    assert.strictEqual(combineMigrationPreflight(layoutCurrent, undefined), layoutCurrent, "a toolkit source without Init 6 changes nothing");
    const clean = parseDrvMigrationPreview("Init 6: [current] No retired Deploy-Run-Verify config file found.\nInit 6: dry-run -- no files were changed.\n");
    assert.strictEqual(combineMigrationPreflight(layoutCurrent, clean).status, "current");
    const manualOnly = parseDrvMigrationPreview("Init 6: [manual] .vscode/tasks.json still references x.\nInit 6: dry-run -- no files were changed.\n");
    assert.strictEqual(buildMigrationConfirmation(combineMigrationPreflight(layoutCurrent, manualOnly)), undefined, "a manual note alone must not stop the run");
    const failed = { recognised: false, deletes: [], untracks: [], manual: [], syncMode: [] };
    assert.strictEqual(combineMigrationPreflight(layoutCurrent, failed).status, "unknown", "an unreadable Init 6 preview must not read as nothing to do");
    const layoutPending = { status: "pending", actions: ["Removed stale root aldc.yaml."], manual: [] };
    const both = buildMigrationConfirmation(combineMigrationPreflight(layoutPending, parseDrvMigrationPreview(drvDryRun)));
    assert.ok(both.detail.includes("Removed stale root aldc.yaml."), "the layout actions stay visible next to Init 6");
    const layoutUnknown = { status: "unknown", actions: [], manual: [] };
    const hidden = buildMigrationConfirmation(combineMigrationPreflight(layoutUnknown, parseDrvMigrationPreview(drvDryRun)));
    assert.ok(/layout preview could not run/.test(hidden.message), "a failed layout preview must stay visible when Init 6 has work");
    assert.ok(/could not determine/.test(hidden.detail));
    const drvFailed = buildMigrationConfirmation(combineMigrationPreflight(layoutPending, failed));
    assert.ok(/Deploy-Run-Verify config preview could not run/.test(drvFailed.message), "a failed Init 6 preview must stay visible when the layout has work");
}
testParserMatchesTheRealCurrentLine();
testPendingCollectsMigratedOnly();
testManualAloneDoesNotInterrupt();
testUnrecognisedOutputIsUnknown();
testConfirmationOnlyInterruptsWhenItShould();
testAppliedCountMatchesTheRealDoneLine();
testResultMessage();
testDrvPreviewFormatIsProducedByTheScript();
testDrvPreviewParsesDeletesUntracksAndManual();
testDrvWorkMakesThePreflightPendingAndTheDialogFlagsUnrecoverableFiles();
testDrvPreflightEdgeCases();
console.log("Migration preflight and init result tests passed.");
