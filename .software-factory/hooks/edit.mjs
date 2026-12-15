import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { repositoryRoot } from "../lib/git.mjs";
import { allow, block, readHookInput } from "../lib/hook-io.mjs";
import { runLefthook } from "../lib/lefthook.mjs";

const input = readHookInput();
const filePath = input.tool_input?.file_path;
if (typeof filePath !== "string" || !existsSync(filePath)) allow();

const root = repositoryRoot(dirname(filePath));
if (root === "" || !existsSync(join(root, "lefthook.yml"))) allow();

const relativePath = relative(root, filePath).replaceAll("\\", "/");
const result = runLefthook(root, "edit", [relativePath]);
if (result.ok) allow();

block(`The edit to ${relativePath} breaks a rule. Fix the code. Do not change the rule or add a suppression.\n\n${result.output}`);
