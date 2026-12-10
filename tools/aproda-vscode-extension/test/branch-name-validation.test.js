const assert = require("assert");
const { isValidBranchName } = require("../dist/setup/branchName");

for (const valid of ["aproda", "feature/pilot", "user/flo/e010-wave-b", "  feature/x  "]) {
    assert.strictEqual(isValidBranchName(valid), true, `expected valid: ${JSON.stringify(valid)}`);
}

for (const invalid of ["", "   ", "feature pilot", "a..b", "/x", "x/", "a//b", "-x", "x.lock", "x.", "feat/.hidden", "a@{b", "@", "a~b", "a:b", "a\\b"]) {
    assert.strictEqual(isValidBranchName(invalid), false, `expected invalid: ${JSON.stringify(invalid)}`);
}

console.log("Branch name validation tests passed.");
