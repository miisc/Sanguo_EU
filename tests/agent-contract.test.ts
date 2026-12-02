import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { assert, test } from './test-harness';
import {
  loadRepositoryContract,
  ROOT_CONTRACT_PATH,
  ROLE_PATHS,
  validateWorkflowContract,
  type ContractDiagnostic,
  type ContractFiles,
  type WorkflowFilePath
} from './agent-contract';

function cloneFiles(files: ContractFiles): Partial<Record<WorkflowFilePath, string>> {
  return { ...files };
}

function changeContract(
  files: Partial<Record<WorkflowFilePath, string>>,
  path: WorkflowFilePath,
  change: (contract: Record<string, unknown>) => void
) {
  const text = files[path];
  assert.ok(text, `fixture is missing ${path}`);
  const match = text.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/);
  assert.ok(match, `fixture has no contract block at ${path}`);
  const contract: unknown = JSON.parse(match[1]);
  assert.ok(contract && typeof contract === 'object' && !Array.isArray(contract));
  change(contract as Record<string, unknown>);
  files[path] = text.replace(
    match[0],
    `<!-- workflow-contract:v1\n${JSON.stringify(contract, null, 2)}\n-->`
  );
}

function changeFrontmatter(
  files: Partial<Record<WorkflowFilePath, string>>,
  path: WorkflowFilePath,
  change: (frontmatter: string) => string
) {
  const text = files[path];
  assert.ok(text, `fixture is missing ${path}`);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  assert.ok(match, `fixture has no frontmatter at ${path}`);
  const replacement = `---\n${change(match[1])}\n---\n`;
  files[path] = text.replace(match[0], replacement);
}

function setFrontmatterTools(
  files: Partial<Record<WorkflowFilePath, string>>,
  path: WorkflowFilePath,
  tools: readonly string[]
) {
  changeFrontmatter(files, path, frontmatter => {
    const updated = frontmatter.replace(
      /^tools:\s*\[[^\]]*\]\s*$/m,
      `tools: [${tools.map(tool => `'${tool}'`).join(', ')}]`
    );
    assert.notEqual(updated, frontmatter, `fixture has no tools declaration at ${path}`);
    return updated;
  });
}

function contractAt(files: ContractFiles, path: WorkflowFilePath): Record<string, unknown> {
  const text = files[path];
  assert.ok(text, `fixture is missing ${path}`);
  const match = text.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/);
  assert.ok(match, `fixture has no contract block at ${path}`);
  return JSON.parse(match[1]) as Record<string, unknown>;
}

function toolsAt(files: ContractFiles, path: WorkflowFilePath): readonly string[] {
  const text = files[path];
  assert.ok(text, `fixture is missing ${path}`);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  assert.ok(match, `fixture has no frontmatter at ${path}`);
  const tools = match[1].match(/^tools:\s*\[([^\]]*)\]\s*$/m);
  assert.ok(tools, `fixture has no tools declaration at ${path}`);
  return tools[1].split(',').map(value => value.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
}

function assertCrossFieldEvidenceBoundary(files: ContractFiles) {
  const root = contractAt(files, ROOT_CONTRACT_PATH);
  const developer = contractAt(files, ROLE_PATHS.Developer);
  assert.deepEqual(root.evidenceRoles, ['Orchestrator', 'Developer', 'Simulator', 'Reviewer'], 'evidence-without-repository-edit-is-valid: root names only execute evidence roles');
  assert.equal(root.repositoryEditBoundary, 'canEdit-and-frontmatter-edit-govern-repository-files-only', 'evidence-without-repository-edit-is-valid: repository edit is a separate resource boundary');
  for (const path of [ROLE_PATHS.Orchestrator, ROLE_PATHS.Simulator, ROLE_PATHS.Reviewer]) {
    const role = contractAt(files, path);
    assert.equal(role.canEdit, false, `evidence-without-repository-edit-is-valid: ${path} must not edit repository files`);
    assert.equal(role.canExecute, true, `evidence-without-repository-edit-is-valid: ${path} may produce authorized evidence`);
    assert.ok(!toolsAt(files, path).includes('edit'), `evidence-without-repository-edit-is-valid: ${path} must not load edit`);
    assert.ok(toolsAt(files, path).includes('execute'), `evidence-without-repository-edit-is-valid: ${path} must declare execute`);
    assert.equal(role.evidenceOutputPolicy, root.evidenceOutputPolicy, `evidence-without-repository-edit-is-valid: ${path} must share the root evidence boundary`);
  }
  assert.equal(developer.canEdit, true, 'evidence-without-repository-edit-is-valid: Developer retains scoped repository edit');
  assert.equal(developer.canExecute, true, 'evidence-without-repository-edit-is-valid: Developer may execute authorized checks');
  const planner = contractAt(files, ROLE_PATHS.Planner);
  const designer = contractAt(files, ROLE_PATHS.Designer);
  assert.equal(planner.canExecute, undefined, 'evidence-without-repository-edit-is-valid: Planner gains no execute contract');
  assert.equal(designer.canExecute, undefined, 'evidence-without-repository-edit-is-valid: Designer gains no execute contract');
  assert.ok(!toolsAt(files, ROLE_PATHS.Planner).includes('execute'), 'evidence-without-repository-edit-is-valid: Planner has no execute tool');
  assert.ok(!toolsAt(files, ROLE_PATHS.Designer).includes('execute'), 'evidence-without-repository-edit-is-valid: Designer has no execute tool');
}

function assertCrossFieldExecutionCapability(files: ContractFiles) {
  for (const path of Object.values(ROLE_PATHS)) {
    const role = contractAt(files, path);
    const declared = role.canExecute === true;
    const loadedByContract = toolsAt(files, path).includes('execute');
    assert.equal(loadedByContract, declared, `cross-field-execution-capability: ${path} frontmatter execute must match machine canExecute`);
  }
}

function assertCrossFileBootstrapHandoffStage(files: ContractFiles) {
  const root = contractAt(files, ROOT_CONTRACT_PATH);
  const orchestrator = contractAt(files, ROLE_PATHS.Orchestrator);
  const developer = contractAt(files, ROLE_PATHS.Developer);
  const simulator = contractAt(files, ROLE_PATHS.Simulator);
  assert.equal(orchestrator.preflightPolicy, root.preflightPolicy, 'cross-file-bootstrap-handoff-stage: Orchestrator shares root bootstrap/handoff timing');
  assert.equal(simulator.preflightPolicy, root.preflightPolicy, 'cross-file-bootstrap-handoff-stage: Simulator shares root bootstrap/handoff timing');
  assert.equal(developer.handoffMatrixPolicy, root.handoffMatrixPolicy, 'cross-file-bootstrap-handoff-stage: Developer matrix remains a handoff requirement');
}

function assertMissingExecuteDiagnostics(
  files: ContractFiles,
  path: WorkflowFilePath,
  role: string
) {
  assertDiagnostics(files, [{
    id: 'FRONTMATTER_TOOL_REQUIRED',
    path,
    role,
    key: 'tools',
    expected: 'execute',
    actual: 'missing'
  }, {
    id: 'EXECUTION_TOOL_CONTRACT_MISMATCH',
    path,
    role,
    key: 'canExecute',
    expected: false,
    actual: true
  }]);
}

function rejectEvidenceWithoutExecute() {
  const files = cloneFiles(loadRepositoryContract());
  setFrontmatterTools(files, ROLE_PATHS.Simulator, ['read', 'search']);
  assertMissingExecuteDiagnostics(files as ContractFiles, ROLE_PATHS.Simulator, 'Simulator');
}

function rejectRepositoryEditExpansion() {
  const files = cloneFiles(loadRepositoryContract());
  changeContract(files, ROLE_PATHS.Simulator, contract => {
    contract.canEdit = true;
  });
  assertDiagnostics(files as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'canEdit',
    expected: false,
    actual: true
  }]);
}

function rejectExecutionCapabilityMismatch() {
  const files = cloneFiles(loadRepositoryContract());
  changeContract(files, ROLE_PATHS.Simulator, contract => {
    contract.canExecute = false;
  });
  assertDiagnostics(files as ContractFiles, [{
    id: 'EXECUTION_TOOL_CONTRACT_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'canExecute',
    expected: true,
    actual: false
  }, {
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'canExecute',
    expected: true,
    actual: false
  }]);
}

function rejectBootstrapHandoffDivergence() {
  const files = cloneFiles(loadRepositoryContract());
  changeContract(files, ROLE_PATHS.Simulator, contract => {
    contract.preflightPolicy = 'matrix-required-before-bootstrap';
  });
  assertDiagnostics(files as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'preflightPolicy',
    expected: 'declare-session-files-path-once; matrix-and-artifacts-read-at-role-handoff',
    actual: 'matrix-required-before-bootstrap'
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'preflightPolicy',
    expected: 'declare-session-files-path-once; matrix-and-artifacts-read-at-role-handoff',
    actual: 'matrix-required-before-bootstrap'
  }]);
}

function assertDiagnostics(files: ContractFiles, expected: readonly ContractDiagnostic[]) {
  const before = cloneFiles(files);
  const first = validateWorkflowContract(files);
  const second = validateWorkflowContract(files);
  assert.deepEqual(first, expected);
  assert.deepEqual(second, first);
  assert.deepEqual(files, before, 'validator must not mutate supplied fixtures');
}

export function runNormalContractGroup() {
  const actualRepository = loadRepositoryContract();
  const repositorySnapshot = cloneFiles(actualRepository);
  assert.deepEqual(validateWorkflowContract(actualRepository), []);
  assert.deepEqual(actualRepository, repositorySnapshot, 'normal validation must not mutate repository inputs');
  assertCrossFieldEvidenceBoundary(actualRepository);
  assertCrossFieldExecutionCapability(actualRepository);
  assertCrossFileBootstrapHandoffStage(actualRepository);

  const narrativeVariant = cloneFiles(actualRepository);
  const simulatorPath = ROLE_PATHS.Simulator;
  assert.ok(narrativeVariant[simulatorPath]);
  narrativeVariant[simulatorPath] += '\nA benign narrative-only wording variation.\n';
  assert.deepEqual(validateWorkflowContract(narrativeVariant), []);
}

export function runRejectionContractGroup() {
  const valid = loadRepositoryContract();

  const simulatorRemoved = cloneFiles(valid);
  delete simulatorRemoved[ROLE_PATHS.Simulator];
  assertDiagnostics(simulatorRemoved, [{
    id: 'ROLE_FILE_MISSING',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator'
  }]);

  const approvalRemoved = cloneFiles(valid);
  changeContract(approvalRemoved, ROOT_CONTRACT_PATH, contract => {
    delete contract.approvalGate;
  });
  assertDiagnostics(approvalRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'approvalGate',
    expected: 'explicit-Approved-only'
  }]);

  const rootPolicyRemoved = cloneFiles(valid);
  changeContract(rootPolicyRemoved, ROOT_CONTRACT_PATH, contract => {
    delete contract.authorizationPolicy;
  });
  assertDiagnostics(rootPolicyRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'authorizationPolicy',
    expected: 'role-scope-table-and-risk-proportional-commands'
  }]);

  const wrongOrchestratorPolicy = cloneFiles(valid);
  changeContract(wrongOrchestratorPolicy, ROLE_PATHS.Orchestrator, contract => {
    contract.authorizationPolicy = 'commands-may-be-inferred';
  });
  assertDiagnostics(wrongOrchestratorPolicy as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'authorizationPolicy',
    expected: 'role-scope-table-and-risk-proportional-commands',
    actual: 'commands-may-be-inferred'
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'authorizationPolicy',
    expected: 'role-scope-table-and-risk-proportional-commands',
    actual: 'commands-may-be-inferred'
  }]);

  const simulatorRootPolicyMismatch = cloneFiles(valid);
  changeContract(simulatorRootPolicyMismatch, ROLE_PATHS.Simulator, contract => {
    contract.preflightPolicy = 'preflight-is-optional';
  });
  assertDiagnostics(simulatorRootPolicyMismatch as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'preflightPolicy',
    expected: 'declare-session-files-path-once; matrix-and-artifacts-read-at-role-handoff',
    actual: 'preflight-is-optional'
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'preflightPolicy',
    expected: 'declare-session-files-path-once; matrix-and-artifacts-read-at-role-handoff',
    actual: 'preflight-is-optional'
  }]);

  const rootDeveloperMatrixMismatch = cloneFiles(valid);
  changeContract(rootDeveloperMatrixMismatch, ROOT_CONTRACT_PATH, contract => {
    contract.handoffMatrixPolicy = 'summary-is-enough';
  });
  assertDiagnostics(rootDeveloperMatrixMismatch as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'handoffMatrixPolicy',
    expected: 'every-approved-ac-and-enumerated-edge-rejection-condition-mapped-to-scenario-and-test-assertion-before-handoff',
    actual: 'summary-is-enough'
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Developer,
    role: 'Developer',
    key: 'handoffMatrixPolicy',
    expected: 'summary-is-enough',
    actual: 'every-approved-ac-and-enumerated-edge-rejection-condition-mapped-to-scenario-and-test-assertion-before-handoff'
  }]);

  const simulatorDerivationMissing = cloneFiles(valid);
  changeContract(simulatorDerivationMissing, ROLE_PATHS.Simulator, contract => {
    delete contract.scenarioDerivationPolicy;
  });
  assertDiagnostics(simulatorDerivationMissing as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'scenarioDerivationPolicy',
    expected: 'independent-full-approved-spec-derivation'
  }]);

  const reviewerTraceabilityWrong = cloneFiles(valid);
  changeContract(reviewerTraceabilityWrong, ROLE_PATHS.Reviewer, contract => {
    contract.traceabilityFields = ['AC', 'scenario-id'];
  });
  assertDiagnostics(reviewerTraceabilityWrong as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'traceabilityFields',
    expected: ['AC', 'scenario-id', 'test-assertion', 'command', 'exit-code', 'artifact-paths', 'spec-hash', 'HEAD'],
    actual: ['AC', 'scenario-id']
  }]);

  const internalApprovalRemoved = cloneFiles(valid);
  changeContract(internalApprovalRemoved, ROLE_PATHS.Orchestrator, contract => {
    delete contract.specApprovalPolicy;
  });
  assertDiagnostics(internalApprovalRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'specApprovalPolicy',
    expected: 'internal-orchestrator-explicit-no-routine-user-confirmation'
  }]);

  const developerRuleUpdateGateRemoved = cloneFiles(valid);
  changeContract(developerRuleUpdateGateRemoved, ROLE_PATHS.Developer, contract => {
    delete contract.authoritativeRuleUpdateGate;
  });
  assertDiagnostics(developerRuleUpdateGateRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROLE_PATHS.Developer,
    role: 'Developer',
    key: 'authoritativeRuleUpdateGate',
    expected: 'explicit-gameplay-request-and-approved-listed-rule-differences-only'
  }]);

  const developerRuleUpdateGateWithoutGameplayRequest = cloneFiles(valid);
  changeContract(developerRuleUpdateGateWithoutGameplayRequest, ROLE_PATHS.Developer, contract => {
    contract.authoritativeRuleUpdateGate = 'approved-listed-rule-differences-only';
  });
  assertDiagnostics(developerRuleUpdateGateWithoutGameplayRequest as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Developer,
    role: 'Developer',
    key: 'authoritativeRuleUpdateGate',
    expected: 'explicit-gameplay-request-and-approved-listed-rule-differences-only',
    actual: 'approved-listed-rule-differences-only'
  }]);

  const developerRuleUpdateGateAllowsUnlistedDifferences = cloneFiles(valid);
  changeContract(developerRuleUpdateGateAllowsUnlistedDifferences, ROLE_PATHS.Developer, contract => {
    contract.authoritativeRuleUpdateGate = 'explicit-gameplay-request-and-any-rule-differences';
  });
  assertDiagnostics(developerRuleUpdateGateAllowsUnlistedDifferences as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Developer,
    role: 'Developer',
    key: 'authoritativeRuleUpdateGate',
    expected: 'explicit-gameplay-request-and-approved-listed-rule-differences-only',
    actual: 'explicit-gameplay-request-and-any-rule-differences'
  }]);

  const blockerThresholdChanged = cloneFiles(valid);
  changeContract(blockerThresholdChanged, ROOT_CONTRACT_PATH, contract => {
    contract.userQuestionThreshold = 'ask-for-any-ambiguity';
  });
  assertDiagnostics(blockerThresholdChanged as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'userQuestionThreshold',
    expected: 'essential-missing-unresolvable-conflict-critical-undecidable-choice',
    actual: 'ask-for-any-ambiguity'
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'userQuestionThreshold',
    expected: 'ask-for-any-ambiguity',
    actual: 'essential-missing-unresolvable-conflict-critical-undecidable-choice'
  }]);

  const designerApprovalTriggerRemoved = cloneFiles(valid);
  changeContract(designerApprovalTriggerRemoved, ROLE_PATHS.Designer, contract => {
    delete contract.specStatusPolicy;
  });
  assertDiagnostics(designerApprovalTriggerRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROLE_PATHS.Designer,
    role: 'Designer',
    key: 'specStatusPolicy',
    expected: 'new-or-revised-spec-draft-until-explicit-orchestrator-instruction'
  }]);

  const reviewerBlockedRemoved = cloneFiles(valid);
  changeContract(reviewerBlockedRemoved, ROLE_PATHS.Reviewer, contract => {
    delete contract.missingEvidenceVerdict;
  });
  assertDiagnostics(reviewerBlockedRemoved as ContractFiles, [{
    id: 'CONTRACT_FIELD_MISSING',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'missingEvidenceVerdict',
    expected: 'BLOCKED'
  }]);

  const wrongChain = cloneFiles(valid);
  changeContract(wrongChain, ROOT_CONTRACT_PATH, contract => {
    contract.coreChain = ['Orchestrator', 'Developer', 'Reviewer', 'Simulator', 'Orchestrator'];
  });
  assertDiagnostics(wrongChain as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'coreChain',
    expected: ['Orchestrator', 'Developer', 'Simulator', 'Reviewer', 'Orchestrator'],
    actual: ['Orchestrator', 'Developer', 'Reviewer', 'Simulator', 'Orchestrator']
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'coreChain',
    expected: ['Orchestrator', 'Developer', 'Reviewer', 'Simulator', 'Orchestrator'],
    actual: ['Orchestrator', 'Developer', 'Simulator', 'Reviewer', 'Orchestrator']
  }]);

  const freshnessRemoved = cloneFiles(valid);
  changeContract(freshnessRemoved, ROLE_PATHS.Reviewer, contract => {
    contract.freshnessFields = ['HEAD', 'approved-spec-hash'];
  });
  assertDiagnostics(freshnessRemoved as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'freshnessFields',
    expected: ['HEAD', 'changed-files', 'approved-spec-hash'],
    actual: ['HEAD', 'approved-spec-hash']
  }]);

  const wrongCycleBound = cloneFiles(valid);
  changeContract(wrongCycleBound, ROOT_CONTRACT_PATH, contract => {
    contract.maxCorrectionCycles = 3;
  });
  assertDiagnostics(wrongCycleBound as ContractFiles, [{
    id: 'CONTRACT_VALUE_MISMATCH',
    path: ROOT_CONTRACT_PATH,
    role: 'root',
    key: 'maxCorrectionCycles',
    expected: 2,
    actual: 3
  }, {
    id: 'CROSS_FILE_VALUE_MISMATCH',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'maxCorrectionCycles',
    expected: 3,
    actual: 2
  }]);

  const wrongReviewerIdentity = cloneFiles(valid);
  changeFrontmatter(wrongReviewerIdentity, ROLE_PATHS.Reviewer, frontmatter =>
    frontmatter.replace(/^name:\s*Reviewer\s*$/m, 'name: Developer')
  );
  assertDiagnostics(wrongReviewerIdentity as ContractFiles, [{
    id: 'FRONTMATTER_ROLE_MISMATCH',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'name',
    expected: 'Reviewer',
    actual: 'Developer'
  }]);

  const orchestratorCanEdit = cloneFiles(valid);
  setFrontmatterTools(orchestratorCanEdit, ROLE_PATHS.Orchestrator, ['agent', 'read', 'search', 'execute', 'edit']);
  assertDiagnostics(orchestratorCanEdit as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Orchestrator,
    role: 'Orchestrator',
    key: 'tools',
    expected: 'absent',
    actual: 'edit'
  }]);

  const simulatorCanDelegate = cloneFiles(valid);
  setFrontmatterTools(simulatorCanDelegate, ROLE_PATHS.Simulator, ['read', 'search', 'execute', 'agent']);
  assertDiagnostics(simulatorCanDelegate as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'tools',
    expected: 'absent',
    actual: 'agent'
  }]);

  const simulatorCanEdit = cloneFiles(valid);
  setFrontmatterTools(simulatorCanEdit, ROLE_PATHS.Simulator, ['read', 'search', 'execute', 'edit']);
  assertDiagnostics(simulatorCanEdit as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Simulator,
    role: 'Simulator',
    key: 'tools',
    expected: 'absent',
    actual: 'edit'
  }]);

  const reviewerCanDelegate = cloneFiles(valid);
  setFrontmatterTools(reviewerCanDelegate, ROLE_PATHS.Reviewer, ['read', 'search', 'execute', 'agent']);
  assertDiagnostics(reviewerCanDelegate as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'tools',
    expected: 'absent',
    actual: 'agent'
  }]);

  const reviewerCanEdit = cloneFiles(valid);
  setFrontmatterTools(reviewerCanEdit, ROLE_PATHS.Reviewer, ['read', 'search', 'execute', 'edit']);
  assertDiagnostics(reviewerCanEdit as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Reviewer,
    role: 'Reviewer',
    key: 'tools',
    expected: 'absent',
    actual: 'edit'
  }]);

  const reviewerCannotExecute = cloneFiles(valid);
  setFrontmatterTools(reviewerCannotExecute, ROLE_PATHS.Reviewer, ['read', 'search']);
  assertMissingExecuteDiagnostics(reviewerCannotExecute as ContractFiles, ROLE_PATHS.Reviewer, 'Reviewer');

  const developerCannotEdit = cloneFiles(valid);
  setFrontmatterTools(developerCannotEdit, ROLE_PATHS.Developer, ['read', 'search', 'execute']);
  assertDiagnostics(developerCannotEdit as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_REQUIRED',
    path: ROLE_PATHS.Developer,
    role: 'Developer',
    key: 'tools',
    expected: 'edit',
    actual: 'missing'
  }]);

  const plannerCannotEdit = cloneFiles(valid);
  setFrontmatterTools(plannerCannotEdit, ROLE_PATHS.Planner, ['read', 'search']);
  assertDiagnostics(plannerCannotEdit as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_REQUIRED',
    path: ROLE_PATHS.Planner,
    role: 'Planner',
    key: 'tools',
    expected: 'edit',
    actual: 'missing'
  }]);

  const designerCanExecute = cloneFiles(valid);
  setFrontmatterTools(designerCanExecute, ROLE_PATHS.Designer, ['edit', 'read', 'search', 'execute']);
  assertDiagnostics(designerCanExecute as ContractFiles, [{
    id: 'FRONTMATTER_TOOL_FORBIDDEN',
    path: ROLE_PATHS.Designer,
    role: 'Designer',
    key: 'tools',
    expected: 'absent',
    actual: 'execute'
  }]);

  rejectEvidenceWithoutExecute();
  rejectRepositoryEditExpansion();
  rejectExecutionCapabilityMismatch();
  rejectBootstrapHandoffDivergence();
}

test('evidence-without-repository-edit-is-valid', () => assertCrossFieldEvidenceBoundary(loadRepositoryContract()));
test('evidence-requires-declared-execute', rejectEvidenceWithoutExecute);
test('repository-edit-boundary-cannot-expand', rejectRepositoryEditExpansion);
test('cross-field-execution-capability', () => assertCrossFieldExecutionCapability(loadRepositoryContract()));
test('cross-field-execution-capability-rejects-mismatch', rejectExecutionCapabilityMismatch);
test('cross-file-bootstrap-handoff-stage', () => assertCrossFileBootstrapHandoffStage(loadRepositoryContract()));
test('cross-file-bootstrap-handoff-stage-rejects-mismatch', rejectBootstrapHandoffDivergence);
test('deterministic-nonmutating-regressions', runRejectionContractGroup);
test('agent workflow normal contract validates repository files and allows narrative variation', runNormalContractGroup);
test('agent workflow rejection contracts return precise deterministic diagnostics', runRejectionContractGroup);

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  const group = process.argv[2];
  const run = group === 'normal'
    ? runNormalContractGroup
    : group === 'rejection'
      ? runRejectionContractGroup
      : undefined;

  if (!run) {
    console.error('Usage: npx tsx tests/agent-contract.test.ts <normal|rejection>');
    process.exitCode = 2;
  } else {
    try {
      run();
      console.log(`Agent workflow contract ${group} group passed.`);
    } catch (error) {
      console.error(error);
      process.exitCode = 1;
    }
  }
}
