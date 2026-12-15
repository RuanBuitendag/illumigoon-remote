export const columns = {
  beforeMerge: "every repo",
  integration: "every repo",
  release: "repos that are deployed somewhere, firmware included",
  production: "repos with users other than Ruan",
};

export const kinds = [
  ["unit", "beforeMerge"],
  ["functional", "beforeMerge"],
  ["component", "beforeMerge"],
  ["fuzz", "beforeMerge"],
  ["property", "beforeMerge"],
  ["formal", "beforeMerge"],
  ["staticAnalysis", "beforeMerge"],
  ["mutation", "beforeMerge"],
  ["coverage", "beforeMerge"],
  ["benchmark", "beforeMerge"],
  ["contract", "beforeMerge"],
  ["lint", "beforeMerge"],
  ["acceptance", "beforeMerge"],
  ["regression", "beforeMerge"],
  ["smoke", "beforeMerge"],
  ["usability", "beforeMerge"],
  ["userInterface", "beforeMerge"],
  ["penetration", "beforeMerge"],
  ["threatModel", "beforeMerge"],
  ["performance", "beforeMerge"],
  ["integration", "integration"],
  ["tapCompare", "integration"],
  ["load", "integration"],
  ["shadowing", "integration"],
  ["config", "integration"],
  ["soak", "integration"],
  ["canary", "release"],
  ["releaseMonitoring", "release"],
  ["trafficShaping", "release"],
  ["featureFlags", "release"],
  ["exceptionTracking", "release"],
  ["teeing", "production"],
  ["profiling", "production"],
  ["logsAndEvents", "production"],
  ["chaos", "production"],
  ["productionMonitoring", "production"],
  ["abTests", "production"],
  ["tracing", "production"],
  ["dynamicExploration", "production"],
  ["realUserMonitoring", "production"],
  ["auditing", "production"],
  ["onCall", "production"],
].map(([name, column]) => ({ name, column }));

export function requiredKinds(project) {
  return kinds.filter(({ column }) => {
    if (column === "release") return project.deployed === true;
    if (column === "production") return project.otherUsers === true;
    return true;
  });
}
