import fs from "node:fs";
import path from "node:path";
import { shouldSkipPath, scanText } from "../lib/secrets.js";
import { red, yellow, green, bold, dim, cyan } from "../lib/colors.js";

function walk(dir, base, out) {
  let items;
  try { items = fs.readdirSync(dir, { withFileTypes: true }); }
  catch { return; }
  for (const it of items) {
    const full = path.join(dir, it.name);
    const rel = path.relative(base, full);
    if (shouldSkipPath(rel)) continue;
    if (it.isDirectory()) walk(full, base, out);
    else if (it.isFile()) out.push({ full, rel });
  }
}

export function runScan(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const target = path.resolve(cwd, opts.path || ".");
  const files = [];
  const stat = fs.statSync(target);
  if (stat.isFile()) files.push({ full: target, rel: path.basename(target) });
  else walk(target, target, files);

  console.log(bold("envguard scan"));
  console.log(dim(`scanning ${files.length} files under ${target}`));
  console.log("");

  let total = 0;
  let fileHits = 0;
  const results = [];
  for (const f of files) {
    let text;
    try { text = fs.readFileSync(f.full, "utf8"); }
    catch { continue; }
    // skip binary-ish
    if (text.includes("\u0000")) continue;
    const findings = scanText(text);
    if (findings.length === 0) continue;
    fileHits++;
    total += findings.length;
    results.push({ file: f.rel, findings });
  }

  if (results.length === 0) {
    console.log(green("✔ No secrets detected."));
    return { ok: true, findings: 0 };
  }

  for (const r of results) {
    console.log(cyan(r.file));
    for (const f of r.findings) {
      const color = f.severity === "high" ? red : yellow;
      console.log(color(`  [${f.severity}] ${f.name}: ${f.match}`));
    }
  }
  console.log("");
  console.log(`Summary: ${red(total + " findings")} in ${fileHits} files`);
  return { ok: false, findings: total };
}
