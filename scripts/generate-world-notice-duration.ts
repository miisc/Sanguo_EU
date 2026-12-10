import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const sourcePath = new URL('docs/rules/01_time.md', root);
const outputPath = new URL('src/simulation/generated/worldNoticeDuration.ts', root);
const millisecondsPerSecond = 1000;

export type WorldNoticeDurationParameters = Readonly<{
  milliseconds: number;
  status: 'inferred';
}>;

function extractSection(markdown: string, heading: RegExp, label: string): string {
  const headings = [...markdown.matchAll(heading)];
  if (headings.length !== 1) throw new Error(`${label} rule anchor is missing or duplicated`);
  const headingMatch = headings[0]!;
  const start = headingMatch.index! + headingMatch[0].length;
  const rest = markdown.slice(start);
  const nextSection = rest.search(/^## [^#].*$/m);
  return rest.slice(0, nextSection < 0 ? undefined : nextSection);
}

function requireSingleLine(lines: readonly string[], label: string): string {
  if (lines.length !== 1) throw new Error(`${label} must occur exactly once (found ${lines.length})`);
  return lines[0]!;
}

export function parseWorldNoticeDuration(markdown: string): WorldNoticeDurationParameters {
  const pauseSection = extractSection(markdown, /^### 7\.1 自动暂停\s*$/gm, '§7.1');
  const inferenceLine = requireSingleLine(
    pauseSection.split(/\r?\n/).filter((line) => line.includes('通用 UI 惯例')),
    'world notice inference metadata'
  );
  const inference = inferenceLine.match(/^- \[状态: (已确认|推断|待确认)\]\[来源: (.+)\]\[依据: (.+)\]$/);
  if (!inference) throw new Error('malformed world notice inference metadata');
  if ((inferenceLine.match(/\[来源:/g) ?? []).length !== 1
    || (inferenceLine.match(/\[依据:/g) ?? []).length !== 1
  ) {
    throw new Error('duplicate world notice inference source or basis metadata');
  }
  if (inference[1] !== '推断') throw new Error('world notice duration status must remain inferred');
  const inferenceSource = inference[2]!;
  const inferenceBasis = inference[3]!;
  if (inferenceSource !== "用户 2026-11-15 授权 + 本文 §7.1 `:116` 机制（推断）+ `docs/README.md` §4 第 172 行 + 通用 UI 惯例"
    || !inferenceBasis.includes('非来源核验通过')
    || !inferenceBasis.includes('非用户明确确认')
    || !inferenceBasis.includes('不以代码现值')
  ) {
    throw new Error('world notice inference source or basis is missing, malformed, or treats code observation as authority');
  }
  const inferenceDurations = [...inferenceBasis.matchAll(/(\d+) 秒属通用 UI 惯例/g)];
  const inferenceDuration = requireSingleLine(inferenceDurations.map((match) => match[0]), 'world notice duration inference value')
    .match(/(\d+) 秒属通用 UI 惯例/);
  if (!inferenceDuration || !/与 `:115` 暂停 \/ 读档计时口径量级自洽/.test(inferenceBasis)) {
    throw new Error('malformed world notice inference basis');
  }

  const acceptanceSection = extractSection(markdown, /^## 9\. 验收行为\s*$/gm, '§9');
  const itemEleven = requireSingleLine(
    acceptanceSection.split(/\r?\n/).filter((line) => /^11\./.test(line.trim())),
    '§9 item 11 authority anchor'
  );
  if (!/^11\. 存在“天下动态”通知时，时间照常推进。$/.test(itemEleven.trim())) {
    throw new Error('malformed §9 item 11 authority clause');
  }
  const durationClauses = acceptanceSection.split(/\r?\n/).filter((line) =>
    line.includes('天下动态') && (line.includes('秒') || line.includes('期限'))
  );
  const durationClause = requireSingleLine(durationClauses, '§9 item 11 duration clause');
  const clause = durationClause.match(
    /^\s*-\s+\[状态: (已确认|推断|待确认)\]\[来源: (.+)\]\[依据: (.+)\] 天下动态显示期限为 `([1-9]\d*)` 秒现实时间：期限届满后 MUST 自动移除；游戏暂停时也 MUST 按现实时间计时，期限未满的新动态 MUST 保留，玩家待选择或待确认的通知 MUST 保留；读档恢复的动态 MUST 重新计时。$/
  );
  if (!clause) throw new Error('malformed §9 item 11 duration clause or metadata');
  if ((durationClause.match(/\[来源:/g) ?? []).length !== 1
    || (durationClause.match(/\[依据:/g) ?? []).length !== 1
  ) {
    throw new Error('duplicate §9 item 11 duration source or basis metadata');
  }
  if (clause[1] !== '推断') throw new Error('§9 item 11 duration status must remain inferred');
  const source = clause[2]!;
  const basis = clause[3]!;
  if (!/^本文 §7\.1（\d+ 秒，推断）$/.test(source)
    || basis !== '完整 [依据] 与统一注明见 §7.1'
  ) {
    throw new Error('§9 item 11 duration source or basis is missing, malformed, or conflicting');
  }

  const seconds = Number(clause[4]);
  const metadataSeconds = Number(inferenceDuration[1]);
  if (!Number.isSafeInteger(seconds) || seconds <= 0
    || !Number.isSafeInteger(metadataSeconds) || metadataSeconds <= 0
  ) {
    throw new Error('world notice duration must be a positive safe integer');
  }
  const citedDuration = source.match(/（(\d+) 秒，推断）/);
  if (!citedDuration) throw new Error('malformed §9 item 11 cited duration');
  const citedSeconds = Number(citedDuration[1]);
  if (seconds !== metadataSeconds || seconds !== citedSeconds) {
    throw new Error('conflicting world notice duration values across §7.1 and §9 item 11');
  }
  const milliseconds = seconds * millisecondsPerSecond;
  if (!Number.isSafeInteger(milliseconds)) throw new Error('world notice duration milliseconds exceed the safe integer range');
  return { milliseconds, status: 'inferred' };
}

export function renderWorldNoticeDurationModule(parameters: WorldNoticeDurationParameters): string {
  if (!Number.isSafeInteger(parameters.milliseconds) || parameters.milliseconds <= 0 || parameters.status !== 'inferred') {
    throw new Error('invalid inferred world notice duration parameters');
  }
  return [
    '// Generated from docs/rules/01_time.md §7.1 and §9 item 11; do not edit by hand.',
    'export type WorldNoticeDurationMs = number;',
    "export const worldNoticeDurationStatus: 'inferred' = 'inferred';",
    `export const worldNoticeDurationMs: WorldNoticeDurationMs = ${parameters.milliseconds};`,
    ''
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = readFileSync(sourcePath, 'utf8');
  const parameters = parseWorldNoticeDuration(source);
  writeFileSync(outputPath, renderWorldNoticeDurationModule(parameters), 'utf8');
}
