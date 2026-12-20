import { runCheck } from "./commands/check.js";
import { runGenerate } from "./commands/generate.js";
import { runScan } from "./commands/scan.js";
import { runInit } from "./commands/init.js";

const HELP = `envguard - validate .env files and scan for leaked secrets

Usage:
  envguard <command> [options]

Commands:
  check     Compare .env with .env.example (default command)
  generate  Generate .env.example from .env (values masked)
  scan      Scan source files for hardcoded secrets
  init      Create a starter .env.example

Options:
  --env <file>       .env file (default .env)
  --example <file>   example file (default .env.example)
  --out <file>       output file for generate/init
  --path <dir>       directory to scan (default .)
  --dry-run          print generated content instead of writing
  --force            overwrite existing files
  --cwd <dir>        working directory
  -h, --help         show this help
  -v, --version      show version

Examples:
  envguard check
  envguard generate
  envguard scan --path src
  envguard init
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { opts.help = true; }
    else if (a === "-v" || a === "--version") { opts.version = true; }
    else if (a === "--env") { opts.envFile = argv[++i]; }
    else if (a === "--example") { opts.exampleFile = argv[++i]; }
    else if (a === "--out") { opts.outFile = argv[++i]; }
    else if (a === "--path") { opts.path = argv[++i]; }
    else if (a === "--dry-run") { opts.dryRun = true; }
    else if (a === "--force") { opts.force = true; }
    else if (a === "--cwd") { opts.cwd = argv[++i]; }
    else if (a.startsWith("--")) { /* ignore unknown */ }
    else { opts._.push(a); }
  }
  return opts;
}

export async function main(argv) {
  const opts = parseArgs(argv);
  if (opts.version) { console.log("1.0.0"); return; }
  if (opts.help) { console.log(HELP); return; }

  const cmd = opts._[0] || "check";
  let result;
  switch (cmd) {
    case "check": result = runCheck(opts); break;
    case "generate": result = runGenerate(opts); break;
    case "scan": result = runScan(opts); break;
    case "init": result = runInit(opts); break;
    default:
      console.error(`Unknown command: ${cmd}`);
      console.log(HELP);
      process.exit(1);
  }
  if (result && result.ok === false) process.exitCode = 1;
}
