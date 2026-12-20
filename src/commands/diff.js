import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "../lib/env.js";
import { red, green, yellow, cyan, bold, dim } from "../lib/colors.js";

function read(p) { try { return fs.readFileSync(p, "utf8"); } catch { return null; } }

export function runDiff(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const a = opts.from || opts._?.[1] || ".env";
  const b = opts.to || opts._?.[2] || ".env.example";
  const textA = read(path.resolve(cwd, a));
  const textB = read(path.resolve(cwd, b));
  if (textA === null || textB === null) { console.error("Both files must exist."); process.exit(1); }
  const A = parseEnv(textA).map;
  const B = parseEnv(textB).map;

  console.log(bold(`diff ${a}  ${b}`));
  console.log("");

  let changes = 0;
  const allKeys = new Set([...A.keys(), ...B.keys()]);
  for (const k of [...allKeys].sort()) {
    if (A.has(k) && !B.has(k)) {
      console.log(red(`- ${k} (only in ${a})`));
      changes++;
    } else if (!A.has(k) && B.has(k)) {
      console.log(green(`+ ${k} (only in ${b})`));
      changes++;
    } else if (A.get(k) !== B.get(k)) {
      console.log(yellow(`~ ${k} (values differ)`));
      changes++;
    }
  }
  if (changes === 0) console.log(green("✔ No differences."));
  else console.log(dim(`\n${changes} difference(s)`));
  return { ok: changes === 0, changes };
}

export function runSync(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const fromPath = path.resolve(cwd, opts.from || ".env");
  const toPath = path.resolve(cwd, opts.to || ".env.local");
  const textFrom = read(fromPath);
  if (textFrom === null) { console.error("Source file not found."); process.exit(1); }
  const from = parseEnv(textFrom).map;
  let toText = read(toPath);
  const to = toText !== null ? parseEnv(toText).map : new Map();
  const lines = toText !== null ? toText.split(/\r?\n/) : [];
  // add missing keys
  let added = 0;
  for (const [k, v] of from) {
    if (!to.has(k)) {
      lines.push(`${k}=${v}`);
      added++;
    }
  }
  fs.writeFileSync(toPath, lines.join("\n") + "\n");
  console.log(green(`✔ Synced ${added} key(s) into ${opts.to || ".env.local"}`));
  return { ok: true, added };
}
