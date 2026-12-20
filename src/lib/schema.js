import fs from "node:fs";
import path from "node:path";
import { validateValue } from "./env.js";

export function loadSchema(opts) {
  const cwd = opts.cwd || process.cwd();
  const schemaPath = opts.schema ? path.resolve(cwd, opts.schema) : path.join(cwd, ".env.schema");
  if (!fs.existsSync(schemaPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  } catch {
    return null;
  }
}

export function validateAgainstSchema(value, rule) {
  if (!rule) return true;
  const type = rule.type || "string";
  // reuse env validateValue by importing lazily
  if (rule.type && !validateValue(value, type)) return false;
  if (rule.pattern) {
    try { if (!new RegExp(rule.pattern).test(value)) return false; } catch { /* ignore */ }
  }
  if (rule.enum && !rule.enum.includes(value)) return false;
  if (rule.min !== undefined && Number(value) < rule.min) return false;
  if (rule.max !== undefined && Number(value) > rule.max) return false;
  if (rule.minLength !== undefined && value.length < rule.minLength) return false;
  if (rule.maxLength !== undefined && value.length > rule.maxLength) return false;
  return true;
}

