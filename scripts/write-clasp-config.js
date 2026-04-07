const fs = require("node:fs");
const path = require("node:path");

function parseArgs(argv) {
  return argv.reduce((acc, arg) => {
    if (!arg.startsWith("--")) return acc;

    const [rawKey, rawValue] = arg.slice(2).split("=");
    acc[rawKey.trim()] = rawValue ?? "";
    return acc;
  }, {});
}

const args = parseArgs(process.argv.slice(2));
const scriptId = args.scriptId || process.env.CLASP_SCRIPT_ID;
const rootDir = args.rootDir || process.env.CLASP_ROOT_DIR || "";
const outputPath = path.resolve(process.cwd(), args.output || ".clasp.json");

if (!scriptId) {
  throw new Error("Missing CLASP script id. Set CLASP_SCRIPT_ID or pass --scriptId=<id>.");
}

const config = {
  scriptId,
  rootDir,
  scriptExtensions: [".js", ".gs"],
  htmlExtensions: [".html"],
  jsonExtensions: [".json"],
  filePushOrder: [],
  skipSubdirectories: false,
};

fs.writeFileSync(outputPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
console.log(`clasp config written to ${outputPath}`);
