const assert = require("assert");
const { isValidBranchName, expectedLocalForkBranch } = require("../dist/setup/branchName");

assert.strictEqual(expectedLocalForkBranch("branch", "feature/e010-wave-b"), "feature/e010-wave-b", "branch channel uses branchName");
assert.strictEqual(expectedLocalForkBranch("branch", "  "), "aproda", "empty branchName falls back to aproda");
for (const other of ["release", "edge", "pinned"]) {
    assert.strictEqual(expectedLocalForkBranch(other, "feature/x"), "aproda", `${other} ignores branchName`);
}

for (const valid of ["aproda", "feature/pilot", "user/flo/e010-wave-b", "  feature/x  "]) {
    assert.strictEqual(isValidBranchName(valid), true, `expected valid: ${JSON.stringify(valid)}`);
}

for (const invalid of ["", "   ", "feature pilot", "a..b", "/x", "x/", "a//b", "-x", "x.lock", "x.", "feat/.hidden", "a@{b", "@", "a~b", "a:b", "a\\b"]) {
    assert.strictEqual(isValidBranchName(invalid), false, `expected invalid: ${JSON.stringify(invalid)}`);
}

console.log("Branch name validation tests passed.");
