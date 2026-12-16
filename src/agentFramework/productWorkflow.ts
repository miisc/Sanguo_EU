import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  existsSync,
  fsyncSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { normalizeRole } from './authorization';

export const EVIDENCE_CATEGORIES = ['workflow', 'integration', 'persistence', 'edge-case'] as const;
export type EvidenceCategory = (typeof EVIDENCE_CATEGORIES)[number];
export type ProductOutcome = 'RUNNING' | 'PAUSED' | 'BLOCKED' | 'SUCCESS';
export type PauseReasonCategory = 'session' | 'time' | 'resource';
export const PRODUCT_CHECK_TIMEOUT_MS = 120_000;

export interface ProductPlan {
  mission: string;
  milestones: Array<{
    id: string;
    outcome: string;
    work: string[];
    dependsOn: string[];
  }>;
  decisions: {
    architecture: string;
    interfaces: string;
    integration: string;
    testDesign: string;
  };
  requiredChecks: Array<{ id: string; category: EvidenceCategory }>;
  implementationPaths: string[];
}

export interface CheckEvidence {
  id: string;
  category: EvidenceCategory;
  command: string;
  args: string[];
  exitCode: number;
  stdout: string;
  stderr: string;
  fingerprint: string;
}

export interface ProductState {
  schemaVersion: 1;
  productPath: string;
  checklistPath: string;
  revision: string;
  approvedProductHash: string;
  mission: string;
  plan: ProductPlan;
  progress: Array<{ milestoneId: string; status: 'pending' | 'in-progress' | 'complete'; note: string }>;
  actionProgress: Array<{
    milestoneId: string;
    workIndex: number;
    status: 'pending' | 'in-progress' | 'complete';
    note: string;
  }>;
  checkProgress: Array<{
    checkId: string;
    category: EvidenceCategory;
    status: 'pending' | 'passed' | 'failed';
    note: string;
  }>;
  designDecisions: ProductPlan['decisions'];
  testOutcomes: CheckEvidence[];
  applicability: Record<EvidenceCategory, { applies: boolean; reason: string }>;
  acceptanceEvidence: Record<string, { evidence: string; fingerprint: string }>;
  defects: Array<{ id: string; description: string; blocking: boolean; resolved: boolean; resolution?: string }>;
  blocker?: { description: string; requiresDesignReassessment: true; resolved: boolean; resolution?: string };
  nextStep: string;
  outcome: ProductOutcome;
  pauseReason?: { category: PauseReasonCategory; reason: string };
  invocation: { number: number; budget: number; consumed: number };
  lifetime: { invocations: number; attempts: number; failedAttempts: number; correctionsByChecklistItem: Record<string, number> };
  failedApproaches: string[];
  verifierAttestation?: { fingerprint: string; summary: string; defectsReviewed: true };
}

export interface ProductSpec {
  revision: string;
  mission: string;
  acceptanceIds: string[];
  approvalHash: string;
}

export interface WorkflowError extends Error {
  code: string;
}

function fail(code: string, message: string): never {
  const error = new Error(message) as WorkflowError;
  error.name = 'ProductWorkflowError';
  error.code = code;
  throw error;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const stableJson = (value: unknown) => JSON.stringify(value);
const reopenStaleSuccess = (state: ProductState): ProductOutcome =>
  state.outcome === 'SUCCESS' ? 'RUNNING' : state.outcome;

function requireRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) fail('INVALID_INPUT', `${label} must be an object`);
  return value;
}

function repositoryFile(root: string, path: string, label: string): string {
  if (!nonEmpty(path) || isAbsolute(path)) fail('IMPLEMENTATION_PATH_INVALID', `${label} path must be repository-relative`);
  const absoluteRoot = resolve(root);
  const absolute = resolve(absoluteRoot, path);
  const fromRoot = relative(absoluteRoot, absolute);
  if (fromRoot === '..' || fromRoot.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(fromRoot)) {
    fail('IMPLEMENTATION_PATH_INVALID', `${label} path must stay inside the repository`);
  }
  return absolute;
}

function headingSection(source: string, title: string): string | undefined {
  const lines = source.split(/\r?\n/);
  const headingPattern = new RegExp(`^#{1,4}\\s+(?:\\d+(?:\\.\\d+)*\\.?\\s+)?(?:${title})\\s*$`, 'i');
  const start = lines.findIndex(line => headingPattern.test(line));
  if (start < 0) return undefined;
  const end = lines.findIndex((line, index) => index > start && /^#{1,4}\s/.test(line));
  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n');
}

function parseApproval(source: string): { revision: string; approvalHash: string } {
  const revision = source.match(/^\s*(?:\*\*)?Revision(?:\*\*)?\s*:\s*([A-Za-z0-9._-]+)\s*$/im)?.[1];
  const status = source.match(/^\s*(?:\*\*)?Status(?:\*\*)?\s*:\s*([A-Za-z]+)\s*$/im)?.[1];
  if (!revision) fail('PRODUCT_REVISION_MISSING', 'Approved product must declare its current Revision');
  if (status !== 'Approved') fail('PRODUCT_NOT_APPROVED', 'The current product revision is not Approved');

  const approvalMarker = source.match(/<!--\s*product-approval:v1\s*([\s\S]*?)\s*-->/);
  const migrationMarker = source.match(/<!--\s*product-approval-migration:v1\s*([\s\S]*?)\s*-->/);
  const approvalData = approvalMarker ?? migrationMarker;
  if (approvalData) {
    let parsedApproval: unknown;
    try {
      parsedApproval = JSON.parse(approvalData[1]);
    } catch {
      fail('PRODUCT_APPROVAL_INVALID', 'Product approval or migration metadata is malformed JSON');
    }
    const record = requireRecord(parsedApproval, 'Product approval metadata');
    if (record.revision !== revision || record.status !== 'Approved' || !nonEmpty(record.contentSha256) || !nonEmpty(record.evidence)) {
      fail('PRODUCT_APPROVAL_INVALID', 'Product approval metadata must bind revision, Approved status, content hash, and evidence');
    }
    const withoutMarker = source.replace(approvalData[0], '');
    const actualHash = sha256(withoutMarker);
    if (record.contentSha256 !== actualHash) fail('PRODUCT_APPROVAL_STALE', 'Product content no longer matches its revision-bound approval hash');
    if (!/user/i.test(record.evidence) || !record.evidence.includes(revision)) {
      fail('PRODUCT_APPROVAL_INVALID', 'Approval evidence must identify the user and the approved revision');
    }
    return { revision, approvalHash: actualHash };
  }

  fail(
    'PRODUCT_MIGRATION_REQUIRED',
    'Legacy product approval has no immutable content binding; explicitly migrate this revision with a user-confirmed content SHA-256'
  );
}

function acceptanceIds(source: string): string[] {
  const explicit = headingSection(source, 'Acceptance(?: IDs| manifest)');
  const ids = new Set<string>();
  if (explicit) {
    for (const match of explicit.matchAll(/\b(AC-\d+|AC\d+)\b/g)) ids.add(match[1]);
  } else {
    // Compatibility with Discovery's original acceptance-criteria table; this is not prose-wide extraction.
    const section = headingSection(source, 'Acceptance criteria') ?? '';
    for (const row of section.matchAll(/^\|\s*(AC-\d+|AC\d+)\s*\|[^|\n]+\|/gm)) ids.add(row[1]);
  }
  return [...ids].sort();
}

function missionFrom(source: string): string {
  const section = headingSection(source, 'Mission|Vision|Product vision');
  const mission = section?.split(/\r?\n/).map(line => line.trim()).find(Boolean);
  if (!mission) fail('PRODUCT_MISSION_MISSING', 'Approved product must provide a Mission or Vision statement');
  return mission;
}

export function readApprovedProduct(productPath: string): ProductSpec {
  const text = readFileSync(productPath, 'utf8');
  const approval = parseApproval(text);
  return { revision: approval.revision, mission: missionFrom(text), acceptanceIds: acceptanceIds(text), approvalHash: approval.approvalHash };
}

function validatePlan(value: unknown, mission: string): ProductPlan {
  const plan = requireRecord(value, 'Plan');
  if (!nonEmpty(plan.mission) || plan.mission !== mission) fail('PLAN_MISSION_MISMATCH', 'Plan mission must exactly match the approved product mission');
  if (!Array.isArray(plan.milestones) || plan.milestones.length === 0) fail('PLAN_INVALID', 'Plan requires mission-aligned milestones');
  const milestones = plan.milestones.map((raw, index) => {
    const item = requireRecord(raw, `Milestone ${index + 1}`);
    if (!nonEmpty(item.id) || !nonEmpty(item.outcome) || !Array.isArray(item.work) || item.work.length === 0
      || !item.work.every(nonEmpty) || !Array.isArray(item.dependsOn) || !item.dependsOn.every(nonEmpty)) {
      fail('PLAN_INVALID', `Milestone ${index + 1} needs an id, outcome, actionable work, and dependencies`);
    }
    return { id: item.id as string, outcome: item.outcome as string, work: item.work as string[], dependsOn: item.dependsOn as string[] };
  });
  const ids = new Set(milestones.map(item => item.id));
  if (ids.size !== milestones.length || milestones.some((item, index) =>
    item.dependsOn.some(id => !ids.has(id) || milestones.findIndex(candidate => candidate.id === id) >= index))) {
    fail('PLAN_INVALID', 'Milestone ids must be unique and dependencies must precede dependent milestones');
  }
  const decisions = requireRecord(plan.decisions, 'Plan decisions') as unknown as ProductPlan['decisions'];
  for (const field of ['architecture', 'interfaces', 'integration', 'testDesign'] as const) {
    if (!nonEmpty(decisions[field])) fail('PLAN_DECISION_MISSING', `Plan must record ${field} design decisions`);
  }
  if (!Array.isArray(plan.requiredChecks) || !plan.requiredChecks.every((raw: unknown) => {
    if (!isRecord(raw)) return false;
    return nonEmpty(raw.id) && EVIDENCE_CATEGORIES.includes(raw.category as EvidenceCategory);
  })) fail('PLAN_CHECKS_INVALID', 'Plan must identify required checks by unique id and evidence category');
  const requiredChecks = plan.requiredChecks as Array<{ id: string; category: EvidenceCategory }>;
  if (new Set(requiredChecks.map(check => check.id)).size !== requiredChecks.length) {
    fail('PLAN_CHECKS_INVALID', 'Required check ids must be unique');
  }
  if (!Array.isArray(plan.implementationPaths) || plan.implementationPaths.length === 0
    || !plan.implementationPaths.every(path => nonEmpty(path) && !isAbsolute(path))) {
    fail('PLAN_INVALID', 'Plan must identify relative implementation paths');
  }
  return { mission, milestones, decisions, requiredChecks, implementationPaths: plan.implementationPaths as string[] };
}

function checklistSemantics(value: unknown): { raw: Record<string, unknown>; paths: string[]; complete: boolean } {
  const checklist = requireRecord(value, 'Checklist');
  if (checklist.status !== 'Approved') fail('CHECKLIST_NOT_APPROVED', 'Task checklist must remain Approved');
  if (!nonEmpty(checklist.task) || !nonEmpty(checklist.request) || !nonEmpty(checklist.spec)) {
    fail('CHECKLIST_INVALID', 'Approved task checklist must identify task, request, and spec');
  }
  if (!Array.isArray(checklist.items) || checklist.items.length === 0) fail('CHECKLIST_INVALID', 'Task checklist requires at least one item');
  const items = checklist.items.map((item, index) => {
    const entry = requireRecord(item, `Checklist item ${index + 1}`);
    if (!nonEmpty(entry.id) || !/^C-\d+$/.test(entry.id) || !nonEmpty(entry.then) || !nonEmpty(entry.source)
      || !['logic', 'save', 'ui', 'doc'].includes(String(entry.layer))
      || !['todo', 'done', 'verified', 'gap'].includes(String(entry.status))
      || (entry.dependsOn !== undefined && (!Array.isArray(entry.dependsOn) || !entry.dependsOn.every(nonEmpty)))) {
      fail('CHECKLIST_INVALID', `Checklist item ${index + 1} is incomplete or malformed`);
    }
    return entry;
  });
  const ids = new Set(items.map(item => item.id as string));
  if (ids.size !== items.length || items.some(item => (item.dependsOn as string[] | undefined)?.some(id => !ids.has(id)))) {
    fail('CHECKLIST_INVALID', 'Task checklist item ids or dependencies are invalid');
  }
  for (const item of items) {
    if (item.status === 'done' || item.status === 'verified') {
      if (!Array.isArray(item.implementedIn) || !item.implementedIn.length || !item.implementedIn.every(nonEmpty)
        || (item.layer !== 'doc' && !nonEmpty(item.test))) fail('CHECKLIST_INVALID', `Completed checklist item ${item.id} lacks implementation or test mapping`);
    }
    if (item.status === 'verified' && !nonEmpty(item.evidence)) fail('CHECKLIST_INVALID', `Verified checklist item ${item.id} lacks evidence`);
  }
  const semantic = {
    task: checklist.task,
    request: checklist.request,
    spec: checklist.spec,
    items: items.map(({ id, layer, source, given, when, then, dependsOn }) => ({ id, layer, source, given, when, then, dependsOn }))
  };
  const paths = items.flatMap(item => Array.isArray(item.implementedIn) ? item.implementedIn.filter(nonEmpty) : []);
  const complete = items.every(item => item.status === 'verified');
  return { raw: semantic, paths, complete };
}

export function implementationFingerprint(root: string, productPath: string, checklistPath: string, plan: ProductPlan): string {
  const absoluteRoot = resolve(root);
  const productAbsolute = resolve(absoluteRoot, productPath);
  const checklistAbsolute = resolve(absoluteRoot, checklistPath);
  for (const [label, absolute] of [['Product', productAbsolute], ['Checklist', checklistAbsolute]] as const) {
    const fromRoot = relative(absoluteRoot, absolute);
    if (fromRoot === '..' || fromRoot.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(fromRoot)) {
      fail('IMPLEMENTATION_PATH_INVALID', `${label} path must stay inside the repository`);
    }
  }
  const checklist = checklistSemantics(JSON.parse(readFileSync(checklistAbsolute, 'utf8')));
  const paths = [...new Set([...plan.implementationPaths, ...checklist.paths])].sort();
  const hash = createHash('sha256');
  hash.update(`product:${relative(absoluteRoot, productAbsolute)}\0${readFileSync(productAbsolute)}\0`);
  hash.update(`checklist:${relative(absoluteRoot, checklistAbsolute)}\0${stableJson(checklist.raw)}\0`);
  const implementationFiles = new Set<string>([
    ...paths,
    'package.json',
    'package-lock.json',
    'vite.config.ts',
    'playwright.config.ts',
    'tsconfig.json'
  ]);
  const walk = (prefix: string) => {
    if (!existsSync(join(absoluteRoot, prefix))) return;
    for (const entry of readdirSync(join(absoluteRoot, prefix), { withFileTypes: true })) {
      const relativePath = join(prefix, entry.name).replaceAll('\\', '/');
      if (entry.isDirectory()) walk(relativePath);
      else if (entry.isFile() && !/\.state\.json$|\.state\.json\./i.test(entry.name)) implementationFiles.add(relativePath);
    }
  };
  for (const directory of ['src', 'tests', 'e2e', 'scripts', '.github', 'docs']) walk(directory);
  hash.update(`plan:${stableJson(plan)}\0`);
  for (const path of [...implementationFiles].sort()) {
    const normalized = path.replaceAll('\\', '/');
    const absoluteFile = resolve(absoluteRoot, normalized);
    const fromRoot = relative(absoluteRoot, absoluteFile);
    if (isAbsolute(path) || fromRoot === '..' || fromRoot.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`)) {
      fail('IMPLEMENTATION_PATH_INVALID', `Implementation path must stay inside repository: ${path}`);
    }
    if (!existsSync(absoluteFile)) {
      hash.update(`implementation:${normalized}\0<MISSING>\0`);
      continue;
    }
    hash.update(`implementation:${normalized}\0${readFileSync(absoluteFile)}\0`);
  }
  return hash.digest('hex');
}

function currentApproval(root: string, state: ProductState): ProductSpec {
  const product = readApprovedProduct(repositoryFile(root, state.productPath, 'Product'));
  if (product.revision !== state.revision || product.approvalHash !== state.approvedProductHash) {
    fail('PRODUCT_REVISION_STALE', 'Current approved product no longer matches the state revision and approval');
  }
  return product;
}

function missionEvidenceFingerprint(root: string, state: ProductState): string {
  const hash = createHash('sha256');
  hash.update(implementationFingerprint(root, state.productPath, state.checklistPath, state.plan));
  hash.update(`applicability:${stableJson(state.applicability)}\0`);
  hash.update(`defects:${stableJson(state.defects)}\0`);
  return hash.digest('hex');
}

function attestationFingerprint(root: string, state: ProductState): string {
  const hash = createHash('sha256');
  hash.update(missionEvidenceFingerprint(root, state));
  const acceptance = Object.fromEntries(Object.entries(state.acceptanceEvidence).sort(([left], [right]) => left.localeCompare(right))
    .map(([id, entry]) => [id, { evidence: entry.evidence, fingerprint: entry.fingerprint }]));
  hash.update(`acceptance:${stableJson(acceptance)}\0`);
  return hash.digest('hex');
}

function validateState(value: unknown): asserts value is ProductState {
  const state = requireRecord(value, 'Product state');
  if (state.schemaVersion !== 1 || !nonEmpty(state.productPath) || !nonEmpty(state.checklistPath)
    || !nonEmpty(state.revision) || !nonEmpty(state.approvedProductHash) || !nonEmpty(state.mission)
    || !nonEmpty(state.nextStep) || !['RUNNING', 'PAUSED', 'BLOCKED', 'SUCCESS'].includes(String(state.outcome))) {
    fail('STATE_INVALID', 'Product state is missing required identity, outcome, or next-step fields');
  }
  if (isAbsolute(state.productPath) || isAbsolute(state.checklistPath)
    || state.productPath.split(/[\\/]/).includes('..') || state.checklistPath.split(/[\\/]/).includes('..')) {
    fail('STATE_INVALID', 'Product and checklist bindings must be repository-relative paths');
  }
  if (!Array.isArray(state.progress) || !Array.isArray(state.actionProgress) || !Array.isArray(state.checkProgress)
    || !Array.isArray(state.testOutcomes) || !Array.isArray(state.defects)
    || !Array.isArray(state.failedApproaches) || !state.failedApproaches.every(nonEmpty)
    || !isRecord(state.applicability) || !isRecord(state.acceptanceEvidence) || !isRecord(state.invocation)
    || !isRecord(state.lifetime) || !isRecord(state.plan) || !isRecord(state.designDecisions)) {
    fail('STATE_INVALID', 'Product state has malformed plan, progress, evidence, defects, or budget data');
  }
  const invocation = state.invocation;
  if (!Number.isSafeInteger(invocation.budget) || (invocation.budget as number) < 1
    || !Number.isSafeInteger(invocation.consumed) || (invocation.consumed as number) < 0
    || (invocation.consumed as number) > (invocation.budget as number)
    || !Number.isSafeInteger(invocation.number) || (invocation.number as number) < 1) {
    fail('STATE_INVALID', 'Invocation budget counters are invalid');
  }
  const categories = state.applicability;
  for (const category of EVIDENCE_CATEGORIES) {
    const applicability = categories[category];
    if (!isRecord(applicability) || typeof applicability.applies !== 'boolean' || !nonEmpty(applicability.reason)) {
      fail('STATE_INVALID', `Evidence category ${category} requires applicability and a reason`);
    }
  }
  if (!isRecord(state.lifetime) || !isRecord(state.lifetime.correctionsByChecklistItem)
    || !Number.isSafeInteger(state.lifetime.invocations) || (state.lifetime.invocations as number) < 1
    || !Number.isSafeInteger(state.lifetime.attempts) || (state.lifetime.attempts as number) < 0
    || !Number.isSafeInteger(state.lifetime.failedAttempts) || (state.lifetime.failedAttempts as number) < 0
    || (state.lifetime.failedAttempts as number) > (state.lifetime.attempts as number)
    || (state.lifetime.invocations as number) < (invocation.number as number)
    || Object.values(state.lifetime.correctionsByChecklistItem).some(count => !Number.isSafeInteger(count) || (count as number) < 0 || (count as number) > 2)) {
    fail('STATE_INVALID', 'Lifetime history is invalid');
  }
  const plan = validatePlan(state.plan, state.mission);
  if (!sameDecisions(state.designDecisions, plan.decisions)
    || state.progress.length !== plan.milestones.length
    || state.progress.some((progress, index) => !isRecord(progress)
      || progress.milestoneId !== plan.milestones[index].id
      || !['pending', 'in-progress', 'complete'].includes(String(progress.status))
      || !nonEmpty(progress.note))) fail('STATE_INVALID', 'Milestone progress or recorded design decisions do not match the plan');
  const expectedActions = plan.milestones.flatMap(milestone => milestone.work.map((_, workIndex) => `${milestone.id}:${workIndex}`));
  const actualActions = state.actionProgress.map((action, index) => {
    if (!isRecord(action) || !nonEmpty(action.milestoneId) || !Number.isSafeInteger(action.workIndex)
      || (action.workIndex as number) < 0 || !['pending', 'in-progress', 'complete'].includes(String(action.status))
      || !nonEmpty(action.note)) fail('STATE_INVALID', `Action progress entry ${index + 1} is malformed`);
    return `${action.milestoneId}:${action.workIndex}`;
  });
  if (expectedActions.length !== actualActions.length || expectedActions.some((id, index) => id !== actualActions[index])) {
    fail('STATE_INVALID', 'Action progress must round-trip every planned milestone work item in order');
  }
  if (state.checkProgress.length !== plan.requiredChecks.length || state.checkProgress.some((check, index) => {
    const required = plan.requiredChecks[index];
    return !isRecord(check) || check.checkId !== required.id || check.category !== required.category
      || !['pending', 'passed', 'failed'].includes(String(check.status)) || !nonEmpty(check.note);
  })) fail('STATE_INVALID', 'Check progress must match every planned required check in order');
  if (state.testOutcomes.some(result => !isRecord(result)
    || !nonEmpty(result.id) || !EVIDENCE_CATEGORIES.includes(result.category as EvidenceCategory)
    || !nonEmpty(result.command) || !Array.isArray(result.args) || !result.args.every(arg => typeof arg === 'string')
    || !Number.isSafeInteger(result.exitCode) || !nonEmpty(result.stdout) && typeof result.stdout !== 'string'
    || !nonEmpty(result.stderr) && typeof result.stderr !== 'string' || !nonEmpty(result.fingerprint))) {
    fail('STATE_INVALID', 'Recorded process evidence is malformed');
  }
  for (const [id, evidence] of Object.entries(state.acceptanceEvidence)) {
    if (!nonEmpty(id) || !isRecord(evidence) || !nonEmpty(evidence.evidence) || !nonEmpty(evidence.fingerprint)) {
      fail('STATE_INVALID', 'Recorded acceptance evidence is malformed');
    }
  }
  if (state.defects.some(defect => !isRecord(defect) || !nonEmpty(defect.id) || !nonEmpty(defect.description)
    || typeof defect.blocking !== 'boolean' || typeof defect.resolved !== 'boolean'
    || (defect.resolved && !nonEmpty(defect.resolution)))) fail('STATE_INVALID', 'Defect records are malformed');
  if (new Set(state.defects.map(defect => (defect as { id: string }).id)).size !== state.defects.length) fail('STATE_INVALID', 'Defect ids must be unique');
  if (state.blocker !== undefined && (!isRecord(state.blocker) || !nonEmpty(state.blocker.description)
    || state.blocker.requiresDesignReassessment !== true || typeof state.blocker.resolved !== 'boolean'
    || (state.blocker.resolved && !nonEmpty(state.blocker.resolution)))) fail('STATE_INVALID', 'Fundamental blocker record is malformed');
  if (state.verifierAttestation !== undefined && (!isRecord(state.verifierAttestation)
    || !nonEmpty(state.verifierAttestation.fingerprint) || !nonEmpty(state.verifierAttestation.summary)
    || state.verifierAttestation.defectsReviewed !== true)) fail('STATE_INVALID', 'Verifier attestation is malformed');
  if (new Set(state.failedApproaches).size !== state.failedApproaches.length) fail('STATE_INVALID', 'Failed approach history contains duplicates');
  if (state.outcome === 'BLOCKED' && (!isRecord(state.blocker) || state.blocker.resolved !== false)) {
    fail('STATE_INVALID', 'BLOCKED requires an unresolved fundamental design-reassessment blocker');
  }
  if (state.outcome === 'RUNNING' && isRecord(state.blocker) && state.blocker.resolved === false) {
    fail('STATE_INVALID', 'RUNNING cannot retain an unresolved fundamental blocker');
  }
  if (state.outcome === 'PAUSED' && (!isRecord(state.pauseReason)
    || !['session', 'time', 'resource'].includes(String(state.pauseReason.category))
    || !nonEmpty(state.pauseReason.reason))) {
    fail('STATE_INVALID', 'PAUSED requires an explicit session, time, or resource reason');
  }
  if (state.outcome !== 'PAUSED' && state.pauseReason !== undefined) {
    fail('STATE_INVALID', 'Pause reason is valid only for a PAUSED state');
  }
}

function sameDecisions(left: unknown, right: ProductPlan['decisions']): boolean {
  return isRecord(left) && (['architecture', 'interfaces', 'integration', 'testDesign'] as const)
    .every(field => left[field] === right[field]);
}

function newState(
  root: string,
  productPath: string,
  checklistPath: string,
  planInput: unknown,
  budget: number
): ProductState {
  if (!Number.isSafeInteger(budget) || budget < 1) fail('BUDGET_INVALID', 'Invocation budget must be a positive safe integer');
  const productAbsolute = repositoryFile(root, productPath, 'Product');
  const checklistAbsolute = repositoryFile(root, checklistPath, 'Checklist');
  const product = readApprovedProduct(productAbsolute);
  const plan = validatePlan(planInput, product.mission);
  checklistSemantics(JSON.parse(readFileSync(checklistAbsolute, 'utf8')));
  const progress = plan.milestones.map(({ id }) => ({ milestoneId: id, status: 'pending' as const, note: 'Not started' }));
  const actionProgress = plan.milestones.flatMap(milestone => milestone.work.map((_, workIndex) => ({
    milestoneId: milestone.id,
    workIndex,
    status: 'pending' as const,
    note: 'Not started'
  })));
  const checkProgress = plan.requiredChecks.map(check => ({
    checkId: check.id,
    category: check.category,
    status: 'pending' as const,
    note: 'Planned; no process result recorded'
  }));
  const applicability = Object.fromEntries(EVIDENCE_CATEGORIES.map(category =>
    [category, { applies: true, reason: 'Applicable to this approved product workflow' }])) as ProductState['applicability'];
  return {
    schemaVersion: 1,
    productPath: relative(resolve(root), resolve(root, productPath)).replaceAll('\\', '/'),
    checklistPath: relative(resolve(root), resolve(root, checklistPath)).replaceAll('\\', '/'),
    revision: product.revision,
    approvedProductHash: product.approvalHash,
    mission: product.mission,
    plan,
    progress,
    actionProgress,
    checkProgress,
    designDecisions: plan.decisions,
    testOutcomes: [],
    applicability,
    acceptanceEvidence: {},
    defects: [],
    failedApproaches: [],
    nextStep: 'Designer records the approved plan and begins the first milestone',
    outcome: 'RUNNING',
    invocation: { number: 1, budget, consumed: 0 },
    lifetime: { invocations: 1, attempts: 0, failedAttempts: 0, correctionsByChecklistItem: {} }
  };
}

export function createProductState(root: string, productPath: string, checklistPath: string, plan: unknown, budget: number): ProductState {
  return newState(root, productPath, checklistPath, plan, budget);
}

export function loadProductState(path: string): ProductState {
  return loadProductStateSnapshot(path).state;
}

export function loadProductStateSnapshot(path: string): { state: ProductState; hash: string } {
  const contents = readFileSync(path);
  return { state: parseStateText(contents.toString('utf8')), hash: sha256(contents) };
}

export function stateFileHash(path: string): string {
  return sha256(readFileSync(path));
}

function persistAtomic(path: string, state: ProductState, expectedHash?: string): string {
  validateState(state);
  const absolute = resolve(path);
  const lock = `${absolute}.lock`;
  let lockFd: number;
  try {
    lockFd = openSync(lock, 'wx', 0o600);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') fail('STATE_CONFLICT', `State is already being written: ${path}`);
    throw error;
  }
  const temporary = `${absolute}.${randomUUID()}.tmp`;
  try {
    const actualHash = existsSync(absolute) ? sha256(readFileSync(absolute)) : undefined;
    if (actualHash !== expectedHash) fail('STATE_CONFLICT', `State changed since it was loaded: ${path}`);
    const fd = openSync(temporary, 'wx', 0o600);
    try {
      writeFileSync(fd, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(temporary, absolute);
    let directoryFd: number | undefined;
    try {
      directoryFd = openSync(dirname(absolute), 'r');
      fsyncSync(directoryFd);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      const unsupportedDirectorySync = process.platform === 'win32'
        ? ['EINVAL', 'EISDIR', 'ENOTSUP', 'EPERM']
        : ['EINVAL', 'EISDIR', 'ENOTSUP'];
      if (!unsupportedDirectorySync.includes(String(code))) throw error;
    } finally {
      if (directoryFd !== undefined) closeSync(directoryFd);
    }
    return sha256(readFileSync(absolute));
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
    closeSync(lockFd);
    try {
      unlinkSync(lock);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
}

export function checkpointProductState(path: string, state: ProductState, expectedHash?: string): string {
  return persistAtomic(path, state, expectedHash);
}

export function resumeProductState(root: string, state: ProductState, newBudget: number): ProductState {
  validateState(state);
  if (!Number.isSafeInteger(newBudget) || newBudget < 1) fail('BUDGET_INVALID', 'Resumed invocation budget must be positive');
  currentApproval(root, state);
  const fingerprint = implementationFingerprint(root, state.productPath, state.checklistPath, state.plan);
  if (state.outcome === 'SUCCESS' && evaluateProductGate(root, state).outcome === 'SUCCESS') {
    fail('WORKFLOW_TERMINAL', 'A fresh successful product state does not need resumption');
  }
  return {
    ...state,
    outcome: state.blocker && !state.blocker.resolved ? 'BLOCKED' : 'RUNNING',
    pauseReason: undefined,
    invocation: { number: state.invocation.number + 1, budget: newBudget, consumed: 0 },
    lifetime: { ...state.lifetime, invocations: state.lifetime.invocations + 1 },
    nextStep: `Resume after validated checkpoint; current evidence fingerprint ${fingerprint}`
  };
}

export function setEvidenceApplicability(
  state: ProductState,
  category: EvidenceCategory,
  applies: boolean,
  reason: string
): ProductState {
  validateState(state);
  if (!nonEmpty(reason)) fail('APPLICABILITY_REASON_REQUIRED', 'Every evidence category needs a reason');
  if (!applies && state.plan.requiredChecks.some(check => check.category === category)) {
    fail('REQUIRED_CHECK_APPLICABLE', `Remove planned ${category} checks before marking that category not applicable`);
  }
  return { ...state, applicability: { ...state.applicability, [category]: { applies, reason } }, outcome: reopenStaleSuccess(state) };
}

export function pauseProductState(
  state: ProductState,
  category: PauseReasonCategory,
  reason: string
): ProductState {
  validateState(state);
  if (!['session', 'time', 'resource'].includes(category) || !nonEmpty(reason)) {
    fail('PAUSE_REASON_REQUIRED', 'PAUSED requires a session, time, or resource reason');
  }
  if (state.outcome === 'BLOCKED') fail('BLOCKED_STATE', 'Resolve or reassess the fundamental blocker before pausing this state');
  return {
    ...state,
    outcome: 'PAUSED',
    pauseReason: { category, reason },
    nextStep: `Resume in a later invocation after ${category} limit: ${reason}`
  };
}

export function resolveProductBlocker(state: ProductState, resolution: string): ProductState {
  validateState(state);
  if (!state.blocker || state.blocker.resolved) fail('BLOCKER_NOT_ACTIVE', 'No unresolved design-reassessment blocker exists');
  if (!nonEmpty(resolution)) fail('BLOCKER_RESOLUTION_REQUIRED', 'Blocker resolution must be recorded');
  const exhausted = state.invocation.consumed >= state.invocation.budget;
  return {
    ...state,
    blocker: { ...state.blocker, resolved: true, resolution },
    outcome: exhausted ? 'PAUSED' : 'RUNNING',
    ...(exhausted ? { pauseReason: { category: 'resource' as const, reason: 'Invocation process-check budget exhausted' } } : {}),
    nextStep: exhausted ? 'Blocker resolved; invocation budget exhausted, resume with a new budget' : resolution
  };
}

export function markProductBlocked(state: ProductState, description: string): ProductState {
  validateState(state);
  if (!nonEmpty(description)) fail('BLOCKER_DESCRIPTION_REQUIRED', 'A fundamental blocker must be described');
  const exhausted = state.invocation.consumed >= state.invocation.budget;
  return {
    ...state,
    blocker: { description, requiresDesignReassessment: true, resolved: false },
    outcome: exhausted ? 'PAUSED' : 'BLOCKED',
    ...(exhausted ? { pauseReason: { category: 'resource' as const, reason: 'Invocation process-check budget exhausted' } } : { pauseReason: undefined }),
    nextStep: exhausted ? 'Invocation budget exhausted; blocker requires design reassessment after explicit resume' : 'Designer/Orchestrator must reassess the blocking design decision'
  };
}

export function recordChecklistCorrection(state: ProductState, itemId: string): ProductState {
  validateState(state);
  if (!nonEmpty(itemId)) fail('CHECKLIST_ITEM_REQUIRED', 'Checklist item id is required');
  const corrections = state.lifetime.correctionsByChecklistItem[itemId] ?? 0;
  if (corrections >= 2) fail('CORRECTION_LIMIT_REACHED', `Checklist item ${itemId} already used two corrections`);
  return {
    ...state,
    lifetime: { ...state.lifetime, correctionsByChecklistItem: { ...state.lifetime.correctionsByChecklistItem, [itemId]: corrections + 1 } },
    outcome: reopenStaleSuccess(state)
  };
}

export function executeProductCheck(
  root: string,
  state: ProductState,
  category: EvidenceCategory,
  checkId: string,
  command: string,
  args: string[],
  timeoutMs = PRODUCT_CHECK_TIMEOUT_MS
): ProductState {
  validateState(state);
  if (!EVIDENCE_CATEGORIES.includes(category) || !nonEmpty(checkId) || !nonEmpty(command) || !Array.isArray(args) || !args.every(arg => typeof arg === 'string')) {
    fail('CHECK_INPUT_INVALID', 'Check needs a supported category, id, executable, and string arguments');
  }
  if (state.outcome !== 'RUNNING') fail('CHECK_STATE_NOT_RUNNING', `Checks require RUNNING state; current outcome is ${state.outcome}`);
  if (!state.applicability[category].applies) fail('CHECK_NOT_APPLICABLE', `Evidence category ${category} is marked not applicable`);
  if (!state.plan.requiredChecks.some(check => check.id === checkId && check.category === category)) {
    fail('CHECK_NOT_PLANNED', `Check ${checkId} is not a planned required ${category} check`);
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > PRODUCT_CHECK_TIMEOUT_MS) {
    fail('CHECK_TIMEOUT_INVALID', `Check timeout must be between 1 and ${PRODUCT_CHECK_TIMEOUT_MS} milliseconds`);
  }
  currentApproval(root, state);
  const rootPath = resolve(root);
  const fingerprint = implementationFingerprint(rootPath, state.productPath, state.checklistPath, state.plan);
  const approachHash = sha256(stableJson({ fingerprint, category, checkId, command, args }));
  if (state.failedApproaches.includes(approachHash)) {
    fail('UNCHANGED_FAILED_RETRY', 'Failed check cannot be retried until implementation or evidence-relevant inputs change');
  }
  if (state.invocation.consumed >= state.invocation.budget) {
    fail('INVOCATION_BUDGET_EXHAUSTED', 'Invocation process-check budget is exhausted; explicitly resume with a new budget');
  }
  const result = spawnSync(command, args, {
    cwd: rootPath,
    encoding: 'utf8',
    shell: false,
    maxBuffer: 1024 * 1024,
    timeout: timeoutMs,
    killSignal: 'SIGTERM'
  });
  const stdout = (result.stdout ?? '').slice(-16000);
  const stderr = [result.stderr ?? '', result.error?.message ?? ''].filter(Boolean).join('\n').slice(-16000);
  const exitCode = result.status ?? 1;
  const evidence: CheckEvidence = { id: checkId, category, command, args: [...args], exitCode, stdout, stderr, fingerprint };
  const failed = exitCode !== 0;
  const consumed = state.invocation.consumed + 1;
  const exhausted = consumed >= state.invocation.budget;
  const checkProgress = state.checkProgress.map(check => check.checkId === checkId && check.category === category
    ? { ...check, status: failed ? 'failed' as const : 'passed' as const, note: failed ? `Process exited ${exitCode}` : 'Process exited successfully' }
    : check);
  return {
    ...state,
    testOutcomes: [...state.testOutcomes.filter(item => item.id !== checkId || item.category !== category), evidence],
    checkProgress,
    outcome: exhausted ? 'PAUSED' : 'RUNNING',
    ...(exhausted ? { pauseReason: { category: 'resource' as const, reason: 'Invocation process-check budget exhausted' } } : {}),
    invocation: { ...state.invocation, consumed },
    lifetime: {
      ...state.lifetime,
      attempts: state.lifetime.attempts + 1,
      failedAttempts: state.lifetime.failedAttempts + Number(failed)
    },
    failedApproaches: failed && !state.failedApproaches.includes(approachHash)
      ? [...state.failedApproaches, approachHash]
      : state.failedApproaches,
    nextStep: exhausted
      ? 'Invocation process-check budget exhausted; resume with a new invocation budget'
      : failed ? `Resolve failed ${category} check ${checkId} before retrying` : `Review actual ${category} process result for ${checkId}`
  };
}

export function recordAcceptanceEvidence(
  state: ProductState,
  root: string,
  acceptanceId: string,
  evidence: string
): ProductState {
  validateState(state);
  const product = currentApproval(root, state);
  if (!product.acceptanceIds.includes(acceptanceId)) fail('ACCEPTANCE_ID_UNKNOWN', `Acceptance id is not declared by the approved product: ${acceptanceId}`);
  if (!nonEmpty(evidence)) fail('ACCEPTANCE_EVIDENCE_REQUIRED', 'Verifier acceptance evidence must not be empty');
  const fingerprint = missionEvidenceFingerprint(root, state);
  return {
    ...state,
    acceptanceEvidence: { ...state.acceptanceEvidence, [acceptanceId]: { evidence, fingerprint } },
    outcome: reopenStaleSuccess(state)
  };
}

export function attestProductVerification(state: ProductState, root: string, summary: string): ProductState {
  validateState(state);
  if (!nonEmpty(summary)) fail('VERIFIER_ATTESTATION_REQUIRED', 'Verifier must provide an independent product attestation');
  currentApproval(root, state);
  const fingerprint = attestationFingerprint(root, state);
  return { ...state, verifierAttestation: { fingerprint, summary, defectsReviewed: true }, outcome: reopenStaleSuccess(state) };
}

export interface ProductGateResult {
  outcome: ProductOutcome;
  reasons: string[];
  fingerprint?: string;
}

export function evaluateProductGate(root: string, state: ProductState): ProductGateResult {
  validateState(state);
  if (state.outcome === 'PAUSED') {
    return { outcome: 'PAUSED', reasons: ['Invocation resource budget exhausted; resume with an explicit new budget'] };
  }
  if (state.outcome === 'BLOCKED') {
    return { outcome: 'BLOCKED', reasons: ['Fundamental blocker requires design reassessment'] };
  }
  let product: ProductSpec;
  try {
    product = currentApproval(root, state);
  } catch (error) {
    if (['PRODUCT_REVISION_STALE', 'PRODUCT_APPROVAL_STALE', 'PRODUCT_NOT_APPROVED', 'PRODUCT_APPROVAL_INVALID', 'PRODUCT_MIGRATION_REQUIRED']
      .includes(String((error as { code?: string }).code))) {
      return { outcome: 'BLOCKED', reasons: ['Approved product revision or approval evidence is stale'] };
    }
    throw error;
  }
  if (product.revision !== state.revision || product.approvalHash !== state.approvedProductHash) {
    return { outcome: 'BLOCKED', reasons: ['Approved product revision or approval evidence is stale'] };
  }
  const checklistValue = JSON.parse(readFileSync(resolve(root, state.checklistPath), 'utf8'));
  const checklist = checklistSemantics(checklistValue);
  const fingerprint = implementationFingerprint(root, state.productPath, state.checklistPath, state.plan);
  const reasons: string[] = [];
  if (product.acceptanceIds.length === 0) reasons.push('Approved product specification declares no machine-readable acceptance IDs');
  if (!checklist.complete) reasons.push('Task checklist has not independently verified every item');
  if (!state.plan.milestones.every(milestone => state.progress.some(progress => progress.milestoneId === milestone.id && progress.status === 'complete'))) {
    reasons.push('Planned milestones are incomplete');
  }
  for (const id of product.acceptanceIds) {
    const entry = state.acceptanceEvidence[id];
    if (!entry || entry.fingerprint !== missionEvidenceFingerprint(root, state)) reasons.push(`Missing or stale Verifier acceptance evidence: ${id}`);
  }
  for (const category of EVIDENCE_CATEGORIES) {
    const applicability = state.applicability[category];
    if (!applicability.applies) continue;
    const required = state.plan.requiredChecks.filter(check => check.category === category);
    if (required.length === 0) reasons.push(`No planned required process checks for ${category}`);
    for (const check of required) {
      const progress = state.checkProgress.find(item => item.checkId === check.id && item.category === category);
      const result = state.testOutcomes.find(item => item.id === check.id && item.category === category);
      if (!progress || progress.status !== 'passed' || !result || result.exitCode !== 0 || result.fingerprint !== fingerprint) {
        reasons.push(`Missing, failed, or stale required process evidence: ${category}/${check.id}`);
      }
    }
  }
  const allActionsComplete = state.actionProgress.every(action => action.status === 'complete');
  if (!allActionsComplete) reasons.push('Planned actionable work remains incomplete');
  if (state.defects.some(defect => defect.blocking && !defect.resolved)) reasons.push('Blocking defects remain unresolved');
  if (state.blocker && !state.blocker.resolved) reasons.push('Fundamental blocker requires design reassessment');
  if (!state.verifierAttestation || state.verifierAttestation.fingerprint !== attestationFingerprint(root, state) || !state.verifierAttestation.defectsReviewed) {
    reasons.push('Missing independent fresh Verifier product attestation');
  }
  return { outcome: reasons.length === 0 ? 'SUCCESS' : 'RUNNING', reasons, fingerprint };
}

export function setProductOutcome(state: ProductState, outcome: ProductOutcome, nextStep: string): ProductState {
  validateState(state);
  if (!nonEmpty(nextStep)) fail('NEXT_STEP_REQUIRED', 'Every checkpoint must state its next step');
  if (outcome === 'SUCCESS') fail('SUCCESS_REQUIRES_GATE', 'SUCCESS can only be recorded by the fresh product completion gate');
  if (outcome === 'BLOCKED' && (!state.blocker || state.blocker.resolved)) fail('BLOCKER_REQUIRED', 'BLOCKED requires an unresolved fundamental design-reassessment blocker');
  if (outcome === 'RUNNING' && state.blocker && !state.blocker.resolved) fail('BLOCKER_UNRESOLVED', 'Resolve or reassess the fundamental blocker before continuing');
  if (outcome === 'PAUSED') fail('PAUSE_REQUIRES_REASON', 'Use pauseProductState with an explicit session, time, or resource reason');
  return { ...state, outcome, nextStep };
}

export function acceptProductGate(root: string, state: ProductState): ProductState {
  const result = evaluateProductGate(root, state);
  if (result.outcome !== 'SUCCESS' || result.reasons.length !== 0) fail('SUCCESS_GATE_FAILED', `Product completion gate rejected success: ${result.reasons.join('; ')}`);
  return { ...state, outcome: 'SUCCESS', nextStep: 'Approved product mission independently verified' };
}

export function updateMilestoneProgress(
  state: ProductState,
  milestoneId: string,
  status: 'pending' | 'in-progress' | 'complete',
  note: string
): ProductState {
  validateState(state);
  const milestone = state.plan.milestones.find(item => item.id === milestoneId);
  if (!milestone) fail('MILESTONE_UNKNOWN', `Unknown milestone: ${milestoneId}`);
  if (!nonEmpty(note)) fail('PROGRESS_NOTE_REQUIRED', 'Milestone updates require a progress note');
  if (status === 'complete' && milestone.dependsOn.some(dependency =>
    !state.progress.some(item => item.milestoneId === dependency && item.status === 'complete'))) {
    fail('MILESTONE_DEPENDENCY_INCOMPLETE', `Milestone ${milestoneId} has incomplete dependencies`);
  }
  return {
    ...state,
    progress: state.progress.map(item => item.milestoneId === milestoneId ? { ...item, status, note } : item),
    outcome: reopenStaleSuccess(state),
    nextStep: status === 'complete' ? 'Continue with the next dependency-ready milestone' : note
  };
}

export function updateActionProgress(
  state: ProductState,
  milestoneId: string,
  workIndex: number,
  status: 'pending' | 'in-progress' | 'complete',
  note: string
): ProductState {
  validateState(state);
  const milestone = state.plan.milestones.find(item => item.id === milestoneId);
  if (!milestone || !Number.isSafeInteger(workIndex) || workIndex < 0 || workIndex >= milestone.work.length) {
    fail('ACTION_UNKNOWN', `Unknown planned action ${milestoneId}:${workIndex}`);
  }
  if (!nonEmpty(note)) fail('PROGRESS_NOTE_REQUIRED', 'Action updates require a progress note');
  return {
    ...state,
    actionProgress: state.actionProgress.map(action =>
      action.milestoneId === milestoneId && action.workIndex === workIndex ? { ...action, status, note } : action),
    outcome: reopenStaleSuccess(state),
    nextStep: status === 'complete' ? 'Continue with the next planned action or milestone' : note
  };
}

export function recordProductDefect(
  state: ProductState,
  defect: { id: string; description: string; blocking: boolean; resolved: boolean; resolution?: string }
): ProductState {
  validateState(state);
  if (!nonEmpty(defect.id) || !nonEmpty(defect.description) || typeof defect.blocking !== 'boolean'
    || typeof defect.resolved !== 'boolean' || (defect.resolved && !nonEmpty(defect.resolution))) {
    fail('DEFECT_INVALID', 'Defect requires an id, description, blocking/resolved flags, and a resolution when resolved');
  }
  return {
    ...state,
    defects: [...state.defects.filter(item => item.id !== defect.id), defect],
    outcome: reopenStaleSuccess(state),
    verifierAttestation: undefined
  };
}

export function parseStateText(text: string): ProductState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    fail('STATE_MALFORMED_JSON', 'Product state JSON is malformed');
  }
  validateState(parsed);
  return parsed;
}
