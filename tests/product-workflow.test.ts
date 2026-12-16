import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  acceptProductGate,
  attestProductVerification,
  checkpointProductState,
  createProductState,
  evaluateProductGate,
  executeProductCheck,
  loadProductState,
  markProductBlocked,
  readApprovedProduct,
  recordAcceptanceEvidence,
  recordChecklistCorrection,
  recordProductDefect,
  resolveProductBlocker,
  resumeProductState,
  setEvidenceApplicability,
  setProductOutcome,
  stateFileHash,
  updateMilestoneProgress,
  implementationFingerprint,
  type ProductPlan,
  type ProductState
} from '../src/agentFramework/productWorkflow';
import { isChecklistComplete, type Checklist } from './agent-contract';
import { authorizePath } from '../src/agentFramework/authorization';
import { assert, runRegisteredTests, test } from './test-harness';

const cliPath = resolve('scripts/product-workflow.ts');
const tsxCli = resolve('node_modules/tsx/dist/cli.mjs');
const productBody = `# Product\n\nRevision: R1\nStatus: Approved\n\n## Vision\nA mission for durable autonomous product progress.\n\n## Approval record\nUser explicitly approved product revision R1.\n\n## Acceptance criteria\n| AC-1 | The product workflow completes the mission honestly. |\n`;
const productTemplate = `${productBody}<!-- product-approval:v1\n${JSON.stringify({
  revision: 'R1',
  status: 'Approved',
  contentSha256: createHash('sha256').update(productBody).digest('hex'),
  evidence: 'User explicitly approved product revision R1'
})}\n-->`;
const legacyProductTemplate = productBody;
const checklistTemplate = {
  task: 'workflow fixture',
  request: 'implement mission',
  spec: 'task.md',
  status: 'Approved',
  items: [{
    id: 'C-01',
    layer: 'logic',
    source: 'task.md §1',
    then: 'mission outcome is correct',
    dependsOn: [],
    implementedIn: ['implementation.txt'],
    test: 'fixture behavior',
    status: 'verified',
    evidence: 'documented verifier evidence'
  }]
};
const plan: ProductPlan = {
  mission: 'A mission for durable autonomous product progress.',
  milestones: [{ id: 'M-1', outcome: 'Mission delivered', work: ['Implement mission', 'Verify outcome'], dependsOn: [] }],
  decisions: {
    architecture: 'Use the existing typed helper boundary',
    interfaces: 'Keep state fields versioned and explicit',
    integration: 'Use the existing role chain and task checklist',
    testDesign: 'Exercise checkpoint, process boundary, stale inputs, and gate rejection'
  },
  requiredChecks: [],
  implementationPaths: ['implementation.txt']
};

function planWith(...checks: Array<{ id: string; category: 'workflow' | 'integration' | 'persistence' | 'edge-case' }>): ProductPlan {
  return { ...plan, requiredChecks: checks };
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'product-workflow-'));
  mkdirSync(join(root, 'spec'));
  writeFileSync(join(root, 'spec/product.product.md'), productTemplate);
  writeFileSync(join(root, 'spec/task.checklist.json'), JSON.stringify(checklistTemplate, null, 2));
  writeFileSync(join(root, 'implementation.txt'), 'initial implementation\n');
  writeFileSync(join(root, 'plan.json'), JSON.stringify(plan));
  return {
    root,
    productPath: 'spec/product.product.md',
    checklistPath: 'spec/task.checklist.json',
    statePath: join(root, 'spec/product.state.json'),
    state: () => createProductState(root, 'spec/product.product.md', 'spec/task.checklist.json', plan, 10),
    cleanup: () => rmSync(root, { recursive: true, force: true })
  };
}

function expectWorkflowError(fn: () => unknown, code: string) {
  assert.throws(fn, error => (error as { code?: string }).code === code, code);
}

function cli(root: string, args: string[]) {
  return spawnSync(process.execPath, [tsxCli, cliPath, args[0], '--role', 'Designer', ...args.slice(1)], { cwd: root, encoding: 'utf8' });
}

function cliRaw(root: string, args: string[]) {
  return spawnSync(process.execPath, [tsxCli, cliPath, ...args], { cwd: root, encoding: 'utf8' });
}

test('C-02 product binding rejects Draft, stale content, and legacy approval without explicit migration hash', () => {
  const f = fixture();
  try {
    assert.equal(readApprovedProduct(join(f.root, f.productPath)).revision, 'R1');
    checkpointProductState(f.statePath, f.state());
    writeFileSync(join(f.root, f.productPath), productTemplate.replace('Status: Approved', 'Status: Draft'));
    expectWorkflowError(() => readApprovedProduct(join(f.root, f.productPath)), 'PRODUCT_NOT_APPROVED');
    const staleGate = cli(f.root, ['gate', f.productPath, 'spec/product.state.json']);
    assert.equal(staleGate.status, 2, `${staleGate.stdout}\n${staleGate.stderr}`);
    assert.match(staleGate.stdout, /BLOCKED: Approved product revision or approval evidence is stale/);
    writeFileSync(join(f.root, f.productPath), productTemplate.replace('A mission for durable autonomous product progress.', 'Edited content retains old approval'));
    expectWorkflowError(() => readApprovedProduct(join(f.root, f.productPath)), 'PRODUCT_APPROVAL_STALE');
    writeFileSync(join(f.root, f.productPath), legacyProductTemplate);
    expectWorkflowError(() => readApprovedProduct(join(f.root, f.productPath)), 'PRODUCT_MIGRATION_REQUIRED');
  } finally {
    f.cleanup();
  }
});

test('C-01 numbered product headings preserve approved mission markdown and table-only acceptance IDs with unnumbered compatibility', () => {
  const approvedProductPath = resolve('spec/campaign-pacing-siege-report.product.md');
  const originalApprovedText = readFileSync(approvedProductPath, 'utf8');
  const approvedChecklist = JSON.parse(readFileSync(resolve('spec/campaign-pacing-siege-report.checklist.json'), 'utf8')) as {
    mission: string;
  };
  const approved = readApprovedProduct(approvedProductPath);
  assert.equal(approved.revision, 'R2');
  assert.equal(approved.approvalHash, '33c8339e52ad980fba5719c6cd59812e60d145ffe462ecd7c5f0c0fd7a25df98');
  assert.equal(approved.mission, approvedChecklist.mission);
  assert.deepEqual(approved.acceptanceIds, [
    'AC-01', 'AC-02', 'AC-03', 'AC-04', 'AC-05', 'AC-06', 'AC-07', 'AC-08',
    'AC-09', 'AC-10', 'AC-11', 'AC-12', 'AC-13', 'AC-14', 'AC-15', 'AC-16'
  ]);
  assert.equal(readFileSync(approvedProductPath, 'utf8'), originalApprovedText);

  const root = mkdtempSync(join(tmpdir(), 'product-workflow-headings-'));
  try {
    mkdirSync(join(root, 'spec'));
    const mission = '**WHAT**: preserve this exact Markdown mission.';
    const body = [
      '# Compatibility fixture',
      'Revision: R1',
      'Status: Approved',
      '',
      '## Vision',
      mission,
      'This prose mentions AC-99, which is not an acceptance row.',
      '',
      '## Acceptance criteria',
      'Incidental AC-98 prose must not be treated as an acceptance ID.',
      '| ID | Criterion |',
      '|---|---|',
      '| AC-1 | First criterion. |',
      '| AC-2 | Second criterion. |',
      '',
      '## Approval record',
      'User explicitly approved product revision R1.',
      ''
    ].join('\n');
    const productPath = join(root, 'spec/product.product.md');
    const hash = createHash('sha256').update(body).digest('hex');
    writeFileSync(productPath, `${body}<!-- product-approval:v1\n${JSON.stringify({
      revision: 'R1',
      status: 'Approved',
      contentSha256: hash,
      evidence: 'User explicitly approved product revision R1'
    })}\n-->`);
    const compatible = readApprovedProduct(productPath);
    assert.equal(compatible.mission, mission);
    assert.deepEqual(compatible.acceptanceIds, ['AC-1', 'AC-2']);
    assert.equal(compatible.approvalHash, hash);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('C-03 approved plan requires mission alignment and concrete design and test decisions', () => {
  const f = fixture();
  try {
    const state = f.state();
    assert.equal(state.plan.milestones[0].work.length, 2);
    expectWorkflowError(() => createProductState(f.root, f.productPath, f.checklistPath, { ...plan, mission: 'different mission' }, 10), 'PLAN_MISSION_MISMATCH');
    expectWorkflowError(() => createProductState(f.root, f.productPath, f.checklistPath, { ...plan, decisions: { ...plan.decisions, integration: '' } }, 10), 'PLAN_DECISION_MISSING');
    const dependentPlan = { ...plan, milestones: [...plan.milestones, { id: 'M-2', outcome: 'Integrated', work: ['Integrate'], dependsOn: ['M-1'] }] };
    const dependent = createProductState(f.root, f.productPath, f.checklistPath, dependentPlan, 10);
    assert.throws(() => updateMilestoneProgress(dependent, 'M-2', 'complete', 'Done'), error =>
      (error as { code?: string }).code === 'MILESTONE_DEPENDENCY_INCOMPLETE');
  } finally {
    f.cleanup();
  }
});

test('C-04 checkpoint state validates and round-trips across independent Node processes', () => {
  const f = fixture();
  try {
    const init = cli(f.root, ['init', f.productPath, 'spec/product.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(init.status, 0, init.stderr);
    const resume = cli(f.root, ['resume', f.productPath, 'spec/product.state.json', f.checklistPath, '6']);
    assert.equal(resume.status, 0, resume.stderr);
    const restored = loadProductState(f.statePath);
    assert.equal(restored.revision, 'R1');
    assert.equal(restored.mission, plan.mission);
    assert.equal(restored.invocation.number, 2);
    assert.equal(restored.invocation.budget, 6);
    assert.equal(restored.invocation.consumed, 0);
    assert.equal(restored.plan.decisions.integration, plan.decisions.integration);
  } finally {
    f.cleanup();
  }
});

test('C-06 workflow-boundary checkpoint preserves outcome and next step for resume', () => {
  const f = fixture();
  try {
    const state = f.state();
    const changed = updateMilestoneProgress(state, 'M-1', 'in-progress', 'Developer implementing the first actionable milestone');
    const expected = checkpointProductState(f.statePath, state);
    checkpointProductState(f.statePath, changed, expected);
    const reloaded = loadProductState(f.statePath);
    assert.equal(reloaded.progress[0].status, 'in-progress');
    assert.equal(reloaded.nextStep, 'Developer implementing the first actionable milestone');
    const resumed = resumeProductState(f.root, reloaded, 5);
    assert.equal(resumed.outcome, 'RUNNING');
    assert.equal(resumed.progress[0].status, 'in-progress');
  } finally {
    f.cleanup();
  }
});

test('C-07 invocation budget and lifetime counters persist as distinct records', () => {
  const f = fixture();
  try {
    const initial = f.state();
    const after = executeProductCheck(f.root, createProductState(f.root, f.productPath, f.checklistPath, planWith({ id: 'budget-check', category: 'workflow' }), 10), 'workflow', 'budget-check', process.execPath, ['-e', 'process.exit(0)']);
    checkpointProductState(f.statePath, after);
    const persisted = loadProductState(f.statePath);
    assert.deepEqual(persisted.invocation, { number: 1, budget: 10, consumed: 1 });
    assert.deepEqual(persisted.lifetime, { invocations: 1, attempts: 1, failedAttempts: 0, correctionsByChecklistItem: {} });
  } finally {
    f.cleanup();
  }
});

test('C-08 per-checklist-item corrections stop at two unsuccessful cycles', () => {
  const f = fixture();
  try {
    const first = recordChecklistCorrection(f.state(), 'C-01');
    const second = recordChecklistCorrection(first, 'C-01');
    assert.equal(second.lifetime.correctionsByChecklistItem['C-01'], 2);
    expectWorkflowError(() => recordChecklistCorrection(second, 'C-01'), 'CORRECTION_LIMIT_REACHED');
  } finally {
    f.cleanup();
  }
});

test('C-09 unchanged failed approaches are rejected until evidence-relevant inputs change', () => {
  const f = fixture();
  try {
    const state = createProductState(f.root, f.productPath, f.checklistPath, planWith(
      { id: 'same-attempt', category: 'workflow' }, { id: 'different-attempt', category: 'edge-case' }
    ), 10);
    const failed = executeProductCheck(f.root, state, 'workflow', 'same-attempt', process.execPath, ['-e', 'process.exit(7)']);
    assert.equal(failed.testOutcomes[0].exitCode, 7);
    expectWorkflowError(() => executeProductCheck(f.root, failed, 'workflow', 'same-attempt', process.execPath, ['-e', 'process.exit(7)']), 'UNCHANGED_FAILED_RETRY');
    const anotherFailure = executeProductCheck(f.root, failed, 'edge-case', 'different-attempt', process.execPath, ['-e', 'process.exit(3)']);
    expectWorkflowError(() => executeProductCheck(f.root, anotherFailure, 'workflow', 'same-attempt', process.execPath, ['-e', 'process.exit(7)']), 'UNCHANGED_FAILED_RETRY');
    writeFileSync(join(f.root, 'implementation.txt'), 'changed approach\n');
    const retried = executeProductCheck(f.root, anotherFailure, 'workflow', 'same-attempt', process.execPath, ['-e', 'process.exit(0)']);
    assert.equal(retried.testOutcomes.find(item => item.id === 'same-attempt')?.exitCode, 0);
  } finally {
    f.cleanup();
  }
});

test('C-10 exhausted invocation budget pauses and requires explicit budget rollover', () => {
  const f = fixture();
  try {
    const initial = createProductState(f.root, f.productPath, f.checklistPath, planWith(
      { id: 'one-unit', category: 'workflow' }, { id: 'over-budget', category: 'integration' }
    ), 1);
    const used = executeProductCheck(f.root, initial, 'workflow', 'one-unit', process.execPath, ['-e', 'process.exit(0)']);
    assert.equal(used.invocation.consumed, 1);
    const paused = used;
    assert.equal(paused.outcome, 'PAUSED');
    assert.match(paused.nextStep, /resume with a new invocation budget/);
    const resumed = resumeProductState(f.root, paused, 3);
    assert.equal(resumed.invocation.number, 2);
    assert.equal(resumed.invocation.consumed, 0);
    assert.equal(resumed.invocation.budget, 3);
  } finally {
    f.cleanup();
  }
});

test('C-11 BLOCKED requires a fundamental blocker for design reassessment', () => {
  const f = fixture();
  try {
    expectWorkflowError(() => setProductOutcome(f.state(), 'BLOCKED', 'No progress'), 'BLOCKER_REQUIRED');
    const blocked = markProductBlocked(f.state(), 'Conflicting product mission requirements need design reassessment');
    assert.equal(blocked.outcome, 'BLOCKED');
    assert.equal(blocked.blocker?.requiresDesignReassessment, true);
  } finally {
    f.cleanup();
  }
});

test('C-12 explicit blocker resolution can continue in the same active invocation', () => {
  const f = fixture();
  try {
    const blocked = markProductBlocked(f.state(), 'Design choice needs reassessment');
    const continued = resolveProductBlocker(blocked, 'Designer reconciled interfaces with the approved mission');
    assert.equal(continued.outcome, 'RUNNING');
    assert.equal(continued.invocation.number, 1);
    assert.equal(continued.blocker?.resolved, true);
    assert.match(continued.nextStep, /reconciled interfaces/);
  } finally {
    f.cleanup();
  }
});

test('C-13 excluded evidence categories require a reason and do not demand fabricated checks', () => {
  const f = fixture();
  try {
    const state = setEvidenceApplicability(f.state(), 'persistence', false, 'This product has no persisted user or product data');
    assert.deepEqual(state.applicability.persistence, { applies: false, reason: 'This product has no persisted user or product data' });
    assert.ok(!evaluateProductGate(f.root, state).reasons.some(reason => reason.includes('persistence')));
    expectWorkflowError(() => setEvidenceApplicability(state, 'edge-case', false, ''), 'APPLICABILITY_REASON_REQUIRED');
    const malformed = { ...state, applicability: { ...state.applicability, 'edge-case': { applies: false, reason: '' } } };
    expectWorkflowError(() => checkpointProductState(f.statePath, malformed as ProductState), 'STATE_INVALID');
    assert.equal(existsSync(f.statePath), false);
  } finally {
    f.cleanup();
  }
});

test('C-14 freshness fingerprint ignores operational bookkeeping but invalidates implementation and substantive checklist changes', () => {
  const f = fixture();
  try {
    const state = f.state();
    const original = implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan);
    const withEvidence = recordAcceptanceEvidence(state, f.root, 'AC-1', 'Verifier reviewed acceptance against implementation');
    const planned = { ...withEvidence, plan: { ...withEvidence.plan, requiredChecks: [{ id: 'baseline-workflow', category: 'workflow' as const }] },
      checkProgress: [{ checkId: 'baseline-workflow', category: 'workflow' as const, status: 'pending' as const, note: 'Planned' }] };
    const withWorkflow = executeProductCheck(f.root, planned, 'workflow', 'baseline-workflow', process.execPath, ['-e', 'process.exit(0)']);
    const attested = attestProductVerification(withWorkflow, f.root, 'Verifier independently reviewed the original implementation');
    const bookkeeping = JSON.parse(readFileSync(join(f.root, f.checklistPath), 'utf8'));
    bookkeeping.items[0].status = 'done';
    bookkeeping.items[0].evidence = 'Verifier bookkeeping updated';
    writeFileSync(join(f.root, f.checklistPath), JSON.stringify(bookkeeping));
    assert.equal(implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan), original);
    bookkeeping.items[0].then = 'a substantively different outcome';
    writeFileSync(join(f.root, f.checklistPath), JSON.stringify(bookkeeping));
    const changedChecklist = implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan);
    assert.notEqual(changedChecklist, original);
    writeFileSync(join(f.root, f.checklistPath), JSON.stringify(checklistTemplate));
    writeFileSync(join(f.root, 'implementation.txt'), 'updated implementation\n');
    const changedImplementation = implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan);
    assert.notEqual(changedImplementation, original);
    const staleGate = evaluateProductGate(f.root, attested);
    assert.ok(staleGate.reasons.some(reason => reason.includes('stale') && reason.includes('AC-1')));
    assert.ok(staleGate.reasons.some(reason => reason.includes('workflow')));
    writeFileSync(join(f.root, f.productPath), productTemplate.replaceAll('R1', 'R2'));
    expectWorkflowError(() => resumeProductState(f.root, state, 10), 'PRODUCT_APPROVAL_STALE');
  } finally {
    f.cleanup();
  }
});

test('C-15 required acceptance IDs come from the approved product, not state claims', () => {
  const f = fixture();
  try {
    const state = f.state();
    assert.deepEqual(readApprovedProduct(join(f.root, f.productPath)).acceptanceIds, ['AC-1']);
    expectWorkflowError(() => recordAcceptanceEvidence(state, f.root, 'AC-999', 'Claimed complete'), 'ACCEPTANCE_ID_UNKNOWN');
    const recorded = recordAcceptanceEvidence(state, f.root, 'AC-1', 'Verifier observed the product acceptance evidence');
    assert.ok(recorded.acceptanceEvidence['AC-1']);
  } finally {
    f.cleanup();
  }
});

test('C-16 complete task checklist and claimed evidence cannot bypass the strict product gate', () => {
  const f = fixture();
  try {
    const state = f.state();
    assert.equal(evaluateProductGate(f.root, state).outcome, 'RUNNING');
    assert.ok(evaluateProductGate(f.root, state).reasons.some(reason => reason.includes('workflow')));
    const claimedOnly = {
      ...state,
      acceptanceEvidence: { 'AC-1': { evidence: 'All tests passed', fingerprint: 'forged' } },
      verifierAttestation: { fingerprint: 'forged', summary: 'SUCCESS', defectsReviewed: true as const }
    };
    assert.notEqual(evaluateProductGate(f.root, claimedOnly).outcome, 'SUCCESS');
    expectWorkflowError(() => acceptProductGate(f.root, claimedOnly), 'SUCCESS_GATE_FAILED');
    const defective = recordProductDefect(state, { id: 'D-1', description: 'Unfixed blocker', blocking: true, resolved: false });
    assert.ok(evaluateProductGate(f.root, defective).reasons.includes('Blocking defects remain unresolved'));
  } finally {
    f.cleanup();
  }
});

test('C-17 helper records technical evidence without dispatching agent roles', () => {
  const f = fixture();
  try {
    const helperSource = readFileSync(resolve('src/agentFramework/productWorkflow.ts'), 'utf8');
    assert.doesNotMatch(helperSource, /\b(?:dispatch|invoke)(?:Role|Agent)\b/);
    const state = f.state();
    const planned = { ...state, plan: { ...state.plan, requiredChecks: [{ id: 'actual-process', category: 'workflow' as const }] },
      checkProgress: [{ checkId: 'actual-process', category: 'workflow' as const, status: 'pending' as const, note: 'Planned' }] };
    const result = executeProductCheck(f.root, planned, 'workflow', 'actual-process', process.execPath, ['-e', 'process.stdout.write("actual output")']);
    assert.equal(result.testOutcomes[0].exitCode, 0);
    assert.equal(result.testOutcomes[0].stdout, 'actual output');
    assert.equal(result.testOutcomes[0].command, process.execPath);
    assert.equal(result.outcome, 'RUNNING');
  } finally {
    f.cleanup();
  }
});

test('C-22 product gate is separate and does not alter the legacy task checklist completion contract', () => {
  const f = fixture();
  try {
    assert.equal(isChecklistComplete(checklistTemplate as Checklist), true);
    const productGate = evaluateProductGate(f.root, f.state());
    assert.notEqual(productGate.outcome, 'SUCCESS');
    assert.ok(productGate.reasons.some(reason => reason.includes('workflow')));
  } finally {
    f.cleanup();
  }
});

test('C-21 CLI executes actual checks and checkpoints success only after fresh evidence and Verifier attestation', () => {
  const f = fixture();
  try {
    const invoke = (...args: string[]) => {
      const result = cli(f.root, args);
      assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
      return result.stdout;
    };
    const gatePlan = { ...plan, requiredChecks: ['workflow', 'integration', 'persistence', 'edge-case'].map(category => ({ id: `${category}-proof`, category })) };
    writeFileSync(join(f.root, 'plan.json'), JSON.stringify(gatePlan));
    invoke('init', f.productPath, 'spec/product.state.json', f.checklistPath, '12', 'plan.json');
    const falseSuccess = cli(f.root, ['gate', f.productPath, 'spec/product.state.json']);
    assert.equal(falseSuccess.status, 1);
    assert.match(falseSuccess.stdout, /RUNNING:.*workflow/);
    invoke('action', 'spec/product.state.json', 'M-1', '0', 'complete', 'Implement mission complete');
    invoke('action', 'spec/product.state.json', 'M-1', '1', 'complete', 'Verify outcome complete');
    invoke('progress', 'spec/product.state.json', 'M-1', 'complete', 'Milestone delivered and verified');
    for (const category of ['workflow', 'integration', 'persistence', 'edge-case']) {
      invoke('run-check', 'spec/product.state.json', category, `${category}-proof`, '--',
        process.execPath, '-e', `process.stdout.write("${category} actual process evidence")`);
    }
    invoke('acceptance', f.productPath, 'spec/product.state.json', 'AC-1', 'Verifier confirms the approved acceptance criterion');
    invoke('attest', 'spec/product.state.json', 'Verifier independently reviewed current implementation, defects, and evidence');
    assert.match(invoke('gate', f.productPath, 'spec/product.state.json'), /SUCCESS/);
    assert.equal(loadProductState(f.statePath).outcome, 'SUCCESS');
    writeFileSync(join(f.root, 'implementation.txt'), 'implementation changed after success\n');
    const stale = cli(f.root, ['gate', f.productPath, 'spec/product.state.json']);
    assert.equal(stale.status, 1);
    assert.match(stale.stdout, /RUNNING:.*stale/);
    const resume = cli(f.root, ['resume', f.productPath, 'spec/product.state.json', f.checklistPath, '12']);
    assert.equal(resume.status, 0, resume.stderr);
    assert.equal(loadProductState(f.statePath).outcome, 'RUNNING');
  } finally {
    f.cleanup();
  }
});

test('C-21 atomic persistence rejects malformed state and concurrent or stale writers without overwriting', () => {
  const f = fixture();
  try {
    writeFileSync(f.statePath, '{invalid');
    const malformedBefore = readFileSync(f.statePath, 'utf8');
    assert.throws(() => loadProductState(f.statePath), error => (error as { code?: string }).code === 'STATE_MALFORMED_JSON');
    assert.equal(readFileSync(f.statePath, 'utf8'), malformedBefore);
    rmSync(f.statePath);

    const initial = f.state();
    const expected = checkpointProductState(f.statePath, initial);
    writeFileSync(`${f.statePath}.lock`, 'busy');
    const busyBefore = readFileSync(f.statePath, 'utf8');
    expectWorkflowError(() => checkpointProductState(f.statePath, initial, expected), 'STATE_CONFLICT');
    assert.equal(readFileSync(f.statePath, 'utf8'), busyBefore);
    rmSync(`${f.statePath}.lock`);

    const external = { ...initial, nextStep: 'Externally changed checkpoint' };
    const externalHash = checkpointProductState(f.statePath, external, expected);
    const invalidUpdate = { ...initial, nextStep: 'Stale writer update' };
    expectWorkflowError(() => checkpointProductState(f.statePath, invalidUpdate, expected), 'STATE_CONFLICT');
    assert.equal(stateFileHash(f.statePath), externalHash);
    assert.equal(loadProductState(f.statePath).nextStep, 'Externally changed checkpoint');
  } finally {
    f.cleanup();
  }
});

test('C-21 task checklist semantic evidence stays bound while state files remain outside the fingerprint', () => {
  const f = fixture();
  try {
    const state = f.state();
    const fingerprint = implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan);
    checkpointProductState(join(f.root, 'spec/product.state.json'), state);
    assert.equal(implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan), fingerprint);
  } finally {
    f.cleanup();
  }
});

test('C-24 action and planned-check progress round-trip across CLI checkpoints', () => {
  const f = fixture();
  try {
    const planned = planWith(
      { id: 'check-one', category: 'workflow' },
      { id: 'check-two', category: 'workflow' }
    );
    writeFileSync(join(f.root, 'plan.json'), JSON.stringify(planned));
    const init = cli(f.root, ['init', f.productPath, 'spec/product.state.json', f.checklistPath, '8', 'plan.json']);
    assert.equal(init.status, 0, init.stderr);
    for (const [index, status, note] of [
      ['0', 'complete', 'First work item done'],
      ['1', 'in-progress', 'Second work item underway']
    ]) {
      const progress = cli(f.root, ['action', 'spec/product.state.json', 'M-1', index, status, note]);
      assert.equal(progress.status, 0, progress.stderr);
    }
    const check = cli(f.root, ['run-check', 'spec/product.state.json', 'workflow', 'check-one', '--',
      process.execPath, '-e', 'process.exit(0)']);
    assert.equal(check.status, 0, check.stderr);
    const restored = loadProductState(f.statePath);
    assert.deepEqual(restored.actionProgress.map(item => item.status), ['complete', 'in-progress']);
    assert.deepEqual(restored.checkProgress.map(item => item.status), ['passed', 'pending']);
    assert.equal(restored.checkProgress[1].checkId, 'check-two');
  } finally {
    f.cleanup();
  }
});

test('C-25 Verifier checklist authorization allows checklist edits while preserving Designer state ownership', () => {
  const markdown = readFileSync(resolve('.github/authorization-scope.md'), 'utf8');
  assert.match(markdown, /\| Verifier \| spec\/ \| true \| true \|/);
  assert.match(readFileSync(resolve('.github/agents/verifier.agent.md'), 'utf8'), /verification fields only/i);
  assert.match(readFileSync(resolve('.github/agents/verifier.agent.md'), 'utf8'), /not a runtime sandbox/i);
  assert.equal(authorizePath('Verifier', 'spec/task.checklist.json', 'write').ok, true);
  assert.equal(authorizePath('Verifier', 'spec/campaign.state.json', 'write').ok, true);
  assert.match(readFileSync(resolve('.github/agents/verifier.agent.md'), 'utf8'), /do not write product state/i);
  assert.match(markdown, /Designer is the sole role permitted to persist `spec\/<product>\.state\.json`/);
});

test('C-26 CLI rejects absolute, outside, and product-mismatched state destinations without writing', () => {
  const f = fixture();
  try {
    const outside = join(tmpdir(), `outside-${Date.now()}-${Math.random()}.state.json`);
    const absolute = cli(f.root, ['init', f.productPath, outside, f.checklistPath, '4', 'plan.json']);
    assert.equal(absolute.status, 1);
    assert.match(absolute.stderr, /repository-relative spec/);
    assert.equal(existsSync(outside), false);
    const traversal = cli(f.root, ['init', f.productPath, '../outside.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(traversal.status, 1);
    const mismatch = cli(f.root, ['init', f.productPath, 'spec/other.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(mismatch.status, 1);
    assert.match(mismatch.stderr, /match its product binding/);
    assert.equal(existsSync(join(f.root, 'spec/product.state.json')), false);
  } finally {
    f.cleanup();
  }
});

test('C-27 state mutations require an explicit normalized Designer role', () => {
  const f = fixture();
  try {
    const noRole = cliRaw(f.root, ['init', f.productPath, 'spec/product.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(noRole.status, 1);
    assert.match(noRole.stderr, /explicit --role/);
    const verifier = cliRaw(f.root, ['init', '--role', 'Verifier', f.productPath, 'spec/product.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(verifier.status, 1);
    assert.match(verifier.stderr, /ROLE_DENIED/);
    assert.equal(existsSync(f.statePath), false);
    const designer = cli(f.root, ['init', f.productPath, 'spec/product.state.json', f.checklistPath, '4', 'plan.json']);
    assert.equal(designer.status, 0, designer.stderr);
  } finally {
    f.cleanup();
  }
});

test('C-28 gate requires every planned required check to pass fresh', () => {
  const f = fixture();
  try {
    let state = createProductState(f.root, f.productPath, f.checklistPath, planWith(
      { id: 'workflow-good', category: 'workflow' },
      { id: 'workflow-sibling', category: 'workflow' }
    ), 8);
    state = setEvidenceApplicability(state, 'integration', false, 'Not applicable in this focused fixture');
    state = setEvidenceApplicability(state, 'persistence', false, 'No persisted data in this fixture');
    state = setEvidenceApplicability(state, 'edge-case', false, 'No separate edge-case runner in this fixture');
    state = executeProductCheck(f.root, state, 'workflow', 'workflow-good', process.execPath, ['-e', 'process.exit(0)']);
    state = executeProductCheck(f.root, state, 'workflow', 'workflow-sibling', process.execPath, ['-e', 'process.exit(5)']);
    const gate = evaluateProductGate(f.root, state);
    assert.notEqual(gate.outcome, 'SUCCESS');
    assert.ok(gate.reasons.includes('Missing, failed, or stale required process evidence: workflow/workflow-sibling'));
  } finally {
    f.cleanup();
  }
});

test('C-29 check preflight rejects blocked or stale product bindings without spawning or changing state', () => {
  const f = fixture();
  try {
    const initial = createProductState(f.root, f.productPath, f.checklistPath,
      planWith({ id: 'preflight-check', category: 'workflow' }), 8);
    const blocked = markProductBlocked(initial, 'Plan requires a design reassessment');
    const blockedHash = checkpointProductState(f.statePath, blocked);
    const sentinel = join(f.root, 'spawned.txt');
    const child = `require('node:fs').writeFileSync(${JSON.stringify(sentinel)}, 'spawned')`;
    const blockedCli = cli(f.root, ['run-check', 'spec/product.state.json', 'workflow', 'preflight-check', '--',
      process.execPath, '-e', child]);
    assert.equal(blockedCli.status, 1);
    assert.match(blockedCli.stderr, /CHECK_STATE_NOT_RUNNING/);
    assert.equal(stateFileHash(f.statePath), blockedHash);
    assert.equal(existsSync(sentinel), false);

    const running = createProductState(f.root, f.productPath, f.checklistPath,
      planWith({ id: 'preflight-check', category: 'workflow' }), 8);
    checkpointProductState(f.statePath, running, stateFileHash(f.statePath));
    const before = stateFileHash(f.statePath);
    writeFileSync(join(f.root, f.productPath), productTemplate.replace('A mission for durable autonomous product progress.', 'Edited after approval'));
    expectWorkflowError(() => executeProductCheck(f.root, running, 'workflow', 'preflight-check', process.execPath, ['-e', child]), 'PRODUCT_APPROVAL_STALE');
    assert.equal(stateFileHash(f.statePath), before);
    assert.equal(existsSync(sentinel), false);
  } finally {
    f.cleanup();
  }
});

test('C-30 attestation and implementation freshness cover every approved semantic input and implementation path', () => {
  const f = fixture();
  try {
    let state = f.state();
    const before = implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan);
    const covered = [
      ['e2e/flow.spec.ts', 'e2e change'],
      ['package.json', '{"scripts":{"test":"changed"}}'],
      ['package-lock.json', '{"lockfileVersion":3,"changed":true}'],
      ['vite.config.ts', 'export default { test: "changed" }']
    ] as const;
    for (const [path, content] of covered) {
      const destination = join(f.root, path);
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, content);
      assert.notEqual(implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan), before, path);
      rmSync(destination);
      assert.equal(implementationFingerprint(f.root, state.productPath, state.checklistPath, state.plan), before, `${path} restored`);
    }

    state = recordAcceptanceEvidence(state, f.root, 'AC-1', 'Verifier inspected acceptance evidence');
    state = attestProductVerification(state, f.root, 'Verifier reviewed the current state');
    const planChanged = {
      ...state,
      plan: { ...state.plan, decisions: { ...state.plan.decisions, architecture: 'A substantively changed architecture' } },
      designDecisions: { ...state.designDecisions, architecture: 'A substantively changed architecture' }
    };
    assert.ok(evaluateProductGate(f.root, planChanged).reasons.includes('Missing independent fresh Verifier product attestation'));
    const applicabilityChanged = setEvidenceApplicability(state, 'persistence', false, 'No persistent product data');
    assert.ok(evaluateProductGate(f.root, applicabilityChanged).reasons.includes('Missing independent fresh Verifier product attestation'));
    const defectChanged = recordProductDefect(state, { id: 'D-C30', description: 'Reviewed defect input', blocking: false, resolved: false });
    assert.equal(defectChanged.verifierAttestation, undefined);
    const acceptanceChanged = recordAcceptanceEvidence(state, f.root, 'AC-1', 'Updated acceptance evidence');
    assert.ok(evaluateProductGate(f.root, acceptanceChanged).reasons.includes('Missing independent fresh Verifier product attestation'));
  } finally {
    f.cleanup();
  }
});

test('C-31 explicit early pause preserves counters and workflow guidance bounds invocation cycles', () => {
  const f = fixture();
  try {
    const planned = createProductState(f.root, f.productPath, f.checklistPath,
      planWith({ id: 'pause-proof', category: 'workflow' }), 8);
    const used = executeProductCheck(f.root, planned, 'workflow', 'pause-proof', process.execPath, ['-e', 'process.exit(0)']);
    checkpointProductState(f.statePath, used);
    const pause = cli(f.root, ['pause', 'spec/product.state.json', 'session', 'Host session limit approaching']);
    assert.equal(pause.status, 0, pause.stderr);
    const persisted = loadProductState(f.statePath);
    assert.equal(persisted.outcome, 'PAUSED');
    assert.deepEqual(persisted.pauseReason, { category: 'session', reason: 'Host session limit approaching' });
    assert.equal(persisted.invocation.consumed, 1);
    assert.equal(persisted.lifetime.attempts, 1);
    const resumed = resumeProductState(f.root, persisted, 8);
    assert.equal(resumed.outcome, 'RUNNING');
    assert.equal(resumed.invocation.number, 2);
    assert.equal(resumed.invocation.consumed, 0);
    assert.equal(resumed.lifetime.attempts, 1);
    assert.equal(resumed.pauseReason, undefined);
    assert.match(readFileSync(resolve('.github/agents/orchestrator.agent.md'), 'utf8'), /finite role-cycle budget/i);
    assert.match(readFileSync(resolve('.github/copilot-instructions.md'), 'utf8'), /有限的角色循环预算/);
  } finally {
    f.cleanup();
  }
});

test('C-32 run-check timeout, failed exit propagation, and final-attempt pause are durable', () => {
  const f = fixture();
  try {
    const timeoutPlan = createProductState(f.root, f.productPath, f.checklistPath,
      planWith({ id: 'timeout-check', category: 'workflow' }), 8);
    const timedOut = executeProductCheck(f.root, timeoutPlan, 'workflow', 'timeout-check', process.execPath,
      ['-e', 'setTimeout(() => {}, 5000)'], 40);
    assert.notEqual(timedOut.testOutcomes[0].exitCode, 0);
    assert.match(timedOut.testOutcomes[0].stderr, /timed out|ETIMEDOUT/i);
    assert.equal(timedOut.invocation.consumed, 1);

    const cliPlan = planWith({ id: 'last-check', category: 'workflow' });
    writeFileSync(join(f.root, 'plan.json'), JSON.stringify(cliPlan));
    const init = cli(f.root, ['init', f.productPath, 'spec/product.state.json', f.checklistPath, '1', 'plan.json']);
    assert.equal(init.status, 0, init.stderr);
    const failed = cli(f.root, ['run-check', 'spec/product.state.json', 'workflow', 'last-check', '--',
      process.execPath, '-e', 'process.exit(9)']);
    assert.equal(failed.status, 1);
    assert.match(failed.stdout, /process exit 9/);
    assert.match(failed.stdout, /PAUSED \(resource\)/);
    const persisted = loadProductState(f.statePath);
    assert.equal(persisted.outcome, 'PAUSED');
    assert.equal(persisted.invocation.consumed, 1);
    assert.equal(persisted.lifetime.failedAttempts, 1);
    assert.equal(persisted.testOutcomes[0].exitCode, 9);
    assert.equal(persisted.checkProgress[0].status, 'failed');
  } finally {
    f.cleanup();
  }
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runRegisteredTests().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

