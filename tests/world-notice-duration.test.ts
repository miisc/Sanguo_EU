import { readFileSync } from 'node:fs';
import { assert, test } from './test-harness';
import {
  parseWorldNoticeDuration,
  renderWorldNoticeDurationModule
} from '../scripts/generate-world-notice-duration';
import {
  worldNoticeDurationMs,
  worldNoticeDurationStatus
} from '../src/simulation/generated/worldNoticeDuration';

const ruleUrl = new URL('../docs/rules/01_time.md', import.meta.url);
const generatedUrl = new URL('../src/simulation/generated/worldNoticeDuration.ts', import.meta.url);
const packageUrl = new URL('../package.json', import.meta.url);
const source = readFileSync(ruleUrl, 'utf8');

function replaceOnce(text: string, from: string, to: string): string {
  assert.equal(text.split(from).length, 2, `expected exactly one occurrence of ${from}`);
  return text.replace(from, to);
}

test('Task 18 #22 GEN-TC-1 parses only the inferred rule clause and provenance, not observed code', () => {
  const parsed = parseWorldNoticeDuration(source);
  assert.equal(parsed.milliseconds, worldNoticeDurationMs);
  assert.equal(parsed.status, 'inferred');
  const changedObservation = source.replace('12000ms 为依据', '999ms 为依据');
  assert.notEqual(changedObservation, source);
  assert.deepEqual(parseWorldNoticeDuration(changedObservation), parsed);
});

test('Task 18 #22 GEN-TC-2 missing authority anchor or source metadata fails explicitly', () => {
  assert.throws(() => parseWorldNoticeDuration(source.replace('## 9. 验收行为', '## 9. 验收')), /§9.*anchor is missing/);
  const inferenceLine = source.split(/\r?\n/).find((line) => line.includes('通用 UI 惯例'))!;
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, inferenceLine, inferenceLine.replace('[来源:', '[出处:'))), /malformed world notice inference metadata/);
  assert.ok(inferenceLine.includes('[来源:'));
});

test('Task 18 #22 GEN-TC-3 duplicated authority anchor or source metadata fails explicitly', () => {
  assert.throws(() => parseWorldNoticeDuration(`${source}\n## 9. 验收行为\n`), /§9.*duplicated/);
  const inferenceLine = source.split(/\r?\n/).find((line) => line.includes('通用 UI 惯例'))!;
  const duplicatedSource = replaceOnce(source, inferenceLine, inferenceLine.replace('[依据:', '[来源: duplicate][依据:'));
  assert.throws(() => parseWorldNoticeDuration(duplicatedSource), /duplicate world notice inference source/);
});

test('Task 18 #22 GEN-TC-4 malformed, non-inferred, or code-sourced metadata fails explicitly', () => {
  const inferenceLine = source.split(/\r?\n/).find((line) => line.includes('通用 UI 惯例'))!;
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, inferenceLine, inferenceLine.replace('[状态: 推断]', '[状态: 已确认]'))), /status must remain inferred/);
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, inferenceLine, inferenceLine.replace('用户 2026-11-15 授权', '代码现值'))), /source or basis.*code observation/);
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, inferenceLine, inferenceLine.replace('[依据:', '[证据:'))), /malformed world notice inference metadata/);
});

test('Task 18 #22 GEN-TC-5 malformed authority clause or source field fails explicitly', () => {
  const authorityLine = source.split(/\r?\n/).find((line) => line.includes('天下动态显示期限为'))!;
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, authorityLine, authorityLine.replace('期限届满后 MUST 自动移除', '期限届满后 SHOULD 自动移除'))), /malformed §9 item 11 duration clause/);
  assert.throws(() => parseWorldNoticeDuration(replaceOnce(source, authorityLine, authorityLine.replace('完整 [依据]', '缺失依据'))), /source or basis is missing, malformed, or conflicting/);
});

test('Task 18 #22 GEN-TC-6 ambiguous duration clauses fail instead of selecting one', () => {
  const authorityLine = source.split(/\r?\n/).find((line) => line.includes('天下动态显示期限为'))!;
  const ambiguous = replaceOnce(source, authorityLine, `${authorityLine}\n\t- 天下动态显示期限存在第二种解释。`);
  assert.throws(() => parseWorldNoticeDuration(ambiguous), /§9 item 11 duration clause must occur exactly once/);
});

test('Task 18 #22 GEN-TC-7 conflicting values across the required rule clauses fail', () => {
  const authorityLine = source.split(/\r?\n/).find((line) => line.includes('天下动态显示期限为'))!;
  const changedClause = replaceOnce(source, authorityLine, authorityLine.replace('为 `12` 秒现实时间', '为 `13` 秒现实时间'));
  assert.throws(() => parseWorldNoticeDuration(changedClause), /conflicting world notice duration values/);
  const inferenceLine = source.split(/\r?\n/).find((line) => line.includes('通用 UI 惯例'))!;
  const changedMetadata = replaceOnce(source, inferenceLine, inferenceLine.replace('12 秒属通用 UI 惯例', '13 秒属通用 UI 惯例'));
  assert.throws(() => parseWorldNoticeDuration(changedMetadata), /conflicting world notice duration values/);
});

test('Task 18 #22 GEN-TC-8 generated typed duration equals the inferred authority and retains status', () => {
  assert.equal(worldNoticeDurationMs, parseWorldNoticeDuration(source).milliseconds);
  assert.equal(worldNoticeDurationStatus, 'inferred');
  assert.match(renderWorldNoticeDurationModule(parseWorldNoticeDuration(source)), /WorldNoticeDurationMs/);
});

test('Task 18 #22 GEN-TC-9 unchanged input is byte-stable and authoritative changes regenerate duration', () => {
  const first = renderWorldNoticeDurationModule(parseWorldNoticeDuration(source));
  assert.equal(first, renderWorldNoticeDurationModule(parseWorldNoticeDuration(source)));
  assert.equal(first, readFileSync(generatedUrl, 'utf8'));
  const changed = source
    .replace('12 秒属通用 UI 惯例', '14 秒属通用 UI 惯例')
    .replace('天下动态显示期限为 `12` 秒现实时间', '天下动态显示期限为 `14` 秒现实时间')
    .replace('本文 §7.1（12 秒，推断）', '本文 §7.1（14 秒，推断）');
  const parsed = parseWorldNoticeDuration(changed);
  assert.equal(parsed.milliseconds, 14000);
  assert.match(renderWorldNoticeDurationModule(parsed), /worldNoticeDurationMs: WorldNoticeDurationMs = 14000/);
});

test('Task 18 #22 GEN-TC-10 direct generator command is registered in every generation hook', () => {
  const packageJson = JSON.parse(readFileSync(packageUrl, 'utf8')) as {
    scripts: Record<string, string>;
  };
  assert.equal(packageJson.scripts['generate:world-notice-duration'], 'tsx scripts/generate-world-notice-duration.ts');
  for (const hook of ['pretypecheck', 'pretest', 'prebuild', 'pretest:e2e']) {
    assert.ok(packageJson.scripts[hook]?.includes('npm run generate:world-notice-duration'), `${hook} includes generator`);
  }
});
