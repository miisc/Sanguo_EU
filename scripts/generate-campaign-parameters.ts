import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const outputPath = new URL('src/simulation/generated/campaignParameters.ts', root);
const newline = '\n';

export const campaignParameterKeys = [
  'simultaneousBase',
  'citiesPerAdditionalCampaign',
  'factionFoodSafetyNumerator',
  'factionFoodSafetyDenominator',
  'minimumOriginReservePercent',
  'npcMinimumDepartureMorale',
  'winterMonths',
  'marchMultiplierNumerator',
  'marchMultiplierDenominator',
  'carriedSiegeDays',
  'foodMultiplierNumerator',
  'foodMultiplierDenominator',
  'decisionSiegeDay',
  'playerLowMoraleThreshold',
  'playerLossThresholdPercent',
  'npcStrengthWithdrawalPercent',
  'npcMoraleWithdrawalThreshold',
  'npcConsecutiveSetbacks',
  'fatiguePerCommittedLaunch',
  'fatigueMaximum',
  'fatigueRecoveryIntervalDays',
  'fatigueRecoveryAmount',
  'fatigueDepartureMoraleFloor'
] as const;

export type CampaignParameterKey = typeof campaignParameterKeys[number];
export type CampaignParameters = Readonly<{
  [K in CampaignParameterKey]: K extends 'winterMonths' ? readonly number[] : number
}> & Readonly<{ status: 'inferred' }>;

export type CampaignParameterSources = Readonly<{
  mapRules: string;
  economyRules: string;
  militaryRules: string;
  npcRules: string;
}>;

const sourceTables = [
  { field: 'npcRules', marker: 'campaign-pacing-parameters', keys: [
    'simultaneousBase', 'citiesPerAdditionalCampaign', 'factionFoodSafetyNumerator',
    'factionFoodSafetyDenominator', 'minimumOriginReservePercent', 'npcMinimumDepartureMorale'
  ] },
  { field: 'mapRules', marker: 'campaign-winter-parameters', keys: [
    'winterMonths', 'marchMultiplierNumerator', 'marchMultiplierDenominator'
  ] },
  { field: 'economyRules', marker: 'campaign-food-parameters', keys: [
    'carriedSiegeDays', 'foodMultiplierNumerator', 'foodMultiplierDenominator'
  ] },
  { field: 'militaryRules', marker: 'campaign-siege-decision-parameters', keys: [
    'decisionSiegeDay', 'playerLowMoraleThreshold', 'playerLossThresholdPercent',
    'npcStrengthWithdrawalPercent', 'npcMoraleWithdrawalThreshold', 'npcConsecutiveSetbacks'
  ] },
  { field: 'militaryRules', marker: 'campaign-fatigue-parameters', keys: [
    'fatiguePerCommittedLaunch', 'fatigueMaximum', 'fatigueRecoveryIntervalDays',
    'fatigueRecoveryAmount', 'fatigueDepartureMoraleFloor'
  ] }
] as const;

function extractTable(markdown: string, marker: string): string {
  const start = `<!-- ${marker}:start -->`;
  const end = `<!-- ${marker}:end -->`;
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error(`${marker} parameter markers are missing or duplicated`);
  }
  const startIndex = markdown.indexOf(start) + start.length;
  const endIndex = markdown.indexOf(end);
  if (endIndex <= startIndex) throw new Error(`${marker} parameter markers are out of order`);
  return markdown.slice(startIndex, endIndex);
}

function parseValue(key: string, rawValue: string): number | readonly number[] {
  if (key === 'winterMonths') {
    if (!/^(0|[1-9]\d*)(,(0|[1-9]\d*))*$/.test(rawValue)) {
      throw new Error(`invalid integer list parameter: ${key}`);
    }
    const values = rawValue.split(',').map(Number);
    if (values.some((value) => !Number.isSafeInteger(value) || value < 1 || value > 12)
      || new Set(values).size !== values.length
      || values.some((value, index) => index > 0 && values[index - 1]! >= value)) {
      throw new Error(`invalid or unordered month values: ${key}`);
    }
    return values;
  }
  if (!/^(0|[1-9]\d*)$/.test(rawValue)) throw new Error(`invalid integer parameter: ${key}`);
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`parameter must be a positive safe integer: ${key}`);
  return value;
}

export function parseCampaignParameters(sources: CampaignParameterSources): CampaignParameters {
  const found = new Map<string, number | readonly number[]>();
  for (const table of sourceTables) {
    const section = extractTable(sources[table.field], table.marker);
    const rows = section.split(/\r?\n/).filter((line) => /^\|\s*[A-Za-z][A-Za-z0-9]*\s*\|/.test(line));
    const expectedKeys = new Set<string>(table.keys);
    for (const line of rows) {
      const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
      if (columns.length !== 3) throw new Error(`invalid ${table.marker} parameter row`);
      const [key, provenance, rawValue] = columns;
      if (!expectedKeys.has(key!)) throw new Error(`unexpected parameter ${key} in ${table.marker}`);
      if (found.has(key!)) throw new Error(`duplicate parameter source: ${key}`);
      const metadata = provenance!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
      if (!metadata || !metadata[2]!.trim() || !metadata[3]!.trim()) {
        throw new Error(`malformed source/provenance metadata: ${key}`);
      }
      if (metadata[1] !== '推断') throw new Error(`campaign parameter must retain inferred status: ${key}`);
      found.set(key!, parseValue(key!, rawValue!));
    }
    for (const key of table.keys) {
      if (!found.has(key)) throw new Error(`missing parameter: ${key}`);
    }
  }
  for (const key of campaignParameterKeys) {
    if (!found.has(key)) throw new Error(`missing parameter: ${key}`);
  }
  if (found.size !== campaignParameterKeys.length) throw new Error('conflicting campaign parameter source set');

  const value = (key: Exclude<CampaignParameterKey, 'winterMonths'>) => found.get(key) as number;
  if (value('decisionSiegeDay') !== value('carriedSiegeDays')) {
    throw new Error('conflicting shared parameter source: siege decision and carried-food days');
  }
  if (value('marchMultiplierNumerator') * value('foodMultiplierDenominator')
    !== value('foodMultiplierNumerator') * value('marchMultiplierDenominator')) {
    throw new Error('conflicting seasonal multiplier sources');
  }
  if (value('minimumOriginReservePercent') >= 100
    || value('playerLossThresholdPercent') >= 100
    || value('npcStrengthWithdrawalPercent') >= 100
    || value('npcMinimumDepartureMorale') < value('fatigueDepartureMoraleFloor')
    || value('fatigueMaximum') < value('fatiguePerCommittedLaunch')) {
    throw new Error('campaign parameters violate their cross-field bounds');
  }

  return {
    ...Object.fromEntries(campaignParameterKeys.map((key) => [key, found.get(key)])),
    status: 'inferred'
  } as CampaignParameters;
}

export function renderCampaignParameters(parameters: CampaignParameters): string {
  const entries = campaignParameterKeys.map((key) => `  ${key}: ${JSON.stringify(parameters[key])},`);
  return [
    '// Generated from campaign pacing and siege parameters in docs/rules/; do not edit by hand.',
    'export type CampaignParameters = Readonly<{',
    ...campaignParameterKeys.map((key) => `  ${key}: ${key === 'winterMonths' ? 'readonly number[]' : 'number'};`),
    "  status: 'inferred';",
    '}>;',
    '',
    'export const campaignParameters: CampaignParameters = {',
    ...entries,
    "  status: 'inferred'",
    '};',
    ''
  ].join(newline);
}

export function generateCampaignParameterModule(sources: CampaignParameterSources): string {
  return renderCampaignParameters(parseCampaignParameters(sources));
}

function readSources(): CampaignParameterSources {
  return {
    mapRules: readFileSync(new URL('docs/rules/02_map.md', root), 'utf8'),
    economyRules: readFileSync(new URL('docs/rules/03_economy.md', root), 'utf8'),
    militaryRules: readFileSync(new URL('docs/rules/04_military.md', root), 'utf8'),
    npcRules: readFileSync(new URL('docs/rules/06_npc.md', root), 'utf8')
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const generated = generateCampaignParameterModule(readSources());
  const temporaryPath = new URL(`src/simulation/generated/campaignParameters.${process.pid}.tmp`, root);
  writeFileSync(temporaryPath, generated, 'utf8');
  renameSync(temporaryPath, outputPath);
}
