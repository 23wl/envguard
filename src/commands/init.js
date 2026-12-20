import fs from "node:fs";
import path from "node:path";
import { green, yellow, dim } from "../lib/colors.js";

const TEMPLATE = `# Environment variables for this project.
# Copy to .env and fill in real values. Never commit .env.

# Server
PORT=3000 # type:port,required
NODE_ENV=development # type:string,required

# Database
DATABASE_URL= # type:url,required,secret

# Auth
JWT_SECRET= # type:string,required,secret
`;

export function runInit(opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const outPath = path.join(cwd, opts.outFile || ".env.example");
  if (fs.existsSync(outPath) && !opts.force) {
    console.log(yellow(`${outPath} already exists. Use --force to overwrite.`));
    return { ok: false };
  }
  fs.writeFileSync(outPath, TEMPLATE);
  console.log(green(`✔ Created ${outPath}`));
  console.log(dim("Edit it to match your project, then run: envguard generate (to refresh from .env)"));
  return { ok: true };
}
