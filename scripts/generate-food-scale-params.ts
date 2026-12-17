import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/03_economy.md', root);
const outputPath = new URL('src/simulation/generated/foodScaleParams.ts', root);
const required = [
  'monthlyFoodPerBasePoint', 'autumnHarvestPointsPerThousand', 'garrisonDailyFoodPerSoldier',
  'shortageDailyShortageStep', 'shortageDailyRecoveryStep', 'shortageQMaximum',
  'shortageEfficiencyDivisor', 'shortageEfficiencyFloorPercent', 'shortageLossDivisor',
  'shortageMaximumDailyLossPercent'
] as const;

export type FoodScaleParameters = Readonly<{
  production: Readonly<{ monthlyFoodPerBasePoint: number; autumnHarvestPointsPerThousand: number }>;
  garrison: Readonly<{ dailyFoodPerSoldier: number }>;
  shortage: Readonly<{
    dailyShortageStep: number; dailyRecoveryStep: number; qMaximum: number;
    efficiencyDivisor: number; efficiencyFloorPercent: number; lossDivisor: number;
    maximumDailyLossPercent: number;
  }>;
}>;

export function parseFoodScaleParameters(markdown: string): FoodScaleParameters {
  const start = '<!-- food-scale-parameters:start -->';
  const end = '<!-- food-scale-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('food scale parameter table markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const rows = section.split(/\r?\n/).filter((line) => /^\|\s*[A-Za-z]/.test(line));
  if (rows.length === 0) throw new Error('food scale parameter table is empty');
  const found = new Map<string, number>();
  for (const line of rows) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 3) throw new Error(`invalid food scale parameter row: ${line}`);
    const [parameter, evidence, rawValue] = columns;
    if (!(required as readonly string[]).includes(parameter!)) throw new Error(`unknown food scale parameter: ${parameter}`);
    const status = evidence!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
    if (!status || !status[2]!.trim() || !status[3]!.trim()) throw new Error(`invalid food scale parameter status/source/evidence: ${parameter}`);
    if (status[1] === '待确认') throw new Error(`food scale parameter is pending confirmation: ${parameter}`);
    if (!/^(0|[1-9]\d*)$/.test(rawValue!)) throw new Error(`invalid food scale parameter value: ${parameter}`);
    const value = Number(rawValue);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe food scale parameter: ${parameter}`);
    if (found.has(parameter!)) throw new Error(`duplicate food scale parameter: ${parameter}`);
    found.set(parameter!, value);
  }
  for (const parameter of required) if (!found.has(parameter)) throw new Error(`missing food scale parameter: ${parameter}`);
  for (const parameter of required) {
    if (parameter !== 'shortageEfficiencyFloorPercent' && parameter !== 'shortageMaximumDailyLossPercent'
      && found.get(parameter)! <= 0) throw new Error(`food scale parameter must be positive: ${parameter}`);
  }
  if (found.get('shortageQMaximum')! * 2 !== found.get('shortageEfficiencyDivisor')!) {
    throw new Error('shortage efficiency divisor must equal twice the q maximum');
  }
  if (found.get('shortageEfficiencyFloorPercent')! < 1 || found.get('shortageEfficiencyFloorPercent')! > 100) {
    throw new Error('shortage efficiency floor percent must be between 1 and 100');
  }
  if (found.get('shortageMaximumDailyLossPercent')! < 1 || found.get('shortageMaximumDailyLossPercent')! > 100) {
    throw new Error('shortage maximum daily loss percent must be between 1 and 100');
  }
  return {
    production: {
      monthlyFoodPerBasePoint: found.get('monthlyFoodPerBasePoint')!,
      autumnHarvestPointsPerThousand: found.get('autumnHarvestPointsPerThousand')!
    },
    garrison: { dailyFoodPerSoldier: found.get('garrisonDailyFoodPerSoldier')! },
    shortage: {
      dailyShortageStep: found.get('shortageDailyShortageStep')!,
      dailyRecoveryStep: found.get('shortageDailyRecoveryStep')!,
      qMaximum: found.get('shortageQMaximum')!,
      efficiencyDivisor: found.get('shortageEfficiencyDivisor')!,
      efficiencyFloorPercent: found.get('shortageEfficiencyFloorPercent')!,
      lossDivisor: found.get('shortageLossDivisor')!,
      maximumDailyLossPercent: found.get('shortageMaximumDailyLossPercent')!
    }
  };
}

export function renderFoodScaleModule(parameters: FoodScaleParameters): string {
  return `// Generated from docs/rules/03_economy.md; do not edit by hand.\nexport type FoodScaleParameters = Readonly<{\n  production: Readonly<{ monthlyFoodPerBasePoint: number; autumnHarvestPointsPerThousand: number }>;\n  garrison: Readonly<{ dailyFoodPerSoldier: number }>;\n  shortage: Readonly<{\n    dailyShortageStep: number; dailyRecoveryStep: number; qMaximum: number;\n    efficiencyDivisor: number; efficiencyFloorPercent: number; lossDivisor: number;\n    maximumDailyLossPercent: number;\n  }>;\n}>;\n\nexport const foodScaleParams: FoodScaleParameters = ${JSON.stringify(parameters, null, 2)};\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  writeFileSync(outputPath, renderFoodScaleModule(parseFoodScaleParameters(source)), 'utf8');
}
