const typePrefix = /^(Feature|Improvement|Bug|Research): \S/;
const personalTeams = /^(personal|life)$/i;
const otherWorkspaceIssue = /^(?!LIFE-)[A-Z]+-\d+$/;

function wordCount(text) {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

function longestFencedBlock(text) {
  let longest = 0;
  let current = -1;
  for (const line of text.split("\n")) {
    if (line.trim().startsWith("```")) {
      if (current >= 0) {
        longest = Math.max(longest, current);
        current = -1;
      } else {
        current = 0;
      }
    } else if (current >= 0) {
      current += 1;
    }
  }
  return Math.max(longest, current);
}

export function isPersonalIssueInput(input) {
  if (typeof input.team === "string" && input.team !== "") return personalTeams.test(input.team);
  if (typeof input.id === "string") return !otherWorkspaceIssue.test(input.id);
  return true;
}

export function issueProblems(input) {
  if (!isPersonalIssueInput(input)) return [];
  const creating = typeof input.id !== "string" || input.id === "";
  const problems = [];
  const title = input.title;
  const description = input.description;

  if (typeof title === "string") {
    if (/^idea\b/i.test(title)) {
      problems.push("Ideas are not issues. Add the idea as one line in the project's Backlog document in Linear, or in Craft if it has no code.");
    } else if (!typePrefix.test(title)) {
      problems.push("The title must start with Feature:, Improvement:, Bug: or Research:, then a plain description.");
    }
    if (title.length > 100) problems.push(`The title has ${title.length} characters. Keep it under 100.`);
  } else if (creating && input.template === undefined) {
    problems.push("A new issue needs a title.");
  }

  if (creating && (typeof input.project !== "string" || input.project === "")) {
    problems.push("A new issue needs a project. Code work belongs to a Linear project; life admin goes to TickTick.");
  }

  if (typeof description === "string") {
    const limit = typeof input.parentId === "string" && input.parentId !== "" ? 150 : 300;
    const words = wordCount(description);
    if (words > limit) problems.push(`The description has ${words} words. The limit is ${limit}. Move detail to a document and link it.`);
    if (creating) {
      if (!/acceptance criteria/i.test(description)) problems.push("The description needs an \"Acceptance criteria\" section.");
      if (!/^\s*(\*\*)?verify\b/im.test(description)) problems.push("The acceptance criteria must end with a line that starts with \"Verify\", saying how the result is checked.");
    }
  } else if (creating) {
    problems.push("A new issue needs a description with acceptance criteria and a Verify line.");
  }

  return problems;
}

export function commentProblems(input) {
  if (typeof input.issueId === "string" && otherWorkspaceIssue.test(input.issueId)) return [];
  const body = typeof input.body === "string" ? input.body : "";
  const problems = [];
  const words = wordCount(body);
  if (words > 80) problems.push(`The comment has ${words} words. Keep it to 80: what changed, the result, the link.`);
  const blockLines = longestFencedBlock(body);
  if (blockLines > 10) problems.push(`The comment has a code block of ${blockLines} lines. Do not paste logs; link the run or the file.`);
  return problems;
}
