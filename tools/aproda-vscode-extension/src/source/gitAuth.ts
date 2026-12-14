import { run } from "../process";

// For a private repository GitHub answers "not signed in" and "signed in, but no access" identically
// ("Repository not found"), so both are treated as one actionable case: sign in with an account that
// can read the repository.
const authFailurePatterns: readonly RegExp[] = [
    /repository not found/i,
    /authentication failed/i,
    /could not read username/i,
    /terminal prompts disabled/i,
    /invalid username or password/i,
    /requested url returned error: 40[13]/i,
    /\bHTTP 40[13]\b/i
];

export function isGitAuthFailure(output: string): boolean {
    return authFailurePatterns.some((pattern) => pattern.test(output));
}

export class GitAuthenticationError extends Error {
    readonly isGitAuthentication = true;

    constructor(message: string, readonly repository: string) {
        super(message);
        this.name = "GitAuthenticationError";
    }
}

// Duck-typed on purpose: an instanceof check breaks when tests load the module twice through mocks.
export function isGitAuthenticationError(error: unknown): error is GitAuthenticationError {
    return typeof error === "object" && error !== null && (error as { isGitAuthentication?: unknown }).isGitAuthentication === true;
}

export type RepositoryAccess = "reachable" | "authentication" | "unreachable";

export interface RepositoryAccessResult {
    readonly access: RepositoryAccess;
    readonly detail: string;
}

export async function checkRepositoryAccess(repository: string): Promise<RepositoryAccessResult> {
    try {
        const result = await run("git", ["ls-remote", repository, "HEAD"], { env: { GIT_TERMINAL_PROMPT: "0" } });
        if (result.code === 0) {
            return { access: "reachable", detail: "" };
        }
        const detail = (result.stderr.trim() || result.stdout.trim());
        return { access: isGitAuthFailure(detail) ? "authentication" : "unreachable", detail };
    } catch (error) {
        return { access: "unreachable", detail: error instanceof Error ? error.message : String(error) };
    }
}

export function describeRepositoryAccess(name: string, url: string, result: RepositoryAccessResult): string {
    if (result.access === "reachable") {
        return `${name}: reachable (${url}).`;
    }
    if (result.access === "authentication") {
        return `WARNING: ${name}: no access (${url}). Either no GitHub credential is stored, or the signed-in account cannot read the repository. Run "git credential-manager github login" with your Aproda GitHub account; if that account is already used, ask for organization access.`;
    }
    return `WARNING: ${name}: not reachable (${url}): ${result.detail}`;
}
