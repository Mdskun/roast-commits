import * as cfg from '../config.js';
import { repoRoot, getCommits, userIdentity } from '../git.js';
import { analyzeHistory } from '../analyze.js';
import { roastHistory } from '../roast.js';
import { resolveOpts } from '../opts.js';
import * as live from '../live.js';
import * as ui from '../print.js';

function needRepo(flags) {
  const root = repoRoot(flags.repo || process.cwd());
  if (!root) ui.fail('Not inside a git repository (use -r/--repo <path>).');
  return root;
}

export async function history(flags) {
  const root = needRepo(flags);
  const opts = resolveOpts(flags);

  let author = flags.author;
  if (author === 'me') {
    const id = userIdentity(root);
    author = id.email || id.name;
    if (!author) ui.fail('git user.name / user.email not set, cannot resolve "me".');
  }

  const count = Number(flags.count || 20);
  if (!Number.isInteger(count) || count < 1) ui.fail('--count must be a positive integer.');

  const commits = getCommits({ cwd: root, count, author, since: flags.since, until: flags.until });
  if (!commits.length) ui.fail('No commits found for that selection.');

  ui.banner('history mode');
  ui.printAnalysis(analyzeHistory(commits));

  if (opts.useAI && process.stdout.isTTY) process.stdout.write(ui.dim('\nasking the LLM to be mean…'));
  const result = await roastHistory({ commits, ...opts });
  if (opts.useAI && process.stdout.isTTY) process.stdout.write('\r\x1b[K');

  ui.printRoast(result);
}

export async function liveCmd(sub, flags) {
  const root = needRepo(flags);

  if (flags.daemon) {
    live.watch({ root, flags, daemon: true, opts: resolveOpts(flags) });
    return;
  }

  switch (sub) {
    case undefined: {
      ui.banner('live mode (foreground, Ctrl+C to quit)');
      live.watch({ root, flags, daemon: false, opts: resolveOpts(flags) });
      return;
    }
    case 'start': {
      resolveOpts(flags);
      const r = await live.start(root, flags);
      if (r.already) return console.log(`Already running (pid ${r.pid}) for ${root}`);
      if (r.locked) return ui.fail('Another watcher start is in progress; try again in a moment.');
      if (r.failed) return ui.fail(`Watcher exited during startup. Check log: ${r.logFile}`);
      console.log(`Started background watcher (pid ${r.pid}) for ${root}`);
      console.log(ui.dim(`log: ${r.logFile}`));
      if (!cfg.configuredProviders().length && !flags['no-ai']) {
        ui.warn('No API key found, roasts will use local heuristics. Add one: roast config set-key <provider>');
      }
      return;
    }
    case 'stop':
      return console.log(live.stop(root) ? 'Stopped the background watcher.' : 'Not running.');
    case 'status': {
      const s = live.status(root);
      console.log(s.running ? `running (pid ${s.pid})` : 'not running');
      console.log(ui.dim(`log: ${s.logFile}`));
      return;
    }
    case 'logs':
      return live.tailLog(root, { follow: Boolean(flags.follow) });
    default:
      ui.fail(`Unknown live subcommand "${sub}". Try: start | stop | status | logs`);
  }
}
