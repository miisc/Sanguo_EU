import { CANONICAL_ROLES, authorizeOperation, normalizeRepositoryPath, normalizeRole, type CanonicalRole } from './authorization';
import { loadModelToolMappings, type MappingFailure, type RegisteredTools } from './modelToolMapping';

const READY_CONTEXT_TOKEN = Symbol('capability-ready-context');
const readyContexts = new WeakSet<object>();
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
export type CapabilityReadyContext = Readonly<{
  role: CanonicalRole;
  model: string;
  path: string;
  operations: readonly string[];
  toolFingerprint: string;
  registry: RegisteredTools;
  targetRole?: string;
  mappingFingerprint: string;
  [READY_CONTEXT_TOKEN]: symbol;
}>;
export type CapabilityHandshake = Readonly<{ ready: boolean; model: string; operations: readonly string[]; tools: readonly string[]; roles: readonly string[]; readyContext?: CapabilityReadyContext; error?: MappingFailure }>;

export function performCapabilityHandshake(
  model: string,
  tools: RegisteredTools,
  roleInput: string = 'Orchestrator',
  targetPath = '.github/model-tool-mapping.md',
  authorizationMarkdown?: string,
  targetRole?: string,
): CapabilityHandshake {
  const role = normalizeRole(roleInput);
  const path = normalizeRepositoryPath(targetPath) ?? targetPath;
  let rows;
  try { rows = loadModelToolMappings(); } catch {
    return failed(model, roleInput, [], [], [], path);
  }
  if (targetRole !== undefined
    && !authorizeOperation(roleInput, targetPath, 'delegate_agent', 'read', authorizationMarkdown, process.cwd(), targetRole).ok) {
    return failed(model, roleInput, [], [], [], path);
  }
  const operations = rows
    .filter(row => row.alias === model)
    .filter(row => authorizeOperation(roleInput, targetPath, row.operation, undefined, authorizationMarkdown,
      process.cwd(), row.operation === 'delegate_agent' ? targetRole : undefined).ok)
    .map(row => row.operation)
    .filter((operation, index, all) => all.indexOf(operation) === index);
  const mappings = operations.map(operation => rows.find(row => row.alias === model && row.operation === operation && row.tool !== 'unavailable'));
  const toolNames = mappings.filter(Boolean).map(row => row!.tool);
  const roleReady = !!role && operations.length > 0
    && (targetRole === undefined || operations.includes('delegate_agent'));
  const ready = roleReady && mappings.length === operations.length && mappings.every(Boolean)
    && toolNames.every(tool => typeof tools[tool!] === 'function');
  if (ready && role) {
    const context = Object.freeze({
      role,
      model,
      path,
      operations: Object.freeze([...operations]),
      toolFingerprint: capabilityFingerprint(tools),
      registry: tools,
      targetRole,
      mappingFingerprint: JSON.stringify(rows),
      [READY_CONTEXT_TOKEN]: READY_CONTEXT_TOKEN,
    }) as CapabilityReadyContext;
    readyContexts.add(context);
    return { ready: true, model, operations, tools: toolNames as string[], roles: [...CANONICAL_ROLES], readyContext: context };
  }
  return failed(model, roleInput, operations, toolNames as string[], rows.map(row => `${row.alias}:${row.operation}->${row.tool}`), path);
}

function failed(model: string, role: string, operations: readonly string[], tools: readonly string[], availableMappings: readonly string[] = [], path = '.github/model-tool-mapping.md'): CapabilityHandshake {
  return { ready: false, model, operations, tools, roles: [...CANONICAL_ROLES],
    error: { code: 'MODEL_TOOL_MAPPING_FAILED', message: 'model tool mapping failed', role, operation: 'handshake', model,
      path, availableMappings } };
}

export function isCapabilityReadyContext(value: unknown): value is CapabilityReadyContext {
      return typeof value === 'object' && value !== null && readyContexts.has(value);
}
