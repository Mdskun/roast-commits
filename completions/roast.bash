_roast_completions() {
  local cur="${COMP_WORDS[COMP_CWORD]}"
  local cmds="run this init git history live config help --help --version --no-ai --intensity --provider --model --repo"
  if [[ "${COMP_WORDS[1]}" == "config" ]]; then
    COMPREPLY=($(compgen -W "set-key remove-key set show path" -- "$cur"))
  elif [[ "${COMP_WORDS[1]}" == "init" ]]; then
    COMPREPLY=($(compgen -W "bash zsh" -- "$cur"))
  elif [[ "${COMP_WORDS[1]}" == "git" && "${COMP_WORDS[2]}" == "live" ]]; then
    COMPREPLY=($(compgen -W "start stop status logs" -- "$cur"))
  else
    COMPREPLY=($(compgen -W "$cmds" -- "$cur"))
  fi
}
complete -F _roast_completions roast roast-commits
