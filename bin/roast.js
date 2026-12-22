#!/usr/bin/env node
import { main } from '../src/cli.js';
import { CliError, red } from '../src/print.js';

main(process.argv.slice(2))
  .then((code) => {
    if (typeof code === 'number' && code !== 0) process.exit(code);
  })
  .catch((err) => {
    if (err instanceof CliError) {
      console.error(red(`✖ ${err.message}`));
    } else {
      console.error(err?.message || err);
    }
    process.exit(1);
  });
