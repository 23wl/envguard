import { runCheck, runCheckAll } from "./commands/check.js";
import { runGenerate } from "./commands/generate.js";
import { runScan } from "./commands/scan.js";
import { runInit } from "./commands/init.js";
import { runFix } from "./commands/fix.js";
import { runDiff, runSync } from "./commands/diff.js";
import { runHook } from "./commands/hook.js";
import { runCompletion } from "./commands/completion.js";
import { loadConfig, mergeOpts } from "./lib/config.js";

const HELP = `envguard - validate .env files and scan for leaked secrets

Usage:
  envguard <command> [options]

Commands:
  check        Compare .env with .env.example (default command)
  generate     Generate .env.example from .env (values masked)
  scan         Scan source files for hardcoded secrets
  init         Create a starter .env.example
  fix          Add missing keys to .env from .env.example
  diff         Diff two env files
  sync         Copy missing keys from one env file to another
  hook         Install/uninstall a git pre-commit hook
  completion   Print shell completion script

Options:
  --env <file>       .env file (default .env)
  --example <file>   example file (default .env.example)
  --out <file>       output file for generate/init
  --path <dir>       directory to scan (default .)
  --from <file>      source file for diff/sync
  --to <file>        target file for diff/sync
  --format <fmt>     output format: text, json, sarif
  --all              check every .env.example under the tree
  --schema <file>    schema file (default .env.schema)
  --sort             sort keys (fix)
  --uninstall        remove hook
  --dry-run          print generated content instead of writing
  --force            overwrite existing files
  --cwd <dir>        working directory
  -h, --help         show this help
  -v, --version      show version

Examples:
  envguard check
  envguard check --all
  envguard check --format json
  envguard generate
  envguard scan --format sarif
  envguard fix --sort
  envguard diff .env .env.production
  envguard sync --from .env --to .env.local
  envguard hook install
  envguard completion bash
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
    else if (a === "--from") { opts.from = argv[++i]; }
    else if (a === "--to") { opts.to = argv[++i]; }
    else if (a === "--format") { opts.format = argv[++i]; }
    else if (a === "--schema") { opts.schema = argv[++i]; }
    else if (a === "--all") { opts.all = true; }
    else if (a === "--sort") { opts.sort = true; }
    else if (a === "--uninstall") { opts.uninstall = true; }
    else if (a === "--dry-run") { opts.dryRun = true; }
    else if (a === "--force") { opts.force = true; }
    else if (a === "--cwd") { opts.cwd = argv[++i]; }
    else if (a.startsWith("--")) { /* ignore unknown */ }
    else { opts._.push(a); }
  }
  return opts;
}

export async function main(argv) {
  const rawOpts = parseArgs(argv);
  if (rawOpts.version) { console.log("1.0.0"); return; }
  if (rawOpts.help) { console.log(HELP); return; }

  const cwd = rawOpts.cwd || process.cwd();
  const config = loadConfig(cwd);
  const opts = mergeOpts(rawOpts, config);
  if (!opts.cwd) opts.cwd = cwd;

  const cmd = opts._[0] || "check";
  let result;
  switch (cmd) {
    case "check":
      if (opts.all) result = runCheckAll(opts);
      else result = runCheck(opts);
      break;
    case "generate": result = runGenerate(opts); break;
    case "scan": result = runScan(opts); break;
    case "init": result = runInit(opts); break;
    case "fix": result = runFix(opts); break;
    case "diff": result = runDiff(opts); break;
    case "sync": result = runSync(opts); break;
    case "hook": result = runHook(opts); break;
    case "completion": result = runCompletion(opts); break;
    default:
      console.error(`Unknown command: ${cmd}`);
      console.log(HELP);
      process.exit(1);
  }
  if (result && result.ok === false) process.exitCode = 1;
}
