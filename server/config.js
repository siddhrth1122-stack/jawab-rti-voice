// Environment reading (architecture §11). An empty or whitespace-only value counts as unset.

export const DEFAULT_MODEL = 'claude-haiku-5-5';
export const DEFAULT_ANTHROPIC_BASE_URL = 'https://api.anthropic.com';
export const DEFAULT_WISPR_URL = 'https://platform-api.wisprflow.ai/api/v1/dash/api';
export const SARVAM_BASE_URL = 'https://api.sarvam.ai'; // architecture §19.1: not read from the environment

export function readConfig(env = process.env) {
  const get = (name) => {
    const v = env[name];
    return typeof v === 'string' && v.trim() ? v.trim() : null;
  };
  const port = Number.parseInt(get('PORT') || '', 10);
  return {
    anthropicKey: get('ANTHROPIC_API_KEY'),
    anthropicModel: get('ANTHROPIC_MODEL') || DEFAULT_MODEL,
    anthropicBaseUrl: (get('ANTHROPIC_BASE_URL') || DEFAULT_ANTHROPIC_BASE_URL).replace(/\/+$/, ''),
    wisprKey: get('WISPR_FLOW_API_KEY'),
    wisprUrl: get('WISPR_FLOW_API_URL') || DEFAULT_WISPR_URL,
    sttProvider: get('STT_PROVIDER'),
    sttKey: get('STT_API_KEY'),
    sarvamBaseUrl: SARVAM_BASE_URL,
    port: Number.isInteger(port) && port > 0 ? port : 3000,
  };
}
