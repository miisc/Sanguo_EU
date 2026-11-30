import { readFileSync } from 'node:fs';
import { assert, test } from './test-harness';
import {
  diplomacyParameterKeys, parseDiplomacyParameters, renderDiplomacyModule
} from '../scripts/generate-diplomacy-params';
import { diplomacyParams } from '../src/simulation/generated/diplomacyParams';

const rulePath = new URL('../docs/rules/05_diplomacy.md', import.meta.url);
const source = readFileSync(rulePath, 'utf8');

test('21.10 B GEN-TC-1：生成模块与权威规则表逐项一致', () => {
  assert.deepEqual(parseDiplomacyParameters(source), diplomacyParams);
  assert.equal(diplomacyParameterKeys.length, 25);
});

test('21.10 B GEN-TC-2：相同来源逐字节可重复生成', () => {
  const first = renderDiplomacyModule(parseDiplomacyParameters(source));
  const second = renderDiplomacyModule(parseDiplomacyParameters(source));
  assert.equal(first, second);
  assert.equal(first, readFileSync(new URL('../src/simulation/generated/diplomacyParams.ts', import.meta.url), 'utf8'));
});

test('21.10 B GEN-TC-3：规则值改动反映在输出，不经代码回退', () => {
  const changed = source.replace('| giftCostGold | [状态: 已确认][来源: docs/rules/05_diplomacy.md:75][依据: 赠礼成本 200 金] | 200 |',
    '| giftCostGold | [状态: 已确认][来源: docs/rules/05_diplomacy.md:75][依据: 赠礼成本 200 金] | 300 |');
  assert.notEqual(changed, source);
  const rendered = renderDiplomacyModule(parseDiplomacyParameters(changed));
  assert.equal(parseDiplomacyParameters(changed).giftCostGold, 300);
  assert.ok(rendered.includes('"giftCostGold": 300'));
});

test('21.10 B GEN-TC-4：缺失标记、缺项与重复参数显式失败', () => {
  assert.throws(() => parseDiplomacyParameters(source.replace('<!-- diplomacy-parameters:start -->', '')), /markers/);
  const withoutAidCap = source.replace(/\| aidFoodCap \|[^\n]*\n/, '');
  assert.throws(() => parseDiplomacyParameters(withoutAidCap), /missing parameter: aidFoodCap/);
  const withDuplicate = source.replace('<!-- diplomacy-parameters:end -->',
    '| giftCostGold | [状态: 已确认][来源: docs/rules/05_diplomacy.md:75][依据: 赠礼成本 200 金] | 200 |\n<!-- diplomacy-parameters:end -->');
  assert.throws(() => parseDiplomacyParameters(withDuplicate), /duplicate parameter: giftCostGold/);
});

test('21.10 B GEN-TC-5：非法状态、非法整数与负号越界显式失败', () => {
  const pending = source.replace('[状态: 已确认][来源: docs/rules/05_diplomacy.md:75]', '[状态: 待确认][来源: docs/rules/05_diplomacy.md:75]');
  assert.throws(() => parseDiplomacyParameters(pending), /not rule-confirmed: giftCostGold/);
  const nonInteger = source.replace('| giftCostGold | [状态: 已确认][来源: docs/rules/05_diplomacy.md:75][依据: 赠礼成本 200 金] | 200 |',
    '| giftCostGold | [状态: 已确认][来源: docs/rules/05_diplomacy.md:75][依据: 赠礼成本 200 金] | 20.0 |');
  assert.throws(() => parseDiplomacyParameters(nonInteger), /invalid integer parameter: giftCostGold/);
  const wrongSign = source.replace('| giftFavorDelta | [状态: 已确认][来源: docs/rules/05_diplomacy.md:76][依据: 赠礼好感 +10] | 10 |',
    '| giftFavorDelta | [状态: 已确认][来源: docs/rules/05_diplomacy.md:76][依据: 赠礼好感 +10] | -10 |');
  assert.throws(() => parseDiplomacyParameters(wrongSign), /must be positive: giftFavorDelta/);
  const badCooldown = source.replace('| aidCooldownDays | [状态: 已确认][来源: docs/rules/05_diplomacy.md:105][依据: 借兵 30 日冷却] | 30 |',
    '| aidCooldownDays | [状态: 已确认][来源: docs/rules/05_diplomacy.md:105][依据: 借兵 30 日冷却] | 29 |');
  assert.throws(() => parseDiplomacyParameters(badCooldown), /conflicting shared parameter: cooldownDays/);
});
