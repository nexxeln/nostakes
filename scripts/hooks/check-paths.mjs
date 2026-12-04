import { spawnSync } from "node:child_process";

import { describeFindings, findMachinePaths } from "../path-fence.js";

const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;

const FILE_MODES = new Set(["100644", "100755", "120000"]);

/**
 * @param {readonly string[]} args
 * @param {string} [input]
 */
const git = (args, input) => {
  const result = spawnSync("git", ["--literal-pathspecs", ...args], {
    input,
    maxBuffer: GIT_OUTPUT_LIMIT,
    stdio: ["pipe", "pipe", "inherit"],
  });
  if (result.status !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed, so the path fence could not read the staged files. Fix: run \`pnpm check:paths\` from inside the repository checkout.`
    );
  }
  return result.stdout;
};

/**
 * @returns {readonly { file: string; blob: string; mode: string }[]}
 */
const stagedBlobs = () =>
  git(["ls-files", "--stage", "-z"])
    .toString("utf8")
    .split("\0")
    .filter((entry) => entry !== "")
    .map((entry) => {
      const tab = entry.indexOf("\t");
      const [mode = "", blob = ""] = entry.slice(0, tab).split(" ");
      const file = entry.slice(tab + 1);
      return { blob, file, mode };
    })
    .filter(({ mode }) => FILE_MODES.has(mode));

/**
 * @param {readonly { file: string; blob: string }[]} entries
 * @returns {Generator<{ file: string; text: string }>}
 */
const textsOf = function* textsOf(entries) {
  const batch = git(
    ["cat-file", "--batch"],
    entries.map(({ blob }) => blob).join("\n")
  );
  let offset = 0;
  for (const { file } of entries) {
    const headerEnd = batch.indexOf(10, offset);
    const size = Number(
      batch.subarray(offset, headerEnd).toString("utf8").split(" ")[2]
    );
    const body = batch.subarray(headerEnd + 1, headerEnd + 1 + size);
    offset = headerEnd + 1 + size + 1;
    if (!body.includes(0)) {
      yield { file, text: body.toString("utf8") };
    }
  }
};

const findings = findMachinePaths(textsOf(stagedBlobs()));

if (findings.length > 0) {
  process.stderr.write(describeFindings(findings));
  process.exitCode = 1;
}
