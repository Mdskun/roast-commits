import fs from 'node:fs';
import { parseOptions } from './args.js';
import * as gitCmd from './commands/git.js';
import * as roastCmd from './commands/roast.js';
import * as configCmd from './commands/config.js';
import * as initCmd from './commands/init.js';
import * as ui from './print.js';

const HELP = `
roast-commits: a CLI that roasts your shell commands and git commits

USAGE
  roast <command...>             roast a command without running it
  roast run [--] <command...>    run a command, then roast it after its output
  roast this <command...>        explicit form of roasting a command
  roast init <bash|zsh>          print a shell hook that roasts every command
  roast git history [options]    roast recent git commits
  roast git live [sub] [options] watch a repo and roast new commits
  roast config <subcommand>      manage API keys and defaults

GIT SUBCOMMANDS
  history | h                    analyze and roast recent commits
  live [start|stop|status|logs]  watch new commits (start runs in background)
  (legacy aliases: roast history, roast live ...)

HISTORY OPTIONS
  -n, --count <num>              number of commits (default 20)
  -a, --author <name|me>         only commits by this author ("me" = git config user)
  -s, --since <when>             e.g. "1 week ago", "2025-01-01"
  --until <when>                 upper date bound

SHARED OPTIONS
  -i, --intensity <level>        mild | medium | savage
  -p, --provider <name>          anthropic | openai | gemini
  -m, --model <id>               override the model
  -r, --repo <path>              repo path (default: current directory)
  --no-ai                        local heuristics only, no API call
  --no-notify                    (live start) disable desktop notifications
  -f, --follow                   (live logs) keep streaming the log

CONFIG
  roast config set-key <provider> [key]   store an API key (prompts if key omitted)
  roast config remove-key <provider>
  roast config set provider <name>
  roast config set intensity <level>
  roast config set model <provider> <id>
  roast config show | path

ENVIRONMENT
  ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY   keys (env wins over config)
  ROAST_HOME            override the config directory
  ROAST_NO_AI=1         disable LLM calls
  ROAST_EXIT=<code>     pass a command's exit status into the roast
  ROAST_SILENT=1        pause the shell hook
  ROAST_BIN             path to the roast executable used by the shell hook
`;

function version() {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  return console.log(pkg.version);
}

function flagsDaemon(sub, flags) {
  return flags.daemon ? undefined : sub;
}

function gitRoute(args, outerFlags) {
  const [sub, ...rest] = args;
  if (!sub || sub === 'history' || sub === 'h') {
    const { flags } = parseOptions(rest, outerFlags);
    if (flags.help) return console.log(HELP);
    return gitCmd.history(flags);
  }
  if (sub === 'live') {
    const before = parseOptions(rest, outerFlags);
    if (before.flags.help) return console.log(HELP);
    const [liveSub, ...after] = before.rest;
    const afterFlags = parseOptions(after, before.flags);
    if (afterFlags.flags.help) return console.log(HELP);
    return gitCmd.liveCmd(flagsDaemon(liveSub, afterFlags.flags), afterFlags.flags);
  }
  return roastCmd.commandRoast(['git', ...args], outerFlags);
}

export async function main(argv) {
  let flags;
  let rest;
  try {
    ({ flags, rest } = parseOptions(argv));
  } catch (e) {
    ui.fail(e.message);
  }
  if (flags.version) return version();

  const [cmd, ...args] = rest;
  if (!cmd || flags.help) return console.log(HELP);
  if (cmd === 'help') {
    if (args[0] === 'init') return console.log(initCmd.BASH_HOOK + '\n\n' + initCmd.ZSH_HOOK);
    return console.log(HELP);
  }

  switch (cmd) {
    case 'config':
      if (args.includes('--help') || args.includes('-h')) return console.log(HELP);
      return configCmd.config(args);
    case 'init':
      if (args.includes('--help') || args.includes('-h')) return console.log(HELP);
      return initCmd.init(args[0]);
    case 'this':
      return roastCmd.commandRoast(args, flags);
    case 'run':
      return roastCmd.runAndRoast(args, flags);
    case 'git':
      return gitRoute(args, flags);
    case 'history':
    case 'h':
      return gitRoute(['history', ...args], flags);
    case 'live':
      return gitRoute(['live', ...args], flags);
    default:
      return roastCmd.commandRoast(rest, flags);
  }
}
