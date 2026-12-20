import fs from "node:fs";
import path from "node:path";
import { parseEnv, parseAnnotation, validateValue } from "../lib/env.js";
import { loadSchema, validateAgainstSchema } from "../lib/schema.js";
import { red, green, yellow, cyan, bold, dim } from "../lib/colors.js";

function read(p) {
  try { return fs.readFileSync(p, "utf8"); } catch { return null; }
}

function annotateRequiredDefault(exEntries) {
  // unannotated already required by default via parseAnnotation
  return exEntries;
}

export function runCheck(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const envFile = opts.envFile || ".env";
  const exampleFile = opts.exampleFile || ".env.example";
  const schema = loadSchema(opts);

  const envPath = path.join(cwd, envFile);
  const examplePath = path.join(cwd, exampleFile);

  const envText = read(envPath);
  const exText = read(examplePath);

  if (envText === null && exText === null) {
    if (opts.format === "json") console.log(JSON.stringify({ ok: true, issues: [] }));
    else console.log(yellow("No .env or .env.example found in " + cwd));
    return { ok: true, issues: [] };
  }

  const env = envText !== null ? parseEnv(envText) : { entries: [], map: new Map() };
  const ex = exText !== null ? parseEnv(exText) : { entries: [], map: new Map() };

  const issues = [];
  const envKeys = new Set(env.map.keys());
  const exKeys = new Set(ex.map.keys());

  for (const e of ex.entries) {
    if (!env.map.has(e.key)) {
      const ann = parseAnnotation(e.comment);
      const rule = schema && schema[e.key];
      const required = rule ? rule.required !== false : ann.required !== false;
      if (required) issues.push({ type: "missing", key: e.key, msg: "missing in .env (defined in .env.example)" });
      else issues.push({ type: "missing-optional", key: e.key, msg: "missing in .env (optional)" });
    }
  }

  for (const key of envKeys) {
    if (!exKeys.has(key)) {
      issues.push({ type: "extra", key, msg: "present in .env but not in .env.example" });
    }
  }

  for (const e of env.entries) {
    if (e.value === "") {
      issues.push({ type: "empty", key: e.key, msg: "empty value in .env" });
    }
  }

  const annByKey = new Map(ex.entries.map((e) => [e.key, parseAnnotation(e.comment)]));
  for (const e of env.entries) {
    const ann = annByKey.get(e.key) || { type: "string", required: true };
    const rule = schema && schema[e.key];
    const type = (rule && rule.type) || ann.type || "string";
    if (type && type !== "string") {
      if (!validateValue(e.value, type)) {
        issues.push({ type: "type", key: e.key, msg: `value "${e.value}" is not a valid ${type}` });
      }
    }
    if (rule) {
      if (!validateAgainstSchema(e.value, rule)) {
        issues.push({ type: "schema", key: e.key, msg: `value "${e.value}" failed schema validation` });
      }
    }
  }

  // required check for keys present but empty? already empty warning

  if (opts.format === "json") {
    const errors = issues.filter((i) => i.type !== "missing-optional" && i.type !== "extra" && i.type !== "empty").length;
    console.log(JSON.stringify({ ok: errors === 0, issues }, null, 2));
    return { ok: errors === 0, issues };
  }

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

export function runCheckAll(opts = {}) {
  // walk for .env.example files
  const cwd = opts.cwd || process.cwd();
  const results = [];
  function walk(dir) {
    let items;
    try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const it of items) {
      if (it.name === "node_modules" || it.name === ".git") continue;
      const full = path.join(dir, it.name);
      if (it.isDirectory()) walk(full);
      else if (it.name === ".env.example") {
        const dir2 = path.dirname(full);
        const r = runCheck({ ...opts, cwd: dir2, envFile: ".env", exampleFile: ".env.example", all: false });
        results.push({ dir: dir2, ok: r.ok });
      }
    }
  }
  walk(cwd);
  const allOk = results.every((r) => r.ok);
  if (!allOk) process.exitCode = 1;
  return { ok: allOk, results };
}
