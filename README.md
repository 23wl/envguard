# envguard

A small, zero-dependency CLI for keeping environment variables honest.

- **check** - compare `.env` against `.env.example`: missing, extra, empty, and type-mismatched values.
- **generate** - build a `.env.example` from `.env` with secrets masked.
- **scan** - scan source files for hardcoded secrets (API keys, tokens, private keys, ...).
- **init** - scaffold a starter `.env.example`.

## Install

envguard is not published to npm yet. Clone and link it locally:

```bash
git clone https://github.com/23wl/envguard.git
cd envguard
npm link
```

Then `envguard` is available on your PATH. To remove it later, run `npm unlink -g envguard`.

## Usage

```bash
envguard check                       # .env vs .env.example
envguard check --env .env.local      # custom env file
envguard generate                   # write .env.example
envguard generate --dry-run         # print to stdout
envguard scan                       # scan current dir
envguard scan --path src            # scan a folder
envguard init                       # scaffold .env.example
```

## Type annotations

Annotate variables in `.env.example` with a trailing comment:

```env
PORT=3000 # type:port,required
DATABASE_URL= # type:url,required,secret
JWT_SECRET=   # secret
```

Supported types: `string`, `number`, `boolean`, `url`, `email`, `port`.

`required` (default for listed keys) makes a missing variable an error; `optional` makes it a warning.

## Exit codes

`check` exits non-zero when errors are found, so it can gate CI.

## License

MIT
