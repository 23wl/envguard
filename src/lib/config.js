import fs from "node:fs";
import path from "node:path";

const FILES = [".envguardrc", ".envguardrc.json", "envguard.config.json"];

export function loadConfig(cwd) {
  let dir = cwd;
  while (true) {
    for (const f of FILES) {
      const p = path.join(dir, f);
      if (fs.existsSync(p)) {
        try {
          const raw = fs.readFileSync(p, "utf8");
          if (f === ".envguardrc") {
            // allow JSON or simple key=value
            try { return JSON.parse(raw); } catch { return parseKeyValue(raw); }
          }
          return JSON.parse(raw);
        } catch { /* ignore */ }
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return {};
}

function parseKeyValue(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
  }
  return out;
}

export function mergeOpts(opts, config) {
  const out = { ...opts };
  if (config.envFile && !opts.envFile) out.envFile = config.envFile;
  if (config.exampleFile && !opts.exampleFile) out.exampleFile = config.exampleFile;
  if (config.path && !opts.path) out.path = config.path;
  if (config.format && !opts.format) out.format = config.format;
  if (config.schema && !opts.schema) out.schema = config.schema;
  if (config.cwd && !opts.cwd) out.cwd = config.cwd;
  return out;
}
