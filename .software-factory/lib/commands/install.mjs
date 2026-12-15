import { execFileSync, execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { kinds } from "../catalogue.mjs";
import { lefthookTemplate } from "../lefthook-template.mjs";
import { mergeHooks } from "../settings.mjs";

const sourceDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const vendoredFolders = ["bin", "hooks", "lib", "rules"];

function readJson(path, fallback) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : fallback;
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function sourceVersion() {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: sourceDirectory, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

function vendor(target) {
  const destination = join(target, ".software-factory");
  for (const folder of vendoredFolders) {
    rmSync(join(destination, folder), { recursive: true, force: true });
    cpSync(join(sourceDirectory, folder), join(destination, folder), { recursive: true });
  }
  writeFileSync(join(destination, "VERSION"), `${sourceVersion()}\n`);
}

function writeProject(target, options) {
  const path = join(target, ".software-factory", "project.json");
  const existing = readJson(path, null);
  if (existing !== null) return existing;
  const project = {
    deployed: options.deployed,
    otherUsers: options.otherUsers,
    generated: options.generated,
    verification: {},
    pending: kinds.map((kind) => kind.name),
  };
  writeJson(path, project);
  return project;
}

function writeIgnoreFile(target, generated) {
  if (generated.length === 0 || existsSync(join(target, ".ignore"))) return;
  writeFileSync(join(target, ".ignore"), `${generated.join("\n")}\n`);
}

function writeClaudeSettings(target) {
  const path = join(target, ".claude", "settings.json");
  const hook = (name) => `node "$CLAUDE_PROJECT_DIR/.software-factory/hooks/${name}.mjs"`;
  const merged = mergeHooks(readJson(path, {}), {
    PreToolUse: [{ matcher: "Edit|Write|MultiEdit|NotebookEdit|Bash", command: hook("lock"), timeout: 10 }],
    PostToolUse: [{ matcher: "Edit|Write|MultiEdit", command: hook("edit"), timeout: 30 }],
    Stop: [{ command: hook("stop"), timeout: 180 }],
  });
  writeJson(path, merged);
}

export function installCommand(argumentsList) {
  const target = resolve(argumentsList.find((argument) => !argument.startsWith("--")) ?? process.cwd());
  const options = {
    deployed: argumentsList.includes("--deployed"),
    otherUsers: argumentsList.includes("--other-users"),
    generated: argumentsList.filter((argument) => argument.startsWith("--generated=")).map((argument) => argument.slice("--generated=".length)),
  };
  vendor(target);
  const project = writeProject(target, options);
  writeIgnoreFile(target, project.generated ?? []);
  if (!existsSync(join(target, "sgconfig.yml"))) {
    writeFileSync(join(target, "sgconfig.yml"), "ruleDirs:\n  - .software-factory/rules\n");
  }
  if (!existsSync(join(target, "lefthook.yml"))) {
    writeFileSync(join(target, "lefthook.yml"), lefthookTemplate(readJson(join(target, "package.json"), {}), project.generated ?? []));
  }
  writeClaudeSettings(target);
  if (existsSync(join(target, "package.json"))) {
    execSync("npm install --save-dev lefthook@2 @ast-grep/cli", { cwd: target, stdio: "inherit" });
    execSync("npx --no-install lefthook install", { cwd: target, stdio: "inherit" });
  }
  process.stdout.write(`software-factory installed in ${target}\n`);
  return 0;
}
