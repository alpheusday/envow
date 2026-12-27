import type { Conditions } from "#/@types/options";

const runtimeGlobal: { window?: { document?: unknown } } = globalThis;

/**
 * Default environment detection conditions.
 */
const CONDITIONS_DEFAULT: Conditions = {
    client: typeof runtimeGlobal.window?.document !== "undefined",
    server: typeof runtimeGlobal.window === "undefined",
};

export { CONDITIONS_DEFAULT };
