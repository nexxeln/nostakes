export const MACHINE_PATH_REASON: string;

export interface MachinePath {
  readonly column: number;
  readonly line: number;
  readonly path: string;
}

export interface TrackedText {
  readonly file: string;
  readonly text: string;
}

export interface PathFinding extends MachinePath {
  readonly file: string;
}

export function machinePathsIn(text: string): readonly MachinePath[];

export function findMachinePaths(
  files: Iterable<TrackedText>
): readonly PathFinding[];

export function describeFindings(findings: readonly PathFinding[]): string;
