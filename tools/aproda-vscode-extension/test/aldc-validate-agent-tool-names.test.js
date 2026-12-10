const assert = require("assert");
const { parseToolsFrontmatter, checkAgentToolNames } = require("../../aldc-validate/agentToolNames");

const lists = {
    alToolReferenceNames: ["al_build", "al_get_diagnostics", "al_publish", "al_symbolsearch"],
    alMcpToolNames: ["al_build", "al_compile", "al_getdiagnostics", "al_publish", "al_run_tests"],
};

// [description, entry, expected finding count]
const cases = [
    ["S-4c.1 valid AL extension name", "ms-dynamics-smb.al/al_build", 0],
    ["S-4c.1 internal name al_getdiagnostics", "ms-dynamics-smb.al/al_getdiagnostics", 1],
    ["S-4c.1 unknown AL extension name", "ms-dynamics-smb.al/al_foo", 1],
    ["S-4c.1 AL publisher casing left to agentToolCasing", "MS-Dynamics-SMB.al/al_build", 0],
    ["al-mcp prefix casing", "AL-MCP/al_build", 1],
    ["S-4c.11 unqualified al_build", "al_build", 1],
    ["S-4c.11 valid al-mcp name", "al-mcp/al_compile", 0],
    ["S-4c.11 al_getdiagnostics is valid on al-mcp", "al-mcp/al_getdiagnostics", 0],
    ["S-4c.11 unknown al-mcp name", "al-mcp/al_foo", 1],
    ["S-4c.11 al-mcp wildcard accepted (Q-26)", "al-mcp/*", 0],
    ["S-4c.11 extension tool", "aprodaag.aproda-aldc/startAlMcp", 0],
    ["S-4c.11 extension casing left to agentToolCasing", "AprodaAG.Aproda-ALDC/startAlMcp", 0],
    ["unrelated tool untouched", "SShadowSdk.al-lsp-for-agents/bclsp_hover", 0],
    ["plain built-in untouched", "execute", 0],
];

for (const [description, entry, expected] of cases) {
    const findings = checkAgentToolNames([entry], lists);
    assert.strictEqual(findings.length, expected, `${description}: ${JSON.stringify(findings)}`);
}

// S-4c.12: without name lists only list-independent findings remain, no crash.
assert.deepStrictEqual(checkAgentToolNames(["ms-dynamics-smb.al/al_foo", "al-mcp/al_foo"], {}), []);
assert.strictEqual(checkAgentToolNames(["al_build", "ms-dynamics-smb.al/al_getdiagnostics"], {}).length, 2);
assert.deepStrictEqual(checkAgentToolNames(["al-mcp/al_foo"], { alMcpToolNames: "not-a-list" }), []);

const agent = [
    "---",
    "description: 'x'",
    "tools: [execute, 'al-symbols-mcp/*', al-mcp/al_build, \"aprodaag.aproda-aldc/startAlMcp\"]",
    "---",
    "tools: [ignored, outside frontmatter]",
].join("\r\n");
assert.deepStrictEqual(parseToolsFrontmatter(agent), ["execute", "al-symbols-mcp/*", "al-mcp/al_build", "aprodaag.aproda-aldc/startAlMcp"]);
assert.deepStrictEqual(parseToolsFrontmatter("no frontmatter"), []);

console.log(`All ${cases.length + 5} agentToolNames case(s) passed.`);
