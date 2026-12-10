import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { normalizeRole } from '../src/agentFramework/authorization';
import {
  acceptProductGate,
  attestProductVerification,
  checkpointProductState,
  createProductState,
  evaluateProductGate,
  executeProductCheck,
  loadProductStateSnapshot,
  markProductBlocked,
  pauseProductState,
  readApprovedProduct,
  recordAcceptanceEvidence,
  recordChecklistCorrection,
  recordProductDefect,
  resolveProductBlocker,
  resumeProductState,
  setEvidenceApplicability,
  updateActionProgress,
  updateMilestoneProgress,
  type EvidenceCategory,
  type ProductState
} from '../src/agentFramework/productWorkflow';

function usage(): never {
  throw new Error([
    'Usage:',
    '  Every command requires: --role Designer (self-declared role policy; not an authenticated sandbox)',
    '  npx tsx scripts/product-workflow.ts init --role Designer <spec/product.product.md> <spec/product.state.json> <spec/task.checklist.json> <budget> <plan.json>',
    '  npx tsx scripts/product-workflow.ts resume --role Designer <spec/product.product.md> <spec/product.state.json> <spec/task.checklist.json> <new-budget>',
    '  npx tsx scripts/product-workflow.ts progress --role Designer <state.json> <milestone-id> <pending|in-progress|complete> <note>',
    '  npx tsx scripts/product-workflow.ts action --role Designer <state.json> <milestone-id> <work-index> <pending|in-progress|complete> <note>',
    '  npx tsx scripts/product-workflow.ts pause --role Designer <state.json> <session|time|resource> <reason>',
    '  npx tsx scripts/product-workflow.ts applicability --role Designer <state.json> <category> <true|false> <reason>',
    '  npx tsx scripts/product-workflow.ts run-check --role Designer <state.json> <category> <check-id> -- <program> [args...]',
    '  npx tsx scripts/product-workflow.ts acceptance --role Designer <spec/product.product.md> <state.json> <AC-id> <Verifier-evidence...>',
    '  npx tsx scripts/product-workflow.ts attest --role Designer <state.json> <Verifier-summary...>',
    '  npx tsx scripts/product-workflow.ts correct --role Designer <state.json> <checklist-item-id>',
    '  npx tsx scripts/product-workflow.ts defect --role Designer <state.json> <id> <blocking:true|false> <resolved:true|false> <description...> [--resolution <resolution...>]',
    '  npx tsx scripts/product-workflow.ts block --role Designer <state.json> <fundamental-blocker...>',
    '  npx tsx scripts/product-workflow.ts resolve-blocker --role Designer <state.json> <resolution...>',
    '  npx tsx scripts/product-workflow.ts gate --role Designer <spec/product.product.md> <state.json>'
  ].join('\n'));
}

function positiveInt(value: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new Error('Budget must be a positive safe integer');
  return parsed;
}

function bool(value: string): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`Expected true or false, got ${value}`);
}

function expectedStatePath(productPath: string): string {
  if (!productPath.startsWith('spec/') || productPath.includes('\\') || !/^spec\/[^/]+\.product\.md$/.test(productPath)) {
    throw new Error('Product path must be canonical repository-relative spec/<product>.product.md');
  }
  return productPath.replace(/\.product\.md$/, '.state.json');
}

function checkedStatePath(root: string, statePath: string, productPath?: string): string {
  if (!statePath || isAbsolute(statePath) || statePath.includes('\\') || !/^spec\/[^/]+\.state\.json$/.test(statePath)) {
    throw new Error('State destination must be repository-relative spec/<product>.state.json');
  }
  const expected = productPath === undefined ? undefined : expectedStatePath(productPath);
  if (expected !== undefined && statePath !== expected) {
    throw new Error(`State destination must match its product binding: ${expected}`);
  }
  const absoluteRoot = realpathSync(root);
  const absolute = resolve(absoluteRoot, statePath);
  const fromRoot = relative(absoluteRoot, absolute);
  if (!fromRoot.startsWith(`spec${process.platform === 'win32' ? '\\' : '/'}`)
    || fromRoot === '..' || fromRoot.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`) || isAbsolute(fromRoot)) {
    throw new Error('State destination must remain inside repository spec/');
  }
  const realParent = realpathSync(dirname(absolute));
  const parentFromRoot = relative(absoluteRoot, realParent);
  if (parentFromRoot !== 'spec') throw new Error('Canonical state directory must be repository spec/');
  if (existsSync(absolute)) {
    const realFile = realpathSync(absolute);
    if (relative(absoluteRoot, realFile) !== fromRoot) throw new Error('Canonical state file must not resolve through an external symlink');
  }
  return absolute;
}

function saveMutation(root: string, statePath: string, change: (state: ProductState) => ProductState): ProductState {
  const destination = checkedStatePath(root, statePath);
  const { state, hash } = loadProductStateSnapshot(destination);
  if (destination !== checkedStatePath(root, statePath, state.productPath)) {
    throw new Error('State destination does not match the persisted product binding');
  }
  const changed = change(state);
  checkpointProductState(destination, changed, hash);
  return changed;
}

async function main(args: string[]) {
  const [action, ...rest] = args;
  if (!action) usage();
  const roleOption = rest.indexOf('--role');
  if (roleOption !== 0 || !rest[1]) throw new Error('Mutating workflow commands require an explicit --role <normalized-role>');
  const role = normalizeRole(rest[1]);
  if (role !== 'Designer') throw new Error('ROLE_DENIED: only the self-declared Designer role may mutate product state');
  rest.splice(0, 2);
  const cwd = process.cwd();
  if (action === 'init') {
    if (rest.length !== 5) usage();
    const [productPath, statePath, checklistPath, budgetText, planPath] = rest;
    const destination = checkedStatePath(cwd, statePath, productPath);
    const product = readApprovedProduct(resolve(cwd, productPath));
    const plan = JSON.parse(readFileSync(resolve(cwd, planPath), 'utf8'));
    const state = createProductState(cwd, productPath, checklistPath, plan, positiveInt(budgetText));
    checkpointProductState(destination, state);
    console.log(`Checkpointed ${product.revision}; next: ${state.nextStep}`);
    return;
  }
  if (action === 'resume') {
    if (rest.length !== 4) usage();
    const [productPath, statePath, checklistPath, budgetText] = rest;
    const destination = checkedStatePath(cwd, statePath, productPath);
    const snapshot = loadProductStateSnapshot(destination);
    const { state, hash: before } = snapshot;
    if (resolve(cwd, productPath) !== resolve(cwd, state.productPath)
      || resolve(cwd, checklistPath) !== resolve(cwd, state.checklistPath)) throw new Error('Resume paths must match the persisted product and checklist binding');
    const resumed = resumeProductState(cwd, state, positiveInt(budgetText));
    checkpointProductState(destination, resumed, before);
    console.log(`Resumed invocation ${resumed.invocation.number} with budget ${resumed.invocation.budget}; ${resumed.nextStep}`);
    return;
  }
  if (action === 'progress') {
    if (rest.length !== 4) usage();
    const [statePath, milestoneId, status, note] = rest;
    if (!['pending', 'in-progress', 'complete'].includes(status)) usage();
    const state = saveMutation(cwd, statePath, current =>
      updateMilestoneProgress(current, milestoneId, status as 'pending' | 'in-progress' | 'complete', note));
    console.log(`Checkpointed milestone ${milestoneId}: ${state.progress.find(item => item.milestoneId === milestoneId)?.status}`);
    return;
  }
  if (action === 'action') {
    if (rest.length !== 5) usage();
    const [statePath, milestoneId, workIndexText, status, note] = rest;
    const workIndex = Number(workIndexText);
    if (!Number.isSafeInteger(workIndex) || !['pending', 'in-progress', 'complete'].includes(status)) usage();
    const state = saveMutation(cwd, statePath, current =>
      updateActionProgress(current, milestoneId, workIndex, status as 'pending' | 'in-progress' | 'complete', note));
    console.log(`Checkpointed action ${milestoneId}:${workIndex}: ${state.actionProgress.find(item => item.milestoneId === milestoneId && item.workIndex === workIndex)?.status}`);
    return;
  }
  if (action === 'pause') {
    if (rest.length !== 3) usage();
    const [statePath, category, ...reason] = rest;
    if (!['session', 'time', 'resource'].includes(category) || !reason.length) usage();
    const state = saveMutation(cwd, statePath, current =>
      pauseProductState(current, category as 'session' | 'time' | 'resource', reason.join(' ')));
    console.log(`PAUSED (${state.pauseReason?.category}): ${state.pauseReason?.reason}`);
    return;
  }
  if (action === 'applicability') {
    if (rest.length !== 4) usage();
    const [statePath, category, applies, reason] = rest;
    if (!['workflow', 'integration', 'persistence', 'edge-case'].includes(category)) usage();
    saveMutation(cwd, statePath, state =>
      setEvidenceApplicability(state, category as EvidenceCategory, bool(applies), reason));
    console.log(`Checkpointed ${category} applicability`);
    return;
  }
  if (action === 'run-check') {
    const separator = rest.indexOf('--');
    if (separator !== 3 || rest.length < 5) usage();
    const [statePath, category, checkId] = rest;
    if (!['workflow', 'integration', 'persistence', 'edge-case'].includes(category)) usage();
    const program = rest[4];
    const commandArgs = rest.slice(5);
    const state = saveMutation(cwd, statePath, current =>
      executeProductCheck(cwd, current, category as EvidenceCategory, checkId, program, commandArgs));
    const result = state.testOutcomes.at(-1);
    console.log(`${result?.category} ${result?.id}: process exit ${result?.exitCode}`);
    if (state.outcome === 'PAUSED') console.log(`PAUSED (${state.pauseReason?.category}): ${state.pauseReason?.reason}; explicitly resume with a new budget`);
    if (result && result.exitCode !== 0) process.exitCode = 1;
    return;
  }
  if (action === 'acceptance') {
    if (rest.length < 4) usage();
    const [productPath, statePath, acceptanceId, ...evidence] = rest;
    const state = saveMutation(cwd, statePath, current => {
      if (resolve(cwd, productPath) !== resolve(cwd, current.productPath)) throw new Error('Acceptance product path does not match state binding');
      return recordAcceptanceEvidence(current, cwd, acceptanceId, evidence.join(' '));
    });
    console.log(`Recorded Verifier evidence for ${acceptanceId} on ${state.revision}`);
    return;
  }
  if (action === 'attest') {
    if (rest.length < 2) usage();
    const [statePath, ...summary] = rest;
    saveMutation(cwd, statePath, current => attestProductVerification(current, cwd, summary.join(' ')));
    console.log('Recorded independent Verifier product attestation');
    return;
  }
  if (action === 'correct') {
    if (rest.length !== 2) usage();
    const [statePath, itemId] = rest;
    const state = saveMutation(cwd, statePath, current => recordChecklistCorrection(current, itemId));
    console.log(`Correction ${state.lifetime.correctionsByChecklistItem[itemId]} of maximum 2 recorded for ${itemId}`);
    return;
  }
  if (action === 'defect') {
    if (rest.length < 5) usage();
    const [statePath, id, blocking, resolved, ...details] = rest;
    const resolutionFlag = details.indexOf('--resolution');
    const description = details.slice(0, resolutionFlag < 0 ? details.length : resolutionFlag);
    const resolution = resolutionFlag < 0 ? undefined : details.slice(resolutionFlag + 1).join(' ');
    const isResolved = bool(resolved);
    if (isResolved && !resolution) throw new Error('Resolved defects require an explicit resolution');
    if (!description.length) usage();
    saveMutation(cwd, statePath, current => recordProductDefect(current, {
      id, blocking: bool(blocking), resolved: isResolved, description: description.join(' '),
      ...(resolution ? { resolution } : {})
    }));
    console.log(`Checkpointed defect ${id}`);
    return;
  }
  if (action === 'block') {
    if (rest.length < 2) usage();
    const [statePath, ...description] = rest;
    const state = saveMutation(cwd, statePath, current => markProductBlocked(current, description.join(' ')));
    console.log(`BLOCKED: ${state.blocker?.description}`);
    return;
  }
  if (action === 'resolve-blocker') {
    if (rest.length < 2) usage();
    const [statePath, ...resolution] = rest;
    const state = saveMutation(cwd, statePath, current => resolveProductBlocker(current, resolution.join(' ')));
    console.log(`Blocker resolved; active invocation continues: ${state.outcome}`);
    return;
  }
  if (action === 'gate') {
    if (rest.length !== 2) usage();
    const [productPath, statePath] = rest;
    const destination = checkedStatePath(cwd, statePath, productPath);
    const snapshot = loadProductStateSnapshot(destination);
    const { state } = snapshot;
    if (resolve(cwd, productPath) !== resolve(cwd, state.productPath)) throw new Error('Gate product path does not match persisted binding');
    const result = evaluateProductGate(cwd, state);
    if (result.outcome === 'SUCCESS') {
      const completed = acceptProductGate(cwd, state);
      checkpointProductState(destination, completed, snapshot.hash);
      console.log('SUCCESS: approved mission, fresh acceptance and workflow evidence, and independent Verifier attestation');
      return;
    }
    console.log(`${result.outcome}: ${result.reasons.join('; ')}`);
    process.exitCode = result.outcome === 'PAUSED' || result.outcome === 'BLOCKED' ? 2 : 1;
    return;
  }
  usage();
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    const code = (error as { code?: string }).code;
    const message = error instanceof Error ? error.message : String(error);
    if (['PRODUCT_NOT_APPROVED', 'PRODUCT_APPROVAL_INVALID', 'PRODUCT_APPROVAL_STALE', 'PRODUCT_REVISION_STALE'].includes(String(code))) {
      console.error(`BLOCKED: ${message}`);
      process.exitCode = 2;
    } else {
      console.error(`${code ? `${code}: ` : ''}${message}`);
      process.exitCode = 1;
    }
  });
}
