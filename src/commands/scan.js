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

// read ignore file
function loadIgnore(cwd) {
  const p = path.join(cwd, ".envguardignore");
  if (!fs.existsSync(p)) return [];
  try {
    return fs.readFileSync(p, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  } catch { return []; }
}

function isIgnored(rel, patterns) {
  for (const pat of patterns) {
    if (pat === rel) return true;
    // simple glob: * matches anything
    const re = new RegExp("^" + pat.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
    if (re.test(rel) || re.test(path.basename(rel))) return true;
  }
  return false;
}

export function runScan(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const target = path.resolve(cwd, opts.path || ".");
  const files = [];
  const stat = fs.statSync(target);
  if (stat.isFile()) files.push({ full: target, rel: path.basename(target) });
  else walk(target, target, files);

  const ignore = loadIgnore(cwd);
  const filtered = files.filter((f) => !isIgnored(f.rel, ignore));

  const format = opts.format || "text";
  const allFindings = [];

  for (const f of filtered) {
    let text;
    try { text = fs.readFileSync(f.full, "utf8"); }
    catch { continue; }
    if (text.includes("\u0000")) continue;
    const findings = scanText(text);
    if (findings.length === 0) continue;
    for (const fd of findings) allFindings.push({ file: f.rel, ...fd });
  }

  if (format === "json") {
    console.log(JSON.stringify({ findings: allFindings, count: allFindings.length }, null, 2));
    if (allFindings.length > 0) process.exitCode = 1;
    return { ok: allFindings.length === 0, findings: allFindings.length };
  }

  if (format === "sarif") {
    const sarif = {
      version: "2.1.0",
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      runs: [{
        tool: { driver: { name: "envguard", informationUri: "https://github.com/23wl/envguard" } },
        results: allFindings.map((f) => ({
          ruleId: f.name,
          level: f.severity === "high" ? "error" : "warning",
          message: { text: `${f.name}: ${f.match}` },
          locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: f.line } } }],
        })),
      }],
    };
    console.log(JSON.stringify(sarif, null, 2));
    if (allFindings.length > 0) process.exitCode = 1;
    return { ok: allFindings.length === 0, findings: allFindings.length };
  }

  console.log(bold("envguard scan"));
  console.log(dim(`scanning ${filtered.length} files under ${target}`));
  console.log("");

  if (allFindings.length === 0) {
    console.log(green("✔ No secrets detected."));
    return { ok: true, findings: 0 };
  }

  // group by file
  const byFile = new Map();
  for (const f of allFindings) {
    if (!byFile.has(f.file)) byFile.set(f.file, []);
    byFile.get(f.file).push(f);
  }
  for (const [file, list] of byFile) {
    console.log(cyan(file));
    for (const f of list) {
      const color = f.severity === "high" ? red : yellow;
      console.log(color(`  [${f.severity}] ${f.name} (line ${f.line}): ${f.match}`));
    }
  }
  console.log("");
  console.log(`Summary: ${red(allFindings.length + " findings")} in ${byFile.size} files`);
  return { ok: false, findings: allFindings.length };
}
