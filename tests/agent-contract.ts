import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const ROOT_CONTRACT_PATH = '.github/copilot-instructions.md';

export const ROLE_PATHS = {
  Orchestrator: '.github/agents/orchestrator.agent.md',
  Designer: '.github/agents/designer.agent.md',
  Developer: '.github/agents/developer.agent.md',
  Verifier: '.github/agents/verifier.agent.md'
} as const;

export type WorkflowFilePath = typeof ROOT_CONTRACT_PATH | (typeof ROLE_PATHS)[keyof typeof ROLE_PATHS];
export type ContractFiles = Readonly<Partial<Record<WorkflowFilePath, string>>>;

const ROLE_NAMES = Object.keys(ROLE_PATHS);

const ROLE_RULES: Readonly<Record<string, { canEdit: unknown; required: readonly string[]; forbidden: readonly string[] }>> = {
  Orchestrator: { canEdit: false, required: ['agent'], forbidden: ['edit'] },
  Designer: { canEdit: 'spec-only', required: ['edit'], forbidden: ['execute', 'agent'] },
  Developer: { canEdit: 'checklist-scope', required: ['edit', 'execute'], forbidden: ['agent'] },
  Verifier: { canEdit: 'checklist-verification-only', required: ['execute'], forbidden: ['agent'] }
};

const ROOT_FIELDS: Readonly<Record<string, unknown>> = {
  kind: 'root',
  roles: ROLE_NAMES,
  coreChain: ['Orchestrator', 'Designer', 'Developer', 'Verifier', 'Orchestrator'],
  rulesAuthority: 'docs/rules/',
  completion: 'all-checklist-items-verified'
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

function frontmatterOf(text: string): { name?: string; tools: string[] } | undefined {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return undefined;
  const name = match[1].match(/^name:\s*(.*?)\s*$/m)?.[1];
  const tools = (match[1].match(/^tools:\s*\[([^\]]*)\]/m)?.[1] ?? '')
    .split(',').map(tool => tool.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  return { name, tools };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Returns one diagnostic string per inconsistency; empty means the workflow files agree. */
export function validateWorkflowContract(files: ContractFiles): string[] {
  const problems: string[] = [];
  const rootText = files[ROOT_CONTRACT_PATH];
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
    for (const tool of rules.required) {
      if (!frontmatter?.tools.includes(tool)) problems.push(`TOOL_REQUIRED:${role}:${tool}`);
    }
    for (const tool of rules.forbidden) {
      if (frontmatter?.tools.includes(tool)) problems.push(`TOOL_FORBIDDEN:${role}:${tool}`);
    }
    const contract = contractOf(text);
    if (contract?.role !== role) problems.push(`ROLE_CONTRACT_MISMATCH:${role}`);
    if (!same(contract?.canEdit, rules.canEdit)) problems.push(`CAN_EDIT_MISMATCH:${role}`);
  }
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
