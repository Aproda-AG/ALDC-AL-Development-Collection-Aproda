/**
 * agentToolNames — checks the AL tool entries of an agent's `tools:` frontmatter
 * (Aproda E-010 Wave B, X-61). Pure functions so the extension test suite can
 * exercise them without running the whole validator.
 *
 * - `ms-dynamics-smb.al/<name>` must be a `toolReferenceName` of the AL extension
 *   (`validation.alToolReferenceNames`); `al_getdiagnostics` is the internal tool
 *   name, the reference name is `al_get_diagnostics`.
 * - `al-mcp/<name>` must be a tool of the AL MCP server (`validation.alMcpToolNames`);
 *   `al-mcp/*` is accepted (Q-26).
 * - An unqualified `al_*` entry is ambiguous (VS Code AL extension vs. al-mcp).
 * - `al-mcp` with different casing silently resolves to zero tools (the two extension
 *   publishers are covered by rule agentToolCasing, so they are not reported twice).
 */

const KNOWN_PREFIXES = ["ms-dynamics-smb.al", "al-mcp", "aprodaag.aproda-aldc"];

function parseToolsFrontmatter(text) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!fm) return [];
  const line = /^tools:\s*\[([^\]]*)\]/m.exec(fm[1]);
  if (!line) return [];
  return line[1]
    .split(",")
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);
}

function checkAgentToolNames(entries, lists = {}) {
  const alNames = Array.isArray(lists.alToolReferenceNames) ? lists.alToolReferenceNames : null;
  const mcpNames = Array.isArray(lists.alMcpToolNames) ? lists.alMcpToolNames : null;
  const findings = [];

  for (const entry of entries) {
    if (/^al_/.test(entry)) {
      findings.push(`"${entry}" is unqualified — write "al-mcp/${entry}" or "ms-dynamics-smb.al/${entry}"`);
      continue;
    }
    const slash = entry.indexOf("/");
    if (slash < 0) continue;
    const prefix = entry.slice(0, slash);
    const name = entry.slice(slash + 1);

    const known = KNOWN_PREFIXES.find((p) => p.toLowerCase() === prefix.toLowerCase());
    if (!known) continue;
    if (known !== prefix) {
      // Publisher casing of the two extensions is rule agentToolCasing's job; only al-mcp is checked here.
      if (known === "al-mcp") {
        findings.push(`"${entry}" — prefix casing must be "${known}" exactly, or the tool silently fails to resolve`);
      }
      continue;
    }

    if (known === "ms-dynamics-smb.al") {
      if (name === "al_getdiagnostics") {
        findings.push(`"${entry}" is the internal tool name — the reference name is "ms-dynamics-smb.al/al_get_diagnostics"`);
      } else if (alNames && name !== "*" && !alNames.includes(name)) {
        findings.push(`"${entry}" is not a tool of the AL extension (validation.alToolReferenceNames)`);
      }
    } else if (known === "al-mcp") {
      if (mcpNames && name !== "*" && !mcpNames.includes(name)) {
        findings.push(`"${entry}" is not a tool of the al-mcp server (validation.alMcpToolNames)`);
      }
    }
  }
  return findings;
}

module.exports = { parseToolsFrontmatter, checkAgentToolNames, KNOWN_PREFIXES };
