// Heuristic secret patterns. Each: { name, regex, severity }
export const SECRET_PATTERNS = [
  { name: "AWS Access Key", regex: /AKIA[0-9A-Z]{16}/g, severity: "high" },
  { name: "AWS Secret Key", regex: /(?:aws_secret_access_key|aws secret)\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})["']?/gi, severity: "high" },
  { name: "GitHub Token", regex: /gh[pousr]_[A-Za-z0-9]{36,}/g, severity: "high" },
  { name: "GitHub Classic Token", regex: /ghp_[A-Za-z0-9]{36}/g, severity: "high" },
  { name: "Private Key", regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g, severity: "high" },
  { name: "JWT", regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, severity: "medium" },
  { name: "Slack Token", regex: /xox[baprs]-[A-Za-z0-9-]{10,}/g, severity: "high" },
  { name: "Stripe Secret Key", regex: /sk_(live|test)_[A-Za-z0-9]{24,}/g, severity: "high" },
  { name: "Google API Key", regex: /AIza[0-9A-Za-z_-]{35}/g, severity: "high" },
  { name: "Generic Password", regex: /(password|passwd|pwd)\s*[:=]\s*["'][^"':]{6,}["']/gi, severity: "medium" },
  { name: "Generic Secret", regex: /(secret|api[_-]?key|token)\s*[:=]\s*["'][^"']{8,}["']/gi, severity: "medium" },
  { name: "Database URL with creds", regex: /(postgres|mysql|mongodb|redis):\/\/[^:\s]+:[^@\s]+@/gi, severity: "high" },
];

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", "vendor", ".venv", "venv"]);
const SKIP_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pdf", ".zip", ".tar", ".gz", ".lock", ".map"]);

export function shouldSkipPath(p) {
  const parts = p.split(/[\\/]/);
  if (parts.some((seg) => SKIP_DIRS.has(seg))) return true;
  const dot = p.lastIndexOf(".");
  if (dot !== -1) {
    const ext = p.slice(dot).toLowerCase();
    if (SKIP_EXT.has(ext)) return true;
  }
  return false;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === "\n") line++;
  }
  return line;
}

function lineTextAt(text, index) {
  const start = text.lastIndexOf("\n", index - 1) + 1;
  let end = text.indexOf("\n", index);
  if (end === -1) end = text.length;
  return text.slice(start, end);
}

export function scanText(text) {
  const findings = [];
  for (const pat of SECRET_PATTERNS) {
    pat.regex.lastIndex = 0;
    let m;
    while ((m = pat.regex.exec(text)) !== null) {
      const line = lineNumberAt(text, m.index);
      const lt = lineTextAt(text, m.index);
      if (/envguard-ignore/.test(lt)) continue;
      findings.push({ name: pat.name, severity: pat.severity, match: m[0].slice(0, 60), line });
      if (findings.length > 1000) break;
    }
  }
  return findings;
}
