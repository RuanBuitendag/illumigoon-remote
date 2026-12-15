import { requiredKinds } from "./catalogue.mjs";

export function coverageReport(project) {
  const verification = project.verification ?? {};
  const missing = [];
  const notApplicable = [];
  const commands = [];
  for (const kind of requiredKinds(project)) {
    const entry = verification[kind.name];
    if (entry === undefined) {
      missing.push(kind.name);
    } else if (typeof entry.notApplicable === "string" && entry.notApplicable.trim() !== "") {
      notApplicable.push({ name: kind.name, reason: entry.notApplicable });
    } else if (typeof entry.command === "string" && entry.command.trim() !== "") {
      commands.push({ name: kind.name, command: entry.command });
    } else {
      missing.push(kind.name);
    }
  }
  return { missing, notApplicable, commands };
}
