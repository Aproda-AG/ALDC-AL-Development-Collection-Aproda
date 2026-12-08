import * as vscode from "vscode";

// A fragment, not a whole-file document: many workstations already have other entries in their
// Copilot Global ~/.copilot/mcp-config.json, so pasting a full top-level document risks overwriting
// them. This pastes directly inside an existing "mcpServers": { ... } object instead.
const RECOMMENDED_MCP_SERVERS = `"microsoft-learn": {
    "type": "http",
    "url": "https://learn.microsoft.com/api/mcp",
    "tools": ["*"]
},
"context7": {
    "type": "http",
    "url": "https://mcp.context7.com/mcp",
    "tools": ["*"]
},
"ado": {
    "type": "http",
    "url": "https://mcp.dev.azure.com/alphasol",
    "tools": ["*"]
}`;

export async function copyRecommendedMcpServers(): Promise<void> {
    await vscode.env.clipboard.writeText(RECOMMENDED_MCP_SERVERS);
    void vscode.window.showInformationMessage(
        "Recommended MCP server entries copied. Paste them inside \"mcpServers\" in ~/.copilot/mcp-config.json (Copilot Global)."
    );
}
