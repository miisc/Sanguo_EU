import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/03_economy.md', root);
const outputPath = new URL('src/simulation/generated/domesticDevelopmentParams.ts', root);
const required: Readonly<Record<string, readonly string[]>> = {
  commerce: ['maxLevel', 'baseCostGold', 'costPerLevelGold', 'cooldownDays', 'monthlyYieldPerLevel'],
  agriculture: ['initialLevel', 'maxLevel', 'baseCostGold', 'costPerLevelGold', 'cooldownDays', 'monthlyYieldPerLevel']
};

export type DomesticDevelopmentParameters = Readonly<{
  commerce: Readonly<{ maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;
  agriculture: Readonly<{ initialLevel: number; maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;
  fortification: Readonly<{ maxFort: number; increment: number; costGold: number; costFood: number; cooldownDays: number }>;
}>;

export function parseDomesticDevelopmentParameters(markdown: string): DomesticDevelopmentParameters {
  const start = '<!-- domestic-development-parameters:start -->';
  const end = '<!-- domestic-development-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) throw new Error('parameter table markers are missing or duplicated');
  const parameterTableSection = markdown.split(start)[1]!.split(end)[0]!;
  const rows = parameterTableSection.split(/\r?\n/).filter((line) => /^\|\s*(commerce|agriculture)\s*\|/.test(line));
  if (rows.length === 0) throw new Error('parameter table is empty');
  const found = new Map<string, Map<string, number>>();
  for (const line of rows) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 4) throw new Error(`invalid parameter row: ${line}`);
    const [action, parameter, evidence, rawValue] = columns;
    if (!(action in required) || !required[action]!.includes(parameter!)) throw new Error(`unknown parameter: ${action}.${parameter}`);
    const status = evidence!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
    if (!status || !status[2]!.trim() || !status[3]!.trim()) throw new Error(`invalid parameter status/source/evidence: ${action}.${parameter}`);
    if (status[1] === '待确认') throw new Error(`parameter is pending confirmation: ${action}.${parameter}`);
    if (!/^(0|[1-9]\d*)$/.test(rawValue!)) throw new Error(`invalid integer parameter: ${action}.${parameter}`);
    const value = Number(rawValue);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe integer parameter: ${action}.${parameter}`);
    let actionValues = found.get(action!);
    if (!actionValues) { actionValues = new Map(); found.set(action!, actionValues); }
    if (actionValues.has(parameter!)) throw new Error(`duplicate parameter: ${action}.${parameter}`);
    actionValues.set(parameter!, value);
  }
  for (const [action, keys] of Object.entries(required)) {
    const values = found.get(action);
    if (!values) throw new Error(`missing action parameters: ${action}`);
    for (const key of keys) if (!values.has(key)) throw new Error(`missing parameter: ${action}.${key}`);
    for (const [key, value] of values) {
      if (['maxLevel', 'baseCostGold', 'cooldownDays', 'monthlyYieldPerLevel'].includes(key) && value <= 0) throw new Error(`parameter must be positive: ${action}.${key}`);
      if (key === 'initialLevel' && value !== 0) throw new Error(`invalid initial level: ${action}.${key}`);
    }
  }
  const commerceValues = found.get('commerce')!;
  const agricultureValues = found.get('agriculture')!;
  for (const key of ['maxLevel', 'baseCostGold', 'costPerLevelGold', 'cooldownDays'] as const) {
    if (commerceValues.get(key) !== agricultureValues.get(key)) throw new Error(`conflicting shared parameter: ${key}`);
  }
  const sectionHeadings = [...markdown.matchAll(/^## 8\. 城市工程\s*$/gm)];
  if (sectionHeadings.length !== 1) {
    throw new Error('fortification source section is missing or duplicated');
  }
  const sectionHeading = sectionHeadings[0]!;
  const sectionStart = sectionHeading.index! + sectionHeading[0].length;
  const nextHeading = markdown.slice(sectionStart).search(/^## /m);
  const fortificationSection = markdown.slice(sectionStart, nextHeading < 0 ? undefined : sectionStart + nextHeading);
  const cooldownClauses = fortificationSection.split(/\r?\n/).filter(line => line.startsWith('- 每座城市修筑城防 MUST 独立受'));
  const parameterClauses = fortificationSection.split(/\r?\n/).filter(line => line.startsWith('- 修筑城防：城防 MUST 变为'));
  if (cooldownClauses.length !== 1) throw new Error(`fortification cooldown clause must occur exactly once (found ${cooldownClauses.length})`);
  if (parameterClauses.length !== 1) throw new Error(`fortification parameter clause must occur exactly once (found ${parameterClauses.length})`);
  const cooldownMatch = cooldownClauses[0]!.match(/^- 每座城市修筑城防 MUST 独立受 ([1-9]\d*) 日冷却限制：同一城市两次修筑城防的执行日期之差 MUST 大于或等于 ([1-9]\d*) 日，且 MUST NOT 占用商业或农业冷却。$/);
  if (!cooldownMatch) throw new Error('malformed fortification cooldown clause');
  const parameterMatch = parameterClauses[0]!.match(/^- 修筑城防：城防 MUST 变为 `min\(([1-9]\d*), 城防 \+ ([1-9]\d*)\)`，上限 ([1-9]\d*)；成本 MUST 为 ([1-9]\d*) 金钱与 ([1-9]\d*) 粮草。$/);
  if (!parameterMatch) throw new Error('malformed fortification parameter clause');
  const values = [...parameterMatch.slice(1), cooldownMatch[1]!, cooldownMatch[2]!].map(Number);
  if (values.some(value => !Number.isSafeInteger(value) || value <= 0)) throw new Error('fortification parameters must be positive safe integers');
  const [maxFort, fortIncrement, parsedMaxFort, parsedCostGold, parsedCostFood, cooldownDays, repeatedCooldownDays] = values;
  if (maxFort !== parsedMaxFort) throw new Error('conflicting repeated fortification cap values');
  if (cooldownDays !== repeatedCooldownDays) throw new Error('conflicting repeated fortification cooldown values');
  const commerce = Object.fromEntries(found.get('commerce')!) as DomesticDevelopmentParameters['commerce'];
  const agriculture = Object.fromEntries(found.get('agriculture')!) as DomesticDevelopmentParameters['agriculture'];
  return {
    commerce,
    agriculture,
    fortification: {
      maxFort: maxFort!,
      increment: fortIncrement!,
      costGold: parsedCostGold!,
      costFood: parsedCostFood!,
      cooldownDays: cooldownDays!
    }
  };
}

export function renderDomesticDevelopmentModule(parameters: DomesticDevelopmentParameters): string {
  return `// Generated from docs/rules/03_economy.md; do not edit by hand.\nexport type DomesticDevelopmentParameters = Readonly<{\n  commerce: Readonly<{ maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;\n  agriculture: Readonly<{ initialLevel: number; maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;\n  fortification: Readonly<{ maxFort: number; increment: number; costGold: number; costFood: number; cooldownDays: number }>;\n}>;\n\nexport const domesticDevelopmentParams: DomesticDevelopmentParameters = ${JSON.stringify(parameters, null, 2)};\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  const parameters = parseDomesticDevelopmentParameters(source);
  writeFileSync(outputPath, renderDomesticDevelopmentModule(parameters), 'utf8');
}
