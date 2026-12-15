import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { columns, kinds } from "../catalogue.mjs";
import { coverageReport } from "../coverage.mjs";

function npmScriptName(command) {
  const match = /^npm run ([\w:.-]+)/.exec(command.trim());
  return match ? match[1] : null;
}

export function coverageCommand() {
  const root = process.cwd();
  const projectPath = join(root, ".software-factory", "project.json");
  if (!existsSync(projectPath)) {
    process.stderr.write("No .software-factory/project.json. Run software-factory install.\n");
    return 1;
  }
  const project = JSON.parse(readFileSync(projectPath, "utf8"));
  const scripts = existsSync(join(root, "package.json")) ? JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts ?? {} : {};
  const pending = new Set(project.pending ?? []);
  const report = coverageReport(project);
  const failures = [];

  for (const name of report.missing) {
    if (!pending.has(name)) failures.push(`${name}: no command and no reason in .software-factory/project.json`);
  }
  for (const { name, command } of report.commands) {
    const script = npmScriptName(command);
    if (script !== null && scripts[script] === undefined) failures.push(`${name}: "${command}" names a script that package.json does not have`);
    if (pending.has(name)) failures.push(`${name}: has a command, so remove it from "pending"`);
  }
  for (const name of pending) {
    if (!kinds.some((kind) => kind.name === name)) failures.push(`${name}: "pending" names an unknown kind`);
  }

  const stillPending = report.missing.filter((name) => pending.has(name));
  process.stdout.write(`Verification kinds: ${report.commands.length} covered, ${report.notApplicable.length} not applicable, ${stillPending.length} pending.\n`);
  for (const { name, reason } of report.notApplicable) process.stdout.write(`  not applicable: ${name}: ${reason}\n`);
  if (stillPending.length > 0) process.stdout.write(`  pending: ${stillPending.join(", ")}\n`);
  process.stdout.write(`  columns: release = ${project.deployed ? "required" : "off"} (${columns.release}); production = ${project.otherUsers ? "required" : "off"} (${columns.production})\n`);

  if (failures.length > 0) {
    process.stderr.write(`${failures.join("\n")}\n`);
    return 1;
  }
  return 0;
}
