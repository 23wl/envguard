# envguard

A small, zero-dependency CLI for keeping environment variables honest.

- **check** - compare `.env` against `.env.example`: missing, extra, empty, and type-mismatched values.
- **generate** - build a `.env.example` from `.env` with secrets masked.
- **scan** - scan source files for hardcoded secrets (API keys, tokens, private keys, ...).
- **init** - scaffold a starter `.env.example`.
- **fix** - add missing keys to `.env` from `.env.example`.
- **diff / sync** - compare or copy keys between two env files.
- **hook** - install a git pre-commit hook running check + scan.
- **completion** - print shell completion scripts.

## Install

envguard is not published to npm yet. Install from git:

```bash
npm install -g git+https://github.com/23wl/envguard.git
# or run without installing
npx github:23wl/envguard check
```

Or clone and link locally:

```bash
git clone https://github.com/23wl/envguard.git
cd envguard
npm link
```

To remove a linked install, run `npm unlink -g envguard`.

## Usage

```bash
envguard check                       # .env vs .env.example
envguard check --all                # every .env.example under the tree
envguard check --format json        # machine-readable output
envguard generate                   # write .env.example
envguard generate --dry-run         # print to stdout
envguard scan                       # scan current dir
envguard scan --path src            # scan a folder
envguard scan --format sarif        # SARIF for code scanning
envguard fix --sort                 # add missing keys, sorted
envguard diff .env .env.production  # compare two env files
envguard sync --from .env --to .env.local
envguard init                       # scaffold .env.example
envguard hook install               # add pre-commit hook
envguard completion bash            # shell completion
```

## Type annotations

Annotate variables in `.env.example` with a trailing comment:

```env
PORT=3000 # type:port,required
DATABASE_URL= # type:url,required,secret
JWT_SECRET=   # secret
```

Supported types: `string`, `number`, `boolean`, `url`, `email`, `port`.

Variables without an annotation are required by default. Use `optional` to make a missing variable a warning.

## Schema file

For richer validation, add a `.env.schema` JSON file:

```json
{
  "PORT": { "type": "port", "min": 1024 },
  "NODE_ENV": { "type": "string", "enum": ["development", "production", "test"] }
}
```

## Ignoring false positives

Add `# envguard-ignore` to a line to skip it during scan, or list paths in a `.envguardignore` file.

## Config file

Defaults can be set in `.envguardrc.json`:

```json
{ "envFile": ".env", "format": "json" }
```

## Exit codes

`check` and `scan` exit non-zero when problems are found, so they can gate CI.

## License

MIT
