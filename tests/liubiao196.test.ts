import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  liubiao196MaxMobilizedPopulationPercent,
  planLiubiao196Recruitment,
  serializeLiubiao196State
} from '../src/simulation/liubiao196';
import type { Liubiao196State } from '../src/simulation/liubiao196';

test('Liubiao 196 scenario starts with the focused day-level Jingzhou map', () => {
  const state = createLiubiao196State(196);

  assert.deepEqual(state.date, { year: 196, month: 1, day: 1 });
  assert.equal(state.cities.length, 7);
  assert.deepEqual(new Set(state.cities.map((city) => city.region)), new Set(['Jingzhou']));
  assert.equal(state.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'zhang-xiu');
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'liu-biao').length, 6);
  assert.equal(state.court.capital, 'changan');
});

test('daily advancement is deterministic and monthly growth and taxation occur at the month boundary', () => {
  const state = createLiubiao196State(8);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  const repeated = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(8));

  assert.deepEqual(advanced, repeated);
  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
  assert.equal(advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold + 88);
  assert.equal(advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food + 50);
  assert.equal(advanced.cities.find((city) => city.id === 'xiangyang')?.population, 12018);
  const fullyMobilized = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, mobilizedPopulationPercent: 20 } : city) };
  const advancedFullyMobilized = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), fullyMobilized);
  assert.equal(advancedFullyMobilized.cities.find((city) => city.id === 'xiangyang')?.population, 12010);
  assert.equal(getLiubiao196CityPublicOrder(fullyMobilized.cities.find((city) => city.id === 'xiangyang')!), 60);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(fullyMobilized.cities.find((city) => city.id === 'xiangyang')!), 0.09);
});

test('non-player factions recruit deterministically at the monthly strategy phase', () => {
  const initial = createLiubiao196State(18);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);
  const repeated = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(18));

  assert.deepEqual(advanced, repeated);
  assert.equal(advanced.cities.find((city) => city.id === 'wancheng')?.movableGarrison, 220);
  assert.equal(advanced.factions.find((item) => item.id === 'zhang-xiu')?.resources.gold, 798);
  assert.equal(advanced.factions.find((item) => item.id === 'zhang-xiu')?.resources.food, 2391);
});

test('an NPC faction launches a funded campaign against its weakest winnable neighbor', () => {
  const initial = createLiubiao196State(19);
  const advanced = Array.from({ length: 155 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);

  assert.equal(advanced.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'zhang-xiu');
  assert.equal(advanced.cities.find((city) => city.id === 'xiangyang')?.movableGarrison, 1090);
  assert.ok(advanced.notifications.some((notification) => notification.kind === 'battle-complete'));
});

test('appointment records an office and recruitment respects the twenty-percent ceiling', () => {
  const state = createLiubiao196State(9);
  const appointed = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangxia', office: 'administrator' });
  const caiMao = appointed.persons.find((person) => person.id === 'cai-mao')!;
  assert.equal(caiMao.cityId, 'jiangxia');
  assert.equal(caiMao.office, 'administrator');

  const funded = { ...appointed, factions: appointed.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { gold: 10000, food: 10000 } } : item) };
  const recruited = applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  assert.equal(recruited.cities.find((city) => city.id === 'xiangyang')?.mobilizedPopulationPercent, 5);
  const fullyRecruited = applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 2400, cavalry: 0, officerId: 'liu-biao' });
  assert.equal(fullyRecruited.cities.find((city) => city.id === 'xiangyang')?.mobilizedPopulationPercent, liubiao196MaxMobilizedPopulationPercent);
  assert.throws(() => applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 2401, cavalry: 0, officerId: 'liu-biao' }), /twenty percent/);
});

test('muster orders allocate by city capacity and apply atomically', () => {
  const state = createLiubiao196State(9);
  const allocations = planLiubiao196Recruitment(state, 'liu-biao', 5, ['xiangyang'], 25);
  assert.equal(allocations.reduce((total, item) => total + item.infantry, 0), 450);
  assert.equal(allocations.reduce((total, item) => total + item.cavalry, 0), 150);
  assert.ok(allocations.every((item) => state.cities.find((city) => city.id === item.cityId)?.ownerFactionId === 'liu-biao'));

  const mustered = applyLiubiao196Command(state, { type: 'recruit-muster', factionId: 'liu-biao', allocations });
  assert.equal(mustered.cities.reduce((total, city) => total + city.movableGarrison, 0), 600);
  assert.equal(mustered.factions.find((item) => item.id === 'liu-biao')!.resources.gold, 300);
  assert.throws(() => applyLiubiao196Command(state, { type: 'recruit-muster', factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 0, cavalry: 500 }] }), /insufficient gold or food/);
  assert.throws(() => applyLiubiao196Command(state, { type: 'recruit-muster', factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 2401, cavalry: 0 }] }), /twenty percent/);
  assert.equal(state.cities.reduce((total, city) => total + city.movableGarrison, 0), 0);

  const excludingXiangyang = planLiubiao196Recruitment(state, 'liu-biao', 5, state.cities.filter((city) => city.id !== 'xiangyang').map((city) => city.id));
  assert.ok(excludingXiangyang.every((item) => item.cityId !== 'xiangyang'));

  const partlyMobilized = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, mobilizedPopulationPercent: 5 } : city) };
  const topUp = planLiubiao196Recruitment(partlyMobilized, 'liu-biao', 10, ['xiangyang']);
  assert.equal(topUp[0]?.infantry, 600);
  assert.deepEqual(planLiubiao196Recruitment(partlyMobilized, 'liu-biao', 5, ['xiangyang']), []);
});

test('new scenario saves and restores without changing state', () => {
  const state = createLiubiao196State(10);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  const oldVersion = JSON.parse(serializeLiubiao196State(state));
  oldVersion.version = 3;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(oldVersion)), /unsupported version/);
  const previousVersion = JSON.parse(serializeLiubiao196State(state));
  previousVersion.version = 4;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(previousVersion)), state);
  const brokenReference = JSON.parse(serializeLiubiao196State(state));
  brokenReference.cities[0].ownerFactionId = 'missing-faction';
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(brokenReference)), /invalid state data/);
});

test('save loading rejects diplomacy timers inconsistent with the saved date', () => {
  let state = applyLiubiao196Command(createLiubiao196State(14), { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance' });
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 5 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  const corrupted = JSON.parse(serializeLiubiao196State(state));
  corrupted.proposals[0].daysRemaining = 30;

  assert.throws(() => deserializeLiubiao196State(JSON.stringify(corrupted)), /invalid state data/);
});

test('a supplied campaign travels by road, resolves automatically, and captures the target', () => {
  let state = createLiubiao196State(11);
  while (state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold < 1200 || state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food < 2400) {
    state = applyLiubiao196Command(state, { type: 'advance-day' });
  }
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 1200 });
  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);

  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'liu-biao');
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.movableGarrison, 1200);
  assert.ok(resolved.notifications.some((notification) => notification.kind === 'battle-complete' && notification.pause));
});

test('capturing every Jingzhou city completes Liu Biao ambition without ending the sandbox', () => {
  let state = createLiubiao196State(21);
  assert.deepEqual(state.ambition, { id: 'unify-jingzhou', title: '据有荆州', status: 'active', completedDate: null });
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  state = applyLiubiao196Command(state, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 1200 });
  state = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.deepEqual(state.ambition, { id: 'unify-jingzhou', title: '据有荆州', status: 'completed', completedDate: state.date });
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'liu-biao').length, 7);
  assert.equal(state.campaigns.length, 0);
  assert.ok(state.notifications.some((notification) => notification.kind === 'ambition-complete'));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
});

test('a failed campaign returns its troops without changing ownership', () => {
  const state = createLiubiao196State(13);
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 600 });
  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);

  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'zhang-xiu');
  assert.equal(resolved.cities.find((city) => city.id === 'xiangyang')?.movableGarrison, 600);
});

test('save loading rejects a campaign whose route has no road', () => {
  const recruited = applyLiubiao196Command(createLiubiao196State(17), { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 600 });
  const broken = JSON.parse(serializeLiubiao196State(launched));
  broken.campaigns[0].targetCityId = 'wuling';

  assert.throws(() => deserializeLiubiao196State(JSON.stringify(broken)), /invalid state data/);
});

test('player diplomacy proposals can be withdrawn or expire after 31 days', () => {
  let state = createLiubiao196State(12);
  state = applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance' });
  const withdrawnId = state.proposals[0]!.id;
  assert.deepEqual(state.proposals[0]!.createdDate, state.date);
  assert.deepEqual(state.proposals[0]!.expiresDate, { year: 196, month: 2, day: 1 });
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = applyLiubiao196Command(state, { type: 'withdraw-diplomacy', proposalId: withdrawnId });
  assert.equal(state.proposals[0]!.status, 'withdrawn');

  state = applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance' });
  const expiringId = state.proposals[1]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 30 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.status, 'pending');
  state = applyLiubiao196Command(state, { type: 'advance-day' });

  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.status, 'expired');
  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.daysRemaining, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
});

test('a fixed incoming diplomacy offer can be accepted, rejected, or deferred', () => {
  const initial = createLiubiao196State(15);
  const offerState = Array.from({ length: 4 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);
  const proposal = offerState.proposals.find((item) => item.id === 'proposal-incoming-cao-cao-196')!;
  assert.deepEqual(offerState.date, { year: 196, month: 1, day: 5 });
  assert.equal(proposal.status, 'pending');
  assert.ok(offerState.notifications.some((notification) => notification.id === `diplomacy-${proposal.id}` && notification.pause));

  const deferred = applyLiubiao196Command(offerState, { type: 'acknowledge-notification', notificationId: `diplomacy-${proposal.id}` });
  assert.equal(deferred.proposals[0]!.status, 'pending');
  const accepted = applyLiubiao196Command(offerState, { type: 'respond-diplomacy', proposalId: proposal.id, response: 'accept' });
  const rejected = applyLiubiao196Command(offerState, { type: 'respond-diplomacy', proposalId: proposal.id, response: 'reject' });
  assert.equal(accepted.proposals[0]!.status, 'accepted');
  assert.equal(rejected.proposals[0]!.status, 'rejected');
  assert.equal(accepted.notifications.length, 0);
  assert.equal(rejected.notifications.length, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(accepted)), accepted);
  assert.throws(() => applyLiubiao196Command(accepted, { type: 'respond-diplomacy', proposalId: proposal.id, response: 'reject' }), /pending diplomacy proposal/);
});