// P00 — settings named in the plan, with their provisional defaults. Every one is UNCONFIRMED by the owner (plan section 18,
// audit rows A-12, A-26, A-30, A-32): a default here is a starting value, not an owner decision.
// `will.chunkMaxSeconds` (V7 default 20) is NOT included: the plan marks it SUPERSEDED by workload vectors (6.3, 11.1).
export interface SettingDef { readonly key: string; readonly default: number; readonly min: number; readonly max: number; readonly status: 'UNCONFIRMED'; readonly planRef: string }
export const SETTING_DEFS: readonly SettingDef[] = [
  { key: 'ask.maxQuestionsPerTurn', default: 1, min: 1, max: 4, status: 'UNCONFIRMED', planRef: 'A-12 / H-09' },
  { key: 'council.cosmeticReviewWindow', default: 50, min: 1, max: 1000, status: 'UNCONFIRMED', planRef: '6.4' },
  { key: 'council.holdMaxHours', default: 24, min: 1, max: 720, status: 'UNCONFIRMED', planRef: 'A-26 / 6.4' },
  { key: 'council.unfamiliarMinSuccesses', default: 3, min: 1, max: 100, status: 'UNCONFIRMED', planRef: 'A-30 / 6.4' },
];
/** The plan says "placeholder default 10 s until measured on the device profile". It is a placeholder, not a measured value. */
export const PLACEHOLDER_LOCAL_DEADLINE_MS = 10_000;

export interface Settings { get(key: string): number | undefined }
export type SettingsResult = { readonly ok: true; readonly settings: Settings } | { readonly ok: false; readonly errors: readonly string[] };
export function createSettings(overrides: Readonly<Record<string, unknown>> = {}): SettingsResult {
  const values = new Map<string, number>(); const errors: string[] = [];
  for (const d of SETTING_DEFS) values.set(d.key, d.default);
  for (const [k, v] of Object.entries(overrides)) {
    const d = SETTING_DEFS.find((x) => x.key === k);
    if (!d) { errors.push(`unknown setting ${k}`); continue; }
    if (typeof v !== 'number' || !Number.isInteger(v) || v < d.min || v > d.max) { errors.push(`${k} must be an integer from ${d.min} to ${d.max}`); continue; }
    values.set(k, v);
  }
  if (errors.length) return { ok: false, errors };
  return { ok: true, settings: { get: (key) => values.get(key) } };
}
export function defaultSettings(): Settings { const r = createSettings(); if (!r.ok) throw new Error('default settings invalid'); return r.settings; }
