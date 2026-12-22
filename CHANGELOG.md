# Changelog

## 0.2.0

- Generalized into a command roasting utility: `roast <command>`, `roast run -- <command>`, `roast this <command>`.
- Moved git-specific roasting to `roast git history` and `roast git live` (legacy aliases still work).
- Added `roast init bash|zsh` shell hooks that roast after each command finishes, with exit-status context and `ROAST_SILENT`/`ROAST_ACTIVE` guards.
- Added shell completions, MIT license, unit/integration tests, and RPM packaging.
- Refactored CLI into modular command handlers with a dedicated option parser that preserves target-command flags.

## 0.1.0

- Initial release: local git heuristics, history and live watch modes, Anthropic/OpenAI/Gemini adapters with fallback, offline fallback roasts.
