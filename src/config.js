import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CONFIG_DIR =
  process.env.ROAST_HOME ||
  path.join(
    process.env.XDG_CONFIG_HOME ||
      (process.platform === 'win32' ? process.env.APPDATA : '') ||
      path.join(os.homedir(), '.config'),
    'roast-commits',
  );

const FILE = path.join(CONFIG_DIR, 'config.json');

export const PROVIDERS = ['anthropic', 'openai', 'gemini'];
export const INTENSITIES = ['mild', 'medium', 'savage'];
export const ENV_KEYS = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
};

const DEFAULTS = { provider: null, intensity: 'medium', models: {}, keys: {} };

export function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('invalid config');
    return {
      ...DEFAULTS,
      ...raw,
      provider: PROVIDERS.includes(raw.provider) ? raw.provider : null,
      intensity: INTENSITIES.includes(raw.intensity) ? raw.intensity : 'medium',
      models: raw.models && typeof raw.models === 'object' && !Array.isArray(raw.models) ? raw.models : {},
      keys: raw.keys && typeof raw.keys === 'object' && !Array.isArray(raw.keys) ? raw.keys : {},
    };
  } catch {
    return { ...DEFAULTS, models: {}, keys: {} };
  }
}

export function save(cfg) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  fs.chmodSync(CONFIG_DIR, 0o700);
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { mode: 0o600 });
    fs.chmodSync(tmp, 0o600);
    fs.renameSync(tmp, FILE);
  } catch (err) {
    try {
      fs.unlinkSync(tmp);
    } catch {}
    throw err;
  }
}

export function configPath() {
  return FILE;
}

export function getKey(provider, cfg = load()) {
  return process.env[ENV_KEYS[provider]] || cfg.keys?.[provider] || null;
}

export function configuredProviders(cfg = load()) {
  return PROVIDERS.filter((p) => getKey(p, cfg));
}

export function providerChain(cfg = load()) {
  const available = configuredProviders(cfg);
  if (!available.length) return [];
  const primary = cfg.provider && available.includes(cfg.provider) ? cfg.provider : available[0];
  return [primary, ...available.filter((p) => p !== primary)];
}

export function maskKey(key) {
  if (!key) return '(not set)';
  if (key.length <= 12) return '*'.repeat(key.length);
  return `${key.slice(0, 4)}…${key.slice(-3)}`;
}
