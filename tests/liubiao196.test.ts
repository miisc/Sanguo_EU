import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  serializeLiubiao196State
} from '../src/simulation/liubiao196';
import type { Liubiao196State } from '../src/simulation/liubiao196';

test('Liubiao 196 scenario starts with the confirmed day-level four-state map', () => {
  const state = createLiubiao196State(196);

  assert.deepEqual(state.date, { year: 196, month: 1, day: 1 });
  assert.equal(state.cities.length, 27);
  assert.deepEqual(new Set(state.cities.map((city) => city.region)), new Set(['Jingzhou', 'Yuzhou', 'Yanzhou', 'Jizhou']));
  assert.equal(state.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'zhang-xiu');
  assert.equal(state.cities.find((city) => city.id === 'ye')?.ownerFactionId, 'yuan-shao');
  assert.equal(state.court.capital, 'changan');
});

test('daily advancement is deterministic and monthly taxation occurs at the month boundary', () => {
  const state = createLiubiao196State(8);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  const repeated = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(8));

  assert.deepEqual(advanced, repeated);
  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
  assert.ok(advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold > state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold);
});

test('appointment records an office and recruitment respects the five-percent safe threshold', () => {
  const state = createLiubiao196State(9);
  const appointed = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangxia', office: 'administrator' });
  const caiMao = appointed.persons.find((person) => person.id === 'cai-mao')!;
  assert.equal(caiMao.cityId, 'jiangxia');
  assert.equal(caiMao.office, 'administrator');

  const recruited = applyLiubiao196Command(appointed, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  assert.equal(recruited.cities.find((city) => city.id === 'xiangyang')?.mobilizedPopulationPercent, 5);
  assert.throws(() => applyLiubiao196Command(appointed, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1201, cavalry: 0, officerId: 'liu-biao' }), /ten percent/);
});

test('new scenario saves and restores without changing state', () => {
  const state = createLiubiao196State(10);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
});

test('a supplied campaign travels by road, resolves automatically, and captures the target', () => {
  const state = createLiubiao196State(11);
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 900, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 900, cavalry: 0, navy: 0, food: 900 });
  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);

  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'liu-biao');
  assert.ok(resolved.notifications.some((notification) => notification.kind === 'battle-complete' && notification.pause));
});

test('diplomatic proposals can be deferred for one month and then expire', () => {
  const state = createLiubiao196State(12);
  const proposed = applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', action: 'alliance' });
  const deferred = applyLiubiao196Command(proposed, { type: 'respond-diplomacy', proposalId: proposed.proposals[0].id, response: 'defer' });
  const expired = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), deferred);

  assert.equal(expired.proposals.length, 0);
  assert.ok(expired.notifications.some((notification) => notification.kind === 'diplomacy' && notification.pause));
});