import { createHash } from 'node:crypto';
import { normalizeRepositoryPath } from './authorization';

/** Pure data bindings, not a scheduler, identity authenticator or approval gate. */
export type ReviewOutcome = 'ready-for-user-review' | 'internal-revision' | 'user-decision' | 'incomplete';
export type Decision = Readonly<{
  id: string; revision: string; origin: 'original' | 'inferred' | 'confirmed';
  text: string; source: string; rationale: string;
}>;
export type ReviewPacket = Readonly<{
  originalRequest: string;
  productPath: string;
  revision: string;
  fullDocument: string;
  decisions: readonly Decision[];
  candidateQuestions: readonly Readonly<{ id: string; text: string }>[];
  sources: readonly Readonly<{ path: string; content: string; sha256: string }>[];
  authorExecutionRef: string;
  remainingReviewBudget: number;
}>;
export type CandidateSnapshot = Readonly<{ path: string; content: string; sha256: string }>;
export type ReviewFinding = Readonly<{
  id: string; location: string; source: string; impact: string; suggestion: string;
  owner: 'Discovery' | 'user' | 'DiscoveryReviewer';
  disposition: 'open' | 'corrected' | 'disputed' | 'deferred' | 'excluded' | 'resolved';
}>;
export type ReviewResult = Readonly<{
  outcome: ReviewOutcome;
  findings: readonly ReviewFinding[];
  unfinishedScope: readonly string[];
  neededEvidence: readonly string[];
}>;
export type ReviewBinding = Readonly<{
  productPath: string; revision: string; substantiveSha256: string;
  sourceDigests: readonly Readonly<{ path: string; sha256: string }>[];
  authorExecutionRef: string; reviewerExecutionRef: string;
}>;
/** Quoted history is data, never adopted requirements, decisions or approval authority. */
export type ReviewRecord = Readonly<{
  schemaVersion: 2; kind: 'review-return'; eventId: string;
  binding: ReviewBinding;
  result: ReviewResult;
  returnTraceRef: string;
  payloadSha256: string;
}>;
type ReturnLink = Readonly<{
  returnEventId: string; returnPayloadSha256: string; returnTraceRef: string;
}>;
export type DispositionRecord = Readonly<{
  schemaVersion: 2; kind: 'disposition-progress'; eventId: string;
  returned: ReturnLink; traceRef: string;
  changes: readonly Readonly<{
    findingId: string; disposition: ReviewFinding['disposition']; response: string; evidence: readonly string[];
  }>[];
  progress: Readonly<{
    completedScope: readonly string[]; unfinishedScope: readonly string[]; neededEvidence: readonly string[];
  }>;
  payloadSha256: string;
}>;
export type ApprovalReceipt = Readonly<{
  schemaVersion: 2; kind: 'approval-receipt'; eventId: string;
  returned: ReturnLink; revision: string; quote: string; traceRef: string;
  payloadSha256: string;
}>;
export type ReviewHistoryEvent = ReviewRecord | DispositionRecord | ApprovalReceipt;
/** Retain from the actual return, outside the mutable document; not authenticated by this helper. */
export type ReviewExpectation = Readonly<{
  binding: ReviewBinding; eventId: string; returnTraceRef: string; payloadSha256: string;
}>;
const outcomes = ['ready-for-user-review', 'internal-revision', 'user-decision', 'incomplete'];
const dispositions = ['open', 'corrected', 'disputed', 'deferred', 'excluded', 'resolved'];
const digestPattern = /^[a-f0-9]{64}$/;
const refPattern = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/;
const revisionPattern = /^R[1-9]\d*$/;
const idPattern = /^[A-Z][A-Z0-9]*-\d+$/;
export const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`discovery review: ${message}`);
}
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const matches = (value: unknown, pattern: RegExp): value is string => typeof value === 'string' && pattern.test(value);
function keys(value: unknown, expected: readonly string[]): asserts value is Record<string, unknown> {
  requireValue(value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === expected.length
    && Object.keys(value).every(key => expected.includes(key)), 'invalid schema fields');
}
function unique(values: readonly string[]): void {
  requireValue(new Set(values).size === values.length, 'duplicate identifier');
}
function proseList(value: unknown): asserts value is string[] {
  requireValue(Array.isArray(value) && value.every(text), 'invalid quoted text list');
}
function productPath(value: unknown): void {
  requireValue(typeof value === 'string' && normalizeRepositoryPath(value) === value
    && /^spec\/[^/]+\.product\.md$/.test(value), 'invalid product path');
}
function validateBinding(value: unknown): asserts value is ReviewBinding {
  keys(value, ['productPath', 'revision', 'substantiveSha256', 'sourceDigests', 'authorExecutionRef', 'reviewerExecutionRef']);
  productPath(value.productPath);
  requireValue(matches(value.revision, revisionPattern) && matches(value.substantiveSha256, digestPattern), 'invalid revision/digest');
  requireValue(matches(value.authorExecutionRef, refPattern) && matches(value.reviewerExecutionRef, refPattern)
    && value.authorExecutionRef !== value.reviewerExecutionRef, 'distinct execution references required (not identity proof)');
  requireValue(Array.isArray(value.sourceDigests), 'source digests missing');
  for (const source of value.sourceDigests) {
    keys(source, ['path', 'sha256']);
    requireValue(typeof source.path === 'string' && normalizeRepositoryPath(source.path) === source.path
      && matches(source.sha256, digestPattern), 'invalid source digest');
  }
  unique(value.sourceDigests.map(source => source.path as string));
}
function validateResult(value: unknown): asserts value is ReviewResult {
  keys(value, ['outcome', 'findings', 'unfinishedScope', 'neededEvidence']);
  requireValue(outcomes.includes(value.outcome as string), 'invalid review outcome');
  requireValue(Array.isArray(value.findings), 'findings missing');
  for (const finding of value.findings) {
    keys(finding, ['id', 'location', 'source', 'impact', 'suggestion', 'owner', 'disposition']);
    requireValue(matches(finding.id, idPattern)
      && [finding.location, finding.source, finding.impact, finding.suggestion].every(text)
      && ['Discovery', 'user', 'DiscoveryReviewer'].includes(finding.owner as string)
      && dispositions.includes(finding.disposition as string), 'located source-backed finding required');
  }
  unique(value.findings.map(finding => finding.id as string));
  proseList(value.unfinishedScope);
  proseList(value.neededEvidence);
  requireValue(value.outcome !== 'ready-for-user-review'
    || (value.unfinishedScope.length === 0 && value.neededEvidence.length === 0
      && value.findings.every(finding => ['resolved', 'excluded', 'deferred'].includes(finding.disposition as string))),
  'unfinished review cannot be ready');
}

// Stable serialization binds semantic field values, not insertion order.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
  }
  // Single-line, delimiter-safe JSON, including literal comment terminators in quoted findings.
  return JSON.stringify(value).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
}

function seal<T extends object>(payload: T): T & { payloadSha256: string } {
  return { ...payload, payloadSha256: sha256(canonical(payload)) };
}
function validateLink(value: unknown): asserts value is ReturnLink {
  keys(value, ['returnEventId', 'returnPayloadSha256', 'returnTraceRef']);
  requireValue(matches(value.returnEventId, refPattern) && matches(value.returnTraceRef, refPattern)
    && matches(value.returnPayloadSha256, digestPattern), 'invalid return link');
}
export function validateReviewHistoryEvent(value: unknown): asserts value is ReviewHistoryEvent {
  requireValue(value !== null && typeof value === 'object' && 'kind' in value, 'history event required');
  const event = value as Record<string, unknown>;
  if (event.kind === 'review-return') {
    keys(event, ['schemaVersion', 'kind', 'eventId', 'binding', 'result', 'returnTraceRef', 'payloadSha256']);
    validateBinding(event.binding);
    validateResult(event.result);
    requireValue(matches(event.returnTraceRef, refPattern), 'invalid return trace');
  } else if (event.kind === 'disposition-progress') {
    keys(event, ['schemaVersion', 'kind', 'eventId', 'returned', 'traceRef', 'changes', 'progress', 'payloadSha256']);
    validateLink(event.returned);
    requireValue(matches(event.traceRef, refPattern) && Array.isArray(event.changes), 'invalid disposition trace/changes');
    for (const change of event.changes) {
      keys(change, ['findingId', 'disposition', 'response', 'evidence']);
      requireValue(matches(change.findingId, idPattern) && dispositions.includes(change.disposition as string)
        && text(change.response), 'invalid disposition response');
      proseList(change.evidence);
    }
    unique(event.changes.map(change => change.findingId as string));
    keys(event.progress, ['completedScope', 'unfinishedScope', 'neededEvidence']);
    proseList(event.progress.completedScope);
    proseList(event.progress.unfinishedScope);
    proseList(event.progress.neededEvidence);
  } else if (event.kind === 'approval-receipt') {
    keys(event, ['schemaVersion', 'kind', 'eventId', 'returned', 'revision', 'quote', 'traceRef', 'payloadSha256']);
    validateLink(event.returned);
    requireValue(matches(event.revision, revisionPattern) && text(event.quote)
      && matches(event.traceRef, refPattern), 'invalid approval receipt');
  } else {
    throw new Error('discovery review: unsupported history kind');
  }
  requireValue(event.schemaVersion === 2 && matches(event.eventId, refPattern)
    && matches(event.payloadSha256, digestPattern), 'invalid history version/id/digest');
  const { payloadSha256, ...payload } = event;
  requireValue(payloadSha256 === sha256(canonical(payload)), 'history payload digest mismatch');
}
export function validateReviewRecord(value: unknown): asserts value is ReviewRecord {
  validateReviewHistoryEvent(value);
  requireValue(value.kind === 'review-return', 'review-return required');
}

function linkOf(record: ReviewRecord): ReturnLink {
  return { returnEventId: record.eventId, returnPayloadSha256: record.payloadSha256, returnTraceRef: record.returnTraceRef };
}
function validateHistory(events: readonly ReviewHistoryEvent[]): void {
  unique(events.map(event => event.eventId));
  const returns = new Map<string, ReviewRecord>();
  for (const event of events) {
    validateReviewHistoryEvent(event);
    if (event.kind === 'review-return') {
      returns.set(event.eventId, event);
    } else {
      const returned = returns.get(event.returned.returnEventId);
      requireValue(returned && canonical(linkOf(returned)) === canonical(event.returned), 'missing/mismatched prior return');
      if (event.kind === 'approval-receipt') {
        requireValue(event.revision === returned.binding.revision, 'receipt revision mismatch');
      } else {
        requireValue(event.changes.every(change => returned.result.findings.some(finding => finding.id === change.findingId)),
          'disposition references unknown finding');
      }
    }
  }
}
function parseHistory(document: string): { events: ReviewHistoryEvent[]; remainder: string } {
  const events: ReviewHistoryEvent[] = [];
  const remainder = document.replace(/<!-- discovery-review:v2\r?\n([^\r\n]*)\r?\n-->/g, (_whole, json: string) => {
    const event: unknown = JSON.parse(json);
    validateReviewHistoryEvent(event);
    requireValue(json === canonical(event), 'history must be canonical delimiter-safe JSON');
    events.push(event);
    return '';
  });
  requireValue(!remainder.includes('<!-- discovery-review:'), 'malformed/legacy review metadata; rebind required');
  validateHistory(events);
  return { events, remainder };
}

/** Preamble = title, blank lines and exact Revision/Status controls, before any body prose/code/heading. */
function productHeader(document: string): { revision: string; projection: string } {
  const lines = document.match(/[^\n]*(?:\n|$)/g)?.filter(Boolean) ?? [];
  requireValue(lines[0]?.startsWith('# '), 'product title required');
  let revision: string | undefined;
  let statusOffset: number | undefined;
  let statusLength = 0;
  let offset = lines[0].length;
  for (const line of lines.slice(1)) {
    const body = line.replace(/\r?\n$/, '');
    if (/^\s*(Revision|Status)\s*:/i.test(body)) {
      const revisionControl = body.match(/^Revision: (R[1-9]\d*)$/);
      const statusControl = body.match(/^Status: (Draft|Approved)$/);
      requireValue(revisionControl || statusControl, 'ambiguous header control');
      if (revisionControl) {
        requireValue(revision === undefined, 'duplicate Revision control');
        revision = revisionControl[1];
      } else {
        requireValue(statusOffset === undefined, 'duplicate Status control');
        statusOffset = offset;
        statusLength = body.length;
      }
    } else if (body.trim() !== '') {
      break;
    }
    offset += line.length;
  }
  requireValue(revision !== undefined && statusOffset !== undefined, 'unique preamble Revision/Status controls required');
  return {
    revision,
    projection: document.slice(0, statusOffset) + 'Status: Draft' + document.slice(statusOffset + statusLength),
  };
}

/** Only exact closed-schema history is data-only. No ignored headings or comment regions. */
export function substantiveDocument(document: string): string {
  let { remainder } = parseHistory(document);
  let approvalCount = 0;
  let retainedApprovals = 0;
  remainder = remainder.replace(/<!-- product-approval:v1\r?\n([\s\S]*?)\r?\n-->/g, (whole, json: string) => {
    requireValue(++approvalCount === 1, 'duplicate approval marker');
    const approval: unknown = JSON.parse(json);
    keys(approval, ['revision', 'status', 'contentSha256', 'evidence']);
    requireValue(matches(approval.revision, revisionPattern) && approval.status === 'Approved'
      && matches(approval.contentSha256, digestPattern) && text(approval.evidence), 'invalid approval metadata');
    // Actual confirmation prose belongs in a linked receipt. Legacy prose stays substantive.
    if (approval.evidence === `User explicitly approved revision ${approval.revision}`) {
      requireValue(json === JSON.stringify(approval) || json === canonical(approval),
        'approval metadata must be exact JSON without duplicate fields');
      return '';
    }
    retainedApprovals += 1;
    return whole;
  });
  requireValue((remainder.match(/<!-- product-approval:/g)?.length ?? 0) === retainedApprovals, 'malformed approval metadata');
  return productHeader(remainder).projection;
}

export function validateReviewPacket(value: ReviewPacket): void {
  keys(value, ['originalRequest', 'productPath', 'revision', 'fullDocument', 'decisions',
    'candidateQuestions', 'sources', 'authorExecutionRef', 'remainingReviewBudget']);
  productPath(value.productPath);
  requireValue(text(value.originalRequest) && matches(value.revision, revisionPattern)
    && text(value.fullDocument) && productHeader(value.fullDocument).revision === value.revision,
  'original request/full revision draft required');
  substantiveDocument(value.fullDocument);
  requireValue(matches(value.authorExecutionRef, refPattern)
    && Number.isSafeInteger(value.remainingReviewBudget) && value.remainingReviewBudget >= 0, 'execution/budget missing');
  requireValue(Array.isArray(value.decisions) && Array.isArray(value.candidateQuestions)
    && Array.isArray(value.sources), 'context collections required (explicit empty allowed when irrelevant)');
  for (const decision of value.decisions) {
    keys(decision, ['id', 'revision', 'origin', 'text', 'source', 'rationale']);
    requireValue(matches(decision.id, idPattern) && matches(decision.revision, revisionPattern)
      && ['original', 'inferred', 'confirmed'].includes(decision.origin as string)
      && text(decision.text) && text(decision.source) && text(decision.rationale), 'invalid decision provenance');
  }
  unique(value.decisions.map(decision => decision.id));
  for (const question of value.candidateQuestions) {
    keys(question, ['id', 'text']);
    requireValue(matches(question.id, idPattern) && text(question.text), 'invalid question');
  }
  unique(value.candidateQuestions.map(question => question.id));
  for (const source of value.sources) {
    keys(source, ['path', 'content', 'sha256']);
    requireValue(typeof source.path === 'string' && normalizeRepositoryPath(source.path) === source.path && text(source.content)
      && matches(source.sha256, digestPattern) && sha256(source.content) === source.sha256, 'source content/digest mismatch');
  }
  unique(value.sources.map(source => source.path));
}

function validateSnapshot(snapshot: CandidateSnapshot): void {
  keys(snapshot, ['path', 'content', 'sha256']);
  productPath(snapshot.path);
  requireValue(text(snapshot.content) && matches(snapshot.sha256, digestPattern)
    && sha256(snapshot.content) === snapshot.sha256, 'candidate snapshot content/digest mismatch');
}
/** Compare to a complete supported-route read; cannot prove that the caller actually performed that read. */
export function assertPacketMatchesSnapshot(packet: ReviewPacket, snapshot: CandidateSnapshot): void {
  validateSnapshot(snapshot);
  validateReviewPacket(packet);
  requireValue(packet.productPath === snapshot.path && packet.fullDocument === snapshot.content
    && sha256(packet.fullDocument) === snapshot.sha256, 'packet differs from complete loaded candidate snapshot');
}
export function createReviewPacket(
  context: Omit<ReviewPacket, 'fullDocument'>, snapshot: CandidateSnapshot,
): ReviewPacket {
  const packet = { ...context, fullDocument: snapshot.content };
  assertPacketMatchesSnapshot(packet, snapshot);
  return packet;
}

export function bindReview(packet: ReviewPacket, reviewerExecutionRef: string): ReviewBinding {
  validateReviewPacket(packet);
  const { remainingReviewBudget: _budget, authorExecutionRef, fullDocument, sources, ...substance } = packet;
  const sourceDigests = sources.map(({ path, sha256 }) => ({ path, sha256 })).sort((a, b) => a.path.localeCompare(b.path));
  const binding: ReviewBinding = {
    productPath: packet.productPath, revision: packet.revision, authorExecutionRef, reviewerExecutionRef,
    sourceDigests, substantiveSha256: sha256(canonical({
      ...substance, fullDocument: substantiveDocument(fullDocument), sourceDigests,
    })),
  };
  validateBinding(binding);
  return binding;
}

export function createReviewRecord(
  packet: ReviewPacket, reviewerExecutionRef: string, result: ReviewResult,
  provenance: Readonly<{ eventId: string; returnTraceRef: string }>,
): ReviewRecord {
  validateResult(result);
  keys(provenance, ['eventId', 'returnTraceRef']);
  const record: ReviewRecord = seal({
    schemaVersion: 2 as const, kind: 'review-return' as const, ...provenance,
    binding: bindReview(packet, reviewerExecutionRef),
    // Own the returned snapshot: subsequent caller mutation must not rewrite history.
    result: JSON.parse(canonical(result)) as ReviewResult,
  });
  validateReviewRecord(record);
  return record;
}

export function reviewExpectation(record: ReviewRecord): ReviewExpectation {
  validateReviewRecord(record);
  return JSON.parse(canonical({
    binding: record.binding, eventId: record.eventId, returnTraceRef: record.returnTraceRef, payloadSha256: record.payloadSha256,
  })) as ReviewExpectation;
}

export function createDispositionRecord(
  record: ReviewRecord,
  update: Pick<DispositionRecord, 'eventId' | 'traceRef' | 'changes' | 'progress'>,
): DispositionRecord {
  validateReviewRecord(record);
  keys(update, ['eventId', 'traceRef', 'changes', 'progress']);
  const event: DispositionRecord = seal({
    schemaVersion: 2 as const, kind: 'disposition-progress' as const, returned: linkOf(record), ...update,
  });
  validateHistory([record, event]);
  return JSON.parse(canonical(event)) as DispositionRecord;
}

export function createApprovalReceipt(
  record: ReviewRecord,
  receipt: Pick<ApprovalReceipt, 'eventId' | 'revision' | 'quote' | 'traceRef'>,
): ApprovalReceipt {
  validateReviewRecord(record);
  keys(receipt, ['eventId', 'revision', 'quote', 'traceRef']);
  const event: ApprovalReceipt = seal({
    schemaVersion: 2 as const, kind: 'approval-receipt' as const, returned: linkOf(record), ...receipt,
  });
  validateHistory([record, event]);
  return event;
}

/** Structural freshness/integrity ONLY, checked against a separately retained actual-return reference. */
export function isReviewCurrent(packet: ReviewPacket, record: ReviewRecord, expected: ReviewExpectation): boolean {
  try {
    validateReviewRecord(record);
    keys(expected, ['binding', 'eventId', 'returnTraceRef', 'payloadSha256']);
    requireValue(canonical(reviewExpectation(record)) === canonical(expected), 'unexpected return/trace/binding');
    const { events } = parseHistory(packet.fullDocument);
    // The pre-registration packet is valid too. A selected persisted event may not replace the actual return.
    const selected = events.find(event => event.eventId === expected.eventId);
    requireValue(!selected || canonical(selected) === canonical(record), 'persisted return differs from expected return');
    return canonical(bindReview(packet, record.binding.reviewerExecutionRef)) === canonical(record.binding);
  } catch { return false; }
}

export function readReviewHistory(document: string): ReviewHistoryEvent[] {
  substantiveDocument(document); // reject malformed/smuggled records before returning any
  return parseHistory(document).events;
}
export function readReviewRecords(document: string): ReviewRecord[] {
  return readReviewHistory(document).filter((event): event is ReviewRecord => event.kind === 'review-return');
}
export function appendReviewRecord(document: string, record: ReviewHistoryEvent): string {
  substantiveDocument(document);
  validateHistory([...parseHistory(document).events, record]);
  return `${document}<!-- discovery-review:v2\n${canonical(record)}\n-->`;
}
