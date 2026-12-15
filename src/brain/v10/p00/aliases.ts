// P00 — alias resolution over the Annex A table. Exact (case/space-normalised) lookups only; never fuzzy.
import { ALIAS_ROWS, type AliasRow } from './aliasTable.ts';
import { isParticipantId } from './participants.ts';

const norm = (s: string): string => s.trim().replace(/\s+/g, ' ').toUpperCase();
const INDEX = new Map<string, AliasRow[]>();
for (const a of ALIAS_ROWS) { const k = norm(a.historical); INDEX.set(k, [...(INDEX.get(k) ?? []), a]); }

export type AliasResolution =
  | { readonly ok: true; readonly canonical: readonly string[]; readonly status: AliasRow['status']; readonly final: boolean }
  | { readonly ok: false; readonly reason: 'NOT_AN_ALIAS' | 'UNRESOLVED_ALIAS' | 'AMBIGUOUS_ALIAS' };
/** `final` is true only for statuses the plan itself fixed; PROVISIONAL stays false until the Director confirms it in source. */
export function resolveAlias(name: string): AliasResolution {
  const hits = INDEX.get(norm(name)) ?? [];
  if (hits.length === 0) return { ok: false, reason: 'NOT_AN_ALIAS' };
  if (hits.length > 1) return { ok: false, reason: 'AMBIGUOUS_ALIAS' };
  const a = hits[0] as AliasRow;
  if (a.status === 'UNRESOLVED') return { ok: false, reason: 'UNRESOLVED_ALIAS' };
  return { ok: true, canonical: a.canonical, status: a.status, final: a.status !== 'PROVISIONAL' };
}
export interface AliasIssue { readonly code: 'ALIAS_COLLISION' | 'ALIAS_TARGET_UNREGISTERED' | 'ALIAS_SHADOWS_CANONICAL'; readonly detail: string }
export function validateAliasTable(rows: readonly AliasRow[] = ALIAS_ROWS): AliasIssue[] {
  const issues: AliasIssue[] = []; const seen = new Map<string, string>();
  for (const a of rows) {
    const k = norm(a.historical);
    const prev = seen.get(k);
    if (prev !== undefined) issues.push({ code: 'ALIAS_COLLISION', detail: `${a.historical} is listed twice` });
    seen.set(k, a.historical);
    if (isParticipantId(a.historical) && !(a.canonical.length === 1 && a.canonical[0] === a.historical)) issues.push({ code: 'ALIAS_SHADOWS_CANONICAL', detail: `${a.historical} is already a canonical ID` });
    for (const c of a.canonical) if (!isParticipantId(c) && c !== 'ANY_REGISTERED_PARTICIPANT') issues.push({ code: 'ALIAS_TARGET_UNREGISTERED', detail: `${a.historical} -> ${c}` });
  }
  return issues;
}
