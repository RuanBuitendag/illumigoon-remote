import { existsSync } from "node:fs";
import { join } from "node:path";
import { changedFiles, repositoryRoot } from "../lib/git.mjs";
import { allow, block, readHookInput } from "../lib/hook-io.mjs";
import { runLefthook } from "../lib/lefthook.mjs";

const input = readHookInput();
if (input.stop_hook_active === true) allow();

const root = repositoryRoot(input.cwd ?? process.cwd());
if (root === "" || !existsSync(join(root, "lefthook.yml"))) allow();

const files = changedFiles(root).filter((file) => existsSync(join(root, file)));
if (files.length === 0) allow();

const result = runLefthook(root, "pre-commit", files);
if (result.ok) allow();

block(`The changed files do not pass the commit gate. Fix them before you stop.\n\n${result.output}`);
