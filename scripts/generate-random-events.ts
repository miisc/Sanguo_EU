import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/content/02_events.md', root);
const outputPath = new URL('src/simulation/generated/randomEvents.ts', root);
const newline = '\n';

export type RandomEventContentEffect = Readonly<{
  gold?: number;
  food?: number;
  population?: number;
  fort?: number;
  soldiers?: number;
}>;

export type RandomEventContentChoice = Readonly<{
  label: string;
  effect: RandomEventContentEffect;
}>;

export type RandomEventContent = Readonly<{
  title: string;
  months: readonly number[] | null;
  weight: number;
  choices: readonly [RandomEventContentChoice, RandomEventContentChoice];
}>;

const header = '| 事件 | 月份限制 | 权重 | 选项 A | A 效果 | 选项 B | B 效果 |';
const effectFieldLabels = {
  金钱: 'gold', 粮草: 'food', 人口: 'population', 城防: 'fort', 可调守军: 'soldiers'
} as const;
type EffectField = typeof effectFieldLabels[keyof typeof effectFieldLabels];

function parseMonths(raw: string): readonly number[] | null {
  if (raw === '全年') return null;
  const match = raw.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!match) throw new Error(`invalid random event months: ${raw}`);
  const first = Number(match[1]);
  const last = Number(match[2]);
  if (first < 1 || last > 12 || first > last) throw new Error(`invalid random event month range: ${raw}`);
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

function parseEffect(raw: string): RandomEventContentEffect {
  if (raw === '—' || raw === '-') return {};
  const effect: Partial<Record<EffectField, number>> = {};
  for (const part of raw.split(/[，,]/).map((item) => item.trim()).filter(Boolean)) {
    const match = part.match(/^(金钱|粮草|人口|城防|可调守军)\s*([+-]?\d+)$/);
    if (!match) throw new Error(`invalid random event effect: ${part}`);
    const field = effectFieldLabels[match[1] as keyof typeof effectFieldLabels];
    const value = Number(match[2]);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe random event effect: ${part}`);
    if (effect[field] !== undefined) throw new Error(`duplicate random event effect field: ${field}`);
    effect[field] = value;
  }
  return effect;
}

export function parseRandomEventContent(markdown: string): readonly RandomEventContent[] {
  const lines = markdown.split(/\r?\n/);
  const headerIndex = lines.indexOf(header);
  if (headerIndex < 0) throw new Error('random event content table header is missing');
  const rows: RandomEventContent[] = [];
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line.startsWith('|')) break;
    if (/^\|\s*-+/.test(line)) continue;
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 7) throw new Error(`invalid random event row: ${line}`);
    const [title, rawMonths, rawWeight, labelA, effectA, labelB, effectB] = columns;
    if (!title || !labelA || !labelB) throw new Error(`random event title or choice label is empty: ${line}`);
    if (!/^\d+$/.test(rawWeight!)) throw new Error(`invalid random event weight: ${title}`);
    const weight = Number(rawWeight);
    if (!Number.isSafeInteger(weight) || weight <= 0) throw new Error(`invalid random event weight: ${title}`);
    rows.push({
      title,
      months: parseMonths(rawMonths!),
      weight,
      choices: [
        { label: labelA, effect: parseEffect(effectA!) },
        { label: labelB, effect: parseEffect(effectB!) }
      ]
    });
  }
  if (rows.length !== 28) throw new Error(`expected 28 random events, found ${rows.length}`);
  if (new Set(rows.map((row) => row.title)).size !== rows.length) throw new Error('duplicate random event title');
  return rows;
}

export function renderRandomEventModule(rows: readonly RandomEventContent[]): string {
  return [
    '// Generated from docs/content/02_events.md §2; do not edit by hand.',
    'export type RandomEventContentEffect = Readonly<{',
    '  gold?: number; food?: number; population?: number; fort?: number; soldiers?: number;',
    '}>;',
    '',
    'export type RandomEventContentChoice = Readonly<{ label: string; effect: RandomEventContentEffect }>;',
    '',
    'export type RandomEventContent = Readonly<{',
    '  title: string;',
    '  months: readonly number[] | null;',
    '  weight: number;',
    '  choices: readonly [RandomEventContentChoice, RandomEventContentChoice];',
    '}>;',
    '',
    `export const randomEventContent = ${JSON.stringify(rows, null, 2)} as const satisfies readonly RandomEventContent[];`
  ].join(newline) + newline;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  writeFileSync(outputPath, Buffer.from(renderRandomEventModule(parseRandomEventContent(source)), 'utf8'));
}
