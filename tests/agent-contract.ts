import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const ROOT_CONTRACT_PATH = '.github/copilot-instructions.md';

export const ROLE_PATHS = {
  Orchestrator: '.github/agents/orchestrator.agent.md',
  Planner: '.github/agents/planner.agent.md',
  Designer: '.github/agents/designer.agent.md',
  Developer: '.github/agents/developer.agent.md',
  Simulator: '.github/agents/simulator.agent.md',
  Reviewer: '.github/agents/reviewer.agent.md'
} as const;

export type WorkflowFilePath = typeof ROOT_CONTRACT_PATH | (typeof ROLE_PATHS)[keyof typeof ROLE_PATHS];
export type ContractFiles = Readonly<Partial<Record<WorkflowFilePath, string>>>;

export interface ContractDiagnostic {
  readonly id: string;
  readonly path: string;
  readonly role?: string;
  readonly key?: string;
  readonly expected?: unknown;
  readonly actual?: unknown;
}

type Contract = Record<string, unknown>;

const ROLE_NAMES = Object.keys(ROLE_PATHS);
const CORE_CHAIN = ['Orchestrator', 'Developer', 'Simulator', 'Reviewer', 'Orchestrator'];
const REVIEWER_VERDICTS = ['PASS', 'FAIL', 'BLOCKED'];
const SIMULATOR_STATES = ['PASS', 'FAILED', 'BLOCKED', 'NOT-RUN'];
const EVIDENCE_OUTPUT_POLICY = 'execute-only-to-predeclared-current-session-files; separate-from-repository-edit';
const REPOSITORY_EDIT_BOUNDARY = 'canEdit-and-frontmatter-edit-govern-repository-files-only';
const PREFLIGHT_POLICY = 'declare-session-files-path-once; matrix-and-artifacts-read-at-role-handoff';
const EVIDENCE_ROLES = ['Orchestrator', 'Developer', 'Simulator', 'Reviewer'];
const SHARED_EXECUTION_POLICIES = {
  authorizationPolicy: 'role-scope-table-and-risk-proportional-commands',
  preflightPolicy: PREFLIGHT_POLICY,
  undeclaredCommandPolicy: 'in-scope-readonly-allowed-out-of-scope-write-or-risky-command-stops'
} as const;
const HANDOFF_MATRIX_POLICY =
  'every-approved-ac-and-enumerated-edge-rejection-condition-mapped-to-scenario-and-test-assertion-before-handoff';
const REVIEW_TRACEABILITY_FIELDS = [
  'AC',
  'scenario-id',
  'test-assertion',
  'command',
  'exit-code',
  'artifact-paths',
  'spec-hash',
  'HEAD'
];

const REQUIRED_FIELDS: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  [ROOT_CONTRACT_PATH]: {
    kind: 'root',
    roles: ROLE_NAMES,
    coreChain: CORE_CHAIN,
    approvalGate: 'explicit-Approved-only',
    rulesAuthority: 'docs/rules/',
    implementationOwner: 'Developer',
    orchestratorMayEdit: false,
    plannerUsage: 'optional-analysis-or-replanning',
    designerUsage: 'required-for-new-or-changed-spec',
    intakePolicy: 'outcome-first-orchestrator-determines-plan',
    specApprovalPolicy: 'internal-orchestrator-explicit-no-routine-user-confirmation',
    userQuestionThreshold: 'essential-missing-unresolvable-conflict-critical-undecidable-choice',
    simulatorFallback: 'explicit-general-purpose-full-file-session-only',
    reviewerVerdicts: REVIEWER_VERDICTS,
    reviewerMissingEvidence: 'BLOCKED',
    maxCorrectionCycles: 2,
    evidenceOutputPolicy: EVIDENCE_OUTPUT_POLICY,
    evidenceRoles: EVIDENCE_ROLES,
    repositoryEditBoundary: REPOSITORY_EDIT_BOUNDARY,
    handoffMatrixPolicy: HANDOFF_MATRIX_POLICY,
    ...SHARED_EXECUTION_POLICIES
  },
  [ROLE_PATHS.Orchestrator]: {
    kind: 'role',
    role: 'Orchestrator',
    canEdit: false,
    canExecute: true,
    canDelegate: true,
    evidenceOutputPolicy: EVIDENCE_OUTPUT_POLICY,
    coreChain: CORE_CHAIN,
    approvalGate: 'explicit-Approved-only',
    rulesAuthority: 'docs/rules/',
    plannerUsage: 'optional-analysis-or-replanning',
    designerUsage: 'required-for-new-or-changed-spec',
    intakePolicy: 'outcome-first-orchestrator-determines-plan',
    specApprovalPolicy: 'internal-orchestrator-explicit-no-routine-user-confirmation',
    userQuestionThreshold: 'essential-missing-unresolvable-conflict-critical-undecidable-choice',
    maxCorrectionCycles: 2,
    dispositions: ['close', 'improve', 're-simulate', 'replan', 'blocked'],
    simulatorFallback: 'explicit-general-purpose-full-file-session-only',
    ...SHARED_EXECUTION_POLICIES
  },
  [ROLE_PATHS.Planner]: {
    kind: 'role',
    role: 'Planner',
    canEdit: 'task-plan-only',
    usage: 'optional-analysis-or-replanning'
  },
  [ROLE_PATHS.Designer]: {
    kind: 'role',
    role: 'Designer',
    canEdit: 'spec-only',
    approvalAuthority: 'Orchestrator-explicit',
    specStatusPolicy: 'new-or-revised-spec-draft-until-explicit-orchestrator-instruction',
    usage: 'required-for-new-or-changed-spec'
  },
  [ROLE_PATHS.Developer]: {
    kind: 'role',
    role: 'Developer',
    canEdit: true,
    approvalGate: 'explicit-Approved-only',
    rulesAuthority: 'docs/rules/',
    authoritativeRuleUpdateGate: 'explicit-gameplay-request-and-approved-listed-rule-differences-only',
    implementationOwner: 'Developer',
    canExecute: true,
    evidenceOutputPolicy: EVIDENCE_OUTPUT_POLICY,
    readsFullRequirementAndSpec: true,
    simulatorReviewerWork: 'handoff-only',
    specChangeOwner: 'Designer',
    handoffMatrixPolicy: HANDOFF_MATRIX_POLICY
  },
  [ROLE_PATHS.Simulator]: {
    kind: 'role',
    role: 'Simulator',
    canEdit: false,
    canExecute: true,
    canDelegate: false,
    evidenceOutputPolicy: EVIDENCE_OUTPUT_POLICY,
    independent: true,
    requiredEvidenceFields: [
      'spec-hash',
      'AC-scenario-ids',
      'command',
      'expected-actual',
      'exit-code',
      'artifact-paths',
      'HEAD'
    ],
    scenarioStates: SIMULATOR_STATES,
    simulatorFallback: 'explicit-general-purpose-full-file-session-only',
    preserveRawOutput: true,
    leaveRepositoryUnchanged: true,
    scenarioDerivationPolicy: 'independent-full-approved-spec-derivation',
    ...SHARED_EXECUTION_POLICIES
  },
  [ROLE_PATHS.Reviewer]: {
    kind: 'role',
    role: 'Reviewer',
    canEdit: false,
    canDelegate: false,
    canExecute: true,
    evidenceOutputPolicy: EVIDENCE_OUTPUT_POLICY,
    verdicts: REVIEWER_VERDICTS,
    freshnessFields: ['HEAD', 'changed-files', 'approved-spec-hash'],
    missingEvidenceVerdict: 'BLOCKED',
    reviewMapping: 'gap-AC-scenario-evidence',
    traceabilityFields: REVIEW_TRACEABILITY_FIELDS
  }
};

interface Frontmatter {
  readonly name: string;
  readonly tools: readonly string[];
}

const FRONTMATTER_PERMISSIONS: Readonly<Record<string, {
  readonly requiredTools?: readonly string[];
  readonly forbiddenTools?: readonly string[];
}>> = {
  [ROLE_PATHS.Orchestrator]: { requiredTools: ['execute'], forbiddenTools: ['edit'] },
  [ROLE_PATHS.Planner]: { requiredTools: ['edit'], forbiddenTools: ['execute', 'agent'] },
  [ROLE_PATHS.Designer]: { requiredTools: ['edit'], forbiddenTools: ['execute', 'agent'] },
  [ROLE_PATHS.Developer]: { requiredTools: ['edit', 'execute'] },
  [ROLE_PATHS.Simulator]: { requiredTools: ['execute'], forbiddenTools: ['agent', 'edit'] },
  [ROLE_PATHS.Reviewer]: { requiredTools: ['execute'], forbiddenTools: ['agent', 'edit'] }
};

const CROSS_FILE_FIELDS = [
  [ROOT_CONTRACT_PATH, 'coreChain', ROLE_PATHS.Orchestrator, 'coreChain'],
  [ROOT_CONTRACT_PATH, 'approvalGate', ROLE_PATHS.Orchestrator, 'approvalGate'],
  [ROOT_CONTRACT_PATH, 'rulesAuthority', ROLE_PATHS.Orchestrator, 'rulesAuthority'],
  [ROOT_CONTRACT_PATH, 'implementationOwner', ROLE_PATHS.Developer, 'implementationOwner'],
  [ROOT_CONTRACT_PATH, 'plannerUsage', ROLE_PATHS.Orchestrator, 'plannerUsage'],
  [ROOT_CONTRACT_PATH, 'designerUsage', ROLE_PATHS.Orchestrator, 'designerUsage'],
  [ROOT_CONTRACT_PATH, 'intakePolicy', ROLE_PATHS.Orchestrator, 'intakePolicy'],
  [ROOT_CONTRACT_PATH, 'specApprovalPolicy', ROLE_PATHS.Orchestrator, 'specApprovalPolicy'],
  [ROOT_CONTRACT_PATH, 'userQuestionThreshold', ROLE_PATHS.Orchestrator, 'userQuestionThreshold'],
  [ROOT_CONTRACT_PATH, 'simulatorFallback', ROLE_PATHS.Simulator, 'simulatorFallback'],
  [ROOT_CONTRACT_PATH, 'reviewerVerdicts', ROLE_PATHS.Reviewer, 'verdicts'],
  [ROOT_CONTRACT_PATH, 'reviewerMissingEvidence', ROLE_PATHS.Reviewer, 'missingEvidenceVerdict'],
  [ROOT_CONTRACT_PATH, 'maxCorrectionCycles', ROLE_PATHS.Orchestrator, 'maxCorrectionCycles'],
  [ROOT_CONTRACT_PATH, 'authorizationPolicy', ROLE_PATHS.Orchestrator, 'authorizationPolicy'],
  [ROOT_CONTRACT_PATH, 'preflightPolicy', ROLE_PATHS.Orchestrator, 'preflightPolicy'],
  [ROOT_CONTRACT_PATH, 'undeclaredCommandPolicy', ROLE_PATHS.Orchestrator, 'undeclaredCommandPolicy'],
  [ROOT_CONTRACT_PATH, 'authorizationPolicy', ROLE_PATHS.Simulator, 'authorizationPolicy'],
  [ROOT_CONTRACT_PATH, 'preflightPolicy', ROLE_PATHS.Simulator, 'preflightPolicy'],
  [ROOT_CONTRACT_PATH, 'undeclaredCommandPolicy', ROLE_PATHS.Simulator, 'undeclaredCommandPolicy'],
  [ROOT_CONTRACT_PATH, 'handoffMatrixPolicy', ROLE_PATHS.Developer, 'handoffMatrixPolicy'],
  [ROOT_CONTRACT_PATH, 'evidenceOutputPolicy', ROLE_PATHS.Orchestrator, 'evidenceOutputPolicy'],
  [ROOT_CONTRACT_PATH, 'evidenceOutputPolicy', ROLE_PATHS.Developer, 'evidenceOutputPolicy'],
  [ROOT_CONTRACT_PATH, 'evidenceOutputPolicy', ROLE_PATHS.Simulator, 'evidenceOutputPolicy'],
  [ROOT_CONTRACT_PATH, 'evidenceOutputPolicy', ROLE_PATHS.Reviewer, 'evidenceOutputPolicy']
] as const;

export function loadRepositoryContract(cwd = process.cwd()): ContractFiles {
  const paths = [ROOT_CONTRACT_PATH, ...Object.values(ROLE_PATHS)] as const;
  const files: Partial<Record<WorkflowFilePath, string>> = {};

  for (const path of paths) {
    try {
      files[path] = readFileSync(resolve(cwd, path), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  return files;
}

function extractContract(text: string): { contract?: Contract; issue?: 'missing' | 'invalid' } {
  const matches = [...text.matchAll(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/g)];
  if (matches.length !== 1) {
    return { issue: 'missing' };
  }

  try {
    const parsed: unknown = JSON.parse(matches[0][1]);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { issue: 'invalid' };
    }
    return { contract: parsed as Contract };
  } catch {
    return { issue: 'invalid' };
  }
}

function extractFrontmatter(text: string): { frontmatter?: Frontmatter; issue?: 'missing' | 'invalid' } {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    return { issue: 'missing' };
  }

  const nameMatches = [...match[1].matchAll(/^name:\s*(.*?)\s*$/gm)];
  const toolsMatches = [...match[1].matchAll(/^tools:\s*\[([^\]]*)\]\s*$/gm)];
  if (nameMatches.length !== 1 || toolsMatches.length !== 1) {
    return { issue: 'invalid' };
  }

  const rawTools = toolsMatches[0][1].trim();
  const tools = rawTools === ''
    ? []
    : rawTools.split(',').map(tool => {
      const item = tool.trim();
      const quoted = item.match(/^(?:'([^']*)'|"([^"]*)")$/);
      return quoted ? quoted[1] ?? quoted[2] : undefined;
    });
  if (tools.some(tool => tool === undefined)) {
    return { issue: 'invalid' };
  }

  return {
    frontmatter: {
      name: nameMatches[0][1],
      tools: tools as string[]
    }
  };
}

function sameValue(actual: unknown, expected: unknown): boolean {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

export function validateWorkflowContract(files: ContractFiles): ContractDiagnostic[] {
  const diagnostics: ContractDiagnostic[] = [];
  const contracts = new Map<string, Contract>();

  for (const path of [ROOT_CONTRACT_PATH, ...Object.values(ROLE_PATHS)]) {
    const role = path === ROOT_CONTRACT_PATH
      ? 'root'
      : Object.entries(ROLE_PATHS).find(([, rolePath]) => rolePath === path)?.[0];
    const text = files[path as WorkflowFilePath];
    let frontmatterHasExecute: boolean | undefined;

    if (text === undefined) {
      diagnostics.push({ id: 'ROLE_FILE_MISSING', path, role });
      continue;
    }

    if (path !== ROOT_CONTRACT_PATH) {
      const frontmatterResult = extractFrontmatter(text);
      if (!frontmatterResult.frontmatter) {
        diagnostics.push({
          id: frontmatterResult.issue === 'invalid' ? 'FRONTMATTER_INVALID' : 'FRONTMATTER_MISSING',
          path,
          role,
          key: 'frontmatter'
        });
      } else {
        const frontmatter = frontmatterResult.frontmatter;
        frontmatterHasExecute = frontmatter.tools.includes('execute');
        if (frontmatter.name !== role) {
          diagnostics.push({
            id: 'FRONTMATTER_ROLE_MISMATCH',
            path,
            role,
            key: 'name',
            expected: role,
            actual: frontmatter.name
          });
        }

        const permissions = FRONTMATTER_PERMISSIONS[path];
        for (const tool of permissions.forbiddenTools ?? []) {
          if (frontmatter.tools.includes(tool)) {
            diagnostics.push({
              id: 'FRONTMATTER_TOOL_FORBIDDEN',
              path,
              role,
              key: 'tools',
              expected: 'absent',
              actual: tool
            });
          }
        }
        for (const tool of permissions.requiredTools ?? []) {
          if (!frontmatter.tools.includes(tool)) {
            diagnostics.push({
              id: 'FRONTMATTER_TOOL_REQUIRED',
              path,
              role,
              key: 'tools',
              expected: tool,
              actual: 'missing'
            });
          }
        }
      }
    }

    const result = extractContract(text);
    if (!result.contract) {
      diagnostics.push({
        id: result.issue === 'invalid' ? 'CONTRACT_JSON_INVALID' : 'CONTRACT_BLOCK_MISSING',
        path,
        role,
        key: 'workflow-contract:v1'
      });
      continue;
    }

    contracts.set(path, result.contract);
    if (
      path !== ROOT_CONTRACT_PATH &&
      frontmatterHasExecute !== undefined &&
      Object.hasOwn(result.contract, 'canExecute') &&
      result.contract.canExecute !== frontmatterHasExecute
    ) {
      diagnostics.push({
        id: 'EXECUTION_TOOL_CONTRACT_MISMATCH',
        path,
        role,
        key: 'canExecute',
        expected: frontmatterHasExecute,
        actual: result.contract.canExecute
      });
    }
    const expectedFields = REQUIRED_FIELDS[path];
    for (const [key, expected] of Object.entries(expectedFields)) {
      if (!Object.hasOwn(result.contract, key)) {
        diagnostics.push({ id: 'CONTRACT_FIELD_MISSING', path, role, key, expected });
      } else if (!sameValue(result.contract[key], expected)) {
        diagnostics.push({
          id: 'CONTRACT_VALUE_MISMATCH',
          path,
          role,
          key,
          expected,
          actual: result.contract[key]
        });
      }
    }

    if (path !== ROOT_CONTRACT_PATH && result.contract.role !== role) {
      diagnostics.push({
        id: 'ROLE_IDENTITY_MISMATCH',
        path,
        role,
        key: 'role',
        expected: role,
        actual: result.contract.role
      });
    }
  }

  for (const [rootPath, rootKey, rolePath, roleKey] of CROSS_FILE_FIELDS) {
    const root = contracts.get(rootPath);
    const roleContract = contracts.get(rolePath);
    if (
      root &&
      roleContract &&
      Object.hasOwn(root, rootKey) &&
      Object.hasOwn(roleContract, roleKey) &&
      !sameValue(root[rootKey], roleContract[roleKey])
    ) {
      diagnostics.push({
        id: 'CROSS_FILE_VALUE_MISMATCH',
        path: rolePath,
        role: Object.entries(ROLE_PATHS).find(([, path]) => path === rolePath)?.[0],
        key: roleKey,
        expected: root[rootKey],
        actual: roleContract[roleKey]
      });
    }
  }

  return diagnostics;
}
