// Git check-ref-format rules for a branch name; kept vscode-free so it is unit-testable from plain node.
export function isValidBranchName(value: string): boolean {
    const name = value.trim();
    if (!name || name === "@") {
        return false;
    }
    if (/[\s\x00-\x1f\x7f~^:?*[\\]/.test(name)) {
        return false;
    }
    if (name.includes("..") || name.includes("@{") || name.includes("//")) {
        return false;
    }
    if (name.startsWith("/") || name.endsWith("/") || name.startsWith("-") || name.endsWith(".")) {
        return false;
    }
    return name.split("/").every((component) => !component.startsWith(".") && !component.endsWith(".lock"));
}

// Branch a local fork is expected to be on: the configured branch for the branch channel, "aproda" otherwise.
export function expectedLocalForkBranch(channel: string, configuredBranch: string): string {
    const branch = configuredBranch.trim();
    return channel === "branch" && branch ? branch : "aproda";
}
