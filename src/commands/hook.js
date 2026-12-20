import fs from "node:fs";
import path from "node:path";
import { green, yellow, red } from "../lib/colors.js";

const HOOK = `#!/bin/sh
# envguard pre-commit hook
npx --no-install envguard check || exit 1
npx --no-install envguard scan || exit 1
`;

export function runHook(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const gitDir = path.join(cwd, ".git");
  if (!fs.existsSync(gitDir)) { console.error("Not a git repository."); process.exit(1); }
  const hooksDir = path.join(gitDir, "hooks");
  fs.mkdirSync(hooksDir, { recursive: true });
  const hookPath = path.join(hooksDir, "pre-commit");
  const action = opts._?.[1] || opts.action || "install";

  if (action === "uninstall" || opts.uninstall) {
    if (fs.existsSync(hookPath)) {
      const content = fs.readFileSync(hookPath, "utf8");
      if (content.includes("envguard")) {
        fs.unlinkSync(hookPath);
        console.log(green("✔ Removed envguard pre-commit hook."));
      } else {
        console.log(yellow("Hook exists but was not created by envguard; left untouched."));
      }
    } else {
      console.log(yellow("No pre-commit hook found."));
    }
    return { ok: true };
  }

  // install
  if (fs.existsSync(hookPath)) {
    const content = fs.readFileSync(hookPath, "utf8");
    if (!content.includes("envguard")) {
      fs.writeFileSync(hookPath, content.trimEnd() + "\n" + HOOK);
      console.log(green("✔ Appended envguard to existing pre-commit hook."));
    } else {
      console.log(yellow("envguard hook already installed."));
    }
  } else {
    fs.writeFileSync(hookPath, HOOK);
    try { fs.chmodSync(hookPath, 0o755); } catch {}
    console.log(green("✔ Installed envguard pre-commit hook."));
  }
  return { ok: true };
}
