import { execFileSync } from "node:child_process";

function git(directory, args) {
  return execFileSync("git", args, { cwd: directory, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

export function currentBranch(directory) {
  try {
    return git(directory, ["rev-parse", "--abbrev-ref", "HEAD"]);
  } catch {
    return "";
  }
}

export function repositoryRoot(directory) {
  try {
    return git(directory, ["rev-parse", "--show-toplevel"]);
  } catch {
    return "";
  }
}

export function changedFiles(directory) {
  const lists = [
    ["diff", "--name-only", "--diff-filter=ACMR", "HEAD"],
    ["diff", "--name-only", "--diff-filter=ACMR", "--cached"],
    ["ls-files", "--others", "--exclude-standard"],
  ];
  const names = new Set();
  for (const args of lists) {
    try {
      for (const name of git(directory, args).split("\n")) {
        if (name !== "") names.add(name);
      }
    } catch {
      continue;
    }
  }
  return [...names];
}
