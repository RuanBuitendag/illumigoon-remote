import { allow, block, readHookInput } from "../lib/hook-io.mjs";
import { commentProblems, issueProblems } from "../lib/ticket-rules.mjs";

const input = readHookInput();
const toolName = String(input.tool_name ?? "");
const toolInput = input.tool_input ?? {};

let problems = [];
if (toolName.endsWith("__save_issue")) problems = issueProblems(toolInput);
if (toolName.endsWith("__save_comment")) problems = commentProblems(toolInput);

if (problems.length === 0) allow();

block(`The Linear ticket breaks "Workflow: Project work":\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
