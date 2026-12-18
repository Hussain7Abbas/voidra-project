import { defineConfig } from "vitest/config";

const serial = [
  "tools/skills-distribution/tests/sync.test.ts",
  "tools/run-engine/tests/release.test.ts",
];

export default defineConfig({
  test: {
    environment: "node",
    pool: "forks",
    isolate: true,
    maxWorkers: 2,
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: "skills",
          include: [
            "packages/*/tests/**/*.test.ts",
            "tools/*/tests/**/*.test.ts",
          ],
          exclude: [...serial, "tools/standards/tests/test-scheduling.test.ts"],
          sequence: { groupOrder: 0 },
        },
      },
      {
        extends: true,
        test: {
          name: "skills-serial",
          include: serial,
          fileParallelism: false,
          sequence: { groupOrder: 1 },
        },
      },
    ],
    coverage: {
      provider: "v8",
      autoAttachSubprocess: false,
      excludeAfterRemap: true,
      reportOnFailure: true,
      reportsDirectory: "coverage/skills",
      reporter: ["text", "json-summary", "lcov"],
      include: ["tools/*/src/**/*.ts", "packages/voidra/src/**/*.ts"],
      exclude: ["**/*.d.ts", "**/*.test.ts"],
    },
  },
});
