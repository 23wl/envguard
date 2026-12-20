// Minimal ANSI color helpers. Disabled when not a TTY or NO_COLOR is set.
const enabled = process.stdout.isTTY && !process.env.NO_COLOR;

function wrap(code) {
  return (s) => (enabled ? `\x1b[${code}m${s}\x1b[0m` : String(s));
}

export const red = wrap("31");
export const green = wrap("32");
export const yellow = wrap("33");
export const cyan = wrap("36");
export const bold = wrap("1");
export const dim = wrap("2");
