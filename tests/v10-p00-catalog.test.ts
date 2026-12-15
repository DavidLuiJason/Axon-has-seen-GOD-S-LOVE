import {
  ALIAS_ROWS, HANDOVER_ROWS, OUTCOMES, PARTICIPANTS, SETTING_DEFS, STEP_OUTCOMES, WORKFLOW_STATES, EVIDENCE_CLASSES, EFFECTS, ANY_REGISTERED_PARTICIPANT,
  createSettings, defaultSettings, isParticipantId, lintNormativeText, participantKind, registryDuplicates, resolveAlias, validateAliasTable, validateCatalog,
  type AliasRow, type HandoverRow,
} from '../src/brain/v10/p00/index.ts';

let checks = 0;
function assert(value: unknown, label: string): asserts value { checks += 1; if (!value) throw new Error(`FAIL: ${label}`); }
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function main(): void {
  // ---- vocabulary
  assert(OUTCOMES.length === 9 && new Set(OUTCOMES).size === 9, '01 nine distinct final outcomes');
  assert(WORKFLOW_STATES.length === 27 && new Set(WORKFLOW_STATES).size === 27, '02 27 distinct Workflow states');
  assert(STEP_OUTCOMES.every((s) => !(WORKFLOW_STATES as readonly string[]).includes(s) && !(OUTCOMES as readonly string[]).includes(s)), '03 step results share no name with states or outcomes');
  assert(EVIDENCE_CLASSES.length === 4 && EFFECTS.length === 5, '04 four evidence classes, five effects');
  assert(!(OUTCOMES as readonly string[]).includes('SUCCESS') && !(OUTCOMES as readonly string[]).includes('DONE'), '05 no loose success word in the outcome vocabulary');

  // ---- participants
  assert(registryDuplicates().length === 0, '06 no duplicate ParticipantId');
  for (const id of ['CYPHER', 'CORTEX', 'COUNCIL', 'GENESIS', 'TRACE', 'WARDEN']) assert(participantKind(id) === 'PRINCIPAL_SYSTEM', `07 ${id} is a principal system`);
  assert(participantKind('CORTEX_WILL') === 'CORTEX_MODULE', '08 CORTEX_WILL is an internal module, not a peer');
  assert(participantKind('PROJECT_GRAPH') === 'DERIVED_VIEW' && participantKind('ACTIVITY_VIEW') === 'DERIVED_VIEW', '09 derived views');
  assert(participantKind('OWNER') === 'HUMAN_ACTOR' && participantKind('OWNER_APPROVAL_UI') === 'SUPPORT_OR_PORT', '10 owner vs the approval port');
  assert(!isParticipantId(ANY_REGISTERED_PARTICIPANT), '11 the wildcard is not a participant');
  for (const id of ['PROTOCOL_RUNTIME', 'PROTOCOL_REGISTRY', 'SOURCE_FINDER', 'PREDICTION_JOURNAL', 'CAPABILITY_ADAPTER', 'RECONCILER']) assert(isParticipantId(id), `12 ${id} registered`);

  // ---- catalog
  assert(HANDOVER_ROWS.length === 51, '13 51 handover rows');
  HANDOVER_ROWS.forEach((r, i) => assert(r.id === `H-${String(i + 1).padStart(2, '0')}`, `14 row order ${r.id}`));
  assert(HANDOVER_ROWS.every((r) => r.status === 'DIRECTOR_NORMALIZED'), '15 no row is claimed SOURCE_VERIFIED or BUILD_READY');
  const issues = validateCatalog();
  assert(issues.length === 0, `16 the shipped catalog validates clean: ${JSON.stringify(issues.slice(0, 3))}`);
  const types = new Set(HANDOVER_ROWS.flatMap((r) => r.messages.map((m) => m.messageType)));
  assert(types.size === 61, `17 61 distinct message types, got ${types.size}`);
  const h30 = HANDOVER_ROWS.find((r) => r.id === 'H-30') as HandoverRow;
  assert(h30.messages.length === 2 && h30.messages[0]?.kind === 'COMMAND' && h30.messages[1]?.kind === 'EVENT', '18 H-30 is a command plus an event');
  const h25 = HANDOVER_ROWS.find((r) => r.id === 'H-25') as HandoverRow;
  assert(h25.messages[0]?.recipients.join() === 'CORTEX,RESPONSE,PROJECT_GRAPH,ACTIVITY_VIEW,WARDEN', '19 H-25 has the exact typed subscriber set (no wildcard)');
  const h50 = HANDOVER_ROWS.find((r) => r.id === 'H-50') as HandoverRow;
  assert(h50.senders.length === 8 && h50.messages[0]?.recipients.join() === 'WORKFLOW', '20 H-50 eight allowed requesters, one owner');
  assert(HANDOVER_ROWS.filter((r) => r.idempotencyClass === 'EFFECT').map((r) => r.id).join() === 'H-19,H-21,H-22,H-23', '21 effect rows are H-19, H-21, H-22, H-23');
  assert(HANDOVER_ROWS.filter((r) => r.idempotencyClass === 'REPLY').map((r) => r.id).join() === 'H-14,H-24,H-28,H-40', '22 reply rows carry the REPLY class');

  // ---- validator catches defects
  const bad = (mut: (r: HandoverRow[]) => void): string[] => { const rows = clone(HANDOVER_ROWS) as HandoverRow[]; mut(rows); return validateCatalog(rows).map((i) => i.code); };
  assert(bad((r) => { (r[0] as unknown as { senders: string[] }).senders = ['NOBODY']; }).includes('UNREGISTERED_PARTICIPANT'), '23 unregistered sender fails the build');
  assert(bad((r) => { (r[1] as unknown as { status: string }).status = 'SOURCE_VERIFIED'; }).includes('ROW_STATUS_OVERCLAIMED'), '24 an overclaimed status fails');
  assert(bad((r) => { (r[2] as unknown as { schema: string }).schema = (r[1] as HandoverRow).schema; }).includes('DUPLICATE_SCHEMA'), '25 duplicate schema fails');
  assert(bad((r) => { (r[3] as unknown as { fields: unknown[] }).fields = []; }).includes('PAYLOAD_WITHOUT_SCHEMA'), '26 a payload without schema fails');
  assert(bad((r) => { (r[4] as unknown as { traceEvent: string }).traceEvent = ''; }).includes('MISSING_TRACE_EVENT'), '27 a missing TRACE event fails');
  assert(bad((r) => { (r[5] as unknown as { carriers: string[] }).carriers = []; }).includes('NO_CARRIER_PARTS'), '28 a row without a carrier part fails');
  assert(bad((r) => { (r[10] as unknown as { messages: unknown[] }).messages = [{ messageType: 'task.create', kind: 'COMMAND', recipients: ['WORKFLOW'] }]; (r[10] as unknown as { senders: string[] }).senders = ['INTAKE']; }).includes('MESSAGE_TYPE_COLLISION'), '29 an alias/type collision fails');
  assert(bad((r) => { (r[8] as unknown as { messages: { recipients: string[] }[] }).messages[0]!.recipients = ['GHOST']; }).includes('UNREGISTERED_PARTICIPANT'), '30 unregistered recipient fails');

  // ---- aliases (exact only, never fuzzy)
  assert(ALIAS_ROWS.length === 19 && validateAliasTable().length === 0, '31 alias table (19 rows) is valid');
  const k = resolveAlias('KNOWLEDGE');
  assert(k.ok && k.canonical[0] === 'KNOWLEDGE_LIBRARY' && k.final === false, '32 KNOWLEDGE resolves but stays PROVISIONAL (not final)');
  const w = resolveAlias('will');
  assert(w.ok && w.canonical[0] === 'CORTEX_WILL' && w.final === true, '33 WILL is assigned by the plan (final)');
  const d = resolveAlias('KNOWLEDGE (dictionary)');
  assert(d.ok && d.canonical[0] === 'DICTIONARY_SLOT', '34 the dictionary role split resolves separately');
  assert(!resolveAlias('knowlege').ok && !resolveAlias('KNOWLEDGE LIB').ok, '35 no fuzzy matching');
  const sub = resolveAlias('SUBSCRIBERS (H-25)');
  assert(sub.ok && sub.canonical.length === 5, '36 the wildcard SUBSCRIBERS expands to five exact participants');
  const dup: AliasRow[] = [...ALIAS_ROWS, ALIAS_ROWS[0] as AliasRow];
  assert(validateAliasTable(dup).some((i) => i.code === 'ALIAS_COLLISION'), '37 alias collision detected');
  assert(validateAliasTable([{ historical: 'X', canonical: ['NOT_REGISTERED'], type: 't', status: 'PROVISIONAL' }]).some((i) => i.code === 'ALIAS_TARGET_UNREGISTERED'), '38 alias to an unregistered ID detected');
  assert(validateAliasTable([{ historical: 'CORTEX', canonical: ['COUNCIL'], type: 't', status: 'PROVISIONAL' }]).some((i) => i.code === 'ALIAS_SHADOWS_CANONICAL'), '39 an alias cannot shadow a canonical ID');

  // ---- settings
  const s = defaultSettings();
  assert(s.get('ask.maxQuestionsPerTurn') === 1 && s.get('council.holdMaxHours') === 24 && s.get('council.cosmeticReviewWindow') === 50 && s.get('council.unfamiliarMinSuccesses') === 3, '40 provisional defaults');
  assert(SETTING_DEFS.every((x) => x.status === 'UNCONFIRMED'), '41 every default is marked UNCONFIRMED');
  assert(s.get('will.chunkMaxSeconds') === undefined, '42 the superseded will.chunkMaxSeconds is not a setting');
  assert(!createSettings({ 'ask.maxQuestionsPerTurn': 5 }).ok && !createSettings({ 'ask.maxQuestionsPerTurn': 1.5 }).ok && !createSettings({ nope: 1 }).ok, '43 out-of-range, non-integer and unknown settings rejected');
  const s4 = createSettings({ 'ask.maxQuestionsPerTurn': 4 });
  assert(s4.ok && s4.settings.get('ask.maxQuestionsPerTurn') === 4, '44 a valid override applies');

  // ---- lint
  assert(lintNormativeText('The Convener selects seats for each review.').length === 1, '45 selective-seat wording found');
  assert(lintNormativeText('only seats whose area matches').length === 1 && lintNormativeText('the five seats vote').length === 1, '46 other removed wording found');
  assert(lintNormativeText('SUBSCRIBERS (H-25)').length === 1, '47 wildcard SUBSCRIBERS found');
  assert(lintNormativeText('HISTORICAL (V7): selects seats').length === 0, '48 historical fence is respected');
  assert(lintNormativeText('All nine seats report every time.').length === 0, '49 current wording is clean');

  console.log(`Brain contracts P00 catalog passed: ${checks} cases`);
}
main();
