import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "../lib/env.js";
import { green, yellow, dim } from "../lib/colors.js";

const SECRET_LIKE = /secret|password|passwd|pwd|token|api[_-]?key|private/i;

export function runGenerate(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const envPath = path.join(cwd, opts.envFile || ".env");
  const outPath = path.join(cwd, opts.outFile || ".env.example");

  let text;
  try { text = fs.readFileSync(envPath, "utf8"); }
  catch (e) { console.error(`Cannot read ${envPath}: ${e.message}`); process.exit(1); }

  const { entries } = parseEnv(text);
  const lines = [];
  const seen = new Set();
  for (const e of entries) {
    if (seen.has(e.key)) continue;
    seen.add(e.key);
    const isSecret = SECRET_LIKE.test(e.key);
    const val = isSecret ? "" : e.value;
    const annotation = isSecret ? " # secret" : "";
    lines.push(`${e.key}=${val}${annotation}`);
  }

  const out = lines.join("\n") + "\n";
  if (opts.dryRun) {
    process.stdout.write(out);
    return { ok: true, content: out };
  }
  fs.writeFileSync(outPath, out);
  console.log(green(`✔ Wrote ${outPath}`));
  console.log(dim(`${entries.length} variables`));
  return { ok: true, content: out };
}
