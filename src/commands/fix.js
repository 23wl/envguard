import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "../lib/env.js";
import { green, yellow, dim } from "../lib/colors.js";

function read(p) { try { return fs.readFileSync(p, "utf8"); } catch { return null; } }

export function runFix(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const envPath = path.join(cwd, opts.envFile || ".env");
  const examplePath = path.join(cwd, opts.exampleFile || ".env.example");

  const envText = read(envPath);
  const exText = read(examplePath);
  if (exText === null) { console.error("No .env.example found."); process.exit(1); }

  const env = envText !== null ? parseEnv(envText) : { entries: [], map: new Map() };
  const ex = parseEnv(exText);

  // build map of existing
  const existing = new Map(env.map);
  const out = [];
  // preserve order: example keys first, then extras
  const keys = [];
  for (const e of ex.entries) if (!keys.includes(e.key)) keys.push(e.key);
  for (const k of existing.keys()) if (!keys.includes(k)) keys.push(k);

  if (opts.sort) keys.sort();

  for (const k of keys) {
    if (existing.has(k)) {
      // find original line? just rewrite value from env
      const v = existing.get(k);
      out.push(`${k}=${v}`);
    } else {
      // from example default (non-secret placeholder) or empty
      const exEntry = ex.entries.find((e) => e.key === k);
      const defaultVal = exEntry && exEntry.value ? exEntry.value : "";
      out.push(`${k}=${defaultVal}`);
    }
  }

  const content = out.join("\n") + "\n";
  if (opts.dryRun) { process.stdout.write(content); return { ok: true }; }
  fs.writeFileSync(envPath, content);
  const added = keys.filter((k) => !existing.has(k)).length;
  console.log(green(`✔ Wrote ${envPath}`));
  console.log(dim(`added ${added} missing key(s), ${keys.length} total`));
  return { ok: true };
}
