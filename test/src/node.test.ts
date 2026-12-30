import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { EnvOutput, RuntimeEnv } from "envow";

import type { EnvEntry } from "#/helpers/build-env-tests";

import { createEnv } from "envow";
import { describe, expect, it } from "vitest";

import { mockedDefaultEnv } from "#/__fixtures__/env";
import { schemas } from "#/__fixtures__/schemas";
import { str } from "#/__fixtures__/schemas/zod";
import { buildEnvTests } from "#/helpers/build-env-tests";

const ENV_KEYS = ["_TEST_VERSION", "_TEST_PORT", "_TEST_MODE"] as const;

buildEnvTests({
    runtime: "node",
    target: "server",
    schemas,
    setupGlobal: (): void => {
        for (const key of ENV_KEYS) delete process.env[key];
        process.env._TEST_VERSION = String(
            mockedDefaultEnv._TEST_VERSION ?? "",
        );
    },
    loadEntry: async (): Promise<EnvEntry> => {
        return await import("envow");
    },
    teardownGlobal: (): void => {
        for (const key of ENV_KEYS) delete process.env[key];
    },
});

describe("createEnv", (): void => {
    it("throws the exact TypeError when a validator returns a Promise", (): void => {
        const asyncSchema: StandardSchemaV1<string, string> = {
            "~standard": {
                version: 1,
                vendor: "test",
                validate: ():
                    | StandardSchemaV1.Result<string>
                    | Promise<StandardSchemaV1.Result<string>> =>
                    Promise.resolve({
                        value: "x",
                    }),
            },
        };

        expect((): void => {
            createEnv({
                target: "server",
                runtimeEnv: {
                    _TEST_VERSION: "1.0.0",
                },
                define: {
                    _TEST_VERSION: asyncSchema,
                },
            });
        }).toThrow(
            new TypeError(
                "Validation must be synchronous, but _TEST_VERSION returned a Promise.",
            ),
        );
    });

    it("returns a frozen non-extensible env for allowed validation", (): void => {
        const env: EnvOutput<{
            _TEST_VERSION: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv: {
                _TEST_VERSION: "1.0.0",
            },
            define: {
                _TEST_VERSION: str(),
            },
        });

        expect(Object.isFrozen(env)).toBe(true);
        expect(Object.isExtensible(env)).toBe(false);
    });

    it("throws TypeError on strict-mode mutation attempts", (): void => {
        const env: EnvOutput<{
            _TEST_VERSION: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv: {
                _TEST_VERSION: "1.0.0",
            },
            define: {
                _TEST_VERSION: str(),
            },
        });

        expect((): void => {
            (
                env as {
                    _TEST_VERSION: string;
                }
            )._TEST_VERSION = "changed";
        }).toThrow(TypeError);

        expect((): void => {
            delete (env as Record<string, unknown>)._TEST_VERSION;
        }).toThrow(TypeError);

        expect((): void => {
            Object.defineProperty(env, "_TEST_VERSION", {
                value: "changed",
            });
        }).toThrow(TypeError);
    });

    it("documents approved sloppy-mode mutation behavior", (): void => {
        const env: EnvOutput<{
            _TEST_VERSION: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv: {
                _TEST_VERSION: "1.0.0",
            },
            define: {
                _TEST_VERSION: str(),
            },
        });

        const assign: (target: Record<string, unknown>) => unknown =
            // oxlint-disable-next-line typescript/no-implied-eval -- Sloppy-mode semantics require non-strict Function construction.
            new Function(
                "env",
                "env._TEST_VERSION = 'changed'; return env._TEST_VERSION;",
            ) as (target: Record<string, unknown>) => unknown;

        expect(assign(env)).toBe("1.0.0");

        const remove: (target: Record<string, unknown>) => unknown =
            // oxlint-disable-next-line typescript/no-implied-eval -- Sloppy-mode semantics require non-strict Function construction.
            new Function("env", "return delete env._TEST_VERSION;") as (
                target: Record<string, unknown>,
            ) => unknown;

        expect(remove(env)).toBe(false);
        expect("_TEST_VERSION" in env).toBe(true);
    });

    it("keeps proxy fallback when special keys are defined", (): void => {
        const env: EnvOutput<{
            __esModule: StandardSchemaV1<string, string>;
            $$typeof: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv: {
                __esModule: "yes",
                $$typeof: "yes",
            },
            define: {
                __esModule: str(),
                $$typeof: str(),
            },
        });

        expect(env.__esModule).toBeUndefined();
        expect(env.$$typeof).toBeUndefined();
    });

    it("does not freeze caller runtimeEnv when skipValidation keeps the original reference", (): void => {
        const runtimeEnv: RuntimeEnv = {
            _TEST_VERSION: "1.0.0",
        };

        const env: EnvOutput<{
            _TEST_VERSION: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv,
            skipValidation: true,
            emptyStringAsUndefined: false,
            define: {
                _TEST_VERSION: str(),
            },
        });

        expect(Object.isFrozen(runtimeEnv)).toBe(false);

        runtimeEnv._TEST_VERSION = "2.0.0";

        expect(env._TEST_VERSION).toBe("2.0.0");
    });

    it("freezes normalized skipValidation result without freezing caller runtimeEnv", (): void => {
        const runtimeEnv: RuntimeEnv = {
            _TEST_VERSION: "",
            _TEST_PORT: "3000",
        };

        const env: EnvOutput<{
            _TEST_VERSION: StandardSchemaV1<string, string>;
            _TEST_PORT: StandardSchemaV1<string, string>;
        }> = createEnv({
            target: "server",
            runtimeEnv,
            skipValidation: true,
            emptyStringAsUndefined: true,
            define: {
                _TEST_VERSION: str(),
                _TEST_PORT: str(),
            },
        });

        expect(Object.isFrozen(env)).toBe(true);
        expect(Object.isFrozen(runtimeEnv)).toBe(false);
        expect("_TEST_VERSION" in env).toBe(false);
    });
});
