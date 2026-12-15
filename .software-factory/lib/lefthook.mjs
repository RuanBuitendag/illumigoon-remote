import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export function runLefthook(root, hookName, files) {
  const entry = join(root, "node_modules", "lefthook", "bin", "index.js");
  if (!existsSync(entry)) {
    return { ok: false, output: `lefthook is not installed in ${root}. Run: npm install` };
  }
  const fileArguments = files.flatMap((file) => ["--file", file]);
  const result = spawnSync(process.execPath, [entry, "run", hookName, "--no-tty", "--no-auto-install", "--colors", "off", ...fileArguments], {
    cwd: root,
    encoding: "utf8",
  });
  return { ok: result.status === 0, output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim() };
}
