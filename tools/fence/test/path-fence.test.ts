import { describe, expect, it } from "@effect/vitest";

import {
  findMachinePaths,
  machinePathsIn,
  MACHINE_PATH_REASON,
} from "../../../scripts/path-fence.js";

const rooted = (...parts: readonly string[]) => ["", ...parts].join("/");

const windows = (...parts: readonly string[]) => parts.join("\\");

const machinePaths = [
  [rooted("Users", "someone", "code", "AGENTS.md"), rooted("Users", "someone")],
  [rooted("home", "someone", ".config"), rooted("home", "someone")],
  [rooted("root", ".cache", "pnpm"), rooted("root", ".cache")],
  [rooted("Volumes", "Work", "nostakes"), rooted("Volumes", "Work")],
  [rooted("opt", "homebrew", "bin", "node"), rooted("opt", "homebrew")],
  [rooted("private", "tmp", "claude-501"), rooted("private", "tmp")],
  [rooted("private", "var", "folders", "x1"), rooted("private", "var")],
  [rooted("var", "folders", "x1", "T"), rooted("var", "folders")],
  [rooted("run", "user", "1000", "bus"), rooted("run", "user")],
  [windows("C:", "Users", "someone", "x"), windows("C:", "Users", "someone")],
  [
    ["C:", "Users", "someone", "x"].join("/"),
    ["C:", "Users", "someone"].join("/"),
  ],
] as const;

const portablePaths = [
  "apps/web/src/features/model.ts",
  "./scripts/path-fence.js",
  rooted("tmp", "nostakes-soak-1"),
  "~/.config/nostakes/feedback-secret",
  "$HOME/.config/nostakes",
  ["https:", "", "github.com", "someone", "home", "blob", "main"].join("/"),
  ["https:", "", "example.com", "Users", "someone"].join("/"),
  "packages/Users/README.md",
  rooted("usr", "bin", "env"),
  rooted("bin", "sh"),
];

describe("the path fence", () => {
  it("finds every planted machine path where it was written", () => {
    for (const [planted, found] of machinePaths) {
      const text = `first line\n  const where = "${planted}";\n`;

      expect(machinePathsIn(text)).toEqual([
        { column: 18, line: 2, path: found },
      ]);
    }
  });

  it("lets portable paths and URLs through", () => {
    expect(portablePaths.flatMap((text) => machinePathsIn(text))).toEqual([]);
  });

  it("names the file, line, and column of a planted path among clean files", () => {
    const planted = rooted("Users", "someone", "scratch", "clip.mp4");

    const findings = findMachinePaths([
      { file: "README.md", text: portablePaths.join("\n") },
      {
        file: "apps/web/scripts/keep-clips.ts",
        text: `a\nb\nsave(\`${planted}\`)\n`,
      },
    ]);

    expect(findings).toEqual([
      {
        column: 7,
        file: "apps/web/scripts/keep-clips.ts",
        line: 3,
        path: rooted("Users", "someone"),
      },
    ]);

    expect(MACHINE_PATH_REASON).toContain("Fix:");
  });
});
