import { dirname, relative } from "node:path";
import { currentBranch, repositoryRoot } from "../lib/git.mjs";
import { allow, block, readHookInput } from "../lib/hook-io.mjs";
import { forbiddenCommandReason, isLockedPath, rulesBranchPrefix } from "../lib/lock-rules.mjs";

const input = readHookInput();
const toolInput = input.tool_input ?? {};

if (input.tool_name === "Bash") {
  const reason = forbiddenCommandReason(String(toolInput.command ?? ""));
  if (reason !== null) block(`${reason} The hooks are the gate. Fix what fails instead.`);
  allow();
}

const filePath = toolInput.file_path ?? toolInput.notebook_path;
if (typeof filePath !== "string") allow();

const root = repositoryRoot(dirname(filePath));
if (root === "") allow();

const relativePath = relative(root, filePath).replaceAll("\\", "/");
if (!isLockedPath(relativePath)) allow();
if (currentBranch(root).startsWith(rulesBranchPrefix)) allow();

block(`${relativePath} holds rules, hooks or CI. Change it only on a branch named ${rulesBranchPrefix}<issue>-<name>, for an issue that asks for the rule change. To get past a rule, fix the code.`);
