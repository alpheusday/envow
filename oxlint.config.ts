import { defineConfig } from "@apst/oxlint";
import { commonPreset } from "@apst/oxlint/presets/common";
import { jsxPreset } from "@apst/oxlint/presets/jsx";
import { nextPreset } from "@apst/oxlint/presets/next";
import { nodePreset } from "@apst/oxlint/presets/node";
import { reactPreset } from "@apst/oxlint/presets/react";
import { vitestPreset } from "@apst/oxlint/presets/vitest";

export default defineConfig(
    {
        options: {
            typeAware: true,
            typeCheck: true,
        },
    },
    [
        commonPreset(),
        nodePreset(),
        vitestPreset(),
        jsxPreset(),
        reactPreset(),
        nextPreset(),
    ],
);
