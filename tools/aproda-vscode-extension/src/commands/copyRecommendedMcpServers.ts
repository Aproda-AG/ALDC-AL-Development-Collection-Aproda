import * as vscode from "vscode";

// A complete Copilot Global ~/.copilot/mcp-config.json document. If the file already lists other
// servers, merge these three entries into its existing "mcpServers" object instead of replacing
// the file. GitHub MCP is built into Copilot and needs no entry.
const RECOMMENDED_MCP_CONFIG = JSON.stringify(
    {
        mcpServers: {
            ado: {
                type: "http",
                url: "https://mcp.dev.azure.com/alphasol",
                tools: ["*"]
            },
            context7: {
                type: "http",
                url: "https://mcp.context7.com/mcp",
                tools: ["*"]
            },
            "microsoft-learn": {
                type: "http",
                url: "https://learn.microsoft.com/api/mcp",
                tools: ["*"]
            }
        }
    },
    null,
    4
);

export async function copyRecommendedMcpServers(): Promise<void> {
    await vscode.env.clipboard.writeText(RECOMMENDED_MCP_CONFIG);
    void vscode.window.showInformationMessage(
        "Recommended MCP configuration copied. Paste it into ~/.copilot/mcp-config.json (Copilot Global); if the file already lists servers, merge the entries into its \"mcpServers\" object."
    );
}
