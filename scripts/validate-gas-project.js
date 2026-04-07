const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const rootDir = process.cwd();
const ignoredDirectories = new Set([".git", "_tmp_backup", "_tmp_clones"]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) return [];
      return walk(fullPath);
    }
    return [fullPath];
  });
}

function runNodeCheck(filePath) {
  const result = spawnSync(process.execPath, ["--check", filePath], {
    encoding: "utf8",
    cwd: rootDir,
  });

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `Syntax validation failed for ${filePath}`);
  }
}

const manifestPath = path.join(rootDir, "appsscript.json");
if (!fs.existsSync(manifestPath)) {
  throw new Error("Missing appsscript.json");
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
if (manifest.runtimeVersion !== "V8") {
  throw new Error('appsscript.json must keep "runtimeVersion": "V8"');
}

if (!manifest.webapp) {
  throw new Error("appsscript.json must define webapp deployment settings");
}

const jsFiles = walk(rootDir).filter((filePath) => filePath.endsWith(".js"));
if (jsFiles.length === 0) {
  throw new Error("No JavaScript source files were found");
}

jsFiles.forEach(runNodeCheck);
console.log(`Validated ${jsFiles.length} JavaScript files and appsscript.json`);
