# roast-commits

A zero-dependency Node.js CLI that roasts your shell commands and git commits.

- **Command roasting** — roast any command on demand, run-then-roast, or hook bash/zsh to get a roast after every command finishes (with exit-status context).
- **Git roasting** — local heuristics + LLM roasts for commit history and a live watcher for new commits.
- **Resilient** — multi-provider LLM fallback (Anthropic, OpenAI, Gemini), retries on rate limits, and offline local roasts when no key is available.

Requires Node.js 18+ and git (for git modes). No npm dependencies.

## Install

**From source (npm link)**

```bash
git clone https://github.com/Mdskun/roast-commits.git
cd roast-commits
npm link          # makes `roast` available globally
```

**RPM (Fedora / RHEL)**

```bash
sudo dnf install rpm-build nodejs git
./scripts/build-rpm.sh
sudo dnf install ~/rpmbuild/RPMS/noarch/roast-commits-*.rpm
```

The RPM also installs bash and zsh completions.

## Quick start

```bash
roast sudo rm -rf /                 # roast a command (does not run it)
roast run -- npm test               # run a command, then roast it after its output
roast init bash >> ~/.bashrc        # or: roast init zsh >> ~/.zshrc
roast git history                   # roast your recent git commits
roast config set-key anthropic      # optional: enable LLM roasts
```

## Command roasting

```bash
roast <command...>                  # roast without executing
roast this <command...>             # explicit form
roast run [--] <command...>         # execute, then roast; propagates exit code
```

Options before the command (`-i`, `--no-ai`, `-p`, `-m`) apply to `roast`; flags belonging to the target command (`-rf`, `-g`, `--force`) are left untouched.

Example:

```
$ roast --no-ai git push --force origin main
🔥 git push --force origin main
  I see "git push --force origin main". I also see consequences. Force push? May
  the reflog have mercy on your team.
  — local heuristics (--no-ai)
```

### Shell hook (roast after every command)

```bash
roast init bash >> ~/.bashrc
roast init zsh  >> ~/.zshrc
```

The roast prints **after** the command finishes, including its exit status. It uses `--no-ai` local roasts so it stays fast and makes no API calls.

Environment controls: `ROAST_SILENT=1` pauses the hook, `ROAST_ACTIVE` prevents nested roasts, `ROAST_BIN` overrides the executable path, and `ROAST_NO_AI=1` disables LLM calls globally.

```
$ echo hello
hello
🔥 'echo hello'
  "echo hello"? Bold move. Confidence is high, competence is loading.
  — local heuristics (--no-ai)
$ false
🔥 false exit 1
  "false". Somewhere, a senior engineer just felt a disturbance. And it exited 1.
  A resounding success, if you lower the bar far enough.
  — local heuristics (--no-ai)
```

## Git roasting

All git-specific roasting lives under `roast git` (legacy `roast history` / `roast live` aliases still work).

### History mode

```bash
roast git history                          # last 20 commits
roast git history -n 50 --author me
roast git history --since "1 week ago" -i savage
roast git history --no-ai                  # local heuristics only, no API call
```

| Option | Meaning |
| --- | --- |
| `-n, --count` | number of commits (default 20) |
| `-a, --author` | author name/email, or `me` |
| `-s, --since` / `--until` | date range, e.g. `"2 days ago"` |
| `-i, --intensity` | `mild`, `medium`, `savage` |
| `-p, --provider` / `-m, --model` | pick a provider or model for this run |
| `-r, --repo` | repo path (default: current directory) |
| `--no-ai` | skip the LLM |

**History mode with an LLM** (text differs every run):

```
$ roast git history

🔥 roast-commits · history mode

commits analyzed 8    shame score ██████░░░░ 6/10
weekend: 5 · giant diff: 3 · giant diff, tiny message: 2
worst offender b246e96 "Update full file" (weekend, giant diff, tiny message)

  Ah, the classic weekend warrior. Five commits on a Saturday or Sunday, because
  who needs work-life balance when you have a git repo? ...

  Verdict: This looks less like a git history and more like a series of
  controlled explosions.

  — gemini · gemini-2.5-flash
```

If the AI request fails (no key, rate limit, overloaded model), a warning is printed and the local heuristic roast is used instead, so the command never just errors out.

### Live mode (git watcher)

```bash
roast git live                # foreground, Ctrl+C to quit
roast git live start          # background process, desktop notifications + log file
roast git live status
roast git live logs -f        # follow the log
roast git live stop
```

Only real commits trigger a roast (checkouts, pulls, resets and rebases are ignored). Each repo gets its own background watcher. Use `--no-notify` to disable notifications.

```
$ roast git live start
Started background watcher (pid 9740) for /path/to/repo
log: ~/.config/roast-commits/live/091a1a34ce.log
$ git commit --allow-empty -m "fix again"
$ roast git live logs
[2:55:30 PM] 8d7ba3e "fix again"
  "fix again," 8d7ba3e, with 0 files changed is a masterpiece of unhelpful.
  — gemini · gemini-2.5-flash
```

### What gets analyzed locally

Lazy messages (`fix`, `wip`, `asdf`), tiny messages, ALL CAPS, `!!!`, profanity, panic words (`oops`, `typo`, `again`), "final" commits, late-night (0-5am) and weekend commits, giant diffs (especially with tiny messages), duplicate messages, rapid-fire commits, and lazy-message streaks. These produce a shame score out of 10; the stats plus flagged commits are sent to the LLM when enabled.

## Configuration

Bring your own key. Supported providers: `anthropic`, `openai`, `gemini`.

```bash
roast config set-key anthropic     # prompts for the key (hidden input)
roast config set provider anthropic
roast config set intensity savage
roast config show                  # keys are masked
roast config path
```

Keys can also come from `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` (env vars win over the config file). With several keys set, the preferred provider is tried first and the others act as fallbacks.

Config lives in `~/.config/roast-commits/config.json` (permissions `600`); `%APPDATA%\roast-commits` on Windows. Override the folder with `ROAST_HOME`.

## Platform support

| Platform | Status | Desktop notifications |
| --- | --- | --- |
| Linux | tested | `notify-send` (install `libnotify` if missing) |
| macOS | untested | built in, via `osascript` |
| Windows 10/11 | untested | built in, via PowerShell toast |

Notifications are optional: live roasts always go to `roast git live logs`, and `--no-notify` turns popups off.

## Troubleshooting

- **`HTTP 404 ... model is no longer available`**: the provider retired that model. Set a current one with `roast config set model <provider> <model-id>`.
- **`HTTP 503` / `429`**: rate limit or overload. Requests are retried twice automatically, then fall back to the local roast.
- **`Not inside a git repository`**: `cd` into a repo or pass `-r/--repo <path>`.
- **Shell hook not firing**: make sure `roast` is on `PATH` (or set `ROAST_BIN`), and that `~/.bashrc` / `~/.zshrc` sources the hook.

## Development

No build step — plain ESM JavaScript. `npm link` symlinks this folder, so edits apply on the next `roast` invocation.

```bash
npm test          # unit + CLI integration tests (node:test, zero deps)
npm run lint      # syntax check across all JS files
npm run rpm       # build RPM package
```

The background watcher keeps code in memory, so restart it after changes:

```bash
roast git live stop && roast git live start
```

Project layout:

```
bin/roast.js              entry point
src/cli.js                command router and help
src/args.js               option parser and shell quoting
src/opts.js               shared option validation
src/commands/git.js       git history and live watcher commands
src/commands/roast.js     command roasting and run-then-roast
src/commands/config.js    key/settings management
src/commands/init.js      bash/zsh shell hooks
src/git.js                reads commits and stats from git
src/analyze.js            local heuristics and shame score
src/roast.js              prompt building
src/llm.js                anthropic / openai / gemini adapters with fallback
src/local.js              offline roast templates
src/live.js               watcher, background process, notifications
src/config.js             keys and settings
src/print.js              terminal output
completions/              bash and zsh completions
packaging/rpm/            RPM spec
scripts/                  build and lint scripts
test/                     unit and integration tests
```

If you move or rename the project folder, run `npm link` again.

## Uninstall

```bash
# 1. stop background watchers (run inside each repo you started one in)
roast git live stop

# 2. remove the global command
npm unlink -g roast-commits

# 3. remove saved keys, settings and logs
rm -rf ~/.config/roast-commits
```

On Windows the settings folder is `%APPDATA%\roast-commits`; delete it with `rmdir /s /q "%APPDATA%\roast-commits"`.

If a watcher is left running after step 2, on Linux/macOS kill it with `pkill -f "roast.js git live --daemon"`. On Windows, end the `node.exe` process in Task Manager, or run `roast git live stop` from that repo while the package is still installed.

## License

MIT — see [LICENSE](LICENSE).
