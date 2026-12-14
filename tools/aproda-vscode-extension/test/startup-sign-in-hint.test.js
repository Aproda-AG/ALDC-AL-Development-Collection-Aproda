// E-013 G-2: an automatic (startup) update check that fails for lack of a GitHub credential must say so,
// at most once a day; any other failure of the automatic check stays silent as before.
const assert = require("assert");
const Module = require("module");

const offers = [];
let failure;

const vscodeMock = { window: {} };
const mocks = {
    vscode: vscodeMock,
    "../env/gitRoot": { resolveTargetRepo: async () => "C:\\repos\\project" },
    "../config": { repositoryUrl: () => "https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda.git" },
    "../source/authenticate": {
        offerGitSignIn: (repository, message) => offers.push({ repository, message }),
        openGitAuthenticationTerminal: () => undefined
    },
    "../version/service": {
        VersionService: class {
            async check() {
                throw failure;
            }
        }
    }
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
    return request in mocks ? mocks[request] : originalLoad.call(this, request, parent, isMain);
};
const { checkForLayerUpdates, shouldShowSignInHint } = require("../dist/startup/check");
const { GitAuthenticationError } = require("../dist/source/gitAuth");
Module._load = originalLoad;

function makeContext() {
    const store = new Map();
    const state = {
        get: (key, defaultValue) => (store.has(key) ? store.get(key) : defaultValue),
        update: async (key, value) => { store.set(key, value); },
        keys: () => Array.from(store.keys())
    };
    return { globalState: state, workspaceState: { get: () => undefined, update: async () => undefined } };
}

async function main() {
    const logger = { info: () => undefined, error: () => undefined, show: () => undefined };
    const context = makeContext();

    failure = new GitAuthenticationError("sign in", "https://github.com/Aproda-AG/ALDC-AL-Development-Collection-Aproda.git");
    await checkForLayerUpdates(context, logger, false);
    assert.strictEqual(offers.length, 1, "an auth failure of the automatic check must offer sign-in");
    assert.strictEqual(offers[0].repository, failure.repository);

    await checkForLayerUpdates(context, logger, false);
    assert.strictEqual(offers.length, 1, "the hint is rate-limited to once a day");
    assert.strictEqual(shouldShowSignInHint(context, Date.now() + 25 * 60 * 60 * 1000), true, "it returns after 24 hours");

    failure = new Error("Could not resolve host: github.com");
    const fresh = makeContext();
    await checkForLayerUpdates(fresh, logger, false);
    assert.strictEqual(offers.length, 1, "a network failure of the automatic check stays silent");
}

main().then(() => console.log("Startup sign-in hint tests passed."));
