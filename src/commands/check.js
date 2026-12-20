import fs from "node:fs";
import path from "node:path";
import { parseEnv, parseAnnotation, validateValue } from "../lib/env.js";
import { red, green, yellow, cyan, bold, dim } from "../lib/colors.js";

function read(p) {
  try { return fs.readFileSync(p, "utf8"); } catch { return null; }
}

export function runCheck(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const envPath = path.join(cwd, opts.envFile || ".env");
  const examplePath = path.join(cwd, opts.exampleFile || ".env.example");

  const envText = read(envPath);
  const exText = read(examplePath);

  if (envText === null && exText === null) {
    console.log(yellow("No .env or .env.example found in " + cwd));
    return { ok: true, issues: [] };
  }

  const env = envText !== null ? parseEnv(envText) : { entries: [], map: new Map() };
  const ex = exText !== null ? parseEnv(exText) : { entries: [], map: new Map() };

  const issues = [];
  const envKeys = new Set(env.map.keys());
  const exKeys = new Set(ex.map.keys());

  // Missing in .env (defined in example)
  for (const e of ex.entries) {
    if (!env.map.has(e.key)) {
      const ann = parseAnnotation(e.comment);
      if (ann.required !== false) {
        issues.push({ type: "missing", key: e.key, msg: "missing in .env (defined in .env.example)" });
      } else {
        issues.push({ type: "missing-optional", key: e.key, msg: "missing in .env (optional)" });
      }
    }
  }

  // Extra in .env (not in example)
  for (const key of envKeys) {
    if (!exKeys.has(key)) {
      issues.push({ type: "extra", key, msg: "present in .env but not in .env.example" });
    }
  }

  // Empty values
  for (const e of env.entries) {
    if (e.value === "") {
      issues.push({ type: "empty", key: e.key, msg: "empty value in .env" });
    }
  }

  // Type validation using example annotations
  const annByKey = new Map(ex.entries.map((e) => [e.key, parseAnnotation(e.comment)]));
  for (const e of env.entries) {
    const ann = annByKey.get(e.key);
    if (ann && ann.type && ann.type !== "string") {
      if (!validateValue(e.value, ann.type)) {
        issues.push({ type: "type", key: e.key, msg: `value "${e.value}" is not a valid ${ann.type}` });
      }
    }
  }

  // Print report
  console.log(bold("envguard check"));
  console.log(dim(`env: ${envPath}  example: ${examplePath}`));
  console.log("");

  if (issues.length === 0) {
    console.log(green("✔ No issues found."));
    return { ok: true, issues };
  }

  let errors = 0;
  let warnings = 0;
  for (const i of issues) {
    const isWarn = i.type === "missing-optional" || i.type === "extra" || i.type === "empty";
    if (isWarn) warnings++; else errors++;
    const color = isWarn ? yellow : red;
    const tag = isWarn ? "WARN" : "ERR ";
    console.log(color(`${tag}  ${i.key}: ${i.msg}`));
  }
  console.log("");
  console.log(`Summary: ${red(errors + " errors")}, ${yellow(warnings + " warnings")}`);
  return { ok: errors === 0, issues };
}
