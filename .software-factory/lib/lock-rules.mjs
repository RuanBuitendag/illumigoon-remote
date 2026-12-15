const lockedPatterns = [
  /^lefthook\.ya?ml$/,
  /^sgconfig\.ya?ml$/,
  /^\.software-factory\//,
  /^\.claude\/settings(\.local)?\.json$/,
  /^\.claude\/hooks\//,
  /^\.github\/workflows\//,
  /^biome\.jsonc?$/,
  /^\.?oxlintrc(\.json)?$/,
  /^eslint\.config\.[cm]?[jt]s$/,
  /^\.dependency-cruiser\.c?js$/,
  /^knip\.jsonc?$/,
  /^\.jscpd\.json$/,
  /^ruff\.toml$/,
  /^\.clang-tidy$/,
  /^scripts\/lint\//,
  /suppressions\.json$/,
  /^rules\//,
  /^rule-tests\//,
];

export const rulesBranchPrefix = "rules/";

export function isLockedPath(relativePath) {
  const normalised = relativePath.replaceAll("\\", "/").replace(/^\.\//, "");
  return lockedPatterns.some((pattern) => pattern.test(normalised));
}

const forbiddenCommands = [
  { pattern: /--no-verify\b/, reason: "--no-verify skips the git hooks." },
  { pattern: /\bgit\s+commit\b[^|;&]*\s-[a-zA-Z]*n[a-zA-Z]*(\s|$)/, reason: "git commit -n skips the git hooks." },
  { pattern: /\bLEFTHOOK=0\b|\bLEFTHOOK_EXCLUDE=/, reason: "LEFTHOOK=0 and LEFTHOOK_EXCLUDE turn the git hooks off." },
  { pattern: /\bcore\.hooksPath\b/, reason: "Changing core.hooksPath turns the git hooks off." },
];

function withoutQuotedText(command) {
  return command.replace(/'[^']*'|"[^"]*"/g, "''");
}

export function forbiddenCommandReason(command) {
  const unquoted = withoutQuotedText(command);
  const match = forbiddenCommands.find(({ pattern }) => pattern.test(unquoted));
  return match ? match.reason : null;
}
