import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/05_diplomacy.md', root);
const outputPath = new URL('src/simulation/generated/diplomacyParams.ts', root);
const canonicalNewline = '\r\n';

// 21.10 切片 B / 大规格 §4：只覆盖 Six-proposal + 四项即时外交动作实际消费的规则数值。
// 权威来源必须为 docs/rules/05_diplomacy.md 末尾的唯一机器可读表；不得用代码常量回退。
export const diplomacyParameterKeys = [
  'proposalDays', 'responseDay', 'favorMax', 'favorMin',
  'giftCostGold', 'giftFavorDelta', 'giftProtectionDays', 'giftCooldownDays',
  'submissionMaxCities', 'submissionFavorThreshold', 'submissionForceDivisor',
  'submissionRejectFavorDelta', 'submissionCooldownDays', 'mergedPersonLoyalty',
  'aidFavorThreshold', 'aidGoldRatePercent', 'aidGoldCap', 'aidFoodRatePercent', 'aidFoodCap',
  'aidRejectFavorDelta', 'aidCooldownDays', 'truceDays',
  'breakFavorDelta', 'breakReputationDelta', 'breakCooldownDays'
] as const;

export type DiplomacyParameterKey = typeof diplomacyParameterKeys[number];
export type DiplomacyParameters = Readonly<Record<DiplomacyParameterKey, number>>;

const nonPositiveKeys: ReadonlySet<string> = new Set([
  'submissionRejectFavorDelta', 'aidRejectFavorDelta', 'breakFavorDelta', 'breakReputationDelta'
]);
const zeroKeys: ReadonlySet<string> = new Set(['favorMin']);

export function parseDiplomacyParameters(markdown: string): DiplomacyParameters {
  const start = '<!-- diplomacy-parameters:start -->';
  const end = '<!-- diplomacy-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('diplomacy parameter table markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const rows = section.split(/\r?\n/).filter((line) => /^\|\s*[a-zA-Z]+\s*\|/.test(line));
  if (rows.length === 0) throw new Error('diplomacy parameter table is empty');
  const found = new Map<string, number>();
  for (const line of rows) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 3) throw new Error(`invalid diplomacy parameter row: ${line}`);
    const [parameter, evidence, rawValue] = columns;
    if (!(diplomacyParameterKeys as readonly string[]).includes(parameter!)) {
      throw new Error(`unknown diplomacy parameter: ${parameter}`);
    }
    const status = evidence!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
    if (!status || !status[2]!.trim() || !status[3]!.trim()) {
      throw new Error(`invalid parameter status/source/evidence: ${parameter}`);
    }
    if (status[1] !== '已确认') throw new Error(`parameter is not rule-confirmed: ${parameter}`);
    if (!/^-?(0|[1-9]\d*)$/.test(rawValue!)) throw new Error(`invalid integer parameter: ${parameter}`);
    const value = Number(rawValue);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe integer parameter: ${parameter}`);
    if (found.has(parameter!)) throw new Error(`duplicate parameter: ${parameter}`);
    found.set(parameter!, value);
  }
  for (const key of diplomacyParameterKeys) {
    if (!found.has(key)) throw new Error(`missing parameter: ${key}`);
    const value = found.get(key)!;
    if (zeroKeys.has(key)) {
      if (value !== 0) throw new Error(`parameter must be zero: ${key}`);
    } else if (nonPositiveKeys.has(key)) {
      if (value > 0) throw new Error(`parameter must be non-positive: ${key}`);
    } else if (value <= 0) {
      throw new Error(`parameter must be positive: ${key}`);
    }
  }
  const cooldowns = ['giftCooldownDays', 'submissionCooldownDays', 'aidCooldownDays', 'breakCooldownDays'] as const;
  if (new Set(cooldowns.map((key) => found.get(key))).size !== 1) {
    throw new Error('conflicting shared parameter: cooldownDays');
  }
  return Object.fromEntries(diplomacyParameterKeys.map((key) => [key, found.get(key)!])) as DiplomacyParameters;
}

export function renderDiplomacyModule(parameters: DiplomacyParameters): string {
  const typeBody = diplomacyParameterKeys.map((key) => `${key}: number`).join('; ');
  return [
    '// Generated from docs/rules/05_diplomacy.md; do not edit by hand.',
    `export type DiplomacyParameters = Readonly<{ ${typeBody} }>;`,
    '',
    `export const diplomacyParams: DiplomacyParameters = ${JSON.stringify(parameters, null, 2).replace(/\n/g, canonicalNewline)};`,
  ].join(canonicalNewline) + canonicalNewline;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  const parameters = parseDiplomacyParameters(source);
  writeFileSync(outputPath, Buffer.from(renderDiplomacyModule(parameters), 'utf8'));
}
