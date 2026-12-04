const MACHINE_PATH =
  /(?<![\w.~-])(?:\/(?:Users|home|root|Volumes)\/[^\s/\\"'`<>()[\]{}]+|\/(?:opt\/homebrew|private\/(?:tmp|var)|var\/folders|run\/user)(?=[/\s"'`)\]]|$)|[A-Za-z]:[\\/]Users[\\/][^\s/\\"'`<>()[\]{}]+)/gu;

/** @typedef {{ readonly column: number; readonly line: number; readonly path: string }} MachinePath */

/** @typedef {{ readonly file: string; readonly text: string }} TrackedText */

/** @typedef {{ readonly file: string; readonly column: number; readonly line: number; readonly path: string }} PathFinding */

export const MACHINE_PATH_REASON =
  "A machine-specific absolute path is in a tracked file. It names one person's computer: on any other checkout, in CI, or on the public repo it resolves to nothing or to the wrong place, and it can leak a username. Fix: use a path relative to the repo, `import.meta.url`, `os.tmpdir()`, `os.homedir()`, or an environment variable, then stage the file again.";

/**
 * @param {string} text
 * @returns {readonly MachinePath[]}
 */
export const machinePathsIn = (text) =>
  text.split("\n").flatMap((content, index) =>
    [...content.matchAll(MACHINE_PATH)].map((found) => ({
      column: (found.index ?? 0) + 1,
      line: index + 1,
      path: found[0],
    }))
  );

/**
 * @param {Iterable<TrackedText>} files
 * @returns {readonly PathFinding[]}
 */
export const findMachinePaths = (files) =>
  [...files].flatMap(({ file, text }) =>
    machinePathsIn(text).map((found) => ({ file, ...found }))
  );

/**
 * @param {readonly PathFinding[]} findings
 * @returns {string}
 */
export const describeFindings = (findings) =>
  `${findings
    .map(({ column, file, line, path }) => `${file}:${line}:${column} ${path}`)
    .join("\n")}\n${MACHINE_PATH_REASON}\n`;
