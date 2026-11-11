import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196IntelligenceForObserver,
  getLiubiao196VisibleCityIds,
  getLiubiao196AmbitionProgress,
  getLiubiao196CampaignFoodRequirement,
  getLiubiao196CityActionPersons,
  getLiubiao196AdviserRecommendations,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  getLiubiao196CityYields,
  getLiubiao196FriendlyRoute,
  getLiubiao196EffectiveAttribute,
  getLiubiao196BirthOutcome,
  getLiubiao196HealthOutcome,
  getLiubiao196PersonAge,
  getLiubiaoPersonRelation,
  getLiubiao196TransferFoodRequirement,
  isLiubiao196PlayerNotification,
  liubiao196Roads,
  liubiao196MaxMobilizedPopulationPercent,
  planLiubiao196Recruitment,
  serializeLiubiao196State,
  settleLiubiao196MonthlyBirths
} from '../src/simulation/liubiao196';
import type { Liubiao196State } from '../src/simulation/liubiao196';
import { randomEventCatalog } from '../src/simulation/eventCatalog';
import { nextRandom, randomInt } from '../src/simulation/rng';

function advanceDaysResolvingPlayerNotices(initial: Liubiao196State, dayCount: number) {
  let state = initial;
  for (let day = 0; day < dayCount; day += 1) {
    state = applyLiubiao196Command(state, { type: 'advance-day' });
    while (true) {
      const notice = state.notifications.find((item) => isLiubiao196PlayerNotification(state, item));
      if (!notice) break;
      if (notice.kind === 'succession-choice' && notice.candidatePersonIds?.[0]) {
        state = applyLiubiao196Command(state, { type: 'choose-successor', personId: notice.candidatePersonIds[0] });
      } else if (notice.eventChoices?.[0]) {
        state = applyLiubiao196Command(state, { type: 'resolve-random-event', notificationId: notice.id, choiceId: notice.eventChoices[0].id });
      } else {
        state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: notice.id });
      }
    }
  }
  return state;
}

function createMarriageReadyState(favor = 60) {
  const initial = createLiubiao196State(45);
  return {
    ...initial,
    persons: initial.persons.map((person) => ['liu-biao', 'cai-lady'].includes(person.id) ? { ...person, spouseId: null } : person),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor, trust: 50 }],
    familyHistory: initial.familyHistory.map((relation) => ({ ...relation, endedDate: { year: 195, month: 12, day: 31 } }))
  };
}

function createConcubineReadyState() {
  const initial = createLiubiao196State(46);
  const concubine = {
    ...initial.persons.find((person) => person.id === 'cai-lady')!,
    id: 'test-concubine', name: '测试人物', birthYear: 171, spouseId: null, concubineIds: [], politicalBlocId: null
  };
  return {
    ...initial,
    persons: [...initial.persons.map((person) => person.id === 'liu-biao' ? { ...person, concubineIds: [] } : person), concubine],
    personRelations: [{ fromPersonId: concubine.id, toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
}

function createBirthReadyState(rngState = 1) {
  const initial = createLiubiao196State(48);
  const secondMother = {
    ...initial.persons.find((person) => person.id === 'cai-lady')!,
    id: 'test-mother', name: '测试母亲', birthYear: 171, cityId: 'jiangling', spouseId: 'wen-pin', concubineIds: [], politicalBlocId: null
  };
  return {
    ...initial,
    date: { year: 196, month: 2, day: 1 }, rngState,
    persons: [...initial.persons.map((person) => person.id === 'wen-pin' ? { ...person, spouseId: secondMother.id } : person), secondMother],
    familyHistory: [...initial.familyHistory, {
      id: 'family-spouse-test-mother-wen-pin', personAId: 'test-mother', personBId: 'wen-pin',
      kind: 'spouse' as const, formedDate: null, endedDate: null
    }]
  };
}

test('records current faction intelligence for owned and directly adjacent cities only', () => {
  const state = createLiubiao196State(196);
  const factionCityIds = new Set(state.cities.filter((city) => city.ownerFactionId === 'liu-biao').map((city) => city.id));
  const expectedVisible = new Set(factionCityIds);
  for (const [first, second] of liubiao196Roads) {
    if (factionCityIds.has(first)) expectedVisible.add(second);
    if (factionCityIds.has(second)) expectedVisible.add(first);
  }
  const playerReports = state.intelligenceReports.filter((report) => report.observerFactionId === 'liu-biao');
  assert.deepEqual(new Set(getLiubiao196VisibleCityIds(state, 'liu-biao')), expectedVisible);
  assert.deepEqual(new Set(playerReports.map((report) => report.cityId)), expectedVisible);
  assert.equal(playerReports.find((report) => report.cityId === 'xiangyang')?.source, 'own-city');
  assert.ok(playerReports.some((report) => report.source === 'adjacent-city'));
  for (const faction of state.factions.filter((item) => item.rulerPersonId)) {
    const observed = state.intelligenceReports.filter((report) => report.observerFactionId === faction.id);
    assert.deepEqual(new Set(observed.map((report) => report.cityId)), new Set(getLiubiao196VisibleCityIds(state, faction.id)));
  }
});

test('refreshes current intelligence after successful commands without consuming RNG', () => {
  const initial = createLiubiao196State(196);
  const updated = applyLiubiao196Command(initial, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 100, cavalry: 0, officerId: 'liu-biao'
  });
  const report = updated.intelligenceReports.find((item) => item.observerFactionId === 'liu-biao' && item.cityId === 'xiangyang');

  assert.equal(updated.rngState, initial.rngState);
  assert.deepEqual(report?.observedDate, updated.date);
  assert.equal(report?.movableGarrison, updated.cities.find((city) => city.id === 'xiangyang')?.movableGarrison);
  assert.equal(getLiubiao196IntelligenceForObserver(updated, 'liu-biao').find((item) => item.cityId === 'xiangyang')?.status, 'current');
});

test('classifies city reports at 30, 31, 90, and 91 days after sight is lost', () => {
  const initial = createLiubiao196State(196);
  const outOfSight = {
    ...initial,
    cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao' ? { ...city, ownerFactionId: 'cao-cao' } : city)
  };
  const statusAt = (year: number, month: number, day: number) => getLiubiao196IntelligenceForObserver({
    ...outOfSight, date: { year, month, day }
  }, 'liu-biao').find((item) => item.cityId === 'xiangyang');

  assert.equal(statusAt(196, 1, 31)?.status, 'recent');
  assert.equal(statusAt(196, 2, 1)?.status, 'expired');
  assert.equal(statusAt(196, 3, 31)?.status, 'expired');
  assert.equal(statusAt(196, 4, 1)?.status, 'unknown');
  assert.equal(statusAt(196, 4, 1)?.report, null);
});

test('version 18 saves migrate with current observations and reject invalid intelligence records', () => {
  const legacy = JSON.parse(serializeLiubiao196State(createLiubiao196State(196)));
  legacy.version = 18;
  delete legacy.intelligenceReports;
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));

  assert.equal(migrated.version, 19);
  assert.ok(migrated.intelligenceReports.some((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'xiangyang'));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);

  const duplicate = JSON.parse(serializeLiubiao196State(migrated));
  duplicate.intelligenceReports.push({ ...duplicate.intelligenceReports[0] });
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(duplicate)), /invalid state data/);
  const danglingObserver = JSON.parse(serializeLiubiao196State(migrated));
  danglingObserver.intelligenceReports[0].observerFactionId = 'destroyed-faction';
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(danglingObserver)), /invalid state data/);
});

test('person age, health transitions, and effective attributes follow life rules', () => {
  const liuBiao = { birthYear: 142, deathYear: 208, health: 'healthy' as const };
  assert.equal(getLiubiao196PersonAge(liuBiao, { year: 196, month: 1, day: 1 }), 54);
  assert.deepEqual(getLiubiao196HealthOutcome({ ...liuBiao, birthYear: 151 }, { year: 196, month: 1, day: 1 }, 59), { health: 'ill', dies: false });
  assert.deepEqual(getLiubiao196HealthOutcome({ ...liuBiao, birthYear: 151 }, { year: 196, month: 1, day: 1 }, 60), { health: 'healthy', dies: false });
  assert.deepEqual(getLiubiao196HealthOutcome(liuBiao, { year: 208, month: 1, day: 1 }, 1999), { health: 'ill', dies: false });
  assert.deepEqual(getLiubiao196HealthOutcome({ ...liuBiao, health: 'ill' }, { year: 196, month: 1, day: 1 }, 2999), { health: 'healthy', dies: false });
  assert.deepEqual(getLiubiao196HealthOutcome({ ...liuBiao, birthYear: 163, health: 'severe' }, { year: 228, month: 1, day: 1 }, 5999), { health: 'severe', dies: true });
  assert.equal(getLiubiao196EffectiveAttribute({ health: 'ill', leadership: 80, might: 0, intellect: 0, politics: 0 }, 'leadership'), 64);
  assert.equal(getLiubiao196EffectiveAttribute({ health: 'severe', leadership: 81, might: 0, intellect: 0, politics: 0 }, 'leadership'), 40);
});

test('minors and severely ill people cannot be appointed or issue military actions', () => {
  const initial = createLiubiao196State(196);
  const minor = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'cai-mao' ? { ...person, birthYear: 181 } : person)
  };
  const severelyIll = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'cai-mao' ? { ...person, health: 'severe' as const } : person)
  };

  assert.throws(() => applyLiubiao196Command(minor, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' }), /not eligible/);
  assert.throws(() => applyLiubiao196Command(severelyIll, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' }), /not eligible/);
  assert.throws(() => applyLiubiao196Command(severelyIll, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 0, cavalry: 0, navy: 1, food: 1
  }), /eligible/);
});

test('campaign food requirements scale with route duration and Jingzhou tension', () => {
  const initial = createLiubiao196State(196);
  const tense = Array.from({ length: 31 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    initial
  );

  assert.equal(getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'xinye', 600), 600);
  assert.equal(getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600), 1800);
  assert.equal(getLiubiao196CampaignFoodRequirement(tense, 'xiangyang', 'wancheng', 600), 1980);
  assert.equal(getLiubiao196TransferFoodRequirement(tense, 1800, 1), 1980);
});

test('campaign launch requires route-distance food and deducts the committed amount', () => {
  const recruited = applyLiubiao196Command(createLiubiao196State(197), {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'liu-biao'
  });
  const underfunded = {
    type: 'launch-campaign' as const, factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 600
  };
  assert.throws(() => applyLiubiao196Command(recruited, underfunded), /campaign composition is invalid/);
  assert.deepEqual(recruited.cities.find((city) => city.id === 'xiangyang')?.movableGarrison, 600);
  assert.equal(recruited.campaigns.length, 0);
  const launched = applyLiubiao196Command(recruited, { ...underfunded, food: 1800 });

  assert.equal(launched.campaigns[0]?.remainingDays, 3);
  assert.equal(launched.campaigns[0]?.food, 1800);
  assert.equal(launched.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, recruited.factions.find((faction) => faction.id === 'liu-biao')!.resources.food - 1800);
});

test('formal marriage enforces eligibility and favor threshold without partial changes', () => {
  const ready = createMarriageReadyState();
  const married = applyLiubiao196Command(ready, { type: 'marry-person', targetPersonId: 'cai-lady' });
  assert.equal(married.persons.find((person) => person.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(married.persons.find((person) => person.id === 'cai-lady')?.spouseId, 'liu-biao');
  assert.equal(married.familyHistory.length, ready.familyHistory.length + 1);
  const relation = married.familyHistory.at(-1)!;
  assert.equal(relation.kind, 'spouse');
  assert.deepEqual(relation.formedDate, ready.date);
  assert.equal(relation.personAId, 'cai-lady');
  assert.equal(relation.personBId, 'liu-biao');
  assert.ok(married.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.eventType === 'marriage' && memory.source === 'witnessed'));
  assert.ok(married.personMemories.some((memory) => memory.observerPersonId === 'wen-pin' && memory.eventType === 'marriage' && memory.source === 'visible'));
  assert.equal(married.persons.find((person) => person.id === 'liu-biao')?.nextMemorySequence, 2);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(married)), married);

  const invalidStates = [
    createMarriageReadyState(59),
    { ...ready, persons: ready.persons.map((person) => person.id === 'cai-lady' ? { ...person, birthYear: 180 } : person) },
    { ...ready, persons: ready.persons.map((person) => person.id === 'cai-lady' ? { ...person, health: 'severe' as const } : person) },
    { ...ready, persons: ready.persons.map((person) => person.id === 'cai-lady' ? { ...person, sex: 'male' as const } : person) },
    { ...ready, persons: ready.persons.map((person) => person.id === 'cai-lady' ? { ...person, spouseId: 'kuai-yue' } : person) }
  ];
  for (const invalid of invalidStates) {
    const snapshot = serializeLiubiao196State(invalid);
    assert.throws(() => applyLiubiao196Command(invalid, { type: 'marry-person', targetPersonId: 'cai-lady' }), /marriage requirements/);
    assert.equal(serializeLiubiao196State(invalid), snapshot);
  }
});

test('person memories retain one hundred records and never reset sequence after trimming', () => {
  const ready = createMarriageReadyState();
  const withHistory = {
    ...ready,
    persons: ready.persons.map((person) => person.id === 'liu-biao' ? { ...person, nextMemorySequence: 101 } : person),
    personMemories: Array.from({ length: 100 }, (_, index) => ({
      id: `memory-liu-biao-${index + 1}`, observerPersonId: 'liu-biao', sequence: index + 1,
      actorPersonId: 'liu-biao', targetPersonId: 'cai-lady', cityId: 'xiangyang', eventType: 'marriage' as const,
      date: { year: 195, month: 12, day: 31 }, source: 'witnessed' as const, importance: 1 as const
    }))
  };

  const married = applyLiubiao196Command(withHistory, { type: 'marry-person', targetPersonId: 'cai-lady' });
  const liuBiaoMemories = married.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao');
  assert.equal(liuBiaoMemories.length, 100);
  assert.equal(liuBiaoMemories.some((memory) => memory.sequence === 1), false);
  assert.equal(liuBiaoMemories.some((memory) => memory.sequence === 101), true);
  assert.equal(married.persons.find((person) => person.id === 'liu-biao')?.nextMemorySequence, 102);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(married)), married);
});

test('concubinage requires an eligible target, records one relation, and preserves the marriage', () => {
  const initial = createConcubineReadyState();
  const taken = applyLiubiao196Command(initial, { type: 'take-concubine', targetPersonId: 'test-concubine' });
  assert.deepEqual(taken.persons.find((person) => person.id === 'liu-biao')?.concubineIds, ['test-concubine']);
  assert.equal(taken.persons.find((person) => person.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(taken.persons.find((person) => person.id === 'test-concubine')?.spouseId, null);
  assert.equal(taken.familyHistory.at(-1)?.kind, 'concubine');
  assert.ok(taken.personMemories.some((memory) => memory.eventType === 'marriage' && memory.targetPersonId === 'test-concubine'));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(taken)), taken);

  const threeConcubines = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'liu-biao' ? { ...person, concubineIds: ['one', 'two', 'three'] } : person)
  };
  assert.throws(() => applyLiubiao196Command(threeConcubines, { type: 'take-concubine', targetPersonId: 'test-concubine' }), /concubine requirements/);
  const unliked = {
    ...initial,
    personRelations: [{ fromPersonId: 'test-concubine', toPersonId: 'liu-biao', favor: 59, trust: 50 }]
  };
  assert.throws(() => applyLiubiao196Command(unliked, { type: 'take-concubine', targetPersonId: 'test-concubine' }), /concubine requirements/);
});

test('adoption updates lineage metadata, initializes both relationships, and records memory', () => {
  const initial = createLiubiao196State(47);
  const minor = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'liu-cong'
      ? { ...person, birthYear: 185, adoptiveParentId: null, adoptionDate: null } : person)
  };
  const adopted = applyLiubiao196Command(minor, { type: 'adopt-child', targetPersonId: 'liu-cong' });
  const child = adopted.persons.find((person) => person.id === 'liu-cong')!;

  assert.equal(child.adoptiveParentId, 'liu-biao');
  assert.deepEqual(child.adoptionDate, minor.date);
  assert.equal(child.factionId, minor.persons.find((person) => person.id === 'liu-cong')?.factionId);
  assert.deepEqual(getLiubiaoPersonRelation(adopted, 'liu-biao', 'liu-cong'), { favor: 80, trust: 80 });
  assert.deepEqual(getLiubiaoPersonRelation(adopted, 'liu-cong', 'liu-biao'), { favor: 80, trust: 80 });
  assert.equal(adopted.familyHistory.at(-1)?.personAId, 'liu-biao');
  assert.equal(adopted.familyHistory.at(-1)?.personBId, 'liu-cong');
  assert.ok(adopted.personMemories.some((memory) => memory.eventType === 'adoption' && memory.targetPersonId === 'liu-cong'));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(adopted)), adopted);

  const existingRelations = {
    ...minor,
    personRelations: [
      { fromPersonId: 'liu-biao', toPersonId: 'liu-cong', favor: 90, trust: 95 },
      { fromPersonId: 'liu-cong', toPersonId: 'liu-biao', favor: 40, trust: 100 }
    ]
  };
  const updated = applyLiubiao196Command(existingRelations, { type: 'adopt-child', targetPersonId: 'liu-cong' });
  assert.deepEqual(getLiubiaoPersonRelation(updated, 'liu-biao', 'liu-cong'), { favor: 100, trust: 100 });
  assert.deepEqual(getLiubiaoPersonRelation(updated, 'liu-cong', 'liu-biao'), { favor: 60, trust: 100 });
  assert.throws(() => applyLiubiao196Command({
    ...minor,
    persons: minor.persons.map((person) => person.id === 'liu-cong' ? { ...person, adoptiveParentId: 'kuai-yue' } : person)
  }, { type: 'adopt-child', targetPersonId: 'liu-cong' }), /adoption requirements/);
});

test('a ruler sets a child education focus without side effects and annual growth follows it', () => {
  const initial = {
    ...createLiubiao196State(49),
    persons: createLiubiao196State(49).persons.map((person) => person.id === 'liu-cong' ? {
      ...person, birthYear: 189, fatherId: 'liu-biao', motherId: 'cai-lady', birthOrder: 1,
      lineage: 'legitimate' as const, educationFocus: null
    } : person)
  };
  const before = serializeLiubiao196State(initial);
  const focused = applyLiubiao196Command(initial, {
    type: 'set-education-focus', targetPersonId: 'liu-cong', focus: 'strategy'
  });
  assert.equal(focused.persons.find((person) => person.id === 'liu-cong')?.educationFocus, 'strategy');
  assert.equal(focused.date, initial.date);
  assert.equal(focused.rngState, initial.rngState);
  assert.equal(focused.factions.find((faction) => faction.id === 'liu-biao')?.resources.gold,
    initial.factions.find((faction) => faction.id === 'liu-biao')?.resources.gold);
  assert.notEqual(serializeLiubiao196State(focused), before);

  const noLongerChild = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'liu-cong' ? { ...person, birthYear: 180 } : person)
  };
  assert.throws(() => applyLiubiao196Command(noLongerChild, {
    type: 'set-education-focus', targetPersonId: 'liu-cong', focus: 'strategy'
  }), /education requirements/);
  const nonRuler = { ...initial, playerPersonId: 'wen-pin' };
  assert.throws(() => applyLiubiao196Command(nonRuler, {
    type: 'set-education-focus', targetPersonId: 'liu-cong', focus: 'strategy'
  }), /education requirements/);

  const yearEnd = { ...focused, date: { year: 196, month: 12, day: 31 } };
  const beforeGrowth = yearEnd.persons.find((person) => person.id === 'liu-cong')!;
  const grown = applyLiubiao196Command(yearEnd, { type: 'advance-day' });
  const afterGrowth = grown.persons.find((person) => person.id === 'liu-cong')!;
  assert.deepEqual(grown.date, { year: 197, month: 1, day: 1 });
  assert.equal(afterGrowth.intellect, beforeGrowth.intellect + 1);
  assert.equal(afterGrowth.leadership, beforeGrowth.leadership);
  assert.equal(afterGrowth.educationFocus, 'strategy');

  const defaultFocusState = { ...initial, date: { year: 196, month: 12, day: 31 } };
  const defaulted = applyLiubiao196Command(defaultFocusState, { type: 'advance-day' });
  const defaultedChild = defaulted.persons.find((person) => person.id === 'liu-cong')!;
  assert.equal(defaultedChild.educationFocus, 'administration');
  assert.equal(defaultedChild.loyalty, initial.persons.find((person) => person.id === 'liu-cong')!.loyalty + 1);
});

test('monthly births draw eligible mothers in ID order and create deterministic children and relationships', () => {
  assert.equal(getLiubiao196BirthOutcome(99), true);
  assert.equal(getLiubiao196BirthOutcome(100), false);

  let startSeed = 1;
  while (true) {
    const [firstRoll, afterFirst] = randomInt(startSeed, 10000);
    const [secondRoll] = randomInt(afterFirst.state, 10000);
    if (firstRoll >= 100 && secondRoll < 100) break;
    startSeed += 1;
  }
  const initial = createBirthReadyState(startSeed);
  const [firstRoll, afterFirst] = randomInt(startSeed, 10000);
  const [secondRoll, afterSecond] = randomInt(afterFirst.state, 10000);
  const [, afterSex] = randomInt(afterSecond.state, 10000);
  assert.ok(firstRoll >= 100 && secondRoll < 100);

  const settled = settleLiubiao196MonthlyBirths(initial);
  const child = settled.persons.find((person) => person.id === 'child-test-mother-1')!;
  assert.equal(settled.persons.some((person) => person.id === 'child-cai-lady-1'), false);
  assert.equal(child.fatherId, 'wen-pin');
  assert.equal(child.motherId, 'test-mother');
  assert.equal(child.birthOrder, 1);
  assert.equal(child.birthYear, 196);
  assert.equal(child.lineage, 'legitimate');
  assert.equal(child.reputation, child.charisma * 2);
  assert.equal(child.loyalty, 50);
  assert.equal(child.health, 'healthy');
  assert.deepEqual(getLiubiaoPersonRelation(settled, 'wen-pin', child.id), { favor: 80, trust: 80 });
  assert.deepEqual(getLiubiaoPersonRelation(settled, 'test-mother', child.id), { favor: 80, trust: 80 });
  assert.deepEqual(getLiubiaoPersonRelation(settled, 'test-mother', 'wen-pin'), { favor: 80, trust: 80 });
  assert.ok(settled.personMemories.some((memory) => memory.eventType === 'birth' && memory.targetPersonId === 'test-mother'));
  assert.equal(settled.personMemories.some((memory) => memory.observerPersonId === child.id), false);
  assert.equal(settled.rngState, afterSex.state);
  assert.deepEqual(settleLiubiao196MonthlyBirths(initial), settled);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(settled)), settled);
  assert.deepEqual(settleLiubiao196MonthlyBirths({ ...initial, date: { ...initial.date, day: 2 } }), { ...initial, date: { ...initial.date, day: 2 } });

  const withExistingParentsRelation = {
    ...initial,
    personRelations: [
      { fromPersonId: 'wen-pin', toPersonId: 'test-mother', favor: 97, trust: 88 },
      { fromPersonId: 'test-mother', toPersonId: 'wen-pin', favor: 25, trust: 40 }
    ]
  };
  const secondBirth = settleLiubiao196MonthlyBirths(withExistingParentsRelation);
  assert.deepEqual(getLiubiaoPersonRelation(secondBirth, 'wen-pin', 'test-mother'), { favor: 97, trust: 88 });
  assert.deepEqual(getLiubiaoPersonRelation(secondBirth, 'test-mother', 'wen-pin'), { favor: 25, trust: 40 });
});

test('a birth ID collision does not overwrite a person and records an explicit error', () => {
  let startSeed = 1;
  while (randomInt(startSeed, 10000)[0] >= 100) startSeed += 1;
  const initial = createBirthReadyState(startSeed);
  const existingChildId = {
    ...initial.persons.find((person) => person.id === 'liu-cong')!,
    id: 'child-cai-lady-1', name: '已有同 ID 人物', motherId: null, fatherId: null, birthOrder: null
  };
  const withCollision = { ...initial, persons: [...initial.persons, existingChildId] };
  const settled = settleLiubiao196MonthlyBirths(withCollision);

  assert.equal(settled.persons.filter((person) => person.id === existingChildId.id).length, 1);
  assert.ok(settled.log.some((entry) => entry.includes('出生失败') && entry.includes(existingChildId.id)));
});

test('advance-day integrates births after the monthly health step deterministically', () => {
  const endOfMonth = { ...createBirthReadyState(), date: { year: 196, month: 1, day: 31 } };
  let birthState: Liubiao196State | null = null;
  let birthSeed = 1;
  for (; birthSeed <= 2000; birthSeed += 1) {
    const start = { ...endOfMonth, seed: birthSeed, rngState: birthSeed };
    const advanced = applyLiubiao196Command(start, { type: 'advance-day' });
    if (advanced.persons.some((person) => person.motherId !== null)) {
      birthState = advanced;
      break;
    }
  }
  assert.ok(birthState);
  assert.deepEqual(birthState!.date, { year: 196, month: 2, day: 1 });
  assert.deepEqual(birthState, applyLiubiao196Command({ ...endOfMonth, seed: birthSeed, rngState: birthSeed }, { type: 'advance-day' }));
});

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
  assert.equal(getLiubiao196CampaignFoodRequirement(advanced, 'xiangyang', 'wancheng', 600), 1980);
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
  const acknowledged = active.notifications.some((item) => item.id === 'event-jingzhou-tension-196')
    ? applyLiubiao196Command(active, { type: 'acknowledge-notification', notificationId: 'event-jingzhou-tension-196' })
    : active;
  const corridorSecured = {
    ...acknowledged,
    campaigns: [],
    cities: acknowledged.cities.map((item) => ['xiangyang', 'xinye', 'wancheng'].includes(item.id)
      ? { ...item, ownerFactionId: 'liu-biao' } : item)
  };
  const ended = applyLiubiao196Command(corridorSecured, { type: 'advance-day' });

  assert.equal(ended.historicalEvent.status, 'ended');
  assert.equal(getLiubiao196CityPublicOrder(ended.cities.find((item) => item.id === 'xiangyang')!, false), 100);
  assert.equal(getLiubiao196CampaignFoodRequirement(ended, 'xiangyang', 'wancheng', 600), 1800);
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
  const resultNotice = resolved.notifications.find((item) => item.id === pendingNotification.id)!;
  assert.ok(resultNotice);
  assert.equal(resultNotice.eventChoices, undefined);
  assert.equal(resultNotice.pause, true);
  assert.ok(resultNotice.title.includes(choice.label));
  assert.ok(resultNotice.eventDescription);
  assert.deepEqual(applyLiubiao196Command(resolved, { type: 'advance-day' }), resolved);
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
  const confirmed = applyLiubiao196Command(resolved, { type: 'acknowledge-notification', notificationId: resultNotice.id });
  assert.equal(confirmed.notifications.some((item) => item.id === resultNotice.id), false);
  assert.deepEqual(confirmed.cities, resolved.cities);
  assert.deepEqual(confirmed.factions, resolved.factions);
  assert.deepEqual(confirmed.randomEventHistory, resolved.randomEventHistory);
});

test('random event results report actual resource and fort changes after clamping', () => {
  const initial = createLiubiao196State(196);
  const definition = randomEventCatalog.find((event) => event.id === 'river-flood')!;
  const pending: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { gold: 5, food: 3 } } : faction),
    cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, fort: 99 } : city),
    randomEventHistory: [{ id: definition.id, cityId: 'xiangyang', date: initial.date, choiceId: null, status: 'pending' }],
    notifications: [{
      id: 'random-flood', kind: 'event', title: definition.title, pause: true,
      eventId: definition.id, eventCityId: 'xiangyang', eventDescription: definition.description,
      eventChoices: definition.choices.map(({ id, label, description }) => ({ id, label, description }))
    }]
  };
  const resolved = applyLiubiao196Command(pending, { type: 'resolve-random-event', notificationId: 'random-flood', choiceId: 'shore-up-fort' });
  assert.equal(resolved.notifications[0]!.eventDescription, '黄金 -5；粮草 -3；城防 +1');
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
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
      : item.id === 'zhang-xiu' ? { ...item, rulerPersonId: null }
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
  assert.equal(migrated.version, 19);
  assert.ok(migrated.factions.some((faction) => faction.id === 'sun-quan'));
  assert.equal(migrated.historicalEvents.every((event) => event.status === 'unseen'), true);
  assert.deepEqual(migrated.randomEventHistory, []);
  assert.equal(migrated.designatedHeirPersonId, 'liu-qi');
  assert.equal(migrated.successionEvent.status, 'unseen');
  assert.equal(migrated.persons.find((person) => person.id === 'liu-biao')?.birthYear, 142);
  assert.equal(migrated.persons.find((person) => person.id === 'liu-biao')?.deathYear, 208);
  assert.equal(migrated.persons.find((person) => person.id === 'liu-biao')?.health, 'healthy');
  assert.equal(migrated.persons.find((person) => person.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(migrated.factions.find((faction) => faction.id === 'liu-biao')?.rulerPersonId, 'liu-biao');
  assert.equal(migrated.factions.find((faction) => faction.id === 'liu-biao')?.designatedHeirPersonId, 'liu-qi');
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
  assert.equal(migrated.version, 19);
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

test('September harvest is added before the normal monthly food yield', () => {
  const initial = { ...createLiubiao196State(23), date: { year: 196, month: 8, day: 31 } };
  const settled = applyLiubiao196Command(initial, { type: 'advance-day' });

  assert.deepEqual(settled.date, { year: 196, month: 9, day: 1 });
  assert.equal(settled.factions.find((item) => item.id === 'liu-biao')?.resources.food, 2484);
  assert.ok(settled.log.some((entry) => entry.includes('秋收') && entry.includes('56')));
  assert.ok(settled.log.some((entry) => entry.includes('月度税收、人口增长')));

  const nextDay = applyLiubiao196Command(settled, { type: 'advance-day' });
  assert.equal(nextDay.factions.find((item) => item.id === 'liu-biao')?.resources.food, 2484);
  assert.equal(nextDay.log.filter((entry) => entry.includes('刘表秋收入库56粮草')).length, 1);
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
  assert.equal(advanced.persons.find((person) => person.id === 'huang-zu')?.office, 'none');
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

test('NPC launches and deterministically resolves an adjacent campaign despite health changes', () => {
  const initial = createLiubiao196State(19);
  const advanced = advanceDaysResolvingPlayerNotices(initial, 155);
  const repeated = advanceDaysResolvingPlayerNotices(createLiubiao196State(19), 155);

  assert.deepEqual(advanced, repeated);
  assert.equal(advanced.campaigns.length, 0);
  const report = advanced.notifications.find((notification) => notification.kind === 'battle-complete')?.battleReport;
  assert.ok(report);
  assert.ok(advanced.factions.some((faction) => faction.id === report.attackerFactionId));
  assert.equal(typeof report?.won, 'boolean');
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
    factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 10000 } } : faction),
    cities: state.cities.map((city) => city.id === 'jiangxia'
      ? { ...city, fixedGarrison: 500, movableGarrison: 1100, mobilizedPopulationPercent: 13.75 }
      : city)
  };
  const recruited = applyLiubiao196Command(defended, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao'
  });
  const launched = applyLiubiao196Command(recruited, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangxia',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 2400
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

test('appointing a governor does not move the person and replaces the same-city office atomically', () => {
  const initial = createLiubiao196State(42);
  assert.deepEqual(getLiubiaoPersonRelation(initial, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.throws(() => applyLiubiao196Command(initial, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xinye', office: 'administrator' }), /target city/);
  const appointed = applyLiubiao196Command(initial, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' });
  assert.equal(appointed.persons.find((person) => person.id === 'cai-mao')?.cityId, 'xiangyang');
  assert.deepEqual(getLiubiaoPersonRelation(appointed, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.ok(appointed.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.actorPersonId === 'liu-biao'
    && memory.targetPersonId === 'cai-mao' && memory.eventType === 'appointment' && memory.source === 'witnessed'));
  assert.equal(appointed.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  const repeated = applyLiubiao196Command(appointed, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' });
  assert.deepEqual(getLiubiaoPersonRelation(repeated, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.equal(repeated.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  assert.throws(() => applyLiubiao196Command(repeated, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangling', office: 'administrator' }), /target city/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(appointed)), appointed);
});

test('appointing or dismissing a court officer preserves location and replaces the single seat atomically', () => {
  const initial = createLiubiao196State(42);
  const resourcesBefore = initial.factions.find((item) => item.id === 'liu-biao')!.resources;
  const firstAppointment = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const replaced = applyLiubiao196Command(firstAppointment, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  });

  assert.equal(replaced.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
  assert.equal(replaced.persons.find((person) => person.id === 'kuai-yue')?.office, 'strategist');
  assert.equal(replaced.persons.find((person) => person.id === 'kuai-yue')?.cityId, 'xiangyang');
  assert.deepEqual(replaced.factions.find((item) => item.id === 'liu-biao')!.resources, resourcesBefore);
  assert.throws(() => applyLiubiao196Command(replaced, {
    type: 'appoint', factionId: 'liu-biao', personId: 'liu-biao', cityId: 'xiangyang', office: 'general'
  }), /non-ruler/);
  const dismissed = applyLiubiao196Command(replaced, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'none'
  });
  assert.equal(dismissed.persons.find((person) => person.id === 'kuai-yue')?.office, 'none');
});

test('NPCs fill vacant court offices after governors at the monthly strategy step', () => {
  const initial = {
    ...createLiubiao196State(43),
    date: { year: 196, month: 12, day: 31 }
  };
  const next = applyLiubiao196Command(initial, { type: 'advance-day' });

  assert.equal(next.persons.find((person) => person.id === 'jia-xu')?.office, 'administrator');
  assert.equal(next.persons.find((person) => person.id === 'hu-che-er')?.office, 'strategist');
  assert.equal(next.persons.find((person) => person.id === 'zhang-xiu')?.office, 'none');
});

test('rulerless factions keep their cities but skip monthly strategy and diplomatic replies', () => {
  const initial = createLiubiao196State(50);
  const rulerless = {
    ...initial,
    date: { year: 196, month: 12, day: 31 },
    factions: initial.factions.map((faction) => faction.id === 'cao-cao' ? { ...faction, rulerPersonId: null } : faction)
  };
  const monthStart = applyLiubiao196Command(rulerless, { type: 'advance-day' });
  assert.equal(monthStart.cities.find((city) => city.id === 'xuchang')?.ownerFactionId, 'cao-cao');
  assert.equal(monthStart.cities.find((city) => city.id === 'xuchang')?.movableGarrison, 0);
  assert.equal(monthStart.persons.find((person) => person.id === 'cao-cao')?.office, 'none');

  const pendingState = {
    ...initial,
    factions: rulerless.factions,
    proposals: [{
      id: 'proposal-rulerless', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' as const,
      daysRemaining: 24, createdDate: { year: 196, month: 1, day: 1 }, expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending' as const
    }]
  };
  const replyCheck = applyLiubiao196Command(pendingState, { type: 'advance-day' });
  assert.equal(replyCheck.proposals[0]?.status, 'pending');
  assert.equal(replyCheck.factions.find((faction) => faction.id === 'cao-cao')?.rulerPersonId, null);

  const threatened = {
    ...initial,
    date: { year: 196, month: 2, day: 1 },
    factions: rulerless.factions,
    campaigns: [{
      id: 'attack-rulerless-city', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'xuchang',
      commanderId: 'liu-biao', deputyId: null, infantry: 500, cavalry: 0, navy: 0, food: 500, remainingDays: 1
    }]
  };
  const attacked = applyLiubiao196Command(threatened, { type: 'advance-day' });
  assert.equal(attacked.notifications.find((notice) => notice.kind === 'battle-complete')?.battleReport?.defenderMovableGarrison, 0);
});

test('adviser recommendations are deterministic, read-only, scoped by eligibility, and produce valid commands', () => {
  const initial = applyLiubiao196Command(createLiubiao196State(44), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
  const before = serializeLiubiao196State(initial);
  const recommendations = getLiubiao196AdviserRecommendations(initial, 'liu-biao');
  const repeated = getLiubiao196AdviserRecommendations(initial, 'liu-biao');
  const recommendation = recommendations.find((item) => item.adviserPersonId === 'kuai-yue')!;

  assert.deepEqual(recommendations, repeated);
  assert.equal(serializeLiubiao196State(initial), before);
  assert.equal(recommendation.actionId, 'A-ECO-001');
  assert.equal(recommendation.command?.type, 'recruit');
  assert.deepEqual(recommendation.observedDate, initial.date);
  assert.equal(recommendation.risk, 'low');
  assert.ok(applyLiubiao196Command(initial, recommendation.command!).cities.some((city) => city.movableGarrison > 0));

  const withMilitaryAdviser = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const militaryAdvice = getLiubiao196AdviserRecommendations(withMilitaryAdviser, 'liu-biao')
    .find((item) => item.adviserPersonId === 'cai-mao')!;
  assert.equal(militaryAdvice.actionId, null);
  assert.equal(militaryAdvice.risk, 'high');
  assert.match(militaryAdvice.rationale, /情报不足/);

  const illAdviser = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'kuai-yue' ? { ...person, health: 'ill' as const } : person)
  };
  assert.equal(getLiubiao196AdviserRecommendations(illAdviser, 'liu-biao').some((item) => item.adviserPersonId === 'kuai-yue'), false);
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
  const appointed = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' });
  const caiMao = appointed.persons.find((person) => person.id === 'cai-mao')!;
  assert.equal(caiMao.cityId, 'xiangyang');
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
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'wen-pin', cityId: 'jiangling', office: 'administrator' });
  assert.deepEqual(getLiubiao196CityYields(state.cities.find((city) => city.id === 'jiangling')!, 65), { gold: 16, food: 9 });
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'liu-qi', cityId: 'jiangling', office: 'administrator' });

  assert.equal(state.persons.find((person) => person.id === 'wen-pin')?.office, 'none');
  assert.equal(state.persons.filter((person) => person.cityId === 'jiangling' && person.office === 'administrator').length, 1);
  const settled = applyLiubiao196Command({ ...state, date: { year: 196, month: 1, day: 31 } }, { type: 'advance-day' });
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1248);
});

test('city commands reject remote and marching officers without changing state', () => {
  const initial = createLiubiao196State(9);
  const state = { ...initial, cities: initial.cities.map((city) => ({ ...city, movableGarrison: 100 })) };
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'jiangling', infantry: 10, cavalry: 0, officerId: 'liu-biao'
  }), /stationed/);
  for (const [commanderId, deputyId] of [['wen-pin', 'liu-biao'], ['liu-biao', 'wen-pin']]) {
    assert.throws(() => applyLiubiao196Command(state, {
      type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId, deputyId, infantry: 10, cavalry: 0, navy: 0, food: 30
    }), /stationed/);
  }
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'jiangling', targetCityId: 'xiangyang',
    officerId: 'liu-biao', troops: 10, food: 20
  }), /stationed/);
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'recruit-muster', factionId: 'liu-biao',
    allocations: [{ cityId: 'xiangyang', infantry: 10, cavalry: 0 }, { cityId: 'xinye', infantry: 10, cavalry: 0 }]
  }), /stationed/);
  assert.equal(serializeLiubiao196State(state), before);
  const launched = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 10, cavalry: 0, navy: 0, food: 30
  });
  assert.ok(!getLiubiao196CityActionPersons(launched, 'liu-biao', 'xiangyang').some((item) => ['liu-biao', 'cai-mao'].includes(item.id)));
  assert.throws(() => applyLiubiao196Command(launched, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 10, cavalry: 0, officerId: 'liu-biao'
  }), /transit/);
  assert.throws(() => applyLiubiao196Command(launched, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 10, cavalry: 0, navy: 0, food: 30
  }), /present/);
  assert.throws(() => applyLiubiao196Command(launched, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangling',
    officerId: 'cai-mao', troops: 10, food: 20
  }), /stationed/);
});

test('local officers become available only after arrival and remain at the city where their campaign ends', () => {
  const initial = createLiubiao196State(9);
  const moving = applyLiubiao196Command(initial, { type: 'move-person', factionId: 'liu-biao', personId: 'wen-pin', targetCityId: 'xinye' });
  assert.ok(!getLiubiao196CityActionPersons(moving, 'liu-biao', 'jiangling').some((item) => item.id === 'wen-pin'));
  assert.equal(getLiubiao196CityActionPersons(moving, 'liu-biao', 'xinye').length, 0);
  const arrived = Array.from({ length: 3 }).reduce<Liubiao196State>((state) => applyLiubiao196Command(state, { type: 'advance-day' }), moving);
  assert.ok(getLiubiao196CityActionPersons(arrived, 'liu-biao', 'xinye').some((item) => item.id === 'wen-pin'));
  const recruited = applyLiubiao196Command(arrived, { type: 'recruit', factionId: 'liu-biao', cityId: 'xinye', officerId: 'wen-pin', infantry: 1, cavalry: 0 });
  assert.equal(recruited.cities.find((city) => city.id === 'xinye')!.movableGarrison, 1);
  const prepared = { ...initial, cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: 1000 } : city) };
  const launched = applyLiubiao196Command(prepared, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800
  });
  for (const targetFriendly of [false, true]) {
    const nearArrival = { ...launched, campaigns: launched.campaigns.map((campaign) => ({ ...campaign, remainingDays: 1 })),
      cities: launched.cities.map((city) => city.id === 'wancheng' ? { ...city, ownerFactionId: targetFriendly ? 'liu-biao' : city.ownerFactionId, fixedGarrison: 0, movableGarrison: 0 } : city) };
    const settled = applyLiubiao196Command(nearArrival, { type: 'advance-day' });
    for (const id of ['liu-biao', 'cai-mao']) assert.ok(getLiubiao196CityActionPersons(settled, 'liu-biao', 'wancheng').some((item) => item.id === id));
  }
});

test('NPC recruitment and appointments never borrow officers from a different city', () => {
  const initial = createLiubiao196State(9);
  const state = { ...initial, date: { year: 196, month: 1, day: 31 } };
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(settled.cities.find((city) => city.id === 'nanpi')!.mobilizedPopulationPercent, 0);
  assert.ok(settled.cities.find((city) => city.id === 'ye')!.mobilizedPopulationPercent > 0);
  assert.ok(!settled.persons.some((item) => item.cityId === 'nanpi' && item.office === 'administrator'));
  for (const campaign of settled.campaigns) {
    for (const id of [campaign.commanderId, campaign.deputyId]) {
      if (id) assert.equal(settled.persons.find((item) => item.id === id)!.cityId, campaign.fromCityId);
    }
  }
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
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, movableGarrison: 500 } : city),
    persons: base.persons.map((person) => person.id === 'wen-pin' ? { ...person, cityId: 'xinye' } : person)
  };
  const route = getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'jiangling');
  assert.deepEqual(route, { cityIds: ['xinye', 'xiangyang', 'jiangling'], days: 3 });
  assert.equal(getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'wancheng'), null);
  assert.equal(getLiubiao196FriendlyRoute({ ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'huang-zu' } : city) }, 'liu-biao', 'xinye', 'jiangling'), null);
  assert.equal(getLiubiao196TransferFoodRequirement(state, 200, route!.days), 600);

  const dispatched = applyLiubiao196Command(state, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'jiangling', officerId: 'wen-pin', troops: 200, food: 600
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
  assert.equal(state.persons.find((person) => person.id === 'cai-lady')?.spouseId, 'liu-biao');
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
  const unifiedJingzhou = deserializeLiubiao196State(JSON.stringify(unifiedJingzhouVersion));
  assert.equal(unifiedJingzhou.ambition.status, 'active');
  assert.equal(unifiedJingzhou.ambitionHistory.some((record) => record.ambition.id === 'AMB-L-01' && record.status === 'completed'), true);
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

test('a campaign arriving at a friendly target enters without battle or resetting fixed garrison', () => {
  const initial = createLiubiao196State(53);
  const state: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'liu-biao', fixedGarrison: 77, movableGarrison: 123 }
      : city),
    campaigns: [{
      id: 'friendly-arrival', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800, remainingDays: 1
    }]
  };
  const arrived = applyLiubiao196Command(state, { type: 'advance-day' });
  const wancheng = arrived.cities.find((city) => city.id === 'wancheng')!;

  assert.equal(arrived.campaigns.length, 0);
  assert.equal(wancheng.fixedGarrison, 77);
  assert.equal(wancheng.movableGarrison, 723);
  assert.equal(arrived.notifications.some((notification) => notification.kind === 'battle-complete'), false);
  assert.equal(arrived.personMemories.some((memory) => memory.eventType === 'attack' || memory.eventType === 'occupation'), false);
});

test('a supplied campaign travels by road, resolves automatically, and captures the target', () => {
  let state = createLiubiao196State(11);
  state = { ...state, cities: state.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 1000 } : city) };
  while (state.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold < 1200) {
    state = applyLiubiao196Command(state, { type: 'advance-day' });
  }
  state = { ...state, factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 4800 } } : faction) };
  const recruited = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 3600 });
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
  assert.ok(resolved.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.targetPersonId === 'zhang-xiu'
    && memory.eventType === 'attack'));
  assert.ok(resolved.personMemories.some((memory) => memory.observerPersonId === 'zhang-xiu' && memory.targetPersonId === 'zhang-xiu'
    && memory.eventType === 'occupation' && memory.importance === 2));
  assert.equal(resolved.personMemories.some((memory) => memory.observerPersonId === 'yuan-shao' && memory.eventType === 'attack'), false);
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

test('a deceased campaign commander without a deputy resolves with zero effective leadership', () => {
  const initial = {
    ...createLiubiao196State(52),
    date: { year: 196, month: 1, day: 30 },
    campaigns: [{
      id: 'deceased-commander-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'cai-mao', deputyId: null, infantry: 50, cavalry: 0, navy: 0, food: 50, remainingDays: 1
    }],
    persons: createLiubiao196State(52).persons.map((person) => person.id === 'cai-mao'
      ? { ...person, status: 'deceased' as const, health: 'severe' as const, deathDate: { year: 196, month: 1, day: 29 } }
      : person)
  };

  const resolved = applyLiubiao196Command(initial, { type: 'advance-day' });
  const report = resolved.notifications.find((notification) => notification.kind === 'battle-complete')?.battleReport;
  assert.equal(report?.attackPower, 50);
  assert.equal(report?.commanderId, 'cai-mao');
  assert.equal(report?.deputyId, null);
});

test('ruler ambitions initialize from historical content for s196 rulers', () => {
  const state = createLiubiao196State(21);
  const historicalTargets = new Map([
    ['cao-cao', 'Yuzhou'], ['yuan-shao', 'Qingzhou'], ['sun-quan', 'Yangzhou']
  ]);
  for (const [personId, region] of historicalTargets) {
    const ambition = state.rulerAmbitions.find((item) => item.holderPersonId === personId);
    assert.equal(ambition?.id, 'AMB-L-01');
    assert.equal(ambition?.targetRegion, region);
  }
  assert.equal(state.rulerAmbitions.find((item) => item.holderPersonId === 'liu-bei')?.targetValue, 3);
  assert.equal(state.rulerAmbitions.length, state.factions.filter((faction) => faction.rulerPersonId && faction.rulerPersonId !== state.playerPersonId).length);
});

test('ruler ambition resolves after daily settlement, grants rewards, and starts the next link', () => {
  const initial = createLiubiao196State(21);
  const owner = initial.factions.find((faction) => faction.id === 'liu-biao')!;
  const player = initial.persons.find((person) => person.id === 'liu-biao')!;
  const ready = {
    ...initial,
    cities: initial.cities.map((city) => city.region === 'Jingzhou' ? { ...city, ownerFactionId: 'liu-biao' } : city)
  };
  assert.equal(ready.ambitionHistory.length, 0);
  assert.equal(ready.factions.find((faction) => faction.id === 'liu-biao')?.resources.gold, owner.resources.gold);
  const settled = applyLiubiao196Command(ready, { type: 'advance-day' });

  assert.deepEqual(settled.date, { year: 196, month: 1, day: 2 });
  assert.equal(settled.ambitionHistory.length, 1);
  assert.equal(settled.ambitionHistory[0]?.status, 'completed');
  assert.equal(settled.ambitionHistory[0]?.ambition.id, 'AMB-L-01');
  assert.deepEqual(settled.ambitionHistory[0]?.reward, { gold: 600, food: 1200, reputation: 100, favor: 0 });
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')?.resources.gold, owner.resources.gold + 600);
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')?.resources.food, owner.resources.food + 1200);
  assert.equal(settled.persons.find((person) => person.id === 'liu-biao')?.reputation, player.reputation + 100);
  assert.equal(settled.ambition.status, 'active');
  assert.equal('chain' in settled.ambition ? settled.ambition.chain : 0, 2);
  assert.notEqual(settled.ambition.id, 'AMB-L-01');
  assert.ok(settled.notifications.some((notification) => notification.kind === 'ambition-complete' && notification.pause));
  const playerNotice = settled.notifications.find((notification) => notification.kind === 'ambition-complete')!;
  assert.equal(isLiubiao196PlayerNotification(settled, playerNotice), true);
  assert.equal(isLiubiao196PlayerNotification(settled, { ...playerNotice, pause: false }), true);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(settled)), settled);

  const first = applyLiubiao196Command(ready, { type: 'advance-day' });
  const second = applyLiubiao196Command(ready, { type: 'advance-day' });
  assert.deepEqual(first, second);
});

test('NPC ruler ambitions resolve without pausing player time', () => {
  const initial = createLiubiao196State(22);
  const caoCao = initial.persons.find((person) => person.id === 'cao-cao')!;
  const npcAmbition = initial.rulerAmbitions.find((item) => item.holderPersonId === caoCao.id)!;
  const completed = {
    ...npcAmbition, id: 'AMB-L-05' as const, title: '威震天下', targetRegion: null, targetValue: caoCao.reputation,
    status: 'active' as const, completedDate: null
  };
  const ready = {
    ...initial,
    rulerAmbitions: initial.rulerAmbitions.map((ambition) => ambition.holderPersonId === caoCao.id ? completed : ambition)
  };
  const settled = applyLiubiao196Command(ready, { type: 'advance-day' });

  assert.ok(settled.ambitionHistory.some((record) => record.ambition.holderPersonId === caoCao.id && record.status === 'completed'));
  assert.ok(settled.notifications.some((notification) => notification.kind === 'ambition-complete' && !notification.pause
    && !isLiubiao196PlayerNotification(settled, notification)));
  assert.ok(settled.log.some((entry) => entry.includes('曹操达成野望')));

  const npcNotice = settled.notifications.find((notification) => notification.id.startsWith(`ambition-${caoCao.id}-`))!;
  const restored = deserializeLiubiao196State(serializeLiubiao196State({
    ...settled,
    notifications: settled.notifications.map((notification) => ({ ...notification, pause: true }))
  }));
  assert.equal(isLiubiao196PlayerNotification(restored, { ...npcNotice, pause: true }), false);
  const advanced = applyLiubiao196Command(restored, { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 3 });
});

test('a player ruler ambition fails without reward when the player loses ruler identity', () => {
  const initial = createLiubiao196State(24);
  const gold = initial.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold;
  const changedIdentity = {
    ...initial,
    rulerPersonId: 'wen-pin',
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: 'wen-pin' } : faction)
  };
  const settled = applyLiubiao196Command(changedIdentity, { type: 'advance-day' });

  assert.equal(settled.ambition.id, 'earn-merit');
  assert.equal(settled.ambitionHistory[0]?.status, 'failed');
  assert.equal(settled.ambitionHistory[0]?.reward.gold, 0);
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')?.resources.gold, gold);
  assert.ok(settled.notifications.some((notification) => notification.kind === 'ambition-complete' && notification.pause));
});

test('version 17 saves migrate ruler ambitions and reject malformed chains', () => {
  const current = createLiubiao196State(23);
  const legacy = JSON.parse(serializeLiubiao196State(current));
  legacy.version = 17;
  delete legacy.rulerAmbitions;
  delete legacy.ambitionHistory;
  legacy.ambition = { id: 'unify-jingzhou', title: '据有荆州', status: 'active', completedDate: null };
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));

  assert.equal(migrated.version, 19);
  assert.equal(migrated.ambition.id, 'AMB-L-01');
  assert.equal(migrated.ambition.targetRegion, 'Jingzhou');
  assert.equal(migrated.rulerAmbitions.length, migrated.factions.filter((faction) => faction.rulerPersonId && faction.rulerPersonId !== migrated.playerPersonId).length);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);

  const malformed = JSON.parse(serializeLiubiao196State(migrated));
  malformed.rulerAmbitions[0].chain = 0;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(malformed)), /invalid state data/);
});

test('capturing a city outside the ambition target does not complete the ruler ambition', () => {
  let state = createLiubiao196State(21);
  state = { ...state, cities: state.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 1000 } : city) };
  assert.equal(state.ambition.id, 'AMB-L-01');
  assert.equal(getLiubiao196AmbitionProgress(state, state.ambition).target, state.cities.filter((city) => city.region === 'Jingzhou').length);
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1200, cavalry: 0, officerId: 'liu-biao' });
  state = { ...state, factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 5000 } } : faction) };
  state = applyLiubiao196Command(state, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1200, cavalry: 0, navy: 0, food: 3600 });
  state = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.equal(state.ambition.id, 'AMB-L-01');
  assert.equal(state.ambition.status, 'active');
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
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800 });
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
  assert.ok(resolved.personMemories.some((memory) => memory.eventType === 'attack' && memory.actorPersonId === 'liu-biao'));
  assert.equal(resolved.personMemories.some((memory) => memory.eventType === 'occupation'), false);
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
      factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 10000 } } : faction),
      cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: total }
        : city.id === 'wancheng' ? { ...city, ownerFactionId: 'local-chen', fixedGarrison, movableGarrison } : city)
    };
    const launched = applyLiubiao196Command(prepared, {
      type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry, cavalry, navy, food: total * 3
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
    const state = {
      ...initial,
      factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 10000 } } : faction),
      cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: troops } : city)
    };
    const launched = applyLiubiao196Command(state, {
      type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: troops, cavalry: 0, navy: 0, food: troops * 3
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
  const launched = applyLiubiao196Command(recruited, { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800 });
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
  assert.ok(state.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.targetPersonId === 'zhang-xiu' && memory.eventType === 'proposal'));
  assert.ok(state.personMemories.some((memory) => memory.observerPersonId === 'zhang-xiu' && memory.actorPersonId === 'liu-biao' && memory.eventType === 'proposal'));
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
  assert.ok(state.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.targetPersonId === 'huang-zu' && memory.eventType === 'treaty'));
  assert.ok(state.personMemories.some((memory) => memory.observerPersonId === 'huang-zu' && memory.actorPersonId === 'liu-biao' && memory.eventType === 'treaty'));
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

test('monthly health checks each living person once in ID order after the daily and event RNG draws', () => {
  const base = createLiubiao196State(2);
  const blocked = {
    ...base,
    date: { year: 196, month: 1, day: 31 },
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? faction
      : { ...faction, rulerPersonId: null, designatedHeirPersonId: null }),
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, health: 'ill' as const }
      : { ...person, status: 'deceased' as const, deathDate: { year: 195, month: 1, day: 1 } })
  };
  const dayAdvance = nextRandom(blocked.rngState);
  const [healthRoll, afterHealth] = randomInt(dayAdvance.state, 10000);
  const expected = getLiubiao196HealthOutcome(blocked.persons.find((person) => person.id === 'liu-biao')!, { year: 196, month: 2, day: 1 }, healthRoll);
  const advanced = applyLiubiao196Command(blocked, { type: 'advance-day' });

  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
  assert.equal(advanced.rngState, afterHealth.state);
  assert.equal(advanced.persons.find((person) => person.id === 'liu-biao')?.health, expected.health);
  assert.equal(advanced.persons.filter((person) => person.status === 'alive').length, 1);
});

test('a severe ruler death installs the designated adult heir and blocks time until player succession', () => {
  let seed = 1;
  let healthRoll = 10000;
  while (healthRoll >= 2000) {
    seed += 1;
    healthRoll = randomInt(nextRandom(seed).state, 10000)[0];
  }
  const base = createLiubiao196State(seed);
  const initial = {
    ...base,
    rngState: seed,
    date: { year: 196, month: 1, day: 31 },
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? faction
      : { ...faction, rulerPersonId: null, designatedHeirPersonId: null }),
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, health: 'severe' as const }
      : person.id === 'liu-qi' || person.id === 'wen-pin'
        ? person
        : { ...person, status: 'deceased' as const, deathDate: { year: 195, month: 1, day: 1 } })
  };
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });
  const successionNotice = advanced.notifications.find((notification) => notification.kind === 'succession-choice')!;

  assert.equal(advanced.persons.find((person) => person.id === 'liu-biao')?.status, 'deceased');
  assert.equal(advanced.ambition.status, 'failed');
  assert.ok(advanced.ambitionHistory.some((record) => record.ambition.holderPersonId === 'liu-biao' && record.status === 'failed'));
  assert.equal(advanced.factions.find((faction) => faction.id === 'liu-biao')?.rulerPersonId, 'liu-qi');
  assert.equal(advanced.playerPersonId, 'liu-biao');
  assert.ok(advanced.personMemories.some((memory) => memory.observerPersonId === 'liu-qi' && memory.actorPersonId === 'liu-biao'
    && memory.eventType === 'death' && memory.importance === 2));
  assert.ok(advanced.personMemories.some((memory) => memory.observerPersonId === 'liu-qi' && memory.actorPersonId === 'liu-biao'
    && memory.targetPersonId === 'liu-qi' && memory.eventType === 'succession' && memory.source === 'witnessed'));
  assert.deepEqual(successionNotice.candidatePersonIds, ['liu-qi', 'wen-pin']);
  assert.equal(successionNotice.pause, true);
  assert.deepEqual(advanced.personMemories.filter((memory) => memory.eventType === 'death' || memory.eventType === 'succession')
    .map((memory) => `${memory.observerPersonId}:${memory.eventType}`), [
      'liu-qi:death', 'liu-qi:succession', 'wen-pin:death', 'wen-pin:succession'
    ]);
  assert.deepEqual(advanced.personMemories.filter((memory) => memory.observerPersonId === 'liu-qi').map((memory) => memory.sequence), [1, 2]);
  assert.deepEqual(applyLiubiao196Command(advanced, { type: 'advance-day' }), advanced);
  const restoredPending = deserializeLiubiao196State(serializeLiubiao196State(advanced));
  assert.deepEqual(restoredPending, advanced);
  const succeeded = applyLiubiao196Command(restoredPending, { type: 'choose-successor', personId: 'liu-qi' });
  assert.equal(succeeded.playerPersonId, 'liu-qi');
  assert.equal(succeeded.notifications.some((notification) => notification.kind === 'succession-choice'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(succeeded)), succeeded);
});

test('version 16 saves migrate to v17 person lifecycle and family fields', () => {
  const legacy = JSON.parse(serializeLiubiao196State(createLiubiao196State(47)));
  legacy.version = 16;
  delete legacy.scenarioId;
  delete legacy.familyHistory;
  delete legacy.personActionCooldowns;
  delete legacy.personMemories;
  for (const faction of legacy.factions) {
    delete faction.rulerPersonId;
    delete faction.designatedHeirPersonId;
  }
  for (const person of legacy.persons) {
    for (const field of ['sex', 'birthYear', 'deathYear', 'health', 'reputation', 'spouseId', 'concubineIds', 'fatherId', 'motherId', 'birthOrder', 'adoptiveParentId', 'adoptionDate', 'lineage', 'educationFocus', 'nextMemorySequence']) delete person[field];
    if (person.id === 'liu-biao') person.deathDate = { year: 208, month: 1, day: 1 };
  }

  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  const liuBiao = migrated.persons.find((person) => person.id === 'liu-biao')!;
  assert.equal(migrated.version, 19);
  assert.equal(migrated.scenarioId, 's196');
  assert.equal(liuBiao.deathDate, null);
  assert.equal(liuBiao.spouseId, 'cai-lady');
  assert.equal(migrated.familyHistory[0]?.formedDate, null);
  assert.equal(migrated.personMemories.length, 0);
  assert.equal(migrated.personActionCooldowns.length, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);
});