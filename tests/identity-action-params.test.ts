import { readFileSync } from 'node:fs';
import { parseIdentityActionParameters, renderIdentityActionParameterModule } from '../scripts/generate-identity-action-params';
import { assert, test } from './test-harness';

const source = readFileSync(new URL('../docs/rules/10_identity.md', import.meta.url), 'utf8');

test('identity action parameter generator rejects invalid sources and deterministically renders typed data', () => {
  const parsed = parseIdentityActionParameters(source);
  assert.equal(parsed.visit.cooldownDays, 30);
  assert.equal(parsed.recruit.favorThreshold, 60);
  assert.equal(parsed.gift.costGold, 100);
  assert.equal(renderIdentityActionParameterModule(parsed), renderIdentityActionParameterModule(parseIdentityActionParameters(source)));
  assert.throws(() => parseIdentityActionParameters(source.replace('<!-- identity-action-parameters:end -->', '')), /markers/);
  assert.throws(() => parseIdentityActionParameters(source.replace('| visit | favorBase |', '| visit | unknownValue |')), /unknown/);
  assert.throws(() => parseIdentityActionParameters(source.replace('<!-- identity-action-parameters:end -->',
    '| gift | favorDelta | [状态: 推断][来源: 参照游戏][依据: 三国志13 的人物赠礼与关系经营机制；沿用本规则既有推断参数] | 5 |\n<!-- identity-action-parameters:end -->')), /duplicate/);
  assert.throws(() => parseIdentityActionParameters(source.replace(
    '| visit | cooldownDays | [状态: 推断]', '| visit | cooldownDays | [状态: 待确认]')), /status\/source\/evidence/);
  assert.throws(() => parseIdentityActionParameters(source.replace(
    '| visit | favorBase | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 5 |',
    '| visit | favorBase | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 5.5 |')), /invalid integer/);
  assert.throws(() => parseIdentityActionParameters(source.replace(
    '| gift | costGold | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份与人物赠礼机制；沿用本规则既有推断参数] | 100 |',
    '| gift | costGold | [状态: 推断][来源: 未知来源][依据: 三国志13 的身份与人物赠礼机制；沿用本规则既有推断参数] | 999 |')),
  /provenance\/source conflict/);
  assert.throws(() => parseIdentityActionParameters(source.replace(
    '| visit | relationFloor | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 0 |',
    '| visit | relationFloor | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 1 |')), /conflicting identity relation/);
  assert.throws(() => parseIdentityActionParameters(source.replace('| visit | cooldownDays | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 30 |',
    '| visit | cooldownDays | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 31 |')), /conflicting shared/);
  assert.throws(() => parseIdentityActionParameters(source.replace('| visit | trustDelta | [状态: 推断][来源: 参照游戏][依据: 三国志13 的身份、拜访与关系经营机制；沿用本规则既有推断参数] | 2 |', '')), /missing/);
});
