import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/03_economy.md', root);
const outputPath = new URL('src/simulation/generated/factionStartingFood.ts', root);
// R5 D-22 的 23 个有城势力；缺行或重复行必须使生成失败，避免静默回退到手写数值。
const expectedFactionNames = [
  '曹操', '刘表', '孙权', '袁绍', '韩遂', '荆南豪强', '刘焉', '吕布', '青州黄巾', '袁术', '黄祖', '孔融',
  '刘备', '刘繇', '马腾', '张鲁', '张绣', '李傕', '张杨', '张燕', '公孙瓒', '公孙度', '士燮'
] as const;

export type FactionStartingFoodTable = Readonly<Record<string, number>>;

export function parseFactionStartingFood(markdown: string): FactionStartingFoodTable {
  const start = '<!-- faction-starting-food:start -->';
  const end = '<!-- faction-starting-food:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('faction starting food table markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const rows = section.split(/\r?\n/).filter((line) => /^\|\s*\S+\s*\|/.test(line)
    && !/^\|\s*势力\s*\|/.test(line) && !/^\|\s*:?-{3,}/.test(line));
  if (rows.length === 0) throw new Error('faction starting food table is empty');
  const found = new Map<string, number>();
  for (const line of rows) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 3) throw new Error(`invalid faction starting food row: ${line}`);
    const [name, rawValue, evidence] = columns;
    const status = evidence!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
    if (!status || !status[2]!.trim() || !status[3]!.trim()) throw new Error(`invalid faction starting food status/source/evidence: ${name}`);
    if (status[1] === '待确认') throw new Error(`faction starting food is pending confirmation: ${name}`);
    if (!/^[1-9]\d*$/.test(rawValue!)) throw new Error(`invalid faction starting food value: ${name}`);
    const value = Number(rawValue);
    if (!Number.isSafeInteger(value)) throw new Error(`unsafe faction starting food: ${name}`);
    if (found.has(name!)) throw new Error(`duplicate faction starting food row: ${name}`);
    found.set(name!, value);
  }
  const expected = new Set(expectedFactionNames);
  for (const name of found.keys()) if (!expected.has(name as typeof expectedFactionNames[number])) {
    throw new Error(`unknown faction starting food row: ${name}`);
  }
  for (const name of expectedFactionNames) {
    if (!found.has(name)) throw new Error(`missing faction starting food row: ${name}`);
  }
  if (found.size !== expectedFactionNames.length) throw new Error('conflicting faction starting food row count');
  return Object.fromEntries(expectedFactionNames.map((name) => [name, found.get(name)!]));
}

export function renderFactionStartingFoodModule(table: FactionStartingFoodTable): string {
  return `// Generated from docs/rules/03_economy.md; do not edit by hand.\nexport type FactionStartingFoodTable = Readonly<Record<string, number>>;\n\nexport const factionStartingFood: FactionStartingFoodTable = ${JSON.stringify(table, null, 2)};\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  writeFileSync(outputPath, renderFactionStartingFoodModule(parseFactionStartingFood(source)), 'utf8');
}
