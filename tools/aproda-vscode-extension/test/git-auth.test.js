// E-013 G-1/G-4/G-6: a missing or insufficient GitHub credential must be told apart from other git
// failures, because only the former has a fix the user can act on (sign in).
const assert = require("assert");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const Module = require("module");
const { isGitAuthFailure, isGitAuthenticationError, GitAuthenticationError, checkRepositoryAccess, describeRepositoryAccess } = require("../dist/source/gitAuth");

function testClassification() {
    const authFailures = [
        "remote: Repository not found.\nfatal: repository 'https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda.git/' not found",
        "fatal: could not read Username for 'https://github.com': terminal prompts disabled",
        "remote: Invalid username or password.\nfatal: Authentication failed for 'https://github.com/x/y.git/'",
        "fatal: unable to access 'https://github.com/x/y.git/': The requested URL returned error: 403"
    ];
    for (const output of authFailures) {
        assert.strictEqual(isGitAuthFailure(output), true, `must classify as auth failure: ${output}`);
    }
    const otherFailures = [
        "fatal: unable to access 'https://github.com/x/y.git/': Could not resolve host: github.com",
        "fatal: 'C:\\nope' does not appear to be a git repository\nfatal: Could not read from remote repository.",
        "fatal: unable to access 'https://github.com/x/y.git/': The requested URL returned error: 500"
    ];
    for (const output of otherFailures) {
        assert.strictEqual(isGitAuthFailure(output), false, `must not classify as auth failure: ${output}`);
    }

    const error = new GitAuthenticationError("sign in", "https://example.invalid/repo.git");
    assert.strictEqual(isGitAuthenticationError(error), true);
    assert.strictEqual(isGitAuthenticationError(new Error("other")), false);
    assert.strictEqual(error.repository, "https://example.invalid/repo.git");
}

async function testRepositoryAccess() {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "aproda-aldc-git-auth-"));
    try {
        const repo = path.join(tempRoot, "repo");
        await fs.mkdir(repo);
        execFileSync("git", ["init", "--quiet"], { cwd: repo });
        execFileSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=T", "commit", "--quiet", "--allow-empty", "-m", "c"], { cwd: repo });

        const reachable = await checkRepositoryAccess(repo);
        assert.strictEqual(reachable.access, "reachable");
        assert.ok(describeRepositoryAccess("Toolkit repository", repo, reachable).includes("reachable"));

        const missing = await checkRepositoryAccess(path.join(tempRoot, "missing"));
        assert.strictEqual(missing.access, "unreachable", "a non-auth failure must not be reported as a sign-in problem");

        const message = describeRepositoryAccess("Toolkit repository", "https://x", { access: "authentication", detail: "" });
        assert.ok(message.startsWith("WARNING:") && message.includes("git credential-manager github login"));
    } finally {
        await fs.rm(tempRoot, { recursive: true, force: true });
    }
}

// A stored credential for an account without access makes GitHub answer 404, so re-running ls-remote alone
// never re-prompts: the sign-in terminal must start with `git credential-manager github login`.
function testSignInTerminalSwitchesAccount() {
    const sent = [];
    const vscodeMock = {
        window: { createTerminal: () => ({ show: () => undefined, sendText: (text) => sent.push(text) }) }
    };
    const originalLoad = Module._load;
    Module._load = function (request, parent, isMain) {
        return request === "vscode" ? vscodeMock : originalLoad.call(this, request, parent, isMain);
    };
    const { openGitAuthenticationTerminal } = require("../dist/source/authenticate");
    Module._load = originalLoad;

    openGitAuthenticationTerminal("https://github.com/Aproda-AG/BCQuality-Aproda.git", { info: () => undefined });
    assert.strictEqual(sent.length, 1);
    const login = sent[0].indexOf("git credential-manager github login");
    const probe = sent[0].indexOf("git ls-remote --tags");
    assert.ok(login >= 0 && probe > login, `login must run before the access probe: ${sent[0]}`);
    assert.ok(sent[0].includes("BCQuality-Aproda.git"));
}

async function main() {
    testClassification();
    testSignInTerminalSwitchesAccount();
    await testRepositoryAccess();
}

main().then(() => console.log("Git authentication classification tests passed."));
