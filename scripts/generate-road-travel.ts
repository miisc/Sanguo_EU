import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { liubiao196WorldRoads } from '../src/simulation/worldCatalog';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/02_map.md', root);
const outputPath = new URL('src/simulation/generated/roadTravel.ts', root);

// docs/content/01_world.md §3.3 的中文节点名到代码城市 ID 的机械映射；仅用于生成期校验。
const cityIdByName: Readonly<Record<string, string>> = {
  邺: 'ye', 南皮: 'nanpi', 平原: 'pingyuan', 临淄: 'linzi', 北海: 'beihai', 东莱: 'donglai',
  陈留: 'chenliu', 濮阳: 'puyang', 定陶: 'dingtao', 许昌: 'xuchang', 汝南: 'runan', 陈县: 'chen',
  下邳: 'xiapi', 彭城: 'pengcheng', 广陵: 'guangling', 寿春: 'shouchun', 建业: 'jianye',
  庐江: 'lujiang', 会稽: 'kuaiji', 襄阳: 'xiangyang', 宛城: 'wancheng', 江陵: 'jiangling',
  长沙: 'changsha', 江夏: 'jiangxia', 新野: 'xinye', 武陵: 'wuling', 成都: 'chengdu',
  汉中: 'hanzhong', 江州: 'jiangzhou', 武威: 'wuwei', 天水: 'tianshui', 金城: 'jincheng',
  长安: 'changan', 弘农: 'hongnong', 洛阳: 'luoyang', 晋阳: 'jinyang', 上党: 'shangdang',
  蓟: 'ji', 北平: 'beiping', 襄平: 'xiangping', 交趾: 'jiaozhi', 番禺: 'panyu', 苍梧: 'cangwu'
};

export type RoadTravelSpeedParameters = Readonly<{
  armySpeedKmPerDay: number; personSpeedKmPerDay: number; distanceRoundingKm: number;
}>;

export type RoadTravelEntry = Readonly<{
  from: string; to: string; distanceKm: number; armyDays: number; personDays: number;
}>;

export function parseRoadScaleParameters(markdown: string): RoadTravelSpeedParameters {
  const start = '<!-- road-scale-parameters:start -->';
  const end = '<!-- road-scale-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('road scale parameter markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const values = new Map<string, number>();
  for (const line of section.split(/\r?\n/).filter((item) => /^\|\s*[A-Za-z]/.test(item))) {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 3) throw new Error(`invalid road scale parameter row: ${line}`);
    const [parameter, evidence, rawValue] = columns;
    const status = evidence!.match(/^\[状态: (已确认|推断|待确认)\]\[来源: ([^\]]+)\]\[依据: ([^\]]+)\]$/);
    if (!status || !status[2]!.trim() || !status[3]!.trim()) throw new Error(`invalid road scale parameter status/source/evidence: ${parameter}`);
    if (status[1] === '待确认') throw new Error(`road scale parameter is pending confirmation: ${parameter}`);
    if (!/^[1-9]\d*$/.test(rawValue!)) throw new Error(`invalid road scale parameter: ${parameter}`);
    if (values.has(parameter!)) throw new Error(`duplicate road scale parameter: ${parameter}`);
    values.set(parameter!, Number(rawValue));
  }
  for (const key of ['armySpeedKmPerDay', 'personSpeedKmPerDay', 'distanceRoundingKm']) {
    if (!values.has(key)) throw new Error(`missing road scale parameter: ${key}`);
  }
  return {
    armySpeedKmPerDay: values.get('armySpeedKmPerDay')!,
    personSpeedKmPerDay: values.get('personSpeedKmPerDay')!,
    distanceRoundingKm: values.get('distanceRoundingKm')!
  };
}

export function parseRoadTravelEntries(markdown: string): readonly RoadTravelEntry[] {
  const start = '<!-- road-distance-parameters:start -->';
  const end = '<!-- road-distance-parameters:end -->';
  if (markdown.split(start).length !== 2 || markdown.split(end).length !== 2) {
    throw new Error('road distance table markers are missing or duplicated');
  }
  const section = markdown.split(start)[1]!.split(end)[0]!;
  const rows = section.split(/\r?\n/).filter((line) => /^\|\s*\S+—\S+\s*\|/.test(line));
  if (rows.length === 0) throw new Error('road distance table is empty');
  const seen = new Set<string>();
  const entries = rows.map((line) => {
    const columns = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (columns.length !== 3) throw new Error(`invalid road distance row: ${line}`);
    const [pair, rawDistance, rawDays] = columns;
    const names = pair!.split('—');
    if (names.length !== 2) throw new Error(`invalid road endpoints: ${pair}`);
    const [fromName, toName] = names as [string, string];
    const from = cityIdByName[fromName];
    const to = cityIdByName[toName];
    if (!from || !to) throw new Error(`unknown road endpoint: ${pair}`);
    if (from === to) throw new Error(`self road: ${pair}`);
    const key = [from, to].sort().join(':');
    if (seen.has(key)) throw new Error(`duplicate road endpoints: ${pair}`);
    seen.add(key);
    if (!/^[1-9]\d*$/.test(rawDistance!)) throw new Error(`invalid road distance: ${pair}`);
    const dayMatch = rawDays!.match(/^([1-9]\d*)\s*\/\s*([1-9]\d*)$/);
    if (!dayMatch) throw new Error(`invalid road travel days: ${pair}`);
    const distanceKm = Number(rawDistance);
    const armyDays = Number(dayMatch[1]);
    const personDays = Number(dayMatch[2]);
    if (personDays > armyDays) throw new Error(`person days exceed army days: ${pair}`);
    return { from, to, distanceKm, armyDays, personDays };
  });
  const expectedKeys = new Set(liubiao196WorldRoads.map(([from, to]) => [from, to].sort().join(':')));
  if (expectedKeys.size !== liubiao196WorldRoads.length) throw new Error('authoritative world road catalog contains duplicate endpoints');
  for (const key of expectedKeys) if (!seen.has(key)) throw new Error(`missing road distance row: ${key}`);
  for (const key of seen) if (!expectedKeys.has(key)) throw new Error(`unknown road distance row: ${key}`);
  return entries;
}

export function renderRoadTravelModule(speed: RoadTravelSpeedParameters, entries: readonly RoadTravelEntry[]): string {
  return `// Generated from docs/rules/02_map.md; do not edit by hand.\nexport type RoadTravelSpeedParameters = Readonly<{\n  armySpeedKmPerDay: number; personSpeedKmPerDay: number; distanceRoundingKm: number;\n}>;\n\nexport type RoadTravelEntry = Readonly<{\n  from: string; to: string; distanceKm: number; armyDays: number; personDays: number;\n}>;\n\nexport const roadTravelSpeedParams: RoadTravelSpeedParameters = ${JSON.stringify(speed, null, 2)};\n\nexport const liubiao196RoadTravel: readonly RoadTravelEntry[] = ${JSON.stringify(entries, null, 2)};\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const source = readFileSync(sourcePath, 'utf8');
  writeFileSync(outputPath, renderRoadTravelModule(parseRoadScaleParameters(source), parseRoadTravelEntries(source)), 'utf8');
}
