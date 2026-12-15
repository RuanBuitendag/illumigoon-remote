import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeHooks } from "../settings.mjs";

const repositoryDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function installGlobalCommand() {
  const settingsPath = join(homedir(), ".claude", "settings.json");
  const settings = existsSync(settingsPath) ? JSON.parse(readFileSync(settingsPath, "utf8")) : {};
  const script = join(repositoryDirectory, "hooks", "ticket-lint.mjs").replaceAll("\\", "/");
  const merged = mergeHooks(settings, {
    PreToolUse: [{ matcher: "mcp__.*__save_(issue|comment)", command: `node "${script}"`, timeout: 10 }],
  });
  writeFileSync(settingsPath, `${JSON.stringify(merged, null, 2)}\n`);
  process.stdout.write(`Ticket lint hook added to ${settingsPath}\n`);
  return 0;
}
