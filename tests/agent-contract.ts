import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const ROOT_CONTRACT_PATH = '.github/copilot-instructions.md';

export const ROLE_PATHS = {
  Orchestrator: '.github/agents/orchestrator.agent.md',
  Discovery: '.github/agents/discovery.agent.md',
  DiscoveryReviewer: '.github/agents/discovery-reviewer.agent.md',
  Designer: '.github/agents/designer.agent.md',
  Developer: '.github/agents/developer.agent.md',
  Verifier: '.github/agents/verifier.agent.md'
} as const;

export type WorkflowFilePath = typeof ROOT_CONTRACT_PATH | (typeof ROLE_PATHS)[keyof typeof ROLE_PATHS];
export type ContractFiles = Readonly<Partial<Record<WorkflowFilePath, string>>>;
export interface ProductWorkflowDocs {
  authorization: string;
  specReadme: string;
  implementation: string;
}

const ROLE_NAMES = Object.keys(ROLE_PATHS);

const ROLE_RULES: Readonly<Record<string, { canEdit: unknown; required: readonly string[]; forbidden: readonly string[]; exact?: readonly string[] }>> = {
  Orchestrator: { canEdit: false, required: ['agent'], forbidden: ['edit'] },
  Discovery: { canEdit: 'product-spec-only', required: ['edit', 'read', 'search', 'agent'], forbidden: ['execute'], exact: ['edit', 'read', 'search', 'agent'] },
  DiscoveryReviewer: { canEdit: false, required: ['read', 'search'], forbidden: ['edit', 'execute', 'agent'], exact: ['read', 'search'] },
  Designer: { canEdit: 'spec-and-product-state', required: ['edit', 'execute'], forbidden: ['agent'] },
  Developer: { canEdit: 'checklist-scope', required: ['edit', 'execute'], forbidden: ['agent'] },
  Verifier: { canEdit: 'checklist-verification-only', required: ['edit', 'execute'], forbidden: ['agent'] }
};

const ROOT_FIELDS: Readonly<Record<string, unknown>> = {
  kind: 'root',
  roles: ROLE_NAMES,
  coreChain: ['Orchestrator', 'Designer', 'Developer', 'Verifier', 'Orchestrator'],
  rulesAuthority: 'docs/rules/',
  completion: 'all-checklist-items-verified',
  productGate: 'fresh-approved-product-evidence-and-verifier-attestation',
  productStateOwner: 'Designer',
  discoveryReview: {
    caller: 'Discovery',
    target: 'DiscoveryReviewer',
    entries: ['questions', 'full-draft', 'approval-request'],
    reviewerOperations: ['read_file', 'search_text', 'list_files'],
    hostEvidenceRequired: true,
    directTaskGate: false
  },
  writeCapabilityFallback: {
    preflight: 'actual-host-editor-before-substantive-work',
    requiredCapability: 'edit-existing-intended-files',
    missingCode: 'TOOL_CAPABILITY_MISSING',
    report: ['role', 'intendedPaths', 'actualToolInventory', 'requestedModelWhenObservable', 'actualModelWhenObservable'],
    retry: {
      trigger: 'TOOL_CAPABILITY_MISSING',
      count: 1,
      freshInstance: true,
      sameRole: true,
      models: { Designer: 'gpt-6-luna', Developer: 'gpt-6-luna', Verifier: 'gpt-6.1-sol' },
      stopIf: ['retry-editor-still-missing', 'model-explicitly-unsupported']
    },
    normalModelSelection: 'host-selected',
    denialsRetry: false,
    shellWorkaround: false,
    discoveryAutoReroute: false,
    overrideEvidence: 'parent-session-requested-versus-firstDispatched',
    repositoryTestsProveHostDispatch: false
  }
};

const ROLE_WRITE_CAPABILITY_CHECK = {
  beforeSubstantiveWork: true,
  inventory: 'actual-host-tools',
  required: 'editor-for-intended-paths',
  missingCode: 'TOOL_CAPABILITY_MISSING',
  report: ['role', 'intendedPaths', 'actualToolInventory', 'requestedModelWhenObservable', 'actualModelWhenObservable'],
  invalidTrialCalls: false
};

const ORCHESTRATOR_RETRY_POLICY =
  'Only for `TOOL_CAPABILITY_MISSING`, re-dispatch exactly once to a fresh instance of the same role, explicitly requesting `gpt-6-luna` for Designer/Developer or `gpt-6.1-sol` for Verifier. Normal runs use host model selection without a model pin.';
const ORCHESTRATOR_RETRY_STOP_POLICY =
  'If the retry still lacks an editor or the explicit model is unsupported, stop and report; do not loop.';
const ORCHESTRATOR_DENIAL_POLICY =
  'Permission, content, and approval denials are not capability failures: do not retry, switch paths/tools, or use a shell workaround.';

function sectionAfterHeading(text: string, heading: string): string {
  const headingIndex = text.indexOf(heading);
  if (headingIndex < 0) return '';
  return text.slice(headingIndex + heading.length).split(/^## /m, 1)[0];
}

const GUIDANCE_RULES: Readonly<Record<string, readonly RegExp[]>> = {
  Orchestrator: [
    /four-role|four role/i, /never edit repository files/i, /PAUSED/, /BLOCKED/, /product gate/i, /Discovery/i, /direct-task|direct task/i,
    /Before substantive work, Designer, Developer, and Verifier inspect their actual exposed tool inventory/i,
    /re-dispatch exactly once to a fresh instance of the same role/i, /gpt-6-luna/, /gpt-6\.1-sol/,
    /Permission, content, and approval denials are not capability failures/i,
    /requested.*firstDispatched/i, /Missing edit capability MUST NOT auto-invoke Discovery/i
  ],
  Discovery: [/only deliverable is one product specification/i, /explicitly confirms/i, /not authorization to edit game rules/i],
  DiscoveryReviewer: [/separate execution instance/i, /original request/i, /actual relevant sources/i,
    /incomplete/i, /same target product document/i, /not a host sandbox/i],
  Designer: [
    /(?:sole|only).*operational product-state file/i, /approved revision/i, /architecture/i, /test-design/i, /PAUSED/,
    /two(?:-correction| unsuccessful corrections)/i, /scripts\/product-workflow\.ts/i,
    /Before substantive work, inspect the actual exposed tool inventory/, /create-only is insufficient/,
    /TOOL_CAPABILITY_MISSING/, /without retry or shell workaround/
  ],
  Developer: [
    /only Designer persists/i, /two unsuccessful corrections/i, /Before substantive work, inspect the actual exposed tool inventory/,
    /create-only is insufficient/, /TOOL_CAPABILITY_MISSING/, /without retry or shell workaround/
  ],
  Verifier: [
    /independent semantic product verifier/i, /do not write product state/i, /acceptance/i, /verification fields only/i, /not a runtime sandbox/i,
    /Before substantive work, inspect the actual exposed tool inventory/, /create-only is insufficient/,
    /TOOL_CAPABILITY_MISSING/, /without retry or shell workaround/
  ]
};

export function loadRepositoryContract(cwd = process.cwd()): ContractFiles {
  const files: Partial<Record<WorkflowFilePath, string>> = {};
  for (const path of [ROOT_CONTRACT_PATH, ...Object.values(ROLE_PATHS)] as WorkflowFilePath[]) {
    try {
      files[path] = readFileSync(resolve(cwd, path), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return files;
}

function contractOf(text: string): Record<string, unknown> | undefined {
  const match = text.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/);
  if (!match) return undefined;
  try {
    const parsed: unknown = JSON.parse(match[1]);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

function frontmatterOf(text: string): { name?: string; tools: string[]; model?: string; agents?: string[]; agentsCount: number } | undefined {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return undefined;
  const name = match[1].match(/^name:\s*(.*?)\s*$/m)?.[1];
  const model = match[1].match(/^model:\s*(.*?)\s*$/m)?.[1];
  const tools = (match[1].match(/^tools:\s*\[([^\]]*)\]/m)?.[1] ?? '')
    .split(',').map(tool => tool.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  const agentsLine = match[1].match(/^agents:\s*\[([^\]]*)\]\s*$/m);
  const agents = agentsLine?.[1].split(',').map(agent => agent.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  const agentsCount = [...match[1].matchAll(/^agents:/gm)].length;
  return { name, tools, model, agents, agentsCount };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Returns one diagnostic string per inconsistency; empty means the workflow files agree. */
export function validateWorkflowContract(files: ContractFiles): string[] {
  const problems: string[] = [];
  const rootText = files[ROOT_CONTRACT_PATH];
  const rootGuidanceText = rootText?.replace(/<!-- workflow-contract:v1[\s\S]*?-->/, '');
  const root = rootText === undefined ? undefined : contractOf(rootText);
  if (!root) problems.push(`ROOT_CONTRACT_MISSING:${ROOT_CONTRACT_PATH}`);
  for (const [key, expected] of Object.entries(ROOT_FIELDS)) {
    if (root && !same(root[key], expected)) problems.push(`ROOT_FIELD_MISMATCH:${key}`);
  }

  for (const [role, path] of Object.entries(ROLE_PATHS)) {
    const text = files[path];
    if (text === undefined) {
      problems.push(`ROLE_FILE_MISSING:${role}`);
      continue;
    }
    const rules = ROLE_RULES[role];
    const frontmatter = frontmatterOf(text);
    if (frontmatter?.name !== role) problems.push(`ROLE_NAME_MISMATCH:${role}`);
    if (frontmatter?.model !== undefined) problems.push(`MODEL_PIN_FORBIDDEN:${role}`);
    for (const tool of rules.required) {
      if (!frontmatter?.tools.includes(tool)) problems.push(`TOOL_REQUIRED:${role}:${tool}`);
    }
    for (const tool of rules.forbidden) {
      if (frontmatter?.tools.includes(tool)) problems.push(`TOOL_FORBIDDEN:${role}:${tool}`);
    }
    if (rules.exact && !same([...new Set(frontmatter?.tools ?? [])].sort(), [...rules.exact].sort())) {
      problems.push(`TOOL_SET_MISMATCH:${role}`);
    }
    const contract = contractOf(text);
    if (role === 'Discovery' && (frontmatter?.agentsCount !== 1 || !same(frontmatter?.agents, ['DiscoveryReviewer'])
      || !same(contract?.delegationTargets, ['DiscoveryReviewer']))) {
      problems.push('DISCOVERY_DELEGATION_ALLOWLIST_MISMATCH');
    }
    if (contract?.role !== role) problems.push(`ROLE_CONTRACT_MISMATCH:${role}`);
    if (!same(contract?.canEdit, rules.canEdit)) problems.push(`CAN_EDIT_MISMATCH:${role}`);
    if (['Designer', 'Developer', 'Verifier'].includes(role)
      && !same(contract?.writeCapabilityCheck, ROLE_WRITE_CAPABILITY_CHECK)) {
      problems.push(`WRITE_CAPABILITY_CHECK_MISMATCH:${role}`);
    }
    for (const [index, condition] of GUIDANCE_RULES[role].entries()) {
      if (!condition.test(text)) problems.push(`ROLE_GUIDANCE_MISSING:${role}:${index + 1}`);
    }
    if (role === 'Orchestrator') {
      const writeCapability = sectionAfterHeading(text, '## Write capability');
      if (!writeCapability.includes(ORCHESTRATOR_RETRY_POLICY)) {
        problems.push('ORCHESTRATOR_RETRY_POLICY_MISSING');
      }
      if (!writeCapability.includes(ORCHESTRATOR_RETRY_STOP_POLICY)) {
        problems.push('ORCHESTRATOR_RETRY_STOP_POLICY_MISSING');
      }
      if (!writeCapability.includes(ORCHESTRATOR_DENIAL_POLICY)) {
        problems.push('ORCHESTRATOR_DENIAL_POLICY_MISSING');
      }
      if (/\b(?:still lacks an editor|explicit model is unsupported)\b[^.!?\r\n]*(?:retry again|keep retrying|continue retrying|retry indefinitely)\b/i.test(writeCapability)) {
        problems.push('ORCHESTRATOR_RETRY_STOP_POLICY_CONTRADICTED');
      }
      if (/\b(?:permission|content|approval) denials?\b[^.!?\r\n]*(?:retry again|retry with|re-dispatch|fallback model)\b/i.test(writeCapability)
        || /\b(?:instead|otherwise|but|however)\b[^.!?\r\n]*\bshell workaround\b|\bshell workaround\b[^.!?\r\n]*\binstead\b|\b(?:allow|permit)\s+(?:a\s+)?shell workaround\b/i.test(writeCapability)) {
        problems.push('ORCHESTRATOR_DENIAL_POLICY_CONTRADICTED');
      }
    }
  }
  if (rootText && (!/Discovery/i.test(rootText) || !/direct[- ]task/i.test(rootText)
    || !/Orchestrator does not write|Orchestrator.*不写仓库/i.test(rootText)
    || !/PAUSED/.test(rootText) || !/BLOCKED/.test(rootText) || !/product gate|产品门禁/i.test(rootText))) {
    problems.push('ROOT_PRODUCT_WORKFLOW_GUIDANCE_INCOMPLETE');
  }
  if (rootGuidanceText && (!/在实质工作前 MUST 检查实际暴露的工具清单/.test(rootGuidanceText)
    || !/TOOL_CAPABILITY_MISSING/.test(rootGuidanceText)
    || !/权限、内容或审批拒绝不是能力缺失/.test(rootGuidanceText)
    || !/正常调用沿用宿主模型选择/.test(rootGuidanceText))) {
    problems.push('ROOT_WRITE_CAPABILITY_GUIDANCE_INCOMPLETE');
  }
  return problems;
}

export function validateProductWorkflowDocs(docs: ProductWorkflowDocs): string[] {
  const problems: string[] = [];
  if (!/Designer (?:alone|is the sole role permitted) to persist|Designer.*唯一.*持久化/i.test(docs.authorization)
    || !/spec\/<product>\.state\.json/.test(docs.authorization)
    || !/Orchestrator.*不写仓库|Orchestrator.*does not write repository files/i.test(docs.authorization)) {
    problems.push('AUTHORIZATION_PRODUCT_STATE_OWNER_MISMATCH');
  }
  for (const [field, text] of [['spec README', docs.specReadme], ['implementation doc', docs.implementation]] as const) {
    if (!/spec\/<product>\.state\.json/.test(text) || !/PAUSED/.test(text) || !/BLOCKED/.test(text)
      || !/Verifier/i.test(text) || !/checkpoint|checkpointing/i.test(text)) {
      problems.push(`PRODUCT_WORKFLOW_DOC_INCOMPLETE:${field}`);
    }
  }
  if (!/acceptance IDs/i.test(docs.specReadme) || !/actual local process|real local process/i.test(docs.specReadme)
    || !/does not/i.test(docs.specReadme)) problems.push('SPEC_PRODUCT_MANIFEST_OR_EVIDENCE_GUIDANCE_MISSING');
  return problems;
}

export const CHECKLIST_LAYERS = ['logic', 'save', 'ui', 'doc'] as const;
export const CHECKLIST_STATUSES = ['todo', 'done', 'verified', 'gap'] as const;

export interface ChecklistItem {
  id: string;
  layer: (typeof CHECKLIST_LAYERS)[number];
  source: string;
  given?: string;
  when?: string;
  then: string;
  dependsOn?: string[];
  implementedIn?: string[];
  test?: string;
  status: (typeof CHECKLIST_STATUSES)[number];
  evidence?: string;
  note?: string;
}

export interface Checklist {
  task: string;
  request: string;
  spec: string;
  status: 'Draft' | 'Approved';
  items: ChecklistItem[];
}

const filled = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** Structural checks only; whether behavior is correct is decided by Verifier. */
export function validateChecklist(value: unknown): string[] {
  const problems: string[] = [];
  const list = value as Partial<Checklist> | null;
  if (!list || typeof list !== 'object') return ['CHECKLIST_NOT_OBJECT'];
  for (const key of ['task', 'request', 'spec'] as const) {
    if (!filled(list[key])) problems.push(`CHECKLIST_FIELD_MISSING:${key}`);
  }
  if (list.status !== 'Draft' && list.status !== 'Approved') problems.push('CHECKLIST_STATUS_INVALID');
  if (!Array.isArray(list.items) || list.items.length === 0) return [...problems, 'CHECKLIST_ITEMS_EMPTY'];

  const ids = new Set<string>();
  for (const item of list.items) {
    const id = filled(item?.id) ? item.id : '?';
    if (!/^C-\d+$/.test(id)) problems.push(`ITEM_ID_INVALID:${id}`);
    else if (ids.has(id)) problems.push(`ITEM_ID_DUPLICATE:${id}`);
    ids.add(id);
  }
  for (const item of list.items) {
    const id = item?.id ?? '?';
    if (!CHECKLIST_LAYERS.includes(item.layer)) problems.push(`ITEM_LAYER_INVALID:${id}`);
    if (!filled(item.source)) problems.push(`ITEM_SOURCE_MISSING:${id}`);
    if (!filled(item.then)) problems.push(`ITEM_THEN_MISSING:${id}`);
    if (!CHECKLIST_STATUSES.includes(item.status)) problems.push(`ITEM_STATUS_INVALID:${id}`);
    for (const dependency of item.dependsOn ?? []) {
      if (!ids.has(dependency)) problems.push(`ITEM_DEPENDENCY_UNKNOWN:${id}:${dependency}`);
    }
    if (item.status === 'done' || item.status === 'verified') {
      if (!item.implementedIn?.some(filled)) problems.push(`ITEM_IMPLEMENTATION_MISSING:${id}`);
      if (item.layer !== 'doc' && !filled(item.test)) problems.push(`ITEM_TEST_MISSING:${id}`);
    }
    if (item.status === 'verified' && !filled(item.evidence)) problems.push(`ITEM_EVIDENCE_MISSING:${id}`);
    if (item.status === 'gap' && !filled(item.note)) problems.push(`ITEM_NOTE_MISSING:${id}`);
  }
  return problems;
}

export function isChecklistComplete(list: Checklist): boolean {
  return validateChecklist(list).length === 0 && list.status === 'Approved'
    && list.items.every(item => item.status === 'verified');
}

export function loadRepositoryChecklists(cwd = process.cwd()): Record<string, unknown> {
  const dir = resolve(cwd, 'spec');
  const result: Record<string, unknown> = {};
  for (const name of readdirSync(dir).filter(file => file.endsWith('.checklist.json'))) {
    result[`spec/${name}`] = JSON.parse(readFileSync(resolve(dir, name), 'utf8'));
  }
  return result;
}
