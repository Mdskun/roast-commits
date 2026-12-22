<p align="center">
  <img src="https://img.shields.io/badge/version-0.2.0-000000?style=for-the-badge" alt="Version 0.2.0">
  <img src="https://img.shields.io/badge/node-%3E%3D18-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 18 or newer">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=for-the-badge" alt="Zero runtime dependencies">
  <img src="https://img.shields.io/badge/tests-30%20passing-brightgreen?style=for-the-badge" alt="30 passing tests">
  <img src="https://img.shields.io/badge/license-MIT-blue?style=for-the-badge" alt="MIT License">
</p>

<h1 align="center">🔥 roast-commits</h1>

<p align="center">
  <strong>Your terminal has opinions. Now they're voiced.</strong>
</p>

<p align="center">
  A zero-dependency Node.js CLI that roasts shell commands and git commits —
  on demand, after every command, or live as commits land.
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#demo">Demo</a> ·
  <a href="#installation--setup">Install</a> ·
  <a href="#working">How it works</a> ·
  <a href="#project-structure">Architecture</a>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Demo](#demo)
- [Configuration](#configuration)
- [Tech Stack](#tech-stack)
- [Requirements](#requirements)
- [Installation / Setup](#installation--setup)
- [Working](#working)
- [Project Structure](#project-structure)
- [Documentation / Architecture / Changelog](#documentation--architecture--changelog)
- [Contribution](#contribution)
- [License](#license)
- [Author & Credits](#author--credits)

---

## Overview

| | |
| --- | --- |
| **Problem** | Commit histories and shell habits are easy to ignore until they hurt. Traditional linters and CI checks are serious, silent, and tedious to read. |
| **Solution** | A fast, humorous CLI that analyzes what you ran or committed and delivers a sharp one-line roast — locally with heuristic templates, or with an LLM when you bring your own API key. |
| **Built for** | Developers and DevOps engineers who want a memorable, genuinely useful portfolio project with real CLI tooling, shell integration, API fallback design, and packaging. |

`roast` works in three modes: roast a command on demand, run a command and roast it right after its output, or install a bash/zsh hook that roasts **every command after it finishes** with exit-status context. All git-specific roasting lives under `roast git`, with legacy aliases preserved.

---

## Features

| Feature | What it does |
| --- | --- |
| ⚡ **Command roasting** | `roast <command...>` roasts any command without executing it; roast-only flags are consumed while target flags like `-rf`, `-g`, `--force` stay intact. |
| ▶️ **Run-then-roast** | `roast run -- <command...>` executes the command, prints the roast after its output, and propagates the exact exit code (including signal exits). |
| 🪝 **Shell hooks** | `roast init bash\|zsh` installs an idempotent hook that roasts after each command, including `exit N`, using local roasts so it stays fast and makes no API calls. |
| 📜 **Git history analysis** | `roast git history` computes a shame score, flags lazy messages, weekend/late-night commits, giant diffs, duplicates, and streaks, then roasts the result. |
| 👀 **Live commit watcher** | `roast git live start` runs a per-repo background watcher with PID-token validation, log files, and optional desktop notifications for new commits only. |
| 🤖 **Multi-provider LLM** | Anthropic, OpenAI, and Gemini adapters with configurable models, provider fallback, retries on rate limits/network errors, 60s timeouts, and offline fallback roasts. |
| 🔐 **Key handling** | Keys from environment variables or `~/.config/roast-commits/config.json` (`600` permissions, masked in `roast config show`), atomic saves, and `ROAST_HOME` override. |
| 🧼 **Safe output** | ANSI/control-byte stripping, command shell-quoting, prompt-injection guard for untrusted commands, and wrapped terminal output. |
| 📦 **Packaged & tested** | npm package, Fedora/RHEL RPM spec + build script, bash/zsh completions, and 30 `node:test` unit + CLI integration tests. |

---

## Demo

Real CLI output with local heuristics (`--no-ai` / `ROAST_NO_AI=1`); LLM roasts vary per run.

### Roast without running

```console
$ roast --no-ai git push --force origin main
🔥 git push --force origin main
  I see "git push --force origin main". I also see consequences. Force push? May
  the reflog have mercy on your team.
  — local heuristics (--no-ai)
```

### Run, then roast

```console
$ roast run -- sh -c 'echo FIRST; echo SECOND; exit 4'
FIRST
SECOND
🔥 sh -c 'echo FIRST; echo SECOND; exit 4' exit 4
  "sh -c 'echo FIRST; echo SECOND; exit 4'". Somewhere, a senior engineer just
  felt a disturbance. And it exited 4. A resounding success, if you lower the
  bar far enough.
  — local heuristics (--no-ai)
$ echo $?
4
```

### After every command (bash / zsh hook)

```console
$ echo hello
hello
🔥 'echo hello'
  "'echo hello'"? Bold move. Confidence is high, competence is loading.
  — local heuristics (--no-ai)

$ false
🔥 false exit 1
  "false". Somewhere, a senior engineer just felt a disturbance. And it exited
  1. A resounding success, if you lower the bar far enough.
  — local heuristics (--no-ai)
```

### Git history & live watcher

```console
$ roast git history

🔥 roast-commits · history mode

commits analyzed 8    shame score ██████░░░░ 6/10
weekend: 5 · giant diff: 3 · giant diff, tiny message: 2
worst offender b246e96 "Update full file" (weekend, giant diff, tiny message)

  Ah, the classic weekend warrior. Five commits on a Saturday or Sunday, because
  who needs work-life balance when you have a git repo? ...

  — gemini · gemini-2.5-flash
```

```console
$ roast git live start
Started background watcher (pid 9740) for /path/to/repo
log: ~/.config/roast-commits/live/091a1a34ce.log
$ git commit --allow-empty -m "fix again"
$ roast git live logs
[2:55:30 PM] 8d7ba3e "fix again"
  "fix again," 8d7ba3e, with 0 files changed is a masterpiece of unhelpful.
  — gemini · gemini-2.5-flash
```

---

## Configuration

Bring your own key to enable LLM roasts. Supported providers: `anthropic`, `openai`, `gemini`.

```bash
roast config set-key anthropic     # prompts for the key (hidden input)
roast config set provider anthropic
roast config set intensity savage
roast config set model anthropic claude-haiku-4-5
roast config show                  # keys are masked
roast config path
```

| Environment variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` | Provider keys; environment variables take precedence over the config file. |
| `ROAST_NO_AI=1` | Disable LLM calls globally; always use local heuristics. |
| `ROAST_HOME` | Override the config directory. |
| `ROAST_EXIT=<code>` | Pass a command's exit status into the roast (used by shell hooks). |
| `ROAST_SILENT=1` | Pause the shell hook for the current shell. |
| `ROAST_ACTIVE` | Internal guard that prevents nested roasts. |
| `ROAST_BIN` | Override the executable path called by the shell hook. |

Config lives in `~/.config/roast-commits/config.json` (permissions `600`) or `%APPDATA%\roast-commits` on Windows. With multiple keys set, the preferred provider is tried first and the others act as fallbacks.

**Desktop notifications** (live watcher only; `--no-notify` disables popups):

| Platform | Status | Notifications |
| --- | --- | --- |
| Linux | tested | `notify-send` (install `libnotify` if missing) |
| macOS | untested | built in, via `osascript` |
| Windows 10/11 | untested | built in, via PowerShell toast |

**Troubleshooting**

- `HTTP 404 ... model is no longer available`: set a current model with `roast config set model <provider> <model-id>`.
- `HTTP 503` / `429`: retried twice automatically, then falls back to the local roast.
- `Not inside a git repository`: `cd` into a repo or pass `-r/--repo <path>`.
- Shell hook not firing: ensure `roast` is on `PATH` (or set `ROAST_BIN`) and that `~/.bashrc` / `~/.zshrc` sources the hook.

---

## Tech Stack

| Technology | Role in this project |
| --- | --- |
| **Node.js 18+ (ESM)** | Runtime for the entire CLI; built-in `node:test`, `fetch`, `child_process`, `fs`, `readline`, and `crypto` — **zero npm dependencies**. |
| **Git CLI** | Reads commit metadata, diffs, and reflog; drives history analysis and the live commit watcher. |
| **Anthropic / OpenAI / Gemini REST APIs** | Optional LLM roast generation with configurable models, provider fallback, and retry handling. |
| **Bash & Zsh** | Idempotent shell hooks (`history 1` / `preexec`+`precmd`) plus tab completions. |
| **RPM (`rpmbuild`) & npm** | Native Fedora/RHEL packaging via `packaging/rpm/roast-commits.spec` and `scripts/build-rpm.sh`, plus `npm link` / `npm pack`. |
| **OS notification tools** | `notify-send` (Linux), `osascript` (macOS), PowerShell toast (Windows) for background live roasts. |

---

## Requirements

| Requirement | Needed for |
| --- | --- |
| Node.js `>=18` | All modes (ESM, `fetch`, `node:test`). |
| `npm` | `npm link`, `npm test`, `npm run lint`, `npm pack`. |
| `git` | `roast git history` and `roast git live`. |
| `rpm-build` + `dnf` | Building and installing the RPM package. |
| bash or zsh | Shell hooks and completions. |
| `libnotify` / `notify-send` | Optional desktop notifications on Linux. |

---

## Installation / Setup

### From source (npm link)

```bash
git clone https://github.com/Mdskun/roast-commits.git
cd roast-commits
npm link          # makes `roast` available globally
```

No build step: plain ESM JavaScript, and `npm link` symlinks this folder so edits apply on the next `roast` invocation. Run `npm link` again if you move or rename the folder.

### RPM (Fedora / RHEL)

```bash
sudo dnf install rpm-build nodejs git
./scripts/build-rpm.sh
sudo dnf install ~/rpmbuild/RPMS/noarch/roast-commits-*.rpm
```

The RPM installs `roast`, `roast-commits`, bash/zsh completions, docs, and the MIT license.

### Enable the shell hook

```bash
roast init bash >> ~/.bashrc        # or: roast init zsh >> ~/.zshrc
```

The hook prints a roast **after** the command finishes, including its exit status. It uses `--no-ai` local roasts so it stays fast and makes no API calls. Run `roast help init` to print both hooks directly.

### Quick start

```bash
roast sudo rm -rf /                 # roast a command (does not run it)
roast run -- npm test               # run a command, then roast it after its output
roast git history                   # roast your recent git commits
roast config set-key anthropic      # optional: enable LLM roasts
```

### Uninstall

```bash
roast git live stop                 # in each repo with a background watcher
npm unlink -g roast-commits         # or: sudo dnf remove roast-commits
rm -rf ~/.config/roast-commits      # saved keys, settings, and logs
```

If a watcher was left running, on Linux/macOS stop it with `pkill -f "roast.js git live --daemon"`; on Windows end the `node.exe` process in Task Manager, or run `roast git live stop` from that repo while the package is still installed.

---

## Working

### Request flow

```mermaid
flowchart LR
  A[User command] --> B[src/args.js<br/>parseOptions + shellJoin]
  B --> C[src/cli.js<br/>command router]
  C -->|roast / this| D[commandRoast]
  C -->|roast run| E[spawnSync → exit code → commandRoast]
  C -->|roast init| F[bash / zsh hook → ROAST_EXIT]
  C -->|roast git| G[git.js → analyze.js<br/>commits, stats, shame score]
  D --> H[resolveOpts]
  E --> H
  F --> H
  G --> H
  H --> I{useAI & provider key?}
  I -->|yes| J[llm.js<br/>Anthropic / OpenAI / Gemini<br/>retry + fallback]
  I -->|no| K[local.js<br/>offline roast templates]
  J -. request fails .-> K
  J --> L[print.js<br/>sanitize, wrap, print]
  K --> L
```

### Workflow details

1. **Parsing** — `src/args.js` consumes only roast-owned flags and stops at the first positional argument or unknown flag, so target-command flags (`--force`, `-rf`, `-g`) survive untouched. Values are shell-quoted with `shellJoin`; missing values and invalid inline booleans fail cleanly.
2. **Routing** — `src/cli.js` dispatches to `src/commands/{roast,git,config,init}.js`, preserving legacy `roast history` and `roast live` aliases.
3. **Analysis** — Local heuristics in `src/analyze.js` flag lazy messages (`fix`, `wip`, `asdf`), tiny/ALL CAPS/`!!!` messages, profanity, panic words (`oops`, `typo`, `again`), "final" commits, late-night (0–5am) and weekend commits, giant diffs, duplicates, rapid-fire commits, and lazy-message streaks, producing a shame score out of 10.
4. **Generation** — `src/roast.js` builds a subject-aware prompt (shell command vs. git history) with an untrusted-data guard. `src/llm.js` calls the preferred provider with retries on `429`/`5xx`/network errors and falls back to provider chain or `src/local.js` templates if no key or request fails — so the command never just errors out.
5. **Output** — `src/print.js` strips ANSI/control bytes, wraps long lines, clamps the score meter, and prints exit-status context (`exit N`) for `run` and shell hooks.
6. **Live watching** — `src/live.js` snapshots HEAD before writing a PID + process-start-token file, watches `.git/logs/HEAD` plus a 2s poll, ignores non-commit reflog actions, and appends roasts to a per-repo log with optional desktop notifications.

### Command reference

```bash
roast <command...>                  # roast without executing
roast this <command...>             # explicit form
roast run [--] <command...>         # execute, then roast; propagates exit code
roast init <bash|zsh>               # print a shell hook
roast git history [options]         # roast recent git commits
roast git live [start|stop|status|logs]
roast config <set-key|remove-key|set|show|path>
```

| Option | Meaning |
| --- | --- |
| `-n, --count <num>` | number of commits (history mode, default 20) |
| `-a, --author <name\|me>` | author name/email, or `me` (git config identity) |
| `-s, --since <when>` / `--until <when>` | date range, e.g. `"2 days ago"` |
| `-i, --intensity <level>` | `mild`, `medium`, `savage` |
| `-p, --provider <name>` | `anthropic`, `openai`, `gemini` |
| `-m, --model <id>` | override the model for this run |
| `-r, --repo <path>` | repo path (default: current directory) |
| `--no-ai` | local heuristics only, no API call |
| `--no-notify` | disable desktop notifications (`live start`) |
| `-f, --follow` | keep streaming the log (`live logs`) |

---

## Project Structure

```text
roast-commits/
├── bin/
│   └── roast.js                  CLI entry point, exit-code and CliError handling
├── src/
│   ├── cli.js                    command router, help text, git subcommand routing
│   ├── args.js                   option parser, flag validation, shell argument quoting
│   ├── opts.js                   shared option validation and provider checks
│   ├── config.js                 config load/save, key resolution, masking
│   ├── git.js                    git log/reflog/HEAD reading and identity lookup
│   ├── analyze.js                commit heuristics, flags, and shame score
│   ├── roast.js                  prompt construction, AI + local orchestration
│   ├── llm.js                    Anthropic / OpenAI / Gemini adapters, retries, fallback
│   ├── local.js                  offline roast templates for commands, commits, history
│   ├── live.js                   watcher daemon, PID token, logs, desktop notifications
│   ├── print.js                  sanitization, wrapping, meter, terminal output, CliError
│   └── commands/
│       ├── roast.js              command roasting and run-then-roast
│       ├── git.js                git history and live watcher commands
│       ├── config.js             API key and settings management
│       └── init.js               bash/zsh shell hook generators
├── completions/
│   ├── roast.bash                bash completion
│   └── _roast                    zsh completion
├── packaging/rpm/
│   └── roast-commits.spec        Fedora/RHEL noarch RPM spec
├── scripts/
│   ├── build-rpm.sh              constructs tarball and runs rpmbuild
│   └── check-syntax.js           syntax check across all JS files
├── test/
│   ├── args.test.js              option parser and quoting tests
│   ├── roast.test.js             heuristics and local roast tests
│   └── cli.test.js               CLI, hook, config, and live integration tests
├── CHANGELOG.md                  release notes
├── LICENSE                       MIT
├── package.json                  metadata, bin entries, scripts (test / lint / rpm)
└── README.md
```

---

## Documentation / Architecture / Changelog

- **Step-by-step PC guide**: [USAGE.md](USAGE.md) — install, shell hooks, daily workflows, API keys, git modes, and troubleshooting.
- **CLI help**: `roast --help`, `roast help init`, `roast config --help`
- **Changelog**: [CHANGELOG.md](CHANGELOG.md) — `0.2.0` generalized `roast` into a command utility with shell hooks, completions, tests, and RPM packaging; `0.1.0` introduced git heuristics and multi-provider LLM roasts.
- **Design notes**: modular command handlers, a flag-preserving argument parser, provider-chain fallback with local heuristics, and PID-token guarded background watchers. No external runtime dependencies and no build step.

### Development

```bash
npm test          # 30 unit + CLI integration tests (node:test, zero deps)
npm run lint      # syntax check across all JS files
npm run rpm       # build RPM package
```

The background watcher keeps code in memory, so restart it after changes:

```bash
roast git live stop && roast git live start
```

---

## Contribution

Issues and pull requests are welcome at [Mdskun/roast-commits](https://github.com/Mdskun/roast-commits). Before submitting a change, run `npm test` and `npm run lint`, and keep new behavior covered by tests under `test/`.

---

## License

MIT — see [LICENSE](LICENSE).

---

## Author & Credits

<p align="center">
  <strong>Built by <a href="https://github.com/Mdskun">Manthan D Soni</a></strong>
</p>

<p align="center">
  <sub>Zero dependencies · Node.js 18+ · MIT License</sub>
</p>
