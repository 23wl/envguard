const COMMANDS = ["check","generate","scan","init","fix","diff","sync","hook","completion"];
const FLAGS = ["--env","--example","--out","--path","--dry-run","--force","--cwd","--format","--all","--schema","--sort","--from","--to","--uninstall","-h","--help","-v","--version"];

export function runCompletion(opts = {}) {
  const shell = (opts._?.[1] || opts.shell || "bash").toLowerCase();
  if (shell === "bash" || shell === "zsh") {
    console.log(`_envguard() {
  local cur prev
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  COMPREPLY=( $(compgen -W "${COMMANDS.join(" ")} ${FLAGS.join(" ")}" -- "$cur") )
}
complete -F _envguard envguard`);
  } else if (shell === "fish") {
    for (const c of COMMANDS) console.log(`complete -c envguard -a ${c}`);
    for (const f of FLAGS) console.log(`complete -c envguard -l ${f.replace(/^--/,"")}`);
  } else if (shell === "powershell") {
    console.log(`Register-ArgumentCompleter -Native -CommandName envguard -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  @('${COMMANDS.join("','")}','${FLAGS.join("','")}') | Where-Object { $_ -like "$wordToComplete*" }
}`);
  } else {
    console.error("Unknown shell. Use bash, zsh, fish, or powershell.");
    process.exit(1);
  }
  return { ok: true };
}
