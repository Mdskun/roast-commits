import * as cfg from './config.js';
import * as ui from './print.js';

const { PROVIDERS, INTENSITIES } = cfg;

export function resolveOpts(flags = {}) {
  const saved = cfg.load();
  const intensity = flags.intensity || saved.intensity || 'medium';
  if (!INTENSITIES.includes(intensity)) {
    ui.fail(`intensity must be one of: ${INTENSITIES.join(', ')}`);
  }
  if (flags.provider && !PROVIDERS.includes(flags.provider)) {
    ui.fail(`provider must be one of: ${PROVIDERS.join(', ')}`);
  }
  if (flags.model === true) ui.fail('--model requires a value');
  return {
    intensity,
    provider: flags.provider || undefined,
    model: flags.model || undefined,
    useAI: !(flags['no-ai'] || process.env.ROAST_NO_AI === '1'),
  };
}

export function checkProvider(p) {
  if (!PROVIDERS.includes(p)) ui.fail(`provider must be one of: ${PROVIDERS.join(', ')}`);
}
