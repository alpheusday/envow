import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { EnvEntry } from "#/helpers/build-env-tests";

import { createEnv } from "envow";
import { describe, expect, it } from "vitest";

import { mockedDefaultEnv } from "#/__fixtures__/env";
import { schemas } from "#/__fixtures__/schemas";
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
});
