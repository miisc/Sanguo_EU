import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/10_identity.md', root);
const outputPath = new URL('src/simulation/generated/identityActionParams.ts', root);
const keys = {
  visit: ['cooldownDays', 'favorBase', 'charismaDivisor', 'trustDelta', 'relationInitial', 'relationFloor', 'relationCap'],
  recruit: ['favorThreshold', 'reputationMargin', 'successLoyalty', 'successReputationDelta', 'failureFavorDelta', 'cooldownDays'],
  gift: ['costGold', 'favorDelta', 'cooldownDays', 'relationCap']
} as const;

export type IdentityActionParameters = Readonly<{
  visit: Readonly<Record<(typeof keys.visit)[number], number>>;
  recruit: Readonly<Record<(typeof keys.recruit)[number], number>>;
  gift: Readonly<Record<(typeof keys.gift)[number], number>>;
}>;

const requiredStatus = /^\[状态: 推断\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/;
const approvedSource = '参照游戏';
const positiveKeys = new Set([
  'visit.cooldownDays', 'visit.favorBase', 'visit.charismaDivisor', 'visit.trustDelta',
  'visit.relationInitial', 'visit.relationCap', 'recruit.favorThreshold', 'recruit.reputationMargin',
  'recruit.successLoyalty', 'recruit.cooldownDays', 'gift.costGold', 'gift.favorDelta',
  'gift.cooldownDays', 'gift.relationCap'
]);

export function parseIdentityActionParameters(markdown: string): IdentityActionParameters {
  const start = '<!-- identity-action-parameters:start -->';
  const end = '<!-- identity-action-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('identity action parameter table markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const rows = section.split(/\r?\n/).filter((line) => /^\|\s*(visit|recruit|gift)\s*\|/.test(line));
  if (rows.length === 0) throw new Error('identity action parameter table is empty');
  const found = new Map<string, number>();
  for (const line of rows) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 4) throw new Error(`invalid identity action parameter row: ${line}`);
    const [action, parameter, evidence, rawValue] = columns;
    const actionKeys = keys[action as keyof typeof keys] as readonly string[] | undefined;
    if (!actionKeys?.includes(parameter!)) throw new Error(`unknown identity action parameter: ${action}.${parameter}`);
    const key = `${action}.${parameter}`;
    const status = evidence!.match(requiredStatus);
    if (!status || !status[1]!.trim() || !status[2]!.trim()) {
      throw new Error(`invalid or unavailable parameter status/source/evidence: ${key}`);
    }
    if (status[1] !== approvedSource || !status[2]!.includes('三国志13')
      || !status[2]!.includes('沿用本规则既有推断参数')) {
      throw new Error(`unsupported identity action parameter provenance/source conflict: ${key}`);
    }
    if (!/^-?(0|[1-9]\d*)$/.test(rawValue!)) throw new Error(`invalid integer parameter: ${key}`);
    const value = Number(rawValue);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe integer parameter: ${key}`);
    if (found.has(key)) throw new Error(`duplicate identity action parameter: ${key}`);
    found.set(key, value);
  }
  for (const [action, parameters] of Object.entries(keys)) {
    for (const parameter of parameters) {
      const key = `${action}.${parameter}`;
      if (!found.has(key)) throw new Error(`missing identity action parameter: ${key}`);
      const value = found.get(key)!;
      if (positiveKeys.has(key) && value <= 0) throw new Error(`parameter must be positive: ${key}`);
    }
  }
  if (found.get('visit.relationFloor')! !== 0
    || found.get('visit.relationInitial')! > found.get('visit.relationCap')!
    || found.get('gift.relationCap')! !== found.get('visit.relationCap')) {
    throw new Error('conflicting identity relation parameter: relationCap');
  }
  if (found.get('recruit.failureFavorDelta')! >= 0) throw new Error('failure favor delta must be negative');
  const cooldowns = ['visit.cooldownDays', 'recruit.cooldownDays', 'gift.cooldownDays'] as const;
  if (new Set(cooldowns.map((key) => found.get(key))).size !== 1) {
    throw new Error('conflicting shared identity action parameter: cooldownDays');
  }
  return {
    visit: Object.fromEntries(keys.visit.map((key) => [key, found.get(`visit.${key}`)!])) as IdentityActionParameters['visit'],
    recruit: Object.fromEntries(keys.recruit.map((key) => [key, found.get(`recruit.${key}`)!])) as IdentityActionParameters['recruit'],
    gift: Object.fromEntries(keys.gift.map((key) => [key, found.get(`gift.${key}`)!])) as IdentityActionParameters['gift']
  };
}

export function renderIdentityActionParameterModule(parameters: IdentityActionParameters): string {
  return [
    '// Generated from docs/rules/10_identity.md; do not edit by hand.',
    `export type IdentityActionParameters = Readonly<{
  visit: Readonly<{ ${keys.visit.map((key) => `${key}: number`).join('; ')} }>;
  recruit: Readonly<{ ${keys.recruit.map((key) => `${key}: number`).join('; ')} }>;
  gift: Readonly<{ ${keys.gift.map((key) => `${key}: number`).join('; ')} }>;
}>;`,
    '',
    `export const identityActionParams: IdentityActionParameters = ${JSON.stringify(parameters, null, 2)};`,
    ''
  ].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  const parameters = parseIdentityActionParameters(source);
  writeFileSync(outputPath, renderIdentityActionParameterModule(parameters), 'utf8');
}
