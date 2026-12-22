export const BOOL_FLAGS = new Set(['no-ai', 'help', 'version', 'follow', 'daemon', 'no-notify']);

export const SHORT = {
  n: 'count',
  a: 'author',
  s: 'since',
  i: 'intensity',
  p: 'provider',
  m: 'model',
  r: 'repo',
  h: 'help',
  f: 'follow',
  v: 'version',
};

const KNOWN = new Set([...BOOL_FLAGS, ...Object.values(SHORT), 'until']);
const SIMPLE = /^[A-Za-z0-9_./:=@%+-]+$/;

export function isKnownFlag(key) {
  return KNOWN.has(key);
}

export function parseOptions(argv, base = {}) {
  const flags = { ...base };
  let i = 0;
  while (i < argv.length) {
    const arg = argv[i];
    if (arg === '--') {
      i += 1;
      break;
    }

    let key;
    let value;
    let step;
    let inline = false;

    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
      if (!isKnownFlag(key)) break;
      inline = eq !== -1;
      if (BOOL_FLAGS.has(key)) {
        if (inline) {
          const v = arg.slice(eq + 1).toLowerCase();
          if (v !== 'true' && v !== 'false') throw new Error(`--${key} expects true or false, got "${v}"`);
          value = v === 'true';
        } else {
          value = true;
        }
        step = 1;
      } else {
        value = inline ? arg.slice(eq + 1) : argv[i + 1];
        step = inline ? 1 : 2;
      }
    } else if (/^-[a-z]$/.test(arg)) {
      key = SHORT[arg[1]];
      if (!key) break;
      if (BOOL_FLAGS.has(key)) {
        value = true;
        step = 1;
      } else {
        value = argv[i + 1];
        step = 2;
      }
    } else {
      break;
    }

    if (value === undefined || value === '') throw new Error(`option --${key} requires a value`);
    if (!BOOL_FLAGS.has(key) && !inline && typeof value === 'string' && value.startsWith('-') && value !== '-' && !/^-\d+$/.test(value)) {
      throw new Error(`option --${key} requires a value`);
    }
    flags[key] = value;
    i += step;
  }
  return { flags, rest: argv.slice(i) };
}

export function mergeFlags(...parts) {
  return Object.assign({}, ...parts);
}

export function shellJoin(args) {
  return args
    .map((a) => (SIMPLE.test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`))
    .join(' ')
    .trim();
}
