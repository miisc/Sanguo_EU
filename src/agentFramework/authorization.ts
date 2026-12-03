import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type CanonicalRole = 'Orchestrator' | 'Designer' | 'Developer' | 'Verifier';
export type InputRole = CanonicalRole | 'Reviewer';
export type AccessMode = 'read' | 'write';
export type AuthorizationRule = Readonly<{ role: CanonicalRole; pathPrefix: string; read: boolean; write: boolean }>;
export const CANONICAL_ROLES: readonly CanonicalRole[] = ['Orchestrator', 'Designer', 'Developer', 'Verifier'];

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
    if (!CANONICAL_ROLES.includes(role as CanonicalRole) || (!pathPrefix.endsWith('/') && pathPrefix !== '*')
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
  if (!path || path.includes('\0')) return undefined;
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
    && (rule.pathPrefix === '*' || path.startsWith(rule.pathPrefix))
    && rule[mode]);
  return permitted
    ? { ok: true, role, path }
    : { ok: false, error: { code: 'AUTHORIZATION_DENIED', message: 'authorization denied', role: roleInput, operation, path } };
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
