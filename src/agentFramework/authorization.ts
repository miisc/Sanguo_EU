import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export type CanonicalRole = 'Orchestrator' | 'Discovery' | 'DiscoveryReviewer' | 'Designer' | 'Developer' | 'Verifier';
export type InputRole = CanonicalRole | 'Reviewer';
export type AccessMode = 'read' | 'write';
export type AuthorizationRule = Readonly<{ role: CanonicalRole; pathPrefix: string; read: boolean; write: boolean }>;
export const CANONICAL_ROLES: readonly CanonicalRole[] = ['Orchestrator', 'Discovery', 'DiscoveryReviewer', 'Designer', 'Developer', 'Verifier'];

const AUTHORIZATION_FILE = '.github/authorization-scope.md';

function readAuthorizationMarkdown(): string {
  return readFileSync(resolve(process.cwd(), AUTHORIZATION_FILE), 'utf8');
}

export function loadAuthorizationRules(markdown = readAuthorizationMarkdown()): readonly AuthorizationRule[] {
  const table = markdown.match(/\| role \| pathPrefix \| read \| write \|[\s\S]*?(?=\n\n|$)/i)?.[0];
  if (!table) throw new Error('authorization scope table missing');
  const rows = table.split(/\r?\n/).slice(2).filter(line => line.trim().startsWith('|'));
  const parsed = rows.map(line => {
    const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
    if (cells.length !== 4) throw new Error('invalid authorization scope row');
    const [role, pathPrefix, read, write] = cells;
    const scopedPath = pathPrefix === '*' ? undefined : pathPrefix.endsWith('/') ? pathPrefix.slice(0, -1) : pathPrefix;
    const validScopedPath = scopedPath !== undefined && scopedPath.length > 0
      && !scopedPath.includes('\\')
      && scopedPath.split('/').every(part => part.length > 0 && part !== '.' && part !== '..');
    if (!CANONICAL_ROLES.includes(role as CanonicalRole) || (pathPrefix !== '*' && !validScopedPath)
      || !['true', 'false'].includes(read) || !['true', 'false'].includes(write)) {
      throw new Error('invalid authorization scope value');
    }
    return { role: role as CanonicalRole, pathPrefix, read: read === 'true', write: write === 'true' };
  });
  if (!parsed.length || parsed.some((row, i) => parsed.findIndex(other => JSON.stringify(other) === JSON.stringify(row)) !== i)) {
    throw new Error('duplicate authorization scope row');
  }
  return parsed;
}

export type AuthorizationDenied = Readonly<{ code: 'AUTHORIZATION_DENIED'; message: string; role: string; operation: string; model?: string; path: string; availableMappings?: readonly string[] }>;

export function normalizeRole(role: string): CanonicalRole | undefined {
  if (role === 'Reviewer') return 'Verifier';
  return CANONICAL_ROLES.includes(role as CanonicalRole) ? role as CanonicalRole : undefined;
}

export function normalizeRepositoryPath(path: string): string | undefined {
  if (!path || /[\x00-\x1f:*?"<>|]/.test(path)) return undefined;
  const value = path.replaceAll('\\', '/');
  if (value.startsWith('/') || /^[A-Za-z]:\//.test(value)) return undefined;
  const parts = value.split('/');
  if (parts.some(part => part === '..' || part === '.' || part === '')) return undefined;
  return parts.join('/') || undefined;
}

export function authorizePath(roleInput: string, pathInput: string, mode: AccessMode, operation = '', markdown?: string):
  { ok: true; role: CanonicalRole; path: string } | { ok: false; error: AuthorizationDenied } {
  const role = normalizeRole(roleInput);
  const path = normalizeRepositoryPath(pathInput);
  if (!role || !path) {
    return { ok: false, error: { code: 'AUTHORIZATION_DENIED', message: 'authorization denied', role: roleInput, operation, path: path ?? pathInput } };
  }
  let rules: readonly AuthorizationRule[];
  try { rules = loadAuthorizationRules(markdown); } catch {
    return { ok: false, error: { code: 'AUTHORIZATION_DENIED', message: 'authorization denied', role: roleInput, operation, path } };
  }
  const permitted = rules.some(rule => rule.role === role
    && (rule.pathPrefix === '*' || (rule.pathPrefix.endsWith('/') ? path.startsWith(rule.pathPrefix) : path === rule.pathPrefix))
    && rule[mode]);
  return permitted
    ? { ok: true, role, path }
    : { ok: false, error: { code: 'AUTHORIZATION_DENIED', message: 'authorization denied', role: roleInput, operation, path } };
}

function operationMode(role: CanonicalRole | undefined, operation: string): AccessMode | undefined {
  if (operation === 'delegate_agent') return 'read';
  if (operation === 'read_file' || operation === 'search_text' || operation === 'list_files') return 'read';
  if (operation === 'patch_file' || operation === 'create_file') return 'write';
  if (operation === 'run_command') return role === 'Verifier' ? 'read' : 'write';
  return undefined;
}

function isExistingRegularChecklistFile(path: string, repositoryRoot: string): boolean {
  if (!/^spec\/[^/]+\.checklist\.json$/.test(path)) return false;
  try {
    const root = realpathSync(repositoryRoot);
    let target = root;
    const parts = path.split('/');
    for (const [index, part] of parts.entries()) {
      target = resolve(target, part);
      const info = lstatSync(target);
      if (info.isSymbolicLink()) return false;
      if (index < parts.length - 1 && !info.isDirectory()) return false;
      if (index === parts.length - 1 && !info.isFile()) return false;
    }
    const actual = realpathSync(target);
    const fromRoot = relative(root, actual);
    return fromRoot !== '' && fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot);
  } catch {
    return false;
  }
}

export function authorizeOperation(
  roleInput: string,
  pathInput: string,
  operation: string,
  requestedMode?: AccessMode,
  markdown?: string,
  repositoryRoot = process.cwd(),
  targetRole?: string,
): { ok: true; role: CanonicalRole; path: string } | { ok: false; error: AuthorizationDenied } {
  const role = normalizeRole(roleInput);
  const requiredMode = operationMode(role, operation);
  const path = normalizeRepositoryPath(pathInput);
  const deny = (): { ok: false; error: AuthorizationDenied } => ({
    ok: false,
    error: { code: 'AUTHORIZATION_DENIED', message: 'authorization denied', role: roleInput, operation, path: path ?? pathInput },
  });
  if (role === 'DiscoveryReviewer'
    && !['read_file', 'search_text', 'list_files'].includes(operation)) return deny();
  if (operation === 'delegate_agent'
    ? role !== 'Discovery' || targetRole !== 'DiscoveryReviewer'
    : targetRole !== undefined) return deny();
  // Preserve the prior mapping-failure path for other roles' unknown operations.
  if (!requiredMode) return authorizePath(roleInput, pathInput, requestedMode ?? 'read', operation, markdown);
  if (!role || !path || (requestedMode !== undefined && requestedMode !== requiredMode)) return deny();
  if (role === 'Verifier' && operation === 'create_file') return deny();
  const authorized = authorizePath(roleInput, path, requiredMode, operation, markdown);
  if (!authorized.ok) return authorized;
  if (role === 'Verifier' && operation === 'patch_file' && !isExistingRegularChecklistFile(path, repositoryRoot)) return deny();
  return authorized;
}

export function roleCanAccessMode(roleInput: string, mode: AccessMode): boolean {
  const role = normalizeRole(roleInput);
  if (!role) return false;
  try {
    return loadAuthorizationRules().some(rule => rule.role === role && rule[mode]);
  } catch {
    return false;
  }
}
