import readline from 'node:readline';
import * as cfg from '../config.js';
import { checkProvider } from '../opts.js';
import * as ui from '../print.js';

const { PROVIDERS, INTENSITIES } = cfg;

function promptSecret(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s === question) process.stdout.write(s);
      else if (/[\r\n]/.test(s)) process.stdout.write('\n');
      else process.stdout.write('*');
    };
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export async function config(args) {
  const [sub, a, b] = args;
  const c = cfg.load();

  switch (sub) {
    case 'set-key': {
      checkProvider(a);
      if (!b && !process.stdin.isTTY) ui.fail(`Usage: roast config set-key ${a} <key> (no TTY for hidden prompt)`);
      const key = b || (await promptSecret(`${a} API key: `));
      if (!key) ui.fail('No key given.');
      c.keys[a] = key;
      if (!c.provider) c.provider = a;
      cfg.save(c);
      return console.log(`Saved ${a} key (${cfg.maskKey(key)}). Stored in ${cfg.configPath()}`);
    }
    case 'remove-key': {
      checkProvider(a);
      delete c.keys[a];
      if (c.provider === a) c.provider = null;
      cfg.save(c);
      return console.log(`Removed ${a} key.`);
    }
    case 'set': {
      if (a === 'provider') {
        checkProvider(b);
        c.provider = b;
      } else if (a === 'intensity') {
        if (!INTENSITIES.includes(b)) ui.fail(`intensity must be one of: ${INTENSITIES.join(', ')}`);
        c.intensity = b;
      } else if (a === 'model') {
        checkProvider(b);
        const model = args[3];
        if (!model) ui.fail('Usage: roast config set model <provider> <model-id>');
        c.models[b] = model;
      } else {
        ui.fail('Usage: roast config set <provider|intensity|model> ...');
      }
      cfg.save(c);
      return console.log('Saved.');
    }
    case 'show': {
      console.log(`provider:  ${c.provider || '(auto)'}`);
      console.log(`intensity: ${c.intensity}`);
      for (const p of PROVIDERS) {
        const key = cfg.getKey(p, c);
        const src = process.env[cfg.ENV_KEYS[p]] ? 'env' : 'config';
        console.log(`${p.padEnd(10)} key: ${cfg.maskKey(key)}${key ? ` (${src})` : ''}   model: ${c.models[p] || 'default'}`);
      }
      return;
    }
    case 'path':
      return console.log(cfg.configPath());
    default:
      ui.fail('Usage: roast config <set-key|remove-key|set|show|path>');
  }
}
