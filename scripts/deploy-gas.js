const { spawnSync } = require("node:child_process");

const claspCommand = process.platform === "win32" ? "clasp.cmd" : "clasp";

function runClasp(args) {
  const result = spawnSync(claspCommand, args, {
    stdio: "pipe",
    encoding: "utf8",
    cwd: process.cwd(),
  });

  if (result.status !== 0) {
    const output = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
    throw new Error(output || `clasp ${args.join(" ")} failed`);
  }

  return [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
}

function parseJsonEnv(name, fallbackValue) {
  const rawValue = process.env[name];
  if (!rawValue) return fallbackValue;

  try {
    return JSON.parse(rawValue);
  } catch (error) {
    throw new Error(`Environment variable ${name} does not contain valid JSON.`);
  }
}

const deploymentId = process.env.GAS_DEPLOYMENT_ID;
if (!deploymentId) {
  throw new Error("Missing GAS_DEPLOYMENT_ID.");
}

const description =
  process.env.DEPLOY_DESCRIPTION ||
  `${process.env.GITHUB_REPOSITORY || "local"}@${process.env.GITHUB_SHA || "manual"}`;
const environmentConfig = parseJsonEnv("GAS_ENV_CONFIG_JSON", null);
const postDeployFunction = process.env.GAS_POST_DEPLOY_FUNCTION || "";
const postDeployParams = parseJsonEnv("GAS_POST_DEPLOY_PARAMS_JSON", []);

console.log(runClasp(["push", "--force"]));

if (environmentConfig) {
  console.log(runClasp(["run", "configureEnvironment", "--params", JSON.stringify([environmentConfig])]));
}

if (postDeployFunction) {
  console.log(runClasp(["run", postDeployFunction, "--params", JSON.stringify(postDeployParams)]));
}

const versionOutput = runClasp(["version", description]);
const versionMatch = versionOutput.match(/Created version (\d+)/i);
if (!versionMatch) {
  throw new Error(`Could not determine created version number from output: ${versionOutput}`);
}

const versionNumber = versionMatch[1];
console.log(versionOutput);
console.log(
  runClasp([
    "deploy",
    "--deploymentId",
    deploymentId,
    "--versionNumber",
    versionNumber,
    "--description",
    description,
  ])
);
