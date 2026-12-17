import { readFileSync } from 'node:fs';
import { assert, test } from './test-harness';
import {
  parseRandomEventContent, renderRandomEventModule
} from '../scripts/generate-random-events';
import { randomEventContent } from '../src/simulation/generated/randomEvents';
import { randomEventCatalog } from '../src/simulation/eventCatalog';

const source = readFileSync(new URL('../docs/content/02_events.md', import.meta.url), 'utf8');
const generatedUrl = new URL('../src/simulation/generated/randomEvents.ts', import.meta.url);
const effectFields = ['gold', 'food', 'population', 'fort', 'soldiers'] as const;

test('R-EVT-CONTENT-001 random event generator matches the authoritative content table byte for byte', () => {
  const parsed = parseRandomEventContent(source);
  assert.equal(parsed.length, 28);
  assert.deepEqual(parsed, randomEventContent);
  assert.equal(renderRandomEventModule(parsed), readFileSync(generatedUrl, 'utf8'));
});

test('R-EVT-CONTENT-002 every random event matches content id, months, weight and both choice effects', () => {
  const parsed = parseRandomEventContent(source);
  const expectedIds = [
    ['spring-drought', '春旱'],
    ['locust-swarm', '蝗虫过境'],
    ['autumn-bumper-crop', '秋收顺遂'],
    ['merchants-return', '商旅复至'],
    ['spoiled-grain', '仓粮受潮'],
    ['river-flood', '江水泛涨'],
    ['grain-price-rise', '粮价上涨'],
    ['refugees-arrive', '流民来归'],
    ['field-cultivation', '屯田建言'],
    ['charity-granary', '义仓开仓'],
    ['gentry-donation', '士族输粮'],
    ['scholar-visit', '名士过境'],
    ['road-repairs', '道路修治'],
    ['warehouse-audit', '清点官仓'],
    ['grain-relief', '平价粜粮'],
    ['night-grain-raid', '夜袭粮车'],
    ['desertion', '军士逃亡'],
    ['road-bandits', '盗匪截路'],
    ['border-beacon', '边境烽火'],
    ['soldiers-request-pay', '守军请赏'],
    ['refugee-dispute', '流民安置争议'],
    ['market-unrest', '市集争执'],
    ['seasonal-illness', '时疫流行'],
    ['city-fire', '坊市失火'],
    ['road-collapse', '山道塌方'],
    ['village-uprising', '乡里民变'],
    ['refugee-bandits', '流民啸聚'],
    ['local-bandits', '土寇作乱']
  ] as const;
  assert.equal(randomEventCatalog.length, parsed.length);
  assert.deepEqual(randomEventCatalog.map((event) => [event.id, event.title]), expectedIds);
  assert.equal(new Set(randomEventCatalog.map((event) => event.id)).size, 28);

  parsed.forEach((expected, index) => {
    const actual = randomEventCatalog[index]!;
    assert.equal(actual.title, expected.title, `event ${index} title`);
    assert.equal(actual.weight, expected.weight, `${expected.title} weight`);
    assert.deepEqual(actual.months ?? null, expected.months, `${expected.title} months`);
    assert.equal(actual.choices.length, 2, `${expected.title} has exactly two choices`);
    expected.choices.forEach((expectedChoice, choiceIndex) => {
      const actualChoice = actual.choices[choiceIndex]!;
      const expectedKeys = Object.keys(expectedChoice.effect).sort();
      assert.deepEqual(Object.keys(actualChoice.effect).sort(), expectedKeys,
        `${expected.title} choice ${choiceIndex} effect fields`);
      for (const field of effectFields) {
        assert.equal(actualChoice.effect[field] ?? null, expectedChoice.effect[field] ?? null,
          `${expected.title} choice ${choiceIndex} ${field}`);
      }
    });
  });
});

test('R-EVT-CONTENT-003 representative events pin content values and revolt rows', () => {
  const drought = randomEventCatalog.find((event) => event.id === 'spring-drought')!;
  assert.deepEqual(drought.months, [2, 3, 4, 5]);
  assert.equal(drought.weight, 8);
  assert.deepEqual(drought.choices[0]!.effect, { gold: -120, food: -280, population: 120 });
  assert.deepEqual(drought.choices[1]!.effect, { food: 120, population: -260, fort: -4 });

  const revolt = randomEventCatalog.find((event) => event.id === 'village-uprising')!;
  assert.equal(revolt.condition, 'revolt');
  assert.equal(revolt.weight, 5);
  assert.deepEqual(revolt.choices[0]!.effect, { gold: -200, food: -280, population: 120 });
  assert.deepEqual(revolt.choices[1]!.effect, { soldiers: -160, fort: 4, population: -80 });
});

test('R-EVT-CONTENT-004 generator rejects unsupported effect fields and missing rows', () => {
  assert.throws(() => parseRandomEventContent(source.replace('金钱 -120，粮草 -280，人口 +120', '兵力 -120，粮草 -280，人口 +120')),
    /invalid random event effect/);
  const missingRow = source.split(/\r?\n/).filter((line) => !line.startsWith('| 春旱 |')).join('\n');
  assert.throws(() => parseRandomEventContent(missingRow), /expected 28 random events/);
});
