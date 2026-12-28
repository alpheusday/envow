import type {
    StandardSchemaDictionary,
    StandardSchemaV1,
} from "#/@types/standard";

function ensureSynchronous<T>(
    value: T | Promise<T>,
    key: string,
): asserts value is T {
    if (value instanceof Promise) {
        throw new TypeError(
            `Validation must be synchronous, but ${key} returned a Promise.`,
        );
    }
}

/**
 * Validate a record against a dictionary of Standard Schema validators.
 */
const parseWithDictionary = <Dict extends StandardSchemaDictionary>(
    dictionary: Dict,
    value: Record<string, unknown>,
    emptyStringAsUndefined: boolean,
): StandardSchemaV1.Result<StandardSchemaDictionary.InferOutput<Dict>> => {
    const result: Record<string, unknown> = {};

    let issues: StandardSchemaV1.Issue[] | undefined;

    for (const key in dictionary) {
        const schema = dictionary[key];

        if (typeof schema === "undefined") continue;

        const raw: unknown = value[key];
        const input: unknown =
            emptyStringAsUndefined && raw === "" ? void 0 : raw;

        const propResult = schema["~standard"].validate(input);

        ensureSynchronous(propResult, key);

        if (propResult.issues) {
            for (const issue of propResult.issues) {
                issues ??= [];
                issues.push({
                    message: issue.message,
                    path: [key, ...(issue.path ?? [])],
                });
            }

            continue;
        }

        result[key] = propResult.value;
    }

    if (issues) {
        return {
            issues,
        };
    }

    return {
        value: result as never,
    };
};

export { ensureSynchronous, parseWithDictionary };
