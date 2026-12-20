// Parse a .env file into an ordered list of entries and a key->value map.
// Supports comments (#), blank lines, quoted values, and inline type annotations
// in a trailing comment: KEY=value # type:number,required

export function parseEnv(text) {
  const entries = []; // { key, value, raw, comment, line }
  const map = new Map();
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let rest = line.slice(eq + 1);
    // split off trailing comment (not inside quotes)
    let value = rest;
    let comment = "";
    const hashIdx = findCommentIndex(rest);
    if (hashIdx !== -1) {
      comment = rest.slice(hashIdx + 1).trim();
      value = rest.slice(0, hashIdx).trim();
    } else {
      value = rest.trim();
    }
    value = unquote(value);
    const entry = { key, value, comment, line: i + 1 };
    entries.push(entry);
    if (!map.has(key)) map.set(key, value);
  }
  return { entries, map };
}

function findCommentIndex(s) {
  // find a # not inside quotes
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inSingle) {
      if (c === "'") inSingle = false;
    } else if (inDouble) {
      if (c === '"') inDouble = false;
    } else {
      if (c === "'") inSingle = true;
      else if (c === '"') inDouble = true;
      else if (c === "#") return i;
    }
  }
  return -1;
}

function unquote(v) {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

// Parse an annotation string like "type:number,required" or "required,type:url"
// Variables with no annotation are required by default.
export function parseAnnotation(comment) {
  const ann = { type: "string", required: true, secret: false };
  if (!comment) return ann;
  const parts = comment.split(/[,\s]+/).filter(Boolean);
  for (const p of parts) {
    const [k, v] = p.split(":");
    const key = (k || "").toLowerCase();
    const val = v ? v.toLowerCase() : "";
    if (key === "type" && val) ann.type = val;
    else if (key === "required" || p.toLowerCase() === "required") ann.required = true;
    else if (key === "secret" || p.toLowerCase() === "secret") ann.secret = true;
    else if (key === "optional") ann.required = false;
  }
  return ann;
}

export function validateValue(value, type) {
  switch (type) {
    case "number":
    case "int":
    case "integer":
      return /^-?\d+(\.\d+)?$/.test(value.trim());
    case "boolean":
    case "bool":
      return /^(true|false|1|0|yes|no)$/i.test(value.trim());
    case "url":
      try { new URL(value.trim()); return true; } catch { return false; }
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    case "port":
      return /^\d+$/.test(value.trim()) && Number(value.trim()) >= 0 && Number(value.trim()) <= 65535;
    case "string":
    default:
      return true;
  }
}
