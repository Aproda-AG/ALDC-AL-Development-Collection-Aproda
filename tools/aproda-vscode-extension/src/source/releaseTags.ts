import { run } from "../process";

// G-7 (E-013): only a tag whose commit is on the reviewed release branch counts as a release. A tag
// pushed onto an unreviewed commit is ignored, so it cannot reach every machine through Update.
export const releaseBranchRef = "origin/aproda";

interface TagLogger {
    info(message: string): void;
}

export async function isTagOnReleaseBranch(cwd: string, tag: string): Promise<boolean> {
    // `^{commit}` peels annotated tags; exit 0 = ancestor (or equal), 1 = not; anything else fails closed.
    const result = await run("git", ["merge-base", "--is-ancestor", `${tag}^{commit}`, releaseBranchRef], {
        cwd,
        env: { GIT_TERMINAL_PROMPT: "0" }
    });
    return result.code === 0;
}

export async function latestTrustedLayerTag(cwd: string, tags: readonly string[], logger: TagLogger): Promise<string | undefined> {
    const candidates = tags.filter((tag) => layerTagPattern.test(tag)).sort(compareLayerTags).reverse();
    for (const tag of candidates) {
        if (await isTagOnReleaseBranch(cwd, tag)) {
            return tag;
        }
        logger.info(`WARNING: Ignoring toolkit tag ${tag}: its commit is not on ${releaseBranchRef}.`);
    }
    return undefined;
}

const layerTagPattern = /^v(\d+)\.(\d+)\.(\d+)_aproda\.(\d+)$/;

export function compareLayerTags(left: string, right: string): number {
    const toParts = (tag: string): number[] => {
        const match = layerTagPattern.exec(tag);
        return match ? match.slice(1).map(Number) : [0, 0, 0, 0];
    };
    const leftParts = toParts(left);
    const rightParts = toParts(right);
    for (let index = 0; index < leftParts.length; index += 1) {
        if (leftParts[index] !== rightParts[index]) {
            return leftParts[index] - rightParts[index];
        }
    }
    return 0;
}
