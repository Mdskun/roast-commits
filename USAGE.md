# Using `roast` on your PC

A step-by-step guide to installing, configuring, and using `roast-commits` on a local Linux machine (verified on Fedora 43 with Node.js 22, bash, zsh, and `rpmbuild`). Every command below is taken from this repository's CLI and scripts.

## Contents

1. [Install on your PC](#1-install-on-your-pc)
2. [First 60 seconds](#2-first-60-seconds)
3. [Roast any command](#3-roast-any-command)
4. [Roast after every command (shell hook)](#4-roast-after-every-command-shell-hook)
5. [Roast your git commits](#5-roast-your-git-commits)
6. [Optional: enable LLM roasts](#6-optional-enable-llm-roasts)
7. [Shell completions](#7-shell-completions)
8. [Troubleshooting](#8-troubleshooting)
9. [Uninstall & clean up](#9-uninstall--clean-up)
10. [Cheat sheet](#10-cheat-sheet)

---

## 1. Install on your PC

### Option A — Install the RPM you already built (recommended on Fedora/RHEL)

You built this RPM earlier:

```bash
~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm
```

Install (or upgrade) it:

```bash
sudo dnf install ~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm
# or, if already installed:
sudo dnf upgrade ~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm
```

This installs:

| Path | Contents |
| --- | --- |
| `/usr/bin/roast` | CLI entry point |
| `/usr/lib/roast-commits/` | ESM source, `package.json`, completions |
| `/usr/share/bash-completion/completions/roast` | bash completion |
| `/usr/share/zsh/site-functions/_roast` | zsh completion |
| `/usr/share/doc/roast-commits/` | README and changelog |
| `/usr/share/licenses/roast-commits/LICENSE` | MIT license |

Verify:

```bash
which roast
roast --version          # 0.2.0
roast --help             # full command & option reference
roast config path        # ~/.config/roast-commits/config.json
```

### Option B — Rebuild the RPM after changing code

```bash
cd ~/Data/Repos/Production/misc/roast-commits
./scripts/build-rpm.sh
sudo dnf upgrade ~/rpmbuild/RPMS/noarch/roast-commits-*.rpm
```

### Option C — Work directly from the repo (`npm link`)

Best if you are editing the code and want changes to apply immediately:

```bash
cd ~/Data/Repos/Production/misc/roast-commits
npm link
roast --version
```

`npm link` creates a global symlink to this folder, so there is no build or reinstall step. If you move or rename the repo folder, run `npm link` again.

> You can also run without installing at all: `node /path/to/roast-commits/bin/roast.js --no-ai this "echo hi"`.

### Only one command is installed: `roast`

`roast-commits` is the **package** name, but the only executable shipped since `0.2.0-2` is `roast`. Older builds (`0.2.0-1`) also installed a `roast-commits` alias, so seeing both commands usually means an older RPM or leftover symlinks.

Check your install:

```bash
rpm -q roast-commits          # should be 0.2.0-2.fc43 or newer
which -a roast roast-commits  # should show only /usr/bin/roast
rpm -V roast-commits          # empty output = all packaged files intact
```

### Cleaning up old installs & duplicate commands

If `which -a` shows `/usr/bin/roast-commits`, `/usr/sbin/roast`, or `/usr/sbin/roast-commits`, upgrade and remove the leftovers:

```bash
sudo dnf upgrade ~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm
sudo rm -f /usr/bin/roast-commits /usr/sbin/roast /usr/sbin/roast-commits
hash -r                      # bash; use `rehash` in zsh, or open a new terminal
```

If you moved or renamed the repo folder after using `npm link`, `~/.npm-global/bin/roast` becomes a dangling symlink to the old folder. Remove it:

```bash
npm unlink -g roast-commits
rm -f ~/.npm-global/bin/roast ~/.npm-global/bin/roast-commits
```

> **Never** use `sudo rm -f /usr/bin/roast*` — that also deletes `/usr/bin/roast` itself. If it was removed accidentally, `rpm -V roast-commits` reports `missing /usr/bin/roast`; restore it with:
>
> ```bash
> sudo dnf reinstall ~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm
> # or directly:
> sudo ln -s ../lib/roast-commits/bin/roast.js /usr/bin/roast
> ```

---

## 2. First 60 seconds

Run these one by one to see all three core behaviors:

```bash
roast --no-ai sudo rm -rf /            # 1. roast only — does NOT execute
roast run -- echo "hello world"        # 2. run, then roast after the output
roast git history -n 5 --no-ai         # 3. analyze & roast recent commits
```

Nothing needs an API key: without a key, `roast` uses built-in local heuristics and prints `— local heuristics (--no-ai)` (or `— local heuristics (fallback)`).

---

## 3. Roast any command

| Command | Behavior |
| --- | --- |
| `roast <command...>` | Roasts the command **without running it**. |
| `roast this <command...>` | Explicit form of the same thing. |
| `roast run [--] <command...>` | **Runs** the command, prints its output first, then prints the roast and returns the command's exit code. |

Examples:

```bash
roast git push --force origin main
roast --no-ai docker system prune -af
roast -i savage npm install -g left-pad
roast this "echo oops"                 # quotes are preserved safely
roast run -- npm test                  # sees the test result, then roasts it
roast run -- sh -c 'echo A; exit 7'    # prints exit 7 in the roast; $? is 7
```

**Flag handling:** options before the command belong to `roast`; flags after the command belong to the target command and are left untouched. Use `--` to force everything after it to be treated as the target command:

```bash
roast -- --intensity savage            # roasts the literal command `--intensity savage`
roast run -- git status --short        # runs `git status --short`
```

**Options you can put before the command:**

| Option | Meaning |
| --- | --- |
| `-i, --intensity <mild\|medium\|savage>` | How mean the roast is (default `medium`, or your saved setting). |
| `-p, --provider <anthropic\|openai\|gemini>` | Pick an LLM provider for this run. |
| `-m, --model <id>` | Override the model for this run. |
| `--no-ai` | Local heuristics only; no network call. |

---

## 4. Roast after every command (shell hook)

This is the "live terminal" mode. The roast appears **after** the command finishes, including its exit status.

### Bash

```bash
echo 'eval "$(roast init bash)"' >> ~/.bashrc
source ~/.bashrc
```

### Zsh

```bash
echo 'eval "$(roast init zsh)"' >> ~/.zshrc
source ~/.zshrc
```

> Using `eval "$(roast init bash)"` instead of pasting the whole hook keeps your rc file short and picks up hook updates automatically. Sourcing it multiple times is safe — the hook has an idempotency guard.

### Try it

```bash
echo hello
false
```

Typical output:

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

### How the hook behaves

- **Local only:** it calls `roast --no-ai this "<command>"`, so it is fast and never spends API credits.
- **Bash** reads the last command from `history 1` and captures `$?` before `PROMPT_COMMAND` runs; **zsh** uses `preexec` + `precmd` hooks.
- **No recursion:** `ROAST_ACTIVE` prevents roasting the roast command itself.
- **Skips noise:** empty commands, `roast ...`, and internally guarded commands are ignored.

### Controls

```bash
export ROAST_SILENT=1              # pause the hook for this shell session
echo quiet                         # no roast
unset ROAST_SILENT                 # resume
echo back                          # roast returns

export ROAST_BIN=/custom/path/roast   # if roast isn't on PATH
export ROAST_NO_AI=1                  # force offline everywhere
```

> Note: `ROAST_SILENT=1 echo hello` only sets the variable for the `echo` process, not for your shell, so the hook still fires. Use `export ROAST_SILENT=1` to actually pause it.

To pause for a whole session without exporting each time, add `export ROAST_SILENT=1` to `~/.bashrc` / `~/.zshrc` and remove it when you want roasts back.

### Remove the hook

Delete the `eval "$(roast init bash)"` line from `~/.bashrc` (or `zsh` / `~/.zshrc`), then `source` the file or open a new terminal.

---

## 5. Roast your git commits

All git features are under `roast git` (legacy `roast history` and `roast live` aliases still work). You must be inside a git repo, or pass `-r/--repo <path>`.

### History mode

```bash
roast git history                       # last 20 commits
roast git history -n 5 --no-ai          # quick local-only roast
roast git history --author me -n 30     # only your commits
roast git history --since "1 week ago" -i savage
roast git history --until "2025-01-01" -r ~/some/repo
```

What it analyzes locally: lazy messages (`fix`, `wip`, `asdf`), tiny/ALL CAPS/`!!!` messages, profanity, panic words (`oops`, `typo`, `again`), "final" commits, late-night (0–5am) and weekend commits, giant diffs (especially with tiny messages), duplicate messages, rapid-fire commits, and lazy-message streaks. It prints a shame score out of 10 and the worst offender. With an LLM key, those stats and flagged commits become the prompt.

### Live mode (background watcher)

```bash
cd ~/Data/Repos/Production/misc/roast-commits   # or any repo you want to watch
roast git live start                 # start background watcher for this repo
roast git live status                # check if it's running
roast git live logs                  # show recent roasts
roast git live logs -f               # follow the log live
roast git live stop                  # stop this repo's watcher
```

- Each repo gets its own watcher; the log and PID live under `~/.config/roast-commits/live/`.
- Only **real commits** trigger a roast — checkouts, pulls, resets, and rebases are ignored (checked via the git reflog).
- On Linux, popups use `notify-send`; install `libnotify` if missing, or pass `--no-notify` to `roast git live start` to disable popups.
- Foreground mode: `roast git live` (Ctrl+C to quit).

Try a full round-trip in a test repo:

```bash
roast git live start --no-ai
git commit --allow-empty -m "fix again"
roast git live logs
roast git live stop
```

---

## 6. Optional: enable LLM roasts

Local roasts work with no setup. For wittier, model-generated roasts, add a key for any of `anthropic`, `openai`, or `gemini`.

### Save a key (hidden prompt)

```bash
roast config set-key anthropic
# or pass it directly:
roast config set-key anthropic sk-...
```

`roast config set-key` sets that provider as your default if none was set. Keys are stored in `~/.config/roast-commits/config.json` with `600` permissions, and masked in `roast config show`.

### Or use environment variables

```bash
export ANTHROPIC_API_KEY="sk-..."
# export OPENAI_API_KEY="..."
# export GEMINI_API_KEY="..."
```

Environment variables win over the config file. To make it permanent, add the `export` line to `~/.bashrc` / `~/.zshrc`.

### Manage defaults

```bash
roast config set provider anthropic               # preferred provider
roast config set intensity savage                 # mild | medium | savage
roast config set model anthropic claude-haiku-4-5 # override default model
roast config show                                 # view settings + masked keys
roast config path                                 # config file location
roast config remove-key anthropic                  # remove a saved key
```

If several keys are present, the preferred provider is tried first and the others act as fallbacks. Requests retry twice on rate limits/overloads (`429`, `5xx`) and transient network errors; if every provider fails or no key exists, `roast` prints a short warning and falls back to the local roast instead of crashing.

Default models: `claude-haiku-4-5` (Anthropic), `gpt-4o-mini` (OpenAI), `gemini-2.5-flash` (Gemini).

---

## 7. Shell completions

The RPM installs completions automatically:

- **bash:** `/usr/share/bash-completion/completions/roast` (loaded by bash-completion; to load manually in the current shell: `source /usr/share/bash-completion/completions/roast`)
- **zsh:** `/usr/share/zsh/site-functions/_roast` (picked up automatically by `compinit`; if needed, add `autoload -Uz compinit && compinit` to `~/.zshrc`)

Try `roast <Tab>` or `roast git <Tab>`.

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `bash: roast: command not found` | Install the RPM (`sudo dnf install ...`) or run `npm link` inside the repo. Check `which roast`; if the package is installed, run `rpm -V roast-commits` to see if `/usr/bin/roast` is missing. |
| Tab completion offers both `roast` and `roast-commits` | An old `0.2.0-1` RPM or stale `/usr/sbin` symlinks remain. Upgrade to `0.2.0-2` and run the cleanup in [Only one command is installed](#only-one-command-is-installed-roast), then `hash -r` / `rehash` or open a new terminal. |
| `roast` and `roast-commits` both in `which -a` | See [Cleaning up old installs & duplicate commands](#cleaning-up-old-installs--duplicate-commands). Only `/usr/bin/roast` should remain. |
| `missing /usr/bin/roast` from `rpm -V roast-commits` | The symlink was deleted (often by `rm -f /usr/bin/roast*`). Restore with `sudo dnf reinstall ~/rpmbuild/RPMS/noarch/roast-commits-0.2.0-2.fc43.noarch.rpm` or `sudo ln -s ../lib/roast-commits/bin/roast.js /usr/bin/roast`. |
| Shell hook not firing | Ensure `roast` is on `PATH` (or set `ROAST_BIN`), `~/.bashrc` / `~/.zshrc` contains the `eval "$(roast init ...)"` line, and `ROAST_SILENT` is unset (`unset ROAST_SILENT`). |
| Roasts are too noisy | `export ROAST_SILENT=1` pauses the hook; remove the rc line to uninstall it permanently. |
| `Not inside a git repository` | `cd` into a git repo or pass `-r/--repo <path>`. |
| `HTTP 404 ... model is no longer available` | The provider retired the model: `roast config set model <provider> <model-id>`. |
| `HTTP 503` / `429` | Retried twice automatically, then falls back to local roasts. |
| No desktop popups from live mode | Install `libnotify` (`notify-send`), or use `roast git live logs`; add `--no-notify` if you don't want popups. |
| `Watcher exited during startup` | Check `roast git live logs` or `~/.config/roast-commits/live/*.log` for the cause. |
| Changes to source don't take effect | If using `npm link`, edits apply immediately; if using the RPM, rebuild with `./scripts/build-rpm.sh` and upgrade. If a live watcher is running, `roast git live stop && roast git live start`. |

---

## 9. Uninstall & clean up

```bash
# 1. Stop background watchers in every repo where you started one
roast git live stop

# 2. Remove the hook line from ~/.bashrc and/or ~/.zshrc, then source the file

# 3. Remove the package (choose the one you used)
sudo dnf remove roast-commits
# or:
npm unlink -g roast-commits

# 4. Optional: remove saved keys, settings, and logs
rm -rf ~/.config/roast-commits
```

If a watcher was left running after step 3:

```bash
pkill -f "roast.js git live --daemon"     # Linux/macOS
```

On Windows, end the `node.exe` process in Task Manager or run `roast git live stop` from that repo while the package is still installed.

---

## 10. Cheat sheet

```bash
roast <cmd>                      # roast, don't run
roast this <cmd>                 # explicit roast, don't run
roast run -- <cmd>               # run, then roast (keeps exit code)
roast init bash | zsh            # print hook source
roast git history                # roast recent commits
roast git live start|stop|status|logs
roast config set-key <provider>  # save API key
roast config show | path
roast --help                     # full option reference

-i mild|medium|savage  -p anthropic|openai|gemini  -m <model>
--no-ai  --no-notify  -f  -r <repo>  -n <count>  -a me
```
