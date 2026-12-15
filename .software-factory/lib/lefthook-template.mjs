const sourceGlob = "*.{ts,tsx,js,jsx,mjs,cjs,py,c,cc,cpp,h,hpp,ino}";
const scriptGlob = "*.{ts,tsx,js,jsx,mjs,cjs}";

function job(name, glob, run, exclude = []) {
  return [
    `    - name: ${name}`,
    ...(glob ? [`      glob: "${glob}"`] : []),
    ...(exclude.length > 0 ? ["      exclude:", ...exclude.map((pattern) => `        - "${pattern}"`)] : []),
    `      run: ${run}`,
  ];
}

export function lefthookTemplate(packageJson, generated = []) {
  const scripts = packageJson?.scripts ?? {};
  const devDependencies = { ...packageJson?.dependencies, ...packageJson?.devDependencies };
  const hasOxlint = devDependencies.oxlint !== undefined;

  const fastJobs = (files) => [
    ...job("rules", sourceGlob, `node_modules/.bin/ast-grep scan ${files}`, generated),
    ...(hasOxlint ? job("oxlint", scriptGlob, `node_modules/.bin/oxlint --deny-warnings ${files}`) : []),
  ];

  const commitJobs = [
    ...fastJobs("{staged_files}"),
    ...(scripts["lint:types"] ? job("types", null, "npm run --silent lint:types") : []),
    ...(scripts["test:related"] ? job("tests", scriptGlob, "npm run --silent test:related -- {staged_files}") : []),
  ];

  const pushJobs = [
    ...job("rules", null, "node_modules/.bin/ast-grep scan"),
    ...(scripts.lint ? job("lint", null, "npm run --silent lint") : []),
    ...(scripts.test ? job("tests", null, "npm test --silent") : []),
    ...job("verification-coverage", null, "node .software-factory/bin/software-factory.mjs coverage"),
  ];

  return [
    "output:",
    "  - failure",
    "",
    "edit:",
    "  parallel: true",
    "  jobs:",
    ...fastJobs("{files}"),
    "",
    "pre-commit:",
    "  parallel: true",
    "  jobs:",
    ...commitJobs,
    "",
    "pre-push:",
    "  jobs:",
    ...pushJobs,
    "",
  ].join("\n");
}
