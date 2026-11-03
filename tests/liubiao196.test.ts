import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196CampaignFoodRequirement,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  getLiubiao196CityYields,
  getLiubiao196FriendlyRoute,
  getLiubiaoPersonRelation,
  getLiubiao196TransferFoodRequirement,
  isLiubiao196PlayerNotification,
  liubiao196Roads,
  liubiao196MaxMobilizedPopulationPercent,
  planLiubiao196Recruitment,
  serializeLiubiao196State
} from '../src/simulation/liubiao196';
import type { Liubiao196State } from '../src/simulation/liubiao196';
import { randomEventCatalog } from '../src/simulation/eventCatalog';

test('Liubiao 196 scenario starts with all nine provinces and a connected strategic city map', () => {
  const state = createLiubiao196State(196);

  assert.deepEqual(state.date, { year: 196, month: 1, day: 1 });
  assert.equal(state.cities.length, 32);
  assert.deepEqual(new Set(state.cities.map((city) => city.region)), new Set([
    'Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'
  ]));
  assert.ok(state.factions.some((faction) => faction.id === 'liu-bei'));
  assert.equal(state.cities.find((city) => city.id === 'xuchang')?.ownerFactionId, 'cao-cao');
  assert.equal(state.cities.find((city) => city.id === 'jianye')?.ownerFactionId, 'sun-quan');
  assert.equal(state.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'zhang-xiu');
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'liu-biao').length, 3);
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'zhang-xiu').length, 1);
  assert.equal(state.cities.find((city) => city.id === 'jiangxia')?.ownerFactionId, 'huang-zu');
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'huang-zu').length, 1);
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'jingnan-gentry').length, 2);
  assert.equal(state.factions.find((faction) => faction.id === 'huang-zu')?.resources.food, 1800);
  assert.equal(state.court.capital, 'changan');
  assert.ok(state.cities.every((city) => city.fixedGarrison === 300 && city.movableGarrison === 0));

  const cityIds = new Set(state.cities.map((city) => city.id));
  assert.ok(liubiao196Roads.every(([from, to]) => cityIds.has(from) && cityIds.has(to)));
  const reached = new Set(['xiangyang']);
  while (true) {
    const newlyReached = liubiao196Roads.flatMap(([from, to]) => reached.has(from) && !reached.has(to) ? [to]
      : reached.has(to) && !reached.has(from) ? [from] : []);
    if (newlyReached.length === 0) break;
    for (const cityId of newlyReached) reached.add(cityId);
  }
  assert.equal(reached.size, state.cities.length);
});

test('daily advancement is deterministic and monthly growth and taxation occur at the month boundary', () => {
  const state = createLiubiao196State(8);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  const repeated = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(8));

  assert.deepEqual(advanced, repeated);
  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
  assert.equal(advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold + 48);
  assert.equal(advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food + 28);
  assert.equal(advanced.cities.find((city) => city.id === 'xiangyang')?.population, 12016);
  const fullyMobilized = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, mobilizedPopulationPercent: 20 } : city) };
  const advancedFullyMobilized = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), fullyMobilized);
  assert.equal(advancedFullyMobilized.cities.find((city) => city.id === 'xiangyang')?.population, 12009);
  assert.equal(getLiubiao196CityPublicOrder(fullyMobilized.cities.find((city) => city.id === 'xiangyang')!), 60);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(fullyMobilized.cities.find((city) => city.id === 'xiangyang')!), 0.09);
  const preRelationVersion = JSON.parse(serializeLiubiao196State(state));
  preRelationVersion.version = 10;
  delete preRelationVersion.personRelations;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(preRelationVersion)), state);
});

test('Jingzhou tension triggers deterministically on February 1 and applies its regional effects', () => {
  const initial = createLiubiao196State(18);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    initial
  );
  const xiangyang = advanced.cities.find((item) => item.id === 'xiangyang')!;

  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
  assert.deepEqual(advanced.historicalEvent, {
    id: 'jingzhou-tension-196',
    status: 'active',
    checkedDate: { year: 196, month: 2, day: 1 },
    endsDate: { year: 197, month: 2, day: 1 }
  });
  assert.equal(advanced.notifications.find((item) => item.id === 'event-jingzhou-tension-196')?.pause, true);
  assert.equal(getLiubiao196CityPublicOrder(xiangyang, true), 90);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(xiangyang, true), 0.135);
  assert.equal(getLiubiao196CampaignFoodRequirement(advanced, 'xiangyang', 'wancheng', 600), 660);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(advanced)), advanced);
});

test('Jingzhou tension is permanently missed when the northern gate condition fails at its check date', () => {
  const initial = createLiubiao196State(18);
  const wanchengTaken = {
    ...initial,
    cities: initial.cities.map((item) => item.id === 'wancheng' ? { ...item, ownerFactionId: 'liu-biao' } : item)
  };
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    wanchengTaken
  );

  assert.equal(advanced.historicalEvent.status, 'missed');
  assert.equal(advanced.notifications.some((item) => item.id === 'event-jingzhou-tension-196'), false);

  const oneMoreMonth = Array.from({ length: 28 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    advanced
  );
  assert.equal(oneMoreMonth.historicalEvent.status, 'missed');
});

test('Jingzhou tension ends early once Liu Biao controls the northern corridor', () => {
  const initial = createLiubiao196State(18);
  const active = Array.from({ length: 31 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    initial
  );
  const corridorSecured = {
    ...active,
    campaigns: [],
    cities: active.cities.map((item) => ['xiangyang', 'xinye', 'wancheng'].includes(item.id)
      ? { ...item, ownerFactionId: 'liu-biao' } : item)
  };
  const ended = applyLiubiao196Command(corridorSecured, { type: 'advance-day' });

  assert.equal(ended.historicalEvent.status, 'ended');
  assert.equal(getLiubiao196CityPublicOrder(ended.cities.find((item) => item.id === 'xiangyang')!, false), 100);
  assert.equal(getLiubiao196CampaignFoodRequirement(ended, 'xiangyang', 'wancheng', 600), 600);
});

test('random event catalog contains exactly twenty-five two-choice events', () => {
  assert.equal(randomEventCatalog.length, 25);
  assert.equal(new Set(randomEventCatalog.map((event) => event.id)).size, 25);
  assert.ok(randomEventCatalog.every((event) => event.choices.length === 2));
});

test('monthly random events are deterministic, pause for a choice, and persist resolution', () => {
  const startingState = (seed: number): Liubiao196State => ({
    ...createLiubiao196State(seed),
    date: { year: 196, month: 3, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'missed',
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
    }
  });
  let eventState: Liubiao196State | undefined;
  for (let seed = 1; seed <= 1000 && !eventState; seed += 1) {
    const candidate = applyLiubiao196Command(startingState(seed), { type: 'advance-day' });
    if (candidate.notifications.some((item) => item.eventChoices)) eventState = candidate;
  }
  assert.ok(eventState);
  const pendingNotification = eventState.notifications.find((item) => item.eventChoices)!;
  const restored = deserializeLiubiao196State(serializeLiubiao196State(eventState));
  assert.deepEqual(restored, eventState);
  assert.deepEqual(applyLiubiao196Command(startingState(eventState.seed), { type: 'advance-day' }), eventState);
  assert.equal(pendingNotification.pause, true);
  assert.throws(() => applyLiubiao196Command(eventState!, {
    type: 'acknowledge-notification', notificationId: pendingNotification.id
  }), /requires a choice/);
  assert.throws(() => applyLiubiao196Command(eventState, {
    type: 'resolve-random-event', notificationId: pendingNotification.id, choiceId: 'invalid-choice'
  }), /choice does not exist/);

  const choice = pendingNotification.eventChoices![0]!;
  const definition = randomEventCatalog.find((item) => item.id === pendingNotification.eventId)!;
  const effect = definition.choices.find((item) => item.id === choice.id)!.effect;
  const cityBefore = eventState.cities.find((item) => item.id === pendingNotification.eventCityId)!;
  const factionBefore = eventState.factions.find((item) => item.id === 'liu-biao')!;
  const resolved = applyLiubiao196Command(eventState, {
    type: 'resolve-random-event', notificationId: pendingNotification.id, choiceId: choice.id
  });
  assert.equal(resolved.notifications.some((item) => item.id === pendingNotification.id), false);
  assert.equal(resolved.randomEventHistory[0]?.status, 'resolved');
  assert.equal(resolved.randomEventHistory[0]?.choiceId, choice.id);
  assert.equal(resolved.cities.find((item) => item.id === cityBefore.id)?.population, Math.max(1, cityBefore.population + (effect.population ?? 0)));
  assert.equal(resolved.cities.find((item) => item.id === cityBefore.id)?.fort, Math.max(0, Math.min(100, cityBefore.fort + (effect.fort ?? 0))));
  assert.equal(resolved.cities.find((item) => item.id === cityBefore.id)?.movableGarrison, Math.max(0, cityBefore.movableGarrison + (effect.soldiers ?? 0)));
  assert.equal(resolved.factions.find((item) => item.id === 'liu-biao')?.resources.gold, Math.max(0, factionBefore.resources.gold + (effect.gold ?? 0)));
  assert.equal(resolved.factions.find((item) => item.id === 'liu-biao')?.resources.food, Math.max(0, factionBefore.resources.food + (effect.food ?? 0)));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  assert.throws(() => applyLiubiao196Command(resolved, {
    type: 'resolve-random-event', notificationId: pendingNotification.id, choiceId: choice.id
  }), /notification does not exist/);
});

test('Zhang Xiu submission transfers Wancheng only when the historical prerequisites hold', () => {
  const state = {
    ...createLiubiao196State(19),
    date: { year: 198, month: 12, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    }
  };
  const submitted = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(submitted.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'triggered');
  assert.equal(submitted.cities.find((item) => item.id === 'wancheng')?.ownerFactionId, 'cao-cao');
  assert.equal(submitted.persons.find((item) => item.id === 'jia-xu')?.factionId, 'cao-cao');
  const notice = submitted.notifications.find((item) => item.id === 'event-zhang-xiu-submits-199')!;
  assert.equal(notice.pause, false);
  assert.equal(isLiubiao196PlayerNotification(submitted, notice), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(submitted)), submitted);

  const blocked = {
    ...state,
    cities: state.cities.map((item) => item.id === 'wancheng' ? { ...item, ownerFactionId: 'liu-biao' } : item)
  };
  const missed = applyLiubiao196Command(blocked, { type: 'advance-day' });
  assert.equal(missed.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'missed');
  assert.equal(missed.cities.find((item) => item.id === 'wancheng')?.ownerFactionId, 'liu-biao');
});

test('the Liu Bei event is missed when the person is absent and does not fabricate characters', () => {
  const state = {
    ...createLiubiao196State(20),
    date: { year: 200, month: 12, day: 31 },
    persons: createLiubiao196State(20).persons.filter((person) => person.id !== 'liu-bei'),
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    },
    historicalEvents: createLiubiao196State(20).historicalEvents.map((event) => event.id === 'zhang-xiu-submits-199'
      ? { ...event, status: 'missed' as const, checkedDate: { year: 199, month: 1, day: 1 } }
      : event)
  };
  const arrivedDate = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(arrivedDate.historicalEvents.find((event) => event.id === 'liu-bei-arrives-201')?.status, 'missed');
  assert.equal(arrivedDate.persons.some((person) => person.id === 'liu-bei'), false);
  assert.equal(arrivedDate.cities.find((item) => item.id === 'xinye')?.ownerFactionId, 'liu-biao');
});

test('the Jiangxia event transfers the city and records Huang Zu death only when prerequisites hold', () => {
  const dateOf = (year: number, month: number, day: number) => ({ year, month, day });
  const state: Liubiao196State = {
    ...createLiubiao196State(21),
    date: dateOf(208, 2, 29),
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'ended',
      checkedDate: dateOf(196, 2, 1), endsDate: dateOf(197, 2, 1)
    },
    successionEvent: { id: 'cai-intervention-207', status: 'missed', checkedDate: dateOf(207, 1, 1) },
    historicalEvents: [
      { id: 'zhang-xiu-submits-199', status: 'missed', checkedDate: dateOf(199, 1, 1) },
      { id: 'liu-bei-arrives-201', status: 'missed', checkedDate: dateOf(201, 1, 1) },
      { id: 'cai-intervention-207', status: 'missed', checkedDate: dateOf(207, 1, 1) },
      { id: 'sun-quan-takes-jiangxia-208', status: 'unseen', checkedDate: null },
      { id: 'cao-cao-south-208', status: 'unseen', checkedDate: null }
    ]
  };
  const captured = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(captured.historicalEvents.find((event) => event.id === 'sun-quan-takes-jiangxia-208')?.status, 'triggered');
  assert.equal(captured.cities.find((item) => item.id === 'jiangxia')?.ownerFactionId, 'sun-quan');
  assert.equal(captured.persons.find((person) => person.id === 'huang-zu')?.status, 'deceased');
  const notice = captured.notifications.find((item) => item.id === 'event-sun-quan-takes-jiangxia-208')!;
  assert.equal(notice.pause, false);
  assert.equal(isLiubiao196PlayerNotification(captured, notice), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(captured)), captured);

  const missingPrerequisite = {
    ...state,
    persons: state.persons.map((person) => person.id === 'huang-zu'
      ? { ...person, status: 'deceased' as const, deathDate: dateOf(208, 2, 1) }
      : person)
  };
  const missed = applyLiubiao196Command(missingPrerequisite, { type: 'advance-day' });
  assert.equal(missed.historicalEvents.find((event) => event.id === 'sun-quan-takes-jiangxia-208')?.status, 'missed');
  assert.equal(missed.cities.find((item) => item.id === 'jiangxia')?.ownerFactionId, 'huang-zu');
  assert.equal(missed.notifications.some((item) => item.id === 'event-sun-quan-takes-jiangxia-208'), false);
});

test('Cao Cao launches a normal campaign south only when a valid force and supply route exist', () => {
  const dateOf = (year: number, month: number, day: number) => ({ year, month, day });
  const base = createLiubiao196State(22);
  const state: Liubiao196State = {
    ...base,
    date: dateOf(208, 8, 31),
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'ended',
      checkedDate: dateOf(196, 2, 1), endsDate: dateOf(197, 2, 1)
    },
    successionEvent: { id: 'cai-intervention-207', status: 'missed', checkedDate: dateOf(207, 1, 1) },
    historicalEvents: [
      { id: 'zhang-xiu-submits-199', status: 'missed', checkedDate: dateOf(199, 1, 1) },
      { id: 'liu-bei-arrives-201', status: 'missed', checkedDate: dateOf(201, 1, 1) },
      { id: 'cai-intervention-207', status: 'missed', checkedDate: dateOf(207, 1, 1) },
      { id: 'sun-quan-takes-jiangxia-208', status: 'missed', checkedDate: dateOf(208, 3, 1) },
      { id: 'cao-cao-south-208', status: 'unseen', checkedDate: null }
    ],
    cities: base.cities.map((item) => item.id === 'wancheng'
      ? { ...item, ownerFactionId: 'cao-cao', movableGarrison: 10000 }
      : item),
    persons: base.persons.map((item) => item.factionId === 'zhang-xiu' ? { ...item, factionId: 'cao-cao' } : item),
    factions: base.factions.map((item) => item.id === 'cao-cao'
      ? { ...item, resources: { ...item.resources, food: 10000 } }
      : item)
  };
  const attacked = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(attacked.historicalEvents.find((event) => event.id === 'cao-cao-south-208')?.status, 'triggered');
  assert.equal(attacked.campaigns.some((campaign) => campaign.factionId === 'cao-cao'
    && campaign.fromCityId === 'wancheng' && campaign.targetCityId === 'xiangyang'), true);
  assert.ok(attacked.notifications.some((item) => item.id === 'event-cao-cao-south-208' && item.pause));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(attacked)), attacked);

  const underfunded = {
    ...state,
    cities: state.cities.map((item) => item.id === 'wancheng' ? { ...item, movableGarrison: 0 } : item),
    factions: state.factions.map((item) => item.id === 'cao-cao'
      ? { ...item, resources: { ...item.resources, food: 0 } }
      : item)
  };
  const missed = applyLiubiao196Command(underfunded, { type: 'advance-day' });
  assert.equal(missed.historicalEvents.find((event) => event.id === 'cao-cao-south-208')?.status, 'missed');
  assert.equal(missed.campaigns.some((campaign) => campaign.factionId === 'cao-cao'), false);
  assert.equal(missed.notifications.some((item) => item.id === 'event-cao-cao-south-208'), false);
});

test('version 11 saves migrate characters, bloc membership, and heir politics without replaying history', () => {
  const oldSave = JSON.parse(serializeLiubiao196State(createLiubiao196State(45)));
  oldSave.version = 11;
  oldSave.factions = oldSave.factions.filter((faction: { id: string }) => faction.id !== 'sun-quan');
  delete oldSave.historicalEvents;
  delete oldSave.randomEventHistory;
  delete oldSave.designatedHeirPersonId;
  delete oldSave.successionEvent;
  delete oldSave.politicalBlocs;
  oldSave.persons = oldSave.persons.filter((person: { id: string }) => !['cai-lady', 'liu-qi', 'liu-cong'].includes(person.id));
  for (const person of oldSave.persons) delete person.politicalBlocId;

  const migrated = deserializeLiubiao196State(JSON.stringify(oldSave));
  assert.equal(migrated.version, 16);
  assert.ok(migrated.factions.some((faction) => faction.id === 'sun-quan'));
  assert.equal(migrated.historicalEvents.every((event) => event.status === 'unseen'), true);
  assert.deepEqual(migrated.randomEventHistory, []);
  assert.equal(migrated.designatedHeirPersonId, 'liu-qi');
  assert.equal(migrated.successionEvent.status, 'unseen');
  assert.equal(migrated.politicalBlocs.length, 3);
  assert.ok(migrated.persons.some((person) => person.id === 'cai-lady' && person.politicalBlocId === 'cai-aligned'));
  assert.ok(migrated.persons.some((person) => person.id === 'liu-qi' && person.politicalBlocId === 'liu-qi-aligned'));

  const inheritedOldSave = JSON.parse(JSON.stringify(oldSave));
  inheritedOldSave.date = { year: 208, month: 1, day: 2 };
  inheritedOldSave.rulerPersonId = 'liu-cong';
  inheritedOldSave.playerPersonId = 'liu-cong';
  inheritedOldSave.factions.find((faction: { id: string }) => faction.id === 'liu-biao').name = '刘琮';
  const oldLiuBiao = inheritedOldSave.persons.find((person: { id: string }) => person.id === 'liu-biao');
  oldLiuBiao.status = 'deceased';
  oldLiuBiao.deathDate = { year: 208, month: 1, day: 1 };
  oldLiuBiao.successorId = 'liu-cong';
  const inheritedMigration = deserializeLiubiao196State(JSON.stringify(inheritedOldSave));
  assert.equal(inheritedMigration.successionEvent.status, 'triggered');
  assert.equal(inheritedMigration.designatedHeirPersonId, 'liu-cong');
  assert.equal(inheritedMigration.persons.find((person) => person.id === 'liu-qi')?.loyalty, 0);
  assert.equal(inheritedMigration.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 75);
  assert.equal(inheritedMigration.politicalBlocs.find((bloc) => bloc.id === 'liu-qi-aligned')?.support, 37);

  const malformed = JSON.parse(serializeLiubiao196State(migrated));
  malformed.politicalBlocs[0].support = 101;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(malformed)), /invalid state data/);
});

test('version 13 saves gain the expanded nine-province world without losing Jingzhou state', () => {
  const oldSave = JSON.parse(serializeLiubiao196State(createLiubiao196State(46)));
  oldSave.version = 13;
  const expansionFactionIds = ['liu-bei', 'yuan-shu', 'kong-rong', 'qingzhou-turbans', 'lu-bu', 'liu-yao', 'ma-teng', 'han-sui', 'liu-yan', 'zhang-lu'];
  const expansionPersonIds = ['liu-bei', 'cao-cao', 'yuan-shao', 'sun-quan', 'yuan-shu', 'kong-rong', 'lu-bu', 'liu-yao', 'ma-teng', 'han-sui', 'liu-yan', 'zhang-lu', 'qingzhou-commander'];
  oldSave.cities = oldSave.cities.filter((city: { region: string }) => city.region === 'Jingzhou');
  oldSave.factions = oldSave.factions.filter((faction: { id: string }) => !expansionFactionIds.includes(faction.id));
  oldSave.persons = oldSave.persons.filter((person: { id: string }) => !expansionPersonIds.includes(person.id));

  const migrated = deserializeLiubiao196State(JSON.stringify(oldSave));
  assert.equal(migrated.version, 16);
  assert.equal(migrated.cities.length, 32);
  assert.equal(migrated.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'liu-biao');
  assert.ok(migrated.cities.some((city) => city.id === 'ye' && city.region === 'Jizhou'));
  assert.ok(migrated.persons.some((person) => person.id === 'liu-bei' && person.cityId === 'pengcheng'));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);
});

test('simulation retains only the most recent 500 log entries', () => {
  const initial = { ...createLiubiao196State(25), log: Array.from({ length: 501 }, (_, index) => `记录${index}`) };
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });

  assert.equal(advanced.log.length, 500);
  assert.equal(advanced.log[0], '记录1');
  assert.equal(advanced.log.at(-1), '记录500');
});

test('September settlement uses the same monthly food yield without a seasonal harvest', () => {
  const initial = { ...createLiubiao196State(23), date: { year: 196, month: 8, day: 31 } };
  const settled = applyLiubiao196Command(initial, { type: 'advance-day' });

  assert.deepEqual(settled.date, { year: 196, month: 9, day: 1 });
  assert.equal(settled.factions.find((item) => item.id === 'liu-biao')?.resources.food, 2428);
  assert.ok(settled.log.some((entry) => entry.includes('月度税收、人口增长')));
});

test('monthly NPC strategy responds to Jingzhou tension and remains deterministic', () => {
  const initial = createLiubiao196State(18);
  const advanced = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);
  const repeated = Array.from({ length: 31 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(18));

  assert.deepEqual(advanced, repeated);
  assert.equal(advanced.historicalEvent.status, 'active');
  assert.equal(advanced.successionEvent.status, 'unseen');
  assert.equal(advanced.cities.find((city) => city.id === 'wancheng')?.movableGarrison, 77);
  assert.equal(advanced.cities.find((city) => city.id === 'jiangxia')?.movableGarrison, 240);
  assert.equal(advanced.persons.find((person) => person.id === 'jia-xu')?.office, 'administrator');
  assert.equal(advanced.persons.find((person) => person.id === 'jia-xu')?.cityId, 'wancheng');
  assert.equal(advanced.persons.find((person) => person.id === 'huang-zu')?.office, 'administrator');
  assert.equal(advanced.proposals.length, 0);
  assert.equal(advanced.notifications.some((item) => item.id === 'event-jingzhou-tension-196' && item.pause), true);
});

test('NPC prioritizes exposed cities when shared recruitment funds are limited', () => {
  const state = createLiubiao196State(27);
  const jingnanCities = state.cities.filter((city) => city.ownerFactionId === 'jingnan-gentry').reverse();
  const initial = {
    ...state,
    date: { year: 196, month: 1, day: 31 },
    cities: [...state.cities.filter((city) => city.ownerFactionId !== 'jingnan-gentry'), ...jingnanCities],
    factions: state.factions.map((faction) => faction.id === 'jingnan-gentry'
      ? { ...faction, resources: { gold: 100, food: 100 } }
      : faction)
  };
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });

  assert.equal(advanced.cities.find((city) => city.id === 'changsha')?.movableGarrison, 114);
  assert.equal(advanced.cities.find((city) => city.id === 'wuling')?.movableGarrison, 0);
  assert.equal(advanced.factions.find((faction) => faction.id === 'jingnan-gentry')?.resources.food, 0);
});

test('NPC launches and resolves a deterministic winnable adjacent campaign', () => {
  const initial = createLiubiao196State(19);
  const advanced = Array.from({ length: 155 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);
  const repeated = Array.from({ length: 155 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), createLiubiao196State(19));

  assert.deepEqual(advanced, repeated);
  assert.equal(advanced.campaigns.length, 0);
  const report = advanced.notifications.find((notification) => notification.kind === 'battle-complete')?.battleReport;
  assert.ok(report);
  assert.ok(advanced.factions.some((faction) => faction.id === report.attackerFactionId));
  assert.equal(report?.won, true);
});

test('foreign battle reports stay non-blocking while player attacks and defenses remain relevant after ownership changes', () => {
  const initial = createLiubiao196State(196);
  const resolved = applyLiubiao196Command({
    ...initial,
    campaigns: [{
      id: 'foreign-battle', factionId: 'cao-cao', fromCityId: 'xuchang', targetCityId: 'runan',
      commanderId: 'cao-cao', deputyId: 'cao-cao', infantry: 1000, cavalry: 0, navy: 0, food: 1000, remainingDays: 1
    }]
  }, { type: 'advance-day' });
  const notice = resolved.notifications.find((notification) => notification.kind === 'battle-complete')!;
  assert.ok(notice.battleReport);
  assert.equal(notice.pause, false);
  assert.equal(isLiubiao196PlayerNotification(resolved, notice), false);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.equal(isLiubiao196PlayerNotification(restored, { ...notice, pause: true }), false);
  for (const [attackerFactionId, defenderFactionId] of [['liu-biao', 'cao-cao'], ['cao-cao', 'liu-biao']]) {
    assert.equal(isLiubiao196PlayerNotification(restored, {
      ...notice, battleReport: { ...notice.battleReport!, attackerFactionId, defenderFactionId }
    }), true);
  }
});

test('foreign notices do not suppress monthly player random events, including legacy blocking notices', () => {
  const initial: Liubiao196State = {
    ...createLiubiao196State(196),
    date: { year: 196, month: 3, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
    }
  };
  let triggered = false;
  for (let seed = 1; seed <= 1000; seed += 1) {
    const state = { ...initial, seed, rngState: seed };
    const withoutNotice = applyLiubiao196Command(state, { type: 'advance-day' });
    if (!withoutNotice.notifications.some((notification) => notification.eventChoices)) continue;
    const withNotice = applyLiubiao196Command({
      ...state,
      notifications: [{ id: 'event-zhang-xiu-submits-199', kind: 'event', title: '张绣归附曹操', pause: true }]
    }, { type: 'advance-day' });
    assert.deepEqual(withNotice.randomEventHistory, withoutNotice.randomEventHistory);
    assert.equal(withNotice.rngState, withoutNotice.rngState);
    assert.ok(withNotice.notifications.some((notification) => notification.eventChoices));
    triggered = true;
    break;
  }
  assert.equal(triggered, true);
});

test('NPC sends only the minimum winning force and keeps surplus troops in the source city', () => {
  const state = createLiubiao196State(20);
  const initial = {
    ...state,
    date: { year: 196, month: 1, day: 31 },
    cities: state.cities.map((city) => city.id === 'wancheng'
      ? { ...city, movableGarrison: 1400, mobilizedPopulationPercent: 1400 / city.population * 100 }
      : city)
  };
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });
  const campaign = advanced.campaigns.find((item) => item.factionId === 'zhang-xiu' && item.fromCityId === 'wancheng');

  assert.ok(campaign);
  const target = advanced.cities.find((city) => city.id === campaign.targetCityId)!;
  const commander = advanced.persons.find((person) => person.id === campaign.commanderId)!;
  const defense = target.fixedGarrison + target.movableGarrison + Math.floor(target.fixedGarrison * target.fort / 100);
  let minimumWinningForce = 1;
  while (Math.floor(minimumWinningForce * (1 + commander.leadership / 100)) < defense) minimumWinningForce += 1;
  assert.equal(campaign.infantry, minimumWinningForce);
  const remainingGarrison = advanced.cities.find((city) => city.id === 'wancheng')?.movableGarrison ?? 0;
  assert.ok(remainingGarrison > 0);
  assert.ok(remainingGarrison + campaign.infantry >= 1400);
});

test('NPC recruits a legal last-day defense before an incoming campaign resolves', () => {
  const state = createLiubiao196State(22);
  const defended = {
    ...state,
    cities: state.cities.map((city) => city.id === 'jiangxia'
      ? { ...city, fixedGarrison: 500, movableGarrison: 1100, mobilizedPopulationPercent: 13.75 }
      : city)
  };
  const recruited = applyLiubiao196Command(defended, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao'
  });
  const launched = applyLiubiao196Command(recruited, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangxia',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 1200
  });
  const approaching = applyLiubiao196Command(launched, { type: 'advance-day' });
  assert.equal(approaching.campaigns[0]?.remainingDays, 1);
  assert.equal(approaching.cities.find((city) => city.id === 'jiangxia')?.movableGarrison, 1100);
  const resolved = applyLiubiao196Command(approaching, { type: 'advance-day' });
  const report = resolved.notifications.find((notification) => notification.kind === 'battle-complete')?.battleReport;
  const huangZu = resolved.factions.find((faction) => faction.id === 'huang-zu')!;

  assert.equal(resolved.campaigns.length, 0);
  assert.equal(report?.defenderMovableGarrison, 1231);
  assert.equal(huangZu.resources.gold, 869);
  assert.equal(huangZu.resources.food, 1669);
  assert.equal(resolved.cities.find((city) => city.id === 'jiangxia')?.ownerFactionId, 'huang-zu');
  assert.equal(report?.won, false);
});

test('appointing a governor only changes the office and location', () => {
  const initial = createLiubiao196State(42);
  assert.deepEqual(getLiubiaoPersonRelation(initial, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  const appointed = applyLiubiao196Command(initial, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xinye', office: 'administrator' });
  assert.deepEqual(getLiubiaoPersonRelation(appointed, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.equal(appointed.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  const repeated = applyLiubiao196Command(appointed, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xinye', office: 'administrator' });
  assert.deepEqual(getLiubiaoPersonRelation(repeated, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.equal(repeated.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(appointed)), appointed);
});

test('political bloc actions are unavailable in the MVP', () => {
  const initial = createLiubiao196State(43);
  assert.throws(() => applyLiubiao196Command(initial, { type: 'appease-bloc', blocId: 'cai-aligned' }), /not part of the MVP/);
  assert.throws(() => applyLiubiao196Command(initial, { type: 'designate-heir', personId: 'liu-cong' }), /not part of the MVP/);
  assert.deepEqual(initial, createLiubiao196State(43));
});

test('the 207 succession event triggers only when the required characters survive', () => {
  const initial = {
    ...createLiubiao196State(44), date: { year: 206, month: 12, day: 31 },
    historicalEvent: { id: 'jingzhou-tension-196' as const, status: 'ended' as const, checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } }
  };
  const intervened = applyLiubiao196Command(initial, { type: 'advance-day' });
  assert.deepEqual(intervened.date, { year: 207, month: 1, day: 1 });
  assert.equal(intervened.successionEvent.status, 'triggered');
  assert.equal(intervened.designatedHeirPersonId, 'liu-cong');
  assert.equal(intervened.persons.find((person) => person.id === 'liu-qi')?.loyalty, 0);
  assert.equal(intervened.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 75);
  assert.equal(intervened.politicalBlocs.find((bloc) => bloc.id === 'liu-qi-aligned')?.support, 37);
  assert.equal(intervened.notifications.some((notification) => notification.id === 'event-cai-intervention-207' && notification.pause), true);
  assert.equal(intervened.historicalEvent.status, 'ended');
  assert.equal(intervened.historicalEvents.find((event) => event.id === 'cai-intervention-207')?.status, 'triggered');
});

test('appointment records an office and recruitment respects the twenty-percent ceiling', () => {
  const state = createLiubiao196State(9);
  const appointed = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangling', office: 'administrator' });
  const caiMao = appointed.persons.find((person) => person.id === 'cai-mao')!;
  assert.equal(caiMao.cityId, 'jiangling');
  assert.equal(caiMao.office, 'administrator');

  const funded = { ...appointed, factions: appointed.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { gold: 10000, food: 10000 } } : item) };
  const recruited = applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  assert.equal(recruited.cities.find((city) => city.id === 'xiangyang')?.mobilizedPopulationPercent, 5);
  const fullyRecruited = applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 2400, cavalry: 0, officerId: 'liu-biao' });
  assert.equal(fullyRecruited.cities.find((city) => city.id === 'xiangyang')?.mobilizedPopulationPercent, liubiao196MaxMobilizedPopulationPercent);
  assert.throws(() => applyLiubiao196Command(funded, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 2401, cavalry: 0, officerId: 'liu-biao' }), /twenty percent/);
});

test('a city governor does not change the fixed monthly yield formula', () => {
  let state = createLiubiao196State(31);
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangling', office: 'administrator' });
  assert.deepEqual(getLiubiao196CityYields(state.cities.find((city) => city.id === 'jiangling')!, 65), { gold: 16, food: 9 });
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'jiangling', office: 'administrator' });

  assert.equal(state.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
  assert.equal(state.persons.filter((person) => person.cityId === 'jiangling' && person.office === 'administrator').length, 1);
  const settled = applyLiubiao196Command({ ...state, date: { year: 196, month: 1, day: 31 } }, { type: 'advance-day' });
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1248);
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

test('moves garrison over the shortest friendly road route and restores it on arrival', () => {
  const base = createLiubiao196State(15);
  const state = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, movableGarrison: 500 } : city)
  };
  const route = getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'jiangling');
  assert.deepEqual(route, { cityIds: ['xinye', 'xiangyang', 'jiangling'], days: 3 });
  assert.equal(getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'wancheng'), null);
  assert.equal(getLiubiao196FriendlyRoute({ ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'huang-zu' } : city) }, 'liu-biao', 'xinye', 'jiangling'), null);
  assert.equal(getLiubiao196TransferFoodRequirement(state, 200, route!.days), 600);

  const dispatched = applyLiubiao196Command(state, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'jiangling', troops: 200, food: 600
  });
  assert.equal(dispatched.cities.find((city) => city.id === 'xinye')?.movableGarrison, 300);
  assert.equal(dispatched.cities.find((city) => city.id === 'jiangling')?.movableGarrison, 0);
  assert.equal(dispatched.factions.find((faction) => faction.id === 'liu-biao')?.resources.food, 1800);
  assert.deepEqual(dispatched.transfers[0]?.route, route!.cityIds);

  const halfway = applyLiubiao196Command(dispatched, { type: 'advance-day' });
  assert.equal(halfway.transfers[0]?.remainingDays, 2);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(halfway)), halfway);
  const arrived = Array.from({ length: 2 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), halfway);
  assert.equal(arrived.transfers.length, 0);
  assert.equal(arrived.cities.find((city) => city.id === 'jiangling')?.movableGarrison, 200);
});

test('moves a person over friendly roads, releases their office and updates their city on arrival', () => {
  const initial = createLiubiao196State(16);
  const appointed = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  const dispatched = applyLiubiao196Command(appointed, {
    type: 'move-person', factionId: 'liu-biao', personId: 'cai-mao', targetCityId: 'jiangling'
  });

  assert.equal(dispatched.persons.find((person) => person.id === 'cai-mao')?.cityId, 'xiangyang');
  assert.equal(dispatched.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
  assert.equal(dispatched.personTransfers[0]?.remainingDays, 2);
  assert.throws(() => applyLiubiao196Command(dispatched, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangling', office: 'administrator'
  }), /in transit/);
  assert.throws(() => applyLiubiao196Command(dispatched, {
    type: 'move-person', factionId: 'liu-biao', personId: 'cai-mao', targetCityId: 'xinye'
  }), /already in transit/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(dispatched)), dispatched);

  const arrived = Array.from({ length: 2 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), dispatched);
  assert.equal(arrived.personTransfers.length, 0);
  assert.equal(arrived.persons.find((person) => person.id === 'cai-mao')?.cityId, 'jiangling');
  assert.equal(arrived.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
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
  const preTransferVersion = JSON.parse(serializeLiubiao196State(state));
  preTransferVersion.version = 14;
  delete preTransferVersion.transfers;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(preTransferVersion)), state);
  const prePersonTransferVersion = JSON.parse(serializeLiubiao196State(state));
  prePersonTransferVersion.version = 15;
  delete prePersonTransferVersion.personTransfers;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(prePersonTransferVersion)), state);
  const unifiedJingzhouVersion = JSON.parse(serializeLiubiao196State(state));
  unifiedJingzhouVersion.version = 4;
  unifiedJingzhouVersion.cities = unifiedJingzhouVersion.cities.map((city: { region: string; ownerFactionId: string }) => (
    city.region === 'Jingzhou' ? { ...city, ownerFactionId: 'liu-biao' } : city
  ));
  assert.equal(deserializeLiubiao196State(JSON.stringify(unifiedJingzhouVersion)).ambition.status, 'completed');
  const ambitionVersion = JSON.parse(serializeLiubiao196State(state));
  ambitionVersion.version = 6;
  delete ambitionVersion.treaties;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(ambitionVersion)), state);
  const preEventVersion = JSON.parse(serializeLiubiao196State(state));
  preEventVersion.version = 7;
  preEventVersion.date = { year: 196, month: 2, day: 5 };
  delete preEventVersion.historicalEvent;
  assert.equal(deserializeLiubiao196State(JSON.stringify(preEventVersion)).historicalEvent.status, 'missed');
  const eventVersion = JSON.parse(serializeLiubiao196State(state));
  eventVersion.version = 8;
  delete eventVersion.playerPersonId;
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(eventVersion)), state);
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
  state = { ...state, cities: state.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 1000 } : city) };
  while (state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold < 1200 || state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food < 2400) {
    state = applyLiubiao196Command(state, { type: 'advance-day' });
  }
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 1200 });
  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);

  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'liu-biao');
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.movableGarrison, 903);
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.fixedGarrison, 0);
  assert.ok(resolved.notifications.some((notification) => notification.title === '宛城已被刘表攻占。'));
  assert.ok(resolved.notifications.some((notification) => notification.kind === 'battle-complete' && notification.pause));
  const report = resolved.notifications.find((notification) => notification.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.won, true);
  assert.equal(report.attackerFactionId, 'liu-biao');
  assert.equal(report.defenderFactionId, 'zhang-xiu');
  assert.equal(report.infantry, 1200);
  assert.equal(report.defenderFixedGarrison, 1000);
  assert.equal(report.defenderMovableGarrison, 220);
  assert.equal(report.attackPower, 1980);
  assert.equal(report.defensePower, 1920);
  assert.deepEqual(report.casualties, { attackerInfantry: 297, attackerCavalry: 0, attackerNavy: 0, defenderFixedGarrison: 605, defenderMovableGarrison: 133 });
  assert.deepEqual(report.date, resolved.date);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  const corrupted = JSON.parse(serializeLiubiao196State(resolved));
  corrupted.notifications[0].battleReport.casualties.attackerInfantry = 1201;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(corrupted)), /invalid state data/);
  delete corrupted.notifications[0].battleReport.casualties;
  assert.equal(deserializeLiubiao196State(JSON.stringify(corrupted)).notifications[0]!.battleReport!.casualties, undefined);
  corrupted.notifications[0].battleReport.infantry = -1;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(corrupted)), /invalid state data/);
  delete corrupted.notifications[0].battleReport;
  assert.equal(deserializeLiubiao196State(JSON.stringify(corrupted)).notifications[0]!.battleReport, undefined);
});

test('capturing an enemy city does not create an MVP victory state', () => {
  let state = createLiubiao196State(21);
  state = { ...state, cities: state.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 1000 } : city) };
  assert.deepEqual(state.ambition, { id: 'unify-jingzhou', title: '据有荆州', status: 'active', completedDate: null });
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  state = applyLiubiao196Command(state, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 1200 });
  state = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.deepEqual(state.ambition, { id: 'unify-jingzhou', title: '据有荆州', status: 'active', completedDate: null });
  assert.equal(state.cities.find((city) => city.id === 'wancheng')?.movableGarrison, 903);
  assert.equal(state.cities.filter((city) => city.ownerFactionId === 'liu-biao').length, 4);
  assert.equal(state.campaigns.length, 0);
  assert.equal(state.notifications.some((notification) => notification.kind === 'ambition-complete'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
});

test('the MVP keeps Liu Biao as the fixed player character', () => {
  const state = createLiubiao196State(30);
  assert.equal(state.playerPersonId, 'liu-biao');
  assert.throws(() => applyLiubiao196Command(state, { type: 'select-player-character', personId: 'cai-mao' }), /not part of the MVP/);
  assert.equal(state.playerPersonId, 'liu-biao');
});

test('Liu Biao does not die or transfer the throne in the MVP simulation', () => {
  const beforeDeath = {
    ...createLiubiao196State(31), date: { year: 207, month: 12, day: 31 },
    designatedHeirPersonId: 'liu-cong',
    successionEvent: { id: 'cai-intervention-207' as const, status: 'triggered' as const, checkedDate: { year: 207, month: 1, day: 1 } },
    historicalEvent: { id: 'jingzhou-tension-196' as const, status: 'ended' as const, checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } },
    persons: createLiubiao196State(31).persons.map((person) => person.id === 'liu-biao' ? { ...person, successorId: 'liu-cong' } : person.id === 'liu-qi' ? { ...person, loyalty: 0 } : person),
    politicalBlocs: createLiubiao196State(31).politicalBlocs.map((bloc) => ({ ...bloc, support: bloc.id === 'cai-aligned' ? 75 : bloc.id === 'liu-qi-aligned' ? 37 : 75 }))
  };
  const inherited = applyLiubiao196Command(beforeDeath, { type: 'advance-day' });

  assert.equal(inherited.persons.find((person) => person.id === 'liu-biao')?.status, 'alive');
  assert.equal(inherited.rulerPersonId, 'liu-biao');
  assert.equal(inherited.playerPersonId, 'liu-biao');
  assert.equal(inherited.factions.find((faction) => faction.id === 'liu-biao')?.name, '刘表');
  assert.equal(inherited.persons.find((person) => person.id === 'liu-qi')?.loyalty, 0);
  assert.equal(inherited.notifications.some((notification) => notification.id === 'event-cai-intervention-207'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(inherited)), inherited);

});

test('a failed campaign returns only survivors and reduces defending troops without changing ownership', () => {
  const initial = createLiubiao196State(13);
  const state = { ...initial, cities: initial.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 1000 } : city) };
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 600 });
  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);

  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, 'zhang-xiu');
  assert.equal(resolved.cities.find((city) => city.id === 'xiangyang')?.movableGarrison, 192);
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.fixedGarrison, 802);
  const report = resolved.notifications.find((notification) => notification.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.won, false);
  assert.equal(report.fromCityId, 'xiangyang');
  assert.equal(report.targetCityId, 'wancheng');
  assert.equal(report.infantry, 600);
  assert.equal(report.attackPower, 990);
  assert.equal(report.defensePower, 1700);
  assert.deepEqual(report.casualties, { attackerInfantry: 408, attackerCavalry: 0, attackerNavy: 0, defenderFixedGarrison: 198, defenderMovableGarrison: 0 });
});

test('casualties conserve mixed troop counts, remain deterministic and handle tiny forces and empty cities', () => {
  for (const [infantry, cavalry, navy, fixedGarrison, movableGarrison] of [
    [901, 101, 198, 1000, 200], [101, 101, 101, 1000, 200],
    [1, 0, 0, 0, 0], [1, 0, 0, 1, 0], [1, 0, 0, 1000, 0],
    [0, 1, 0, 0, 1], [0, 0, 1, 0, 0]
  ]) {
    const initial = createLiubiao196State(43);
    const total = infantry + cavalry + navy;
    const prepared = {
      ...initial,
      cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: total }
        : city.id === 'wancheng' ? { ...city, ownerFactionId: 'local-chen', fixedGarrison, movableGarrison } : city)
    };
    const launched = applyLiubiao196Command(prepared, {
      type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry, cavalry, navy, food: total
    });
    const resolve = () => Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);
    const resolved = resolve();
    assert.deepEqual(resolved, resolve());
    const report = resolved.notifications[0]!.battleReport!;
    const losses = report.casualties!;
    const attackerLosses = losses.attackerInfantry + losses.attackerCavalry + losses.attackerNavy;
    const defenderLosses = losses.defenderFixedGarrison + losses.defenderMovableGarrison;
    if (fixedGarrison + movableGarrison === 0) assert.equal(attackerLosses, 0);
    for (const [loss, count] of [[losses.attackerInfantry, infantry], [losses.attackerCavalry, cavalry], [losses.attackerNavy, navy],
      [losses.defenderFixedGarrison, fixedGarrison], [losses.defenderMovableGarrison, movableGarrison]]) {
      assert.ok(Number.isInteger(loss) && loss >= 0 && loss <= count);
    }
    const source = resolved.cities.find((city) => city.id === 'xiangyang')!;
    const target = resolved.cities.find((city) => city.id === 'wancheng')!;
    if (report.won) {
      assert.equal(target.movableGarrison + attackerLosses, total);
      assert.ok(target.movableGarrison >= 1);
      assert.equal(target.fixedGarrison, 0);
      assert.equal(source.movableGarrison, 0);
      const captured = fixedGarrison + movableGarrison - defenderLosses;
      assert.ok(captured >= 0);
      assert.equal(target.movableGarrison + attackerLosses + captured + defenderLosses, total + fixedGarrison + movableGarrison);
    } else {
      assert.equal(source.movableGarrison + attackerLosses, total);
      assert.equal(target.fixedGarrison + losses.defenderFixedGarrison, fixedGarrison);
      assert.equal(target.movableGarrison + losses.defenderMovableGarrison, movableGarrison);
    }
    assert.equal(source.mobilizedPopulationPercent, prepared.cities.find((city) => city.id === 'xiangyang')!.mobilizedPopulationPercent);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  }
});

test('a larger winning force suffers a lower proportional casualty rate against the same defenses', () => {
  const casualtyRates = [1200, 2400].map((troops) => {
    const initial = createLiubiao196State(47);
    const state = { ...initial, cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: troops } : city) };
    const launched = applyLiubiao196Command(state, {
      type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: troops, cavalry: 0, navy: 0, food: troops
    });
    const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), launched);
    const report = resolved.notifications[0]!.battleReport!;
    assert.equal(report.won, true);
    return report.casualties!.attackerInfantry / troops;
  });
  assert.ok(casualtyRates[1] < casualtyRates[0]);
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

  state = applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'he-yi', action: 'alliance' });
  const expiringId = state.proposals[1]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 30 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.status, 'pending');
  state = applyLiubiao196Command(state, { type: 'advance-day' });

  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.status, 'expired');
  assert.equal(state.proposals.find((proposal) => proposal.id === expiringId)!.daysRemaining, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
});

test('a hostile NPC rejects an alliance proposal after seven days', () => {
  let state = createLiubiao196State(24);
  state = applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance' });
  const proposalId = state.proposals[0]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.equal(state.proposals.find((proposal) => proposal.id === proposalId)?.status, 'rejected');
  assert.equal(state.notifications.some((notification) => notification.title.includes('张绣拒绝了刘表提出的结盟请求')), true);
  assert.equal(state.notifications.find((notification) => notification.id === `diplomacy-response-${proposalId}`)?.pause, true);
  assert.equal(state.treaties.length, 0);
});

test('an NPC accepts a peaceful truce and the treaty blocks new campaigns', () => {
  let state = applyLiubiao196Command(createLiubiao196State(25), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'peace'
  });
  const proposalId = state.proposals[0]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.equal(state.proposals.find((proposal) => proposal.id === proposalId)?.status, 'accepted');
  assert.deepEqual(state.treaties.find((treaty) => treaty.id === `treaty-${proposalId}`), {
    id: `treaty-${proposalId}`, fromFactionId: 'liu-biao', toFactionId: 'huang-zu', kind: 'peace', formedDate: state.date
  });
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangxia',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1, cavalry: 0, navy: 0, food: 1
  }), /active non-aggression agreement/);
  assert.equal(state.notifications.find((notification) => notification.id === `diplomacy-response-${proposalId}`)?.pause, true);
});

test('an NPC rejects marriage proposals while marriage eligibility is out of scope', () => {
  let state = applyLiubiao196Command(createLiubiao196State(26), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
  });
  const proposalId = state.proposals[0]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  state = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.equal(state.proposals.find((proposal) => proposal.id === proposalId)?.status, 'rejected');
  assert.equal(state.treaties.length, 0);
  assert.equal(state.notifications.some((notification) => notification.title.includes('黄祖拒绝了刘表提出的联姻请求')), true);
});

test('no NPC diplomacy offers arrive and player response commands are rejected', () => {
  const initial = createLiubiao196State(15);
  const offerState = Array.from({ length: 4 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), initial);
  assert.deepEqual(offerState.date, { year: 196, month: 1, day: 5 });
  assert.equal(offerState.proposals.length, 0);
  assert.equal(offerState.notifications.length, 0);
  const incoming = { ...initial, proposals: [{
    id: 'incoming-test', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', action: 'alliance' as const,
    daysRemaining: 31, createdDate: initial.date, expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending' as const
  }] };
  assert.throws(() => applyLiubiao196Command(incoming, { type: 'respond-diplomacy', proposalId: 'incoming-test', response: 'accept' }), /not part of the MVP/);
});

test('legacy incoming diplomacy records cannot be accepted in the MVP', () => {
  const initial = createLiubiao196State(22);
  const proposal: Liubiao196State['proposals'][number] = {
    id: 'proposal-cao-alliance', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', action: 'alliance',
    daysRemaining: 31, createdDate: initial.date, expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending'
  };
  const offered = { ...initial, proposals: [proposal] };
  assert.throws(() => applyLiubiao196Command(offered, { type: 'respond-diplomacy', proposalId: proposal.id, response: 'accept' }), /not part of the MVP/);
  const corruptedTreaty = JSON.parse(serializeLiubiao196State(initial));
  corruptedTreaty.treaties = [{ ...proposal, fromFactionId: 'cao-cao', toFactionId: 'missing-faction', kind: 'alliance', formedDate: initial.date }];
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(corruptedTreaty)), /invalid state data/);
});