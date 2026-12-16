import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { authorizeOperation, type AccessMode, type AuthorizationDenied, type CanonicalRole } from './authorization';
import { isCapabilityReadyContext, type CapabilityReadyContext } from './capabilityHandshake';

export const MAPPING_FAILURE_MESSAGE = 'model tool mapping failed';
export const LOGICAL_OPERATIONS = ['read_file', 'search_text', 'list_files', 'patch_file', 'create_file', 'run_command', 'delegate_agent'] as const;
export type LogicalOperation = typeof LOGICAL_OPERATIONS[number];
export type ToolName = 'view' | 'rg' | 'glob' | 'apply_patch' | 'execute' | 'agent';
export type MappingRow = Readonly<{ canonicalModel: string; alias: string; operation: LogicalOperation; tool: ToolName | 'unavailable' }>;
const MAPPING_FILE = '.github/model-tool-mapping.md';
const TOOLS = new Set<string>(['view', 'rg', 'glob', 'apply_patch', 'execute', 'agent', 'unavailable']);

function readMappingMarkdown(): string { return readFileSync(resolve(process.cwd(), MAPPING_FILE), 'utf8'); }

export function loadModelToolMappings(markdown = readMappingMarkdown()): readonly MappingRow[] {
  if (!/^`?schemaVersion:\s*1`?\s*$/m.test(markdown)) throw new Error('unsupported mapping schema');
  const table = markdown.match(/\| canonicalModel \| alias \| operation \| tool \|[\s\S]*?(?=\n\n|$)/i)?.[0];
  if (!table) throw new Error('mapping table missing');
  const rows = table.split(/\r?\n/).slice(2).filter(line => line.trim().startsWith('|')).map(line => {
    const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
    if (cells.length !== 4) throw new Error('invalid mapping row');
    const [canonicalModel, alias, operation, tool] = cells;
    if (!canonicalModel || !alias || !LOGICAL_OPERATIONS.includes(operation as LogicalOperation) || !TOOLS.has(tool)) {
      throw new Error('unknown mapping value');
    }
    if (operation === 'delegate_agent' && tool !== 'agent' && tool !== 'unavailable') {
      throw new Error('delegation requires a registered agent tool');
    }
    return { canonicalModel, alias, operation: operation as LogicalOperation, tool: tool as ToolName | 'unavailable' };
  });
  if (!rows.length) throw new Error('empty mapping');
  const keys = rows.map(row => `${row.canonicalModel}\u0000${row.alias}\u0000${row.operation}`);
  if (new Set(keys).size !== keys.length) throw new Error('duplicate or conflicting mapping');
  const aliases = new Map<string, string>();
  for (const row of rows) {
    const previousModel = aliases.get(row.alias);
    if (previousModel && previousModel !== row.canonicalModel) throw new Error('conflicting alias mapping');
    aliases.set(row.alias, row.canonicalModel);
  }
  const modelOperationTools = new Map<string, Set<string>>();
  for (const row of rows) {
    const key = `${row.canonicalModel}\u0000${row.operation}`;
    const tools = modelOperationTools.get(key) ?? new Set<string>();
    tools.add(row.tool);
    modelOperationTools.set(key, tools);
  }
  if ([...modelOperationTools.values()].some(tools => tools.size > 1)) throw new Error('conflicting tool mapping');
  return rows;
}

export type MappingFailure = Readonly<{ code: 'MODEL_TOOL_MAPPING_FAILED'; message: typeof MAPPING_FAILURE_MESSAGE; role: string; operation: string; model: string; path: string; availableMappings: readonly string[] }>;
export type RegisteredTools = Readonly<Record<string, ((input: unknown) => unknown) | undefined>>;
export type AgentRequest = Readonly<{ role: string; operation: string; model: string; path: string; mode: AccessMode; targetRole?: string; input?: unknown }>;
let resolverCalls = 0;
type CapabilityFingerprintState = { ids: WeakMap<Function, number>; nextId: number };
const capabilityFingerprintState = ((globalThis as unknown as Record<symbol, CapabilityFingerprintState>)[Symbol.for('sanguo.agent.capability-fingerprint')]
  ??= { ids: new WeakMap<Function, number>(), nextId: 1 });
function capabilityFingerprint(tools: RegisteredTools): string {
  return Object.keys(tools).sort().map(name => {
    const capability = tools[name];
    const availability = typeof capability === 'function' ? 'available' : 'unavailable';
    const id = typeof capability === 'function'
      ? (() => {
        const existing = capabilityFingerprintState.ids.get(capability);
        if (existing !== undefined) return existing;
        const created = capabilityFingerprintState.nextId++;
        capabilityFingerprintState.ids.set(capability, created);
        return created;
      })()
      : '';
    return `${name}:${availability}:${id}`;
  }).join('|');
}
export function resetMappingResolverInstrumentation(): void { resolverCalls = 0; }
export function mappingResolverCallCount(): number { return resolverCalls; }

function failure(request: AgentRequest, path: string, mappings: readonly MappingRow[]): MappingFailure {
  return { code: 'MODEL_TOOL_MAPPING_FAILED', message: MAPPING_FAILURE_MESSAGE, role: request.role, operation: request.operation, model: request.model, path,
    availableMappings: mappings.map(row => `${row.alias}:${row.operation}->${row.tool}`) };
}
function configuredMappings(): readonly MappingRow[] { return loadModelToolMappings(); }
export function availableMappingNames(): readonly string[] { return configuredMappings().map(row => `${row.alias}:${row.operation}->${row.tool}`); }
export function resolveModel(model: string): string | undefined {
  const rows = configuredMappings().filter(row => row.alias === model);
  const models = new Set(rows.map(row => row.canonicalModel));
  return models.size === 1 ? [...models][0] : undefined;
}
export function resolveMapping(model: string, operation: string, markdown?: string): MappingRow | undefined {
  resolverCalls++;
  const rows = loadModelToolMappings(markdown);
  const canonical = rows.filter(row => row.alias === model).map(row => row.canonicalModel);
  if (new Set(canonical).size !== 1 || !LOGICAL_OPERATIONS.includes(operation as LogicalOperation)) return undefined;
  const matches = rows.filter(row => row.alias === model && row.operation === operation && row.tool !== 'unavailable');
  return matches.length === 1 ? matches[0] : undefined;
}

export function executeAgentRequest(request: AgentRequest, tools: RegisteredTools, readyContext?: CapabilityReadyContext):
  { ok: true; tool: string; result: unknown; role: CanonicalRole; path: string } | { ok: false; error: AuthorizationDenied | MappingFailure } {
  const authorized = authorizeOperation(request.role, request.path, request.operation, request.mode,
    undefined, process.cwd(), request.targetRole);
  if (!authorized.ok) {
    return { ok: false, error: { ...authorized.error, model: request.model } };
  }
  let mappings: readonly MappingRow[];
  try { mappings = configuredMappings(); } catch { return { ok: false, error: failure(request, authorized.path, []) }; }
  if (!isCapabilityReadyContext(readyContext)
    || readyContext.role !== authorized.role
    || readyContext.model !== request.model
    || readyContext.path !== authorized.path
    || !readyContext.operations.includes(request.operation)
    || readyContext.registry !== tools
    || (request.operation === 'delegate_agent' && readyContext.targetRole !== request.targetRole)
    || readyContext.mappingFingerprint !== JSON.stringify(mappings)
    || readyContext.toolFingerprint !== capabilityFingerprint(tools)) {
    return { ok: false, error: failure(request, authorized.path, mappings) };
  }
  const mapping = resolveMapping(request.model, request.operation);
  const tool = mapping && tools[mapping.tool];
  if (!mapping || typeof tool !== 'function') return { ok: false, error: failure(request, authorized.path, mappings) };
  const input = request.operation === 'delegate_agent'
    ? { targetRole: request.targetRole, packet: request.input }
    : request.input;
  return { ok: true, tool: mapping.tool, result: tool(input), role: authorized.role, path: authorized.path };
}
