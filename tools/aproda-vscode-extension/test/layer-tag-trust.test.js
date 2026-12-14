// E-013 G-7: a layer tag only counts as a release when its commit is on origin/aproda. Exercised against
// real repositories: a cache cloned from a "remote" that carries a higher tag on an unreviewed branch.
const assert = require("assert");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { isTagOnReleaseBranch, latestTrustedLayerTag } = require("../dist/source/releaseTags");

function git(cwd, args) {
    return execFileSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=T", ...args], { cwd, stdio: "pipe" }).toString();
}

async function commit(repo, content, message) {
    await fs.writeFile(path.join(repo, "file.txt"), content);
    git(repo, ["add", "."]);
    git(repo, ["commit", "--quiet", "-m", message]);
}

async function main() {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "aproda-aldc-tag-trust-"));
    try {
        const remote = path.join(tempRoot, "remote");
        await fs.mkdir(remote);
        git(remote, ["init", "--quiet", "--initial-branch=aproda"]);
        await commit(remote, "1", "first");
        git(remote, ["tag", "v1.0.0_aproda.1"]);
        await commit(remote, "2", "second");
        git(remote, ["tag", "-a", "v1.0.0_aproda.2", "-m", "annotated release"]);

        // An unreviewed commit off the release branch, carrying the highest tag in the repository.
        git(remote, ["switch", "--quiet", "-c", "rogue"]);
        await commit(remote, "rogue", "unreviewed");
        git(remote, ["tag", "-a", "v9.9.9_aproda.9", "-m", "rogue release"]);
        git(remote, ["switch", "--quiet", "aproda"]);

        const cache = path.join(tempRoot, "cache");
        git(tempRoot, ["clone", "--quiet", remote, cache]);
        const tags = git(cache, ["tag", "--list", "v*_aproda.*"]).trim().split(/\r?\n/);
        assert.ok(tags.includes("v9.9.9_aproda.9"), "fixture sanity: the rogue tag must be present in the cache");

        const warnings = [];
        const logger = { info: (message) => warnings.push(message) };
        const latest = await latestTrustedLayerTag(cache, tags, logger);
        assert.strictEqual(latest, "v1.0.0_aproda.2", "the highest tag on origin/aproda wins, not the highest tag overall");
        assert.ok(warnings.some((message) => message.includes("v9.9.9_aproda.9")), "the rejected tag must be logged");

        assert.strictEqual(await isTagOnReleaseBranch(cache, "v1.0.0_aproda.1"), true);
        assert.strictEqual(await isTagOnReleaseBranch(cache, "v1.0.0_aproda.2"), true, "annotated tags must be peeled to their commit");
        assert.strictEqual(await isTagOnReleaseBranch(cache, "v9.9.9_aproda.9"), false);
        assert.strictEqual(await isTagOnReleaseBranch(cache, "v8.8.8_aproda.8"), false, "a missing tag must fail closed");

        assert.strictEqual(await latestTrustedLayerTag(cache, ["v9.9.9_aproda.9"], logger), undefined);
    } finally {
        await fs.rm(tempRoot, { recursive: true, force: true });
    }
}

main().then(() => console.log("Layer tag trust tests passed."));
