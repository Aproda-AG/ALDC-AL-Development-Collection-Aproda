// S-3.4: `#aldcConfiguration` returns the `local` block, equal to the shared fixtures' expected.json
// (tests/fixtures/al-target/case-*), through the registered tool.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { createVscodeMock, withVscode, runTests, projectFolder, noCancellation } = require("./al-mcp-helpers");

const fixturesRoot = path.join(__dirname, "..", "..", "..", "tests", "fixtures", "al-target");
const localFields = ["name", "server", "serverInstance", "port", "portSource", "tenant", "environmentType", "authentication", "dependencyPublishingOption"];

async function readConfiguration(workspaceFolders, options = {}) {
    const mock = createVscodeMock({ workspaceFolders, configuration: options.configuration });
    return withVscode(mock, async (load) => {
        const context = { subscriptions: [] };
        const register = load("agent/readAldcConfigurationTool").registerReadAldcConfigurationTool;
        if (options.isStartRequested) {
            register(context, options.isStartRequested);
        } else {
            register(context);
        }
        const tool = mock.state.registeredTools.get("aprodaAldc_readConfiguration");
        const result = await tool.invoke({ input: {} }, noCancellation);
        return JSON.parse(result.content[0].value);
    });
}

// The fixture folders sit inside the fork's own repository, so each case is copied out and gets its own .git.
// The shared aldc.yaml marker starts with a `//` comment, which is not valid YAML; the TypeScript tool parses
// aldc.yaml (the PowerShell library does not), so the copy carries a valid marker with the same meaning.
function copyFixture(scratch, name, target = name) {
    const repo = path.join(scratch, target);
    fs.cpSync(path.join(fixturesRoot, name), repo, { recursive: true });
    fs.mkdirSync(path.join(repo, ".git"));
    const marker = path.join(repo, ".github", "aldc.yaml");
    if (fs.existsSync(marker)) {
        fs.writeFileSync(marker, 'toolkitRoot: "."\n');
    }
    return repo;
}

const tests = {
    async "S-3.4 local block equals expected.json for every shared fixture case"(scratch) {
        const cases = fs.readdirSync(fixturesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name.startsWith("case-")).map((entry) => entry.name);
        assert.ok(cases.length >= 10, `expected at least 10 fixture cases, found ${cases.length}`);
        for (const name of cases) {
            const expected = JSON.parse(fs.readFileSync(path.join(fixturesRoot, name, "expected.json"), "utf8"));
            // The fixture folders sit inside the fork's own repository: copy out and give the copy its own .git.
            const repo = copyFixture(scratch, name);
            fs.rmSync(path.join(repo, "expected.json"));

            const output = await readConfiguration([projectFolder(repo)]);
            if (expected.state === "noToolkit") {
                assert.strictEqual(output.state, "notInstalled", `${name}: without aldc.yaml the tool reports notInstalled`);
                assert.strictEqual(output.local, undefined, `${name}: no local block without a configured repository`);
                console.log(`  tool PASS ${name} (noToolkit -> notInstalled, no local block)`);
                continue;
            }
            assert.strictEqual(output.state, "configured", name);
            const local = output.local;
            assert.strictEqual(local.state, expected.state, `${name}: state`);
            assert.deepStrictEqual(local.issues.map((issue) => issue.code), expected.issues, `${name}: issue codes`);
            for (const issue of local.issues) {
                assert.ok(issue.message.includes("launch.json"), `${name}: ${issue.code} message`);
            }

            if (expected.resolvedLaunch === null) {
                assert.strictEqual(local.resolvedLaunch, undefined, `${name}: no resolvedLaunch`);
                assert.strictEqual(local.targetBundle, undefined, `${name}: no targetBundle`);
            } else {
                assert.deepStrictEqual(Object.keys(local.resolvedLaunch), localFields, `${name}: the documented subset`);
                for (const field of localFields) {
                    assert.strictEqual(local.resolvedLaunch[field], expected.resolvedLaunch[field], `${name}: resolvedLaunch.${field}`);
                }
                if (expected.issues.length === 0) {
                    const bundle = {
                        serverUrl: `${expected.resolvedLaunch.scheme}://${expected.resolvedLaunch.host}`,
                        serverInstance: expected.resolvedLaunch.serverInstance,
                        port: expected.resolvedLaunch.port,
                        authentication: expected.resolvedLaunch.authentication,
                        tenant: expected.resolvedLaunch.tenant
                    };
                    assert.deepStrictEqual(local.targetBundle, bundle, `${name}: targetBundle`);
                } else {
                    assert.strictEqual(local.targetBundle, undefined, `${name}: targetBundle only without blocking issues`);
                }
            }
            if (expected.state === "configured" || expected.state === "absent") {
                assert.strictEqual(local.reason, null, `${name}: reason is null`);
            } else {
                assert.ok(local.reason, `${name}: ${expected.state} carries a reason`);
            }
            assert.ok(!/"(credentialKey|password|username|secret|token)"\s*:/i.test(JSON.stringify(output)), `${name}: no credential field anywhere`);
            console.log(`  tool PASS ${name} (${local.state}${local.issues.length ? `, ${local.issues.map((issue) => issue.code).join(",")}` : ""})`);
        }
    },

    async "local block sits next to the aldc.yaml fields and extends the guidance"(scratch) {
        const repo = copyFixture(scratch, "case-configured-windows", "guidance");
        const output = await readConfiguration([projectFolder(repo)]);
        assert.strictEqual(output.toolkitRoot, ".");
        assert.strictEqual(output.local.path, path.join(repo, ".github", "aldc.local.json"));
        assert.deepStrictEqual(output.local.target, { launchProject: "Base", launchConfig: output.local.target.launchConfig });
        assert.ok(output.guidance.includes("`local` is a selection only, not an environment acknowledgement."));
        assert.ok(output.guidance.includes("Pass `targetBundle` unchanged to every `al_publish`/`al_run_tests` call."));
        assert.ok(output.guidance.includes("bcquality"), "existing guidance kept");
    },

    async "S-4c.10 local.alMcp carries the start mode in every local state and the guidance names auto/manual"(scratch) {
        const cases = fs.readdirSync(fixturesRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name.startsWith("case-")).map((entry) => entry.name);
        // Unknown values and an unset setting map to auto (config.ts); there is no `off` mode (DEC-1 revised 2026-12-10).
        const modes = [["auto", "auto"], ["manual", "manual"], ["off", "auto"], [undefined, "auto"]];
        const seenStates = new Set();
        for (const name of cases) {
            const expected = JSON.parse(fs.readFileSync(path.join(fixturesRoot, name, "expected.json"), "utf8"));
            for (const [setting, startMode] of modes) {
                const repo = copyFixture(scratch, name, `${name}-mode-${setting ?? "unset"}`);
                const configuration = setting === undefined ? {} : { "aprodaAldc.alMcp.start": setting };
                const output = await readConfiguration([projectFolder(repo)], { configuration });
                if (expected.state === "noToolkit") {
                    assert.strictEqual(output.local, undefined, `${name}: no local block without a configured repository`);
                    continue;
                }
                seenStates.add(output.local.state);
                assert.deepStrictEqual(output.local.alMcp, { startMode, startRequested: false }, `${name} / ${setting}`);
            }
        }
        assert.ok(seenStates.has("configured") && seenStates.has("absent"), `alMcp checked in configured and absent, saw ${[...seenStates]}`);

        const repo = copyFixture(scratch, "case-configured-windows", "start-requested");
        const requested = await readConfiguration([projectFolder(repo)], { configuration: { "aprodaAldc.alMcp.start": "manual" }, isStartRequested: () => true });
        assert.deepStrictEqual(requested.local.alMcp, { startMode: "manual", startRequested: true }, "manual start request is reported");

        const guidance = requested.guidance;
        for (const phrase of [
            "`local.alMcp.startMode`: `auto` ->",
            "call `aprodaag.aproda-aldc/startAlMcp` once per session",
            "`manual` -> never start it and never ask",
            "use `al-mcp` tools only if they are visible",
            "if `al-mcp` tools are absent (for example disabled in VS Code), use the DRV engine",
            "The DRV loop (build -> package cache -> publish -> tests) always runs through the engine.",
            "Never ask the user about `al-mcp`; always report the route.",
            "Missing `alMcp` (older extension) -> treat as `manual`."
        ]) {
            assert.ok(guidance.includes(phrase), `guidance contains: ${phrase}`);
        }
        assert.ok(!guidance.includes("`off`"), "no `off` mode in the guidance");
        assert.ok(!/ask (the user )?(whether|if|before) .*al-mcp/i.test(guidance), "no instruction to ask about al-mcp");
        assert.ok(!/"(isRunning|running)"\s*:/.test(JSON.stringify(requested.local.alMcp)), "no running-state claim");
    }
};

runTests(tests);
