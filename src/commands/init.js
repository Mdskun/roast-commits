import * as ui from '../print.js';

const GUARD = "''|_roast_*|roast\\ *|*ROAST_SILENT*";

export const BASH_HOOK = `# roast-commits: roast every command after it finishes (add to ~/.bashrc)
_roast_installed() {
  local p
  if [[ "$(declare -p PROMPT_COMMAND 2>/dev/null)" == "declare -a"* ]]; then
    for p in "\${PROMPT_COMMAND[@]}"; do [[ "$p" == *_roast_after* ]] && return 0; done
    return 1
  fi
  [[ "\${PROMPT_COMMAND:-}" == *_roast_after* ]]
}
if ! _roast_installed; then
  _roast_bin="\${ROAST_BIN:-roast}"
  _roast_rc=0
  _roast_status() { _roast_rc=$?; }
  _roast_after() {
    local rc="\${_roast_rc:-0}" cmd hist
    _roast_rc=0
    if [ -n "\${ROAST_SILENT:-}" ] || [ -n "\${ROAST_ACTIVE:-}" ]; then return; fi
    hist="$(history 1 2>/dev/null)" || return
    if [[ "$hist" =~ ^[[:space:]]*[0-9]+[[:space:]]+(.*)$ ]]; then
      cmd="\${BASH_REMATCH[1]}"
    else
      return
    fi
    case "$cmd" in ${GUARD}) return ;; esac
    ROAST_EXIT="$rc" ROAST_ACTIVE=1 command "$_roast_bin" --no-ai this "$cmd" 2>/dev/null || true
  }
  if [[ "$(declare -p PROMPT_COMMAND 2>/dev/null)" == "declare -a"* ]]; then
    PROMPT_COMMAND=("_roast_status" "\${PROMPT_COMMAND[@]}" "_roast_after")
  else
    PROMPT_COMMAND="_roast_status\${PROMPT_COMMAND:+;$PROMPT_COMMAND};_roast_after"
  fi
fi`;

export const ZSH_HOOK = `# roast-commits: roast every command after it finishes (add to ~/.zshrc)
autoload -Uz add-zsh-hook
add-zsh-hook -d preexec _roast_preexec 2>/dev/null
add-zsh-hook -d precmd _roast_precmd 2>/dev/null
_roast_bin="\${ROAST_BIN:-roast}"
_roast_cmd=""
_roast_preexec() { _roast_cmd="$1"; }
_roast_precmd() {
  local cmd="\${_roast_cmd:-}" rc=$?
  _roast_cmd=""
  if [ -n "\${ROAST_SILENT:-}" ] || [ -n "\${ROAST_ACTIVE:-}" ]; then return; fi
  case "$cmd" in ${GUARD}) return ;; esac
  ROAST_EXIT="$rc" ROAST_ACTIVE=1 command "$_roast_bin" --no-ai this "$cmd" 2>/dev/null || true
}
add-zsh-hook preexec _roast_preexec
add-zsh-hook precmd _roast_precmd`;

export function init(shell) {
  if (shell === 'bash') return console.log(BASH_HOOK);
  if (shell === 'zsh') return console.log(ZSH_HOOK);
  ui.fail('Usage: roast init <bash|zsh>');
}
