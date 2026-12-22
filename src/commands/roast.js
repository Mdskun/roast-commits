import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { shellJoin } from '../args.js';
import { roastCommand } from '../roast.js';
import { resolveOpts } from '../opts.js';
import { clean } from '../print.js';
import * as ui from '../print.js';

function envExitCode() {
  const raw = process.env.ROAST_EXIT;
  return /^\d+$/.test(raw || '') ? Number(raw) : undefined;
}

function signalCode(signal) {
  const n = os.constants.signals[signal];
  return typeof n === 'number' ? 128 + n : 128;
}

export async function commandRoast(rawArgs, flags) {
  const command = clean(shellJoin(rawArgs)).replace(/\n/g, ' ').trim();
  if (!command) ui.fail('Usage: roast <command...>');
  const exitCode = envExitCode();
  const result = await roastCommand({ command, exitCode, ...resolveOpts(flags) });
  ui.printCommandRoast(command, result, { exitCode });
}

export async function runAndRoast(rawArgs, flags) {
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
  const command = clean(shellJoin(args)).replace(/\n/g, ' ').trim();
  if (!command) ui.fail('Usage: roast run [--] <command...>');

  let r;
  try {
    r = spawnSync(command, { shell: true, stdio: 'inherit' });
  } catch (err) {
    console.error(ui.red(`! ${clean(err.message)}`));
    r = { status: null, signal: null, error: err };
  }
  const exitCode = r.status ?? (r.signal ? signalCode(r.signal) : r.error ? 127 : 1);
  if (r.error && !r.signal) console.error(ui.red(`! ${clean(r.error.message)}`));

  const result = await roastCommand({ command, exitCode, ...resolveOpts(flags) });
  ui.printCommandRoast(command, result, { exitCode });
  return exitCode;
}
