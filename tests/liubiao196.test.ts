import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196IntelligenceForObserver,
  getLiubiao196ScoutPreview,
  getLiubiao196ProposalPreview,
  getLiubiao196InstantDiplomacyPreview,
  getLiubiao196GiftProtectionRemaining,
  getLiubiao196DiplomacyCooldownRemaining,
  getLiubiao196DiplomacyCooldownDeadline,
  liubiao196DiplomacyParams,
  liubiao196DiplomacyActions,
  liubiao196DiplomacyActionLabel,
  liubiao196TruceDurationDays,
  getLiubiao196ScoutedRoadsForObserver,
  getLiubiao196VisibleCityIds,
  getLiubiao196AmbitionProgress,
  getLiubiao196CampaignFoodRequirement,
  getLiubiao196CityActionPersons,
  getLiubiao196AdviserRecommendations,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  getLiubiao196CityYields,
  getLiubiao196NextMonthCityProjection,
  getLiubiao196FriendlyRoute,
  getLiubiao196EffectiveAttribute,
  getLiubiao196BirthOutcome,
  getLiubiao196HealthOutcome,
  getLiubiao196PersonAge,
  getLiubiaoPersonRelation,
  getLiubiao196TransferFoodRequirement,
  isLiubiao196PlayerNotification,
  isLiubiao196BlockingNotification,
  liubiao196Roads,
  liubiao196MaxMobilizedPopulationPercent,
  planLiubiao196Recruitment,
  serializeLiubiao196State,
  settleLiubiao196MonthlyBirths,
  liubiao196TroopsTotal,
  liubiao196TrainingParams,
  liubiao196AttackPower,
  liubiao196CityDefense,
  getLiubiao196TrainTroopsOfficers,
  getLiubiao196TrainingCooldownRemaining,
  getLiubiao196DevelopmentOfficers,
  getLiubiao196DevelopmentCooldownRemaining,
  getLiubiao196FortifyCooldownRemaining,
  liubiao196FortifyParams,
  getLiubiao196CivicActionOfficers,
  getLiubiao196CivicActionPreview,
  getLiubiao196PacifyCooldownRemaining,
  getLiubiao196LevyCooldownRemaining,
  liubiao196CivicParams,
  getLiubiao196CityPublicOrder as civicCityPublicOrder,
  getLiubiao196CityMonthlyPopulationGrowthRate as civicPopulationGrowthRate,
  liubiao196RansomAmount,
  getLiubiao196DraftPreview,
  getLiubiao196ExecutePreview,
  liubiao196PayRansomAmount,
  getLiubiao196PayRansomPreview,
  getLiubiao196PersonIdentity,
  getLiubiao196PlayerFactionId,
  getLiubiao196IsRelatedToPlayerFaction,
  getLiubiao196ServeEligibility,
  getLiubiao196RetireEligibility,
  getLiubiao196ServePreview,
  getLiubiao196RetirePreview,
  getLiubiao196RiseEligibility,
  getLiubiao196IndependenceEligibility,
  getLiubiao196RiseInArmsPreview,
  getLiubiao196DeclareIndependencePreview
} from '../src/simulation/liubiao196';
import type { Liubiao196City, Liubiao196Command, Liubiao196Date, Liubiao196DiplomacyAction, Liubiao196DiplomacyCooldown, Liubiao196Faction, Liubiao196Notification, Liubiao196Office, Liubiao196Person, Liubiao196PersonRelation, Liubiao196State, Liubiao196Truce, Liubiao196Troops } from '../src/simulation/liubiao196';
import { randomEventCatalog, type RandomEventDefinition } from '../src/simulation/eventCatalog';
import { domesticDevelopmentParams } from '../src/simulation/generated/domesticDevelopmentParams';
import { diplomacyParams } from '../src/simulation/generated/diplomacyParams';
import { identityActionParams } from '../src/simulation/generated/identityActionParams';
import { parseDomesticDevelopmentParameters, renderDomesticDevelopmentModule } from '../scripts/generate-domestic-development-params';
import { readFileSync } from 'node:fs';
import { nextRandom, randomInt } from '../src/simulation/rng';
import { createOccupiedJianglingState, createJianglingSelectionState } from './jiangling-fixture';

test('Jiangling actual occupation refreshes intelligence and permits a lawful Xiangyang counterattack', () => {
  const occupied = createOccupiedJianglingState();
  const target = occupied.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(target.ownerFactionId, 'jingnan-gentry');
  assert.ok(occupied.notifications.some((notice) => notice.battleReport?.won));
  const intelligence = getLiubiao196IntelligenceForObserver(occupied, 'liu-biao').find((entry) => entry.cityId === target.id)!;
  assert.equal(intelligence.status, 'current');
  assert.equal(intelligence.report?.ownerFactionName, '荆南豪强');
  assert.deepEqual(intelligence.report?.observedDate, occupied.date);
  assert.equal(intelligence.report?.movableGarrison, garrisonTotal(target));
  assert.ok(liubiao196Roads.some(([from, to, days]) => from === 'xiangyang' && to === target.id && days === 2));
  const state = createJianglingSelectionState();
  assert.equal(state.treaties.length, 0);
  assert.equal(getLiubiao196CityActionPersons(state, 'liu-biao', 'xiangyang').some((person) => person.id === 'cai-mao'), true);
  const food = getLiubiao196CampaignFoodRequirement(state, 'xiangyang', target.id, 600);
  assert.equal(food, 1200);
  assert.equal(state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, 1800);
  const command = {
    type: 'launch-campaign' as const, factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: target.id,
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 600, cavalry: 0, navy: 0, food
  };
  const before = serializeLiubiao196State(state);
  const launched = applyLiubiao196Command(state, command);
  assert.equal(launched.campaigns.length, 1);
  assert.equal(launched.campaigns[0]!.targetCityId, target.id);
  assert.equal(serializeLiubiao196State(state), before);
  for (const invalid of [
    { ...command, targetCityId: 'xinye' }, // own
    { ...command, targetCityId: 'changsha' }, // visible, no direct road
    { ...command, food: food - 1 },
    { ...command, commanderId: 'jingnan-commander' }
  ]) {
    assert.throws(() => applyLiubiao196Command(state, invalid));
    assert.equal(serializeLiubiao196State(state), before);
  }
  const unfunded = { ...state, factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: food - 1 } } : faction) };
  const unfundedBefore = serializeLiubiao196State(unfunded);
  assert.throws(() => applyLiubiao196Command(unfunded, command));
  assert.equal(serializeLiubiao196State(unfunded), unfundedBefore);
});

function garrison(infantry: number, cavalry = 0, navy = 0): Liubiao196Troops {
  return { infantry, cavalry, navy };
}
function garrisonTotal(city: Liubiao196City): number {
  return liubiao196TroopsTotal(city.movableGarrison);
}
function maybeGarrisonTotal(city: Liubiao196City | undefined): number | undefined {
  return city ? garrisonTotal(city) : undefined;
}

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

function createCalendarVerificationState(date: Liubiao196State['date'], seed: number): Liubiao196State {
  const initial = createLiubiao196State(seed);
  const playerCities = initial.cities.filter((city) => city.ownerFactionId === 'liu-biao');
  return {
    ...initial,
    date,
    rulerPersonId: null,
    designatedHeirPersonId: null,
    ambition: { id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: date },
    rulerAmbitions: [],
    ambitionHistory: [],
    historicalEvent: { id: 'jingzhou-tension-196', status: 'missed', checkedDate: date, endsDate: null },
    historicalEvents: initial.historicalEvents.map((event) => ({ ...event, status: 'missed', checkedDate: date })),
    successionEvent: { id: 'cai-intervention-207', status: 'missed', checkedDate: date },
    factions: initial.factions.map((faction) => ({ ...faction, rulerPersonId: null, designatedHeirPersonId: null })),
    persons: initial.persons.map((person) => ({
      ...person, office: 'none', health: 'healthy', status: 'deceased', deathYear: date.year,
      deathDate: date, successorId: null
    })),
    randomEventHistory: randomEventCatalog.flatMap((event) => playerCities.map((city) => ({
      id: event.id, cityId: city.id, date, choiceId: null, status: 'resolved' as const
    }))),
    notifications: []
  };
}

function projectedPlayerMonthlyIncome(state: Liubiao196State) {
  return state.cities.filter((city) => city.ownerFactionId === 'liu-biao')
    .map((city) => getLiubiao196NextMonthCityProjection(city, false).yields)
    .reduce((sum, yields) => ({ gold: sum.gold + yields.gold, food: sum.food + yields.food }), { gold: 0, food: 0 });
}

function monthlySummaryCount(state: Liubiao196State) {
  return state.log.filter((entry) => /^\d+年\d+月：月度税收、人口增长已结算。$/.test(entry)).length;
}

function assertCalendarAdvance(
  state: Liubiao196State,
  expectedDate: Liubiao196State['date'],
  expectMonthlySettlement = false
): Liubiao196State {
  const beforeFaction = state.factions.find((faction) => faction.id === 'liu-biao')!;
  const expectedIncome = expectMonthlySettlement ? projectedPlayerMonthlyIncome(state) : { gold: 0, food: 0 };
  const beforeSummaryCount = monthlySummaryCount(state);
  const advanced = applyLiubiao196Command(state, { type: 'advance-day' });
  const afterFaction = advanced.factions.find((faction) => faction.id === 'liu-biao')!;
  assert.deepEqual(advanced.date, expectedDate);
  assert.equal(afterFaction.resources.gold - beforeFaction.resources.gold, expectedIncome.gold);
  assert.equal(afterFaction.resources.food - beforeFaction.resources.food, expectedIncome.food);
  assert.equal(monthlySummaryCount(advanced) - beforeSummaryCount, expectMonthlySettlement ? 1 : 0);
  assert.deepEqual(advanced.notifications, state.notifications);
  return advanced;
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
  assert.equal(report?.movableGarrison, maybeGarrisonTotal(updated.cities.find((city) => city.id === 'xiangyang')));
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

  assert.equal(migrated.version, 29);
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
  assert.deepEqual(recruited.cities.find((city) => city.id === 'xiangyang')?.movableGarrison, garrison(600));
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
  assert.ok(state.cities.every((city) => city.fixedGarrison === 300 && garrisonTotal(city) === 0));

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

test('R-TIME-001 default opening day advances one day without changing player resources', () => {
  const initial = createLiubiao196State(8101);
  const initialFaction = initial.factions.find((faction) => faction.id === 'liu-biao')!;
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });
  const advancedFaction = advanced.factions.find((faction) => faction.id === 'liu-biao')!;

  assert.deepEqual(initial.date, { year: 196, month: 1, day: 1 });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  assert.equal(advancedFaction.resources.gold, initialFaction.resources.gold);
  assert.equal(advancedFaction.resources.food, initialFaction.resources.food);
});

function createGameplaySliceBase() {
  const base = createLiubiao196State(8101);
  assert.equal(base.scenarioId, 's196');
  assert.deepEqual(base.date, { year: 196, month: 1, day: 1 });
  assert.equal(base.notifications.some((notice) => isLiubiao196PlayerNotification(base, notice)), false);
  return base;
}

function createGameplaySlicePaused(base: Liubiao196State): Liubiao196State {
  // Synthetic already-settled notification gate fixture, not command-generated diplomacy evidence.
  const notices: readonly Liubiao196Notification[] = [1, 2].map((number) => ({
    id: `gameplay-slice-notice-${number}`, kind: 'diplomacy',
    title: `Gameplay slice gate fixture ${number}`, pause: true
  }));
  const paused = { ...base, notifications: [...base.notifications, ...notices] };
  assert.equal(new Set(paused.notifications.map((notice) => notice.id)).size, paused.notifications.length);
  for (const notice of notices) assert.equal(isLiubiao196PlayerNotification(paused, notice), true);
  return paused;
}

function gameplaySliceSummary(state: Liubiao196State) {
  const { gold, food } = state.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  return { date: state.date, notificationIds: state.notifications.map((notice) => notice.id), gold, food, rngState: state.rngState };
}

test('gameplay-slice-v1 G-S1 normal single day is deterministic and preserves both inputs', () => {
  const base = createGameplaySliceBase();
  const repeatBase = createGameplaySliceBase();
  const before = structuredClone(base);
  const repeatBefore = structuredClone(repeatBase);
  const advanced = applyLiubiao196Command(base, { type: 'advance-day' });
  const repeated = applyLiubiao196Command(repeatBase, { type: 'advance-day' });

  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  const resources = advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  const originalResources = before.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  assert.equal(resources.gold, originalResources.gold);
  assert.equal(resources.food, originalResources.food);
  assert.deepEqual(advanced, repeated);
  assert.deepEqual(base, before);
  assert.deepEqual(repeatBase, repeatBefore);
  console.log('gameplay-slice-v1 G-S1', JSON.stringify({ before: gameplaySliceSummary(before), actual: gameplaySliceSummary(advanced), fullControlEqual: true, inputsUnchanged: true }));
});

test('gameplay-slice-v1 G-S2 repeated blocked days and partial acknowledgement remain full-state no-ops', () => {
  const base = createGameplaySliceBase();
  const baseBefore = structuredClone(base);
  const paused = createGameplaySlicePaused(base);
  const pausedBefore = structuredClone(paused);
  const first = applyLiubiao196Command(paused, { type: 'advance-day' });
  assert.deepEqual(first, pausedBefore);
  assert.deepEqual(paused, pausedBefore);
  const firstBefore = structuredClone(first);
  const second = applyLiubiao196Command(first, { type: 'advance-day' });
  assert.deepEqual(second, pausedBefore);
  assert.deepEqual(first, firstBefore);

  const secondBefore = structuredClone(second);
  const partial = applyLiubiao196Command(second, { type: 'acknowledge-notification', notificationId: 'gameplay-slice-notice-1' });
  assert.deepEqual(partial, { ...secondBefore, notifications: secondBefore.notifications.filter((notice) => notice.id !== 'gameplay-slice-notice-1') });
  assert.deepEqual(second, secondBefore);
  const remaining = partial.notifications.find((notice) => notice.id === 'gameplay-slice-notice-2');
  assert.ok(remaining);
  assert.equal(isLiubiao196PlayerNotification(partial, remaining), true);
  const partialBefore = structuredClone(partial);
  const blocked = applyLiubiao196Command(partial, { type: 'advance-day' });
  assert.deepEqual(blocked, partialBefore);
  assert.deepEqual(blocked.date, { year: 196, month: 1, day: 1 });
  assert.deepEqual(partial, partialBefore);
  // Recheck earlier inputs after the entire sequence, including any shared nested fields.
  assert.deepEqual(base, baseBefore);
  assert.deepEqual(paused, pausedBefore);
  assert.deepEqual(first, firstBefore);
  assert.deepEqual(second, secondBefore);
  console.log('gameplay-slice-v1 G-S2', JSON.stringify({ before: gameplaySliceSummary(pausedBefore), first: gameplaySliceSummary(first), second: gameplaySliceSummary(second), partial: gameplaySliceSummary(partial), blocked: gameplaySliceSummary(blocked), fullNoOps: true, acknowledgementOnlyFiltersId: true, inputsUnchanged: true }));
});

test('gameplay-slice-v1 G-S3 all acknowledgements restore exactly one day matching the direct control', () => {
  const base = createGameplaySliceBase();
  const baseBefore = structuredClone(base);
  const paused = createGameplaySlicePaused(base);
  const pausedBefore = structuredClone(paused);
  let state = paused;
  const inputs: { state: Liubiao196State; before: Liubiao196State }[] = [];
  const acknowledgementSummaries = [];
  for (const notificationId of ['gameplay-slice-notice-1', 'gameplay-slice-notice-2']) {
    const input = state;
    const before = structuredClone(input);
    inputs.push({ state: input, before });
    state = applyLiubiao196Command(input, { type: 'acknowledge-notification', notificationId });
    assert.deepEqual(state, { ...before, notifications: before.notifications.filter((notice) => notice.id !== notificationId) });
    assert.deepEqual(input, before);
    acknowledgementSummaries.push(gameplaySliceSummary(state));
  }
  assert.deepEqual(state, baseBefore);
  assert.equal(state.notifications.some((notice) => isLiubiao196PlayerNotification(state, notice)), false);
  const readyBefore = structuredClone(state);
  const advanced = applyLiubiao196Command(state, { type: 'advance-day' });
  // Same independent seed/operation control as G-S1; no cross-test mutable state.
  const controlBase = createGameplaySliceBase();
  const controlBefore = structuredClone(controlBase);
  const control = applyLiubiao196Command(controlBase, { type: 'advance-day' });
  assert.deepEqual(advanced, control);
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  const resources = advanced.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  const originalResources = baseBefore.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  assert.equal(resources.gold, originalResources.gold);
  assert.equal(resources.food, originalResources.food);
  assert.deepEqual(state, readyBefore);
  assert.deepEqual(controlBase, controlBefore);
  assert.deepEqual(base, baseBefore);
  assert.deepEqual(paused, pausedBefore);
  for (const input of inputs) assert.deepEqual(input.state, input.before);
  console.log('gameplay-slice-v1 G-S3', JSON.stringify({ before: gameplaySliceSummary(pausedBefore), acknowledgements: acknowledgementSummaries, actual: gameplaySliceSummary(advanced), control: gameplaySliceSummary(control), fullControlEqual: true, acknowledgementOnlyFiltersId: true, inputsUnchanged: true }));
});

test('R-TIME-001 monthly income is credited exactly once across the January boundary', () => {
  let state = createCalendarVerificationState({ year: 196, month: 1, day: 30 }, 8102);
  state = assertCalendarAdvance(state, { year: 196, month: 1, day: 31 });
  state = assertCalendarAdvance(state, { year: 196, month: 2, day: 1 }, true);
  assertCalendarAdvance(state, { year: 196, month: 2, day: 2 });
});

test('R-TIME-001 leap day and monthly income occur exactly once across the February boundary', () => {
  let state = createCalendarVerificationState({ year: 196, month: 2, day: 28 }, 8103);
  state = assertCalendarAdvance(state, { year: 196, month: 2, day: 29 });
  state = assertCalendarAdvance(state, { year: 196, month: 3, day: 1 }, true);
  assertCalendarAdvance(state, { year: 196, month: 3, day: 2 });
});

test('R-TIME-001 Gregorian common year 197 has no February 29', () => {
  let state = createCalendarVerificationState({ year: 197, month: 2, day: 27 }, 8104);
  state = assertCalendarAdvance(state, { year: 197, month: 2, day: 28 });
  assertCalendarAdvance(state, { year: 197, month: 3, day: 1 }, true);
});

test('R-TIME-001 Gregorian century year 1900 is not a leap year', () => {
  const state = createCalendarVerificationState({ year: 1900, month: 2, day: 28 }, 8105);
  assertCalendarAdvance(state, { year: 1900, month: 3, day: 1 }, true);
});

test('R-TIME-001 Gregorian four-century year 2000 includes February 29 and advances to March', () => {
  let state = createCalendarVerificationState({ year: 2000, month: 2, day: 28 }, 8106);
  state = assertCalendarAdvance(state, { year: 2000, month: 2, day: 29 });
  assertCalendarAdvance(state, { year: 2000, month: 3, day: 1 }, true);
});

test('R-TIME-001 fixed vectors cover 30-day and 31-day month ends', () => {
  const vectors = [
    { from: { year: 196, month: 1, day: 31 }, to: { year: 196, month: 2, day: 1 } },
    { from: { year: 196, month: 3, day: 31 }, to: { year: 196, month: 4, day: 1 } },
    { from: { year: 196, month: 5, day: 31 }, to: { year: 196, month: 6, day: 1 } },
    { from: { year: 196, month: 7, day: 31 }, to: { year: 196, month: 8, day: 1 } },
    { from: { year: 196, month: 8, day: 31 }, to: { year: 196, month: 9, day: 1 } },
    { from: { year: 196, month: 10, day: 31 }, to: { year: 196, month: 11, day: 1 } },
    { from: { year: 196, month: 4, day: 30 }, to: { year: 196, month: 5, day: 1 } },
    { from: { year: 196, month: 6, day: 30 }, to: { year: 196, month: 7, day: 1 } },
    { from: { year: 196, month: 9, day: 30 }, to: { year: 196, month: 10, day: 1 } },
    { from: { year: 196, month: 11, day: 30 }, to: { year: 196, month: 12, day: 1 } }
  ];
  for (const { from, to } of vectors) {
    const initial = createCalendarVerificationState(from, 8110 + from.month);
    const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });
    assert.deepEqual(advanced.date, to);
  }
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
  assert.equal(resolved.cities.find((item) => item.id === cityBefore.id)?.population, Math.max(0, cityBefore.population + (effect.population ?? 0)));
  assert.equal(resolved.cities.find((item) => item.id === cityBefore.id)?.fort, Math.max(0, Math.min(100, cityBefore.fort + (effect.fort ?? 0))));
  assert.equal(maybeGarrisonTotal(resolved.cities.find((item) => item.id === cityBefore.id)), Math.max(0, garrisonTotal(cityBefore) + (effect.soldiers ?? 0)));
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
    cities: createLiubiao196State(19).cities.map((city) => city.id === 'wancheng' ? { ...city, welfare: 17 } : city),
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    }
  };
  const submitted = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(submitted.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'triggered');
  assert.equal(submitted.cities.find((item) => item.id === 'wancheng')?.ownerFactionId, 'cao-cao');
  assert.equal(submitted.cities.find((item) => item.id === 'wancheng')?.welfare, 17, 'historical city transfer preserves welfare');
  // U7：张绣部众不再被事件「转入曹操」条款改写，按 §5.2 撤离为浪人。
  assert.equal(submitted.persons.find((item) => item.id === 'jia-xu')?.factionId, null);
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
      ? { ...item, ownerFactionId: 'cao-cao', movableGarrison: garrison(10000) }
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
    cities: state.cities.map((item) => item.id === 'wancheng' ? { ...item, movableGarrison: garrison(0) } : item),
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
  assert.equal(migrated.version, 29);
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
  const originalXiangyang = oldSave.cities.find((city: Liubiao196City) => city.id === 'xiangyang');
  const retainedXiangyang = {
    ownerFactionId: originalXiangyang.ownerFactionId, population: originalXiangyang.population, land: originalXiangyang.land,
    fort: originalXiangyang.fort, fixedGarrison: originalXiangyang.fixedGarrison, movableGarrison: originalXiangyang.movableGarrison
  };
  for (const city of oldSave.cities) { delete city.agriculture; delete city.cityWorks; }
  const expansionFactionIds = ['liu-bei', 'yuan-shu', 'kong-rong', 'qingzhou-turbans', 'lu-bu', 'liu-yao', 'ma-teng', 'han-sui', 'liu-yan', 'zhang-lu'];
  const expansionPersonIds = ['liu-bei', 'cao-cao', 'yuan-shao', 'sun-quan', 'yuan-shu', 'kong-rong', 'lu-bu', 'liu-yao', 'ma-teng', 'han-sui', 'liu-yan', 'zhang-lu', 'qingzhou-commander'];
  oldSave.cities = oldSave.cities.filter((city: { region: string }) => city.region === 'Jingzhou');
  oldSave.factions = oldSave.factions.filter((faction: { id: string }) => !expansionFactionIds.includes(faction.id));
  oldSave.persons = oldSave.persons.filter((person: { id: string }) => !expansionPersonIds.includes(person.id));

  const migrated = deserializeLiubiao196State(JSON.stringify(oldSave));
  assert.equal(migrated.version, 29);
  assert.equal(migrated.cities.length, 32);
  assert.equal(migrated.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'liu-biao');
  const expandedCity = migrated.cities.find((city) => city.id === 'ye');
  assert.ok(expandedCity && expandedCity.region === 'Jizhou');
  assert.equal(expandedCity.agriculture, 0);
  assert.deepEqual(expandedCity.cityWorks, {});
  const migratedXiangyang = migrated.cities.find((city) => city.id === 'xiangyang')!;
  assert.deepEqual({
    ownerFactionId: migratedXiangyang.ownerFactionId, population: migratedXiangyang.population, land: migratedXiangyang.land,
    fort: migratedXiangyang.fort, fixedGarrison: migratedXiangyang.fixedGarrison, movableGarrison: migratedXiangyang.movableGarrison
  }, retainedXiangyang);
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
  // §11.2：NPC 月度训练抬升出发城训练度，攻方最小取胜兵力减少 12，宛城留守相应增加。
  assert.equal(maybeGarrisonTotal(advanced.cities.find((city) => city.id === 'wancheng')), 89);
  assert.equal(maybeGarrisonTotal(advanced.cities.find((city) => city.id === 'jiangxia')), 240);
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

  assert.equal(maybeGarrisonTotal(advanced.cities.find((city) => city.id === 'changsha')), 114);
  assert.equal(maybeGarrisonTotal(advanced.cities.find((city) => city.id === 'wuling')), 0);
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
      commanderId: 'cao-cao', deputyId: 'cao-cao', infantry: 1000, cavalry: 0, navy: 0, food: 1000, remainingDays: 1, trainingAtLaunch: 50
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

test('R-TIME-005 C-01 independent blocking predicate requires pause and player relevance', () => {
  const state = createLiubiao196State(196);
  const playerNotice: Liubiao196Notification = {
    id: 'rtime005-player-probe', kind: 'person-event', title: '玩家探针', pause: false, personId: state.playerPersonId
  };
  const npcNotice: Liubiao196Notification = {
    id: 'rtime005-npc-probe', kind: 'person-event', title: 'NPC 探针', pause: true, personId: 'cao-cao'
  };
  // 既有语义只回答“与玩家相关”，与 pause 无关，必须保持不变。
  assert.equal(isLiubiao196PlayerNotification(state, playerNotice), true);
  assert.equal(isLiubiao196PlayerNotification(state, { ...playerNotice, pause: false }), true);
  assert.equal(isLiubiao196PlayerNotification(state, npcNotice), false);
  // 新判据是 pause 与玩家相关性的合取。
  assert.equal(isLiubiao196BlockingNotification(state, playerNotice), false);
  assert.equal(isLiubiao196BlockingNotification(state, { ...playerNotice, pause: true }), true);
  assert.equal(isLiubiao196BlockingNotification(state, npcNotice), false);
  // 模拟门禁按新判据：pause:false 玩家通知放行，pause:true 玩家通知阻断。
  assert.deepEqual(applyLiubiao196Command({ ...state, notifications: [playerNotice] }, { type: 'advance-day' }).date,
    { year: 196, month: 1, day: 2 });
  assert.deepEqual(applyLiubiao196Command({ ...state, notifications: [{ ...playerNotice, pause: true }] }, { type: 'advance-day' }).date,
    state.date);
});

test('R-TIME-005 C-02 pause:false player notice lets advance-day finish one full day', () => {
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-nonblocking-day', kind: 'person-event', title: '不阻断通知', pause: false, personId: base.playerPersonId
  };
  const state: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 5 }, notifications: [notice] };
  const advanced = applyLiubiao196Command(state, { type: 'advance-day' });
  const plain = applyLiubiao196Command({ ...state, notifications: [] }, { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 6 });
  assert.equal(advanced.notifications.some((item) => item.id === notice.id), true);
  // 当日 1–12 步完整执行：除该通知本身外，与无通知等价状态逐字段一致。
  assert.deepEqual({ ...advanced, notifications: advanced.notifications.filter((item) => item.id !== notice.id) }, plain);
});

test('R-TIME-005 C-03 pause:false player notice does not suppress monthly random event roll', () => {
  const initial: Liubiao196State = {
    ...createLiubiao196State(196),
    date: { year: 196, month: 3, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
    }
  };
  const notice: Liubiao196Notification = {
    id: 'rtime005-nonblocking-month', kind: 'person-event', title: '不阻断通知', pause: false, personId: initial.playerPersonId
  };
  let triggered = false;
  for (let seed = 1; seed <= 1000; seed += 1) {
    const state = { ...initial, seed, rngState: seed };
    const withoutNotice = applyLiubiao196Command(state, { type: 'advance-day' });
    if (!withoutNotice.notifications.some((notification) => notification.eventChoices)) continue;
    const withNotice = applyLiubiao196Command({ ...state, notifications: [notice] }, { type: 'advance-day' });
    assert.deepEqual(withNotice.randomEventHistory, withoutNotice.randomEventHistory);
    assert.equal(withNotice.rngState, withoutNotice.rngState);
    assert.ok(withNotice.notifications.some((notification) => notification.eventChoices));
    assert.equal(withNotice.notifications.some((notification) => notification.id === notice.id), true);
    triggered = true;
    break;
  }
  assert.equal(triggered, true);
});

test('R-TIME-005 C-04 pause:true player notice blocks advance-day and keeps notice pending', () => {
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-blocking-month', kind: 'person-event', title: '阻断通知', pause: true, personId: base.playerPersonId
  };
  // 月末夹具：若月初抽取门禁误放行，rngState / randomEventHistory / log 都会变化。
  const state: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 31 }, notifications: [notice] };
  const next = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(next.date, state.date);
  assert.equal(next.rngState, state.rngState);
  assert.equal(next.log.length, state.log.length);
  assert.deepEqual(next.randomEventHistory, state.randomEventHistory);
  assert.equal(next.notifications.some((item) => item.id === notice.id && item.pause === true), true);
});

test('NPC sends only the minimum winning force and keeps surplus troops in the source city', () => {
  const state = createLiubiao196State(20);
  const initial = {
    ...state,
    date: { year: 196, month: 1, day: 31 },
    cities: state.cities.map((city) => city.id === 'wancheng'
      ? { ...city, movableGarrison: garrison(1400), mobilizedPopulationPercent: 1400 / city.population * 100 }
      : city)
  };
  const advanced = applyLiubiao196Command(initial, { type: 'advance-day' });
  const campaign = advanced.campaigns.find((item) => item.factionId === 'zhang-xiu' && item.fromCityId === 'wancheng');

  assert.ok(campaign);
  const target = advanced.cities.find((city) => city.id === campaign.targetCityId)!;
  const commander = advanced.persons.find((person) => person.id === campaign.commanderId)!;
  // §11.2：攻方战力与守方防御已含训练度乘数，期望值口径同步到共享公式；trainingAtLaunch 为发起快照。
  const defense = liubiao196CityDefense(target);
  let minimumWinningForce = 1;
  while (liubiao196AttackPower(minimumWinningForce, commander, campaign.trainingAtLaunch) < defense) minimumWinningForce += 1;
  assert.equal(campaign.infantry, minimumWinningForce);
  const remainingGarrison = maybeGarrisonTotal(advanced.cities.find((city) => city.id === 'wancheng')) ?? 0;
  assert.ok(remainingGarrison > 0);
  assert.ok(remainingGarrison + campaign.infantry >= 1400);
});

test('NPC recruits a legal last-day defense before an incoming campaign resolves', () => {
  const state = createLiubiao196State(22);
  const defended = {
    ...state,
    factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, food: 10000 } } : faction),
    cities: state.cities.map((city) => city.id === 'jiangxia'
      ? { ...city, fixedGarrison: 500, movableGarrison: garrison(1100), mobilizedPopulationPercent: 13.75 }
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
  assert.equal(maybeGarrisonTotal(approaching.cities.find((city) => city.id === 'jiangxia')), 1100);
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
  const initialSnapshot = serializeLiubiao196State(initial);
  assert.throws(() => applyLiubiao196Command(initial, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xinye', office: 'administrator' }), /target city/);
  assert.equal(serializeLiubiao196State(initial), initialSnapshot);
  const appointed = applyLiubiao196Command(initial, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' });
  assert.equal(appointed.persons.find((person) => person.id === 'cai-mao')?.cityId, 'xiangyang');
  assert.deepEqual(getLiubiaoPersonRelation(appointed, 'cai-mao', 'liu-biao'), { favor: 50, trust: 50 });
  assert.ok(appointed.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.actorPersonId === 'liu-biao'
    && memory.targetPersonId === 'cai-mao' && memory.eventType === 'appointment' && memory.source === 'witnessed'));
  assert.equal(appointed.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  assert.equal(appointed.persons.find((person) => person.id === 'kuai-yue')?.office, 'none');
  const replaced = applyLiubiao196Command(appointed, { type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'administrator' });
  assert.equal(replaced.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
  assert.deepEqual(replaced.persons.filter((person) => person.cityId === 'xiangyang' && person.office === 'administrator')
    .map((person) => person.id), ['kuai-yue']);
  assert.deepEqual(replaced.persons.map((person) => [person.id, person.cityId]),
    appointed.persons.map((person) => [person.id, person.cityId]));
  assert.deepEqual(replaced.persons.map((person) => [
    person.id, person.leadership, person.might, person.intellect, person.politics, person.charisma, person.loyalty
  ]), appointed.persons.map((person) => [
    person.id, person.leadership, person.might, person.intellect, person.politics, person.charisma, person.loyalty
  ]));
  assert.deepEqual(replaced.personRelations, appointed.personRelations);
  assert.deepEqual(replaced.factions, appointed.factions);
  assert.deepEqual(replaced.date, appointed.date);
  assert.equal(replaced.politicalBlocs.find((bloc) => bloc.id === 'cai-aligned')?.support, 55);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(replaced)), replaced);
});

test('C-21/C-22/C-23/C-24 visit uses shared eligibility, directional relations, generated parameters, and no resource or time cost', () => {
  const base = createLiubiao196State(21420);
  const selfTargetSnapshot = serializeLiubiao196State(base);
  assert.throws(() => applyLiubiao196Command(base, {
    type: 'visit-person', targetPersonId: base.playerPersonId
  }));
  assert.equal(serializeLiubiao196State(base), selfTargetSnapshot, 'self-target rejection is atomic');
  const roles: readonly Liubiao196State[] = [
    base,
    { ...base, playerPersonId: 'cai-mao' },
    { ...base, playerPersonId: 'jia-xu', persons: base.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, cityId: 'xiangyang', factionId: null, office: 'none' as const } : person) }
  ];
  for (const roleState of roles) {
    const actor = roleState.persons.find((person) => person.id === roleState.playerPersonId)!;
    const targetId = actor.id === 'cai-mao' ? 'liu-biao' : 'cai-mao';
    const target = roleState.persons.find((person) => person.id === targetId)!;
    const relations = roleState.personRelations.filter((relation) =>
      relation.fromPersonId !== target.id || relation.toPersonId !== actor.id);
    const before = { ...roleState, personRelations: relations };
    const after = applyLiubiao196Command(before, { type: 'visit-person', targetPersonId: targetId });
    const expectedFavor = identityActionParams.visit.relationInitial + identityActionParams.visit.favorBase
      + Math.floor(actor.charisma / identityActionParams.visit.charismaDivisor);
    assert.deepEqual(getLiubiaoPersonRelation(after, target.id, actor.id), {
      favor: expectedFavor, trust: identityActionParams.visit.relationInitial + identityActionParams.visit.trustDelta
    });
    assert.deepEqual(after.date, before.date);
    assert.deepEqual(after.factions, before.factions);
    assert.equal(after.rngState, before.rngState);
    assert.equal(after.personActionCooldowns.at(-1)?.action, 'visit');
    const memory = after.personMemories.find((item) => item.observerPersonId === actor.id
      && item.actorPersonId === actor.id && item.targetPersonId === target.id && item.eventType === 'visit');
    assert.ok(memory);
    assert.deepEqual({ cityId: memory!.cityId, date: memory!.date, source: memory!.source, importance: memory!.importance },
      { cityId: actor.cityId, date: before.date, source: 'witnessed', importance: 1 });
    if (actor.id === base.playerPersonId) assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
  }
  const recruitReadyBase: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, cityId: 'xiangyang' } : person)
  };
  const actions: readonly Readonly<{ action: 'visit' | 'recruit' | 'gift'; targetPersonId: string; type: Liubiao196Command['type'] }>[] = [
    { action: 'visit', targetPersonId: 'cai-mao', type: 'visit-person' },
    { action: 'recruit', targetPersonId: 'jia-xu', type: 'recruit-person' },
    { action: 'gift', targetPersonId: 'cai-mao', type: 'gift-person' }
  ];
  for (const action of actions) {
    for (const disabled of [
      { ...recruitReadyBase, persons: recruitReadyBase.persons.map((person) =>
        person.id === 'liu-biao' ? { ...person, status: 'deceased' as const } : person) },
      { ...recruitReadyBase, persons: recruitReadyBase.persons.map((person) =>
        person.id === 'liu-biao' ? { ...person, health: 'severe' as const } : person) },
      { ...recruitReadyBase, personTransfers: [...recruitReadyBase.personTransfers, {
        id: `actor-transit-${action.action}`, factionId: 'liu-biao', personId: 'liu-biao',
        fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
      }] }
    ]) {
      const snapshot = serializeLiubiao196State(disabled);
      assert.throws(() => applyLiubiao196Command(disabled, {
        type: action.type, targetPersonId: action.targetPersonId
      } as Liubiao196Command));
      assert.equal(serializeLiubiao196State(disabled), snapshot);
    }
  }
  const capped = {
    ...base,
    personRelations: [...base.personRelations.filter((relation) =>
      relation.fromPersonId !== 'cai-mao' || relation.toPersonId !== 'liu-biao'),
    { fromPersonId: 'cai-mao', toPersonId: 'liu-biao', favor: identityActionParams.visit.relationCap, trust: identityActionParams.visit.relationCap }]
  };
  const cappedResult = applyLiubiao196Command(capped, { type: 'visit-person', targetPersonId: 'cai-mao' });
  assert.deepEqual(getLiubiaoPersonRelation(cappedResult, 'cai-mao', 'liu-biao'), {
    favor: identityActionParams.visit.relationCap, trust: identityActionParams.visit.relationCap
  });
});

test('C-25/C-26 visit cooldown is exclusive at the generated date boundary and rejection is deeply atomic', () => {
  const base = createLiubiao196State(21421);
  const visited = applyLiubiao196Command(base, { type: 'visit-person', targetPersonId: 'cai-mao' });
  const cooldown = identityActionParams.visit.cooldownDays;
  const beforeDeadline: Liubiao196State = { ...visited, date: { year: 196, month: 1, day: 1 + cooldown - 1 } };
  const snapshot = serializeLiubiao196State(beforeDeadline);
  assert.throws(() => applyLiubiao196Command(beforeDeadline, { type: 'visit-person', targetPersonId: 'cai-mao' }), /冷却/);
  assert.equal(serializeLiubiao196State(beforeDeadline), snapshot);
  const deadline: Liubiao196State = { ...visited, date: { year: 196, month: 1, day: 1 + cooldown } };
  assert.doesNotThrow(() => applyLiubiao196Command(deadline, { type: 'visit-person', targetPersonId: 'cai-mao' }));
  for (const invalid of [
    { ...base, persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, status: 'deceased' as const } : person) },
    { ...base, persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, cityId: 'jiangling' } : person) },
    { ...base, persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, health: 'severe' as const } : person) }
  ]) {
    const unchanged = serializeLiubiao196State(invalid);
    assert.throws(() => applyLiubiao196Command(invalid, { type: 'visit-person', targetPersonId: 'cai-mao' }));
    assert.equal(serializeLiubiao196State(invalid), unchanged);
  }
});

test('C-27/C-28/C-29/C-30/C-31/C-32/C-33 recruit distinguishes rejection, success, and zero-favor failure with independent cooldown', () => {
  const base = createLiubiao196State(21422);
  const setup = (favor: number, actorReputation = 100): Liubiao196State => ({
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, cityId: 'xiangyang', reputation: 300, office: 'none' as const }
      : person.id === 'liu-biao' ? { ...person, reputation: actorReputation } : person),
    personRelations: [...base.personRelations.filter((relation) =>
      relation.fromPersonId !== 'jia-xu' || relation.toPersonId !== 'liu-biao'),
    { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor, trust: 37 }]
  });
  const acceptedInput: Liubiao196State = {
    ...setup(identityActionParams.recruit.favorThreshold),
    treaties: [...base.treaties, {
      id: 'foreign-treaty-preserved', fromFactionId: 'zhang-xiu', toFactionId: 'cao-cao',
      kind: 'alliance', formedDate: { ...base.date }
    }],
    campaigns: [...base.campaigns, {
      id: 'foreign-campaign-preserved', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xinye',
      commanderId: 'zhang-xiu', deputyId: null, infantry: 100, cavalry: 20, navy: 0, food: 50,
      remainingDays: 2, trainingAtLaunch: 50
    }],
    transfers: [...base.transfers, {
      id: 'foreign-transfer-preserved', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xinye',
      route: ['wancheng', 'xiangyang', 'xinye'], infantry: 20, cavalry: 0, navy: 0, food: 10, remainingDays: 2
    }],
    personTransfers: [...base.personTransfers, {
      id: 'foreign-person-transfer-preserved', factionId: 'zhang-xiu', personId: 'hu-che-er',
      fromCityId: 'wancheng', targetCityId: 'xinye', route: ['wancheng', 'xiangyang', 'xinye'], remainingDays: 2
    }]
  };
  const accepted = applyLiubiao196Command(acceptedInput, { type: 'recruit-person', targetPersonId: 'jia-xu' });
  const recruited = accepted.persons.find((person) => person.id === 'jia-xu')!;
  assert.equal(recruited.factionId, 'liu-biao');
  assert.equal(recruited.loyalty, identityActionParams.recruit.successLoyalty);
  assert.equal(recruited.office, 'none');
  assert.equal(recruited.cityId, 'xiangyang');
  assert.equal(accepted.persons.find((person) => person.id === 'liu-biao')?.reputation,
    acceptedInput.persons.find((person) => person.id === 'liu-biao')!.reputation + identityActionParams.recruit.successReputationDelta);
  assert.deepEqual(accepted.factions, acceptedInput.factions);
  assert.deepEqual(accepted.cities, acceptedInput.cities);
  assert.deepEqual(accepted.proposals, acceptedInput.proposals);
  assert.deepEqual(accepted.treaties, acceptedInput.treaties);
  assert.deepEqual(accepted.campaigns, acceptedInput.campaigns);
  assert.deepEqual(accepted.transfers, acceptedInput.transfers);
  assert.deepEqual(accepted.personTransfers, acceptedInput.personTransfers);
  assert.deepEqual(accepted.date, acceptedInput.date);
  assert.equal(accepted.rngState, acceptedInput.rngState);
  assert.equal(accepted.personActionCooldowns.at(-1)?.action, 'recruit');
  const acceptedMemory = accepted.personMemories.find((item) => item.observerPersonId === 'liu-biao'
    && item.actorPersonId === 'liu-biao' && item.targetPersonId === 'jia-xu' && item.eventType === 'recruitment');
  assert.ok(acceptedMemory);

  const failedInput = setup(0);
  const failed = applyLiubiao196Command(failedInput, { type: 'recruit-person', targetPersonId: 'jia-xu' });
  assert.equal(getLiubiaoPersonRelation(failed, 'jia-xu', 'liu-biao').favor, 0,
    'legal execution at zero favor remains a failure result without lowering below zero');
  assert.equal(getLiubiaoPersonRelation(failed, 'jia-xu', 'liu-biao').trust, 37);
  assert.equal(failed.persons.find((person) => person.id === 'jia-xu')?.factionId, 'zhang-xiu');
  assert.equal(failed.persons.find((person) => person.id === 'liu-biao')?.reputation,
    failedInput.persons.find((person) => person.id === 'liu-biao')!.reputation);
  assert.deepEqual(failed.personActionCooldowns, [...failedInput.personActionCooldowns, {
    actorPersonId: 'liu-biao', targetPersonId: 'jia-xu', action: 'recruit', lastUsedDate: { ...failedInput.date }
  }]);
  assert.ok(failed.personMemories.some((item) => item.observerPersonId === 'liu-biao'
    && item.actorPersonId === 'liu-biao' && item.targetPersonId === 'jia-xu' && item.eventType === 'recruitment'));
  assert.equal(failed.rngState, failedInput.rngState);
  const withoutPermittedFailureEffects = (state: Liubiao196State): Liubiao196State => ({
    ...state,
    persons: state.persons.map((person) => ({
      ...person,
      nextMemorySequence: failedInput.persons.find((before) => before.id === person.id)!.nextMemorySequence
    })),
    personRelations: state.personRelations.map((relation) =>
      relation.fromPersonId === 'jia-xu' && relation.toPersonId === 'liu-biao'
        ? { ...relation, favor: failedInput.personRelations.find((before) =>
          before.fromPersonId === relation.fromPersonId && before.toPersonId === relation.toPersonId)!.favor }
        : relation),
    personActionCooldowns: failedInput.personActionCooldowns,
    personMemories: failedInput.personMemories,
    log: failedInput.log
  });
  assert.deepEqual(withoutPermittedFailureEffects(failed), failedInput,
    'a legal failed recruitment changes no state outside favor, cooldown, memory/sequence, and log');
  const reputationSuccessInput = setup(0, identityActionParams.recruit.reputationMargin + 300);
  const reputationSuccess = applyLiubiao196Command(reputationSuccessInput, { type: 'recruit-person', targetPersonId: 'jia-xu' });
  assert.equal(reputationSuccess.persons.find((person) => person.id === 'jia-xu')?.factionId, 'liu-biao',
    'the reputation margin independently satisfies the alternative success condition');
  const inTransit: Liubiao196State = {
    ...failedInput,
    personTransfers: [...failedInput.personTransfers, {
      id: 'recruit-target-transit', factionId: 'zhang-xiu', personId: 'jia-xu',
      fromCityId: 'wancheng', targetCityId: 'xiangyang', route: ['wancheng', 'xiangyang'], remainingDays: 1
    }]
  };
  const inTransitSnapshot = serializeLiubiao196State(inTransit);
  assert.throws(() => applyLiubiao196Command(inTransit, { type: 'recruit-person', targetPersonId: 'jia-xu' }), /在途/);
  assert.equal(serializeLiubiao196State(inTransit), inTransitSnapshot);
  const cooldownFail = {
    ...failedInput, date: { year: 196, month: 1, day: 2 },
    personActionCooldowns: accepted.personActionCooldowns
  };
  const cooldownSnapshot = serializeLiubiao196State(cooldownFail);
  assert.throws(() => applyLiubiao196Command(cooldownFail, { type: 'recruit-person', targetPersonId: 'jia-xu' }), /冷却/);
  assert.equal(serializeLiubiao196State(cooldownFail), cooldownSnapshot);
  const recruitReady = { ...failedInput, date: { year: 196, month: 2, day: 1 }, personActionCooldowns: accepted.personActionCooldowns };
  assert.doesNotThrow(() => applyLiubiao196Command(recruitReady, { type: 'recruit-person', targetPersonId: 'jia-xu' }));

  const invalidActor = { ...failedInput, playerPersonId: 'cai-mao' };
  const invalidSnapshot = serializeLiubiao196State(invalidActor);
  assert.throws(() => applyLiubiao196Command(invalidActor, { type: 'recruit-person', targetPersonId: 'jia-xu' }), /君主或目标城市太守/);
  assert.equal(serializeLiubiao196State(invalidActor), invalidSnapshot);
  const lordTarget: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'zhang-xiu' ? { ...person, cityId: 'xiangyang' } : person)
  };
  const lordSnapshot = serializeLiubiao196State(lordTarget);
  assert.throws(() => applyLiubiao196Command(lordTarget, { type: 'recruit-person', targetPersonId: 'zhang-xiu' }), /君主/);
  assert.equal(serializeLiubiao196State(lordTarget), lordSnapshot);
  const cleanAccepted = applyLiubiao196Command(setup(identityActionParams.recruit.favorThreshold), {
    type: 'recruit-person', targetPersonId: 'jia-xu'
  });
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(cleanAccepted)), cleanAccepted);
});

test('C-34/C-35/C-36/C-37/C-38/C-39 gift charges shared gold, changes only directed favor, and rejects atomically', () => {
  const base = createLiubiao196State(21423);
  const relation = base.personRelations.find((item) => item.fromPersonId === 'cai-mao' && item.toPersonId === 'liu-biao')!;
  const prepared: Liubiao196State = {
    ...base,
    personRelations: relation
      ? base.personRelations.map((item) => item === relation ? { ...item, favor: 98, trust: 41 } : item)
      : [...base.personRelations, { fromPersonId: 'cai-mao', toPersonId: 'liu-biao', favor: 98, trust: 41 }]
  };
  const goldBefore = prepared.factions.find((item) => item.id === 'liu-biao')!.resources.gold;
  const gifted = applyLiubiao196Command(prepared, { type: 'gift-person', targetPersonId: 'cai-mao' });
  assert.equal(gifted.factions.find((item) => item.id === 'liu-biao')!.resources.gold,
    goldBefore - identityActionParams.gift.costGold);
  assert.equal(getLiubiaoPersonRelation(gifted, 'cai-mao', 'liu-biao').favor, identityActionParams.gift.relationCap);
  assert.equal(getLiubiaoPersonRelation(gifted, 'cai-mao', 'liu-biao').trust, 41);
  assert.equal(gifted.persons.find((person) => person.id === 'cai-mao')?.loyalty,
    prepared.persons.find((person) => person.id === 'cai-mao')?.loyalty);
  assert.equal(gifted.persons.find((person) => person.id === 'cai-mao')?.factionId,
    prepared.persons.find((person) => person.id === 'cai-mao')?.factionId);
  assert.equal(gifted.persons.find((person) => person.id === 'cai-mao')?.cityId,
    prepared.persons.find((person) => person.id === 'cai-mao')?.cityId);
  assert.deepEqual(gifted.cities, prepared.cities);
  assert.deepEqual(gifted.date, prepared.date);
  assert.equal(gifted.rngState, prepared.rngState);
  assert.equal(gifted.personActionCooldowns.at(-1)?.action, 'gift');
  const memory = gifted.personMemories.find((item) => item.observerPersonId === 'liu-biao'
    && item.actorPersonId === 'liu-biao' && item.targetPersonId === 'cai-mao' && item.eventType === 'gift');
  assert.ok(memory);

  const poor: Liubiao196State = { ...base, factions: base.factions.map((faction) =>
    faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, gold: identityActionParams.gift.costGold - 1 } } : faction) };
  const poorSnapshot = serializeLiubiao196State(poor);
  assert.throws(() => applyLiubiao196Command(poor, { type: 'gift-person', targetPersonId: 'cai-mao' }), /库存不足/);
  assert.equal(serializeLiubiao196State(poor), poorSnapshot);
  const cooldownSnapshot = serializeLiubiao196State({ ...gifted, date: { year: 196, month: 1, day: 2 } });
  const cooling = { ...gifted, date: { year: 196, month: 1, day: 2 } };
  assert.throws(() => applyLiubiao196Command(cooling, { type: 'gift-person', targetPersonId: 'cai-mao' }), /冷却/);
  assert.equal(serializeLiubiao196State(cooling), cooldownSnapshot);
  const giftReady: Liubiao196State = { ...gifted, date: { year: 196, month: 2, day: 1 } };
  assert.doesNotThrow(() => applyLiubiao196Command(giftReady, { type: 'gift-person', targetPersonId: 'cai-mao' }));
  const ronin: Liubiao196State = { ...base, persons: base.persons.map((person) => person.id === 'liu-biao'
    ? { ...person, factionId: null, office: 'none' as const } : person) };
  const roninSnapshot = serializeLiubiao196State(ronin);
  assert.throws(() => applyLiubiao196Command(ronin, { type: 'gift-person', targetPersonId: 'cai-mao' }), /浪人/);
  assert.equal(serializeLiubiao196State(ronin), roninSnapshot);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(gifted)), gifted);
});

test('C-34/C-39 invalid gift actor or target eligibility rejects without state or memory changes', () => {
  const base = createLiubiao196State(21434);
  const invalidStates: readonly Liubiao196State[] = [
    { ...base, persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, status: 'deceased' as const } : person) },
    { ...base, persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, health: 'severe' as const } : person) },
    { ...base, persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, factionId: null, office: 'none' as const } : person) },
    { ...base, personTransfers: [...base.personTransfers, {
      id: 'gift-actor-transit', factionId: 'liu-biao', personId: 'liu-biao',
      fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
    }] },
    { ...base, persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, status: 'deceased' as const } : person) },
    { ...base, persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, cityId: 'jiangling' } : person) },
    { ...base, personTransfers: [...base.personTransfers, {
      id: 'gift-target-transit', factionId: 'liu-biao', personId: 'cai-mao',
      fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
    }] }
  ];
  for (const invalid of invalidStates) {
    const snapshot = serializeLiubiao196State(invalid);
    assert.throws(() => applyLiubiao196Command(invalid, { type: 'gift-person', targetPersonId: 'cai-mao' }));
    assert.equal(serializeLiubiao196State(invalid), snapshot);
  }
  const self = serializeLiubiao196State(base);
  assert.throws(() => applyLiubiao196Command(base, { type: 'gift-person', targetPersonId: 'liu-biao' }));
  assert.equal(serializeLiubiao196State(base), self);
});

test('C-43 rejected personal-action submissions create no visit, recruitment, or gift memories', () => {
  const base = createLiubiao196State(21443);
  const rejected: readonly Readonly<{ state: Liubiao196State; command: Liubiao196Command }>[] = [
    { state: base, command: { type: 'visit-person', targetPersonId: 'liu-biao' } },
    { state: base, command: { type: 'gift-person', targetPersonId: 'liu-biao' } },
    { state: { ...base, persons: base.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, cityId: 'xiangyang' } : person) },
    command: { type: 'recruit-person', targetPersonId: 'zhang-xiu' } }
  ];
  for (const item of rejected) {
    const snapshot = serializeLiubiao196State(item.state);
    assert.throws(() => applyLiubiao196Command(item.state, item.command));
    assert.equal(serializeLiubiao196State(item.state), snapshot);
    assert.equal(item.state.personMemories.some((memory) => ['visit', 'recruitment', 'gift'].includes(memory.eventType)), false);
  }

  const visited = applyLiubiao196Command(base, { type: 'visit-person', targetPersonId: 'cai-mao' });
  assert.ok(visited.personMemories.some((memory) => memory.eventType === 'visit'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cai-mao'));
  const gifted = applyLiubiao196Command(base, { type: 'gift-person', targetPersonId: 'cai-mao' });
  assert.ok(gifted.personMemories.some((memory) => memory.eventType === 'gift'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cai-mao'));
  const legalRecruitFailure: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, cityId: 'xiangyang', reputation: 300, office: 'none' as const } : person),
    personRelations: [...base.personRelations.filter((relation) =>
      relation.fromPersonId !== 'jia-xu' || relation.toPersonId !== 'liu-biao'),
    { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor: 0, trust: 0 }]
  };
  const failedRecruitment = applyLiubiao196Command(legalRecruitFailure, {
    type: 'recruit-person', targetPersonId: 'jia-xu'
  });
  assert.equal(failedRecruitment.persons.find((person) => person.id === 'jia-xu')?.factionId, 'zhang-xiu');
  assert.ok(failedRecruitment.personMemories.some((memory) => memory.eventType === 'recruitment'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'jia-xu'));

  const visibleRoninState: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'hu-che-er'
      ? { ...person, factionId: null, cityId: 'wancheng', office: 'none' as const } : person)
  };
  const visibleVisit = applyLiubiao196Command(visibleRoninState, {
    type: 'visit-person', targetPersonId: 'cai-mao'
  });
  assert.ok(visibleVisit.personMemories.some((memory) => memory.observerPersonId === 'hu-che-er'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cai-mao'
    && memory.eventType === 'visit' && memory.source === 'visible'),
  'a factionless ronin in road-adjacent Wancheng sees the Xiangyang event');
  assert.equal(visibleVisit.personMemories.some((memory) => memory.observerPersonId === 'liu-bei'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cai-mao'
    && memory.eventType === 'visit'), false, 'a distant uninformed bystander receives no memory');
});

test('C-44 visit, recruitment, and gift memories preserve event fields, date, source, and importance', () => {
  const base = createLiubiao196State(21444);
  const recruitedTarget: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, cityId: 'xiangyang' }
      : person.id === 'hu-che-er' ? { ...person, factionId: null, cityId: 'wancheng', office: 'none' as const } : person),
    personRelations: [...base.personRelations, { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
  const observerState: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'hu-che-er'
      ? { ...person, factionId: null, cityId: 'wancheng', office: 'none' as const } : person)
  };
  const transitions: readonly Readonly<{ state: Liubiao196State; action: 'visit' | 'recruit' | 'gift'; target: string }>[] = [
    { state: observerState, action: 'visit', target: 'cai-mao' },
    { state: recruitedTarget, action: 'recruit', target: 'jia-xu' },
    { state: observerState, action: 'gift', target: 'cai-mao' }
  ];
  for (const transition of transitions) {
    const after = applyLiubiao196Command(transition.state, {
      type: transition.action === 'visit' ? 'visit-person' : transition.action === 'recruit' ? 'recruit-person' : 'gift-person',
      targetPersonId: transition.target
    });
    const eventType = transition.action === 'recruit' ? 'recruitment' : transition.action;
    for (const observerPersonId of ['liu-biao', transition.target]) {
      const memory = after.personMemories.find((item) => item.observerPersonId === observerPersonId
        && item.actorPersonId === 'liu-biao' && item.targetPersonId === transition.target && item.eventType === eventType);
      assert.ok(memory, `${observerPersonId} receives ${eventType}`);
      assert.deepEqual({
        cityId: memory!.cityId, date: memory!.date, source: memory!.source, importance: memory!.importance
      }, {
        cityId: 'xiangyang', date: transition.state.date, source: 'witnessed', importance: 1
      });
    }
    const roninMemory = after.personMemories.find((item) => item.observerPersonId === 'hu-che-er'
       && item.actorPersonId === 'liu-biao' && item.targetPersonId === transition.target && item.eventType === eventType);
    assert.ok(roninMemory, `adjacent factionless bystander receives ${eventType}`);
    assert.deepEqual({
       cityId: roninMemory!.cityId, date: roninMemory!.date, source: roninMemory!.source, importance: roninMemory!.importance
    }, { cityId: 'xiangyang', date: transition.state.date, source: 'visible', importance: 1 });
    assert.equal(after.personMemories.some((item) => item.observerPersonId === 'liu-bei'
       && item.actorPersonId === 'liu-biao' && item.targetPersonId === transition.target && item.eventType === eventType), false,
    `uninformed distant bystander receives no ${eventType} memory`);
  }
});

test('C-45 action memories receive deterministic observer sequence and record IDs', () => {
  const base = createLiubiao196State(21445);
  const run = (state: Liubiao196State) => applyLiubiao196Command(state, {
    type: 'visit-person', targetPersonId: 'cai-mao'
  });
  const first = run(base);
  const reversed = run({ ...base, persons: [...base.persons].reverse() });
  const added = first.personMemories.filter((memory) => !base.personMemories.some((old) => old.id === memory.id));
  const reversedAdded = reversed.personMemories.filter((memory) => !base.personMemories.some((old) => old.id === memory.id));
  assert.deepEqual(added, reversedAdded);
  assert.deepEqual(added.map((memory) => memory.observerPersonId),
    [...added.map((memory) => memory.observerPersonId)].sort((a, b) => a.localeCompare(b)));
  for (const memory of added) {
    assert.equal(memory.id, `memory-${memory.observerPersonId}-${memory.sequence}`);
    assert.equal(first.persons.find((person) => person.id === memory.observerPersonId)?.nextMemorySequence,
      memory.sequence + 1);
  }
});

test('C-46 personal gift memory trimming prioritizes importance, then date, then event ID', () => {
  const base = createLiubiao196State(21446);
  const history = Array.from({ length: 100 }, (_, index) => {
    const sequence = index + 1;
    const eventId = `memory-liu-biao-${sequence}`;
    const oldImportance = sequence === 1 || sequence === 2 || sequence === 10 ? 0 as const : 1 as const;
    const date = sequence === 1 ? { year: 195, month: 12, day: 30 }
      : sequence === 2 || sequence === 10 ? { year: 195, month: 1, day: 1 }
        : { year: 194, month: 1, day: 1 };
    return {
      id: eventId, observerPersonId: 'liu-biao', sequence,
      actorPersonId: 'liu-biao', targetPersonId: 'liu-qi', cityId: 'xiangyang',
      eventType: 'education' as const, date, source: 'witnessed' as const, importance: oldImportance
    };
  });
  const full: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, nextMemorySequence: 101 } : person),
    personMemories: history
  };
  const gifted = applyLiubiao196Command(full, { type: 'gift-person', targetPersonId: 'cai-mao' });
  const retained = gifted.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao');
  assert.equal(retained.length, 100);
  assert.equal(retained.some((memory) => memory.id === 'memory-liu-biao-10'), false,
    'importance 0 wins over older importance 1; among importance-0 earliest dates win, then lexical event ID');
  assert.equal(retained.some((memory) => memory.id === 'memory-liu-biao-2'), true);
  assert.equal(retained.some((memory) => memory.id === 'memory-liu-biao-1'), true);
  assert.ok(retained.some((memory) => memory.id === 'memory-liu-biao-101' && memory.eventType === 'gift'));
  assert.equal(gifted.persons.find((person) => person.id === 'liu-biao')?.nextMemorySequence, 102);
});

test('C-47 action memories do not repeat relationship effects or consume RNG', () => {
  const base = createLiubiao196State(21447);
  const actions: readonly Extract<Liubiao196Command, { targetPersonId: string }>[] = [
    { type: 'visit-person', targetPersonId: 'cai-mao' },
    { type: 'gift-person', targetPersonId: 'cai-mao' },
    { type: 'recruit-person', targetPersonId: 'jia-xu' }
  ];
  const prepared = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, cityId: 'xiangyang' } : person),
    personRelations: [...base.personRelations, { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
  for (const command of actions) {
    const targetPersonId = command.targetPersonId;
    const beforeRelation = getLiubiaoPersonRelation(prepared, targetPersonId, 'liu-biao');
    const result = applyLiubiao196Command(prepared, command);
    assert.equal(result.rngState, prepared.rngState);
    const relation = getLiubiaoPersonRelation(result, targetPersonId, 'liu-biao');
    if (command.type === 'visit-person') {
      assert.equal(relation.favor, Math.min(identityActionParams.visit.relationCap,
        Math.max(identityActionParams.visit.relationFloor, beforeRelation.favor + identityActionParams.visit.favorBase
          + Math.floor(prepared.persons.find((person) => person.id === 'liu-biao')!.charisma
            / identityActionParams.visit.charismaDivisor))));
      assert.equal(relation.trust, beforeRelation.trust + identityActionParams.visit.trustDelta);
    } else if (command.type === 'gift-person') {
      assert.equal(relation.favor, Math.min(identityActionParams.gift.relationCap,
        beforeRelation.favor + identityActionParams.gift.favorDelta));
      assert.equal(relation.trust, beforeRelation.trust);
    } else {
      assert.deepEqual(relation, beforeRelation);
    }
    const generatedMemory = result.personMemories.find((memory) => memory.observerPersonId === 'liu-biao'
      && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === targetPersonId);
    assert.ok(generatedMemory);
  }
});

test('C-48 action cooldowns and memories round-trip and preserve rejection after reload', () => {
  const base = createLiubiao196State(21448);
  const visited = applyLiubiao196Command(base, { type: 'visit-person', targetPersonId: 'cai-mao' });
  const gifted = applyLiubiao196Command(visited, { type: 'gift-person', targetPersonId: 'cai-mao' });
  const recruitReady: Liubiao196State = {
    ...gifted,
    persons: gifted.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, cityId: 'xiangyang', reputation: 300, office: 'none' as const } : person),
    personRelations: [...gifted.personRelations.filter((relation) =>
      relation.fromPersonId !== 'jia-xu' || relation.toPersonId !== 'liu-biao'),
    { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor: 0, trust: 50 }]
  };
  const recruited = applyLiubiao196Command(recruitReady, { type: 'recruit-person', targetPersonId: 'jia-xu' });
  assert.deepEqual(recruited.personActionCooldowns.map((cooldown) => cooldown.action), ['visit', 'gift', 'recruit']);
  const serialized = serializeLiubiao196State(recruited);
  const loaded = deserializeLiubiao196State(serialized);
  assert.deepEqual(loaded, recruited);
  const snapshot = serializeLiubiao196State(loaded);
  const rejectsMalformedSave = (mutate: (saved: any) => void) => {
    const malformed = JSON.parse(snapshot);
    mutate(malformed);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(malformed)), /invalid state data/);
  };
  rejectsMalformedSave((saved) => { saved.personActionCooldowns[0].actorPersonId = 'missing-person'; });
  rejectsMalformedSave((saved) => { saved.personActionCooldowns[0].lastUsedDate = { year: 196, month: 13, day: 1 }; });
  rejectsMalformedSave((saved) => { saved.personActionCooldowns[0].action = 'bribe'; });
  rejectsMalformedSave((saved) => { saved.personActionCooldowns.push({ ...saved.personActionCooldowns[0] }); });
  rejectsMalformedSave((saved) => { saved.personMemories[0].observerPersonId = 'missing-person'; });
  rejectsMalformedSave((saved) => { saved.personMemories[0].date = { year: 196, month: 0, day: 1 }; });
  rejectsMalformedSave((saved) => {
    const first = saved.personMemories[0];
    saved.persons.find((person: { id: string }) => person.id === first.observerPersonId)!.nextMemorySequence = first.sequence;
  });
  rejectsMalformedSave((saved) => { saved.personMemories.push({ ...saved.personMemories[0] }); });
  assert.throws(() => applyLiubiao196Command(loaded, { type: 'visit-person', targetPersonId: 'cai-mao' }), /冷却/);
  assert.throws(() => applyLiubiao196Command(loaded, { type: 'gift-person', targetPersonId: 'cai-mao' }), /冷却/);
  assert.throws(() => applyLiubiao196Command(loaded, { type: 'recruit-person', targetPersonId: 'jia-xu' }), /冷却/);
  assert.equal(serializeLiubiao196State(loaded), snapshot);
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

test('C-01 office values and faction/city seat uniqueness are enforced at command and load boundaries', () => {
  const initial = createLiubiao196State(401);
  const distinctGovernors = applyLiubiao196Command(
    applyLiubiao196Command(initial, {
      type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
    }),
    { type: 'appoint', factionId: 'liu-biao', personId: 'wen-pin', cityId: 'jiangling', office: 'administrator' }
  );
  assert.deepEqual(distinctGovernors.persons.filter((person) => person.office === 'administrator')
    .map((person) => [person.id, person.cityId]), [['cai-mao', 'xiangyang'], ['wen-pin', 'jiangling']]);
  const invalidCommand = { type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue',
    cityId: 'xiangyang', office: 'emperor' } as unknown as Liubiao196Command;
  assert.throws(() => applyLiubiao196Command(initial, invalidCommand), /invalid office/);
  const malformed = JSON.parse(serializeLiubiao196State(initial));
  malformed.persons.find((person: { id: string }) => person.id === 'cai-mao').office = 'strategist';
  malformed.persons.find((person: { id: string }) => person.id === 'kuai-yue').office = 'strategist';
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(malformed)), /invalid state data/);
  const duplicateGovernor = JSON.parse(serializeLiubiao196State(initial));
  duplicateGovernor.persons.find((person: { id: string }) => person.id === 'cai-mao').office = 'administrator';
  duplicateGovernor.persons.find((person: { id: string }) => person.id === 'kuai-yue').office = 'administrator';
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(duplicateGovernor)), /invalid state data/);
});

test('C-01 governor appointments require a city owned by the player faction', () => {
  const initial = createLiubiao196State(40101);
  const before = serializeLiubiao196State(initial);
  assert.throws(() => applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'wancheng', office: 'administrator'
  }), /friendly city/);
  assert.equal(serializeLiubiao196State(initial), before);
  assert.equal(initial.cities.find((item) => item.id === 'xiangyang')?.ownerFactionId, 'liu-biao');
  const appointed = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  assert.equal(appointed.persons.find((person) => person.id === 'cai-mao')?.office, 'administrator');
});

test('C-08 same-city incumbent governor reappointment is rejected atomically under the confirmed rule', () => {
  const appointed = applyLiubiao196Command(createLiubiao196State(408), {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  const before = serializeLiubiao196State(appointed);
  assert.throws(() => applyLiubiao196Command(appointed, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  }), /another office/);
  assert.equal(serializeLiubiao196State(appointed), before);
});

test('C-02 a person cannot be appointed to a second office while holding a different seat', () => {
  const initial = applyLiubiao196Command(createLiubiao196State(402), {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const before = serializeLiubiao196State(initial);
  assert.throws(() => applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'general'
  }), /another office/);
  assert.equal(serializeLiubiao196State(initial), before);
});

test('C-05 a governor of another city cannot be appointed again and rejection preserves canonical state', () => {
  const incumbent = applyLiubiao196Command(createLiubiao196State(40501), {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  const before = serializeLiubiao196State(incumbent);
  assert.throws(() => applyLiubiao196Command(incumbent, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'jiangling', office: 'administrator'
  }));
  assert.equal(serializeLiubiao196State(incumbent), before);
});

test('C-55 an officer already holding a different seat cannot be reassigned to another office', () => {
  const initial = applyLiubiao196Command(createLiubiao196State(4055), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  });
  const before = serializeLiubiao196State(initial);
  assert.throws(() => applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  }), /another office/);
  assert.equal(serializeLiubiao196State(initial), before);
});

test('C-03 public appointment and dismissal require the player to rule the target faction', () => {
  const initial = createLiubiao196State(403);
  const nonRuler = { ...initial, playerPersonId: 'cai-mao' };
  const nonRulerSnapshot = serializeLiubiao196State(nonRuler);
  assert.throws(() => applyLiubiao196Command(nonRuler, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  }), /only the faction ruler/);
  assert.equal(serializeLiubiao196State(nonRuler), nonRulerSnapshot);

  const otherFactionSnapshot = serializeLiubiao196State(initial);
  assert.throws(() => applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'zhang-xiu', personId: 'jia-xu', cityId: 'wancheng', office: 'general'
  }), /only the faction ruler/);
  assert.equal(serializeLiubiao196State(initial), otherFactionSnapshot);
  assert.doesNotThrow(() => applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  }));
});

test('C-04 appointment rejects every ineligible candidate atomically', () => {
  const base = createLiubiao196State(404);
  const rulerSnapshot = serializeLiubiao196State(base);
  assert.throws(() => applyLiubiao196Command(base, {
    type: 'appoint', factionId: 'liu-biao', personId: 'liu-biao', cityId: 'xiangyang', office: 'strategist'
  }), /non-ruler person/);
  assert.equal(serializeLiubiao196State(base), rulerSnapshot, 'the ruling person cannot be appointed to a seat');
  const invalidCandidates: readonly Readonly<{ name: string; state: Liubiao196State }>[] = [
    { name: 'wrong faction', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, factionId: 'zhang-xiu' } : person) } },
    { name: 'deceased', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, status: 'deceased' as const } : person) } },
    { name: 'underage', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, birthYear: 181 } : person) } },
    { name: 'already holds an office', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, office: 'strategist' as const } : person) } },
    { name: 'severely ill', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, health: 'severe' as const } : person) } },
    { name: 'captive', state: { ...base, persons: base.persons.map((person) =>
      person.id === 'cai-mao' ? { ...person, captive: { byFactionId: 'zhang-xiu', cityId: 'xiangyang', sinceDate: { ...base.date } } } : person) } },
    { name: 'in transit', state: { ...base, personTransfers: [...base.personTransfers, {
      id: 'office-candidate-transit', factionId: 'liu-biao', personId: 'cai-mao',
      fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
    }] } }
  ];
  for (const candidate of invalidCandidates) {
    const snapshot = serializeLiubiao196State(candidate.state);
    assert.throws(() => applyLiubiao196Command(candidate.state, {
      type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
    }));
    assert.equal(serializeLiubiao196State(candidate.state), snapshot, candidate.name);
  }
});

test('C-05 non-governor offices require residence in any city belonging to the appointing faction', () => {
  const base = createLiubiao196State(405);
  const offCityGovernor: Liubiao196State = { ...base, persons: base.persons.map((person) =>
    person.id === 'cai-mao' ? { ...person, cityId: 'jiangling' } : person) };
  const offCitySnapshot = serializeLiubiao196State(offCityGovernor);
  assert.throws(() => applyLiubiao196Command(offCityGovernor, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  }), /target city/);
  assert.equal(serializeLiubiao196State(offCityGovernor), offCitySnapshot);
  const remote: Liubiao196State = { ...base, persons: base.persons.map((person) =>
    person.id === 'cai-mao' ? { ...person, cityId: 'wancheng' } : person) };
  const before = serializeLiubiao196State(remote);
  assert.throws(() => applyLiubiao196Command(remote, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  }), /friendly city/);
  assert.equal(serializeLiubiao196State(remote), before);
  const residentElsewhere: Liubiao196State = { ...base, persons: base.persons.map((person) =>
    person.id === 'wen-pin' ? { ...person, cityId: 'jiangling' } : person) };
  const appointed = applyLiubiao196Command(residentElsewhere, {
    type: 'appoint', factionId: 'liu-biao', personId: 'wen-pin', cityId: 'xiangyang', office: 'strategist'
  });
  assert.equal(appointed.persons.find((person) => person.id === 'wen-pin')?.office, 'strategist');
  assert.equal(appointed.persons.find((person) => person.id === 'wen-pin')?.cityId, 'jiangling');

  const foreignCity = base.cities.find((item) => item.ownerFactionId !== 'cao-cao')!;
  const npcWithoutFriendlyResidents: Liubiao196State = {
    ...base,
    date: { year: 196, month: 12, day: 31 },
    persons: base.persons.map((person) => person.factionId === 'cao-cao' && person.id !== 'cao-cao'
      ? { ...person, office: 'none' as const, cityId: foreignCity.id } : person)
  };
  const monthly = applyLiubiao196Command(npcWithoutFriendlyResidents, { type: 'advance-day' });
  assert.equal(monthly.persons.some((person) => person.factionId === 'cao-cao'
    && person.office !== 'none' && monthly.cities.find((item) => item.id === person.cityId)?.ownerFactionId !== 'cao-cao'), false,
  'NPC monthly appointment skips candidates not resident in any friendly city');
});

test('C-06 replacing an occupied office is atomic and failed replacement keeps the incumbent', () => {
  const initial = applyLiubiao196Command(createLiubiao196State(406), {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const invalidCandidate: Liubiao196State = { ...initial, persons: initial.persons.map((person) =>
    person.id === 'kuai-yue' ? { ...person, health: 'severe' as const } : person) };
  const before = serializeLiubiao196State(invalidCandidate);
  assert.throws(() => applyLiubiao196Command(invalidCandidate, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  }), /eligible/);
  assert.equal(serializeLiubiao196State(invalidCandidate), before);
  assert.equal(invalidCandidate.persons.find((person) => person.id === 'cai-mao')?.office, 'strategist');
  const replaced = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  });
  assert.equal(replaced.persons.find((person) => person.id === 'cai-mao')?.office, 'none');
  assert.equal(replaced.persons.find((person) => person.id === 'kuai-yue')?.office, 'strategist');
});

test('C-07 appointment changes only the office plus its permitted log and memory records', () => {
  const initial = createLiubiao196State(407);
  const appointed = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  assert.deepEqual(appointed.factions, initial.factions);
  assert.deepEqual(appointed.cities, initial.cities);
  assert.deepEqual(appointed.date, initial.date);
  assert.equal(appointed.rngState, initial.rngState);
  assert.deepEqual(appointed.personRelations, initial.personRelations);
  const original = initial.persons.find((person) => person.id === 'cai-mao')!;
  const updated = appointed.persons.find((person) => person.id === 'cai-mao')!;
  assert.equal(updated.office, 'strategist');
  assert.deepEqual(
    { ...updated, office: original.office, nextMemorySequence: original.nextMemorySequence },
    original
  );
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

function npcOfficeMonthlyFixture(options: { tieStrategists?: boolean; candidates?: number } = {}): Liubiao196State {
  const base = { ...createLiubiao196State(409), date: { year: 196, month: 12, day: 31 } };
  const template = base.persons.find((person) => person.id === 'jia-xu')!;
  const profiles = [
    { id: 'npc-governor', name: '测试太守', politics: 100, intellect: 10, leadership: 10 },
    { id: 'npc-a', name: '测试谋士甲', politics: 1, intellect: 100, leadership: 1 },
    { id: 'npc-b', name: '测试谋士乙', politics: 2, intellect: options.tieStrategists ? 100 : 95, leadership: 2 },
    { id: 'npc-c', name: '测试长史', politics: 99, intellect: 10, leadership: 10 },
    { id: 'npc-d', name: '测试主簿', politics: 98, intellect: 20, leadership: 20 },
    { id: 'npc-e', name: '测试别驾', politics: 97, intellect: 30, leadership: 30 },
    { id: 'npc-f', name: '测试治中', politics: 96, intellect: 40, leadership: 40 },
    { id: 'npc-g', name: '测试参军', politics: 0, intellect: 99, leadership: 50 },
    { id: 'npc-h', name: '测试将军', politics: 0, intellect: 0, leadership: 100 }
  ].slice(0, options.candidates ?? 9);
  const candidates = profiles.map((profile) => ({
    ...template, ...profile, factionId: 'zhang-xiu', cityId: 'wancheng', birthYear: 160, deathYear: 220,
    status: 'alive' as const, deathDate: null, health: 'healthy' as const, office: 'none' as const,
    captive: null, loyalty: 50, spouseId: null, concubineIds: [], fatherId: null, motherId: null,
    birthOrder: null, adoptiveParentId: null, adoptionDate: null, lineage: 'none' as const,
    educationFocus: null, nextMemorySequence: 1, politicalBlocId: null, reputation: 0
  }));
  return {
    ...base,
    persons: [...base.persons.map((person) => ['jia-xu', 'hu-che-er'].includes(person.id)
      ? { ...person, health: 'severe' as const } : person), ...candidates]
  };
}

test('C-09 NPC court vacancies are processed after governors in the fixed role order', () => {
  const next = applyLiubiao196Command(npcOfficeMonthlyFixture(), { type: 'advance-day' });
  const appointments = next.log.filter((line) => line.startsWith('【张绣】任命'));
  assert.deepEqual(appointments.map((line) => line.split('为').at(-1)?.replace('。', '')), [
    '宛城太守', 'strategist', 'chief-of-staff', 'principal-clerk', 'regional-inspector',
    'regional-clerk', 'staff-officer', 'general'
  ]);
});

test('C-10 NPC monthly appointment fills at most one candidate per seat and leaves vacancies when none qualify', () => {
  const next = applyLiubiao196Command(npcOfficeMonthlyFixture({ candidates: 1 }), { type: 'advance-day' });
  assert.equal(next.persons.find((person) => person.id === 'npc-governor')?.office, 'administrator');
  assert.equal(next.persons.filter((person) => person.factionId === 'zhang-xiu'
    && person.office === 'strategist').length, 0);
  assert.equal(next.log.filter((line) => line.startsWith('【张绣】任命')).length, 1);
});

test('C-11 NPC office candidates are chosen by each role’s prescribed ability', () => {
  const next = applyLiubiao196Command(npcOfficeMonthlyFixture(), { type: 'advance-day' });
  const expected: readonly [string, Liubiao196Office][] = [
    ['npc-governor', 'administrator'], ['npc-a', 'strategist'], ['npc-c', 'chief-of-staff'],
    ['npc-d', 'principal-clerk'], ['npc-e', 'regional-inspector'], ['npc-f', 'regional-clerk'],
    ['npc-g', 'staff-officer'], ['npc-h', 'general']
  ];
  for (const [personId, office] of expected) {
    assert.equal(next.persons.find((person) => person.id === personId)?.office, office, `${personId} should hold ${office}`);
  }
});

test('C-12 tied NPC office candidates use the lexicographically smallest person ID', () => {
  const next = applyLiubiao196Command(npcOfficeMonthlyFixture({ tieStrategists: true }), { type: 'advance-day' });
  assert.equal(next.persons.find((person) => person.id === 'npc-a')?.office, 'strategist');
  assert.equal(next.persons.find((person) => person.id === 'npc-b')?.office, 'staff-officer',
    'the tied but later-ID candidate remains eligible for the later intellect-ranked seat');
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
  assert.equal(maybeGarrisonTotal(monthStart.cities.find((city) => city.id === 'xuchang')), 0);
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
      commanderId: 'liu-biao', deputyId: null, infantry: 500, cavalry: 0, navy: 0, food: 500, remainingDays: 1, trainingAtLaunch: 50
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
  assert.ok(applyLiubiao196Command(initial, recommendation.command!).cities.some((city) => garrisonTotal(city) > 0));

  const appointedMilitary = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const withMilitaryAdviser: Liubiao196State = {
    ...appointedMilitary,
    factions: appointedMilitary.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } } : faction),
    cities: appointedMilitary.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city)
  };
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

test('C-13 adviser eligibility excludes illness, severe illness, captivity, and transit without revoking office', () => {
  const appointed = applyLiubiao196Command(createLiubiao196State(413), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  });
  const ineligible: readonly Liubiao196State[] = [
    { ...appointed, persons: appointed.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, health: 'ill' as const } : person) },
    { ...appointed, persons: appointed.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, health: 'severe' as const } : person) },
    { ...appointed, persons: appointed.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, captive: { byFactionId: 'zhang-xiu', cityId: 'xiangyang', sinceDate: { ...appointed.date } } } : person) },
    { ...appointed, personTransfers: [...appointed.personTransfers, {
      id: 'adviser-c13-transit', factionId: 'liu-biao', personId: 'kuai-yue',
      fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
    }] }
  ];
  for (const state of ineligible) {
    assert.equal(state.persons.find((person) => person.id === 'kuai-yue')?.office, 'strategist');
    assert.equal(getLiubiao196AdviserRecommendations(state, 'liu-biao').some((item) =>
      item.adviserPersonId === 'kuai-yue'), false);
  }
});

test('C-14 adviser eligibility requires the governor post city and other officials to reside in faction cities', () => {
  const base = createLiubiao196State(414);
  const governor = applyLiubiao196Command(base, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  const relocatedGovernor = {
    ...governor,
    persons: governor.persons.map((person) => person.id === 'cai-mao' ? { ...person, cityId: 'wancheng' } : person)
  };
  assert.equal(getLiubiao196AdviserRecommendations(relocatedGovernor, 'liu-biao')
    .some((item) => item.adviserPersonId === 'cai-mao'), false);
  const courtOfficial = applyLiubiao196Command(base, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  });
  const remoteCourtOfficial = {
    ...courtOfficial,
    persons: courtOfficial.persons.map((person) => person.id === 'kuai-yue' ? { ...person, cityId: 'wancheng' } : person)
  };
  assert.equal(getLiubiao196AdviserRecommendations(remoteCourtOfficial, 'liu-biao')
    .some((item) => item.adviserPersonId === 'kuai-yue'), false);
});

test('C-15 adviser recommendation queries are repeatable read-only data and never execute commands', () => {
  const state = applyLiubiao196Command(createLiubiao196State(415), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
  const snapshot = serializeLiubiao196State(state);
  const first = getLiubiao196AdviserRecommendations(state, 'liu-biao');
  const second = getLiubiao196AdviserRecommendations(state, 'liu-biao');
  assert.deepEqual(first, second);
  assert.ok(first.every((recommendation) => recommendation.command === null
    || typeof recommendation.command.type === 'string'));
  assert.equal(serializeLiubiao196State(state), snapshot);
  assert.deepEqual(state.date, createLiubiao196State(415).date);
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

test('C-17 a city governor does not change the fixed monthly yield formula', () => {
  let state = createLiubiao196State(31);
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'wen-pin', cityId: 'jiangling', office: 'administrator' });
  assert.deepEqual(getLiubiao196CityYields(state.cities.find((city) => city.id === 'jiangling')!, 65), { gold: 16, food: 9 });
  state = applyLiubiao196Command(state, { type: 'appoint', factionId: 'liu-biao', personId: 'liu-qi', cityId: 'jiangling', office: 'administrator' });

  assert.equal(state.persons.find((person) => person.id === 'wen-pin')?.office, 'none');
  assert.equal(state.persons.filter((person) => person.cityId === 'jiangling' && person.office === 'administrator').length, 1);
  const settled = applyLiubiao196Command({ ...state, date: { year: 196, month: 1, day: 31 } }, { type: 'advance-day' });
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1248);
});

test('C-16 office alone grants no appointment authority while identity-permitted visits remain available', () => {
  const base = createLiubiao196State(416);
  const nonRulerOfficial: Liubiao196State = {
    ...base,
    playerPersonId: 'cai-mao',
    persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'general' as const } : person)
  };
  const before = serializeLiubiao196State(nonRulerOfficial);
  assert.throws(() => applyLiubiao196Command(nonRulerOfficial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'strategist'
  }), /only the faction ruler/);
  assert.equal(serializeLiubiao196State(nonRulerOfficial), before);
  const visited = applyLiubiao196Command(nonRulerOfficial, { type: 'visit-person', targetPersonId: 'liu-biao' });
  assert.equal(visited.persons.find((person) => person.id === 'cai-mao')?.office, 'general');
});

function officeBattleFixture(office: Liubiao196Office): Liubiao196State {
  const base = createLiubiao196State(418);
  return {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, office } : person),
    campaigns: [{
      id: 'office-neutrality-battle', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: null, infantry: 600, cavalry: 0, navy: 0, food: 1800,
      remainingDays: 1, trainingAtLaunch: 50
    }]
  };
}

test('C-18 office does not alter combat formula results', () => {
  const withoutOffice = applyLiubiao196Command(officeBattleFixture('none'), { type: 'advance-day' });
  const withOffice = applyLiubiao196Command(officeBattleFixture('general'), { type: 'advance-day' });
  assert.deepEqual(withOffice.notifications.filter((notice) => notice.kind === 'battle-complete'),
    withoutOffice.notifications.filter((notice) => notice.kind === 'battle-complete'));
  assert.deepEqual(withOffice.cities, withoutOffice.cities);
  assert.deepEqual(withOffice.rngState, withoutOffice.rngState);
});

test('C-19 office does not alter randomized command outcomes or RNG consumption', () => {
  const withoutOffice = applyLiubiao196Command(officeBattleFixture('none'), { type: 'advance-day' });
  const withOffice = applyLiubiao196Command(officeBattleFixture('general'), { type: 'advance-day' });
  assert.deepEqual(withOffice.notifications.filter((notice) => notice.kind === 'battle-complete'),
    withoutOffice.notifications.filter((notice) => notice.kind === 'battle-complete'));
  assert.equal(withOffice.rngState, withoutOffice.rngState);
});

test('C-20 NPC office alone does not change monthly faction or city decisions', () => {
  const base = { ...createLiubiao196State(420), date: { year: 196, month: 12, day: 31 } };
  const withoutOffice = applyLiubiao196Command(base, { type: 'advance-day' });
  const withOfficeStart: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, office: 'strategist' as const } : person)
  };
  const withOffice = applyLiubiao196Command(withOfficeStart, { type: 'advance-day' });
  assert.deepEqual(withOffice.factions, withoutOffice.factions);
  assert.deepEqual(withOffice.cities, withoutOffice.cities);
  assert.deepEqual(withOffice.campaigns.map(({ id: _id, ...campaign }) => campaign),
    withoutOffice.campaigns.map(({ id: _id, ...campaign }) => campaign));
  assert.deepEqual(withOffice.proposals, withoutOffice.proposals);
  assert.equal(withOffice.rngState, withoutOffice.rngState);
});

test('city commands reject remote and marching officers without changing state', () => {
  const initial = createLiubiao196State(9);
  const state = { ...initial, cities: initial.cities.map((city) => ({ ...city, movableGarrison: garrison(100) })) };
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
    officerId: 'liu-biao', infantry: 10, cavalry: 0, navy: 0, food: 20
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
    officerId: 'cai-mao', infantry: 10, cavalry: 0, navy: 0, food: 20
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
  assert.deepEqual(recruited.cities.find((city) => city.id === 'xinye')!.movableGarrison, garrison(1));
  const prepared = { ...initial, cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: garrison(1000) } : city) };
  const launched = applyLiubiao196Command(prepared, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800
  });
  for (const targetFriendly of [false, true]) {
    const nearArrival = { ...launched, campaigns: launched.campaigns.map((campaign) => ({ ...campaign, remainingDays: 1 })),
      cities: launched.cities.map((city) => city.id === 'wancheng' ? { ...city, ownerFactionId: targetFriendly ? 'liu-biao' : city.ownerFactionId, fixedGarrison: 0, movableGarrison: garrison(0) } : city) };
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
  assert.equal(mustered.cities.reduce((total, city) => total + garrisonTotal(city), 0), 600);
  assert.equal(mustered.factions.find((item) => item.id === 'liu-biao')!.resources.gold, 300);
  assert.throws(() => applyLiubiao196Command(state, { type: 'recruit-muster', factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 0, cavalry: 500 }] }), /insufficient gold or food/);
  assert.throws(() => applyLiubiao196Command(state, { type: 'recruit-muster', factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 2401, cavalry: 0 }] }), /twenty percent/);
  assert.equal(state.cities.reduce((total, city) => total + garrisonTotal(city), 0), 0);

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
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, movableGarrison: garrison(500) } : city),
    persons: base.persons.map((person) => person.id === 'wen-pin' ? { ...person, cityId: 'xinye' } : person)
  };
  const route = getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'jiangling');
  assert.deepEqual(route, { cityIds: ['xinye', 'xiangyang', 'jiangling'], days: 3 });
  assert.equal(getLiubiao196FriendlyRoute(state, 'liu-biao', 'xinye', 'wancheng'), null);
  assert.equal(getLiubiao196FriendlyRoute({ ...state, cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'huang-zu' } : city) }, 'liu-biao', 'xinye', 'jiangling'), null);
  assert.equal(getLiubiao196TransferFoodRequirement(state, 200, route!.days), 600);

  const dispatched = applyLiubiao196Command(state, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'jiangling', officerId: 'wen-pin', infantry: 200, cavalry: 0, navy: 0, food: 600
  });
  assert.equal(maybeGarrisonTotal(dispatched.cities.find((city) => city.id === 'xinye')), 300);
  assert.equal(maybeGarrisonTotal(dispatched.cities.find((city) => city.id === 'jiangling')), 0);
  assert.equal(dispatched.factions.find((faction) => faction.id === 'liu-biao')?.resources.food, 1800);
  assert.deepEqual(dispatched.transfers[0]?.route, route!.cityIds);

  const halfway = applyLiubiao196Command(dispatched, { type: 'advance-day' });
  assert.equal(halfway.transfers[0]?.remainingDays, 2);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(halfway)), halfway);
  const arrived = Array.from({ length: 2 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), halfway);
  assert.equal(arrived.transfers.length, 0);
  assert.equal(maybeGarrisonTotal(arrived.cities.find((city) => city.id === 'jiangling')), 200);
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
      ? { ...city, ownerFactionId: 'liu-biao', fixedGarrison: 77, movableGarrison: garrison(123) }
      : city),
    campaigns: [{
      id: 'friendly-arrival', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 600, cavalry: 0, navy: 0, food: 1800, remainingDays: 1, trainingAtLaunch: 50
    }]
  };
  const arrived = applyLiubiao196Command(state, { type: 'advance-day' });
  const wancheng = arrived.cities.find((city) => city.id === 'wancheng')!;

  assert.equal(arrived.campaigns.length, 0);
  assert.equal(wancheng.fixedGarrison, 77);
  assert.equal(garrisonTotal(wancheng), 723);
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
  assert.equal(maybeGarrisonTotal(resolved.cities.find((city) => city.id === 'wancheng')), 903);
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

test('R-MIL-001 exact attackPower equals defensePower tie wins at actual advance-day arrival [R-MIL-001-TIE-ARRIVAL-01]', () => {
  const initial = createLiubiao196State(8108);
  const prepared: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: 1800 } }
      : faction.id === 'zhang-xiu'
        ? { ...faction, rulerPersonId: null }
        : faction),
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, leadership: 0 }
      : person),
    cities: initial.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: garrison(600, 0, 0) }
      : city.id === 'wancheng'
        ? { ...city, ownerFactionId: 'zhang-xiu', fort: 20, fixedGarrison: 500, movableGarrison: garrison(0, 0, 0) }
        : city.id === 'xinye'
          ? { ...city, ownerFactionId: 'zhang-xiu' }
        : city)
  };
  const launched = applyLiubiao196Command(prepared, {
    type: 'launch-campaign',
    factionId: 'liu-biao',
    fromCityId: 'xiangyang',
    targetCityId: 'wancheng',
    commanderId: 'liu-biao',
    deputyId: 'cai-mao',
    infantry: 600,
    cavalry: 0,
    navy: 0,
    food: 1800
  });
  assert.equal(launched.campaigns[0]?.remainingDays, 3);

  const resolved = Array.from({ length: 3 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }),
    launched
  );
  const report = resolved.notifications.find((notification) => notification.kind === 'battle-complete')?.battleReport;
  assert.ok(report);
  assert.equal(report.attackPower, report.defensePower);
  assert.equal(report.won, true);
  assert.equal(report.attackerFactionId, 'liu-biao');
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.ownerFactionId, report.attackerFactionId);
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')?.fixedGarrison, 0);
  assert.deepEqual(report.casualties, {
    attackerInfantry: 150,
    attackerCavalry: 0,
    attackerNavy: 0,
    defenderFixedGarrison: 300,
    defenderMovableGarrison: 0
  });
  assert.equal(garrisonTotal(resolved.cities.find((city) => city.id === 'wancheng')!), 450);

  const targetBefore = prepared.cities.find((city) => city.id === 'wancheng')!;
  const defendingSurvivors = targetBefore.fixedGarrison - report.casualties.defenderFixedGarrison;
  assert.equal(defendingSurvivors, 200);
  const defendingPersonIds = prepared.persons
    .filter((person) => person.status === 'alive' && person.factionId === 'zhang-xiu' && person.cityId === 'wancheng')
    .map((person) => person.id);
  assert.deepEqual(defendingPersonIds, ['zhang-xiu', 'jia-xu', 'hu-che-er']);
  assert.ok(defendingPersonIds.length > 0);
  for (const personId of defendingPersonIds) {
    const resolvedPerson = resolved.persons.find((person) => person.id === personId);
    assert.ok(resolvedPerson);
    assert.equal(resolvedPerson.cityId, 'xinye');
    assert.equal(resolvedPerson.factionId, 'zhang-xiu');
  }
  for (const city of resolved.cities) {
    if (city.id === 'wancheng' || city.id === 'xiangyang') continue;
    const before = prepared.cities.find((candidate) => candidate.id === city.id)!;
    assert.deepEqual(city.fixedGarrison, before.fixedGarrison);
    assert.deepEqual(city.movableGarrison, before.movableGarrison);
  }
  assert.equal(garrisonTotal(resolved.cities.find((city) => city.id === 'xiangyang')!), 0);
  assert.equal(resolved.campaigns.length, 0);
});

test('a deceased campaign commander without a deputy resolves with zero effective leadership', () => {
  const initial = {
    ...createLiubiao196State(52),
    date: { year: 196, month: 1, day: 30 },
    campaigns: [{
      id: 'deceased-commander-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'cai-mao', deputyId: null, infantry: 50, cavalry: 0, navy: 0, food: 50, remainingDays: 1, trainingAtLaunch: 50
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

  assert.equal(migrated.version, 29);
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
  assert.equal(maybeGarrisonTotal(state.cities.find((city) => city.id === 'wancheng')), 903);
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
  assert.equal(maybeGarrisonTotal(resolved.cities.find((city) => city.id === 'xiangyang')), 192);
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
      cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: garrison(infantry, cavalry, navy) }
        : city.id === 'wancheng' ? { ...city, ownerFactionId: 'local-chen', fixedGarrison, movableGarrison: garrison(movableGarrison) } : city)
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
      assert.equal(garrisonTotal(target) + attackerLosses, total);
      assert.ok(garrisonTotal(target) >= 1);
      assert.equal(target.fixedGarrison, 0);
      assert.equal(garrisonTotal(source), 0);
      const captured = fixedGarrison + movableGarrison - defenderLosses;
      assert.ok(captured >= 0);
      assert.equal(garrisonTotal(target) + attackerLosses + captured + defenderLosses, total + fixedGarrison + movableGarrison);
    } else {
      assert.equal(garrisonTotal(source) + attackerLosses, total);
      assert.equal(target.fixedGarrison + losses.defenderFixedGarrison, fixedGarrison);
      assert.equal(garrisonTotal(target) + losses.defenderMovableGarrison, movableGarrison);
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
      cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: garrison(troops) } : city)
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
  // 规则 §2:24/§6:59/§12 用例 7：撤回新增一条 pause 通知，确认后才可推进日期；原断言不变。
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: `diplomacy-withdraw-${withdrawnId}` });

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

// 规则驱动的契约迁移（非掩盖产品缺陷）：docs/rules/05_diplomacy.md §4 要求联姻在无共同拒绝条件时 MUST 被接受、
// 且 MUST NOT 受势力方针限制。旧契约把 liubiao196.ts 中因 && 优先级造成的「联姻恒拒」缺陷固化为期望；
// 现按权威规则改写为接受预期，并新增判别力断言（通知标题、pause、无重复条约）。
test('an NPC accepts a marriage proposal on the seventh day and does not respond twice', () => {
  let state = applyLiubiao196Command(createLiubiao196State(26), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
  });
  const proposalId = state.proposals[0]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });

  // 196-01-07（剩余 25）尚无回应
  const day6 = Array.from({ length: 6 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  assert.deepEqual(day6.date, { year: 196, month: 1, day: 7 });
  assert.equal(day6.proposals.find((proposal) => proposal.id === proposalId)!.daysRemaining, 25);
  assert.equal(day6.proposals.find((proposal) => proposal.id === proposalId)!.status, 'pending');
  assert.equal(day6.treaties.length, 0);
  assert.equal(day6.notifications.some((notification) => notification.id === `diplomacy-response-${proposalId}`), false);

  // 196-01-08（剩余 24）恰好回应一次：接受、生成 marriage 条约、通知 pause:true
  const day7 = applyLiubiao196Command(day6, { type: 'advance-day' });
  assert.deepEqual(day7.date, { year: 196, month: 1, day: 8 });
  assert.equal(day7.proposals.find((proposal) => proposal.id === proposalId)!.daysRemaining, 24);
  assert.equal(day7.proposals.find((proposal) => proposal.id === proposalId)!.status, 'accepted');
  assert.deepEqual(day7.treaties.find((treaty) => treaty.id === `treaty-${proposalId}`), {
    id: `treaty-${proposalId}`, fromFactionId: 'liu-biao', toFactionId: 'huang-zu', kind: 'marriage', formedDate: { year: 196, month: 1, day: 8 }
  });
  assert.equal(day7.treaties.length, 1);
  assert.equal(day7.notifications.some((notification) => notification.title.includes('黄祖接受了刘表提出的联姻请求')), true);
  const responseNotice = day7.notifications.find((notification) => notification.id === `diplomacy-response-${proposalId}`);
  assert.equal(responseNotice?.pause, true);
  assert.equal(day7.log.filter((entry) => entry.includes('黄祖接受了刘表提出的联姻请求')).length, 1);

  // 196-01-09 不再回应，且不重复生成条约/通知
  let day8 = applyLiubiao196Command(day7, { type: 'acknowledge-notification', notificationId: responseNotice!.id });
  day8 = applyLiubiao196Command(day8, { type: 'advance-day' });
  assert.deepEqual(day8.date, { year: 196, month: 1, day: 9 });
  assert.equal(day8.treaties.length, 1);
  // 回应通知已在推进前确认（移除）；若第 9 日再次回应会重新出现，故此处期望为 0。
  assert.equal(day8.notifications.filter((notification) => notification.id === `diplomacy-response-${proposalId}`).length, 0);
});

test('marriage is accepted even for a badao recipient, while alliance is rejected', () => {
  // 张绣为霸道（badao）：结盟 MUST 被拒；联姻 MUST NOT 受方针限制，仍 MUST 被接受（rules/05 §4）。
  const seed = 26;
  const propose = (action: 'alliance' | 'marriage') => {
    let pending = applyLiubiao196Command(createLiubiao196State(seed), {
      type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action
    });
    pending = applyLiubiao196Command(pending, { type: 'acknowledge-notification', notificationId: pending.notifications[0]!.id });
    return { id: pending.proposals[0]!.id, pending };
  };

  const alliance = propose('alliance');
  const allianceResolved = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), alliance.pending);
  assert.equal(allianceResolved.proposals.find((proposal) => proposal.id === alliance.id)?.status, 'rejected');
  assert.equal(allianceResolved.treaties.length, 0);

  const marriage = propose('marriage');
  const marriageResolved = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), marriage.pending);
  assert.equal(marriageResolved.proposals.find((proposal) => proposal.id === marriage.id)?.status, 'accepted');
  assert.equal(marriageResolved.treaties.find((treaty) => treaty.id === `treaty-${marriage.id}`)?.kind, 'marriage');
  assert.equal(marriageResolved.notifications.some((notification) => notification.title.includes('张绣接受了刘表提出的联姻请求')), true);
});

test('marriage is rejected by the common conditions of mutual campaign or an equivalent treaty', () => {
  const seed = 26;
  const proposeMarriage = (state: Liubiao196State) => {
    let pending = applyLiubiao196Command(state, {
      type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
    });
    pending = applyLiubiao196Command(pending, { type: 'acknowledge-notification', notificationId: pending.notifications[0]!.id });
    return { id: pending.proposals[0]!.id, pending };
  };

  // 共同拒绝条件一：双方存在在途的相互进攻（刘表正在进攻黄祖城市）。
  const campaignState: Liubiao196State = {
    ...createLiubiao196State(seed),
    campaigns: [{
      id: 'probe-mutual-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangxia',
      commanderId: 'liu-biao', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100,
      remainingDays: 30, trainingAtLaunch: 50
    }]
  };
  const inWar = proposeMarriage(campaignState);
  const warResolved = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), inWar.pending);
  assert.equal(warResolved.proposals.find((proposal) => proposal.id === inWar.id)?.status, 'rejected');
  assert.equal(warResolved.treaties.length, 0);
  assert.equal(warResolved.notifications.find((notification) => notification.id === `diplomacy-response-${inWar.id}`)?.pause, true);

  // 共同拒绝条件二：双方已存在同类 marriage 条约（在提议发起后、回应前登记）。
  const equivalent = proposeMarriage(createLiubiao196State(seed));
  const withTreaty: Liubiao196State = {
    ...equivalent.pending,
    treaties: [...equivalent.pending.treaties, {
      id: 'probe-existing-marriage', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', kind: 'marriage', formedDate: { year: 196, month: 1, day: 1 }
    }]
  };
  const treatyResolved = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), withTreaty);
  assert.equal(treatyResolved.proposals.find((proposal) => proposal.id === equivalent.id)?.status, 'rejected');
  assert.equal(treatyResolved.treaties.length, 1);
  assert.equal(treatyResolved.treaties.some((treaty) => treaty.id === `treaty-${equivalent.id}`), false);
  assert.equal(treatyResolved.notifications.some((notification) => notification.title.includes('黄祖拒绝了刘表提出的联姻请求')), true);
});

test('marriage response is skipped when no living recipient exists and the proposal expires', () => {
  // 接受方没有存活人物时第 7 日跳过回应，提议继续倒计时至作废（rules/05 §3、§12 用例 3）。
  let state: Liubiao196State = {
    ...createLiubiao196State(26),
    factions: createLiubiao196State(26).factions.map((faction) => faction.id === 'huang-zu'
      ? { ...faction, rulerPersonId: null } : faction)
  };
  state = applyLiubiao196Command(state, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
  });
  const proposalId = state.proposals[0]!.id;
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });

  // 第 7 日（196-01-08，剩余 24）跳过：仍 pending、无条约、无回应暂停。
  const day7 = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  assert.deepEqual(day7.date, { year: 196, month: 1, day: 8 });
  assert.equal(day7.proposals.find((proposal) => proposal.id === proposalId)!.daysRemaining, 24);
  assert.equal(day7.proposals.find((proposal) => proposal.id === proposalId)!.status, 'pending');
  assert.equal(day7.treaties.length, 0);
  assert.equal(day7.notifications.some((notification) => notification.id === `diplomacy-response-${proposalId}`), false);

  // 继续倒计时至 196-02-01 作废（剩余 0）：只记日志、不暂停、不生成关系。
  const expired = Array.from({ length: 24 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), day7);
  assert.deepEqual(expired.date, { year: 196, month: 2, day: 1 });
  assert.equal(expired.proposals.find((proposal) => proposal.id === proposalId)!.daysRemaining, 0);
  assert.equal(expired.proposals.find((proposal) => proposal.id === proposalId)!.status, 'expired');
  assert.equal(expired.treaties.length, 0);
  assert.equal(expired.notifications.some((notification) => notification.id === `diplomacy-response-${proposalId}`), false);
  assert.equal(expired.log.some((entry) => entry.includes(`外交提议${proposalId}已过期`)), true);
});

test('marriage response is deterministic across save/load and changes only rule-allowed fields', () => {
  const build = () => {
    let pending = applyLiubiao196Command(createLiubiao196State(26), {
      type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
    });
    pending = applyLiubiao196Command(pending, { type: 'acknowledge-notification', notificationId: pending.notifications[0]!.id });
    return Array.from({ length: 6 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), pending);
  };

  const first = build();
  const second = build();
  assert.equal(serializeLiubiao196State(first), serializeLiubiao196State(second));

  // 存档往返不改变第 7 日回应时点。
  const restored = deserializeLiubiao196State(serializeLiubiao196State(first));
  assert.equal(serializeLiubiao196State(restored), serializeLiubiao196State(first));
  const direct = applyLiubiao196Command(first, { type: 'advance-day' });
  const fromSave = applyLiubiao196Command(restored, { type: 'advance-day' });
  assert.equal(serializeLiubiao196State(direct), serializeLiubiao196State(fromSave));
  assert.deepEqual(direct.date, { year: 196, month: 1, day: 8 });
  assert.equal(direct.rngState, fromSave.rngState);
  assert.equal(direct.proposals.find((proposal) => proposal.id === first.proposals[0]!.id)?.status, 'accepted');

  // 状态深度检查：用「同日推进但不触发回应（提议已撤回）」作对照，两线仅回应相关字段不同。
  // 这样可排除推进日本身（日期、rng、情报刷新等）的共有变化，隔离出联姻接受的后果。
  const control: Liubiao196State = {
    ...first,
    proposals: first.proposals.map((proposal) => proposal.id === first.proposals[0]!.id
      ? { ...proposal, status: 'withdrawn' as const } : proposal)
  };
  const controlDay8 = applyLiubiao196Command(control, { type: 'advance-day' });
  assert.deepEqual(controlDay8.date, direct.date);
  assert.equal(controlDay8.rngState, direct.rngState);
  assert.deepEqual(controlDay8.cities, direct.cities);
  assert.deepEqual(controlDay8.factions, direct.factions);
  assert.deepEqual(controlDay8.armies, direct.armies);
  assert.deepEqual(controlDay8.campaigns, direct.campaigns);
  assert.deepEqual(controlDay8.transfers, direct.transfers);
  assert.deepEqual(controlDay8.personTransfers, direct.personTransfers);
  assert.deepEqual(controlDay8.intelligenceReports, direct.intelligenceReports);
  assert.deepEqual(controlDay8.familyHistory, direct.familyHistory);
  assert.deepEqual(controlDay8.personRelations, direct.personRelations);
  assert.equal(direct.treaties.length, controlDay8.treaties.length + 1);
  assert.equal(direct.notifications.length, controlDay8.notifications.length + 1);
  assert.equal(direct.personMemories.length >= controlDay8.personMemories.length, true);
});

test('accepting marriage does not change any personal spouse, concubine, family-history or child field', () => {
  const familySnapshot = (state: Liubiao196State) => state.persons.map((person) => ({
    id: person.id, spouseId: person.spouseId, concubineIds: [...person.concubineIds],
    fatherId: person.fatherId, motherId: person.motherId, birthOrder: person.birthOrder,
    adoptiveParentId: person.adoptiveParentId, adoptionDate: person.adoptionDate, lineage: person.lineage
  }));

  let state = applyLiubiao196Command(createLiubiao196State(26), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage'
  });
  state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: state.notifications[0]!.id });
  const before = familySnapshot(state);
  const beforeHistory = state.familyHistory.map((record) => ({ ...record }));
  const resolved = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);

  assert.equal(resolved.proposals.find((proposal) => proposal.id === state.proposals[0]!.id)?.status, 'accepted');
  assert.equal(resolved.treaties.find((treaty) => treaty.kind === 'marriage') !== undefined, true);
  assert.deepEqual(familySnapshot(resolved), before);
  assert.deepEqual(resolved.familyHistory, beforeHistory);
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
    .map((memory) => `${memory.observerPersonId}:${memory.eventType}:${memory.source}:${memory.importance}:${memory.sequence}`), [
      'liu-qi:death:visible:2:1', 'liu-qi:succession:witnessed:2:2',
      'wen-pin:death:visible:2:1', 'wen-pin:succession:visible:2:2'
    ]);
  assert.deepEqual(applyLiubiao196Command(initial, { type: 'advance-day' }).personMemories, advanced.personMemories);
  assert.deepEqual(advanced.personMemories.filter((memory) => memory.observerPersonId === 'liu-qi').map((memory) => memory.sequence), [1, 2]);
  assert.deepEqual(applyLiubiao196Command(advanced, { type: 'advance-day' }), advanced);
  const restoredPending = deserializeLiubiao196State(serializeLiubiao196State(advanced));
  assert.deepEqual(restoredPending, advanced);
  const succeeded = applyLiubiao196Command(restoredPending, { type: 'choose-successor', personId: 'liu-qi' });
  assert.equal(succeeded.playerPersonId, 'liu-qi');
  assert.equal(succeeded.notifications.some((notification) => notification.kind === 'succession-choice'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(succeeded)), succeeded);
});

test('C-49 version 16 saves migrate to v17 with empty action cooldowns and memories', () => {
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
  assert.equal(migrated.version, 29);
  assert.equal(migrated.scenarioId, 's196');
  assert.equal(liuBiao.deathDate, null);
  assert.equal(liuBiao.spouseId, 'cai-lady');
  assert.equal(migrated.familyHistory[0]?.formedDate, null);
  assert.equal(migrated.personMemories.length, 0);
  assert.equal(migrated.personActionCooldowns.length, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);

  const malformedIntroducedField = JSON.parse(serializeLiubiao196State(createLiubiao196State(490)));
  malformedIntroducedField.version = 17;
  malformedIntroducedField.personActionCooldowns = [{
    actorPersonId: 'missing-person', targetPersonId: 'cai-mao', action: 'visit',
    lastUsedDate: { year: 196, month: 1, day: 1 }
  }];
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(malformedIntroducedField)), /invalid state data/);
});


// ── 分兵种切片验收用例（TC-1 ~ TC-8、TC-10；规格 spec/campaign-garrison-by-troop.md §11）──
function stateWithGarrison(seed: number, troops: Liubiao196Troops): Liubiao196State {
  const base = createLiubiao196State(seed);
  return {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 100000, food: 100000 } } : faction),
    cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: troops } : city)
  };
}

// 复刻 docs/rules/04_military.md §4 的「按兵种比例分摊 + 余数按步→骑→水军固定顺序补足」，
// 用于独立核算 Q1（守方伤亡下钻）与 Q2（事件负向扣减）的期望逐兵种损失。
function expectedProportionalLosses(counts: readonly number[], totalLosses: number): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0 || totalLosses <= 0) return counts.map(() => 0);
  const cappedLosses = Math.min(totalLosses, total);
  const losses = counts.map((count) => Math.floor(cappedLosses * count / total));
  let remainder = cappedLosses - losses.reduce((sum, loss) => sum + loss, 0);
  for (let index = 0; index < counts.length && remainder > 0; index += 1) {
    if ((losses[index] ?? 0) < (counts[index] ?? 0)) {
      losses[index] = (losses[index] ?? 0) + 1;
      remainder -= 1;
    }
  }
  return losses;
}

test('TC-1 按兵种超额整笔拒绝且规范状态深度不变（总数够、单兵种超额）', () => {
  const state = stateWithGarrison(9, garrison(100, 50, 20));
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 60, navy: 0, food: 10000
  }), /campaign composition is invalid/);
  assert.equal(serializeLiubiao196State(state), before);
  assert.deepEqual(state.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(100, 50, 20));
  assert.equal(state.campaigns.length, 0);
  assert.equal(state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, 100000);
  assert.equal(state.rngState, createLiubiao196State(9).rngState);
  assert.deepEqual(state.log, createLiubiao196State(9).log);
  assert.deepEqual(state.notifications, createLiubiao196State(9).notifications);
});

test('TC-2 各兵种提交数等于其库存时允许并原子扣减为 0', () => {
  const state = stateWithGarrison(9, garrison(100, 50, 20));
  const result = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 50, navy: 20, food: 10000
  });
  assert.deepEqual(result.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(0, 0, 0));
  const campaign = result.campaigns.find((item) => item.fromCityId === 'xiangyang')!;
  const composition = { infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy };
  assert.deepEqual(composition, garrison(100, 50, 20));
  assert.equal(liubiao196TroopsTotal(composition), 170);
});

test('TC-3 总数够但骑兵/水军库存为 0 时整笔拒绝，纯步兵合法且不能编出骑/水军', () => {
  const state = stateWithGarrison(9, garrison(100, 0, 0));
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 99, cavalry: 1, navy: 0, food: 10000
  }), /campaign composition is invalid/);
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 99, cavalry: 0, navy: 1, food: 10000
  }), /campaign composition is invalid/);
  assert.equal(serializeLiubiao196State(state), before);
  const legal = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 10000
  });
  assert.deepEqual(legal.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(0, 0, 0));
  const campaign = legal.campaigns.find((item) => item.fromCityId === 'xiangyang')!;
  assert.equal(campaign.cavalry, 0);
  assert.equal(campaign.navy, 0);
});

test('TC-4 单城/全境征募、出征扣减、调兵扣减、在途实体、调兵抵达逐兵种守恒', () => {
  const recruited = applyLiubiao196Command(stateWithGarrison(9, garrison(10, 20, 30)), {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 100, cavalry: 50, officerId: 'liu-biao'
  });
  assert.deepEqual(recruited.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(110, 70, 30));

  const mustered = applyLiubiao196Command(stateWithGarrison(9, garrison(10, 20, 30)), {
    type: 'recruit-muster', factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 60, cavalry: 40 }]
  });
  assert.deepEqual(mustered.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(70, 60, 30));

  const launched = applyLiubiao196Command(stateWithGarrison(9, garrison(100, 50, 20)), {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 50, navy: 20, food: 10000
  });
  assert.deepEqual(launched.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(0, 0, 0));

  const moved = applyLiubiao196Command(stateWithGarrison(9, garrison(100, 50, 20)), {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangling',
    officerId: 'liu-biao', infantry: 30, cavalry: 20, navy: 10, food: 600
  });
  assert.deepEqual(moved.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(70, 30, 10));
  const transfer = moved.transfers[0]!;
  assert.deepEqual({ infantry: transfer.infantry, cavalry: transfer.cavalry, navy: transfer.navy }, garrison(30, 20, 10));
  assert.equal('troops' in transfer, false);
  const arrived = Array.from({ length: 3 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }), moved);
  assert.deepEqual(arrived.cities.find((city) => city.id === 'jiangling')!.movableGarrison, garrison(30, 20, 10));
});

test('TC-4 Q1 守方伤亡总量不变并按三兵种比例分摊下钻（余数按步→骑→水军补足）', () => {
  const base = createLiubiao196State(43);
  const state: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: 100000 } } : faction),
    cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: garrison(0, 0, 0) }
      : city.id === 'wancheng' ? { ...city, ownerFactionId: 'zhang-xiu', fixedGarrison: 0, movableGarrison: garrison(300, 200, 100) }
      : city),
    campaigns: [{
      id: 'q1-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 50, cavalry: 0, navy: 0, food: 1000, remainingDays: 1, trainingAtLaunch: 50
    }]
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const report = resolved.notifications.find((item) => item.kind === 'battle-complete')!.battleReport!;
  const casualties = report.casualties!;
  const defenderAfter = resolved.cities.find((city) => city.id === 'wancheng')!.movableGarrison;
  const movableLoss = casualties.defenderMovableGarrison;
  assert.equal(report.won, false);
  assert.equal(report.defenderMovableGarrison, 600);
  assert.equal(report.defenderFixedGarrison, 0);
  assert.ok(movableLoss >= 0 && movableLoss <= 600);
  const expected = expectedProportionalLosses([300, 200, 100], movableLoss);
  assert.deepEqual(defenderAfter, garrison(300 - expected[0]!, 200 - expected[1]!, 100 - expected[2]!));
  assert.equal(garrisonTotal(resolved.cities.find((city) => city.id === 'wancheng')!), 600 - movableLoss);
  assert.ok(defenderAfter.infantry >= 0 && defenderAfter.cavalry >= 0 && defenderAfter.navy >= 0);
  assert.ok(defenderAfter.infantry <= 300 && defenderAfter.cavalry <= 200 && defenderAfter.navy <= 100);
  assert.ok(resolved.log.some((entry) => entry.includes('守城方战损' + (casualties.defenderFixedGarrison + movableLoss) + '人')));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('TC-4 Q2 事件守军正向全量注入步兵、负向按三兵种比例分摊并钳制到 0', () => {
  const catalog = randomEventCatalog as RandomEventDefinition[];
  const synthetic: RandomEventDefinition = {
    id: 'test-garrison-event', title: '测试守军事件', description: '用于 Q2 裁定验收的临时事件', weight: 0,
    choices: [
      { id: 'gain-soldiers', label: '增兵', description: '增兵', effect: { soldiers: 30 } },
      { id: 'lose-soldiers', label: '减兵', description: '减兵', effect: { soldiers: -11 } }
    ]
  };
  catalog.push(synthetic);
  try {
    const base = createLiubiao196State(9);
    const withEvent = (troops: Liubiao196Troops): Liubiao196State => ({
      ...base,
      cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: troops } : city),
      notifications: [{
        id: 'test-event-notification', kind: 'event', title: '测试守军事件', pause: true,
        eventId: 'test-garrison-event', eventCityId: 'xiangyang',
        eventChoices: [
          { id: 'gain-soldiers', label: '增兵', description: '增兵' },
          { id: 'lose-soldiers', label: '减兵', description: '减兵' }
        ]
      }],
      randomEventHistory: [{
        id: 'test-garrison-event', cityId: 'xiangyang', date: base.date, choiceId: null, status: 'pending'
      }]
    });
    const positive = applyLiubiao196Command(withEvent(garrison(10, 20, 30)), {
      type: 'resolve-random-event', notificationId: 'test-event-notification', choiceId: 'gain-soldiers'
    });
    assert.deepEqual(positive.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(40, 20, 30));

    const negative = applyLiubiao196Command(withEvent(garrison(100, 50, 30)), {
      type: 'resolve-random-event', notificationId: 'test-event-notification', choiceId: 'lose-soldiers'
    });
    const expected = expectedProportionalLosses([100, 50, 30], 11);
    assert.deepEqual(negative.cities.find((city) => city.id === 'xiangyang')!.movableGarrison,
      garrison(100 - expected[0]!, 50 - expected[1]!, 30 - expected[2]!));

    const clamp = applyLiubiao196Command(withEvent(garrison(1, 2, 3)), {
      type: 'resolve-random-event', notificationId: 'test-event-notification', choiceId: 'lose-soldiers'
    });
    assert.deepEqual(clamp.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(0, 0, 0));
  } finally {
    catalog.splice(catalog.indexOf(synthetic), 1);
  }
});

test('TC-5 玩家 / NPC / 顾问共用按兵种校验（建议只读且编组不超任一兵种库存）', () => {
  const base = createLiubiao196State(9);
  const state: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 100000, food: 100000 } } : faction),
    cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, movableGarrison: garrison(300, 120, 60) } : city),
    persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'strategist' } : person)
  };
  const before = serializeLiubiao196State(state);
  const recommendations = getLiubiao196AdviserRecommendations(state, 'liu-biao');
  assert.ok(recommendations.length > 0);
  assert.equal(serializeLiubiao196State(state), before);
  assert.equal(state.rngState, base.rngState);
  for (const recommendation of recommendations) {
    const command = recommendation.command;
    if (!command) continue;
    if (command.type === 'move-garrison' || command.type === 'launch-campaign') {
      const source = state.cities.find((city) => city.id === command.fromCityId)!;
      assert.ok(command.infantry <= source.movableGarrison.infantry);
      assert.ok(command.cavalry <= source.movableGarrison.cavalry);
      assert.ok(command.navy <= source.movableGarrison.navy);
    }
  }
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 300, cavalry: 121, navy: 0, food: 10000
  }), /campaign composition is invalid/);
  const run = () => Array.from({ length: 31 }).reduce<Liubiao196State>(
    (current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
  const first = run();
  assert.deepEqual(first, run());
  for (const campaign of first.campaigns) {
    assert.ok(campaign.infantry >= 0 && campaign.cavalry >= 0 && campaign.navy >= 0);
  }
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(first)), first);
});

test('TC-6 合法 version 19 存档显式迁移到 20：旧合计全量注入步兵、在途合计同理', () => {
  const base = createLiubiao196State(15);
  const withGarrison: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, movableGarrison: garrison(500) } : city),
    persons: base.persons.map((person) => person.id === 'wen-pin' ? { ...person, cityId: 'xinye' } : person)
  };
  const dispatched = applyLiubiao196Command(withGarrison, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'jiangling',
    officerId: 'wen-pin', infantry: 200, cavalry: 0, navy: 0, food: 600
  });
  const legacy: any = JSON.parse(serializeLiubiao196State(dispatched));
  legacy.version = 19;
  for (const city of legacy.cities) {
    city.movableGarrison = city.movableGarrison.infantry + city.movableGarrison.cavalry + city.movableGarrison.navy;
  }
  for (const transfer of legacy.transfers) {
    transfer.troops = transfer.infantry + transfer.cavalry + transfer.navy;
    delete transfer.infantry;
    delete transfer.cavalry;
    delete transfer.navy;
  }
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(migrated.version, 29);
  assert.deepEqual(migrated.cities.find((city) => city.id === 'xinye')!.movableGarrison, garrison(300, 0, 0));
  const transfer = migrated.transfers[0]!;
  assert.deepEqual({ infantry: transfer.infantry, cavalry: transfer.cavalry, navy: transfer.navy }, garrison(200, 0, 0));
  assert.equal('troops' in transfer, false);
  for (const city of migrated.cities) {
    assert.ok(city.movableGarrison.infantry >= 0 && city.movableGarrison.cavalry >= 0 && city.movableGarrison.navy >= 0);
    assert.equal(city.movableGarrison.cavalry, 0);
    assert.equal(city.movableGarrison.navy, 0);
  }
  assert.equal(migrated.rngState, dispatched.rngState);
  assert.deepEqual(migrated.log, dispatched.log);
  assert.deepEqual(migrated.notifications, dispatched.notifications);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(migrated)), migrated);
});

test('TC-7 非法存档（负/非整数/缺失/结构错误/合计不足/引用悬挂）整档拒绝且当前状态不变', () => {
  const base = createLiubiao196State(15);
  const withGarrison: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, movableGarrison: garrison(500) } : city),
    persons: base.persons.map((person) => person.id === 'wen-pin' ? { ...person, cityId: 'xinye' } : person)
  };
  const dispatched = applyLiubiao196Command(withGarrison, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'jiangling',
    officerId: 'wen-pin', infantry: 200, cavalry: 0, navy: 0, food: 600
  });
  const valid = serializeLiubiao196State(dispatched);
  const corruptions: readonly ((save: any) => void)[] = [
    (save) => { save.cities.find((city: any) => city.id === 'xinye').movableGarrison.infantry = -1; },
    (save) => { save.cities.find((city: any) => city.id === 'xinye').movableGarrison.cavalry = 1.5; },
    (save) => { save.cities.find((city: any) => city.id === 'xinye').movableGarrison = { infantry: 5 }; },
    (save) => { save.cities.find((city: any) => city.id === 'xinye').movableGarrison = 5; },
    (save) => { save.cities.find((city: any) => city.id === 'xinye').movableGarrison.infantry = 2.5; },
    (save) => { save.transfers[0].infantry = -1; },
    (save) => { save.transfers[0].infantry = 0; save.transfers[0].cavalry = 0; save.transfers[0].navy = 0; },
    (save) => { save.cities[0].ownerFactionId = 'missing-faction'; }
  ];
  for (const corrupt of corruptions) {
    const save = JSON.parse(valid);
    corrupt(save);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(save)), /invalid state data/);
  }
  assert.equal(serializeLiubiao196State(dispatched), valid);
  assert.deepEqual(deserializeLiubiao196State(valid), dispatched);
});

test('TC-8 确定性 / 存读档一致（version 20 保存→读取→继续相同命令序列）', () => {
  const state = stateWithGarrison(9, garrison(300, 120, 60));
  const step = (start: Liubiao196State): Liubiao196State => {
    let current = applyLiubiao196Command(start, {
      type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 50, cavalry: 20, officerId: 'liu-biao'
    });
    current = applyLiubiao196Command(current, {
      type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'jiangling',
      officerId: 'liu-biao', infantry: 30, cavalry: 10, navy: 5, food: 600
    });
    current = applyLiubiao196Command(current, { type: 'advance-day' });
    current = applyLiubiao196Command(current, { type: 'advance-day' });
    current = applyLiubiao196Command(current, { type: 'advance-day' });
    return current;
  };
  const direct = step(state);
  const serialized = serializeLiubiao196State(state);
  const restored = deserializeLiubiao196State(serialized);
  assert.equal(restored.version, 29);
  assert.deepEqual(deserializeLiubiao196State(serialized), restored);
  assert.deepEqual(step(restored), direct);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(direct)), direct);
});

test('TC-10 迁移后行为变化声明：旧合计兵力注入步兵后骑/水军为 0，后续可编组兵种分布已改变', () => {
  const base = createLiubiao196State(15);
  const legacy: any = JSON.parse(serializeLiubiao196State(base));
  legacy.version = 19;
  for (const city of legacy.cities) {
    city.movableGarrison = city.movableGarrison.infantry + city.movableGarrison.cavalry + city.movableGarrison.navy;
  }
  legacy.cities.find((city: any) => city.id === 'xiangyang').movableGarrison = 480;
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  const xiangyang = migrated.cities.find((city) => city.id === 'xiangyang')!;
  assert.equal(migrated.version, 29);
  assert.deepEqual(xiangyang.movableGarrison, garrison(480, 0, 0));
  assert.equal(liubiao196TroopsTotal(xiangyang.movableGarrison), 480);
  const state: Liubiao196State = {
    ...migrated,
    factions: migrated.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: 100000 } } : faction)
  };
  // 旧存档合计守恒，但骑兵 / 水军库存归零：这是非零行为变化，MUST NOT 报告为零行为变化。
  assert.throws(() => applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 479, cavalry: 1, navy: 0, food: 10000
  }), /campaign composition is invalid/);
  const legal = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 480, cavalry: 0, navy: 0, food: 10000
  });
  assert.deepEqual(legal.cities.find((city) => city.id === 'xiangyang')!.movableGarrison, garrison(0, 0, 0));
});

// ===== 训练度单一垂直切片（规格 §10.2；验收数值均为 [状态: 推断]，非来源核验通过、非用户明确确认）=====

function cloneTrainingState(state: Liubiao196State): Liubiao196State {
  return JSON.parse(JSON.stringify(state)) as Liubiao196State;
}

function assertTrainingRejection(state: Liubiao196State, command: Liubiao196Command) {
  const before = cloneTrainingState(state);
  assert.throws(() => applyLiubiao196Command(state, command), /Liubiao 196 command failed/);
  assert.deepEqual(state, before);  // 规范状态逐项深度不变
}

const trainingCommand: Liubiao196Command = { type: 'train-troops', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' };

test('训练度切片 TC-1 用例20 攻方战力（1000兵/统率50/训练度50·100·0）→ 1500/2250/750，健康缩放对齐', () => {
  const initial = createLiubiao196State(196);
  const commander = { ...initial.persons.find((person) => person.id === 'liu-biao')!, leadership: 50, health: 'healthy' as const };
  assert.equal(liubiao196AttackPower(1000, commander, 50), 1500);
  assert.equal(liubiao196AttackPower(1000, commander, 100), 2250);
  assert.equal(liubiao196AttackPower(1000, commander, 0), 750);
  // 攻方共享公式用 getLiubiao196EffectiveAttribute 健康缩放（UI 复用同一函数，MUST 对齐）
  const ill = { ...commander, leadership: 80, health: 'ill' as const };
  assert.equal(getLiubiao196EffectiveAttribute(ill, 'leadership'), 64);
  assert.equal(liubiao196AttackPower(1000, ill, 50), 1640);  // floor(1000 × 1.64)
  assert.equal(liubiao196TrainingParams.base, 50);
  assert.equal(liubiao196TrainingParams.divisor, 100);
});

test('训练度切片 TC-2 用例21 守方防御 1600/2100/1100 且固定守军部分恒 600', () => {
  const initial = createLiubiao196State(196);
  const base = initial.cities.find((city) => city.id === 'xiangyang')!;
  const target = { ...base, fixedGarrison: 500, movableGarrison: garrison(1000), fort: 20, training: 50 };
  assert.equal(liubiao196CityDefense(target), 1600);
  assert.equal(liubiao196CityDefense({ ...target, training: 100 }), 2100);
  assert.equal(liubiao196CityDefense({ ...target, training: 0 }), 1100);
  // 训练度只作用可调守军：可调为 0 时固定守军 + 城防放大恒 600，不受训练度影响
  const fixedOnly = { ...target, movableGarrison: garrison(0) };
  for (const training of [50, 100, 0]) {
    assert.equal(liubiao196CityDefense({ ...fixedOnly, training }), 600);
  }
});

test('训练度切片 TC-3 用例22 训练成功 50→55 与冷却/上限/守军空/资源不足/无资格 拒绝且深度不变', () => {
  const initial = createLiubiao196State(196);
  const before = cloneTrainingState(initial);
  const trained = applyLiubiao196Command(initial, trainingCommand);
  const cityAfter = trained.cities.find((city) => city.id === 'xiangyang')!;
  const cityBefore = before.cities.find((city) => city.id === 'xiangyang')!;
  const factionBefore = before.factions.find((faction) => faction.id === 'liu-biao')!;
  const factionAfter = trained.factions.find((faction) => faction.id === 'liu-biao')!;
  assert.equal(cityAfter.training, 55);
  assert.equal(factionAfter.resources.gold, factionBefore.resources.gold - 120);
  assert.equal(factionAfter.resources.food, factionBefore.resources.food - 120);
  assert.deepEqual(cityAfter.civicWorks.lastTrainDate, before.date);
  assert.equal(trained.log.length, before.log.length + 1);  // 追加且仅追加一条 log
  assert.deepEqual(trained.notifications, before.notifications);  // 不产生通知/暂停/战报
  // 成功只含规则规定后果：不消耗天数/RNG、不改兵力/人口/土地/城防/动员/归属
  assert.deepEqual(trained.date, before.date);
  assert.equal(trained.rngState, before.rngState);
  assert.equal(cityAfter.fixedGarrison, cityBefore.fixedGarrison);
  assert.deepEqual(cityAfter.movableGarrison, cityBefore.movableGarrison);
  assert.equal(cityAfter.population, cityBefore.population);
  assert.equal(cityAfter.land, cityBefore.land);
  assert.equal(cityAfter.fort, cityBefore.fort);
  assert.equal(cityAfter.mobilizedPopulationPercent, cityBefore.mobilizedPopulationPercent);
  assert.equal(cityAfter.ownerFactionId, cityBefore.ownerFactionId);

  // 30 日内重复 → 冷却未满拒绝
  assertTrainingRejection(trained, trainingCommand);

  // 冷却边界：恰好 30 日 MUST 允许、29 日 MUST 拒绝
  const withCooldown = (day: number): Liubiao196State => ({
    ...initial,
    date: { year: 196, month: 1, day },
    cities: initial.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, civicWorks: { ...city.civicWorks, lastTrainDate: { year: 196, month: 1, day: 1 } } }
      : city)
  });
  const at30 = withCooldown(31);
  assert.equal(getLiubiao196TrainingCooldownRemaining(at30, at30.cities.find((c) => c.id === 'xiangyang')!), 0);
  assert.equal(applyLiubiao196Command(at30, trainingCommand).cities.find((c) => c.id === 'xiangyang')!.training, 55);
  const at29 = withCooldown(30);
  assert.equal(getLiubiao196TrainingCooldownRemaining(at29, at29.cities.find((c) => c.id === 'xiangyang')!), 1);
  assertTrainingRejection(at29, trainingCommand);

  // 已达上限 100 / 资源不足 / 守军空 / 无合格执行者 整笔拒绝
  const atCap: Liubiao196State = { ...initial, cities: initial.cities.map((c) => c.id === 'xiangyang' ? { ...c, training: 100 } : c) };
  assertTrainingRejection(atCap, trainingCommand);
  const poor: Liubiao196State = { ...initial, factions: initial.factions.map((f) => f.id === 'liu-biao' ? { ...f, resources: { ...f.resources, gold: 119 } } : f) };
  assertTrainingRejection(poor, trainingCommand);
  const empty: Liubiao196State = { ...initial, cities: initial.cities.map((c) => c.id === 'xiangyang' ? { ...c, fixedGarrison: 0, movableGarrison: garrison(0) } : c) };
  assertTrainingRejection(empty, trainingCommand);
  assertTrainingRejection(initial, { ...trainingCommand, officerId: 'cai-lady' });
  assert.equal(getLiubiao196TrainTroopsOfficers(initial, 'liu-biao', 'xiangyang').some((p) => p.id === 'liu-biao'), true);
});

test('训练度切片 TC-4 用例1–19 零回归：初值50乘数1.0，既有战斗结果不变', () => {
  const initial = createLiubiao196State(196);
  const commander = { ...initial.persons.find((p) => p.id === 'liu-biao')!, leadership: 50, health: 'healthy' as const };
  assert.equal(liubiao196AttackPower(1000, commander, 50), Math.floor(1000 * 1.5));
  const base = initial.cities.find((c) => c.id === 'xiangyang')!;
  const city = { ...base, fixedGarrison: 500, movableGarrison: garrison(1000), fort: 20, training: 50 };
  assert.equal(liubiao196CityDefense(city), 500 + 1000 + Math.floor(500 * 20 / 100));
  // 真实战斗结算：守方为玩家势力（跳过临战征募），攻方训练度快照 = 50
  const solved = applyLiubiao196Command({
    ...initial,
    campaigns: [{
      id: 'zero-regression', factionId: 'cao-cao', fromCityId: 'xuchang', targetCityId: 'xinye',
      commanderId: 'cao-cao', deputyId: 'cao-cao', infantry: 1000, cavalry: 0, navy: 0, food: 1000,
      remainingDays: 1, trainingAtLaunch: 50
    }]
  }, { type: 'advance-day' });
  const report = solved.notifications.find((n) => n.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.attackPower, 1950);   // floor(1000 × (1 + 95/100)) = 1950
  assert.equal(report.defensePower, 450);   // 300 + 0 + floor(300 × 50/100) = 450
});

test('训练度切片 TC-5 用例12–14 NPC 月度训练：先征募再训练、≥60停训、资源不为负且不临时征税', () => {
  const base = createLiubiao196State(196);
  const nearMonthEnd: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 31 } };
  // 用例12：月初先征募再训练，训练度 50→55，该月不再训练
  const advanced = applyLiubiao196Command(nearMonthEnd, { type: 'advance-day' });
  const wancheng = advanced.cities.find((c) => c.id === 'wancheng')!;
  assert.equal(wancheng.training, 55);
  assert.ok(liubiao196TroopsTotal(wancheng.movableGarrison) > 0);  // 征募已发生
  assert.ok(wancheng.civicWorks.lastTrainDate !== undefined);
  // 用例13：已达 60 的城停训
  const at60: Liubiao196State = { ...nearMonthEnd, cities: nearMonthEnd.cities.map((c) => c.id === 'wancheng' ? { ...c, training: 60 } : c) };
  const advanced60 = applyLiubiao196Command(at60, { type: 'advance-day' });
  assert.equal(advanced60.cities.find((c) => c.id === 'wancheng')!.training, 60);
  // 用例14：资源仅够支付训练（动员满跳过征募）→ 训练成功、金粮不为负、不执行临时征税
  const lean: Liubiao196State = {
    ...nearMonthEnd,
    cities: nearMonthEnd.cities.map((c) => c.id === 'wancheng' ? { ...c, mobilizedPopulationPercent: 20 } : c),
    factions: nearMonthEnd.factions.map((f) => f.id === 'zhang-xiu' ? { ...f, resources: { gold: 120, food: 120 } } : f)
  };
  const advancedLean = applyLiubiao196Command(lean, { type: 'advance-day' });
  assert.equal(advancedLean.cities.find((c) => c.id === 'wancheng')!.training, 55);
  const leanFaction = advancedLean.factions.find((f) => f.id === 'zhang-xiu')!;
  assert.ok(leanFaction.resources.gold >= 0);
  assert.ok(leanFaction.resources.food >= 0);
  assert.ok(!advancedLean.log.some((entry) => /临时征税|安民/.test(entry)));  // 民生分支显式跳过（合并后为安民）
});

test('训练度切片 TC-6 发起快照 vs 守方结算时值：攻方用 trainingAtLaunch、守方用 target.training', () => {
  const initial = createLiubiao196State(196);
  const staged: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((c) => c.id === 'wancheng' ? { ...c, training: 100, movableGarrison: garrison(1000) }
      : c.id === 'xinye' ? { ...c, training: 0 } : c)
  };
  const launched = applyLiubiao196Command(staged, {
    type: 'launch-campaign', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xinye',
    commanderId: 'zhang-xiu', deputyId: 'jia-xu', infantry: 1000, cavalry: 0, navy: 0, food: 1000
  });
  assert.equal(launched.campaigns[0]!.trainingAtLaunch, 100);  // 发起时锁定出发城训练度
  // 行军途中出发城训练度被改为 0，发起锁定值不受影响；守方结算时 xinye.training = 0
  const nearArrival: Liubiao196State = {
    ...launched,
    cities: launched.cities.map((c) => c.id === 'wancheng' ? { ...c, training: 0 } : c),
    campaigns: launched.campaigns.map((c) => ({ ...c, remainingDays: 1 }))
  };
  const resolved = applyLiubiao196Command(nearArrival, { type: 'advance-day' });
  const report = resolved.notifications.find((n) => n.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.attackPower, 2670);   // floor(1000 × 1.78 × 1.5) 用锁定 100，而非出发城当前 0
  assert.equal(report.defensePower, 450);   // 守方用结算时 xinye.training=0（固定守军部分不变）
});

test('训练度切片 TC-7/TC-8 回归确认（只读核对）：天下动态12秒与健康数值代码未改，既有行为一致', () => {
  // 本切片不改 src/Liubiao196.tsx:212-216 的 12000ms 计时，也不改健康数值函数；仅回归确认既有行为。
  const initial = createLiubiao196State(196);
  const person = initial.persons.find((p) => p.id === 'liu-biao')!;
  const middleAged = { birthYear: 151, deathYear: null, health: 'healthy' as const };  // 196 年时 45 岁
  assert.deepEqual(getLiubiao196HealthOutcome(middleAged, { year: 196, month: 1, day: 1 }, 59), { health: 'ill', dies: false });
  assert.deepEqual(getLiubiao196HealthOutcome(middleAged, { year: 196, month: 1, day: 1 }, 60), { health: 'healthy', dies: false });
  // 用例 6：患病统率 80 → 64 有效属性折减，存档属性不被改写
  assert.equal(getLiubiao196EffectiveAttribute({ ...person, health: 'ill', leadership: 80 }, 'leadership'), 64);
  assert.equal(person.leadership, 65);
  assert.equal(liubiao196TrainingParams.initial, 50);  // 中性基准，零战力回归
});

test('训练度切片 TC-10 存档迁移 20→21 成功：注入默认训练字段、不消耗 RNG、不改写 log/notifications', () => {
  const current = createLiubiao196State(196);
  // 模拟 v20 旧档：移除三个新字段，带一个在途出征，version=20
  const legacy: any = {
    ...current,
    version: 20,
    cities: current.cities.map(({ training, civicWorks, ...rest }) => rest),
    campaigns: [{
      id: 'legacy-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 1
    }]
  };
  const loaded = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(loaded.version, 29);
  assert.ok(loaded.cities.every((c) => c.training === 50 && c.civicWorks && typeof c.civicWorks === 'object' && Object.keys(c.civicWorks).length === 0));
  assert.equal(loaded.campaigns[0]!.trainingAtLaunch, 50);
  assert.equal(loaded.rngState, legacy.rngState);
  assert.deepEqual(loaded.log, legacy.log);
  assert.deepEqual(loaded.notifications, legacy.notifications);
  // 保存→读取→继续相同命令序列与不中断运行深度相等
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(loaded)), loaded);
});

test('训练度切片 TC-11 v21 缺字段/非法/越界版本整档拒绝，当前状态不变', () => {
  const current = createLiubiao196State(196);
  const before = cloneTrainingState(current);
  const missingTraining: any = { ...current, cities: current.cities.map(({ training, ...rest }) => rest) };
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(missingTraining)), /invalid state data/);
  const missingCivicWorks: any = { ...current, cities: current.cities.map(({ civicWorks, ...rest }) => rest) };
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(missingCivicWorks)), /invalid state data/);
  const missingAtLaunch: any = {
    ...current,
    campaigns: [{
      id: 'm', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 1
    }]
  };
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(missingAtLaunch)), /invalid state data/);
  const badTraining: any = { ...current, cities: current.cities.map((c) => ({ ...c, training: 101 })) };
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(badTraining)), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(JSON.stringify({ ...current, version: 30 })), /unsupported version/);
  assert.throws(() => deserializeLiubiao196State(JSON.stringify({ ...current, version: 3 })), /unsupported version/);
  assert.deepEqual(current, before);  // 当前状态不变（未部分载入、未回退初始状态）
});

test('训练度切片 TC-12 存档 4–18 逐级迁移链：先升 19→20 再升 21，通过完整加载校验', () => {
  const current = createLiubiao196State(196);
  for (let version = 4; version <= 18; version += 1) {
    const legacy: any = JSON.parse(serializeLiubiao196State(current));
    legacy.version = version;
    const loaded = deserializeLiubiao196State(JSON.stringify(legacy));
    assert.equal(loaded.version, 29);
    assert.ok(loaded.cities.every((c) => c.training === 50 && c.civicWorks && typeof c.civicWorks === 'object'));
    // 迁移后再保存→读取（v21 不注入）仍通过完整校验且版本稳定
    assert.equal(deserializeLiubiao196State(serializeLiubiao196State(loaded)).version, 29);
  }
});

test('训练度切片 TC-13 确定性 / 原子拒绝深度不变：相同状态+命令序列深度相等', () => {
  const initial = createLiubiao196State(196);
  const sequence = (start: Liubiao196State): Liubiao196State => {
    let s = applyLiubiao196Command(start, trainingCommand);
    s = applyLiubiao196Command(s, { type: 'advance-day' });
    return s;
  };
  const direct = sequence(initial);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(initial));
  assert.deepEqual(sequence(restored), direct);  // 保存→读取→继续 与不中断运行深度相等
  const invalidCommands: Liubiao196Command[] = [
    { ...trainingCommand, officerId: 'cai-lady' },  // 无合格执行者
    { type: 'train-troops', factionId: 'liu-biao', cityId: 'wancheng', officerId: 'liu-biao' }  // 非己方城
  ];
  for (const command of invalidCommands) {
    const before = cloneTrainingState(initial);
    assert.throws(() => applyLiubiao196Command(initial, command));
    const after = cloneTrainingState(initial);
    // 逐项：资源、三兵种兵力、训练度、冷却、rngState、log、notifications 深度不变
    assert.deepEqual(after.factions, before.factions);
    assert.deepEqual(after.cities.map((c) => c.movableGarrison), before.cities.map((c) => c.movableGarrison));
    assert.deepEqual(after.cities.map((c) => c.training), before.cities.map((c) => c.training));
    assert.deepEqual(after.cities.map((c) => c.civicWorks), before.cities.map((c) => c.civicWorks));
    assert.equal(after.rngState, before.rngState);
    assert.deepEqual(after.log, before.log);
    assert.deepEqual(after.notifications, before.notifications);
    assert.deepEqual(after, before);
  }
});


test('commerce and agriculture developments use independent, atomic city works and affect only their monthly yield', () => {
  const initial = createLiubiao196State(8001);
  const city = initial.cities.find((item) => item.id === 'xiangyang')!;
  const initialYields = getLiubiao196CityYields(city);
  assert.deepEqual(initialYields, { gold: 20, food: 12 });
  assert.equal(getLiubiao196DevelopmentOfficers(initial, 'liu-biao', 'xiangyang').some((item) => item.id === 'liu-biao'), true);
  const commerce = applyLiubiao196Command(initial, { type: 'develop-commerce', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' });
  assert.equal(commerce.cities.find((item) => item.id === 'xiangyang')!.land, city.land + 1);
  assert.equal(commerce.cities.find((item) => item.id === 'xiangyang')!.agriculture, 0);
  assert.deepEqual(commerce.cities.find((item) => item.id === 'xiangyang')!.cityWorks.lastDevelopDate, initial.date);
  assert.equal(commerce.factions.find((item) => item.id === 'liu-biao')!.resources.gold, initial.factions.find((item) => item.id === 'liu-biao')!.resources.gold - 500);
  assert.deepEqual(getLiubiao196CityYields(commerce.cities.find((item) => item.id === 'xiangyang')!), { gold: 21, food: 12 });
  assert.equal(commerce.rngState, initial.rngState);
  const agriculture = applyLiubiao196Command(commerce, { type: 'develop-agriculture', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' });
  const developedCity = agriculture.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(developedCity.agriculture, 1);
  assert.deepEqual(developedCity.cityWorks.lastAgricultureDate, initial.date);
  assert.deepEqual(developedCity.cityWorks.lastDevelopDate, initial.date);
  assert.deepEqual(getLiubiao196CityYields(developedCity), { gold: 21, food: 13 });
  assert.equal(agriculture.rngState, initial.rngState);
  assert.match(agriculture.log.at(-1)!, /发展农业/);

  const shortage = { ...initial, factions: initial.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { ...item.resources, gold: 99 } } : item) };
  const snapshot = structuredClone(shortage);
  assert.throws(() => applyLiubiao196Command(shortage, { type: 'develop-agriculture', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' }), /insufficient gold/);
  assert.deepEqual(shortage, snapshot);
  const beforeRemote = structuredClone(initial);
  assert.throws(() => applyLiubiao196Command(initial, { type: 'develop-commerce', factionId: 'liu-biao', cityId: 'xinye', officerId: 'liu-biao' }), /eligible resident/);
  assert.deepEqual(initial, beforeRemote);
  const unauthorized = { ...initial, playerPersonId: 'cai-mao' };
  const beforeUnauthorized = structuredClone(unauthorized);
  assert.throws(() => applyLiubiao196Command(unauthorized, { type: 'develop-commerce', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' }), /player to be the city governor or faction ruler/);
  assert.deepEqual(unauthorized, beforeUnauthorized);
});

test('development boundaries allow exact cost and qualified governors; all focused rejections preserve complete state', () => {
  const initial = createLiubiao196State(8011);
  const city = initial.cities.find((item) => item.id === 'xiangyang')!;
  for (const kind of ['commerce', 'agriculture'] as const) {
    const level = kind === 'commerce' ? city.land : city.agriculture;
    const params = domesticDevelopmentParams[kind];
    const cost = params.baseCostGold + params.costPerLevelGold * level;
    for (const shortfall of [0, 1]) {
      const funded = { ...initial, factions: initial.factions.map((item) => item.id === 'liu-biao'
        ? { ...item, resources: { ...item.resources, gold: cost - shortfall } } : item) };
      const before = structuredClone(funded);
      const command = { type: kind === 'commerce' ? 'develop-commerce' : 'develop-agriculture',
        factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao' } as const;
      if (shortfall) {
        assert.throws(() => applyLiubiao196Command(funded, command), /insufficient gold/);
        assert.deepEqual(funded, before);
      } else {
        const success = applyLiubiao196Command(funded, command);
        const dateKey = kind === 'commerce' ? 'lastDevelopDate' : 'lastAgricultureDate';
        const levelKey = kind === 'commerce' ? 'land' : 'agriculture';
        assert.deepEqual(success, {
          ...before,
          // Successful commands refresh visible intelligence snapshots through the existing wrapper.
          intelligenceReports: before.intelligenceReports.map((report) => kind === 'commerce' && report.cityId === city.id
            ? { ...report, land: level + 1 } : report),
          factions: before.factions.map((item) => item.id === 'liu-biao'
            ? { ...item, resources: { ...item.resources, gold: 0 } } : item),
          cities: before.cities.map((item) => item.id === city.id
            ? { ...item, [levelKey]: level + 1, cityWorks: { ...item.cityWorks, [dateKey]: before.date } } : item),
          log: [...before.log, `${city.name}发展${kind === 'commerce' ? '商业' : '农业'}，等级由${level}提升至${level + 1}，耗费${cost}金。`]
        });
      }
    }
  }

  const governor = initial.persons.find((item) => item.id === 'cai-mao')!;
  const withGovernor = { ...initial, persons: initial.persons.map((item) => item.id === governor.id
    ? { ...item, office: 'administrator' as const } : item) };
  const governorState = { ...withGovernor, playerPersonId: governor.id };
  for (const type of ['develop-commerce', 'develop-agriculture'] as const) {
    const governorBeforeManual = structuredClone(governorState);
    assert.throws(() => applyLiubiao196Command(governorState, {
      type, factionId: 'liu-biao', cityId: city.id, officerId: governor.id
    }), /appointed governor/);
    assert.deepEqual(governorState, governorBeforeManual);
  }

  const remoteRuler = { ...initial, persons: initial.persons.map((item) => item.id === 'liu-biao'
    ? { ...item, cityId: 'changsha' }
    : item.cityId === city.id && item.office === 'administrator' ? { ...item, office: 'none' as const } : item) };
  const travelingGovernor = { ...withGovernor, personTransfers: [...withGovernor.personTransfers, {
    id: 'traveling-governor', factionId: 'liu-biao', personId: governor.id, fromCityId: city.id, targetCityId: 'jiangling',
    route: [city.id, 'jiangling'], remainingDays: 2
  }] };
  const rejected: readonly Readonly<{ name: string; state: Liubiao196State; command: Liubiao196Command; reason: RegExp }>[] = [
    { name: 'ruler not resident and no local governor', state: remoteRuler, command: { type: 'develop-commerce', factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao' }, reason: /eligible resident/ },
    { name: 'adult healthy governor in transit', state: travelingGovernor, command: { type: 'develop-agriculture', factionId: 'liu-biao', cityId: city.id, officerId: governor.id }, reason: /appointed governor/ }
  ];
  for (const entry of rejected) {
    const before = JSON.parse(JSON.stringify(entry.state));
    assert.throws(() => applyLiubiao196Command(entry.state, entry.command), entry.reason, entry.name);
    assert.deepEqual(entry.state, before, `${entry.name} rejection must preserve all state, including log and RNG`);
  }
});

test('development rejects underage, deceased, and severely ill executors atomically for both works', () => {
  const initial = createLiubiao196State(8013);
  const disqualifications = [
    { name: 'underage', patch: { birthYear: initial.date.year - 15 } },
    { name: 'deceased', patch: { status: 'deceased' as const, deathDate: initial.date } },
    { name: 'severely ill', patch: { health: 'severe' as const } }
  ];
  for (const type of ['develop-commerce', 'develop-agriculture'] as const) {
    for (const { name, patch } of disqualifications) {
      const state: Liubiao196State = { ...initial, persons: initial.persons.map((item) => item.id === 'cai-mao'
        ? { ...item, ...patch } : item) };
      const before = structuredClone(state);
      assert.throws(() => applyLiubiao196Command(state, {
        type, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'cai-mao'
      }), /eligible resident/, `${type}: ${name}`);
      assert.deepEqual(state, before, `${type}: ${name}`);
    }
  }
});

function aprilSettlementState(state: Liubiao196State): Liubiao196State {
  const date = { year: 196, month: 3, day: 31 };
  return {
    ...state,
    date,
    historicalEvent: { id: 'jingzhou-tension-196', status: 'ended', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } },
    historicalEvents: state.historicalEvents.map((event) => ({ ...event, status: 'missed', checkedDate: date })),
    notifications: [],
    randomEventHistory: []
  };
}

test('city development focus is permission-checked persistent direction state, and appointed governors block manual works', () => {
  const initial = createLiubiao196State(8015);
  const withGovernor: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((item) => item.id === 'cai-mao' ? { ...item, office: 'administrator' } : item)
  };
  const selected = applyLiubiao196Command(withGovernor, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'xiangyang', focus: 'commerce'
  });
  const city = selected.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(city.developmentFocus, 'commerce');
  assert.deepEqual(selected.date, withGovernor.date);
  assert.deepEqual(selected.factions, withGovernor.factions);
  assert.equal(selected.rngState, withGovernor.rngState);
  assert.deepEqual(selected.log, withGovernor.log);
  const replacement = applyLiubiao196Command(selected, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'administrator'
  });
  assert.equal(replacement.persons.find((item) => item.id === 'cai-mao')!.office, 'none');
  assert.equal(replacement.persons.find((item) => item.id === 'kuai-yue')!.office, 'administrator');
  assert.equal(replacement.cities.find((item) => item.id === 'xiangyang')!.developmentFocus, 'commerce');
  const changedDirection = applyLiubiao196Command(replacement, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'xiangyang', focus: 'agriculture'
  });
  assert.equal(changedDirection.cities.find((item) => item.id === 'xiangyang')!.developmentFocus, 'agriculture');
  const cleared = applyLiubiao196Command(changedDirection, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'xiangyang', focus: null
  });
  assert.equal(cleared.cities.find((item) => item.id === 'xiangyang')!.developmentFocus, null);

  const unauthorized: Liubiao196State = {
    ...withGovernor,
    playerPersonId: 'cai-mao',
    cities: withGovernor.cities.map((item) => item.id === 'jiangling'
      ? { ...item, developmentFocus: 'agriculture' } : item)
  };
  const unauthorizedBefore = structuredClone(unauthorized);
  assert.throws(() => applyLiubiao196Command(unauthorized, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'jiangling', focus: 'commerce'
  }), /city governor or faction ruler/);
  assert.deepEqual(unauthorized, unauthorizedBefore);
  assert.throws(() => applyLiubiao196Command(unauthorized, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'jiangling', focus: null
  }), /city governor or faction ruler/);
  assert.deepEqual(unauthorized, unauthorizedBefore);
  const malformed = structuredClone(withGovernor) as Liubiao196State;
  assert.throws(() => applyLiubiao196Command(malformed, {
    type: 'set-development-focus', factionId: 'liu-biao', cityId: 'xiangyang', focus: 'fortification'
  } as unknown as Liubiao196Command), /focus is invalid/);
  assert.deepEqual(malformed, withGovernor);

  for (const governorPatch of [
    { health: 'severe' as const },
    { transit: true }
  ]) {
    const isTransit = 'transit' in governorPatch;
    const state: Liubiao196State = {
      ...withGovernor,
      cities: withGovernor.cities.map((item) => item.id === 'xiangyang' ? { ...item, developmentFocus: 'commerce' } : item),
      persons: withGovernor.persons.map((item) => item.id === 'cai-mao'
        ? { ...item, ...(isTransit ? {} : { health: 'severe' as const }) } : item),
      personTransfers: isTransit ? [...withGovernor.personTransfers, {
        id: 'governor-in-transit', factionId: 'liu-biao', personId: 'cai-mao', fromCityId: 'xiangyang',
        targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 5
      }] : withGovernor.personTransfers
    };
    for (const type of ['develop-commerce', 'develop-agriculture'] as const) {
      const before = structuredClone(state);
      assert.throws(() => applyLiubiao196Command(state, {
        type, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao'
      }), /appointed governor/);
      assert.deepEqual(state, before);
    }
    const settled = applyLiubiao196Command(aprilSettlementState(state), { type: 'advance-day' });
    const target = settled.cities.find((item) => item.id === 'xiangyang')!;
    assert.equal(target.land, state.cities.find((item) => item.id === 'xiangyang')!.land);
    assert.equal(target.cityWorks.lastDevelopDate, undefined);
    assert.equal(target.developmentFocus, 'commerce');
    assert.equal(settled.log.some((entry) => entry.includes('襄阳发展商业')), false);
  }
});

test('monthly automatic investments run as system actions after income for eligible governors regardless of player location', () => {
  const base = aprilSettlementState(createLiubiao196State(8016));
  const beforeCities = base.cities;
  const state: Liubiao196State = {
    ...base,
    playerPersonId: 'liu-qi',
    persons: base.persons.map((item) => item.id === 'liu-biao' || item.id === 'liu-qi' ? { ...item, cityId: 'xinye' }
      : item.id === 'cai-mao' ? { ...item, office: 'administrator' }
        : item.id === 'wen-pin' ? { ...item, office: 'administrator' } : item),
    cities: beforeCities.map((item) => item.id === 'xiangyang' ? { ...item, developmentFocus: 'commerce' }
      : item.id === 'jiangling' ? { ...item, developmentFocus: 'agriculture' } : item),
    factions: base.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 10000 } } : item)
  };
  assert.notEqual(state.playerPersonId, state.factions.find((item) => item.id === 'liu-biao')!.rulerPersonId);
  assert.equal(state.persons.find((item) => item.id === state.playerPersonId)!.cityId, 'xinye');
  const playerGoldBefore = state.factions.find((item) => item.id === 'liu-biao')!.resources.gold;
  const expectedIncome = state.cities.filter((item) => item.ownerFactionId === 'liu-biao')
    .reduce((total, item) => total + getLiubiao196NextMonthCityProjection(item, false).yields.gold, 0);
  const commerceCost = domesticDevelopmentParams.commerce.baseCostGold
    + domesticDevelopmentParams.commerce.costPerLevelGold * state.cities.find((item) => item.id === 'xiangyang')!.land;
  const agricultureCost = domesticDevelopmentParams.agriculture.baseCostGold
    + domesticDevelopmentParams.agriculture.costPerLevelGold * state.cities.find((item) => item.id === 'jiangling')!.agriculture;

  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  const withoutFocus: Liubiao196State = {
    ...state,
    cities: state.cities.map((item) => item.id === 'xiangyang' || item.id === 'jiangling' ? { ...item, developmentFocus: null } : item)
  };
  const control = applyLiubiao196Command(withoutFocus, { type: 'advance-day' });
  const xiangyang = settled.cities.find((item) => item.id === 'xiangyang')!;
  const jiangling = settled.cities.find((item) => item.id === 'jiangling')!;
  assert.equal(settled.date.day, 1);
  assert.equal(xiangyang.land, state.cities.find((item) => item.id === 'xiangyang')!.land + 1);
  assert.equal(jiangling.agriculture, state.cities.find((item) => item.id === 'jiangling')!.agriculture + 1);
  assert.deepEqual(xiangyang.cityWorks.lastDevelopDate, settled.date);
  assert.deepEqual(jiangling.cityWorks.lastAgricultureDate, settled.date);
  assert.equal(settled.factions.find((item) => item.id === 'liu-biao')!.resources.gold,
    playerGoldBefore + expectedIncome - commerceCost - agricultureCost);
  const commerceLogIndex = settled.log.findIndex((entry) => entry.includes('襄阳发展商业'));
  const agricultureLogIndex = settled.log.findIndex((entry) => entry.includes('江陵发展农业'));
  const summaryLogIndex = settled.log.findIndex((entry) => entry.includes('月度税收、人口增长已结算'));
  assert.ok(commerceLogIndex >= 0 && agricultureLogIndex >= 0 && summaryLogIndex > commerceLogIndex && summaryLogIndex > agricultureLogIndex);
  const npcLogIndex = settled.log.findIndex((entry) => entry.includes('【'));
  if (npcLogIndex >= 0) assert.ok(npcLogIndex > summaryLogIndex);
  assert.equal(settled.rngState, control.rngState);
});

test('monthly automatic investments skip empty focus, missing governors, capped works, and cooldowns atomically', () => {
  const scenarios = [
    { name: 'empty focus', governor: true, focus: null, commerceCap: false, agricultureCap: false, commerceCooldown: false, agricultureCooldown: false },
    { name: 'no incumbent governor', governor: false, focus: 'commerce', commerceCap: false, agricultureCap: false, commerceCooldown: false, agricultureCooldown: false },
    { name: 'commerce level cap', governor: true, focus: 'commerce', commerceCap: true, agricultureCap: false, commerceCooldown: false, agricultureCooldown: false },
    { name: 'agriculture level cap', governor: true, focus: 'agriculture', commerceCap: false, agricultureCap: true, commerceCooldown: false, agricultureCooldown: false },
    { name: 'commerce cooldown', governor: true, focus: 'commerce', commerceCap: false, agricultureCap: false, commerceCooldown: true, agricultureCooldown: false },
    { name: 'agriculture cooldown', governor: true, focus: 'agriculture', commerceCap: false, agricultureCap: false, commerceCooldown: false, agricultureCooldown: true }
  ] as const;
  const normalizeTargetFocus = (state: Liubiao196State): Liubiao196State => ({
    ...state,
    cities: state.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, developmentFocus: null } : city)
  });

  for (const [index, scenario] of scenarios.entries()) {
    const base = aprilSettlementState(createLiubiao196State(8020 + index));
    const persons = base.persons.map((person) => {
      if (scenario.governor && person.id === 'cai-mao') {
        return { ...person, factionId: 'liu-biao', cityId: 'xiangyang', office: 'administrator' as const };
      }
      if (person.cityId === 'xiangyang' && person.office === 'administrator') {
        return { ...person, office: 'none' as const };
      }
      return person;
    });
    const cities = base.cities.map((city) => city.id !== 'xiangyang'
      ? { ...city, developmentFocus: null }
      : {
        ...city,
        land: scenario.commerceCap ? 10 : city.land,
        agriculture: scenario.agricultureCap ? 10 : city.agriculture,
        developmentFocus: scenario.focus,
        cityWorks: scenario.commerceCooldown
          ? { ...city.cityWorks, lastDevelopDate: base.date }
          : scenario.agricultureCooldown
            ? { ...city.cityWorks, lastAgricultureDate: base.date }
            : city.cityWorks
      });
    const focusedState: Liubiao196State = {
      ...base,
      persons,
      cities,
      factions: base.factions.map((faction) => faction.id === 'liu-biao'
        ? { ...faction, resources: { ...faction.resources, gold: 10000 } } : faction)
    };
    const noFocusControl: Liubiao196State = {
      ...focusedState,
      cities: focusedState.cities.map((city) => ({ ...city, developmentFocus: null }))
    };
    const settled = applyLiubiao196Command(focusedState, { type: 'advance-day' });
    const control = applyLiubiao196Command(noFocusControl, { type: 'advance-day' });
    const targetBefore = focusedState.cities.find((city) => city.id === 'xiangyang')!;
    const targetAfter = settled.cities.find((city) => city.id === 'xiangyang')!;

    assert.deepEqual(settled.date, { year: 196, month: 4, day: 1 }, `${scenario.name}: monthly settlement completes`);
    assert.ok(settled.log.some((entry) => entry.includes('月度税收、人口增长已结算')), `${scenario.name}: monthly summary completes`);
    assert.deepEqual(normalizeTargetFocus(settled), control, `${scenario.name}: skipped automatic action preserves the full matched settlement state`);
    assert.equal(targetAfter.developmentFocus, scenario.focus, `${scenario.name}: direction remains unchanged`);
    assert.equal(targetAfter.land, targetBefore.land, `${scenario.name}: commerce level remains unchanged`);
    assert.equal(targetAfter.agriculture, targetBefore.agriculture, `${scenario.name}: agriculture level remains unchanged`);
    assert.deepEqual(targetAfter.cityWorks, targetBefore.cityWorks, `${scenario.name}: cooldown records remain unchanged`);
  }
});

test('player monthly automatic development skips a focused non-player city with its qualified governor', () => {
  const base = aprilSettlementState(createLiubiao196State(8027));
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, factionId: 'zhang-xiu', cityId: 'wancheng', office: 'administrator' as const }
      : person),
    cities: base.cities.map((city) => city.id === 'wancheng'
      ? { ...city, developmentFocus: 'commerce' as const }
      : city)
  };
  const targetBefore = state.cities.find((city) => city.id === 'wancheng')!;
  assert.notEqual(targetBefore.ownerFactionId, 'liu-biao');
  assert.equal(targetBefore.ownerFactionId, 'zhang-xiu');
  assert.equal(targetBefore.developmentFocus, 'commerce');
  assert.ok(getLiubiao196CityActionPersons(state, 'zhang-xiu', 'wancheng')
    .some((person) => person.id === 'jia-xu'), 'the target has an owner-matching qualified incumbent governor');

  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  const targetAfter = settled.cities.find((city) => city.id === 'wancheng')!;
  assert.equal(targetAfter.developmentFocus, 'commerce');
  assert.equal(targetAfter.land, targetBefore.land, 'player monthly development does not invest in this non-player city');
  assert.equal(targetAfter.agriculture, targetBefore.agriculture, 'player monthly development does not invest in this non-player city');
  assert.deepEqual(targetAfter.cityWorks, targetBefore.cityWorks);
});

test('monthly investment competition is city-ID ordered and atomically skips later cities after inventory is consumed', () => {
  const base = aprilSettlementState(createLiubiao196State(8017));
  const targetState = (reverse: boolean): Liubiao196State => {
    const cities = base.cities.map((item) => item.id === 'jiangling' || item.id === 'xiangyang'
      ? { ...item, land: 9, developmentFocus: 'commerce' as const } : item);
    const initialCityOrder = reverse ? [...cities].reverse() : cities;
    const monthlyGold = initialCityOrder.filter((item) => item.ownerFactionId === 'liu-biao')
      .reduce((total, item) => total + getLiubiao196NextMonthCityProjection(item, false).yields.gold, 0);
    const cost = domesticDevelopmentParams.commerce.baseCostGold + domesticDevelopmentParams.commerce.costPerLevelGold * 9;
    return {
      ...base,
      persons: base.persons.map((item) => item.id === 'liu-biao' ? { ...item, cityId: 'xinye' }
        : item.id === 'cai-mao' || item.id === 'wen-pin' ? { ...item, office: 'administrator' } : item),
      cities: initialCityOrder,
      factions: base.factions.map((item) => item.id === 'liu-biao'
        ? { ...item, resources: { ...item.resources, gold: cost - monthlyGold } } : item)
    };
  };
  const results = [targetState(false), targetState(true)].map((state) => {
    const result = applyLiubiao196Command(state, { type: 'advance-day' });
    const jiangling = result.cities.find((item) => item.id === 'jiangling')!;
    const xiangyang = result.cities.find((item) => item.id === 'xiangyang')!;
    assert.equal(jiangling.land, 10);
    assert.equal(jiangling.cityWorks.lastDevelopDate?.day, 1);
    assert.equal(xiangyang.land, 9);
    assert.equal(xiangyang.cityWorks.lastDevelopDate, undefined);
    assert.equal(jiangling.developmentFocus, 'commerce');
    assert.equal(xiangyang.developmentFocus, 'commerce');
    assert.equal(result.factions.find((item) => item.id === 'liu-biao')!.resources.gold, 0);
    assert.equal(result.log.filter((entry) => entry.includes('发展商业')).length, 1);
    assert.ok(result.log.some((entry) => entry.includes('月度税收、人口增长已结算')));
    return { jiangling, xiangyang, gold: result.factions.find((item) => item.id === 'liu-biao')!.resources.gold };
  });
  assert.deepEqual(results[0], results[1]);
});

test('R-ECO-006 C-21 skips ineligible incumbent governor atomically and completes settlement', () => {
  const base = aprilSettlementState(createLiubiao196State(8028));
  const focusedState: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, factionId: 'liu-biao', cityId: 'xiangyang', office: 'administrator', health: 'severe', status: 'alive' }
      : person),
    cities: base.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, developmentFocus: 'commerce' }
      : city)
  };
  const governor = focusedState.persons.find((person) => person.id === 'cai-mao')!;
  const targetBefore = focusedState.cities.find((city) => city.id === 'xiangyang')!;
  assert.equal(governor.office, 'administrator', 'the governor remains officially appointed');
  assert.equal(governor.cityId, targetBefore.id);
  assert.equal(governor.factionId, targetBefore.ownerFactionId);
  assert.equal(governor.health, 'severe', 'the incumbent fails §1.1 action eligibility');
  assert.equal(targetBefore.developmentFocus, 'commerce');

  const noFocusControl: Liubiao196State = {
    ...focusedState,
    cities: focusedState.cities.map((city) => city.id === targetBefore.id
      ? { ...city, developmentFocus: null }
      : city)
  };
  const settled = applyLiubiao196Command(focusedState, { type: 'advance-day' });
  const control = applyLiubiao196Command(noFocusControl, { type: 'advance-day' });
  const targetAfter = settled.cities.find((city) => city.id === targetBefore.id)!;
  const normalizedSettled: Liubiao196State = {
    ...settled,
    cities: settled.cities.map((city) => city.id === targetBefore.id
      ? { ...city, developmentFocus: null }
      : city)
  };

  assert.deepEqual(settled.date, { year: 196, month: 4, day: 1 });
  assert.ok(settled.log.some((entry) => entry.includes('月度税收、人口增长已结算')), 'monthly summary completes');
  assert.equal(targetAfter.land, targetBefore.land, 'commerce level is unchanged');
  assert.equal(targetAfter.agriculture, targetBefore.agriculture, 'agriculture level is unchanged');
  assert.deepEqual(targetAfter.cityWorks, targetBefore.cityWorks, 'development cooldowns are unchanged');
  assert.equal(settled.log.some((entry) => entry.includes(`${targetBefore.name}发展`)), false, 'no development log is written');
  assert.deepEqual(
    settled.factions.find((faction) => faction.id === 'liu-biao')!.resources,
    control.factions.find((faction) => faction.id === 'liu-biao')!.resources,
    'the focused run has no development-attributable resource change'
  );
  assert.equal(settled.rngState, control.rngState, 'the focused run has no RNG difference');
  assert.deepEqual(normalizedSettled, control, 'the complete focused settlement matches the no-focus control apart from the configured focus');
});

test('R-ECO-006 C-21 skips unaffordable earlier city and invests in later affordable city', () => {
  const base = aprilSettlementState(createLiubiao196State(8029));
  const orderedCities = base.cities
    .filter((city) => city.ownerFactionId === 'liu-biao')
    .sort((first, second) => first.id.localeCompare(second.id));
  assert.ok(orderedCities.length >= 2, 'fixture has at least two player cities');
  const firstCity = orderedCities[0]!;
  const secondCity = orderedCities[1]!;
  assert.ok(firstCity.id.localeCompare(secondCity.id) < 0, 'the first target sorts earlier by city ID');

  const commerce = domesticDevelopmentParams.commerce;
  const agriculture = domesticDevelopmentParams.agriculture;
  const firstCommerceLevel = commerce.maxLevel - 1;
  const secondAgricultureLevel = agriculture.initialLevel;
  const firstCost = commerce.baseCostGold + commerce.costPerLevelGold * firstCommerceLevel;
  const secondCost = agriculture.baseCostGold + agriculture.costPerLevelGold * secondAgricultureLevel;
  assert.ok(firstCost > secondCost, 'the earlier city has the more expensive generated investment cost');

  const playerCities = base.cities.map((city) => city.ownerFactionId !== 'liu-biao'
    ? city
    : {
      ...city,
      population: 0,
      land: 0,
      agriculture: agriculture.initialLevel,
      developmentFocus: null
    });
  const focusedCities = playerCities.map((city) => city.id === firstCity.id
    ? { ...city, land: firstCommerceLevel, developmentFocus: 'commerce' as const }
    : city.id === secondCity.id
      ? { ...city, agriculture: secondAgricultureLevel, developmentFocus: 'agriculture' as const }
      : city);
  const monthlyGoldIncome = focusedCities
    .filter((city) => city.ownerFactionId === 'liu-biao')
    .reduce((sum, city) => sum + getLiubiao196NextMonthCityProjection(city, false).yields.gold, 0);
  const initialGold = secondCost - monthlyGoldIncome;
  assert.ok(initialGold >= 0, 'the generated-cost scenario has a legal nonnegative starting inventory');
  assert.ok(initialGold < firstCost, 'the earlier investment is unaffordable after income');

  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => {
      if (person.id === 'cai-mao') return {
        ...person, factionId: 'liu-biao', cityId: firstCity.id, office: 'administrator', health: 'healthy', status: 'alive'
      };
      if (person.id === 'wen-pin') return {
        ...person, factionId: 'liu-biao', cityId: secondCity.id, office: 'administrator', health: 'healthy', status: 'alive'
      };
      if (person.office === 'administrator') return { ...person, office: 'none' };
      return person;
    }),
    cities: focusedCities,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: initialGold } }
      : faction)
  };
  const firstBefore = state.cities.find((city) => city.id === firstCity.id)!;
  const secondBefore = state.cities.find((city) => city.id === secondCity.id)!;
  assert.equal(state.persons.find((person) => person.id === 'cai-mao')!.office, 'administrator');
  assert.equal(state.persons.find((person) => person.id === 'wen-pin')!.office, 'administrator');

  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  const firstAfter = settled.cities.find((city) => city.id === firstCity.id)!;
  const secondAfter = settled.cities.find((city) => city.id === secondCity.id)!;
  const summaryIndex = settled.log.findIndex((entry) => entry.includes('月度税收、人口增长已结算'));
  const secondDevelopmentIndex = settled.log.findIndex((entry) => entry.includes(`${secondBefore.name}发展农业`));

  assert.ok(firstCost > secondCost);
  assert.equal(initialGold + monthlyGoldIncome, secondCost, 'post-income funds exactly afford only the later cost');
  assert.deepEqual(settled.date, { year: 196, month: 4, day: 1 });
  assert.equal(firstAfter.land, firstBefore.land, 'the unaffordable earlier city keeps its commerce level');
  assert.equal(firstAfter.agriculture, firstBefore.agriculture, 'the earlier city keeps its agriculture level');
  assert.deepEqual(firstAfter.cityWorks, firstBefore.cityWorks, 'the earlier city cooldowns are unchanged');
  assert.equal(settled.log.some((entry) => entry.includes(`${firstBefore.name}发展`)), false, 'the skipped city has no development log');
  assert.equal(secondAfter.agriculture, secondBefore.agriculture + 1, 'the later affordable city invests');
  assert.deepEqual(secondAfter.cityWorks.lastAgricultureDate, settled.date);
  assert.ok(secondDevelopmentIndex >= 0 && summaryIndex > secondDevelopmentIndex, 'investment precedes completed monthly summary');
  assert.equal(settled.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 0, 'the later city consumes the exact affordable budget');
});

test('city ownership changes clear development focus while retaining existing levels and engineering cooldowns', () => {
  let state = createLiubiao196State(8018);
  state = {
    ...state,
    cities: state.cities.map((item) => item.id === 'jiangling'
      ? {
        ...item,
        land: 4,
        agriculture: 2,
        developmentFocus: 'agriculture',
        cityWorks: {
          lastDevelopDate: { ...state.date },
          lastAgricultureDate: { year: 196, month: 1, day: 1 }
        }
      } : item)
  };
  const targetBefore = state.cities.find((item) => item.id === 'jiangling')!;
  const priorCommerceCooldown = structuredClone(targetBefore.cityWorks.lastDevelopDate);
  const priorAgricultureCooldown = structuredClone(targetBefore.cityWorks.lastAgricultureDate);
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'jingnan-gentry', cityId: 'changsha', infantry: 500, cavalry: 0, officerId: 'jingnan-commander' });
  state = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'jingnan-gentry', fromCityId: 'changsha', targetCityId: 'jiangling',
    commanderId: 'jingnan-commander', deputyId: 'jingnan-commander', infantry: 500, cavalry: 0, navy: 0,
    food: getLiubiao196CampaignFoodRequirement(state, 'changsha', 'jiangling', 500)
  });
  const remainingDays = state.campaigns[0]!.remainingDays;
  for (let day = 0; day < remainingDays; day += 1) state = applyLiubiao196Command(state, { type: 'advance-day' });
  const captured = state.cities.find((item) => item.id === 'jiangling')!;
  assert.equal(captured.ownerFactionId, 'jingnan-gentry');
  assert.equal(captured.developmentFocus, null);
  assert.equal(captured.land, targetBefore.land);
  assert.equal(captured.agriculture, targetBefore.agriculture);
  assert.deepEqual(captured.cityWorks.lastDevelopDate, priorCommerceCooldown);
  assert.deepEqual(captured.cityWorks.lastAgricultureDate, priorAgricultureCooldown);
});

test('next-month projection uses grown population across a thousand-person threshold and matches settlement', () => {
  const initial = createLiubiao196State(8012);
  const city = initial.cities.find((item) => item.id === 'xiangyang')!;
  const beforeSettlement: Liubiao196State = {
    ...initial, date: { year: 196, month: 3, day: 31 },
    historicalEvent: { ...initial.historicalEvent, status: 'ended' },
    cities: initial.cities.map((item) => item.id === city.id
      ? { ...item, population: 19999, land: 0, agriculture: 0 }
      : item.ownerFactionId === 'liu-biao' ? { ...item, ownerFactionId: 'zhang-xiu' } : item)
  };
  const developed = applyLiubiao196Command(beforeSettlement, {
    type: 'develop-commerce', factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao'
  });
  const developedCity = developed.cities.find((item) => item.id === city.id)!;
  const projection = getLiubiao196NextMonthCityProjection(developedCity, false);
  assert.equal(projection.population, 20028);
  assert.deepEqual(projection.yields, getLiubiao196CityYields({ ...developedCity, population: projection.population }));
  assert.equal(projection.yields.gold, 21);
  assert.equal(projection.yields.food, 20);

  const beforeGold = developed.factions.find((item) => item.id === 'liu-biao')!.resources.gold;
  const beforeFood = developed.factions.find((item) => item.id === 'liu-biao')!.resources.food;
  const settled = applyLiubiao196Command(developed, { type: 'advance-day' });
  assert.deepEqual(settled.date, { year: 196, month: 4, day: 1 });
  assert.equal(settled.cities.find((item) => item.id === city.id)!.population, projection.population);
  assert.equal(settled.factions.find((item) => item.id === 'liu-biao')!.resources.gold - beforeGold, projection.yields.gold);
  assert.equal(settled.factions.find((item) => item.id === 'liu-biao')!.resources.food - beforeFood, projection.yields.food);
});

test('development cooldowns have separate 29/30-day boundaries and survive saves and ownership changes', () => {
  const base = createLiubiao196State(8002);
  const at29 = { ...base, date: { year: 196, month: 2, day: 1 }, cities: base.cities.map((item) => item.id === 'xiangyang'
    ? { ...item, cityWorks: { lastDevelopDate: { year: 196, month: 1, day: 3 } } } : item) };
  const city29 = at29.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(getLiubiao196DevelopmentCooldownRemaining(at29, city29, 'commerce'), 1);
  assert.equal(getLiubiao196DevelopmentCooldownRemaining(at29, city29, 'agriculture'), 0);
  const before = structuredClone(at29);
  assert.throws(() => applyLiubiao196Command(at29, { type: 'develop-commerce', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' }), /cooldown/);
  assert.deepEqual(at29, before);
  const at30 = { ...at29, date: { year: 196, month: 2, day: 2 } };
  assert.equal(getLiubiao196DevelopmentCooldownRemaining(at30, at30.cities.find((item) => item.id === 'xiangyang')!, 'commerce'), 0);
  const changedOwner = { ...at30, cities: at30.cities.map((item) => item.id === 'xiangyang' ? { ...item, ownerFactionId: 'zhang-xiu' } : item) };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(changedOwner));
  assert.deepEqual(restored.cities.find((item) => item.id === 'xiangyang')!.cityWorks.lastDevelopDate, { year: 196, month: 1, day: 3 });
  assert.equal(getLiubiao196DevelopmentCooldownRemaining(restored, restored.cities.find((item) => item.id === 'xiangyang')!, 'commerce'), 0);
  assert.equal(domesticDevelopmentParams.commerce.cooldownDays, domesticDevelopmentParams.agriculture.cooldownDays);
});

test('development commands enforce day 29/30 across months and years with independent cities and works', () => {
  const base = createLiubiao196State(8014);
  const dates = [
    { name: 'cross month', last: { year: 196, month: 1, day: 3 }, day29: { year: 196, month: 2, day: 1 }, day30: { year: 196, month: 2, day: 2 } },
    { name: 'cross year', last: { year: 196, month: 12, day: 15 }, day29: { year: 197, month: 1, day: 13 }, day30: { year: 197, month: 1, day: 14 } }
  ];
  for (const kind of ['commerce', 'agriculture'] as const) {
    const type = kind === 'commerce' ? 'develop-commerce' : 'develop-agriculture';
    const key = kind === 'commerce' ? 'lastDevelopDate' : 'lastAgricultureDate';
    const otherKey = kind === 'commerce' ? 'lastAgricultureDate' : 'lastDevelopDate';
    const otherType = kind === 'commerce' ? 'develop-agriculture' : 'develop-commerce';
    for (const datesCase of dates) {
      const at29: Liubiao196State = { ...base, date: datesCase.day29,
        persons: base.persons.map((item) => item.id === 'cai-mao'
          ? { ...item, cityId: 'xinye', office: 'none' } : item),
        cities: base.cities.map((item) => item.id === 'xiangyang'
          ? { ...item, cityWorks: { [key]: datesCase.last } } : item) };
      const command = { type, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' } as const;
      const before = structuredClone(at29);
      assert.throws(() => applyLiubiao196Command(at29, command), /cooldown/, `${kind}: ${datesCase.name}`);
      assert.deepEqual(at29, before);
      // Actual commands, not only helper queries: the other work and other city are not blocked.
      const otherCityState: Liubiao196State = {
        ...at29,
        persons: at29.persons.map((item) => item.id === 'liu-biao' ? { ...item, cityId: 'xinye' } : item)
      };
      const independent = applyLiubiao196Command(otherCityState, {
        ...command, type: otherType, cityId: 'xinye', officerId: 'liu-biao'
      });
      assert.deepEqual(independent.cities.find((item) => item.id === 'xinye')!.cityWorks[otherKey], at29.date);
      assert.deepEqual(independent.cities.find((item) => item.id === 'xiangyang')!.cityWorks[key], datesCase.last);
      const at30 = { ...at29, date: datesCase.day30 };
      const success = applyLiubiao196Command(at30, command);
      const oldCity = at30.cities.find((item) => item.id === command.cityId)!;
      const newCity = success.cities.find((item) => item.id === command.cityId)!;
      assert.equal(kind === 'commerce' ? newCity.land : newCity.agriculture,
        (kind === 'commerce' ? oldCity.land : oldCity.agriculture) + 1);
      assert.deepEqual(newCity.cityWorks[key], datesCase.day30);
      assert.deepEqual(success.date, at30.date);
      assert.equal(success.rngState, at30.rngState);
    }
  }
});

test('development supports 9-to-10, rejects capped work, and v25 strictly validates agriculture, cooldown dates, and focus', () => {
  const initial = createLiubiao196State(8003);
  const city = initial.cities.find((item) => item.id === 'xiangyang')!;
  const atNine = { ...initial, cities: initial.cities.map((item) => item.id === city.id ? { ...item, land: 9, agriculture: 9 } : item) };
  const commerce = applyLiubiao196Command(atNine, { type: 'develop-commerce', factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao' });
  assert.equal(commerce.cities.find((item) => item.id === city.id)!.land, 10);
  const agriculture = applyLiubiao196Command(commerce, { type: 'develop-agriculture', factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao' });
  assert.equal(agriculture.cities.find((item) => item.id === city.id)!.agriculture, 10);
  for (const type of ['develop-commerce', 'develop-agriculture'] as const) {
    const before = structuredClone(agriculture);
    assert.throws(() => applyLiubiao196Command(agriculture, { type, factionId: 'liu-biao', cityId: city.id, officerId: 'liu-biao' }), /cap/);
    assert.deepEqual(agriculture, before);
  }
  const historicalLand = JSON.parse(serializeLiubiao196State(initial));
  historicalLand.cities.find((item: Liubiao196City) => item.id === city.id).land = 11;
  assert.equal(deserializeLiubiao196State(JSON.stringify(historicalLand)).cities.find((item) => item.id === city.id)!.land, 11);
  for (const corrupt of [
    (value: any) => { delete value.cities[0].agriculture; },
    (value: any) => { value.cities[0].agriculture = 1.5; },
    (value: any) => { value.cities[0].agriculture = 11; },
    (value: any) => { delete value.cities[0].cityWorks; },
    (value: any) => { value.cities[0].cityWorks.lastAgricultureDate = { year: 9999, month: 12, day: 31 }; },
    (value: any) => { delete value.cities[0].developmentFocus; },
    (value: any) => { value.cities[0].developmentFocus = 'invalid'; }
  ]) {
    const value = JSON.parse(serializeLiubiao196State(initial));
    corrupt(value);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(value)), /invalid state data/);
  }
});

test('every v4-v21 save path ends at v25 with zero agriculture, empty city work dates, and null development focus', () => {
  const current = createLiubiao196State(8004);
  for (let version = 4; version <= 21; version += 1) {
    const old = JSON.parse(serializeLiubiao196State(current));
    old.version = version;
    for (const item of old.cities) { delete item.agriculture; delete item.cityWorks; }
    const migrated = deserializeLiubiao196State(JSON.stringify(old));
    assert.equal(migrated.version, 29);
    assert.ok(migrated.cities.every((item) => item.agriculture === 0 && Object.keys(item.cityWorks).length === 0 && item.developmentFocus === null));
  }
});

test('v21 development migration preserves a representative complete state and injects new city fields', () => {
  const base = createLiubiao196State(8021);
  // Non-default snapshots exercise persisted data outside cities without relying on other actions.
  const representative: Liubiao196State = {
    ...base, rngState: 987654, date: { year: 196, month: 1, day: 20 }, court: { ...base.court, rank: 7 },
    cities: base.cities.map((item) => item.id === 'xiangyang' ? { ...item,
      population: 23456, land: 11, fort: 83, training: 65, mobilizedPopulationPercent: 3.5,
      movableGarrison: { infantry: 123, cavalry: 45, navy: 6 },
      civicWorks: { lastTrainDate: { year: 196, month: 1, day: 5 } } } : item),
    factions: base.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 2345, food: 6789 } } : item),
    persons: base.persons.map((item) => item.id === 'cai-mao' ? { ...item, loyalty: 73, health: 'ill', nextMemorySequence: 2 } : item),
    personRelations: [{ fromPersonId: 'liu-biao', toPersonId: 'cai-mao', favor: 23, trust: 45 }],
    personActionCooldowns: [{ actorPersonId: 'liu-biao', targetPersonId: 'cai-mao', action: 'visit', lastUsedDate: { year: 196, month: 1, day: 4 } }],
    personMemories: [{ id: 'memory-cai-mao-1', observerPersonId: 'cai-mao', sequence: 1, actorPersonId: 'liu-biao', targetPersonId: 'cai-mao', cityId: 'xiangyang', eventType: 'visit', date: { year: 196, month: 1, day: 4 }, source: 'witnessed', importance: 1 }],
    campaigns: [{ id: 'migration-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: 'kuai-yue', infantry: 101, cavalry: 12, navy: 0, food: 345, remainingDays: 2, trainingAtLaunch: 62 }],
    transfers: [{ id: 'migration-transfer', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye', route: ['xiangyang', 'xinye'], infantry: 10, cavalry: 2, navy: 0, food: 30, remainingDays: 1 }],
    personTransfers: [{ id: 'migration-person-transfer', factionId: 'liu-biao', personId: 'cai-mao', fromCityId: 'xiangyang', targetCityId: 'xinye', route: ['xiangyang', 'xinye'], remainingDays: 1 }],
    treaties: [{ id: 'migration-treaty', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', kind: 'peace', formedDate: { year: 196, month: 1, day: 2 } }],
    notifications: [{ id: 'migration-notice', kind: 'diplomacy', title: '迁移保留通知', pause: true }],
    log: ['非默认历史日志', '第二条历史日志']
  };
  const legacy = { ...representative, version: 21,
    cities: representative.cities.map(({ agriculture, cityWorks, ...rest }) => rest),
    persons: representative.persons.map(({ captive: _captive, ...rest }) => rest) };
  const expected: Liubiao196State = { ...structuredClone(legacy), version: 29, truces: [], diplomacyCooldowns: [],
    cities: legacy.cities.map((item) => ({ ...structuredClone(item), agriculture: 0, cityWorks: {}, developmentFocus: null })),
    persons: legacy.persons.map((item) => ({ ...structuredClone(item), captive: null })) };
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(legacy)), expected);
});

test('v24 migration preserves all other data and resets each city focus to null', () => {
  const current = createLiubiao196State(8024);
  const legacy = JSON.parse(serializeLiubiao196State(current));
  legacy.version = 24;
  legacy.cities = legacy.cities.map((item: any, index: number) => {
    const { developmentFocus: _focus, ...rest } = item;
    return { ...rest, developmentFocus: index % 2 === 0 ? 'commerce' : 'agriculture' };
  });
  const expected: Liubiao196State = {
    ...current,
    cities: current.cities.map((item) => ({ ...item, developmentFocus: null }))
  };
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(legacy)), expected);
});

test('development generator consumes confirmed and inferred values and rejects invalid or conflicting authority rows', () => {
  const source = readFileSync(new URL('../docs/rules/03_economy.md', import.meta.url), 'utf8');
  const parsed = parseDomesticDevelopmentParameters(source);
  assert.equal(parsed.commerce.maxLevel, 10);
  assert.equal(parsed.agriculture.initialLevel, 0);
  const tableRow = '| agriculture | monthlyYieldPerLevel | [状态: 推断][来源: 本节 §2 的基础金粮产出对称关系及本切片批准规格][依据: 农业每级仅增加每月粮食 1] | 1 |';
  const modifiedSource = source.replace(tableRow, tableRow.replace('| 1 |', '| 2 |'));
  const modifiedParameters = parseDomesticDevelopmentParameters(modifiedSource);
  const renderedModule = renderDomesticDevelopmentModule(modifiedParameters);
  const originalModule = renderDomesticDevelopmentModule(parsed);
  assert.notEqual(renderedModule, originalModule);
  assert.ok(renderedModule.includes(JSON.stringify(modifiedParameters, null, 2)));
  assert.throws(() => parseDomesticDevelopmentParameters(source.replace(tableRow, tableRow.replace('[状态: 推断]', '[状态: 待确认]'))), /pending confirmation/);
  assert.throws(() => parseDomesticDevelopmentParameters(source.replace(tableRow, '')), /missing parameter/);
  assert.throws(() => parseDomesticDevelopmentParameters(source.replace(tableRow, `${tableRow}\n${tableRow}`)), /duplicate parameter/);
  assert.throws(() => parseDomesticDevelopmentParameters(source.replace(tableRow, tableRow.replace('| 1 |', '| nope |'))), /invalid integer/);
  const agricultureCooldownRow = '| agriculture | cooldownDays | [状态: 推断][来源: 本节 §8 的同类城市工程结构及本切片批准规格][依据: 采用商业发展冷却模板且独立计时] | 30 |';
  assert.throws(() => parseDomesticDevelopmentParameters(source.replace(agricultureCooldownRow, agricultureCooldownRow.replace('| 30 |', '| 31 |'))), /conflicting shared parameter/);
});

test('R-SCALE-001 §5.1-§5.2 uses thousand-person floors and the approved agricultural monthly food addition', () => {
  const initial = createLiubiao196State(8101);
  const baseCity = initial.cities.find((item) => item.id === 'xiangyang')!;
  const baseYields = (population: number) => getLiubiao196CityYields({ population, land: 0, agriculture: 0 });
  assert.deepEqual(baseYields(999), { gold: 0, food: 0 });
  assert.deepEqual(baseYields(9999), { gold: 9, food: 9 });
  assert.deepEqual(baseYields(10000), { gold: 10, food: 10 });
  assert.equal(baseYields(12000).food, 12);

  const sample = { ...baseCity, population: 12000, land: 3, agriculture: 2, mobilizedPopulationPercent: 5 };
  assert.deepEqual(getLiubiao196CityYields(sample), { gold: 15, food: 14 });
  assert.equal(getLiubiao196CityPublicOrder(sample), 90);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(sample), 0.135);
  assert.equal(getLiubiao196NextMonthCityProjection(sample).population, 12016);

  const noMobilization = { ...sample, mobilizedPopulationPercent: 0 };
  assert.equal(getLiubiao196CityPublicOrder(noMobilization), 100);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(noMobilization), 0.15);
  assert.equal(getLiubiao196NextMonthCityProjection(noMobilization).population, 12018);

  // The actual public-order production calculation rounds the 89.5 boundary upward.
  assert.equal(getLiubiao196CityPublicOrder({ mobilizedPopulationPercent: 5.25 }), 90);
});

test('R-SCALE-001 monthly settlement credits city yields to its current faction, not a city or former owner', () => {
  const initial = createLiubiao196State(8102);
  const prepared: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 3, day: 31 },
    historicalEvent: { ...initial.historicalEvent, status: 'ended' },
    factions: initial.factions.map((item) => ({ ...item, rulerPersonId: null })),
    cities: initial.cities.map((item) => item.ownerFactionId === 'liu-biao'
      ? {
        ...item, ownerFactionId: 'zhang-xiu',
        ...(item.id === 'xiangyang' ? { population: 12000, land: 3, agriculture: 2 } : {})
      }
      : item)
  };
  const expected = new Map(prepared.factions.map((faction) => [faction.id, { gold: 0, food: 0 }]));
  for (const item of prepared.cities) {
    const projection = getLiubiao196NextMonthCityProjection(item);
    const total = expected.get(item.ownerFactionId)!;
    total.gold += projection.yields.gold;
    total.food += projection.yields.food;
  }
  const balances = new Map(prepared.factions.map((item) => [item.id, item.resources]));
  const settled = applyLiubiao196Command(prepared, { type: 'advance-day' });
  assert.deepEqual(settled.date, { year: 196, month: 4, day: 1 });
  for (const faction of settled.factions) {
    assert.deepEqual({
      gold: faction.resources.gold - balances.get(faction.id)!.gold,
      food: faction.resources.food - balances.get(faction.id)!.food
    }, expected.get(faction.id));
  }
  const transferredCity = settled.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(transferredCity.ownerFactionId, 'zhang-xiu');
  assert.equal(transferredCity.population, 12018);
  assert.equal(Object.hasOwn(transferredCity, 'gold'), false);
  assert.equal(Object.hasOwn(transferredCity, 'food'), false);
});

test('R-SCALE-001 accepts zero city and report population and rejects invalid population saves atomically', () => {
  const current = createLiubiao196State(8103);
  const before = structuredClone(current);
  const zeroPopulation: Liubiao196State = {
    ...current,
    cities: current.cities.map((item) => item.id === 'xiangyang' ? { ...item, population: 0 } : item),
    intelligenceReports: current.intelligenceReports.map((item) => item.cityId === 'xiangyang' ? { ...item, population: 0 } : item)
  };
  const loadedZero = deserializeLiubiao196State(serializeLiubiao196State(zeroPopulation));
  assert.equal(loadedZero.cities.find((item) => item.id === 'xiangyang')!.population, 0);
  assert.ok(loadedZero.intelligenceReports.filter((item) => item.cityId === 'xiangyang').every((item) => item.population === 0));
  assert.equal(getLiubiao196NextMonthCityProjection(loadedZero.cities.find((item) => item.id === 'xiangyang')!).population, 0);
  assert.deepEqual(getLiubiao196CityYields(loadedZero.cities.find((item) => item.id === 'xiangyang')!), { gold: 8, food: 0 });
  for (const fort of [0, 100]) {
    const boundary = {
      ...current,
      cities: current.cities.map((item) => item.id === 'xiangyang' ? { ...item, fort } : item)
    };
    assert.equal(deserializeLiubiao196State(serializeLiubiao196State(boundary)).cities.find((item) => item.id === 'xiangyang')!.fort, fort);
  }

  const invalidCases = [
    (value: any) => { value.cities[0].population = -1; },
    (value: any) => { value.intelligenceReports[0].population = -1; },
    (value: any) => { value.cities[0].population = 1.5; },
    (value: any) => { value.intelligenceReports[0].population = 1.5; },
    (value: any) => { value.cities[0].population = null; },
    (value: any) => { value.intelligenceReports[0].population = null; },
    (value: any) => { value.cities[0].fort = -1; },
    (value: any) => { value.cities[0].fort = 1.5; },
    (value: any) => { value.cities[0].fort = 101; },
    (value: any) => { value.intelligenceReports[0].fort = 101; }
  ];
  for (const corrupt of invalidCases) {
    const value = JSON.parse(serializeLiubiao196State(current));
    corrupt(value);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(value)), /invalid state data/);
    assert.deepEqual(current, before);
  }

  const serialized = serializeLiubiao196State(current);
  const cityStart = serialized.indexOf('"cities":');
  const cityPopulation = current.cities[0]!.population;
  const cityPopulationIndex = serialized.indexOf(`"population":${cityPopulation}`, cityStart);
  const badCityNumber = serialized.slice(0, cityPopulationIndex)
    + serialized.slice(cityPopulationIndex).replace(`"population":${cityPopulation}`, '"population":1e309');
  assert.notEqual(badCityNumber, serialized);
  assert.throws(() => deserializeLiubiao196State(badCityNumber), /invalid state data/);
  const reportStart = serialized.indexOf('"intelligenceReports":');
  const reportPopulation = current.intelligenceReports[0]!.population;
  const reportPopulationIndex = serialized.indexOf(`"population":${reportPopulation}`, reportStart);
  const reportRaw = serialized.slice(0, reportStart)
    + serialized.slice(reportStart, reportPopulationIndex)
    + serialized.slice(reportPopulationIndex).replace(`"population":${reportPopulation}`, '"population":1e309');
  assert.notEqual(reportRaw, serialized);
  assert.throws(() => deserializeLiubiao196State(reportRaw), /invalid state data/);
  assert.deepEqual(current, before);
});

test('R-SCALE-001 preserves zero population and rejects invalid population after every supported save migration', () => {
  const initial = createLiubiao196State(81031);
  const zeroPopulation: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((item) => item.id === 'xiangyang' ? { ...item, population: 0 } : item),
    intelligenceReports: initial.intelligenceReports.map((item) => item.cityId === 'xiangyang' ? { ...item, population: 0 } : item)
  };
  for (let version = 4; version <= 29; version += 1) {
    const oldSave: any = JSON.parse(serializeLiubiao196State(zeroPopulation));
    oldSave.version = version;
    if (version < 7) delete oldSave.treaties;
    if (version < 9) delete oldSave.playerPersonId;
    if (version < 10) delete oldSave.rulerPersonId;
    if (version < 11) delete oldSave.personRelations;
    if (version < 12) {
      delete oldSave.politicalBlocs;
      delete oldSave.designatedHeirPersonId;
    }
    if (version < 13) {
      delete oldSave.historicalEvents;
      delete oldSave.randomEventHistory;
    }
    if (version < 15) delete oldSave.transfers;
    if (version < 16) delete oldSave.personTransfers;
    if (version < 17) {
      delete oldSave.scenarioId;
      delete oldSave.familyHistory;
      delete oldSave.personActionCooldowns;
      delete oldSave.personMemories;
      delete oldSave.rulerAmbitions;
      delete oldSave.ambitionHistory;
    }
    if (version < 19) delete oldSave.intelligenceReports;
    if (version < 20) {
      for (const item of oldSave.cities) {
        item.movableGarrison = item.movableGarrison.infantry + item.movableGarrison.cavalry + item.movableGarrison.navy;
      }
    }
    if (version < 21) {
      for (const item of oldSave.cities) {
        delete item.training;
        delete item.civicWorks;
      }
      for (const item of oldSave.campaigns) delete item.trainingAtLaunch;
    }
    if (version < 22) {
      for (const item of oldSave.cities) {
        delete item.agriculture;
        delete item.cityWorks;
      }
    }
    if (version < 23) for (const item of oldSave.persons) delete item.captive;
    if (version < 24) delete oldSave.scoutedRoads;
    if (version < 25) for (const item of oldSave.cities) delete item.developmentFocus;
    if (version < 26) delete oldSave.truces;
    if (version < 27) delete oldSave.diplomacyCooldowns;
    if (version < 28) for (const item of oldSave.cities) delete item.welfare;

    const migrated = deserializeLiubiao196State(JSON.stringify(oldSave));
    assert.equal(migrated.version, 29, `save version ${version} reaches the current version`);
    assert.equal(migrated.cities.find((item) => item.id === 'xiangyang')!.population, 0, `save version ${version} preserves zero city population`);
    if (version >= 19) {
      const reports = migrated.intelligenceReports.filter((item) => item.cityId === 'xiangyang');
      assert.ok(reports.length > 0, `save version ${version} has an actual report population field`);
      assert.ok(reports.every((item) => item.population === 0),
        `save version ${version} preserves legal zero report population`);
    } else {
      assert.equal(Object.hasOwn(oldSave, 'intelligenceReports'), false, `save version ${version} has no historical report field`);
      const refreshedReports = migrated.intelligenceReports.filter((item) => item.cityId === 'xiangyang');
      assert.ok(refreshedReports.length > 0);
      assert.ok(refreshedReports.every((item) => item.population === 0),
        `save version ${version} initializes current intelligence from the migrated zero-population city`);
    }
    assert.ok(migrated.cities.every((item) => item.welfare === 0));

    for (const kind of version >= 19 ? ['city', 'report'] : ['city']) {
      for (const invalidPopulation of [-1, 1.5]) {
        const corrupt = structuredClone(oldSave);
        const target = kind === 'city'
          ? corrupt.cities.find((item: any) => item.id === 'xiangyang')
          : corrupt.intelligenceReports.find((item: any) => item.cityId === 'xiangyang');
        assert.ok(target);
        target.population = invalidPopulation;
        assert.throws(() => deserializeLiubiao196State(JSON.stringify(corrupt)), /invalid state data/,
          `v${version} ${kind} ${invalidPopulation} is rejected by complete validation after migration`);
        assert.deepEqual(deserializeLiubiao196State(JSON.stringify(oldSave)), migrated,
          'rejection does not mutate the valid legacy fixture');
      }
    }
  }
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(zeroPopulation)), zeroPopulation,
    'the current/latest save accepts and preserves legal zero city and report populations');
});

test('R-SCALE-001 random-event population effects clamp to zero and city fort writes stay within bounds', () => {
  const initial = createLiubiao196State(8104);
  const resolveEvent = (population: number, eventId: string, choiceId: string, fort: number) => {
    const definition = randomEventCatalog.find((item) => item.id === eventId)!;
    const pending: Liubiao196State = {
      ...initial,
      cities: initial.cities.map((item) => item.id === 'xiangyang' ? { ...item, population, fort, welfare: 17 } : item),
      randomEventHistory: [{ id: eventId, cityId: 'xiangyang', date: initial.date, choiceId: null, status: 'pending' }],
      notifications: [{
        id: `scale-${eventId}`, kind: 'event', title: definition.title, pause: true,
        eventId, eventCityId: 'xiangyang', eventDescription: definition.description,
        eventChoices: definition.choices.map(({ id, label, description }) => ({ id, label, description }))
      }]
    };
    return applyLiubiao196Command(pending, {
      type: 'resolve-random-event', notificationId: `scale-${eventId}`, choiceId
    });
  };

  const belowZero = resolveEvent(5, 'seasonal-illness', 'organize-relief', 50);
  assert.equal(belowZero.cities.find((item) => item.id === 'xiangyang')!.population, 0);
  assert.equal(belowZero.cities.find((item) => item.id === 'xiangyang')!.welfare, 17, 'random events do not change welfare');
  assert.ok(belowZero.cities.every((item) => item.population >= 0));
  assert.equal(belowZero.notifications[0]!.eventDescription, '粮草 -55；人口 -5');
  const exactZero = resolveEvent(10, 'seasonal-illness', 'organize-relief', 50);
  assert.equal(exactZero.cities.find((item) => item.id === 'xiangyang')!.population, 0);

  const fortMinimum = resolveEvent(12000, 'city-fire', 'rebuild-market', 0);
  assert.equal(fortMinimum.cities.find((item) => item.id === 'xiangyang')!.fort, 0);
  const fortMaximum = resolveEvent(12000, 'river-flood', 'shore-up-fort', 99);
  assert.equal(fortMaximum.cities.find((item) => item.id === 'xiangyang')!.fort, 100);
});

test('R-SCALE-001 zero-population recruitment commands reject atomically and troop counts remain persons', () => {
  const initial = createLiubiao196State(8105);
  const zeroPopulation: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((item) => item.id === 'xiangyang' ? { ...item, population: 0 } : item)
  };
  const before = serializeLiubiao196State(zeroPopulation);
  for (const command of [
    { type: 'recruit' as const, factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'liu-biao' },
    { type: 'recruit-muster' as const, factionId: 'liu-biao', allocations: [{ cityId: 'xiangyang', infantry: 1, cavalry: 0 }] }
  ]) {
    assert.throws(() => applyLiubiao196Command(zeroPopulation, command), /zero population/);
    assert.equal(serializeLiubiao196State(zeroPopulation), before);
  }

  const funded: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((item) => item.id === 'xiangyang' ? { ...item, fort: 0 } : item),
    factions: initial.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 5000, food: 5000 } } : item)
  };
  const recruited = applyLiubiao196Command(funded, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1000, cavalry: 0, officerId: 'liu-biao'
  });
  const recruitedCity = recruited.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(liubiao196TroopsTotal(recruitedCity.movableGarrison), 1000);
  assert.equal(recruitedCity.mobilizedPopulationPercent, 1000 / recruitedCity.population * 100);
  assert.equal(liubiao196CityDefense(recruitedCity), 300 + 1000);
});

test('R-SCALE-001 combat percentage rates produce the rule-example casualties through battle settlement', () => {
  const initial = createLiubiao196State(8107);
  const state: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, rulerPersonId: null } : faction),
    persons: initial.persons.map((person) => person.id === 'liu-biao' ? { ...person, leadership: 50 } : person),
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu', fort: 0, fixedGarrison: 500, movableGarrison: garrison(100), training: 50 }
      : city),
    campaigns: [{
      id: 'scale-casualty-example', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
      food: 0, remainingDays: 1, trainingAtLaunch: 50
    }]
  };
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  const report = settled.notifications.find((item) => item.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.infantry, 1000);
  assert.equal(report.attackPower, 1500);
  assert.equal(report.defensePower, 600);
  assert.deepEqual(report.casualties, {
    attackerInfantry: 165, attackerCavalry: 0, attackerNavy: 0,
    defenderFixedGarrison: 365, defenderMovableGarrison: 73
  });
});

test('R-SCALE-001 monthly settlement applies the growth percentage once before population and yield updates', () => {
  const initial = createLiubiao196State(81071);
  const prepared: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 31 },
    historicalEvent: { ...initial.historicalEvent, status: 'ended' },
    factions: initial.factions.map((item) => ({ ...item, rulerPersonId: null })),
    cities: initial.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, population: 12000, land: 3, agriculture: 2, welfare: 0, mobilizedPopulationPercent: 5 }
      : item)
  };
  const settled = applyLiubiao196Command(prepared, { type: 'advance-day' });
  const xiangyang = settled.cities.find((item) => item.id === 'xiangyang')!;
  assert.deepEqual(settled.date, { year: 196, month: 2, day: 1 });
  assert.equal(xiangyang.population, 12016);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(xiangyang), 0.135);
  assert.deepEqual(getLiubiao196CityYields(xiangyang), { gold: 15, food: 14 });

  const fullOrder = {
    ...prepared,
    cities: prepared.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, mobilizedPopulationPercent: 0 }
      : item)
  };
  const fullOrderSettled = applyLiubiao196Command(fullOrder, { type: 'advance-day' });
  assert.equal(fullOrderSettled.cities.find((item) => item.id === 'xiangyang')!.population, 12018);
  assert.equal(getLiubiao196CityMonthlyPopulationGrowthRate(
    fullOrderSettled.cities.find((item) => item.id === 'xiangyang')!
  ), 0.15);
});

test('R-SCALE-001 recruitment percentages retain person units and reject requests above the 20 percent cap atomically', () => {
  const initial = createLiubiao196State(81072);
  const populationTwelveThousand: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 5000, food: 5000 } } : item),
    cities: initial.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, population: 12000, mobilizedPopulationPercent: 0 } : item)
  };
  const oneRecruit = applyLiubiao196Command(populationTwelveThousand, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'liu-biao'
  });
  const oneRecruitCity = oneRecruit.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(oneRecruitCity.movableGarrison.infantry, 1);
  assert.ok(Math.abs(oneRecruitCity.mobilizedPopulationPercent - (1 / 12000 * 100)) < 1e-12);

  const populationTenThousand: Liubiao196State = {
    ...populationTwelveThousand,
    cities: populationTwelveThousand.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, population: 10000, mobilizedPopulationPercent: 0 } : item)
  };
  const atCap = applyLiubiao196Command(populationTenThousand, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 2000, cavalry: 0, officerId: 'liu-biao'
  });
  assert.equal(atCap.cities.find((item) => item.id === 'xiangyang')!.mobilizedPopulationPercent, 20);
  const beforeRejected = structuredClone(atCap);
  assert.throws(() => applyLiubiao196Command(atCap, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'liu-biao'
  }), /cannot exceed twenty percent/);
  assert.deepEqual(atCap, beforeRejected);
});

test('R-SCALE-001 all-city muster uses legal mobilization capacity and floors cavalry share endpoints and fractions', () => {
  const initial = createLiubiao196State(81073);
  const prepared: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 5000, food: 5000 } } : item),
    cities: initial.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, population: 10000, mobilizedPopulationPercent: 19.5 } : item)
  };
  const atNineteenPointFive = planLiubiao196Recruitment(prepared, 'liu-biao', 20, ['xiangyang'], 0);
  assert.deepEqual(atNineteenPointFive, [{ cityId: 'xiangyang', infantry: 50, cavalry: 0 }]);
  const mustered = applyLiubiao196Command(prepared, {
    type: 'recruit-muster', factionId: 'liu-biao', allocations: atNineteenPointFive
  });
  assert.equal(mustered.cities.find((item) => item.id === 'xiangyang')!.mobilizedPopulationPercent, 20);
  assert.equal(mustered.cities.find((item) => item.id === 'xiangyang')!.movableGarrison.infantry, 50);

  const sevenRemaining = {
    ...prepared,
    cities: prepared.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, mobilizedPopulationPercent: 19.93 } : item)
  };
  assert.deepEqual(planLiubiao196Recruitment(sevenRemaining, 'liu-biao', 20, ['xiangyang'], 0),
    [{ cityId: 'xiangyang', infantry: 7, cavalry: 0 }]);
  assert.deepEqual(planLiubiao196Recruitment(sevenRemaining, 'liu-biao', 20, ['xiangyang'], 100),
    [{ cityId: 'xiangyang', infantry: 0, cavalry: 7 }]);
  const fractionalShare = planLiubiao196Recruitment(sevenRemaining, 'liu-biao', 20, ['xiangyang'], 33.3);
  assert.deepEqual(fractionalShare, [{ cityId: 'xiangyang', infantry: 5, cavalry: 2 }],
    'cavalry is floor(7 × 33.3 / 100); the real command receives whole-person allocations');
  const fractionalMuster = applyLiubiao196Command(sevenRemaining, {
    type: 'recruit-muster', factionId: 'liu-biao', allocations: fractionalShare
  });
  const fractionalCity = fractionalMuster.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(fractionalCity.movableGarrison.infantry, 5);
  assert.equal(fractionalCity.movableGarrison.cavalry, 2);
  assert.equal(fractionalCity.mobilizedPopulationPercent, 20);

  const beforeRejected = structuredClone(prepared);
  assert.throws(() => applyLiubiao196Command(prepared, {
    type: 'recruit-muster', factionId: 'liu-biao',
    allocations: [{ cityId: 'xiangyang', infantry: 51, cavalry: 0 }]
  }), /cannot exceed twenty percent/);
  assert.deepEqual(prepared, beforeRejected, 'an illegal all-city allocation is rejected atomically');
  assert.throws(() => planLiubiao196Recruitment(sevenRemaining, 'liu-biao', 20, ['xiangyang'], 100.1),
    /cavalry share must be between zero and one hundred percent/);
});

test('R-SCALE-001 negative troop and resource save values are rejected atomically on actual persisted fields', () => {
  const current = createLiubiao196State(81074);
  const before = structuredClone(current);
  const invalidCases = [
    (value: any) => { value.factions.find((item: any) => item.id === 'liu-biao').resources.gold = -1; },
    (value: any) => { value.factions.find((item: any) => item.id === 'liu-biao').resources.food = -1; },
    (value: any) => { value.cities.find((item: any) => item.id === 'xiangyang').fixedGarrison = -1; },
    (value: any) => { value.cities.find((item: any) => item.id === 'xiangyang').movableGarrison.infantry = -1; },
    (value: any) => { value.cities.find((item: any) => item.id === 'xiangyang').movableGarrison.cavalry = -1; },
    (value: any) => { value.cities.find((item: any) => item.id === 'xiangyang').movableGarrison.navy = -1; }
  ];
  for (const corrupt of invalidCases) {
    const saved = JSON.parse(serializeLiubiao196State(current));
    corrupt(saved);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(saved)), /invalid state data/);
    assert.deepEqual(current, before, 'failed save validation leaves the live caller state untouched');
  }

  const negativeCommand = {
    type: 'recruit' as const, factionId: 'liu-biao', cityId: 'xiangyang',
    infantry: -1, cavalry: 0, officerId: 'liu-biao'
  };
  assert.throws(() => applyLiubiao196Command(current, negativeCommand), /non-negative integers/);
  assert.deepEqual(current, before, 'the actual recruitment write path rejects negative troop input atomically');
  assert.throws(() => applyLiubiao196Command(current, {
    type: 'recruit-muster', factionId: 'liu-biao',
    allocations: [{ cityId: 'xiangyang', infantry: -1, cavalry: 0 }]
  }), /non-negative integers/);
  assert.deepEqual(current, before, 'the actual recruit-muster write path rejects negative troop input atomically');

  const withGarrison: Liubiao196State = {
    ...current,
    factions: current.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 5000, food: 5000 } } : item),
    cities: current.cities.map((item) => item.id === 'xiangyang'
      ? { ...item, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 } } : item)
  };
  const campaignFood = getLiubiao196CampaignFoodRequirement(withGarrison, 'xiangyang', 'wancheng', 100);
  const launched = applyLiubiao196Command(withGarrison, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 100, cavalry: 0, navy: 0, food: campaignFood
  });
  assert.equal(launched.campaigns.length, 1, 'a real campaign command writes persisted troop and food fields');
  for (const [field, value] of [['infantry', -1], ['food', -1]] as const) {
    const saved = JSON.parse(serializeLiubiao196State(launched));
    saved.campaigns[0][field] = value;
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(saved)), /invalid state data/);
  }
});

test('R-SCALE-001 real random-event catalog effects clamp gold food and soldiers at and below zero', () => {
  const initial = createLiubiao196State(81075);
  const covered = new Set<string>();
  for (const definition of randomEventCatalog) {
    for (const choice of definition.choices) {
      const losses = (['gold', 'food', 'soldiers'] as const).filter((field) => (choice.effect[field] ?? 0) < 0);
      if (losses.length === 0) continue;
      for (const shortfall of [0, 1]) {
        const gold = (choice.effect.gold ?? 0) < 0 ? -choice.effect.gold! - shortfall : initial.factions.find((item) => item.id === 'liu-biao')!.resources.gold;
        const food = (choice.effect.food ?? 0) < 0 ? -choice.effect.food! - shortfall : initial.factions.find((item) => item.id === 'liu-biao')!.resources.food;
        const total = (choice.effect.soldiers ?? 0) < 0 ? -choice.effect.soldiers! - shortfall : 0;
        const third = Math.floor(total / 3);
        const pending: Liubiao196State = {
          ...initial,
          factions: initial.factions.map((item) => item.id === 'liu-biao' ? { ...item, resources: { gold, food } } : item),
          cities: initial.cities.map((item) => item.id === 'xiangyang'
            ? { ...item, movableGarrison: { infantry: total - 2 * third, cavalry: third, navy: third } } : item),
          randomEventHistory: [{ id: definition.id, cityId: 'xiangyang', date: initial.date, choiceId: null, status: 'pending' }],
          notifications: [{
            id: `scale-clamp-${definition.id}`, kind: 'event', title: definition.title, pause: true,
            eventId: definition.id, eventCityId: 'xiangyang', eventDescription: definition.description,
            eventChoices: definition.choices.map(({ id, label, description }) => ({ id, label, description }))
          }]
        };
        const valid = deserializeLiubiao196State(serializeLiubiao196State(pending));
        const next = applyLiubiao196Command(valid, {
          type: 'resolve-random-event', notificationId: `scale-clamp-${definition.id}`, choiceId: choice.id
        });
        const resources = next.factions.find((item) => item.id === 'liu-biao')!.resources;
        const garrison = next.cities.find((item) => item.id === 'xiangyang')!.movableGarrison;
        for (const field of losses) {
          covered.add(field);
          const result = field === 'soldiers' ? garrison.infantry + garrison.cavalry + garrison.navy : resources[field];
          assert.equal(result, 0, `${definition.id}/${choice.id}: ${field} clamps mathematical result ${-shortfall} to zero`);
        }
        assert.ok(resources.gold >= 0 && resources.food >= 0);
        assert.ok(Object.values(garrison).every((count) => Number.isInteger(count) && count >= 0));
        assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(next)), next);
      }
    }
  }
  assert.deepEqual([...covered].sort(), ['food', 'gold', 'soldiers'], 'real catalog effects exercise all three lower bounds');
});

test('R-SCALE-001 zero population stays zero and all month-boundary output remains finite', () => {
  const initial = createLiubiao196State(81075);
  const prepared: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
    },
    randomEventHistory: randomEventCatalog.flatMap((definition) => initial.cities
      .filter((item) => item.ownerFactionId === 'liu-biao')
      .map((item) => ({
        id: definition.id, cityId: item.id, date: { year: 196, month: 1, day: 1 },
        choiceId: definition.choices[0]!.id, status: 'resolved' as const
      }))),
    cities: initial.cities.map((item) => item.id === 'xiangyang' ? { ...item, population: 0 } : item)
  };
  const settled = applyLiubiao196Command(prepared, { type: 'advance-day' });
  const zeroCity = settled.cities.find((item) => item.id === 'xiangyang')!;
  assert.deepEqual(settled.date, { year: 196, month: 2, day: 1 });
  assert.equal(zeroCity.population, 0);
  assert.ok(settled.cities.every((item) => Number.isInteger(item.population) && item.population >= 0));
  const inspectFiniteNumbers = (value: unknown, path = 'state') => {
    if (typeof value === 'number') assert.ok(Number.isFinite(value), `${path} must be finite`);
    else if (Array.isArray(value)) value.forEach((item, index) => inspectFiniteNumbers(item, `${path}[${index}]`));
    else if (value !== null && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) inspectFiniteNumbers(item, `${path}.${key}`);
    }
  };
  inspectFiniteNumbers(settled);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(settled)), settled,
    'the completed month-boundary output remains a legal loadable state');
});

// ===== Gap 21.04 在途撤军 / 召回：TC-1 ~ TC-10（规格 spec/recall-campaign-21-04.md）=====

type RecallCampaign = Liubiao196State['campaigns'][number];

function createRecallState(overrides: Partial<RecallCampaign> = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const campaign: RecallCampaign = {
    id: 'recall-test-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0,
    food: 1800, remainingDays: 2, trainingAtLaunch: 50, ...overrides
  };
  return { ...initial, campaigns: [campaign] };
}

const recallCommand: Liubiao196Command = { type: 'recall-campaign', factionId: 'liu-biao', campaignId: 'recall-test-campaign' };

function originGarrison(state: Liubiao196State): Liubiao196Troops {
  return state.cities.find((city) => city.id === 'xiangyang')!.movableGarrison;
}

function liuBiaoFood(state: Liubiao196State): number {
  return state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
}

test('召回 TC-1 用例16主体：1000兵撤军损失100/返900/粮草不退/出征移除/仅追加一条log', () => {
  const state = createRecallState();
  const beforeGarrison = originGarrison(state);
  const beforeFood = liuBiaoFood(state);
  const after = applyLiubiao196Command(state, recallCommand);
  assert.equal(after.campaigns.length, 0);
  assert.deepEqual(originGarrison(after), garrison(beforeGarrison.infantry + 900, beforeGarrison.cavalry, beforeGarrison.navy));
  assert.equal(liuBiaoFood(after), beforeFood);  // 粮草不退、不二次扣
  assert.deepEqual(after.date, state.date);      // 返程不耗天数
  assert.equal(after.log.length, state.log.length + 1);
  assert.match(after.log.at(-1)!, /召回/);
  assert.match(after.log.at(-1)!, /损失100人/);
  assert.match(after.log.at(-1)!, /900人返回/);
  assert.deepEqual(after.notifications, state.notifications);  // 无暂停通知、无战报通知
});

test('召回 TC-2 用例16单兵：1兵损失0、返还1人、粮草不退', () => {
  const state = createRecallState({ infantry: 1, food: 1 });
  const beforeGarrison = originGarrison(state);
  const beforeFood = liuBiaoFood(state);
  const after = applyLiubiao196Command(state, recallCommand);
  assert.deepEqual(originGarrison(after), garrison(beforeGarrison.infantry + 1, beforeGarrison.cavalry, beforeGarrison.navy));
  assert.equal(liuBiaoFood(after), beforeFood);
  assert.match(after.log.at(-1)!, /损失0人/);
});

test('召回 TC-3 分摊余数：步兵11/骑兵10/水军9 → 损失3（步2骑1水0）→ 返9/9/9', () => {
  const state = createRecallState({ infantry: 11, cavalry: 10, navy: 9 });
  const before = originGarrison(state);
  const after = applyLiubiao196Command(state, recallCommand);
  assert.deepEqual(originGarrison(after), garrison(before.infantry + 9, before.cavalry + 9, before.navy + 9));
  assert.match(after.log.at(-1)!, /损失3人/);
  assert.match(after.log.at(-1)!, /27人返回/);
});

test('召回 TC-4 零兵种与上限钳制：骑10损失1返9、2兵损失1返1', () => {
  const cavalryState = createRecallState({ infantry: 0, cavalry: 10, navy: 0 });
  const cavalryBefore = originGarrison(cavalryState);
  const cavalryAfter = applyLiubiao196Command(cavalryState, recallCommand);
  assert.deepEqual(originGarrison(cavalryAfter), garrison(cavalryBefore.infantry, cavalryBefore.cavalry + 9, cavalryBefore.navy));

  const twoState = createRecallState({ infantry: 2 });
  const twoBefore = originGarrison(twoState);
  const twoAfter = applyLiubiao196Command(twoState, recallCommand);
  assert.deepEqual(originGarrison(twoAfter), garrison(twoBefore.infantry + 1, twoBefore.cavalry, twoBefore.navy));
});

test('召回 TC-5 到达当日边界：remainingDays=1尚未推进可召回；推进至0结算后召回失败', () => {
  const beforeMidnight = createRecallState({ remainingDays: 1 });
  assert.equal(applyLiubiao196Command(beforeMidnight, recallCommand).campaigns.length, 0);

  const advanced = applyLiubiao196Command(createRecallState({ remainingDays: 1 }), { type: 'advance-day' });
  assert.equal(advanced.campaigns.length, 0);  // 到达日由 resolveCampaigns 结算并移除
  const before = serializeLiubiao196State(advanced);
  assert.throws(() => applyLiubiao196Command(advanced, recallCommand));
  assert.equal(serializeLiubiao196State(advanced), before);
});

test('召回 TC-6 非己方出征与不存在campaignId：整笔拒绝、状态深度不变', () => {
  const state = createRecallState();
  for (const id of ['foreign-campaign', 'missing-campaign']) {
    const targeted: Liubiao196State = {
      ...state,
      campaigns: [{ ...state.campaigns[0]!, id: 'foreign-campaign', factionId: 'zhang-xiu' }]
    };
    const before = serializeLiubiao196State(targeted);
    assert.throws(() => applyLiubiao196Command(targeted, { type: 'recall-campaign', factionId: 'liu-biao', campaignId: id }));
    assert.equal(serializeLiubiao196State(targeted), before);
  }
});

test('召回 TC-7 权限：仅势力君主可召回，非君主（含主将本人身份）失败；君主亲自挂帅仍允许', () => {
  const state = createRecallState();
  assert.equal(applyLiubiao196Command(state, recallCommand).campaigns.length, 0);  // commanderId=liu-biao 君主挂帅

  const nonRuler: Liubiao196State = { ...state, playerPersonId: 'cai-mao' };
  const before = serializeLiubiao196State(nonRuler);
  assert.throws(() => applyLiubiao196Command(nonRuler, recallCommand), /only the faction ruler/);
  assert.equal(serializeLiubiao196State(nonRuler), before);

  const commanderOnly: Liubiao196State = { ...state, playerPersonId: 'cai-mao', campaigns: [{ ...state.campaigns[0]!, commanderId: 'cai-mao', deputyId: 'liu-biao' }] };
  const beforeCommander = serializeLiubiao196State(commanderOnly);
  assert.throws(() => applyLiubiao196Command(commanderOnly, recallCommand), /only the faction ruler/);
  assert.equal(serializeLiubiao196State(commanderOnly), beforeCommander);
});

test('召回 TC-8 出发城易主：失败、状态不变、出征仍在且remainingDays不变', () => {
  const state = createRecallState();
  const lostOrigin: Liubiao196State = {
    ...state,
    cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const before = serializeLiubiao196State(lostOrigin);
  assert.throws(() => applyLiubiao196Command(lostOrigin, recallCommand), /departure city/);
  assert.equal(serializeLiubiao196State(lostOrigin), before);
  assert.equal(lostOrigin.campaigns.length, 1);
  assert.equal(lostOrigin.campaigns[0]!.remainingDays, 2);
});

test('召回 TC-9 不变字段：目标城/其他城/人物/资源/条约/提议/RNG/通知均不变，仅出发城三兵种+返还', () => {
  const state = createRecallState();
  const after = applyLiubiao196Command(state, recallCommand);
  for (const city of state.cities) {
    if (city.id === 'xiangyang') continue;
    assert.deepEqual(after.cities.find((item) => item.id === city.id)!, city);
  }
  const originBefore = state.cities.find((city) => city.id === 'xiangyang')!;
  const originAfter = after.cities.find((city) => city.id === 'xiangyang')!;
  assert.deepEqual({ ...originAfter, movableGarrison: originBefore.movableGarrison }, originBefore);
  assert.deepEqual(after.persons, state.persons);  // 不写人物字段（在途由 campaigns 派生）
  assert.deepEqual(after.factions, state.factions);
  assert.deepEqual(after.date, state.date);
  assert.equal(after.rngState, state.rngState);
  assert.deepEqual(after.treaties, state.treaties);
  assert.deepEqual(after.proposals, state.proposals);
  assert.deepEqual(after.notifications, state.notifications);
});

test('召回 TC-10 重复召回确定性：再次提交失败、状态不变；重放深度相等；不耗RNG', () => {
  const state = createRecallState();
  const first = applyLiubiao196Command(state, recallCommand);
  const before = serializeLiubiao196State(first);
  assert.throws(() => applyLiubiao196Command(first, recallCommand));
  assert.equal(serializeLiubiao196State(first), before);
  const replay = applyLiubiao196Command(createRecallState(), recallCommand);
  assert.deepEqual(first, replay);
  assert.equal(first.rngState, state.rngState);
});

// ===== Gap 21.05 §5.1 全军覆没战死：TC-1 ~ TC-10（规格 spec/battle-death-21-05.md）=====

type BattleDeathCampaign = Liubiao196State['campaigns'][number];

function makeBattleDeathState(options: {
  campaign?: Partial<BattleDeathCampaign>;
  commanderId?: string;
  deputyId?: string | null;
  troops?: number;
  target?: { id?: string; fixedGarrison?: number; movableGarrison?: Liubiao196Troops; fort?: number };
  seed?: number;
} = {}): Liubiao196State {
  const seed = options.seed ?? 196;
  const initial = createLiubiao196State(seed);
  const commanderId = options.commanderId ?? 'liu-biao';
  const troops = options.troops ?? 1;
  const targetId = options.target?.id ?? 'wancheng';
  const campaign: BattleDeathCampaign = {
    id: 'battle-death-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: targetId,
    commanderId, deputyId: options.deputyId === undefined ? 'cai-mao' : options.deputyId,
    infantry: troops, cavalry: 0, navy: 0, food: troops,
    remainingDays: 1, trainingAtLaunch: 50,
    ...options.campaign
  };
  return {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    persons: initial.persons.map((person) => person.id === commanderId ? { ...person, office: 'administrator' as const } : person),
    cities: initial.cities.map((city) => city.id === targetId
      ? {
        ...city,
        fort: options.target?.fort ?? 0,
        fixedGarrison: options.target?.fixedGarrison ?? 500,
        movableGarrison: options.target?.movableGarrison === undefined ? garrison(100) : options.target.movableGarrison,
        training: 50
      }
      : city)
  };
}

function deathReport(state: Liubiao196State) {
  return state.notifications.find((notice) => notice.kind === 'battle-complete')?.battleReport;
}

function personOf(state: Liubiao196State, id: string) {
  return state.persons.find((person) => person.id === id)!;
}

test('战死 TC-1 全军覆没主将三字段精确断言与出征终止', () => {
  const state = makeBattleDeathState();
  const beforeDate = personOf(state, 'liu-biao').deathDate;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const commander = personOf(resolved, 'liu-biao');
  assert.equal(commander.status, 'deceased');
  assert.deepEqual(commander.deathDate, { ...resolved.date });
  assert.equal(commander.office, 'none');
  assert.notDeepStrictEqual(commander.deathDate, beforeDate);
  assert.equal(resolved.campaigns.some((campaign) => campaign.id === 'battle-death-campaign'), false);
  const report = deathReport(resolved)!;
  assert.equal(report.won, false);
  assert.equal(report.commanderId, 'liu-biao');
  assert.equal(report.casualties!.attackerInfantry, 1);
  assert.equal(report.infantry - report.casualties!.attackerInfantry, 0);
});

test('战死 TC-2 全军覆没副将存活返城不带兵、出发城守军增量0', () => {
  const state = makeBattleDeathState();
  const deputyBefore = personOf(state, 'cai-mao');
  const beforeGarrison = originGarrison(state);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const deputyAfter = personOf(resolved, 'cai-mao');
  assert.equal(deputyAfter.status, 'alive');
  assert.deepEqual(deputyAfter.deathDate, deputyBefore.deathDate);
  assert.equal(deputyAfter.cityId, 'xiangyang');
  assert.deepEqual(originGarrison(resolved), beforeGarrison);
});

test('战死 TC-3 恰好1幸存、伤亡率90%但不全灭时主副将均不战死', () => {
  const state = makeBattleDeathState({
    troops: 10,
    target: { fixedGarrison: 100, movableGarrison: garrison(0), fort: 0 }
  });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const report = deathReport(resolved)!;
  assert.equal(report.casualties!.attackerInfantry, 9);
  assert.equal(report.infantry - report.casualties!.attackerInfantry, 1);
  assert.equal(personOf(resolved, 'liu-biao').status, 'alive');
  assert.equal(personOf(resolved, 'liu-biao').office, 'administrator');
  assert.deepEqual(personOf(resolved, 'liu-biao').deathDate, null);
  assert.equal(personOf(resolved, 'cai-mao').status, 'alive');
  assert.deepEqual(personOf(resolved, 'cai-mao').deathDate, null);
  assert.equal(resolved.log.some((entry) => entry.includes('全军覆没中战死')), false);
});

test('战死 TC-4 高伤亡比例（10兵伤亡9=90%）不触发战死，仅全军覆没触发', () => {
  const state = makeBattleDeathState({
    troops: 10,
    target: { fixedGarrison: 500, movableGarrison: garrison(100), fort: 0 }
  });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const report = deathReport(resolved)!;
  const lossRatio = report.casualties!.attackerInfantry / report.infantry;
  assert.ok(lossRatio > 0.8);
  assert.equal(report.infantry - report.casualties!.attackerInfantry >= 1, true);
  assert.equal(personOf(resolved, 'liu-biao').status, 'alive');
  assert.equal(personOf(resolved, 'cai-mao').status, 'alive');
});

test('战死 TC-5 无副将时主将仍战死、出征终止、不新增人物或空副将字段', () => {
  const state = makeBattleDeathState({ deputyId: null, commanderId: 'cai-mao' });
  const beforeCount = state.persons.length;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'cai-mao').status, 'deceased');
  assert.equal(resolved.campaigns.length, 0);
  assert.equal(resolved.persons.length, beforeCount);
  assert.equal(deathReport(resolved)!.deputyId, null);
  assert.equal(resolved.persons.some((person) => person.id === ''), false);
});

test('战死 TC-6 主将战前已死不重复写deathDate、副将按FR-3返城无兵', () => {
  const initial = makeBattleDeathState({ commanderId: 'cai-mao', deputyId: 'kuai-yue' });
  const originalDeathDate = { year: 196, month: 1, day: 29 };
  const state: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, status: 'deceased' as const, deathDate: originalDeathDate, health: 'severe' as const }
      : person)
  };
  const beforeGarrison = originGarrison(state);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(personOf(resolved, 'cai-mao').deathDate, originalDeathDate);
  assert.equal(personOf(resolved, 'cai-mao').status, 'deceased');
  assert.equal(personOf(resolved, 'kuai-yue').status, 'alive');
  assert.equal(personOf(resolved, 'kuai-yue').cityId, 'xiangyang');
  assert.deepEqual(originGarrison(resolved), beforeGarrison);
});

test('战死 TC-7 用例15交接：守军合计0 时守方人物被俘/撤离但无人战死，战死切片不介入', () => {
  // 21.05 §5.1 战死切片交接：守军结算合计 = 0 的用例 15 原按 U2 整体隔离给 21.06；
  // 本切片实现后该场景由 §5.3 判定处理（俘 1 + 其余撤离），战死判定 MUST NOT 介入：
  // 守方人物全部保持 alive、deathDate 不变，不写任何战死日志。
  const state = makeBattleDeathState({ troops: 1000, target: { fixedGarrison: 0, movableGarrison: garrison(0), fort: 0 } });
  const isolated: Liubiao196State = {
    ...state,
    factions: state.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  const defenderIds = ['zhang-xiu', 'jia-xu', 'hu-che-er'];
  const beforeDeath = defenderIds.map((id) => {
    const person = personOf(state, id);
    return { id, status: person.status, deathDate: person.deathDate };
  });
  const resolved = applyLiubiao196Command(isolated, { type: 'advance-day' });
  assert.equal(deathReport(resolved)!.won, true);
  defenderIds.forEach((id, index) => {
    const person = personOf(resolved, id);
    assert.deepEqual({ id, status: person.status, deathDate: person.deathDate }, beforeDeath[index]);
  });
  assert.equal(resolved.log.some((entry) => entry.includes('全军覆没中战死')), false);
  // 用例15 由 21.06 承接：恰好 1 人被俘（无太守取 ID 字典序最小者 hu-che-er），其余撤离。
  assert.deepEqual(personOf(resolved, 'hu-che-er').captive, {
    byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 }
  });
});

test('战死 TC-8 玩家战斗pause=true与战死日志、NPC战斗pause=false只进天下动态', () => {
  const playerResolved = applyLiubiao196Command(makeBattleDeathState(), { type: 'advance-day' });
  const playerBattle = playerResolved.notifications.find((notice) => notice.kind === 'battle-complete')!;
  assert.equal(playerBattle.pause, true);
  assert.equal(playerBattle.battleReport!.commanderId, 'liu-biao');
  assert.equal(playerResolved.log.some((entry) => entry.includes('全军覆没中战死')), true);

  const npcState = makeBattleDeathState({
    campaign: { factionId: 'cao-cao', fromCityId: 'chenliu', targetCityId: 'puyang' },
    commanderId: 'cao-cao', deputyId: null,
    target: { id: 'puyang', fixedGarrison: 500, movableGarrison: garrison(0), fort: 0 }
  });
  const npcResolved = applyLiubiao196Command(npcState, { type: 'advance-day' });
  const npcBattle = npcResolved.notifications.find((notice) => notice.kind === 'battle-complete' && notice.battleReport?.targetCityId === 'puyang')!;
  assert.equal(npcBattle.pause, false);
  assert.equal(npcBattle.battleReport!.won, false);
  assert.equal(personOf(npcResolved, 'cao-cao').status, 'deceased');
});

test('战死 TC-9 两次运行深度相等、战死判定不额外消耗RNG、不产生被俘结果', () => {
  const state = makeBattleDeathState({ seed: 777 });
  const first = applyLiubiao196Command(state, { type: 'advance-day' });
  const replay = applyLiubiao196Command(makeBattleDeathState({ seed: 777 }), { type: 'advance-day' });
  assert.deepEqual(first, replay);
  assert.equal(personOf(first, 'liu-biao').status, 'deceased');
  // v23 起 captive 为显式字段，战死判定不得把任何人物置为被俘（保持 captive:null）。
  for (const person of first.persons) assert.equal(person.captive, null);
  assert.equal('captives' in first, false);

  // 战死判定本身不消耗 RNG：非君主主将不触发继承/野望重生成，对照「触发战死」与「主将战前已死不触发战死」。
  const base = makeBattleDeathState({ seed: 777, commanderId: 'cai-mao', deputyId: 'kuai-yue' });
  const died = applyLiubiao196Command(base, { type: 'advance-day' });
  const alreadyDead: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, status: 'deceased' as const, deathDate: { year: 196, month: 1, day: 29 } }
      : person)
  };
  const control = applyLiubiao196Command(alreadyDead, { type: 'advance-day' });
  assert.equal(personOf(died, 'cai-mao').status, 'deceased');
  assert.equal(died.rngState, control.rngState);
});

test('战死 TC-10 同批多支出征独立判定互不串扰、战报各自独立', () => {
  const base = makeBattleDeathState();
  const survivorCampaign: BattleDeathCampaign = {
    ...base.campaigns[0]!,
    id: 'survivor-campaign', commanderId: 'kuai-yue', deputyId: 'wen-pin',
    targetCityId: 'xuchang', infantry: 10, food: 10
  };
  const state: Liubiao196State = {
    ...base,
    campaigns: [base.campaigns[0]!, survivorCampaign],
    cities: base.cities.map((city) => city.id === 'xuchang'
      ? { ...city, fixedGarrison: 100, movableGarrison: garrison(0), fort: 0, training: 50 }
      : city)
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'liu-biao').status, 'deceased');
  assert.equal(personOf(resolved, 'kuai-yue').status, 'alive');
  assert.equal(personOf(resolved, 'wen-pin').status, 'alive');
  assert.equal(personOf(resolved, 'cai-mao').status, 'alive');
  assert.equal(resolved.campaigns.length, 0);
  const reports = resolved.notifications.filter((notice) => notice.kind === 'battle-complete').map((notice) => notice.battleReport!);
  assert.equal(reports.length, 2);
  const wipe = reports.find((report) => report.commanderId === 'liu-biao')!;
  const survivor = reports.find((report) => report.commanderId === 'kuai-yue')!;
  assert.equal(wipe.infantry - wipe.casualties!.attackerInfantry, 0);
  assert.equal(survivor.infantry - survivor.casualties!.attackerInfantry, 1);
});

// ===== Gap 21.05 §5.2 城中人物撤离：TC-1 ~ TC-14（规格 spec/city-fall-evacuation-21-05.md）=====
// 真实运行链：applyLiubiao196Command(advance-day) → resolveCampaigns。用例 15（守军合计 0）整体隔离给 21.06。

function makeEvacuationState(options: {
  seed?: number; targetCityId?: string; defenderFactionId?: string;
  defenderCityIds?: readonly string[]; defenderPersonIds?: readonly string[];
  fixedGarrison?: number; movableGarrison?: Liubiao196Troops; fort?: number; troops?: number;
  campaign?: Partial<BattleDeathCampaign>;
} = {}): Liubiao196State {
  const initial = createLiubiao196State(options.seed ?? 196);
  const targetId = options.targetCityId ?? 'wancheng';
  const defenderId = options.defenderFactionId ?? 'zhang-xiu';
  const extraCities = new Set(options.defenderCityIds ?? []);
  const defenders = new Set(options.defenderPersonIds ?? ['zhang-xiu', 'jia-xu', 'hu-che-er']);
  const campaign: BattleDeathCampaign = {
    id: 'evacuation-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: targetId,
    commanderId: 'liu-biao', deputyId: 'cai-mao',
    infantry: options.troops ?? 1000, cavalry: 0, navy: 0, food: options.troops ?? 1000,
    remainingDays: 1, trainingAtLaunch: 50,
    ...options.campaign
  };
  return {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    cities: initial.cities.map((city) => {
      if (city.id === targetId) return {
        ...city, ownerFactionId: defenderId,
        fixedGarrison: options.fixedGarrison ?? 500,
        movableGarrison: options.movableGarrison ?? garrison(100),
        fort: options.fort ?? 0, training: 50
      };
      return extraCities.has(city.id) ? { ...city, ownerFactionId: defenderId } : city;
    }),
    persons: initial.persons.map((person) => defenders.has(person.id)
      ? { ...person, factionId: defenderId, cityId: targetId }
      : person)
  };
}

function evacuationLogs(state: Liubiao196State): string[] {
  return state.log.filter((entry) => entry.includes('撤离至') || entry.includes('转为浪人'));
}

function snapshotPerson(person: Liubiao196Person) {
  return {
    id: person.id, factionId: person.factionId, cityId: person.cityId, office: person.office,
    status: person.status, deathDate: person.deathDate, health: person.health, captive: person.captive,
    loyalty: person.loyalty, leadership: person.leadership, might: person.might, intellect: person.intellect,
    politics: person.politics, charisma: person.charisma
  };
}

test('撤离 TC-1 用例11：守军合计>0 撤离至道路天数最少城、其余字段不变', () => {
  const state = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const before = personOf(state, 'jia-xu');
  const snapshot = snapshotPerson(before);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const after = personOf(resolved, 'jia-xu');
  assert.equal(deathReport(resolved)!.won, true);
  assert.equal(after.cityId, 'xinye');
  assert.deepEqual(snapshotPerson(after), { ...snapshot, cityId: 'xinye' });
  assert.equal(after.status, 'alive');
  assert.equal(after.captive, null);
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'liu-biao');
  assert.ok(evacuationLogs(resolved).some((entry) => entry.includes('贾诩') && entry.includes('新野')));
  const relationBefore = state.personRelations.length;
  assert.equal(resolved.personRelations.length, relationBefore);
});

test('撤离 TC-2 并列字典序：同天数取城市ID字典序最小且与遍历顺序无关', () => {
  const state = makeEvacuationState({
    targetCityId: 'xiangyang', defenderCityIds: ['jiangling', 'jiangxia'],
    fixedGarrison: 100, movableGarrison: garrison(0),
    campaign: { fromCityId: 'xinye', targetCityId: 'xiangyang' }
  });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'jia-xu').cityId, 'jiangling');
  const replay = applyLiubiao196Command(makeEvacuationState({
    targetCityId: 'xiangyang', defenderCityIds: ['jiangling', 'jiangxia'],
    fixedGarrison: 100, movableGarrison: garrison(0),
    campaign: { fromCityId: 'xinye', targetCityId: 'xiangyang' }
  }), { type: 'advance-day' });
  assert.deepEqual(resolved, replay);
  const shuffled: Liubiao196State = { ...state, cities: [...state.cities].reverse() };
  const shuffledResolved = applyLiubiao196Command(shuffled, { type: 'advance-day' });
  assert.equal(personOf(shuffledResolved, 'jia-xu').cityId, 'jiangling');
});

test('撤离 TC-3 用例14：不被俘、官职与所属保持、captive 显式为 null', () => {
  const state = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const before = personOf(state, 'zhang-xiu');
  const beforeIdentity = getLiubiao196PersonIdentity(state, 'zhang-xiu');
  const beforeRelations = state.personRelations;
  const beforeFavor = getLiubiaoPersonRelation(state, 'liu-biao', 'zhang-xiu').favor;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const after = personOf(resolved, 'zhang-xiu');
  assert.ok(Object.prototype.hasOwnProperty.call(after, 'captive'));
  assert.equal(after.captive, null);
  assert.equal(after.factionId, before.factionId);
  assert.equal(after.office, before.office);
  assert.equal(getLiubiao196PersonIdentity(resolved, 'zhang-xiu'), beforeIdentity);
  assert.equal(after.loyalty, before.loyalty);
  assert.equal(after.health, before.health);
  assert.deepEqual(resolved.personRelations, beforeRelations);
  assert.equal(getLiubiaoPersonRelation(resolved, 'liu-biao', 'zhang-xiu').favor, beforeFavor);
  assert.equal('captives' in resolved, false);
  assert.equal(resolved.log.some((entry) => entry.includes('被俘')), false);
});

test('撤离 TC-4 用例12：原势力无城转浪人、忠良好感不变、存档往返通过 v23', () => {
  const base = makeEvacuationState();
  const withAdministrator: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, office: 'administrator' as const, loyalty: 77 }
      : person)
  };
  const beforeIdentity = getLiubiao196PersonIdentity(withAdministrator, 'zhang-xiu');
  const beforeRelations = withAdministrator.personRelations;
  const beforeFavor = getLiubiaoPersonRelation(withAdministrator, 'liu-biao', 'zhang-xiu').favor;
  const loyaltyBefore = personOf(withAdministrator, 'zhang-xiu').loyalty;
  const resolved = applyLiubiao196Command(withAdministrator, { type: 'advance-day' });
  const after = personOf(resolved, 'zhang-xiu');
  assert.equal(after.factionId, null);
  assert.equal(after.office, 'none');
  assert.equal(after.cityId, 'wancheng');
  assert.equal(after.loyalty, loyaltyBefore);
  assert.equal(getLiubiao196PersonIdentity(resolved, 'zhang-xiu'), 'ronin');
  assert.notEqual(getLiubiao196PersonIdentity(resolved, 'zhang-xiu'), beforeIdentity);
  assert.equal(after.health, personOf(withAdministrator, 'zhang-xiu').health);
  assert.equal(after.captive, null);
  assert.deepEqual(resolved.personRelations, beforeRelations);
  assert.equal(getLiubiaoPersonRelation(resolved, 'liu-biao', 'zhang-xiu').favor, beforeFavor);
  assert.deepEqual(personOf(resolved, 'jia-xu').factionId, null);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored, resolved);
});

test('撤离 TC-5 用例13：不带走守军/金粮/人口城防动员，date/rngState 无撤离额外消耗', () => {
  const base = makeEvacuationState({ defenderCityIds: ['xinye'] });
  // 守方资源置 0：抑制既有 NPC 临战征募对动员比例的写入，使对照只反映撤离差异。
  const state: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  const cityBefore = state.cities.find((city) => city.id === 'wancheng')!;
  const resourcesBefore = state.factions.find((faction) => faction.id === 'liu-biao')!.resources;
  const control: Liubiao196State = {
    ...state,
    persons: state.persons.map((person) => ['zhang-xiu', 'jia-xu', 'hu-che-er'].includes(person.id)
      ? { ...person, cityId: 'xinye' } : person)
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const controlled = applyLiubiao196Command(control, { type: 'advance-day' });
  const cityAfter = resolved.cities.find((city) => city.id === 'wancheng')!;
  assert.equal(cityAfter.fixedGarrison, 0);
  assert.equal(cityAfter.population, cityBefore.population);
  assert.equal(cityAfter.land, cityBefore.land);
  assert.equal(cityAfter.fort, cityBefore.fort);
  assert.equal(cityAfter.mobilizedPopulationPercent, cityBefore.mobilizedPopulationPercent);
  assert.deepEqual(resolved.factions.find((faction) => faction.id === 'liu-biao')!.resources, resourcesBefore);
  assert.equal(resolved.rngState, controlled.rngState);
  assert.deepEqual(resolved.date, controlled.date);
});

test('撤离 TC-6 太守清理：原城无原势力存活太守，有城官职保持/无城置 none', () => {
  const base = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const withGovernor: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, office: 'administrator' as const } : person)
  };
  const resolved = applyLiubiao196Command(withGovernor, { type: 'advance-day' });
  assert.equal(resolved.persons.some((person) => person.factionId === 'zhang-xiu' && person.cityId === 'wancheng'
    && person.office === 'administrator' && person.status === 'alive'), false);
  assert.equal(personOf(resolved, 'jia-xu').cityId, 'xinye');
  assert.equal(personOf(resolved, 'jia-xu').office, 'administrator');
  const noCity = applyLiubiao196Command(makeEvacuationState(), { type: 'advance-day' });
  assert.equal(personOf(noCity, 'zhang-xiu').office, 'none');
});

test('撤离 TC-7 新归属势力驻城人物逐字段不变', () => {
  const base = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const withNewFactionPerson: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, factionId: 'liu-biao' as const, cityId: 'wancheng' } : person)
  };
  const before = snapshotPerson(personOf(withNewFactionPerson, 'kuai-yue'));
  const resolved = applyLiubiao196Command(withNewFactionPerson, { type: 'advance-day' });
  assert.deepEqual(snapshotPerson(personOf(resolved, 'kuai-yue')), before);
});

test('撤离 TC-8 多人物批量：同一目的地逐人正确且确定性重放深度相等', () => {
  const state = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  for (const id of ['zhang-xiu', 'jia-xu', 'hu-che-er']) {
    assert.equal(personOf(resolved, id).cityId, 'xinye');
    assert.equal(personOf(resolved, id).factionId, 'zhang-xiu');
    assert.equal(personOf(resolved, id).status, 'alive');
  }
  assert.equal(evacuationLogs(resolved).length, 3);
  const replay = applyLiubiao196Command(makeEvacuationState({ defenderCityIds: ['xinye'] }), { type: 'advance-day' });
  assert.deepEqual(resolved, replay);
});

test('撤离 TC-9 副将出发城已易主：同批累积判定并撤离副将、主将战死/战报不变', () => {
  const base = makeEvacuationState({
    targetCityId: 'xinye', fixedGarrison: 100, movableGarrison: garrison(0),
    defenderPersonIds: ['jia-xu', 'hu-che-er'],
    campaign: { fromCityId: 'xiangyang', targetCityId: 'xinye' }
  });
  const losingCampaign: BattleDeathCampaign = {
    id: 'losing-campaign', factionId: 'zhang-xiu', fromCityId: 'xinye', targetCityId: 'xuchang',
    commanderId: 'hu-che-er', deputyId: 'jia-xu', infantry: 1, cavalry: 0, navy: 0,
    food: 1, remainingDays: 1, trainingAtLaunch: 50
  };
  const state: Liubiao196State = {
    ...base,
    campaigns: [base.campaigns[0]!, losingCampaign],
    cities: base.cities.map((city) => city.id === 'xinye'
      ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const deputy = personOf(resolved, 'jia-xu');
  assert.equal(deputy.status, 'alive');
  assert.equal(deputy.cityId, 'wancheng');
  assert.deepEqual(deputy.deathDate, personOf(state, 'jia-xu').deathDate);
  assert.equal(personOf(resolved, 'hu-che-er').status, 'deceased');
  assert.equal(resolved.campaigns.length, 0);
  const reports = resolved.notifications.filter((notice) => notice.kind === 'battle-complete').map((notice) => notice.battleReport!);
  assert.equal(reports.length, 2);
  assert.equal(reports.every((report) => Object.keys(report).includes('casualties')), true);
  assert.deepEqual(Object.keys(reports[0]!).sort(), Object.keys(reports[1]!).sort());
  assert.equal(reports.find((report) => report.commanderId === 'hu-che-er')!.won, false);
  assert.equal(reports.find((report) => report.commanderId === 'liu-biao')!.won, true);
});

test('撤离 TC-10 副将出发城未易主：沿用 cityId=fromCityId 且不带兵', () => {
  const state = makeBattleDeathState();
  const beforeGarrison = originGarrison(state);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'cai-mao').cityId, 'xiangyang');
  assert.equal(personOf(resolved, 'cai-mao').status, 'alive');
  assert.deepEqual(originGarrison(resolved), beforeGarrison);
  assert.equal(evacuationLogs(resolved).length, 0);
});

test('撤离 TC-11 用例15交接：守军合计0 时由 21.06 俘1撤离2、G9 的 >0 分支不介入', () => {
  // 21.05 §5.2 撤离切片交接：用例15 原按 U2 整体隔离给 21.06。本切片实现后守军合计 0 时
  // 恰好 1 名守方人物被俘、其余按 §5.2 撤离；G9 的 >0 撤离分支在本场景 MUST NOT 命中，
  // 二者互斥、不重复处理同一人物（胡车儿被俘后 MUST NOT 再被撤离）。
  const base = makeBattleDeathState({ troops: 1000, target: { fixedGarrison: 0, movableGarrison: garrison(0), fort: 0 } });
  const isolated: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  const resolved = applyLiubiao196Command(isolated, { type: 'advance-day' });
  assert.equal(resolved.log.some((entry) => entry.includes('胡车儿被刘表俘获于宛城')), true);
  assert.equal(resolved.persons.filter((person) => person.captive !== null).length, 1);
  assert.equal(evacuationLogs(resolved).length, 2);
  assert.equal(evacuationLogs(resolved).some((entry) => entry.includes('胡车儿')), false);
  ['zhang-xiu', 'jia-xu'].forEach((id) => {
    assert.equal(personOf(resolved, id).factionId, null);
    assert.equal(personOf(resolved, id).office, 'none');
    assert.equal(personOf(resolved, id).captive, null);
  });
  assert.deepEqual(personOf(resolved, 'hu-che-er').captive, {
    byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 }
  });
});

test('撤离 C-08 非法军事命令被拒绝且规范状态不变', () => {
  const state = createLiubiao196State(8108);
  const invalidCommand: Liubiao196Command = {
    type: 'launch-campaign',
    factionId: 'liu-biao',
    fromCityId: 'xiangyang',
    targetCityId: 'xiangyang',
    commanderId: 'liu-biao',
    deputyId: 'cai-mao',
    infantry: 0,
    cavalry: 0,
    navy: 0,
    food: 0
  };
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, invalidCommand));
  assert.equal(serializeLiubiao196State(state), before);
});

test('撤离 TC-12 事件归属变化触发撤离（U6 契约迁移）与只读查询隔离', () => {
  const eventState = {
    ...createLiubiao196State(19),
    date: { year: 198, month: 12, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    }
  };
  const afterEvent = applyLiubiao196Command(eventState, { type: 'advance-day' });
  assert.equal(afterEvent.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'triggered');
  // U6：旧「事件路径不触发撤离」断言与规则 §5.2:121 冲突，迁移为正向断言，判别力只增不减。
  assert.equal(evacuationLogs(afterEvent).length, 3);
  assert.ok(evacuationLogs(afterEvent).every((entry) => entry.includes('转为浪人，留于宛城')));
  assert.equal(personOf(afterEvent, 'jia-xu').factionId, null);
  assert.equal(personOf(afterEvent, 'jia-xu').cityId, 'wancheng');
  assert.equal(personOf(afterEvent, 'jia-xu').office, 'none');
  assert.equal(afterEvent.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'cao-cao');
  // 只读隔离断言必须保留：serialize/deserialize 深度相等、事件未触发时不撤离。
  const readOnly = serializeLiubiao196State(eventState);
  assert.deepEqual(deserializeLiubiao196State(readOnly), eventState);
  assert.deepEqual(eventState.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'zhang-xiu');
  assert.equal(evacuationLogs(eventState).length, 0);
});

test('撤离 TC-13 v23 引用闭包与存档往返：君主/继承人/在途/野望清理且 playerPersonId 不变', () => {
  const base = makeEvacuationState();
  const personTransfer = {
    id: 'evac-person-transfer', factionId: 'zhang-xiu', personId: 'jia-xu',
    fromCityId: 'wancheng', targetCityId: 'xiangyang', route: ['wancheng', 'xiangyang'], remainingDays: 1
  };
  const state: Liubiao196State = {
    ...base,
    personTransfers: [personTransfer],
    designatedHeirPersonId: 'liu-qi'
  };
  const playerBefore = state.playerPersonId;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(resolved.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, null);
  assert.equal(resolved.personTransfers.some((transfer) => transfer.personId === 'jia-xu'), false);
  assert.equal(resolved.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'zhang-xiu'), false);
  assert.equal(resolved.playerPersonId, playerBefore);
  assert.equal(resolved.designatedHeirPersonId, 'liu-qi');
  for (const faction of resolved.factions) {
    assert.equal(faction.rulerPersonId === 'zhang-xiu', false);
    assert.equal(faction.designatedHeirPersonId === 'zhang-xiu', false);
  }
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored, resolved);
  for (const person of resolved.persons) {
    const restoredPerson = personOf(restored, person.id);
    assert.equal(restoredPerson.cityId, person.cityId);
    assert.equal(restoredPerson.factionId, person.factionId);
    assert.equal(restoredPerson.office, person.office);
    assert.deepEqual(restoredPerson.captive, person.captive);
    if (person.cityId !== null) assert.ok(restored.cities.some((city) => city.id === person.cityId));
    if (person.factionId !== null) assert.ok(restored.factions.some((faction) => faction.id === person.factionId));
  }
});

test('撤离 U7 有城但不可达：按无可用目的地转浪人并注明无可达目的地', () => {
  const state = makeEvacuationState({ defenderCityIds: ['chengdu'] });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'jia-xu').factionId, null);
  assert.equal(personOf(resolved, 'jia-xu').office, 'none');
  assert.equal(personOf(resolved, 'jia-xu').cityId, 'wancheng');
  assert.ok(evacuationLogs(resolved).some((entry) => entry.includes('无可达目的地')));
});

test('撤离 U10 已俘人物过滤：captive 非 null 者不迁移、不清除被俘状态', () => {
  const base = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const captive = { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { ...base.date } };
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'hu-che-er' ? { ...person, captive } : person)
  };
  const before = snapshotPerson(personOf(state, 'hu-che-er'));
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(snapshotPerson(personOf(resolved, 'hu-che-er')), before);
  assert.deepEqual(personOf(resolved, 'hu-che-er').captive, captive);
  assert.equal(evacuationLogs(resolved).some((entry) => entry.includes('胡车儿')), false);
});

// ===== 事件归属变化撤离 21.05（spec/event-city-transfer-evacuation-21-05.md，TC-1~TC-13）=====
function zhangXiuEventState(): Liubiao196State {
  return {
    ...createLiubiao196State(19),
    date: { year: 198, month: 12, day: 31 },
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    }
  };
}

function huangZuEventState(): Liubiao196State {
  const dateOf = (year: number, month: number, day: number) => ({ year, month, day });
  return {
    ...createLiubiao196State(21),
    // 以事件当日为起点：推进到次日即触发，且避开跨月随机事件对通知数的干扰。
    date: dateOf(208, 3, 1),
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: dateOf(196, 2, 1), endsDate: dateOf(197, 2, 1)
    },
    successionEvent: { id: 'cai-intervention-207' as const, status: 'missed' as const, checkedDate: dateOf(207, 1, 1) },
    historicalEvents: [
      { id: 'zhang-xiu-submits-199' as const, status: 'missed' as const, checkedDate: dateOf(199, 1, 1) },
      { id: 'liu-bei-arrives-201' as const, status: 'missed' as const, checkedDate: dateOf(201, 1, 1) },
      { id: 'cai-intervention-207' as const, status: 'missed' as const, checkedDate: dateOf(207, 1, 1) },
      { id: 'sun-quan-takes-jiangxia-208' as const, status: 'unseen' as const, checkedDate: null },
      { id: 'cao-cao-south-208' as const, status: 'unseen' as const, checkedDate: null }
    ]
  };
}

const evacuableZhangXiuIds = ['zhang-xiu', 'jia-xu', 'hu-che-er'];

test('事件撤离 TC-1 张绣归附默认：3 人转浪人留宛城、属性/通知/pause 与 v25 存档不变', () => {
  const state = zhangXiuEventState();
  const before = evacuableZhangXiuIds.map((id) => snapshotPerson(personOf(state, id)));
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'cao-cao');
  evacuableZhangXiuIds.forEach((id, index) => {
    const after = personOf(resolved, id);
    assert.equal(after.factionId, null);
    assert.equal(after.office, 'none');
    assert.equal(after.cityId, 'wancheng');
    assert.equal(after.captive, null);
    assert.equal(after.status, 'alive');
    assert.deepEqual(snapshotPerson(after), { ...before[index], factionId: null, office: 'none' });
  });
  assert.equal(evacuationLogs(resolved).length, 3);
  assert.ok(evacuationLogs(resolved).every((entry) => entry.includes('转为浪人，留于宛城')));
  const notice = resolved.notifications.find((item) => item.id === 'event-zhang-xiu-submits-199')!;
  assert.equal(notice.pause, false);
  assert.equal(notice.title, '张绣率部归附曹操，宛城及张绣部众转入曹操势力。');
  assert.equal(resolved.notifications.length, state.notifications.length + 1);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored, resolved);
  assert.equal(restored.version, 29);
});

test('事件撤离 TC-2/TC-4 张绣另有城：撤离者迁新野、官职随迁且不被转入曹操条款改写（U7/B2）', () => {
  const base = zhangXiuEventState();
  const state: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city),
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, office: 'administrator' } : person)
  };
  const before = snapshotPerson(personOf(state, 'jia-xu'));
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  for (const id of evacuableZhangXiuIds) {
    assert.equal(personOf(resolved, id).cityId, 'xinye');
    assert.equal(personOf(resolved, id).factionId, 'zhang-xiu');
    assert.equal(personOf(resolved, id).captive, null);
  }
  assert.deepEqual(snapshotPerson(personOf(resolved, 'jia-xu')), { ...before, cityId: 'xinye' });
  assert.equal(personOf(resolved, 'jia-xu').office, 'administrator');
  assert.equal(resolved.persons.some((person) => person.factionId === 'zhang-xiu' && person.cityId === 'wancheng'
    && person.office === 'administrator' && person.status === 'alive'), false);
  assert.equal(evacuationLogs(resolved).length, 3);
  assert.ok(evacuationLogs(resolved).every((entry) => entry.includes('撤离至新野')));
  assert.deepEqual(resolved.personTransfers, state.personTransfers);
  const noCity = applyLiubiao196Command({
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, office: 'administrator' } : person)
  }, { type: 'advance-day' });
  assert.equal(personOf(noCity, 'jia-xu').office, 'none');
  assert.equal(noCity.persons.some((person) => person.factionId === 'zhang-xiu' && person.cityId === 'wancheng'
    && person.office === 'administrator' && person.status === 'alive'), false);
  const replay = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(resolved, replay);
});

test('事件撤离 TC-2b 并列天数取城市ID字典序最小且与遍历顺序无关（江夏等距两城）', () => {
  const build = (reversed: boolean): Liubiao196State => {
    const base = huangZuEventState();
    const cities = base.cities.map((city) => ['lujiang', 'xiangyang'].includes(city.id)
      ? { ...city, ownerFactionId: 'huang-zu' } : city);
    return {
      ...base,
      cities: reversed ? [...cities].reverse() : cities,
      persons: base.persons.map((person) => person.id === 'wen-pin'
        ? { ...person, id: 'huang-zu-remnant', name: '黄祖余部', factionId: 'huang-zu', cityId: 'jiangxia' }
        : person)
    };
  };
  const resolved = applyLiubiao196Command(build(false), { type: 'advance-day' });
  assert.equal(personOf(resolved, 'huang-zu-remnant').cityId, 'lujiang');
  assert.equal(personOf(resolved, 'huang-zu-remnant').factionId, 'huang-zu');
  assert.ok(evacuationLogs(resolved).some((entry) => entry.includes('黄祖余部') && entry.includes('撤离至庐江')));
  const shuffled = applyLiubiao196Command(build(true), { type: 'advance-day' });
  assert.equal(personOf(shuffled, 'huang-zu-remnant').cityId, 'lujiang');
  assert.equal(personOf(shuffled, 'huang-zu-remnant').factionId, 'huang-zu');
});

test('事件撤离 TC-3 江夏余部撤离：黄祖死亡固定结果不变、余部转浪人、无战报/被俘', () => {
  const base = huangZuEventState();
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'wen-pin'
      ? { ...person, id: 'huang-zu-remnant', name: '黄祖余部', factionId: 'huang-zu', cityId: 'jiangxia', office: 'administrator' as const }
      : person)
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(resolved.cities.find((city) => city.id === 'jiangxia')!.ownerFactionId, 'sun-quan');
  assert.equal(personOf(resolved, 'huang-zu').status, 'deceased');
  assert.deepEqual(personOf(resolved, 'huang-zu').deathDate, { year: 208, month: 3, day: 1 });
  const remnant = personOf(resolved, 'huang-zu-remnant');
  assert.equal(remnant.factionId, null);
  assert.equal(remnant.office, 'none');
  assert.equal(remnant.cityId, 'jiangxia');
  assert.equal(remnant.captive, null);
  assert.ok(evacuationLogs(resolved).some((entry) => entry.includes('黄祖余部') && entry.includes('转为浪人，留于江夏')));
  assert.equal(resolved.notifications.some((notice) => notice.kind === 'battle-complete'), false);
  assert.equal(resolved.persons.some((person) => person.captive !== null), false);
  assert.equal(resolved.notifications.length, state.notifications.length + 1);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('事件撤离 TC-5 v25 引用闭包：君主/继承人/在途/野望清理且 playerPersonId 不变', () => {
  const base = zhangXiuEventState();
  const state: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, rulerPersonId: 'zhang-xiu', designatedHeirPersonId: 'jia-xu' } : faction),
    personTransfers: [{
      id: 'evac-transfer', factionId: 'zhang-xiu', personId: 'jia-xu',
      fromCityId: 'wancheng', targetCityId: 'xiangyang', route: ['wancheng', 'xiangyang'], remainingDays: 1
    }],
    rulerAmbitions: base.rulerAmbitions.map((ambition) => ({ ...ambition, holderPersonId: 'hu-che-er' }))
  };
  const playerBefore = state.playerPersonId;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const zhangXiuFaction = resolved.factions.find((faction) => faction.id === 'zhang-xiu')!;
  assert.equal(zhangXiuFaction.rulerPersonId, null);
  assert.equal(zhangXiuFaction.designatedHeirPersonId, null);
  assert.equal(resolved.personTransfers.some((transfer) => transfer.personId === 'jia-xu'), false);
  assert.equal(resolved.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'hu-che-er'), false);
  assert.equal(resolved.playerPersonId, playerBefore);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored, resolved);
  assert.equal(restored.version, 29);
});

test('事件撤离 TC-5b 在途出征引用撤离者：按 §5 停止并报告、不静默删改', () => {
  const base = zhangXiuEventState();
  const state: Liubiao196State = {
    ...base,
    campaigns: [{
      id: 'evac-in-transit', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xinye',
      commanderId: 'jia-xu', deputyId: null, infantry: 100, cavalry: 0, navy: 0,
      food: 1000, remainingDays: 2, trainingAtLaunch: 50
    }]
  };
  const before = structuredClone(state);
  assert.throws(() => applyLiubiao196Command(state, { type: 'advance-day' }), /§5 停止并报告/);
  assert.deepEqual(state, before);
});

test('事件撤离 TC-6 原子与确定性：date/RNG/非撤离者/城市数值不变、重放深度相等', () => {
  const base = zhangXiuEventState();
  // 以事件当日为起点，避免跨月结算掩盖撤离的原子性差异。
  const state: Liubiao196State = { ...base, date: { year: 199, month: 1, day: 1 } };
  const beforeWancheng = state.cities.find((city) => city.id === 'wancheng')!;
  const beforeXiangyang = state.cities.find((city) => city.id === 'xiangyang')!;
  const beforeResources = state.factions.map((faction) => ({ id: faction.id, resources: faction.resources }));
  const beforeOthers = state.persons.filter((person) => !evacuableZhangXiuIds.includes(person.id)).map(snapshotPerson);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(resolved.date, { year: 199, month: 1, day: 2 });
  // 撤离本身不额外消耗 RNG：以「候选人物不在事件城」为对照，比较同一日的 RNG 推进结果。
  const control: Liubiao196State = {
    ...state,
    persons: state.persons.map((person) => evacuableZhangXiuIds.includes(person.id) ? { ...person, cityId: 'xinye' } : person)
  };
  const controlled = applyLiubiao196Command(control, { type: 'advance-day' });
  assert.equal(resolved.rngState, controlled.rngState);
  assert.deepEqual(resolved.date, controlled.date);
  assert.deepEqual(resolved.cities.find((city) => city.id === 'xiangyang')!, beforeXiangyang);
  const wancheng = resolved.cities.find((city) => city.id === 'wancheng')!;
  assert.equal(wancheng.population, beforeWancheng.population);
  assert.equal(wancheng.land, beforeWancheng.land);
  assert.equal(wancheng.fort, beforeWancheng.fort);
  assert.equal(wancheng.fixedGarrison, beforeWancheng.fixedGarrison);
  assert.equal(wancheng.mobilizedPopulationPercent, beforeWancheng.mobilizedPopulationPercent);
  assert.deepEqual(resolved.factions.map((faction) => ({ id: faction.id, resources: faction.resources })), beforeResources);
  assert.deepEqual(resolved.persons.filter((person) => !evacuableZhangXiuIds.includes(person.id)).map(snapshotPerson), beforeOthers);
  assert.deepEqual(resolved, applyLiubiao196Command(state, { type: 'advance-day' }));
  // 只读状态本身不产生撤离日志；合法状态的存档往返隔离由 TC-1 / TC-12 的 serialize→deserialize 断言覆盖。
  assert.equal(evacuationLogs(state).length, 0);
});

test('事件撤离 TC-7 新归属势力驻城人物逐字段不变（B8）', () => {
  const base = zhangXiuEventState();
  const state: Liubiao196State = {
    ...base,
    // 不跨月：避免 NPC 月度任命改变该人物 office，隔离撤离本身的影响。
    date: { year: 199, month: 1, day: 1 },
    persons: base.persons.map((person) => person.id === 'wen-pin'
      ? { ...person, factionId: 'cao-cao', cityId: 'wancheng' } : person)
  };
  const before = snapshotPerson(personOf(state, 'wen-pin'));
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(snapshotPerson(personOf(resolved, 'wen-pin')), before);
});

test('事件撤离 TC-8 与 G9 战斗路径区分：事件易主无战报/被俘/战死，战斗路径保持 G9 判定', () => {
  const eventResolved = applyLiubiao196Command(zhangXiuEventState(), { type: 'advance-day' });
  assert.equal(eventResolved.notifications.some((notice) => notice.kind === 'battle-complete'), false);
  assert.equal(eventResolved.log.some((entry) => entry.includes('战死')), false);
  assert.equal(eventResolved.persons.some((person) => person.captive !== null), false);
  const battleResolved = applyLiubiao196Command(makeEvacuationState({ defenderCityIds: ['xinye'] }), { type: 'advance-day' });
  assert.equal(battleResolved.notifications.some((notice) => notice.kind === 'battle-complete'), true);
  assert.ok(evacuationLogs(battleResolved).some((entry) => entry.includes('撤离至新野')));
});

test('事件撤离 TC-10 未触发事件不产生撤离日志，城市归属与人物不变', () => {
  const base = zhangXiuEventState();
  const state: Liubiao196State = {
    ...base,
    date: { year: 199, month: 1, day: 1 },
    cities: base.cities.map((city) => city.id === 'wancheng' ? { ...city, ownerFactionId: 'liu-biao' } : city)
  };
  const missed = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(missed.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'missed');
  assert.equal(missed.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'liu-biao');
  assert.deepEqual(missed.persons, state.persons);
  assert.equal(evacuationLogs(missed).length, 0);
});

test('事件撤离 TC-11 同批两归属事件按目录顺序累积且重放深度相等', () => {
  const dateOf = (year: number, month: number, day: number) => ({ year, month, day });
  const base = createLiubiao196State(23);
  const state: Liubiao196State = {
    ...base,
    date: dateOf(208, 3, 1),
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: dateOf(196, 2, 1), endsDate: dateOf(197, 2, 1)
    },
    successionEvent: { id: 'cai-intervention-207' as const, status: 'missed' as const, checkedDate: dateOf(207, 1, 1) },
    historicalEvents: base.historicalEvents.map((event) => (
      event.id === 'zhang-xiu-submits-199' || event.id === 'sun-quan-takes-jiangxia-208'
        ? { ...event, status: 'unseen' as const, checkedDate: null }
        : { ...event, status: 'missed' as const, checkedDate: dateOf(208, 3, 1) }
    ))
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(resolved.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'triggered');
  assert.equal(resolved.historicalEvents.find((event) => event.id === 'sun-quan-takes-jiangxia-208')?.status, 'triggered');
  assert.equal(evacuationLogs(resolved).length, 3);
  assert.equal(resolved.notifications.some((notice) => notice.kind === 'battle-complete'), false);
  assert.deepEqual(resolved, applyLiubiao196Command(state, { type: 'advance-day' }));
});

test('事件撤离 TC-12 存档往返 v25：字段/版本/迁移结构不变', () => {
  const resolved = applyLiubiao196Command(zhangXiuEventState(), { type: 'advance-day' });
  const serialized = serializeLiubiao196State(resolved);
  assert.equal(JSON.parse(serialized).version, 29);
  assert.deepEqual(deserializeLiubiao196State(serialized), resolved);
  assert.equal('captives' in resolved, false);
});

// ===== 修筑城防 21.01（spec/fortify-city-21-01.md，TC-1~TC-10）=====
const fortifyCommand: Liubiao196Command = { type: 'fortify-city', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' };

function fortifyCityOf(state: Liubiao196State, id = 'xiangyang') {
  return state.cities.find((city) => city.id === id)!;
}
function fortifyResourcesOf(state: Liubiao196State, id = 'liu-biao') {
  return state.factions.find((faction) => faction.id === id)!.resources;
}
function withFortifyCity(state: Liubiao196State, patch: Partial<Liubiao196City>, id = 'xiangyang'): Liubiao196State {
  return { ...state, cities: state.cities.map((city) => city.id === id ? { ...city, ...patch } : city) };
}
function withFortifyResources(state: Liubiao196State, gold: number, food: number): Liubiao196State {
  return { ...state, factions: state.factions.map((faction) => faction.id === 'liu-biao'
    ? { ...faction, resources: { gold, food } } : faction) };
}
function assertFortifyRejected(state: Liubiao196State, command: Liubiao196Command, label = '', reason = /Liubiao 196 command failed/) {
  const before = structuredClone(state);
  assert.throws(() => applyLiubiao196Command(state, command), reason, label);
  assert.deepEqual(state, before, `${label} 拒绝必须保持规范状态深度不变（cities/cityWorks/resources/persons/log/notifications/intelligenceReports/rngState/date）`);
}

test('修筑城防 TC-1 成功链路：+5/150金100粮/写当日冷却/仅追加一条log/不耗天与RNG/其它城市不变', () => {
  const initial = createLiubiao196State(8101);
  const before = structuredClone(initial);
  const fortBefore = fortifyCityOf(before).fort;
  const goldBefore = fortifyResourcesOf(before).gold;
  const foodBefore = fortifyResourcesOf(before).food;
  assert.ok(fortBefore < 95, `初始城防应低于 95，实际 ${fortBefore}`);
  const next = applyLiubiao196Command(initial, fortifyCommand);
  assert.deepEqual(fortifyCityOf(next), {
    ...fortifyCityOf(before),
    fort: fortBefore + liubiao196FortifyParams.increment,
    cityWorks: { ...fortifyCityOf(before).cityWorks, lastFortifyDate: before.date }
  });
  assert.equal(fortifyResourcesOf(next).gold, goldBefore - liubiao196FortifyParams.costGold);
  assert.equal(fortifyResourcesOf(next).food, foodBefore - liubiao196FortifyParams.costFood);
  assert.equal(next.log.length, before.log.length + 1);
  assert.match(next.log.at(-1)!, new RegExp(`襄阳修筑城防，城防由${fortBefore}提升至${fortBefore + 5}`));
  assert.match(next.log.at(-1)!, new RegExp(`${liubiao196FortifyParams.costGold}金与${liubiao196FortifyParams.costFood}粮`));
  assert.deepEqual(next.notifications, before.notifications);
  assert.equal(next.notifications.filter((notice) => notice.pause).length, before.notifications.filter((notice) => notice.pause).length);
  assert.equal(next.notifications.filter((notice) => notice.battleReport).length, before.notifications.filter((notice) => notice.battleReport).length);
  assert.deepEqual(next.date, before.date);
  assert.equal(next.rngState, before.rngState);
  assert.deepEqual(next.cities.filter((city) => city.id !== 'xiangyang'), before.cities.filter((city) => city.id !== 'xiangyang'));
  assert.deepEqual(next.factions.filter((faction) => faction.id !== 'liu-biao'), before.factions.filter((faction) => faction.id !== 'liu-biao'));
  assert.deepEqual(next.persons, before.persons);
});

test('修筑城防 TC-2 98→100 钳制、100 拒绝、商业/农业满级不阻止城防', () => {
  const base = createLiubiao196State(8102);
  const at98 = withFortifyCity(base, { fort: 98 });
  const goldBefore = fortifyResourcesOf(at98).gold;
  const foodBefore = fortifyResourcesOf(at98).food;
  const success = applyLiubiao196Command(at98, fortifyCommand);
  assert.equal(fortifyCityOf(success).fort, 100);
  assert.equal(fortifyResourcesOf(success).gold, goldBefore - 150);
  assert.equal(fortifyResourcesOf(success).food, foodBefore - 100);
  assert.deepEqual(fortifyCityOf(success).cityWorks.lastFortifyDate, at98.date);
  assert.equal(success.log.length, at98.log.length + 1);
  assertFortifyRejected(withFortifyCity(base, { fort: 100 }), fortifyCommand, 'fort 100', /cap/);
  const maxedOtherWorks = withFortifyCity(base, { fort: 90, land: 10, agriculture: 10 });
  const otherSuccess = applyLiubiao196Command(maxedOtherWorks, fortifyCommand);
  assert.equal(fortifyCityOf(otherSuccess).fort, 95);
  assert.equal(fortifyCityOf(otherSuccess).land, 10);
  assert.equal(fortifyCityOf(otherSuccess).agriculture, 10);
});

test('R-SCALE-001 actual fortification command keeps every written fort value an integer within zero and one hundred', () => {
  const base = createLiubiao196State(81021);
  const lower = applyLiubiao196Command(withFortifyCity(base, { fort: 0 }), fortifyCommand);
  const upper = applyLiubiao196Command(withFortifyCity(base, { fort: 98 }), fortifyCommand);
  assert.equal(fortifyCityOf(lower).fort, 5);
  assert.equal(fortifyCityOf(upper).fort, 100);
  for (const result of [lower, upper]) {
    const fort = fortifyCityOf(result).fort;
    assert.ok(Number.isInteger(fort));
    assert.ok(fort >= 0 && fort <= 100);
  }
  assertFortifyRejected(withFortifyCity(base, { fort: 100 }), fortifyCommand, 'fortification at cap', /cap/);
});

test('修筑城防 TC-3 成本边界：恰好 150 金/100 粮成功扣至 0，少 1 金或少 1 粮原子拒绝', () => {
  const base = createLiubiao196State(8103);
  const success = applyLiubiao196Command(withFortifyResources(base, 150, 100), fortifyCommand);
  assert.deepEqual(fortifyResourcesOf(success), { gold: 0, food: 0 });
  assert.equal(fortifyCityOf(success).fort, fortifyCityOf(base).fort + 5);
  assertFortifyRejected(withFortifyResources(base, 149, 100), fortifyCommand, 'gold 149', /insufficient gold or food/);
  assertFortifyRejected(withFortifyResources(base, 150, 99), fortifyCommand, 'food 99', /insufficient gold or food/);
});

test('修筑城防 TC-4 独立 30 日冷却：第 29 日拒绝、第 30 日允许，跨月跨年按实际天数', () => {
  const base = createLiubiao196State(8104);
  const cases = [
    { name: 'same month', last: { year: 196, month: 1, day: 1 }, day29: { year: 196, month: 1, day: 30 }, day30: { year: 196, month: 1, day: 31 } },
    { name: 'cross month', last: { year: 196, month: 1, day: 3 }, day29: { year: 196, month: 2, day: 1 }, day30: { year: 196, month: 2, day: 2 } },
    { name: 'cross year', last: { year: 196, month: 12, day: 15 }, day29: { year: 197, month: 1, day: 13 }, day30: { year: 197, month: 1, day: 14 } }
  ] as const;
  for (const entry of cases) {
    const at29: Liubiao196State = { ...base, date: entry.day29,
      cities: base.cities.map((city) => city.id === 'xiangyang'
        ? { ...city, cityWorks: { ...city.cityWorks, lastFortifyDate: { ...entry.last } } } : city) };
    assert.equal(getLiubiao196FortifyCooldownRemaining(at29, fortifyCityOf(at29)), 1, entry.name);
    assertFortifyRejected(at29, fortifyCommand, entry.name, /cooldown/);
    assert.deepEqual(fortifyCityOf(at29).cityWorks.lastFortifyDate, entry.last);
    const at30: Liubiao196State = { ...at29, date: entry.day30 };
    assert.equal(getLiubiao196FortifyCooldownRemaining(at30, fortifyCityOf(at30)), 0, entry.name);
    const success = applyLiubiao196Command(at30, fortifyCommand);
    assert.deepEqual(fortifyCityOf(success).cityWorks.lastFortifyDate, entry.day30, entry.name);
    assert.deepEqual(success.date, entry.day30, entry.name);
    assert.equal(success.rngState, at30.rngState, entry.name);
  }
});

test('修筑城防 TC-5 三工程同日互不阻塞，单项冷却不影响其它项、其它城市与训练/民生字段', () => {
  const base = withFortifyResources(createLiubiao196State(8105), 2000, 1000);
  const commerce = applyLiubiao196Command(base, { ...fortifyCommand, type: 'develop-commerce' });
  const agriculture = applyLiubiao196Command(commerce, { ...fortifyCommand, type: 'develop-agriculture' });
  const fortified = applyLiubiao196Command(agriculture, fortifyCommand);
  const city = fortifyCityOf(fortified);
  assert.deepEqual(city.cityWorks.lastDevelopDate, base.date);
  assert.deepEqual(city.cityWorks.lastAgricultureDate, base.date);
  assert.deepEqual(city.cityWorks.lastFortifyDate, base.date);
  assert.equal(city.land, fortifyCityOf(base).land + 1);
  assert.equal(city.agriculture, fortifyCityOf(base).agriculture + 1);
  assert.deepEqual(city.civicWorks, fortifyCityOf(base).civicWorks);
  assert.equal(city.training, fortifyCityOf(base).training);
  for (const type of ['develop-commerce', 'develop-agriculture', 'fortify-city'] as const) {
    assertFortifyRejected(fortified, { ...fortifyCommand, type }, type);
  }
  assert.ok(fortifyCityOf(fortified).cityWorks.lastDevelopDate !== undefined);
  assert.ok(fortifyCityOf(fortified).cityWorks.lastAgricultureDate !== undefined);
  assert.equal(fortifyCityOf(fortified, 'xinye').cityWorks.lastFortifyDate, undefined);
  assert.equal(getLiubiao196FortifyCooldownRemaining(fortified, fortifyCityOf(fortified, 'xinye')), 0);
});

test('修筑城防 TC-6 执行者资格各过滤项均原子拒绝，合法驻城太守（非君主）可成功', () => {
  const base = createLiubiao196State(8106);
  const governor = base.persons.find((person) => person.id === 'cai-mao')!;
  assert.ok(governor);
  const withGovernor = (patch: Partial<Liubiao196Person>): Liubiao196State => ({
    ...base,
    persons: base.persons.map((person) => person.id === governor.id
      ? { ...person, office: 'administrator' as const, ...patch } : person)
  });
  const inTransit: Liubiao196State = { ...withGovernor({}), personTransfers: [...base.personTransfers, {
    id: 'fortify-transfer', factionId: 'liu-biao', personId: governor.id, fromCityId: 'xiangyang',
    targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
  }] };
  const inCampaign: Liubiao196State = { ...withGovernor({}), campaigns: [...base.campaigns, {
    id: 'fortify-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: governor.id, deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100,
    remainingDays: 2, trainingAtLaunch: 50
  }] };
  const remoteRuler: Liubiao196State = { ...base, persons: base.persons.map((person) => person.id === 'liu-biao'
    ? { ...person, cityId: 'changsha' } : person) };
  const noEligible: Liubiao196State = { ...base, persons: base.persons.map((person) =>
    person.factionId === 'liu-biao' && person.cityId === 'xiangyang' ? { ...person, health: 'severe' as const } : person) };
  const rejected: readonly { name: string; state: Liubiao196State; officerId: string }[] = [
    { name: 'underage', state: withGovernor({ birthYear: base.date.year - 15 }), officerId: governor.id },
    { name: 'deceased', state: withGovernor({ status: 'deceased', deathDate: base.date }), officerId: governor.id },
    { name: 'severely ill', state: withGovernor({ health: 'severe' }), officerId: governor.id },
    { name: 'not resident', state: withGovernor({ cityId: 'changsha' }), officerId: governor.id },
    { name: 'other faction', state: withGovernor({ factionId: 'zhang-xiu' }), officerId: governor.id },
    { name: 'person transfer', state: inTransit, officerId: governor.id },
    { name: 'campaign commander', state: inCampaign, officerId: governor.id },
    { name: 'ruler not resident', state: remoteRuler, officerId: 'liu-biao' },
    { name: 'no eligible officer', state: noEligible, officerId: 'liu-biao' }
  ];
  for (const entry of rejected) {
    assertFortifyRejected(entry.state, { ...fortifyCommand, officerId: entry.officerId }, entry.name, /eligible resident/);
  }
  const governorState: Liubiao196State = { ...withGovernor({}), playerPersonId: governor.id };
  const success = applyLiubiao196Command(governorState, { ...fortifyCommand, officerId: governor.id });
  assert.equal(fortifyCityOf(success).fort, fortifyCityOf(base).fort + 5);
  assert.deepEqual(fortifyCityOf(success).cityWorks.lastFortifyDate, base.date);
});

test('修筑城防 TC-7 玩家权限与实体合法性：非君主/非太守玩家、敌城、非法势力/城市均原子拒绝', () => {
  const base = createLiubiao196State(8107);
  const nonGovernor: Liubiao196State = { ...base, playerPersonId: 'cai-mao',
    persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'none' as const } : person) };
  assertFortifyRejected(nonGovernor, fortifyCommand, 'player not ruler/governor', /player to be the city governor or faction ruler/);
  assertFortifyRejected(base, { ...fortifyCommand, cityId: 'wancheng' }, 'enemy city', /friendly city/);
  assertFortifyRejected(base, { ...fortifyCommand, factionId: 'no-such-faction' }, 'missing faction', /does not exist/);
  assertFortifyRejected(base, { ...fortifyCommand, cityId: 'no-such-city' }, 'missing city', /does not exist/);
  assertFortifyRejected(base, { ...fortifyCommand, factionId: 'zhang-xiu' }, 'player faction mismatch', /friendly city/);
  assertFortifyRejected(base, { ...fortifyCommand, officerId: 'no-such-person' }, 'missing officer', /does not exist/);
});

test('修筑城防 TC-8 易主/读档保留城防与冷却，剩余天数连续且不因易主重置', () => {
  const base = createLiubiao196State(8108);
  const fortified = applyLiubiao196Command(base, fortifyCommand);
  const transferred: Liubiao196State = { ...fortified, cities: fortified.cities.map((city) => city.id === 'xiangyang'
    ? { ...city, ownerFactionId: 'zhang-xiu' } : city) };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(transferred));
  assert.deepEqual(fortifyCityOf(restored).fort, fortifyCityOf(fortified).fort);
  assert.deepEqual(fortifyCityOf(restored).cityWorks.lastFortifyDate, base.date);
  assert.deepEqual(fortifyCityOf(restored).cityWorks, fortifyCityOf(transferred).cityWorks);
  const at29: Liubiao196State = { ...restored, date: { year: 196, month: 1, day: 30 } };
  assert.equal(getLiubiao196FortifyCooldownRemaining(at29, fortifyCityOf(at29)), 1);
  const at30: Liubiao196State = { ...restored, date: { year: 196, month: 1, day: 31 } };
  assert.equal(getLiubiao196FortifyCooldownRemaining(at30, fortifyCityOf(at30)), 0);
  const reloadedAt30 = deserializeLiubiao196State(serializeLiubiao196State(at30));
  assert.deepEqual(fortifyCityOf(reloadedAt30).cityWorks.lastFortifyDate, base.date);
});

test('修筑城防 TC-9 城防变化只经既有守方防御公式影响固定守军部分', () => {
  const base = createLiubiao196State(8109);
  const shaped = withFortifyCity(base, { fort: 20, fixedGarrison: 500, movableGarrison: garrison(1000), training: 50 });
  const beforeDefense = liubiao196CityDefense(fortifyCityOf(shaped));
  assert.equal(beforeDefense, 500 + 1000 + Math.floor(500 * 20 / 100));
  const success = applyLiubiao196Command(shaped, fortifyCommand);
  const after = fortifyCityOf(success);
  assert.equal(after.fort, 25);
  assert.equal(liubiao196CityDefense(after), beforeDefense + Math.floor(500 * 25 / 100) - Math.floor(500 * 20 / 100));
  assert.equal(liubiao196CityDefense(after), 1625);
  assert.equal(after.fixedGarrison, 500);
  assert.deepEqual(after.movableGarrison, garrison(1000));
  assert.equal(after.training, 50);
  const clamped = applyLiubiao196Command(withFortifyCity(shaped, { fort: 98 }), fortifyCommand);
  assert.equal(liubiao196CityDefense(fortifyCityOf(clamped)), 500 + 1000 + Math.floor(500 * 100 / 100));
});

test('修筑城防 TC-10 所有拒绝原子且确定性：相同状态与命令序列深度相等、成功与拒绝均不耗 RNG', () => {
  const base = createLiubiao196State(8110);
  const rejectedCommands: Liubiao196Command[] = [
    { ...fortifyCommand, officerId: 'cai-lady' },
    { ...fortifyCommand, cityId: 'wancheng' },
    { ...fortifyCommand, factionId: 'no-such-faction' }
  ];
  for (const command of rejectedCommands) assertFortifyRejected(base, command);
  const withCooldown = withFortifyCity(base, { cityWorks: { lastFortifyDate: { ...base.date } } });
  assertFortifyRejected(withCooldown, fortifyCommand, 'cooldown', /cooldown/);
  assertFortifyRejected(withFortifyCity(base, { fort: 100 }), fortifyCommand, 'cap', /cap/);
  assertFortifyRejected(withFortifyResources(base, 149, 100), fortifyCommand, 'gold', /insufficient/);
  const first = applyLiubiao196Command(base, fortifyCommand);
  const second = applyLiubiao196Command(base, fortifyCommand);
  assert.deepEqual(first, second);
  assert.equal(first.rngState, base.rngState);
  assert.equal(second.rngState, base.rngState);
  assert.equal(first.log.length, base.log.length + 1);
  assert.deepEqual(first.notifications, base.notifications);
});

// ===== Gap 21.19 顾问建议观测时效/风险切片（TC-1~TC-10）=====
// 合成夹具说明：以下测试通过直接改写 intelligenceReports[].observedDate 构造
// 「几何可见但报告陈旧」状态，仅为验证 30/31/90/91 阈值与取最旧口径。
// 正常游玩下 refreshLiubiao196Intelligence 会把可见城市报告刷新为 state.date，
// 不会产生几何可见的陈旧报告（规格 U5）；MUST NOT 把这些合成日期当作正常游玩保证。
function shiftDateBack(date: Liubiao196Date, days: number): Liubiao196Date {
  let year = date.year;
  let month = date.month;
  let day = date.day;
  const monthLength = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  while (day - days <= 0) {
    month -= 1;
    if (month === 0) { month = 12; year -= 1; }
    day += monthLength(year, month);
  }
  return { year, month, day: day - days };
}

function withReportAge(state: Liubiao196State, cityId: string, ageDays: number): Liubiao196State {
  const observedDate = shiftDateBack(state.date, ageDays);
  return {
    ...state,
    intelligenceReports: state.intelligenceReports.map((report) =>
      report.observerFactionId === 'liu-biao' && report.observerPersonId === null && report.cityId === cityId
        ? { ...report, observedDate }
        : report)
  };
}

function clerkAdviserState(): Liubiao196State {
  return applyLiubiao196Command(createLiubiao196State(44), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
}

function militaryAdviserState(): Liubiao196State {
  const base = createLiubiao196State(9);
  return {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 100000, food: 100000 } } : faction),
    cities: base.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: { infantry: 300, cavalry: 120, navy: 60 } } : city),
    persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, office: 'strategist' as const } : person)
  };
}

function recommendationFor(state: Liubiao196State, personId: string) {
  const recommendation = getLiubiao196AdviserRecommendations(state, 'liu-biao')
    .find((item) => item.adviserPersonId === personId);
  assert.ok(recommendation, `expected adviser recommendation for ${personId}`);
  return recommendation!;
}

test('C-03 governance advisers choose the smallest legal economic or office action with complete parameters', () => {
  const base = clerkAdviserState();
  const recruitAllAllocations = planLiubiao196Recruitment(base, 'liu-biao', 5);
  assert.ok(recruitAllAllocations.length > 1, 'fixture has a legal positive allocation in multiple friendly cities');
  const recruitAllCost = recruitAllAllocations.reduce((total, allocation) =>
    total + allocation.infantry + allocation.cavalry * 3, 0);
  assert.ok(recruitAllCost > 0);
  const fundedForRecruitAll: Liubiao196State = {
    ...base,
    factions: base.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: recruitAllCost, food: recruitAllCost } } : item)
  };
  const recruitAllResult = applyLiubiao196Command(fundedForRecruitAll, {
    type: 'recruit-muster', factionId: 'liu-biao', allocations: recruitAllAllocations
  });
  assert.ok(recruitAllResult.cities.some((city) =>
    recruitAllAllocations.some((allocation) => allocation.cityId === city.id)
      && city.movableGarrison.infantry + city.movableGarrison.cavalry > 0),
  'positive all-city recruitment allocation is accepted by the public command');
  const smallestRecruitTargetId = [...recruitAllAllocations]
    .map((allocation) => allocation.cityId).sort((first, second) => first.localeCompare(second))[0]!;
  const recruitTarget = fundedForRecruitAll.cities.find((city) => city.id === smallestRecruitTargetId)!;
  const recruitOfficer = getLiubiao196CityActionPersons(fundedForRecruitAll, 'liu-biao', smallestRecruitTargetId)
    .filter((item) => item.captive === null)
    .sort((first, second) => first.id.localeCompare(second.id))[0]!;
  const expectedSingleCityRecruits = Math.min(
    100,
    Math.floor(recruitTarget.population
      * (liubiao196MaxMobilizedPopulationPercent - recruitTarget.mobilizedPopulationPercent) / 100 + 1e-8),
    recruitAllCost
  );
  const recruitAdvice = recommendationFor(fundedForRecruitAll, 'kuai-yue');
  assert.equal(recruitAdvice.actionId, 'A-ECO-001');
  assert.deepEqual(recruitAdvice.command, {
    type: 'recruit', factionId: 'liu-biao', cityId: smallestRecruitTargetId,
    infantry: expectedSingleCityRecruits, cavalry: 0, officerId: recruitOfficer.id
  }, 'public advice returns the smallest legal single-city target with complete command parameters');
  assert.doesNotThrow(() => applyLiubiao196Command(fundedForRecruitAll, recruitAdvice.command!));

  const noRecruitment = (state: Liubiao196State) => ({
    ...state,
    cities: state.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, mobilizedPopulationPercent: liubiao196MaxMobilizedPopulationPercent } : city)
  });
  const assertAction = (state: Liubiao196State, actionId: string, commandType: Liubiao196Command['type']) => {
    const recommendation = recommendationFor(state, 'kuai-yue');
    assert.equal(recommendation.actionId, actionId);
    assert.equal(recommendation.command?.type, commandType);
    assert.doesNotThrow(() => applyLiubiao196Command(state, recommendation.command!));
  };
  assertAction(noRecruitment(base), 'A-ECO-003', 'develop-commerce');
  assertAction(noRecruitment({
    ...base,
    cities: base.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, land: domesticDevelopmentParams.commerce.maxLevel } : city)
  }), 'A-ECO-004', 'fortify-city');
  assertAction(noRecruitment({
    ...base,
    cities: base.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, land: domesticDevelopmentParams.commerce.maxLevel, fort: liubiao196FortifyParams.maxFort, welfare: liubiao196CivicParams.minWelfare } : city)
  }), 'A-ECO-005', 'pacify-city');
  const noEconomicActions = (state: Liubiao196State, welfare: number) => ({
    ...state,
    factions: state.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 0, food: 0 } } : item),
    cities: state.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, mobilizedPopulationPercent: liubiao196MaxMobilizedPopulationPercent,
        land: domesticDevelopmentParams.commerce.maxLevel, fort: liubiao196FortifyParams.maxFort, welfare } : city)
  });
  assertAction(noEconomicActions(base, liubiao196CivicParams.maxWelfare), 'A-ECO-007', 'levy-tax');

  const governorVacancy = noEconomicActions({
    ...base,
    persons: base.persons.map((item) => item.id === 'cai-mao' ? { ...item, cityId: 'jiangling' } : item)
  }, liubiao196CivicParams.minWelfare);
  assertAction(governorVacancy, 'A-GOV-001', 'appoint');
  const officeVacancy = noEconomicActions({
    ...base,
    persons: base.persons.map((item) => item.id === 'cai-mao'
      ? { ...item, office: 'administrator' as const, cityId: 'xiangyang' }
      : item.id === 'wen-pin' ? { ...item, office: 'administrator' as const, cityId: 'jiangling' } : item)
  }, liubiao196CivicParams.minWelfare);
  assertAction(officeVacancy, 'A-GOV-003', 'appoint');
});

test('C-04 military advisers select legal recall and training actions with command parameters', () => {
  const attackFixture = militaryAdviserState();
  const attack = recommendationFor(attackFixture, 'cai-mao');
  assert.equal(attack.actionId, 'A-MIL-001');
  assert.equal(attack.command?.type, 'launch-campaign');
  assert.doesNotThrow(() => applyLiubiao196Command(attackFixture, attack.command!));

  const visibleCityIds = new Set(getLiubiao196VisibleCityIds(attackFixture, 'liu-biao'));
  const adjacentCityIds = (cityId: string): string[] => liubiao196Roads.flatMap(
    ([first, second]: readonly [string, string, number]) =>
      first === cityId ? [second] : second === cityId ? [first] : []
  );
  const xiangyangTargets = [...new Set<string>(adjacentCityIds('xiangyang'))]
    .filter((cityId) => visibleCityIds.has(cityId)
      && attackFixture.cities.find((city) => city.id === cityId)?.ownerFactionId !== 'liu-biao')
    .sort((first, second) => first.localeCompare(second));
  assert.ok(xiangyangTargets.length > 1, 'fixture has multiple visible adjacent military targets');
  const targetSet = new Set(xiangyangTargets);
  const sortedAttackFixture: Liubiao196State = {
    ...attackFixture,
    factions: attackFixture.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, food: 100000 } } : item),
    cities: attackFixture.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, movableGarrison: city.id === 'xiangyang'
        ? { infantry: 5000, cavalry: 0, navy: 0 }
        : { infantry: 0, cavalry: 0, navy: 0 } }
      : city),
    intelligenceReports: attackFixture.intelligenceReports.map((report) => targetSet.has(report.cityId)
      ? { ...report, fixedGarrison: 0, movableGarrison: 0, fort: 0 } : report)
  };
  const sortedAttack = recommendationFor(sortedAttackFixture, 'cai-mao');
  assert.equal(sortedAttack.actionId, 'A-MIL-001');
  assert.equal(sortedAttack.command?.type, 'launch-campaign');
  const sortedAttackCommand = sortedAttack.command;
  if (sortedAttackCommand?.type !== 'launch-campaign') throw new Error('expected a campaign command');
  assert.equal(sortedAttackCommand.targetCityId, xiangyangTargets[0],
    'among multiple legal campaigns, public advice selects the minimum target city ID');
  assert.doesNotThrow(() => applyLiubiao196Command(sortedAttackFixture, sortedAttackCommand));

  const blockedTargets = [...new Set(attackFixture.cities.filter((city) =>
    visibleCityIds.has(city.id) && city.ownerFactionId !== 'liu-biao').map((city) => city.ownerFactionId))];
  const movementFixture: Liubiao196State = {
    ...attackFixture,
    treaties: blockedTargets.map((targetId) => ({
      id: `c04-nag-${targetId}`, fromFactionId: 'liu-biao', toFactionId: targetId,
      kind: 'peace' as const, formedDate: attackFixture.date
    }))
  };
  const movement = recommendationFor(movementFixture, 'cai-mao');
  assert.equal(movement.actionId, 'A-MIL-002');
  assert.equal(movement.command?.type, 'move-garrison');
  assert.doesNotThrow(() => applyLiubiao196Command(movementFixture, movement.command!));

  const recallState = makeCaptiveState({
    commanderId: 'wen-pin', deputyId: null,
    defenders: [{ id: 'zhang-xiu' }, { id: 'jia-xu' }, { id: 'hu-che-er' }]
  });
  const recallFixture = {
    ...recallState,
    persons: recallState.persons.map((item) => item.id === 'cai-mao' ? { ...item, office: 'strategist' as const } : item)
  };
  const recall = recommendationFor(recallFixture, 'cai-mao');
  assert.equal(recall.actionId, 'A-MIL-003');
  assert.equal(recall.command?.type, 'recall-campaign');
  assert.doesNotThrow(() => applyLiubiao196Command(recallFixture, recall.command!));

  const base = militaryAdviserState();
  const trainingFixture: Liubiao196State = {
    ...base, campaigns: [],
    cities: base.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: city.id === 'xiangyang' ? 100 : 0,
        movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city)
  };
  const training = recommendationFor(trainingFixture, 'cai-mao');
  assert.equal(training.actionId, 'A-MIL-006');
  assert.equal(training.command?.type, 'train-troops');
  assert.doesNotThrow(() => applyLiubiao196Command(trainingFixture, training.command!));

  assert.equal(attackFixture.persons.find((person) => person.id === attackFixture.playerPersonId)?.captive, null);
  assert.equal(getLiubiao196AdviserRecommendations(attackFixture, 'liu-biao')
    .some((item) => item.adviserPersonId === 'cai-mao' && item.actionId === 'A-MIL-005'), false);
  const ransomBase = createLiubiao196State(1415);
  const ransomAmount = liubiao196PayRansomAmount(
    ransomBase.persons.find((person) => person.id === ransomBase.playerPersonId)!.charisma
  );
  const unaffordable: Liubiao196State = {
    ...ransomBase,
    factions: ransomBase.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: Math.max(0, ransomAmount - 1) } } : faction),
    persons: ransomBase.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, office: 'strategist' as const }
      : person.id === ransomBase.playerPersonId
        ? { ...person, captive: { byFactionId: 'cao-cao', cityId: 'xuchang', sinceDate: { ...ransomBase.date } } }
        : person)
  };
  assert.equal(getLiubiao196PayRansomPreview(unaffordable).available, false);
  assert.equal(getLiubiao196AdviserRecommendations(unaffordable, 'liu-biao')
    .some((item) => item.adviserPersonId === 'cai-mao' && item.actionId === 'A-MIL-005'), false);
});

test('C-14 adviser skips captive disposal and selects affordable no-parameter player ransom without paying', () => {
  const base = createLiubiao196State(1414);
  const ransomAmount = liubiao196PayRansomAmount(base.persons.find((item) => item.id === base.playerPersonId)!.charisma);
  const fixture: Liubiao196State = {
    ...base,
    campaigns: [],
    factions: base.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { gold: 100000, food: 0 } } : item),
    cities: base.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city),
    persons: base.persons.map((item) => item.id === 'cai-mao'
      ? { ...item, office: 'strategist' as const }
      : item.id === 'liu-biao'
        ? { ...item, captive: { byFactionId: 'cao-cao', cityId: 'xuchang', sinceDate: { ...base.date } } }
        : item.id === 'jia-xu'
          ? { ...item, factionId: 'liu-biao', cityId: 'xiangyang',
            captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: { ...base.date } } }
          : item)
  };
  assert.equal(getLiubiao196PayRansomPreview(fixture).available, true);
  const before = serializeLiubiao196State(fixture);
  const recommendation = recommendationFor(fixture, 'cai-mao');
  assert.equal(recommendation.actionId, 'A-MIL-005');
  assert.deepEqual(recommendation.command, { type: 'pay-ransom' });
  assert.match(recommendation.rationale, /不会自动付款/);
  assert.equal(recommendation.command?.type === 'ransom-captive', false);
  assert.equal(serializeLiubiao196State(fixture), before);
  assert.equal(fixture.factions.find((item) => item.id === 'liu-biao')!.resources.gold, 100000);
  assert.equal(fixture.persons.find((item) => item.id === 'liu-biao')!.captive?.byFactionId, 'cao-cao');
  assert.ok(ransomAmount > 0);
});

function diplomacyAdviserWithTwoSingleCityTargets(state: Liubiao196State): Liubiao196State {
  const cities = state.cities.map((city) => city.id === 'wancheng'
    ? { ...city, ownerFactionId: 'zhang-xiu' }
    : city.id === 'xuchang'
      ? { ...city, ownerFactionId: 'cao-cao' }
      : { ...city, ownerFactionId: 'liu-biao' });
  const observerReports = cities.map((city) => ({
    observerFactionId: 'liu-biao',
    observerPersonId: null,
    cityId: city.id,
    observedDate: { ...state.date },
    source: city.ownerFactionId === 'liu-biao' ? 'own-city' as const : 'adjacent-city' as const,
    ownerFactionName: state.factions.find((item) => item.id === city.ownerFactionId)!.name,
    population: city.population,
    land: city.land,
    fort: city.fort,
    fixedGarrison: city.fixedGarrison,
    movableGarrison: liubiao196TroopsTotal(city.movableGarrison)
  }));
  return {
    ...state,
    cities,
    intelligenceReports: [
      ...state.intelligenceReports.filter((item) =>
        item.observerFactionId !== 'liu-biao' || item.observerPersonId !== null),
      ...observerReports
    ]
  };
}

test('C-05 diplomacy advisers reuse proposal previews and preserve the inferred proposal order', () => {
  const base = applyLiubiao196Command(createLiubiao196State(9), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'chief-of-staff'
  });
  const twoTargets = diplomacyAdviserWithTwoSingleCityTargets(base);
  const targetIds = ['cao-cao', 'zhang-xiu'].sort((first, second) => first.localeCompare(second));
  assert.equal(getLiubiao196VisibleCityIds(twoTargets, 'liu-biao').length, twoTargets.cities.length,
    'both single-city targets and all city reports are visible to the adviser');
  for (const targetId of targetIds) {
    assert.equal(getLiubiao196ProposalPreview(twoTargets, targetId, 'alliance').available, true);
  }
  const smallestTargetAdvice = recommendationFor(twoTargets, 'kuai-yue');
  assert.equal(smallestTargetAdvice.actionId, 'A-DIP-001');
  assert.equal(smallestTargetAdvice.command?.type, 'propose-diplomacy');
  const smallestTargetCommand = smallestTargetAdvice.command;
  if (smallestTargetCommand?.type !== 'propose-diplomacy') throw new Error('expected a diplomacy proposal');
  assert.equal(smallestTargetCommand.toFactionId, targetIds[0],
    'among multiple legal proposals, public advice selects the minimum target faction ID');
  assert.equal(smallestTargetCommand.action, 'alliance');
  assert.doesNotThrow(() => applyLiubiao196Command(twoTargets, smallestTargetCommand));

  const before = serializeLiubiao196State(base);
  const recommendation = recommendationFor(base, 'kuai-yue');
  assert.equal(recommendation.actionId, 'A-DIP-001');
  assert.equal(recommendation.command?.type, 'propose-diplomacy');
  if (recommendation.command?.type !== 'propose-diplomacy') throw new Error('expected a proposal command');
  assert.equal(recommendation.command.action, 'alliance');
  assert.equal(getLiubiao196ProposalPreview(base, recommendation.command.toFactionId, recommendation.command.action).available, true);
  assert.match(recommendation.rationale, /\[状态: 推断\]/);
  assert.equal(serializeLiubiao196State(base), before);

  const visibleCityIds = new Set(getLiubiao196VisibleCityIds(base, 'liu-biao'));
  const visibleTargetIds = [...new Set(base.cities.filter((city) =>
    visibleCityIds.has(city.id) && city.ownerFactionId !== 'liu-biao').map((city) => city.ownerFactionId))];
  const truceBase: Liubiao196State = {
    ...base,
    factions: base.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 0 } } : item),
    treaties: visibleTargetIds.flatMap((targetFactionId) => (['alliance', 'marriage', 'peace'] as const).map((kind) => ({
      id: `c05-${targetFactionId}-${kind}`, fromFactionId: 'liu-biao', toFactionId: targetFactionId, kind, formedDate: base.date
    })))
  };
  const truce = recommendationFor(truceBase, 'kuai-yue');
  assert.equal(truce.actionId, 'A-DIP-004');
  assert.equal(truce.command?.type, 'propose-diplomacy');
  if (truce.command?.type !== 'propose-diplomacy') throw new Error('expected a truce proposal command');
  assert.equal(truce.command.action, 'truce');
  assert.equal(getLiubiao196ProposalPreview(truceBase, truce.command.toFactionId, 'truce').available, true);
  assert.doesNotThrow(() => applyLiubiao196Command(truceBase, truce.command!));

  const submissionFixture: Liubiao196State = {
    ...twoTargets,
    factions: twoTargets.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 0 } } : item),
    treaties: targetIds.flatMap((targetId) => (['alliance', 'marriage', 'peace'] as const).map((kind) => ({
      id: `c05-${targetId}-${kind}`, fromFactionId: 'liu-biao', toFactionId: targetId, kind, formedDate: twoTargets.date
    }))),
    truces: targetIds.map((targetId) => s09TruceRecord(twoTargets, 'liu-biao', targetId))
  };
  assert.equal(getLiubiao196ProposalPreview(submissionFixture, 'cao-cao', 'submission').available, true);
  const submission = recommendationFor(submissionFixture, 'kuai-yue');
  assert.equal(submission.actionId, 'A-DIP-005');
  assert.deepEqual(submission.command, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: targetIds[0], action: 'submission'
  });
  assert.doesNotThrow(() => applyLiubiao196Command(submissionFixture, submission.command!));
});

test('21.19 TC-1 正常路径当前可见观测：顾问建议 risk low 且 observedDate 为当日', () => {
  const state = clerkAdviserState();
  const recommendation = recommendationFor(state, 'kuai-yue');
  assert.equal(recommendation.actionId, 'A-ECO-001');
  assert.equal(recommendation.command?.type, 'recruit');
  assert.equal(recommendation.risk, 'low');
  assert.deepEqual(recommendation.observedDate, state.date);
  assert.doesNotMatch(recommendation.rationale, /过期依据|情报不足|兜底/);
});

test('21.19 TC-2 顾问查询只读且确定性：状态、RNG、日期、报告与日志逐项不变', () => {
  const state = clerkAdviserState();
  const before = serializeLiubiao196State(state);
  const reportsBefore = state.intelligenceReports.map((report) => ({ ...report }));
  const dateBefore = { ...state.date };
  const rngBefore = state.rngState;
  const logBefore = [...state.log];
  const notificationsBefore = state.notifications;
  const first = getLiubiao196AdviserRecommendations(state, 'liu-biao');
  const second = getLiubiao196AdviserRecommendations(state, 'liu-biao');
  assert.deepEqual(first, second);
  assert.equal(serializeLiubiao196State(state), before);
  assert.deepEqual(state.intelligenceReports, reportsBefore);
  assert.deepEqual(state.date, dateBefore);
  assert.equal(state.rngState, rngBefore);
  assert.deepEqual(state.log, logBefore);
  assert.deepEqual(state.notifications, notificationsBefore);
});

test('21.19 TC-3 合成夹具：最旧观测 30 日 low、31 日 medium 且含过期依据', () => {
  const base = clerkAdviserState();
  const at30 = withReportAge(base, 'jiangling', 30);
  const rec30 = recommendationFor(at30, 'kuai-yue');
  assert.equal(rec30.risk, 'low');
  assert.deepEqual(rec30.observedDate, shiftDateBack(base.date, 30));
  assert.doesNotMatch(rec30.rationale, /过期依据/);

  const at31 = withReportAge(base, 'jiangling', 31);
  const rec31 = recommendationFor(at31, 'kuai-yue');
  assert.equal(rec31.risk, 'medium');
  assert.deepEqual(rec31.observedDate, shiftDateBack(base.date, 31));
  assert.match(rec31.rationale, /过期依据/);
  assert.match(rec31.rationale, /江陵/);
  assert.match(rec31.rationale, /31 日/);
});

test('21.19 TC-4 合成夹具：最旧观测 90 日 medium、91 日 high 且含过期依据', () => {
  const base = clerkAdviserState();
  const at90 = withReportAge(base, 'jiangling', 90);
  const rec90 = recommendationFor(at90, 'kuai-yue');
  assert.equal(rec90.risk, 'medium');
  assert.deepEqual(rec90.observedDate, shiftDateBack(base.date, 90));
  assert.match(rec90.rationale, /过期依据/);

  const at91 = withReportAge(base, 'jiangling', 91);
  const rec91 = recommendationFor(at91, 'kuai-yue');
  assert.equal(rec91.risk, 'high');
  assert.deepEqual(rec91.observedDate, shiftDateBack(base.date, 91));
  assert.match(rec91.rationale, /过期依据/);
  assert.match(rec91.rationale, /江陵/);
  assert.match(rec91.rationale, /91 日/);
});

test('21.19 TC-5 合成夹具：军事建议多观测取最旧（出发城 10 日、目标城 40 日），不取最新也不取平均', () => {
  const base = militaryAdviserState();
  // 主将与出发城同驻，故其 5~10 日观测与出发城报告合并为同一条；
  // 本用例以出发城 10 日、目标城 40 日验证「取最旧、不取最新也不取平均」。
  let stale = withReportAge(base, 'xiangyang', 10);
  stale = withReportAge(stale, 'jiangxia', 40);
  const recommendation = recommendationFor(stale, 'cai-mao');
  assert.equal(recommendation.actionId, 'A-MIL-001');
  assert.equal(recommendation.command?.type, 'launch-campaign');
  assert.deepEqual(recommendation.observedDate, shiftDateBack(base.date, 40));
  assert.notDeepEqual(recommendation.observedDate, shiftDateBack(base.date, 10));
  assert.equal(recommendation.risk, 'medium');
  assert.match(recommendation.rationale, /过期依据/);
  assert.match(recommendation.rationale, /江夏/);
  assert.match(recommendation.rationale, /40 日/);
});

test('21.19 TC-6 合成夹具：治理路径 45 日观测取最旧，候选与命令保持现状', () => {
  const base = clerkAdviserState();
  const fresh = recommendationFor(base, 'kuai-yue');
  const stale = recommendationFor(withReportAge(base, 'jiangling', 45), 'kuai-yue');
  assert.equal(stale.actionId, 'A-ECO-001');
  assert.deepEqual(stale.command, fresh.command);
  assert.equal(stale.risk, 'medium');
  assert.deepEqual(stale.observedDate, shiftDateBack(base.date, 45));
  assert.match(stale.rationale, /过期依据/);
  assert.match(stale.rationale, /江陵/);
});

test('21.19 TC-7 合成夹具：外交路径目标势力可见城市 60 日观测归因', () => {
  const base = applyLiubiao196Command(createLiubiao196State(9), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'chief-of-staff'
  });
  const recommendation = recommendationFor(withReportAge(base, 'xuchang', 60), 'kuai-yue');
  assert.equal(recommendation.actionId, 'A-DIP-001');
  assert.equal(recommendation.command?.type, 'propose-diplomacy');
  assert.equal(recommendation.risk, 'medium');
  assert.deepEqual(recommendation.observedDate, shiftDateBack(base.date, 60));
  assert.match(recommendation.rationale, /过期依据/);
  assert.match(recommendation.rationale, /许昌/);
});

test('21.19 TC-8 情报不足沿用 high、无候选兜底日期不冒充观测来源', () => {
  const initial = clerkAdviserState();
  const appointedMilitary = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'strategist'
  });
  const withMilitaryAdviser: Liubiao196State = {
    ...appointedMilitary,
    factions: appointedMilitary.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } } : faction),
    cities: appointedMilitary.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city)
  };
  const militaryAdvice = recommendationFor(withMilitaryAdviser, 'cai-mao');
  assert.equal(militaryAdvice.actionId, null);
  assert.equal(militaryAdvice.command, null);
  assert.equal(militaryAdvice.risk, 'high');
  assert.deepEqual(militaryAdvice.observedDate, withMilitaryAdviser.date);
  assert.match(militaryAdvice.rationale, /情报不足/);
  assert.match(militaryAdvice.rationale, /兜底/);

  // 合成夹具：治理领域无候选且非情报不足时，日期兜底但不泛化判 high。
  const rulerId = initial.rulerPersonId!;
  const noCandidate: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } } : faction),
    cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, welfare: liubiao196CivicParams.minWelfare } : city),
    persons: initial.persons.map((person) => person.factionId === 'liu-biao' && person.id !== rulerId && person.office === 'none'
      ? { ...person, office: 'general' as const } : person)
  };
  const emptyAdvice = recommendationFor(noCandidate, 'kuai-yue');
  assert.equal(emptyAdvice.actionId, null);
  assert.equal(emptyAdvice.risk, 'low');
  assert.deepEqual(emptyAdvice.observedDate, noCandidate.date);
  assert.match(emptyAdvice.rationale, /兜底/);
  assert.doesNotMatch(emptyAdvice.rationale, /情报不足/);
});

test('21.19 TC-9 合成夹具：时效高低不改变候选、命令、资格、权限与玩法数值', () => {
  const base = militaryAdviserState();
  const fresh = recommendationFor(base, 'cai-mao');
  const staleState = withReportAge(base, 'jiangxia', 40);
  const stale = recommendationFor(staleState, 'cai-mao');
  assert.equal(stale.adviserPersonId, fresh.adviserPersonId);
  assert.equal(stale.office, fresh.office);
  assert.equal(stale.actionId, fresh.actionId);
  assert.deepEqual(stale.command, fresh.command);
  assert.ok(stale.rationale.startsWith(fresh.rationale));
  assert.equal(fresh.risk, 'low');
  assert.equal(stale.risk, 'medium');
  assert.equal(staleState.rngState, base.rngState);
  assert.deepEqual(staleState.date, base.date);
});

test('21.19 TC-10 不可见城市的隐藏数值不被顾问时效归因读取', () => {
  const base = withReportAge(militaryAdviserState(), 'jiangxia', 40);
  const hidden = {
    ...base,
    cities: base.cities.map((city) => city.id === 'chengdu'
      ? { ...city, population: 987654, fixedGarrison: 765432, fort: 99 } : city)
  };
  const expected = recommendationFor(base, 'cai-mao');
  const actual = recommendationFor(hidden, 'cai-mao');
  assert.deepEqual(actual, expected);
  assert.doesNotMatch(actual.rationale, /成都|987654|765432/);
});

// ===== v22 -> v23 数据契约基础设施（字段/迁移/加载校验/往返） =====
// 仅验证持久化基础设施；俘虏判定、撤离、身份权限与六类提议等玩法仍待后续切片。
function legacySaveFromCurrent(version: number, stripCaptive: boolean): any {
  const raw: any = JSON.parse(serializeLiubiao196State(createLiubiao196State(196)));
  raw.version = version;
  if (stripCaptive) for (const person of raw.persons) delete person.captive;
  return raw;
}

test('v25 migration TC-1 v22 and earlier saves retain data and person order while reaching current version', () => {
  const base = createLiubiao196State(196);
  for (const version of [22, 21, 4]) {
    const legacy = legacySaveFromCurrent(version, true);
    const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
    assert.equal(migrated.version, 29);
    assert.equal(migrated.persons.every((person) => person.captive === null), true);
    assert.deepEqual(migrated.persons.map((person) => person.id), base.persons.map((person) => person.id));
    // v22/v21 与当前数据只差新字段，迁移结果与新局深度一致（不推断旧身份、不补其它字段）。
    if (version === 22 || version === 21) assert.deepEqual(migrated, base);
    // 更早版本逐级迁移后同样保留核心数据与顺序。
    assert.equal(migrated.rngState, base.rngState);
    assert.deepEqual(migrated.date, base.date);
    assert.deepEqual(migrated.log, base.log);
    assert.deepEqual(migrated.notifications, base.notifications);
    assert.deepEqual(migrated.factions.map((faction) => faction.resources), base.factions.map((faction) => faction.resources));
  }
});

test('v25 native-save TC-2 round trip is exact; legal factionId:null with office:none loads and round-trips', () => {
  const base = createLiubiao196State(196);
  assert.equal(base.version, 29);
  const roundTrip = deserializeLiubiao196State(serializeLiubiao196State(base));
  assert.deepEqual(roundTrip, base);
  const wanderer: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'kuai-yue' ? { ...person, factionId: null, office: 'none' } : person)
  };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(wanderer));
  assert.deepEqual(restored, wanderer);
  assert.equal(restored.persons.find((person) => person.id === 'kuai-yue')!.factionId, null);
  assert.equal(restored.persons.find((person) => person.id === 'kuai-yue')!.captive, null);
});

test('v23 基础设施 TC-3 v23 缺 captive 整档拒绝且当前状态不变', () => {
  const base = createLiubiao196State(196);
  const before = serializeLiubiao196State(base);
  const broken: any = JSON.parse(before);
  delete broken.persons[0].captive;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(broken)), /invalid state data/);
  assert.equal(serializeLiubiao196State(base), before);
});

test('v23 基础设施 TC-4 非法 captive 引用/日期/未来日期/驻地不一致整档拒绝', () => {
  const base = createLiubiao196State(196);
  const withCaptive = (patch: (captive: any, person: any) => void): string => {
    const raw: any = JSON.parse(serializeLiubiao196State(base));
    const person = raw.persons.find((entry: any) => entry.id === 'cai-mao');
    person.captive = { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: { year: 195, month: 12, day: 1 } };
    patch(person.captive, person);
    return JSON.stringify(raw);
  };
  // 合法 captive 基线须可加载并原样往返。
  const legal = withCaptive(() => {});
  assert.deepEqual(deserializeLiubiao196State(legal), JSON.parse(legal));
  assert.throws(() => deserializeLiubiao196State(withCaptive((captive) => { captive.byFactionId = 'no-such-faction'; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(withCaptive((captive) => { captive.cityId = 'no-such-city'; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(withCaptive((captive) => { captive.sinceDate = { year: 195, month: 2, day: 30 }; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(withCaptive((captive) => { captive.sinceDate = { year: 197, month: 1, day: 1 }; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(withCaptive((captive) => { captive.cityId = 'jiangling'; })), /invalid state data/);
});

test('v23 基础设施 TC-5 非法非空 factionId 与 factionId:null 身兼官职/君主/在途/出征引用整档拒绝', () => {
  const base = createLiubiao196State(196);
  const mutate = (patch: (raw: any) => void): string => {
    const raw: any = JSON.parse(serializeLiubiao196State(base));
    patch(raw);
    return JSON.stringify(raw);
  };
  const personById = (raw: any, id: string): any => raw.persons.find((entry: any) => entry.id === id);
  assert.throws(() => deserializeLiubiao196State(mutate((raw) => {
    personById(raw, 'cai-mao').factionId = 'no-such-faction';
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((raw) => {
    const person = personById(raw, 'cai-mao'); person.factionId = null; person.office = 'general';
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((raw) => {
    personById(raw, 'liu-biao').factionId = null; // 势力君主
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((raw) => {
    personById(raw, 'cai-mao').factionId = null;
    raw.personTransfers = [{ id: 'legacy-transfer', factionId: 'liu-biao', personId: 'cai-mao', fromCityId: 'xiangyang', targetCityId: 'xinye', route: ['xiangyang', 'xinye'], remainingDays: 1 }];
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((raw) => {
    personById(raw, 'cai-mao').factionId = null;
    raw.campaigns = [{ id: 'legacy-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'cai-mao', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 2, trainingAtLaunch: 50 }];
  })), /invalid state data/);
});

test('v23 基础设施 TC-6 迁移/加载不改 RNG/日期/日志/通知/情报/资源，既有消费命令结果不变', () => {
  const base = createLiubiao196State(196);
  const legacy = legacySaveFromCurrent(22, true);
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(migrated.rngState, base.rngState);
  assert.deepEqual(migrated.date, base.date);
  assert.deepEqual(migrated.log, base.log);
  assert.deepEqual(migrated.notifications, base.notifications);
  assert.deepEqual(migrated.intelligenceReports, base.intelligenceReports);
  assert.deepEqual(migrated.factions.map((faction) => faction.resources), base.factions.map((faction) => faction.resources));
  assert.deepEqual(migrated.proposals, base.proposals);
  assert.deepEqual(migrated.treaties, base.treaties);

  const commands: Liubiao196Command[] = [
    { type: 'advance-day' },
    { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' },
    { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance' },
    { type: 'advance-day' }
  ];
  let fromLegacy = migrated;
  let fromNative = base;
  for (const command of commands) {
    fromLegacy = applyLiubiao196Command(fromLegacy, command);
    fromNative = applyLiubiao196Command(fromNative, command);
  }
  assert.deepEqual(fromLegacy, fromNative);
  assert.deepEqual(getLiubiao196AdviserRecommendations(fromLegacy, 'liu-biao'), getLiubiao196AdviserRecommendations(fromNative, 'liu-biao'));
});

// ===== Gap 21.06 §5.3 被俘判定 + 释放 + 30 日届满（spec/captive-detention-21-06.md，TC-1 ~ TC-17）=====
// 真实运行链：applyLiubiao196Command(advance-day) → resolveCampaigns 的 ===0 分支 / advanceDay 的届满扫描。
type CaptiveCampaign = Liubiao196State['campaigns'][number];

function makeCaptiveState(options: {
  seed?: number;
  date?: Liubiao196Date;
  targetCityId?: string;
  defenderFactionId?: string;
  attackerFactionId?: string;
  defenderCityIds?: readonly string[];
  defenders?: readonly { id: string; office?: Liubiao196Office }[];
  troops?: number;
  fromCityId?: string;
  commanderId?: string;
  deputyId?: string | null;
} = {}): Liubiao196State {
  const initial = createLiubiao196State(options.seed ?? 196);
  const targetId = options.targetCityId ?? 'wancheng';
  const defenderId = options.defenderFactionId ?? 'zhang-xiu';
  const attackerId = options.attackerFactionId ?? 'liu-biao';
  const extraCities = new Set(options.defenderCityIds ?? []);
  const defenders = options.defenders ?? [
    { id: 'zhang-xiu', office: 'administrator' as const }, { id: 'jia-xu' }, { id: 'hu-che-er' }
  ];
  const officeById = new Map(defenders.map((item) => [item.id, item.office ?? 'none'] as const));
  const campaign: CaptiveCampaign = {
    id: 'captive-campaign', factionId: attackerId,
    fromCityId: options.fromCityId ?? 'xiangyang', targetCityId: targetId,
    commanderId: options.commanderId ?? 'liu-biao', deputyId: options.deputyId === undefined ? 'cai-mao' : options.deputyId,
    infantry: options.troops ?? 1000, cavalry: 0, navy: 0, food: options.troops ?? 1000,
    remainingDays: 1, trainingAtLaunch: 50
  };
  return {
    ...initial,
    date: options.date ?? { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    cities: initial.cities.map((city) => {
      if (city.id === targetId) return {
        ...city, ownerFactionId: defenderId, fixedGarrison: 0, movableGarrison: garrison(0), fort: 0, training: 50
      };
      return extraCities.has(city.id) ? { ...city, ownerFactionId: defenderId } : city;
    }),
    persons: initial.persons.map((person) => officeById.has(person.id)
      ? { ...person, factionId: defenderId, cityId: targetId, office: officeById.get(person.id)! }
      : person),
    factions: initial.factions.map((faction) => faction.id === defenderId ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
}

function withCaptive(state: Liubiao196State, personId: string, sinceDate: Liubiao196Date, byFactionId = 'liu-biao'): Liubiao196State {
  const target = personOf(state, personId);
  return {
    ...state,
    campaigns: [],
    persons: state.persons.map((person) => person.id === personId
      ? { ...person, captive: { byFactionId, cityId: person.cityId, sinceDate } }
      : person)
  };
}

function captiveLogs(state: Liubiao196State): string[] {
  return state.log.filter((entry) => entry.includes('被俘获于') || entry.includes('自动释放'));
}

test('被俘 TC-1 用例15：守军合计0 时太守被俘、另2人撤离，字段精确（AC-1/2/3、B1）', () => {
  const state = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const captive = personOf(resolved, 'zhang-xiu');
  assert.deepEqual(captive.captive, { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 } });
  assert.equal(captive.factionId, 'zhang-xiu');
  assert.equal(captive.office, 'none');
  assert.equal(captive.cityId, 'wancheng');
  assert.equal(captive.status, 'alive');
  assert.equal(resolved.persons.filter((person) => person.captive !== null).length, 1);
  for (const id of ['jia-xu', 'hu-che-er']) {
    const evacuee = personOf(resolved, id);
    assert.equal(evacuee.cityId, 'xinye');
    assert.equal(evacuee.captive, null);
    assert.equal(evacuee.factionId, 'zhang-xiu');
  }
  assert.equal(resolved.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'liu-biao');
});

test('被俘 TC-2 无太守时取人物ID字典序最小者，其余撤离（AC-1、B3/B4）', () => {
  const state = makeCaptiveState({
    defenderCityIds: ['xinye'],
    defenders: [{ id: 'zhang-xiu' }, { id: 'jia-xu' }, { id: 'hu-che-er' }]
  });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(personOf(resolved, 'hu-che-er').captive, {
    byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 }
  });
  assert.equal(personOf(resolved, 'zhang-xiu').captive, null);
  assert.equal(personOf(resolved, 'jia-xu').captive, null);
  assert.equal(resolved.persons.filter((person) => person.captive !== null).length, 1);
});

test('被俘 TC-3 被俘字段写入精确、其余人物字段逐项不变、v23 存档往返（AC-3、B5/B15）', () => {
  const state = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const before = snapshotPerson(personOf(state, 'zhang-xiu'));
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const after = personOf(resolved, 'zhang-xiu');
  assert.deepEqual(after.captive, { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 } });
  assert.deepEqual(snapshotPerson(after), { ...before, office: 'none', captive: after.captive });
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored, resolved);
});

test('被俘 TC-4 其余撤离不重复写被俘者、结果与人物遍历顺序无关（AC-2、B1）', () => {
  const state = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'zhang-xiu').cityId, 'wancheng');
  assert.equal(evacuationLogs(resolved).some((entry) => entry.includes('张绣')), false);
  assert.equal(evacuationLogs(resolved).length, 2);
  const shuffled: Liubiao196State = { ...state, persons: [...state.persons].reverse() };
  const shuffledResolved = applyLiubiao196Command(shuffled, { type: 'advance-day' });
  // 结果（谁被俘、谁撤离到哪）与人物处理顺序无关；日志按人追加，仅顺序不同，故比较集合。
  assert.deepEqual(personOf(shuffledResolved, 'zhang-xiu').captive, personOf(resolved, 'zhang-xiu').captive);
  for (const id of ['jia-xu', 'hu-che-er']) {
    assert.equal(personOf(shuffledResolved, id).cityId, personOf(resolved, id).cityId);
  }
  assert.deepEqual([...evacuationLogs(shuffledResolved)].sort(), [...evacuationLogs(resolved)].sort());
});

test('被俘 TC-5 守军合计>0 回归隔离：G9 撤离生效、无人被俘（AC-1、B2）', () => {
  const state = makeEvacuationState({ defenderCityIds: ['xinye'] });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(deathReport(resolved)!.won, true);
  assert.equal(resolved.persons.every((person) => person.captive === null), true);
  assert.equal(captiveLogs(resolved).some((entry) => entry.includes('俘获')), false);
  assert.equal(evacuationLogs(resolved).length, 3);
});

test('被俘 TC-6 最小 guard：顾问/太守/任命候选排除被俘者、不越界改造其他消费者（AC-4、B6）', () => {
  const base = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const captured = applyLiubiao196Command(base, { type: 'advance-day' });
  // 构造一个被俘后仍属玩家势力、office='none' 的可任命人物（挂回到玩家势力城），验证可达选择点排除。
  const substitute: Liubiao196State = {
    ...captured,
    cities: captured.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'liu-biao' } : city),
    persons: captured.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, factionId: 'liu-biao', cityId: 'xiangyang' }
      : person)
  };
  assert.equal(personOf(substitute, 'zhang-xiu').captive !== null, true);
  const recommendations = getLiubiao196AdviserRecommendations(substitute, 'liu-biao');
  assert.equal(recommendations.some((rec) => rec.adviserPersonId === 'zhang-xiu'), false);
  assert.equal(recommendations.some((rec) => rec.command?.type === 'appoint' && rec.command.personId === 'zhang-xiu'), false);
  assert.throws(
    () => applyLiubiao196Command(substitute, { type: 'appoint', factionId: 'liu-biao', personId: 'zhang-xiu', cityId: 'xiangyang', office: 'administrator' }),
    /captive/
  );
  // 非被俘人物仍可被任命，证明只做最小 guard、未全量阻断消费者。
  const appointed = applyLiubiao196Command(substitute, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'administrator'
  });
  assert.equal(personOf(appointed, 'kuai-yue').office, 'administrator');
});

test('被俘 TC-7 届满释放：清 captive、保持原势力、迁回§5.2目的地、office 保持 none（AC-5、B7/U9）', () => {
  const base = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const state: Liubiao196State = {
    ...withCaptive(base, 'jia-xu', { year: 196, month: 1, day: 1 }),
    date: { year: 196, month: 1, day: 30 }
  };
  const resourcesBefore = state.factions.map((faction) => faction.resources);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const released = personOf(resolved, 'jia-xu');
  assert.deepEqual(released.captive, null);
  assert.equal(released.factionId, 'zhang-xiu');
  assert.equal(released.cityId, 'xinye');
  assert.equal(released.office, 'none');
  assert.deepEqual(resolved.factions.map((faction) => faction.resources), resourcesBefore);
  assert.ok(captiveLogs(resolved).some((entry) => entry.includes('贾诩自动释放')));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('被俘 TC-8 释放无城/不可达：转浪人留俘获城、忠诚好感不变、通过 v23（AC-5、B8）', () => {
  const base = makeCaptiveState();
  const state: Liubiao196State = {
    ...withCaptive(base, 'jia-xu', { year: 196, month: 1, day: 1 }),
    date: { year: 196, month: 1, day: 30 }
  };
  const before = personOf(state, 'jia-xu');
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const released = personOf(resolved, 'jia-xu');
  assert.deepEqual(released.captive, null);
  assert.equal(released.factionId, null);
  assert.equal(released.office, 'none');
  assert.equal(released.cityId, 'wancheng');
  assert.equal(released.loyalty, before.loyalty);
  assert.ok(captiveLogs(resolved).some((entry) => entry.includes('无可达目的地')));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('被俘 TC-9 届满 29/30/31 日边界：按 addDays(since,30) 序数当天释放、此前不释放（AC-6、B9）', () => {
  // U5/FR-6：届满日 = addDays(196-01-01, 30) = 196-01-31（规格 TC-9 示例把 01-30 写作第 30 日属笔误，按权威 addDays 口径）。
  let state: Liubiao196State = {
    ...withCaptive(makeCaptiveState(), 'jia-xu', { year: 196, month: 1, day: 1 }),
    date: { year: 196, month: 1, day: 28 }
  };
  state = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(state.date, { year: 196, month: 1, day: 29 });
  assert.equal(personOf(state, 'jia-xu').captive !== null, true);
  state = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(state.date, { year: 196, month: 1, day: 30 });
  assert.equal(personOf(state, 'jia-xu').captive !== null, true);
  state = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(state.date, { year: 196, month: 1, day: 31 });
  assert.equal(personOf(state, 'jia-xu').captive, null);
  const logCount = captiveLogs(state).filter((entry) => entry.includes('贾诩自动释放')).length;
  state = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(captiveLogs(state).filter((entry) => entry.includes('贾诩自动释放')).length, logCount);
});

test('被俘 TC-9 越档补释放：加载已越过届满日的存档时在下一日步开头按当前日期补释放（AC-6、U5）', () => {
  // sinceDate=196-01-01 的届满日为 196-01-31；此处状态日期已越过届满日（196-02-10），
  // 下一次 advance-day 必须在推进日期前扫描补释放，以当前状态日期为释放日，不回溯历史、不改加载校验。
  const base = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const state: Liubiao196State = {
    ...withCaptive(base, 'jia-xu', { year: 196, month: 1, day: 1 }),
    // 直接把日期跳到越过届满日（不逐日推进），需清空带日期计时器的提议以保持合成夹具满足 v23 校验。
    date: { year: 196, month: 2, day: 10 },
    proposals: []
  };
  const oldCaptive = personOf(state, 'jia-xu').captive;
  assert.deepEqual(oldCaptive, { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 1 } });
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(resolved.date, { year: 196, month: 2, day: 11 });
  assert.equal(personOf(resolved, 'jia-xu').captive, null);
  assert.equal(personOf(resolved, 'jia-xu').cityId, 'xinye');
  assert.ok(captiveLogs(resolved).some((entry) => entry.includes('贾诩自动释放')));
  // 本用例为跳日期的合成夹具（故意越过届满日），不在此断言存档往返；
  // 被俘/释放结果的 v23 往返由 TC-3/TC-7/TC-8/TC-15/TC-16 在合法日期夹具上覆盖。
});

test('被俘 TC-10 跨月跨年与闰年届满用 addDays/dateOrdinal（AC-6、B10）', () => {
  const crossYear: Liubiao196State = {
    ...withCaptive(makeCaptiveState(), 'jia-xu', { year: 196, month: 12, day: 20 }),
    date: { year: 197, month: 1, day: 18 }
  };
  const afterYear = applyLiubiao196Command(crossYear, { type: 'advance-day' });
  assert.deepEqual(afterYear.date, { year: 197, month: 1, day: 19 });
  assert.equal(personOf(afterYear, 'jia-xu').captive, null);
  assert.equal(captiveLogs(afterYear).some((entry) => entry.includes('196-12-50') || entry.includes('12-50')), false);

  const leap: Liubiao196State = {
    ...withCaptive(makeCaptiveState(), 'jia-xu', { year: 196, month: 2, day: 1 }),
    date: { year: 196, month: 3, day: 1 }
  };
  const afterLeap = applyLiubiao196Command(leap, { type: 'advance-day' });
  assert.deepEqual(afterLeap.date, { year: 196, month: 3, day: 2 });
  assert.equal(personOf(afterLeap, 'jia-xu').captive, null);
});

test('被俘 TC-11 当日新俘不误放：战斗当日写入 captive 且同一步届满检查不释放（AC-6、B11）', () => {
  const state = makeCaptiveState();
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(personOf(resolved, 'zhang-xiu').captive, {
    byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 31 }
  });
  const acked = applyLiubiao196Command(resolved, {
    type: 'acknowledge-notification', notificationId: resolved.notifications.find((n) => n.pause)!.id
  });
  const next = applyLiubiao196Command(acked, { type: 'advance-day' });
  assert.equal(personOf(next, 'zhang-xiu').captive !== null, true);
});

test('被俘 TC-12 NPC 俘玩家届满走专门分叉（不再保持态）、NPC 俘 NPC 仍一般释放（AC-5/7、B20/U6）', () => {
  // 21.06 专门分支已替代本用例原断言的「玩家届满保持态」：玩家不再一般释放、也不再保持被俘，
  // 而是按原势力 gold 与 charisma×10 门槛进入 G11 索赎或 G17 处斩核心（见本文件专门分支用例）。
  const since = { year: 196, month: 1, day: 1 };
  const base = makeCaptiveState();
  const state: Liubiao196State = {
    ...base,
    date: { year: 196, month: 1, day: 30 },
    persons: base.persons.map((person) => person.id === 'liu-biao' || person.id === 'jia-xu'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: since } }
      : person)
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(resolved, 'liu-biao').captive, null);
  assert.equal(captiveLogs(resolved).some((entry) => entry.includes('刘表自动释放')), false);
  assert.equal(personOf(resolved, 'jia-xu').captive, null);
  assert.ok(resolved.log.some((entry) => entry.includes('索赎') || entry.includes('处斩')));
});

test('被俘 TC-13 玩家俘获当日暂停通知可关闭、无死锁、无新通知 kind（AC-8、B13/U4）', () => {
  const state = makeCaptiveState();
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const notice = resolved.notifications.find((item) => item.kind === 'battle-complete' && item.pause);
  assert.equal(notice !== undefined, true);
  assert.equal(isLiubiao196PlayerNotification(resolved, notice!), true);
  assert.equal(resolved.notifications.length, state.notifications.length + 1);
  assert.deepEqual(applyLiubiao196Command(resolved, { type: 'advance-day' }), resolved);
  const acknowledged = applyLiubiao196Command(resolved, { type: 'acknowledge-notification', notificationId: notice!.id });
  assert.equal(acknowledged.notifications.some((item) => item.id === notice!.id), false);
  const advanced = applyLiubiao196Command(acknowledged, { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 2, day: 1 });
});

test('被俘 TC-14 原子/不变量与确定性：不改资源/守军/人口/城防/动员/date/RNG、不重复消耗 RNG（AC-9、B14/B18）', () => {
  const state = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const before = structuredClone(state);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.deepEqual(resolved.factions.map((faction) => faction.resources), before.factions.map((faction) => faction.resources));
  assert.deepEqual(resolved.date, { year: 196, month: 1, day: 31 });
  for (const id of ['wancheng', 'xinye']) {
    const prior = before.cities.find((city) => city.id === id)!;
    const after = resolved.cities.find((city) => city.id === id)!;
    assert.equal(after.population, prior.population);
    assert.equal(after.land, prior.land);
    assert.equal(after.fort, prior.fort);
    assert.equal(after.mobilizedPopulationPercent, prior.mobilizedPopulationPercent);
  }
  // 对照：把守方人物移出目标城（无被俘/撤离），战斗仍相同；rngState 必须一致。
  const defenderIds = new Set(['zhang-xiu', 'jia-xu', 'hu-che-er']);
  const control: Liubiao196State = {
    ...state,
    persons: state.persons.map((person) => defenderIds.has(person.id) ? { ...person, cityId: 'xinye' } : person)
  };
  const controlResolved = applyLiubiao196Command(control, { type: 'advance-day' });
  assert.equal(resolved.rngState, controlResolved.rngState);
  assert.deepEqual(applyLiubiao196Command(structuredClone(state), { type: 'advance-day' }), resolved);
});

test('被俘 TC-15 存档往返与死亡清理：被俘者死亡时 captive 清 null、零版本变化（AC-10/11、B15/B16）', () => {
  const base = makeBattleDeathState({ troops: 1, target: { fixedGarrison: 500, movableGarrison: garrison(100), fort: 0 } });
  const captive = { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { ...base.date } };
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, captive } : person)
  };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(state));
  assert.deepEqual(personOf(restored, 'liu-biao').captive, captive);
  assert.equal(restored.version, 29);
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const deceased = personOf(resolved, 'liu-biao');
  assert.equal(deceased.status, 'deceased');
  assert.equal(deceased.captive, null);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('被俘 TC-16 君主被俘不触发继承：rulerPersonId 保持指向、身份存活、无新君主通知（AC-9、B17/U7）', () => {
  const state = makeCaptiveState({ defenderCityIds: ['xinye'] });
  const rulerBefore = state.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId;
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const captured = personOf(resolved, 'zhang-xiu');
  assert.equal(rulerBefore, 'zhang-xiu');
  assert.equal(resolved.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, 'zhang-xiu');
  assert.equal(captured.status, 'alive');
  assert.equal(captured.factionId, 'zhang-xiu');
  assert.equal(resolved.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

// ===== 21.06 索赎单一命令（批准规格 spec/ransom-captive-21-06.md，TC-1~TC-14 / B1~B21）=====
type RansomOverrides = {
  captiveId?: string;
  capturerId?: string;
  originalFactionId?: string | null;
  captiveCityId?: string;
  sinceDate?: Liubiao196Date;
  date?: Liubiao196Date;
  payerGold?: number;
  capturerGold?: number;
  playerPersonId?: string;
};
function makeRansomState(options: RansomOverrides = {}): Liubiao196State {
  const base = createLiubiao196State(196);
  const captiveId = options.captiveId ?? 'jia-xu';
  const capturerId = options.capturerId ?? 'liu-biao';
  const originalFactionId = options.originalFactionId === undefined ? 'zhang-xiu' : options.originalFactionId;
  const captiveCityId = options.captiveCityId ?? 'xiangyang';
  return {
    ...base,
    date: options.date ?? { ...base.date },
    playerPersonId: options.playerPersonId ?? 'liu-biao',
    campaigns: [],
    persons: base.persons.map((person) => person.id === captiveId
      ? {
        ...person, factionId: originalFactionId, cityId: captiveCityId, office: 'none' as const,
        captive: { byFactionId: capturerId, cityId: captiveCityId, sinceDate: options.sinceDate ?? { ...base.date } }
      }
      : person),
    factions: base.factions.map((faction) => faction.id === originalFactionId
      ? { ...faction, resources: { ...faction.resources, gold: options.payerGold ?? 1000 } }
      : faction.id === capturerId
        ? { ...faction, resources: { ...faction.resources, gold: options.capturerGold ?? 0 } }
        : faction)
  };
}
const ransomCommand: Liubiao196Command = { type: 'ransom-captive', factionId: 'liu-biao', personId: 'jia-xu' };
function ransomAmountOf(state: Liubiao196State, personId = 'jia-xu') {
  return liubiao196RansomAmount(personOf(state, personId).charisma);
}
function assertUnchangedOnFailure(before: Liubiao196State, command: Liubiao196Command) {
  const snapshot = structuredClone(before);
  assert.throws(() => applyLiubiao196Command(before, command));
  assert.deepEqual(before, snapshot);
}

test('索赎 TC-1 成功资金流、释放字段与其余状态逐项不变（AC-1/2/4、B1）', () => {
  const before = makeRansomState();
  const amount = ransomAmountOf(before);
  assert.equal(amount, 720);
  const after = applyLiubiao196Command(before, ransomCommand);
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, amount);
  assert.equal(after.factions.find((faction) => faction.id === 'zhang-xiu')!.resources.gold, 1000 - amount);
  const freed = personOf(after, 'jia-xu');
  assert.equal(freed.captive, null);
  assert.equal(freed.factionId, 'zhang-xiu');
  assert.equal(freed.cityId, 'wancheng');
  assert.equal(freed.office, 'none');
  assert.deepEqual(snapshotPerson(freed), { ...snapshotPerson(personOf(before, 'jia-xu')), captive: null, cityId: 'wancheng' });
  const newLogs = after.log.slice(before.log.length);
  assert.equal(newLogs.length, 1);
  assert.match(newLogs[0], /索赎/);
  assert.match(newLogs[0], /720/);
  for (const key of Object.keys(before) as (keyof Liubiao196State)[]) {
    if (key === 'factions' || key === 'persons' || key === 'personMemories' || key === 'log') continue;
    assert.deepEqual(after[key], before[key], `state.${key} must stay unchanged`);
  }
  for (const faction of before.factions) {
    const updated = after.factions.find((item) => item.id === faction.id)!;
    assert.equal(updated.resources.food, faction.resources.food);
    if (faction.id === 'liu-biao' || faction.id === 'zhang-xiu') continue;
    assert.deepEqual(updated, faction);
  }
  for (const person of before.persons) {
    if (person.id === 'jia-xu') continue;
    const updated = personOf(after, person.id);
    assert.deepEqual(snapshotPerson(updated), snapshotPerson(person));
    if (person.id !== 'liu-biao') assert.equal(updated.nextMemorySequence, person.nextMemorySequence);
  }
});

test('索赎 TC-2 俘获方为 NPC 时原子拒绝（AC-2、B4）', () => {
  const before = makeRansomState({ capturerId: 'cao-cao' });
  assertUnchangedOnFailure(before, { type: 'ransom-captive', factionId: 'cao-cao', personId: 'jia-xu' });
  assertUnchangedOnFailure(before, ransomCommand);
});

test('索赎 TC-3 非君主、非俘获方势力均原子拒绝（AC-2、B5/B6）', () => {
  const nonRuler = makeRansomState({ playerPersonId: 'cai-mao' });
  assertUnchangedOnFailure(nonRuler, ransomCommand);
  const otherFaction = makeRansomState({ playerPersonId: 'jia-xu', captiveId: 'jia-xu' });
  // 玩家人物属于被俘者原势力，command.factionId 仍为俘获方 → 非俘获方拒绝。
  assertUnchangedOnFailure(otherFaction, ransomCommand);
});

test('索赎 TC-4 无俘虏、人物不存在与非法引用原子拒绝（AC-3、B2/B3/B16/B19）', () => {
  assertUnchangedOnFailure(makeRansomState(), { type: 'ransom-captive', factionId: 'liu-biao', personId: 'wang-kui' });
  const freed = applyLiubiao196Command(makeRansomState(), ransomCommand);
  assertUnchangedOnFailure(freed, ransomCommand);
  assertUnchangedOnFailure(makeRansomState({ sinceDate: { year: 196, month: 2, day: 1 } }), ransomCommand);
  assertUnchangedOnFailure(makeRansomState({ captiveCityId: 'no-such-city' }), ransomCommand);
  assertUnchangedOnFailure(makeRansomState(), { type: 'ransom-captive', factionId: 'cao-cao', personId: 'jia-xu' });
});

test('索赎 TC-5 原势力金币不足整笔拒绝、无负资源（AC-4、B7）', () => {
  const before = makeRansomState({ payerGold: 719 });
  assert.equal(ransomAmountOf(before), 720);
  assertUnchangedOnFailure(before, ransomCommand);
  assert.ok(before.factions.every((faction) => faction.resources.gold >= 0));
  assert.equal(personOf(before, 'jia-xu').captive !== null, true);
});

test('索赎 TC-6 原势力不存在、为 null 或等于俘获方时原子拒绝（AC-3、B8/U8）', () => {
  assertUnchangedOnFailure(makeRansomState({ originalFactionId: 'gone-faction' }), ransomCommand);
  assertUnchangedOnFailure(makeRansomState({ originalFactionId: null }), ransomCommand);
  assertUnchangedOnFailure(makeRansomState({ originalFactionId: 'liu-biao' }), ransomCommand);
});

test('索赎 TC-7 放人同构：目的地可达时与 G10 届满释放逐字段一致（AC-5、B10/B12）', () => {
  const ransomAfter = applyLiubiao196Command(makeRansomState(), ransomCommand);
  const expiredState = makeRansomState({ sinceDate: { year: 195, month: 12, day: 2 } });
  const g10After = applyLiubiao196Command(expiredState, { type: 'advance-day' });
  assert.deepEqual(snapshotPerson(personOf(ransomAfter, 'jia-xu')), snapshotPerson(personOf(g10After, 'jia-xu')));
  assert.equal(personOf(g10After, 'jia-xu').cityId, 'wancheng');
  assert.equal(personOf(ransomAfter, 'jia-xu').office, 'none');
  assert.equal(personOf(ransomAfter, 'jia-xu').captive, null);
});

test('索赎 TC-8 放人同构：无城/不可达转浪人并满足 v23 闭包（AC-5、B11）', () => {
  const base = makeRansomState();
  const noCity: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.ownerFactionId === 'zhang-xiu' ? { ...city, ownerFactionId: 'liu-biao' } : city)
  };
  const after = applyLiubiao196Command(noCity, ransomCommand);
  const freed = personOf(after, 'jia-xu');
  assert.equal(freed.captive, null);
  assert.equal(freed.factionId, null);
  assert.equal(freed.office, 'none');
  assert.equal(freed.cityId, 'xiangyang');
  assert.match(after.log[after.log.length - 1], /转浪人/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('索赎 TC-9 届满竞态与跨月跨年序数判定（AC-6、B9/B20）', () => {
  assertUnchangedOnFailure(makeRansomState({ date: { year: 196, month: 1, day: 31 } }), ransomCommand);
  assertUnchangedOnFailure(makeRansomState({ date: { year: 196, month: 2, day: 1 } }), ransomCommand);
  const crossYearBefore = makeRansomState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 18 } });
  assert.equal(applyLiubiao196Command(crossYearBefore, ransomCommand).persons.find((person) => person.id === 'jia-xu')!.captive, null);
  const crossYearDue = makeRansomState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 19 } });
  assertUnchangedOnFailure(crossYearDue, ransomCommand);
  const beforeAdvance = makeRansomState({ date: { year: 196, month: 1, day: 30 } });
  const advanced = applyLiubiao196Command(beforeAdvance, { type: 'advance-day' });
  assert.equal(personOf(advanced, 'jia-xu').captive, null);
  assertUnchangedOnFailure(advanced, ransomCommand);
});

test('索赎 TC-10 原子/不变量与确定性：成功仅规定差异、失败深度不变、不耗 RNG（AC-7、B13/B17）', () => {
  const before = makeRansomState();
  const first = applyLiubiao196Command(before, ransomCommand);
  const second = applyLiubiao196Command(structuredClone(before), ransomCommand);
  assert.deepEqual(first, second);
  assert.equal(first.rngState, before.rngState);
  assert.equal(first.date, before.date);
  assert.deepEqual(first.cities, before.cities);
  const failed = structuredClone(before);
  assert.throws(() => applyLiubiao196Command(failed, { type: 'ransom-captive', factionId: 'liu-biao', personId: 'no-one' }));
  assert.deepEqual(failed, before);
  assert.deepEqual(serializeLiubiao196State(first), serializeLiubiao196State(second));
});

test('索赎 TC-11 log/记忆/通知边界：一条金额 log、复用 release 记忆、不新增 eventType/通知（AC-8、B21）', () => {
  const before = makeRansomState();
  const after = applyLiubiao196Command(before, ransomCommand);
  const newLogs = after.log.slice(before.log.length);
  assert.equal(newLogs.length, 1);
  assert.match(newLogs[0], /720/);
  const newMemories = after.personMemories.slice(before.personMemories.length);
  assert.ok(newMemories.length > 0);
  assert.equal(newMemories.every((memory) => memory.eventType === 'release'), true);
  assert.equal(new Set(newMemories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.date.day}`)).size, 1);
  assert.equal(after.personMemories.some((memory) => memory.eventType === 'ransom' as never), false);
  assert.deepEqual(after.notifications, before.notifications);
  assert.equal(after.notifications.some((notice) => notice.kind === 'ransom' as never), false);
});

test('索赎 TC-12 存档往返通过 v23、零字段/版本/迁移变化（AC-10、B18）', () => {
  const after = applyLiubiao196Command(makeRansomState(), ransomCommand);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(after));
  assert.deepEqual(restored, after);
  assert.equal(restored.version, 29);
  assert.equal(personOf(restored, 'jia-xu').captive, null);
});

test('索赎 TC-13 单次处置：成功后再次提交按无俘虏拒绝、不二次得金（AC-3、B19）', () => {
  const first = applyLiubiao196Command(makeRansomState(), ransomCommand);
  const goldBefore = first.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold;
  assertUnchangedOnFailure(first, ransomCommand);
  assert.equal(first.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, goldBefore);
  assert.equal(first.log.filter((entry) => entry.includes('索赎')).length, 1);
});

test('索赎 TC-14 与 NPC 俘玩家缴纳赎金（用例 18，×20）严格区分（AC-13、B15）', () => {
  const captiveBase = makeRansomState({ captiveId: 'liu-biao', capturerId: 'cao-cao', originalFactionId: 'liu-biao', payerGold: 1399 });
  const playerCaptive: Liubiao196State = {
    ...captiveBase,
    persons: captiveBase.persons.map((person) => person.id === 'liu-biao' ? { ...person, charisma: 70 } : person)
  };
  const command: Liubiao196Command = { type: 'ransom-captive', factionId: 'cao-cao', personId: 'liu-biao' };
  assertUnchangedOnFailure(playerCaptive, command);
  assert.equal(liubiao196RansomAmount(70), 700);
  assert.equal(playerCaptive.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1399);
  assert.equal(playerCaptive.log.some((entry) => entry.includes('1400')), false);
});

// ===== 21.06 登用单一命令（批准规格 spec/draft-captive-21-06.md，TC-1~TC-17 / B1~B22）=====
type DraftOverrides = {
  captiveId?: string; capturerId?: string; originalFactionId?: string | null; captiveCityId?: string;
  sinceDate?: Liubiao196Date; date?: Liubiao196Date; playerPersonId?: string;
  relation?: Liubiao196PersonRelation | null;
};
const draftCommand: Liubiao196Command = { type: 'draft-captive', factionId: 'liu-biao', personId: 'jia-xu' };
function makeDraftState(options: DraftOverrides = {}): Liubiao196State {
  const base = createLiubiao196State(196);
  const captiveId = options.captiveId ?? 'jia-xu';
  const capturerId = options.capturerId ?? 'liu-biao';
  const originalFactionId = options.originalFactionId === undefined ? 'zhang-xiu' : options.originalFactionId;
  const captiveCityId = options.captiveCityId ?? 'xiangyang';
  return {
    ...base,
    date: options.date ?? { ...base.date },
    playerPersonId: options.playerPersonId ?? 'liu-biao',
    campaigns: [],
    personRelations: options.relation ? [options.relation] : [],
    persons: base.persons.map((person) => person.id === captiveId
      ? { ...person, factionId: originalFactionId, cityId: captiveCityId, office: 'none' as const,
          captive: { byFactionId: capturerId, cityId: captiveCityId, sinceDate: options.sinceDate ?? { ...base.date } } }
      : person)
  };
}
function draftLogs(before: Liubiao196State, after: Liubiao196State): string[] { return after.log.slice(before.log.length); }
function newDraftMemories(before: Liubiao196State, after: Liubiao196State) {
  const beforeIds = new Set(before.personMemories.map((memory) => memory.id));
  return after.personMemories.filter((memory) => !beforeIds.has(memory.id));
}

test('登用 TC-1 成功字段写入、好感 −40、一条 log 与一条 recruitment 记忆（AC-1/2/4/5、B1）', () => {
  const before = makeDraftState({ relation: { fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 } });
  const preview = getLiubiao196DraftPreview(before, 'liu-biao', 'jia-xu');
  assert.equal(preview.available, true);
  assert.equal(preview.originalFactionName, '张绣');
  assert.equal(preview.capturingFactionName, '刘表');
  assert.equal(preview.loyalty, 60);
  assert.equal(preview.favorDelta, -40);
  assert.equal(preview.currentFavor, 50);
  assert.equal(preview.resultFavor, 10);
  assert.equal(preview.trustUnchanged, true);
  const after = applyLiubiao196Command(before, draftCommand);
  const drafted = personOf(after, 'jia-xu');
  assert.equal(drafted.factionId, 'liu-biao');
  assert.equal(drafted.loyalty, 60);
  assert.equal(drafted.office, 'none');
  assert.equal(drafted.cityId, 'xiangyang');
  assert.equal(drafted.captive, null);
  assert.equal(drafted.status, 'alive');
  assert.deepEqual(getLiubiaoPersonRelation(after, 'zhang-xiu', 'liu-biao'), { favor: 10, trust: 70 });
  const logs = draftLogs(before, after);
  assert.equal(logs.length, 1);
  for (const fragment of ['贾诩', '张绣', '刘表', '60', '40']) assert.match(logs[0], new RegExp(fragment));
  const memories = newDraftMemories(before, after);
  assert.ok(memories.length > 0);
  assert.equal(memories.every((memory) => memory.eventType === 'recruitment'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.date.day}`)).size, 1);
  for (const key of Object.keys(before) as (keyof Liubiao196State)[]) {
    if (key === 'persons' || key === 'personRelations' || key === 'personMemories' || key === 'log') continue;
    assert.deepEqual(after[key], before[key], `state.${key} must stay unchanged`);
  }
  for (const person of before.persons) {
    if (person.id === 'jia-xu' || person.id === 'liu-biao') continue;
    assert.deepEqual(personOf(after, person.id), person);
  }
  assert.deepEqual({ ...personOf(after, 'liu-biao'), nextMemorySequence: personOf(before, 'liu-biao').nextMemorySequence }, personOf(before, 'liu-biao'));
  assert.deepEqual(personOf(after, 'jia-xu'), {
    ...personOf(before, 'jia-xu'), factionId: 'liu-biao', loyalty: 60, office: 'none', captive: null,
    nextMemorySequence: personOf(before, 'jia-xu').nextMemorySequence + 1
  });
});

test('登用 TC-2 俘获方为 NPC 时原子拒绝（AC-2、B2）', () => {
  const before = makeDraftState({ capturerId: 'cao-cao' });
  assertUnchangedOnFailure(before, { type: 'draft-captive', factionId: 'cao-cao', personId: 'jia-xu' });
  assertUnchangedOnFailure(before, draftCommand);
});

test('登用 TC-3 非君主、非俘获方势力均原子拒绝（AC-2、B3）', () => {
  assertUnchangedOnFailure(makeDraftState({ playerPersonId: 'cai-mao' }), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ playerPersonId: 'jia-xu' }), draftCommand);
  assertUnchangedOnFailure(makeDraftState(), { type: 'draft-captive', factionId: 'zhang-xiu', personId: 'jia-xu' });
});

test('登用 TC-4 无俘虏、人物不存在与非法引用原子拒绝（AC-3、B5/B7/B17）', () => {
  assertUnchangedOnFailure(makeDraftState(), { type: 'draft-captive', factionId: 'liu-biao', personId: 'wang-kui' });
  assertUnchangedOnFailure(applyLiubiao196Command(makeDraftState(), draftCommand), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ sinceDate: { year: 196, month: 2, day: 1 } }), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ captiveCityId: 'no-such-city' }), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ originalFactionId: null }), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ originalFactionId: 'liu-biao' }), draftCommand);
  assertUnchangedOnFailure(makeDraftState({ originalFactionId: 'gone-faction' }), draftCommand);
});

test('登用 TC-5 单次处置：二次提交按无俘虏拒绝、不二次改好感（AC-7、B6）', () => {
  const first = applyLiubiao196Command(makeDraftState(), draftCommand);
  assertUnchangedOnFailure(first, draftCommand);
  assert.deepEqual(getLiubiaoPersonRelation(first, 'zhang-xiu', 'liu-biao'), { favor: 10, trust: 50 });
  assert.equal(first.log.filter((entry) => entry.includes('登用')).length, 1);
});

test('登用 TC-6 届满当日/之后与跨月跨年序数拒绝（AC-7、B16）', () => {
  assertUnchangedOnFailure(makeDraftState({ date: { year: 196, month: 1, day: 31 } }), draftCommand);
  const beforeDue = makeDraftState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 18 } });
  assert.equal(personOf(applyLiubiao196Command(beforeDue, draftCommand), 'jia-xu').captive, null);
  assertUnchangedOnFailure(makeDraftState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 19 } }), draftCommand);
  const beforeAdvance = makeDraftState({ date: { year: 196, month: 1, day: 30 } });
  const advanced = applyLiubiao196Command(beforeAdvance, { type: 'advance-day' });
  assert.equal(personOf(advanced, 'jia-xu').captive, null);
  assertUnchangedOnFailure(advanced, draftCommand);
});

test('登用 TC-7 驻地保持俘获城、不恢复官职、不复用释放迁城（AC-4、B4）', () => {
  const before = makeDraftState();
  const after = applyLiubiao196Command(before, draftCommand);
  const drafted = personOf(after, 'jia-xu');
  assert.equal(drafted.cityId, 'xiangyang');
  assert.notEqual(drafted.cityId, 'wancheng');
  assert.equal(drafted.factionId, 'liu-biao');
  assert.equal(drafted.office, 'none');
  assert.equal(draftLogs(before, after).some((entry) => /迁往|撤离/.test(entry)), false);
});

test('登用 TC-8 好感 clamp 与 trust 不变、缺省关系从 50 起（AC-5、B8）', () => {
  const clamped = applyLiubiao196Command(makeDraftState({ relation: { fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 20, trust: 90 } }), draftCommand);
  assert.deepEqual(getLiubiaoPersonRelation(clamped, 'zhang-xiu', 'liu-biao'), { favor: 0, trust: 90 });
  const fresh = applyLiubiao196Command(makeDraftState(), draftCommand);
  assert.deepEqual(getLiubiaoPersonRelation(fresh, 'zhang-xiu', 'liu-biao'), { favor: 10, trust: 50 });
  assert.equal(fresh.personRelations.filter((relation) => relation.fromPersonId === 'zhang-xiu' && relation.toPersonId === 'liu-biao').length, 1);
});

test('登用 TC-9 被登用者本人即原君主：原势力君主置 null、跳过 −40、不触发继承（AC-5/6、B9/U3）', () => {
  const command: Liubiao196Command = { type: 'draft-captive', factionId: 'liu-biao', personId: 'zhang-xiu' };
  const before = makeDraftState({ captiveId: 'zhang-xiu' });
  assert.equal(before.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, 'zhang-xiu');
  const after = applyLiubiao196Command(before, command);
  assert.equal(after.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, null);
  assert.equal(personOf(after, 'zhang-xiu').factionId, 'liu-biao');
  assert.equal(personOf(after, 'zhang-xiu').loyalty, 60);
  assert.equal(personOf(after, 'zhang-xiu').captive, null);
  assert.deepEqual(after.personRelations, before.personRelations);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.equal(after.rulerPersonId, before.rulerPersonId);
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.match(draftLogs(before, after)[0], /原君主即被登用者本人/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('登用 TC-10 原势力无君主：跳过 −40 但仍完成字段写入与引用清理（AC-5、B10/U4）', () => {
  const before = makeDraftState();
  const noRuler: Liubiao196State = {
    ...before,
    factions: before.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, rulerPersonId: null } : faction),
    // v23 野望持有者须为其势力君主；原势力无君主时一并移除该持有者的野望，保证夹具合法。
    rulerAmbitions: before.rulerAmbitions.filter((ambition) => ambition.holderPersonId !== 'zhang-xiu')
  };
  const after = applyLiubiao196Command(noRuler, draftCommand);
  assert.equal(personOf(after, 'jia-xu').factionId, 'liu-biao');
  assert.equal(personOf(after, 'jia-xu').loyalty, 60);
  assert.equal(personOf(after, 'jia-xu').captive, null);
  assert.deepEqual(after.personRelations, noRuler.personRelations);
  assert.match(draftLogs(noRuler, after)[0], /原势力无君主/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('登用 TC-11 引用闭包：君主/继承人置 null、通过 v23、无继承（AC-6、B11）', () => {
  const rulerBefore = makeDraftState({ captiveId: 'zhang-xiu' });
  const rulerCommand: Liubiao196Command = { type: 'draft-captive', factionId: 'liu-biao', personId: 'zhang-xiu' };
  const rulerAfter = applyLiubiao196Command(rulerBefore, rulerCommand);
  assert.equal(rulerAfter.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, null);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(rulerAfter)), rulerAfter);
  assert.equal(rulerAfter.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  const base = makeDraftState();
  const heirBefore: Liubiao196State = {
    ...base, factions: base.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, designatedHeirPersonId: 'jia-xu' } : faction)
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(heirBefore)), heirBefore);
  const heirAfter = applyLiubiao196Command(heirBefore, draftCommand);
  assert.equal(heirAfter.factions.find((faction) => faction.id === 'zhang-xiu')!.designatedHeirPersonId, null);
  assert.equal(heirAfter.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, 'zhang-xiu');
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(heirAfter)), heirAfter);
});

test('登用 TC-12 引用闭包：personTransfers/rulerAmbitions 移除、其它项逐项不变（AC-6、B12）', () => {
  const base = makeDraftState();
  const transfer = { id: 'draft-transfer', factionId: 'zhang-xiu', personId: 'jia-xu', fromCityId: 'xiangyang', targetCityId: 'wancheng', route: ['xiangyang', 'wancheng'], remainingDays: 2 };
  const otherTransfer = { id: 'other-transfer', factionId: 'zhang-xiu', personId: 'hu-che-er', fromCityId: 'wancheng', targetCityId: 'xiangyang', route: ['wancheng', 'xiangyang'], remainingDays: 2 };
  const ambition = { holderPersonId: 'jia-xu', id: 'AMB-L-05' as const, title: '试野望', generatedIdentity: 'ruler' as const, generatedDate: base.date, chain: 1, targetRegion: null, targetValue: 300, status: 'active' as const, completedDate: null };
  const withRefs: Liubiao196State = { ...base, personTransfers: [transfer, otherTransfer], rulerAmbitions: [ambition, ...base.rulerAmbitions] };
  const after = applyLiubiao196Command(withRefs, draftCommand);
  assert.deepEqual(after.personTransfers, [otherTransfer]);
  assert.deepEqual(after.rulerAmbitions, base.rulerAmbitions);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('登用 TC-13 在途出征主/副将引用被登用者停止并报告、状态深度不变（AC-6、B13）', () => {
  const base = makeDraftState();
  const campaign = { id: 'draft-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'jia-xu', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 3, trainingAtLaunch: 50 };
  const withCommander: Liubiao196State = { ...base, campaigns: [campaign] };
  const snapshot = structuredClone(withCommander);
  assert.throws(() => applyLiubiao196Command(withCommander, draftCommand), /停止并报告/);
  assert.deepEqual(withCommander, snapshot);
  const withDeputy: Liubiao196State = { ...base, campaigns: [{ ...campaign, id: 'draft-deputy-campaign', commanderId: 'liu-biao', deputyId: 'jia-xu' }] };
  assert.throws(() => applyLiubiao196Command(withDeputy, draftCommand), /停止并报告/);
});

test('登用 TC-14 不改 playerPersonId/顶层 ruler/notifications、旧势力其余引用不变（AC-6、B14）', () => {
  const before = makeDraftState();
  const after = applyLiubiao196Command(before, draftCommand);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.equal(after.rulerPersonId, before.rulerPersonId);
  assert.deepEqual(after.notifications, before.notifications);
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.deepEqual(after.factions.find((faction) => faction.id === 'zhang-xiu'), before.factions.find((faction) => faction.id === 'zhang-xiu'));
});

test('登用 TC-15 原子/不变量与确定性：成功仅规定差异、失败深度不变、不耗 RNG（AC-8、B15/B19）', () => {
  const before = makeDraftState();
  const first = applyLiubiao196Command(before, draftCommand);
  const second = applyLiubiao196Command(structuredClone(before), draftCommand);
  assert.deepEqual(first, second);
  assert.deepEqual(before, makeDraftState());
  assert.equal(first.rngState, before.rngState);
  assert.deepEqual(first.date, before.date);
  for (const city of before.cities) assert.deepEqual(first.cities.find((item) => item.id === city.id), city);
  const snapshot = structuredClone(before);
  assert.throws(() => applyLiubiao196Command(before, { type: 'draft-captive', factionId: 'cao-cao', personId: 'jia-xu' }));
  assert.deepEqual(before, snapshot);
});

test('登用 TC-16 log/记忆/通知边界：一条登用 log、复用 recruitment、不新增 kind/事件类型（AC-9、B18）', () => {
  const before = makeDraftState();
  const after = applyLiubiao196Command(before, draftCommand);
  assert.equal(draftLogs(before, after).length, 1);
  const memories = newDraftMemories(before, after);
  assert.equal(memories.every((memory) => memory.eventType === 'recruitment'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}`)).size, 1);
  assert.deepEqual(after.notifications, before.notifications);
  assert.equal(after.notifications.some((notice) => notice.kind === 'draft' as never), false);
  assert.equal(after.personMemories.some((memory) => memory.eventType === 'draft' as never), false);
});

test('登用 TC-17 存档往返通过 v23、零字段/版本/迁移变化（AC-11、B20）', () => {
  const after = applyLiubiao196Command(makeDraftState(), draftCommand);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(after));
  assert.deepEqual(restored, after);
  assert.equal(restored.version, 29);
  assert.equal(personOf(restored, 'jia-xu').captive, null);
  assert.equal(personOf(restored, 'jia-xu').factionId, 'liu-biao');
});

test('登用 B21 与索赎/处斩/NPC 分支区分：无资金流、无放人/死亡后果（§2.3）', () => {
  const before = makeDraftState();
  const after = applyLiubiao196Command(before, draftCommand);
  for (const faction of before.factions) assert.deepEqual(after.factions.find((item) => item.id === faction.id)!.resources, faction.resources);
  assert.equal(newDraftMemories(before, after).some((memory) => memory.eventType === 'release' || memory.eventType === 'execution'), false);
  assert.equal(personOf(after, 'jia-xu').status, 'alive');
  assert.equal(personOf(after, 'jia-xu').deathDate, null);
  assert.equal(personOf(after, 'jia-xu').cityId, 'xiangyang');
});

// ===== 21.06 处斩单一命令（批准规格 spec/execute-captive-21-06.md，TC-1~TC-18 / B1~B22）=====
type ExecuteOverrides = {
  captiveId?: string; capturerId?: string; originalFactionId?: string | null; captiveCityId?: string;
  sinceDate?: Liubiao196Date; date?: Liubiao196Date; playerPersonId?: string;
  relations?: Liubiao196PersonRelation[];
};
const executeCommand: Liubiao196Command = { type: 'execute-captive', factionId: 'liu-biao', personId: 'jia-xu' };
function makeExecuteState(options: ExecuteOverrides = {}): Liubiao196State {
  const base = createLiubiao196State(196);
  const captiveId = options.captiveId ?? 'jia-xu';
  const capturerId = options.capturerId ?? 'liu-biao';
  const originalFactionId = options.originalFactionId === undefined ? 'zhang-xiu' : options.originalFactionId;
  const captiveCityId = options.captiveCityId ?? 'xiangyang';
  return {
    ...base,
    date: options.date ?? { ...base.date },
    playerPersonId: options.playerPersonId ?? 'liu-biao',
    campaigns: [],
    personRelations: options.relations ? options.relations.map((relation) => ({ ...relation })) : [],
    persons: base.persons.map((person) => person.id === captiveId
      ? { ...person, factionId: originalFactionId, cityId: captiveCityId, office: 'none' as const,
          captive: { byFactionId: capturerId, cityId: captiveCityId, sinceDate: options.sinceDate ?? { ...base.date } } }
      : person)
  };
}
function executeLogs(before: Liubiao196State, after: Liubiao196State): string[] { return after.log.slice(before.log.length); }
function newExecuteMemories(before: Liubiao196State, after: Liubiao196State) {
  const beforeIds = new Set(before.personMemories.map((memory) => memory.id));
  return after.personMemories.filter((memory) => !beforeIds.has(memory.id));
}
function normalizedPerson(state: Liubiao196State, id: string, before: Liubiao196State) {
  return { ...personOf(state, id), nextMemorySequence: personOf(before, id).nextMemorySequence };
}

test('处斩 TC-1 成功：死亡字段、好感 −10 逐对象、一条处斩 log 与一条 execution 记忆（AC-1/2/4/5、B1）', () => {
  const before = makeExecuteState({ relations: [
    { fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 },
    { fromPersonId: 'hu-che-er', toPersonId: 'liu-biao', favor: 5, trust: 60 }
  ] });
  const preview = getLiubiao196ExecutePreview(before, 'liu-biao', 'jia-xu');
  assert.equal(preview.available, true);
  assert.equal(preview.disabledReason, null);
  assert.equal(preview.targetName, '贾诩');
  assert.equal(preview.originalFactionName, '张绣');
  assert.equal(preview.capturingFactionName, '刘表');
  assert.equal(preview.favorDelta, -10);
  assert.equal(preview.affectedCount, 2);
  assert.deepEqual(preview.favorChanges.map((change) => `${change.personName} ${change.currentFavor}→${change.resultFavor}`), ['张绣 50→40', '胡车儿 5→0']);
  const after = applyLiubiao196Command(before, executeCommand);
  const executed = personOf(after, 'jia-xu');
  assert.equal(executed.status, 'deceased');
  assert.deepEqual(executed.deathDate, before.date);
  assert.equal(executed.office, 'none');
  assert.equal(executed.captive, null);
  assert.equal(executed.deathYear, personOf(before, 'jia-xu').deathYear);
  assert.deepEqual(getLiubiaoPersonRelation(after, 'zhang-xiu', 'liu-biao'), { favor: 40, trust: 70 });
  assert.deepEqual(getLiubiaoPersonRelation(after, 'hu-che-er', 'liu-biao'), { favor: 0, trust: 60 });
  const logs = executeLogs(before, after);
  assert.equal(logs.length, 1);
  for (const fragment of ['处斩', '俘虏处斩', '贾诩', '张绣', '刘表', '10']) assert.match(logs[0], new RegExp(fragment));
  const allMemories = newExecuteMemories(before, after);
  const memories = allMemories.filter((memory) => memory.eventType === 'execution');
  assert.ok(memories.length > 0);
  assert.equal(allMemories.every((memory) => memory.importance === 2), true);
  assert.equal(allMemories.some((memory) => memory.eventType === 'death'), true);
  assert.equal(memories.every((memory) => memory.source === 'witnessed' || memory.source === 'visible'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.cityId}|${memory.date.day}`)).size, 1);
  assert.equal(memories.every((memory) => memory.cityId === 'xiangyang'), true);
  for (const key of Object.keys(before) as (keyof Liubiao196State)[]) {
    if (key === 'persons' || key === 'personRelations' || key === 'personMemories' || key === 'log') continue;
    assert.deepEqual(after[key], before[key], `state.${key} must stay unchanged`);
  }
  for (const original of before.persons) {
    if (original.id === 'jia-xu') continue;
    assert.deepEqual(normalizedPerson(after, original.id, before), original);
  }
});

test('处斩 TC-2 俘获方为 NPC 时原子拒绝（AC-2、B2）', () => {
  const before = makeExecuteState({ capturerId: 'cao-cao' });
  assertUnchangedOnFailure(before, { type: 'execute-captive', factionId: 'cao-cao', personId: 'jia-xu' });
  assertUnchangedOnFailure(before, executeCommand);
  assert.equal(getLiubiao196ExecutePreview(before, 'cao-cao', 'jia-xu').available, false);
});

test('处斩 TC-3 非君主、非俘获方势力均原子拒绝（AC-2、B3）', () => {
  assertUnchangedOnFailure(makeExecuteState({ playerPersonId: 'cai-mao' }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ playerPersonId: 'jia-xu' }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState(), { type: 'execute-captive', factionId: 'zhang-xiu', personId: 'jia-xu' });
  assert.equal(getLiubiao196ExecutePreview(makeExecuteState({ playerPersonId: 'cai-mao' }), 'liu-biao', 'jia-xu').disabledReason, '仅俘获方势力君主可处斩');
});

test('处斩 TC-4 无俘虏、人物不存在与非法引用原子拒绝（AC-3、B4）', () => {
  assertUnchangedOnFailure(makeExecuteState(), { type: 'execute-captive', factionId: 'liu-biao', personId: 'wang-kui' });
  assertUnchangedOnFailure(makeExecuteState(), { type: 'execute-captive', factionId: 'liu-biao', personId: 'no-one' });
  assertUnchangedOnFailure(applyLiubiao196Command(makeExecuteState(), executeCommand), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ sinceDate: { year: 196, month: 2, day: 1 } }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ captiveCityId: 'no-such-city' }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ originalFactionId: null }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ originalFactionId: 'liu-biao' }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState({ originalFactionId: 'gone-faction' }), executeCommand);
  assert.equal(getLiubiao196ExecutePreview(makeExecuteState({ captiveCityId: 'no-such-city' }), 'liu-biao', 'jia-xu').disabledReason, '俘虏引用不合法');
});

test('处斩 TC-5 届满当日/之后与跨月跨年序数拒绝（AC-3、B5）', () => {
  assertUnchangedOnFailure(makeExecuteState({ date: { year: 196, month: 1, day: 31 } }), executeCommand);
  const beforeDue = makeExecuteState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 18 } });
  assert.equal(personOf(applyLiubiao196Command(beforeDue, executeCommand), 'jia-xu').status, 'deceased');
  assertUnchangedOnFailure(makeExecuteState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 19 } }), executeCommand);
  const advanced = applyLiubiao196Command(makeExecuteState({ date: { year: 196, month: 1, day: 30 } }), { type: 'advance-day' });
  assert.equal(personOf(advanced, 'jia-xu').captive, null);
  assertUnchangedOnFailure(advanced, executeCommand);
});

test('处斩 TC-6 单次处置：再次提交按无俘虏/非存活拒绝（AC-3、B6）', () => {
  const first = applyLiubiao196Command(makeExecuteState(), executeCommand);
  assertUnchangedOnFailure(first, executeCommand);
  assert.equal(first.log.filter((entry) => entry.includes('处斩')).length, 1);
  assert.equal(newExecuteMemories(first, applyLiubiao196Command(first, { type: 'advance-day' })).length, 0);
});

test('处斩 TC-7 好感对象边界与 clamp：含君主与其他仍被俘存活者、排除已故者（AC-5、B7/U5）', () => {
  const withDeceased: Liubiao196State = {
    ...makeExecuteState(),
    persons: makeExecuteState().persons.map((person) => person.id === 'hu-che-er' ? { ...person, status: 'deceased' as const } : person)
  };
  const deceasedAfter = applyLiubiao196Command(withDeceased, executeCommand);
  assert.deepEqual(getLiubiaoPersonRelation(deceasedAfter, 'zhang-xiu', 'liu-biao'), { favor: 40, trust: 50 });
  assert.deepEqual(getLiubiaoPersonRelation(deceasedAfter, 'hu-che-er', 'liu-biao'), { favor: 50, trust: 50 });
  const stillCaptive: Liubiao196State = {
    ...makeExecuteState(),
    persons: makeExecuteState().persons.map((person) => person.id === 'hu-che-er'
      ? { ...person, cityId: 'xiangyang', captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const captiveAfter = applyLiubiao196Command(stillCaptive, executeCommand);
  assert.deepEqual(getLiubiaoPersonRelation(captiveAfter, 'hu-che-er', 'liu-biao'), { favor: 40, trust: 50 });
  assert.equal(getLiubiaoPersonRelation(captiveAfter, 'liu-biao', 'liu-biao').favor, 100);
  assert.equal(captiveAfter.personRelations.some((relation) => relation.fromPersonId === 'liu-biao' && relation.toPersonId === 'liu-biao'), false);
});

test('处斩 TC-8 君主被处斩：§6 继承与好感 −10 并存、顶层玩家引用不变（AC-5/7、B8/U7）', () => {
  const before = makeExecuteState({ captiveId: 'zhang-xiu' });
  const after = applyLiubiao196Command(before, { type: 'execute-captive', factionId: 'liu-biao', personId: 'zhang-xiu' });
  const originalFaction = after.factions.find((faction) => faction.id === 'zhang-xiu')!;
  assert.equal(originalFaction.rulerPersonId, 'jia-xu');
  assert.equal(originalFaction.name, '贾诩');
  assert.equal(originalFaction.designatedHeirPersonId, null);
  assert.equal(personOf(after, 'zhang-xiu').status, 'deceased');
  assert.equal(personOf(after, 'jia-xu').loyalty, personOf(before, 'jia-xu').loyalty - 10);
  assert.equal(personOf(after, 'hu-che-er').loyalty, personOf(before, 'hu-che-er').loyalty - 10);
  assert.deepEqual(getLiubiaoPersonRelation(after, 'jia-xu', 'liu-biao'), { favor: 40, trust: 50 });
  assert.deepEqual(getLiubiaoPersonRelation(after, 'hu-che-er', 'liu-biao'), { favor: 40, trust: 50 });
  assert.equal(after.rulerPersonId, before.rulerPersonId);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.deepEqual(after.notifications, before.notifications);
  assert.match(executeLogs(before, after)[0], /继位/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('处斩 TC-9 非君主不触发继承、不改势力君主引用与继位记忆（AC-7、B9）', () => {
  const before = makeExecuteState();
  const after = applyLiubiao196Command(before, executeCommand);
  assert.deepEqual(after.factions, before.factions);
  assert.equal(after.rulerPersonId, before.rulerPersonId);
  assert.deepEqual(after.notifications, before.notifications);
  assert.equal(newExecuteMemories(before, after).some((memory) => memory.eventType === 'succession'), false);
  assert.equal(newExecuteMemories(before, after).some((memory) => memory.eventType === 'death'), true);
});

test('处斩 TC-10 引用闭包：原势力继承人清理、顶层继承人保留、通过整档校验（AC-6、B10）', () => {
  const base = makeExecuteState();
  const heirBefore: Liubiao196State = {
    ...base, factions: base.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, designatedHeirPersonId: 'jia-xu' } : faction)
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(heirBefore)), heirBefore);
  const after = applyLiubiao196Command(heirBefore, executeCommand);
  assert.equal(after.factions.find((faction) => faction.id === 'zhang-xiu')!.designatedHeirPersonId, null);
  assert.equal(after.designatedHeirPersonId, base.designatedHeirPersonId);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
  const plainAfter = applyLiubiao196Command(base, executeCommand);
  assert.equal(plainAfter.designatedHeirPersonId, base.designatedHeirPersonId);
});

test('处斩 TC-11 引用闭包：personTransfers/rulerAmbitions 移除、其它项逐项不变（AC-6、B11）', () => {
  const base = makeExecuteState();
  const transfer = { id: 'execute-transfer', factionId: 'zhang-xiu', personId: 'jia-xu', fromCityId: 'xiangyang', targetCityId: 'wancheng', route: ['xiangyang', 'wancheng'], remainingDays: 2 };
  const otherTransfer = { id: 'other-transfer', factionId: 'zhang-xiu', personId: 'hu-che-er', fromCityId: 'wancheng', targetCityId: 'xiangyang', route: ['wancheng', 'xiangyang'], remainingDays: 2 };
  const ambition = { holderPersonId: 'jia-xu', id: 'AMB-L-05' as const, title: '试野望', generatedIdentity: 'ruler' as const, generatedDate: base.date, chain: 1, targetRegion: null, targetValue: 300, status: 'active' as const, completedDate: null };
  const withRefs: Liubiao196State = { ...base, personTransfers: [transfer, otherTransfer], rulerAmbitions: [ambition, ...base.rulerAmbitions] };
  const after = applyLiubiao196Command(withRefs, executeCommand);
  assert.deepEqual(after.personTransfers, [otherTransfer]);
  assert.deepEqual(after.rulerAmbitions, base.rulerAmbitions);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('处斩 TC-12 在途出征主/副将引用被处斩者停止并报告、状态深度不变（AC-6、B12/U6）', () => {
  const base = makeExecuteState();
  const campaign = { id: 'execute-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'jia-xu', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 3, trainingAtLaunch: 50 };
  const withCommander: Liubiao196State = { ...base, campaigns: [campaign] };
  const snapshot = structuredClone(withCommander);
  assert.throws(() => applyLiubiao196Command(withCommander, executeCommand), /停止并报告/);
  assert.deepEqual(withCommander, snapshot);
  const withDeputy: Liubiao196State = { ...base, campaigns: [{ ...campaign, id: 'execute-deputy-campaign', commanderId: 'liu-biao', deputyId: 'jia-xu' }] };
  assert.equal(getLiubiao196ExecutePreview(withDeputy, 'liu-biao', 'jia-xu').available, false);
  assert.match(getLiubiao196ExecutePreview(withDeputy, 'liu-biao', 'jia-xu').disabledReason ?? '', /停止并报告/);
  assert.throws(() => applyLiubiao196Command(withDeputy, executeCommand), /停止并报告/);
});

test('处斩 TC-13 玩家人物结构性不可能为目标：异常夹具原子拒绝、无 §7 接替（AC-6、B13/U11）', () => {
  assertUnchangedOnFailure(makeExecuteState({ playerPersonId: 'jia-xu' }), executeCommand);
  assertUnchangedOnFailure(makeExecuteState(), { type: 'execute-captive', factionId: 'cao-cao', personId: 'liu-biao' });
  const before = makeExecuteState({ playerPersonId: 'jia-xu' });
  assert.equal(before.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.equal(getLiubiao196ExecutePreview(before, 'liu-biao', 'jia-xu').disabledReason, '仅俘获方势力君主可处斩');
});

test('处斩 TC-14 原子/不变量与确定性：成功仅规定差异、失败深度不变、不耗 RNG（AC-8、B14/B17）', () => {
  const before = makeExecuteState();
  const first = applyLiubiao196Command(before, executeCommand);
  const second = applyLiubiao196Command(structuredClone(before), executeCommand);
  assert.deepEqual(first, second);
  assert.equal(first.rngState, before.rngState);
  assert.deepEqual(first.date, before.date);
  assert.deepEqual(first.cities, before.cities);
  assert.deepEqual(first.notifications, before.notifications);
  for (const faction of before.factions) assert.deepEqual(first.factions.find((item) => item.id === faction.id)!.resources, faction.resources);
  assert.equal(executeLogs(before, first).length, 1);
  const snapshot = structuredClone(before);
  assert.throws(() => applyLiubiao196Command(before, { type: 'execute-captive', factionId: 'cao-cao', personId: 'jia-xu' }));
  assert.deepEqual(before, snapshot);
});

test('处斩 TC-15 log/记忆边界：恰一条处斩 log 与恰一条 execution 事实、不新增事件类型/kind（AC-9、B16/U8）', () => {
  const before = makeExecuteState();
  const after = applyLiubiao196Command(before, executeCommand);
  assert.equal(executeLogs(before, after).length, 1);
  const allMemories = newExecuteMemories(before, after);
  const memories = allMemories.filter((memory) => memory.eventType === 'execution');
  assert.ok(memories.length > 0);
  assert.equal(allMemories.every((memory) => memory.eventType === 'execution' || memory.eventType === 'death'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.cityId}|${memory.date.day}`)).size, 1);
  assert.equal(allMemories.some((memory) => memory.eventType === 'release' || memory.eventType === 'recruitment'), false);
  assert.deepEqual(after.notifications, before.notifications);
  assert.equal(after.personMemories.some((memory) => memory.eventType === 'execution' as never && memory.date.day === 31), false);
  assert.equal(after.notifications.some((notice) => notice.kind === 'execution' as never), false);
});

test('处斩 TC-16 存档往返通过整档校验、零字段/版本变化（AC-11、B18）', () => {
  const after = applyLiubiao196Command(makeExecuteState(), executeCommand);
  const restored = deserializeLiubiao196State(serializeLiubiao196State(after));
  assert.deepEqual(restored, after);
  assert.equal(restored.version, after.version);
  assert.equal(personOf(restored, 'jia-xu').status, 'deceased');
  assert.equal(personOf(restored, 'jia-xu').captive, null);
});

test('处斩 TC-17 与索赎/登用严格区分：无资金流、无放人/登用字段与记忆（AC-13、B19/B20）', () => {
  const before = makeExecuteState({ relations: [{ fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 }] });
  const executed = applyLiubiao196Command(before, executeCommand);
  const ransomed = applyLiubiao196Command(before, { type: 'ransom-captive', factionId: 'liu-biao', personId: 'jia-xu' });
  const drafted = applyLiubiao196Command(before, { type: 'draft-captive', factionId: 'liu-biao', personId: 'jia-xu' });
  for (const faction of before.factions) assert.deepEqual(executed.factions.find((item) => item.id === faction.id)!.resources, faction.resources);
  assert.equal(newExecuteMemories(before, executed).some((memory) => memory.eventType === 'release' || memory.eventType === 'recruitment'), false);
  assert.equal(personOf(executed, 'jia-xu').factionId, 'zhang-xiu');
  assert.equal(personOf(executed, 'jia-xu').status, 'deceased');
  assert.ok(ransomed.factions.find((item) => item.id === 'liu-biao')!.resources.gold > before.factions.find((item) => item.id === 'liu-biao')!.resources.gold);
  assert.equal(personOf(ransomed, 'jia-xu').status, 'alive');
  assert.equal(personOf(ransomed, 'jia-xu').captive, null);
  assert.equal(personOf(drafted, 'jia-xu').factionId, 'liu-biao');
  assert.equal(personOf(drafted, 'jia-xu').loyalty, 60);
  assert.equal(personOf(drafted, 'jia-xu').status, 'alive');
  assert.deepEqual(getLiubiaoPersonRelation(drafted, 'zhang-xiu', 'liu-biao'), { favor: 10, trust: 70 });
  assert.equal(newExecuteMemories(before, drafted).some((memory) => memory.eventType === 'execution'), false);
});

// TC-18：§7 用例 18（魅力 70 玩家人物被 NPC 俘获、原势力 1,399、届满金钱 < 700 处斩）整条属 NPC 俘玩家
// 专门分支 Out-of-Scope；本命令不得对其执行。TC-20 E2E：当前路径无法稳定构造「玩家俘 NPC 且未届满」的
// 浏览器入口，按 FR-12 如实标注不适用，不伪造 E2E 证据。
test('处斩 TC-18 与 NPC 俘玩家专门分支（用例 18）区分断言（AC-13、B21）', () => {
  const npcCapturedPlayer: Liubiao196State = {
    ...createLiubiao196State(196),
    campaigns: [],
    persons: createLiubiao196State(196).persons.map((person) => person.id === 'liu-biao'
      ? { ...person, cityId: 'xiangyang', captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const snapshot = structuredClone(npcCapturedPlayer);
  assertUnchangedOnFailure(npcCapturedPlayer, { type: 'execute-captive', factionId: 'cao-cao', personId: 'liu-biao' });
  assertUnchangedOnFailure(npcCapturedPlayer, { type: 'execute-captive', factionId: 'liu-biao', personId: 'liu-biao' });
  assert.deepEqual(npcCapturedPlayer, snapshot);
  assert.equal(npcCapturedPlayer.notifications.some((notice) => notice.kind === 'succession-choice'), false);
});

// ===== G13 / Increment-16 主动谍报（R-MAP-005，规格 SHA-256 1bdc234f…c8858）=====
const scoutCommand = (factionId: string): Liubiao196Command => ({ type: 'scout-faction', factionId });

test('G13 TC-1 主动谍报：探听接壤势力写入真实 scouted 报告/道路与唯一日志', () => {
  const initial = createLiubiao196State(196);
  const preview = getLiubiao196ScoutPreview(initial, 'cao-cao');
  assert.equal(preview.available, true);
  assert.equal(preview.disabledReason, null);
  assert.deepEqual(preview.cityIds, ['chen', 'chenliu', 'dingtao']);
  assert.equal(preview.roads.length, 6);
  const before = serializeLiubiao196State(initial);
  const after = applyLiubiao196Command(initial, scoutCommand('cao-cao'));
  assert.equal(serializeLiubiao196State(initial), before);
  const scoutedReports = after.intelligenceReports.filter((report) => report.source === 'scouted');
  assert.deepEqual(new Set(scoutedReports.map((report) => report.cityId)), new Set(preview.cityIds));
  for (const report of scoutedReports) {
    const city = after.cities.find((item) => item.id === report.cityId)!;
    assert.equal(report.observerFactionId, 'liu-biao');
    assert.equal(report.observerPersonId, null);
    assert.deepEqual(report.observedDate, after.date);
    assert.equal(report.ownerFactionName, '曹操');
    assert.equal(report.population, city.population);
    assert.equal(report.land, city.land);
    assert.equal(report.fort, city.fort);
    assert.equal(report.fixedGarrison, city.fixedGarrison);
    assert.equal(report.movableGarrison, liubiao196TroopsTotal(city.movableGarrison));
    assert.equal(getLiubiao196IntelligenceForObserver(after, 'liu-biao').find((entry) => entry.cityId === city.id)?.status, 'recent');
  }
  assert.equal(after.log.length, initial.log.length + 1);
  assert.match(after.log.at(-1)!, /曹操/);
  assert.match(after.log.at(-1)!, /3座城市/);
  assert.match(after.log.at(-1)!, /6条道路/);
  assert.equal(after.rngState, initial.rngState);
  assert.deepEqual(after.date, initial.date);
  assert.deepEqual(after.notifications, initial.notifications);
});

test('G13 TC-2 主动谍报：非接壤/自身/浪人/已故/不存在/字段错误均原子拒绝', () => {
  const initial = createLiubiao196State(196);
  const ronin: Liubiao196State = { ...initial, persons: initial.persons.map((item) => item.id === 'liu-biao' ? { ...item, factionId: null } : item) };
  const deceased: Liubiao196State = { ...initial, persons: initial.persons.map((item) => item.id === 'liu-biao' ? { ...item, status: 'deceased' as const } : item) };
  const cases: readonly (readonly [string, Liubiao196State, Liubiao196Command])[] = [
    ['非接壤', initial, scoutCommand('sun-quan')],
    ['自身', initial, scoutCommand('liu-biao')],
    ['不存在', initial, scoutCommand('no-such-faction')],
    ['浪人', ronin, scoutCommand('cao-cao')],
    ['已故', deceased, scoutCommand('cao-cao')]
  ];
  for (const [label, state, command] of cases) {
    const before = serializeLiubiao196State(state);
    assert.throws(() => applyLiubiao196Command(state, command), /command failed/, label);
    assert.equal(serializeLiubiao196State(state), before, label);
  }
  assert.throws(() => applyLiubiao196Command(initial, { type: 'scout-faction', factionId: 123 as never }), /command failed/);
  assert.equal(getLiubiao196ScoutPreview(initial, 'sun-quan').available, false);
  assert.match(getLiubiao196ScoutPreview(initial, 'sun-quan').disabledReason ?? '', /不接壤/);
  assert.equal(getLiubiao196ScoutPreview(initial, 'liu-biao').available, false);
  assert.match(getLiubiao196ScoutPreview(initial, 'liu-biao').disabledReason ?? '', /己方/);
  assert.equal(getLiubiao196ScoutPreview(initial, 'no-such-faction').available, false);
  assert.match(getLiubiao196ScoutPreview(ronin, 'cao-cao').disabledReason ?? '', /浪人/);
});

test('G13 TC-3 主动谍报：当前可见城市维持 own/adjacent 来源，不被 scouted 覆盖', () => {
  const initial = createLiubiao196State(196);
  const after = applyLiubiao196Command(initial, scoutCommand('cao-cao'));
  const xuchang = after.intelligenceReports.find((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'xuchang')!;
  assert.equal(xuchang.source, 'adjacent-city');
  assert.equal(after.intelligenceReports.some((report) => report.source === 'scouted' && report.cityId === 'xuchang'), false);
  assert.equal(getLiubiao196IntelligenceForObserver(after, 'liu-biao').find((entry) => entry.cityId === 'xuchang')?.status, 'current');
  assert.equal(after.intelligenceReports.find((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'xiangyang')?.source, 'own-city');
});

test('G13 TC-4 主动谍报：道路端点有序、天数与权威表一致、排序、重复探听只更新观测日期', () => {
  const initial = createLiubiao196State(196);
  const after = applyLiubiao196Command(initial, scoutCommand('cao-cao'));
  const roads = after.scoutedRoads;
  assert.equal(roads.length, 6);
  assert.equal(roads.every((road) => road.observerFactionId === 'liu-biao'), true);
  assert.equal(roads.every((road) => road.scoutedFactionId === 'cao-cao'), true);
  assert.equal(roads.every((road) => road.fromCityId.localeCompare(road.toCityId) < 0), true);
  for (const road of roads) {
    const authoritative = liubiao196Roads.find(([from, to]) =>
      (from === road.fromCityId && to === road.toCityId) || (from === road.toCityId && to === road.fromCityId))?.[2];
    assert.equal(road.days, authoritative);
    assert.ok(road.days > 0 && Number.isInteger(road.days));
    assert.deepEqual(road.observedDate, initial.date);
  }
  const keys = roads.map((road) => `${road.observerFactionId}:${road.fromCityId}:${road.toCityId}`);
  assert.deepEqual(keys, [...keys].sort());
  const later = { ...after, date: { year: 196, month: 1, day: 2 } };
  const again = applyLiubiao196Command(later, scoutCommand('cao-cao'));
  assert.equal(again.scoutedRoads.length, roads.length);
  assert.deepEqual(again.scoutedRoads.map((road) => `${road.observerFactionId}:${road.fromCityId}:${road.toCityId}`), keys);
  assert.equal(again.scoutedRoads.every((road) => road.observedDate.day === 2), true);
  assert.equal(again.scoutedRoads.every((road) => road.days > 0), true);
});

test('G13 TC-5 主动谍报：30/31/90/91 日道路时效与城市报告时效一致', () => {
  const scouted = applyLiubiao196Command(createLiubiao196State(196), scoutCommand('cao-cao'));
  const roadKey = `${scouted.scoutedRoads[0]!.fromCityId}|${scouted.scoutedRoads[0]!.toCityId}`;
  const roadAt = (year: number, month: number, day: number) => getLiubiao196ScoutedRoadsForObserver(
    { ...scouted, date: { year, month, day } }, 'liu-biao').find((view) => `${view.fromCityId}|${view.toCityId}` === roadKey)!;
  assert.equal(roadAt(196, 1, 31).status, 'current');
  assert.equal(roadAt(196, 1, 31).days !== null, true);
  assert.equal(roadAt(196, 2, 1).status, 'recent');
  assert.equal(roadAt(196, 3, 31).status, 'recent');
  assert.equal(roadAt(196, 4, 1).status, 'expired');
  assert.equal(roadAt(196, 4, 1).days, null);
  const cityAt = (year: number, month: number, day: number) => getLiubiao196IntelligenceForObserver(
    { ...scouted, date: { year, month, day } }, 'liu-biao').find((entry) => entry.cityId === 'chenliu')!;
  assert.equal(cityAt(196, 1, 31).status, 'recent');
  assert.equal(cityAt(196, 2, 1).status, 'expired');
  assert.equal(cityAt(196, 3, 31).status, 'expired');
  assert.equal(cityAt(196, 4, 1).status, 'unknown');
  assert.equal(cityAt(196, 4, 1).report, null);
});

test('G13 TC-6 v23→v25 迁移：scoutedRoads 注入空数组、既有报告与日志保留', () => {
  const scouted = applyLiubiao196Command(createLiubiao196State(196), scoutCommand('cao-cao'));
  const legacy = JSON.parse(serializeLiubiao196State(scouted));
  legacy.version = 23;
  delete legacy.scoutedRoads;
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(migrated.version, 29);
  assert.deepEqual(migrated.scoutedRoads, []);
  assert.deepEqual(migrated.intelligenceReports, scouted.intelligenceReports);
  assert.deepEqual(migrated.log, scouted.log);
  assert.equal(migrated.rngState, scouted.rngState);
});

test('G13 TC-7 v25 存档往返与非法数据拒绝：source/天数/端点/引用/日期/重复键/排序', () => {
  const scouted = applyLiubiao196Command(createLiubiao196State(196), scoutCommand('cao-cao'));
  const serialized = serializeLiubiao196State(scouted);
  assert.deepEqual(deserializeLiubiao196State(serialized), scouted);
  assert.equal(deserializeLiubiao196State(serialized).version, 29);
  const mutate = (edit: (draft: any) => void) => {
    const draft = JSON.parse(serialized);
    edit(draft);
    return JSON.stringify(draft);
  };
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => {
    draft.intelligenceReports.find((report: any) => report.source === 'scouted').source = 'spy';
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads[0].days = 999; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads[0].days = 0; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => {
    const road = draft.scoutedRoads[0];
    const swap = road.fromCityId; road.fromCityId = road.toCityId; road.toCityId = swap;
  })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads[0].scoutedFactionId = 'ghost'; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads[0].observedDate = { year: 196, month: 1, day: 2 }; })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads.push({ ...draft.scoutedRoads[0] }); })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { draft.scoutedRoads.reverse(); })), /invalid state data/);
  assert.throws(() => deserializeLiubiao196State(mutate((draft) => { delete draft.scoutedRoads; })), /invalid state data/);
});

test('G13 TC-8 主动谍报：确定性、只读、不耗 RNG/日期、不改城市/人物/势力/通知', () => {
  const initial = createLiubiao196State(196);
  const first = applyLiubiao196Command(initial, scoutCommand('cao-cao'));
  const second = applyLiubiao196Command(initial, scoutCommand('cao-cao'));
  assert.deepEqual(first, second);
  assert.equal(first.rngState, initial.rngState);
  assert.deepEqual(first.date, initial.date);
  assert.deepEqual(first.notifications, initial.notifications);
  assert.deepEqual(first.personMemories, initial.personMemories);
  assert.deepEqual(first.cities, initial.cities);
  assert.deepEqual(first.persons, initial.persons);
  assert.deepEqual(first.factions, initial.factions);
  const before = serializeLiubiao196State(first);
  getLiubiao196ScoutPreview(first, 'cao-cao');
  getLiubiao196ScoutedRoadsForObserver(first, 'liu-biao');
  getLiubiao196IntelligenceForObserver(first, 'liu-biao');
  assert.equal(serializeLiubiao196State(first), before);
});

test('G13 TC-10 被动视野回归：推进日期仍按 R-MAP-004 刷新 own/adjacent，谍报报告保留', () => {
  const scouted = applyLiubiao196Command(createLiubiao196State(196), scoutCommand('cao-cao'));
  const advanced = applyLiubiao196Command(scouted, { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  const xiangyang = advanced.intelligenceReports.find((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'xiangyang')!;
  assert.equal(xiangyang.source, 'own-city');
  assert.deepEqual(xiangyang.observedDate, advanced.date);
  const adjacent = advanced.intelligenceReports.find((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'xuchang')!;
  assert.equal(adjacent.source, 'adjacent-city');
  assert.equal(advanced.intelligenceReports.find((report) => report.observerFactionId === 'liu-biao' && report.cityId === 'chenliu')?.source, 'scouted');
});

// ===== Gap 21.06 NPC 俘玩家专门分支（spec/player-captive-ransom-21-06.md，TC-1 ~ TC-21）=====
// 真实运行链：applyLiubiao196Command({type:'pay-ransom'}) 与 advance-day 触发的届满分叉。
type PayRansomOptions = {
  gold?: number; capturerGold?: number; charisma?: number; playerId?: string;
  byFactionId?: string | null; captiveCityId?: string | null;
  sinceDate?: Liubiao196Date | null; date?: Liubiao196Date; pauseNotice?: boolean;
};

function makePayRansomState(options: PayRansomOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const playerId = options.playerId ?? 'liu-biao';
  const capturerFactionId = options.byFactionId === undefined ? 'cao-cao' : options.byFactionId;
  const sinceDate = options.sinceDate === undefined ? { year: 196, month: 1, day: 1 } : options.sinceDate;
  const captiveCityId = options.captiveCityId === undefined ? 'xiangyang' : options.captiveCityId;
  const notices: Liubiao196Notification[] = options.pauseNotice === false ? [] : [{
    id: `captive-${playerId}-196-1-1`, kind: 'person-event',
    title: `${playerId}被俘，需要缴纳赎金或等待处置。`, pause: true, personId: playerId
  }];
  return {
    ...initial,
    date: options.date ?? { year: 196, month: 1, day: 30 },
    playerPersonId: playerId,
    campaigns: [],
    notifications: notices,
    persons: initial.persons.map((person) => person.id === playerId
      ? { ...person, charisma: options.charisma ?? 70, captive: capturedRef(capturerFactionId, captiveCityId, sinceDate) }
      : person),
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: options.gold ?? 1500 } }
      : faction.id === 'cao-cao'
        ? { ...faction, resources: { ...faction.resources, gold: options.capturerGold ?? 1000 } }
        : faction)
  };
}
function capturedRef(byFactionId: string | null, cityId: string | null, sinceDate: Liubiao196Date | null) {
  if (byFactionId === null || cityId === null || sinceDate === null) return null;
  return { byFactionId, cityId, sinceDate };
}
function goldOf(state: Liubiao196State, factionId: string) {
  return state.factions.find((faction) => faction.id === factionId)!.resources.gold;
}
function memoriesOfType(state: Liubiao196State, before: Liubiao196State, eventType: string) {
  return state.personMemories.slice(before.personMemories.length).filter((memory) => memory.eventType === eventType && memory.date.day === state.date.day);
}
function newLogs(state: Liubiao196State, before: Liubiao196State) {
  return state.log.slice(before.log.length);
}

test('缴纳赎金 TC-1 用例18成功：1400/放人/俘获方不入账/恰一 log 与 release 记忆/暂停解除（AC-4/9、B1）', () => {
  assert.equal(liubiao196PayRansomAmount(70), 1400);
  assert.notEqual(liubiao196PayRansomAmount(70), liubiao196RansomAmount(70));
  const before = makePayRansomState({ gold: 1500 });
  const after = applyLiubiao196Command(before, { type: 'pay-ransom' });
  assert.equal(goldOf(after, 'liu-biao'), 100);
  assert.equal(goldOf(after, 'cao-cao'), goldOf(before, 'cao-cao'));
  const target = personOf(after, 'liu-biao');
  assert.equal(target.captive, null);
  assert.equal(target.factionId, 'liu-biao');
  assert.equal(target.office, 'none');
  assert.notEqual(target.cityId, 'xiangyang');
  assert.equal(target.status, 'alive');
  const logs = newLogs(after, before);
  assert.equal(logs.length, 1);
  for (const fragment of ['缴纳赎金', '1,400', '刘表', '曹操']) assert.ok(logs[0].includes(fragment));
  assert.equal(memoriesOfType(after, before, 'release').length > 0, true);
  assert.equal(memoriesOfType(after, before, 'release').every((memory) => memory.cityId === null && memory.importance === 0), true);
  assert.equal(after.notifications.some((notice) => notice.kind === 'person-event' && notice.personId === 'liu-biao'), false);
  assert.deepEqual(after.date, before.date);
  assert.equal(after.rngState, before.rngState);
  assert.deepEqual(after.cities, before.cities);
  assert.deepEqual(after.personRelations, before.personRelations);
  assert.deepEqual(after.campaigns, before.campaigns);
  assert.equal(after.version, 29);
});

test('缴纳赎金 TC-2 库存不足 1399：整笔原子拒绝、暂停仍在、预览说明原因（AC-4/B2）', () => {
  const before = makePayRansomState({ gold: 1399 });
  const preview = getLiubiao196PayRansomPreview(before);
  assert.equal(preview.amount, 1400);
  assert.equal(preview.payerGold, 1399);
  assert.equal(preview.available, false);
  assert.equal(preview.disabledReason, '需 1,400 金，现有 1,399');
  assertUnchangedOnFailure(before, { type: 'pay-ransom' });
  assert.equal(before.notifications.some((notice) => notice.pause), true);
});

test('缴纳赎金 TC-3 非玩家被俘/非 NPC 俘获方原子拒绝、G11 路径不串用（AC-2/B3）', () => {
  const noCaptive = makePayRansomState({ byFactionId: null });
  assertUnchangedOnFailure(noCaptive, { type: 'pay-ransom' });
  const sameFaction = makePayRansomState({ byFactionId: 'liu-biao' });
  assertUnchangedOnFailure(sameFaction, { type: 'pay-ransom' });
  const ransomBefore = makeRansomState();
  const ransomAfter = applyLiubiao196Command(ransomBefore, ransomCommand);
  assert.equal(goldOf(ransomAfter, 'liu-biao'), goldOf(ransomBefore, 'liu-biao') + liubiao196RansomAmount(72));
});

test('缴纳赎金 TC-4 届满当日/之后与跨年拒绝（AC-4/B4）', () => {
  const onExpiry = makePayRansomState({ date: { year: 196, month: 1, day: 31 }, pauseNotice: false });
  assertUnchangedOnFailure(onExpiry, { type: 'pay-ransom' });
  const crossYear = makePayRansomState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 19 }, pauseNotice: false });
  assertUnchangedOnFailure(crossYear, { type: 'pay-ransom' });
  const beforeExpiry = makePayRansomState({ sinceDate: { year: 196, month: 12, day: 20 }, date: { year: 197, month: 1, day: 18 }, pauseNotice: false });
  assert.equal(personOf(applyLiubiao196Command(beforeExpiry, { type: 'pay-ransom' }), 'liu-biao').captive, null);
});

test('缴纳赎金 TC-5 非法引用一律原子拒绝（AC-4/B5）', () => {
  const missingPlayer = makePayRansomState({ playerId: 'no-one' });
  assertUnchangedOnFailure(missingPlayer, { type: 'pay-ransom' });
  const deceased = makePayRansomState();
  const dead: Liubiao196State = { ...deceased, persons: deceased.persons.map((person) => person.id === 'liu-biao' ? { ...person, status: 'deceased' as const } : person) };
  assertUnchangedOnFailure(dead, { type: 'pay-ransom' });
  assertUnchangedOnFailure(makePayRansomState({ captiveCityId: null }), { type: 'pay-ransom' });
  assertUnchangedOnFailure(makePayRansomState({ sinceDate: null }), { type: 'pay-ransom' });
  assertUnchangedOnFailure(makePayRansomState({ sinceDate: { year: 197, month: 1, day: 1 } }), { type: 'pay-ransom' });
  const noCapturer = makePayRansomState();
  const broken: Liubiao196State = { ...noCapturer, factions: noCapturer.factions.filter((faction) => faction.id !== 'cao-cao') };
  assertUnchangedOnFailure(broken, { type: 'pay-ransom' });
});

test('缴纳赎金 TC-6 单次处置：成功后再提交按无俘虏拒绝（AC-4/B6）', () => {
  const first = applyLiubiao196Command(makePayRansomState({ gold: 1500 }), { type: 'pay-ransom' });
  assertUnchangedOnFailure(first, { type: 'pay-ransom' });
  assert.equal(first.log.filter((entry) => entry.includes('缴纳赎金')).length, 1);
  assert.equal(goldOf(first, 'liu-biao'), 100);
});

test('缴纳赎金 TC-7 暂停与恢复：移除被俘通知、其它暂停来源保持（AC-3/B7）', () => {
  const onlyCaptive = makePayRansomState({ gold: 1500 });
  const paid = applyLiubiao196Command(onlyCaptive, { type: 'pay-ransom' });
  assert.equal(paid.notifications.some((notice) => notice.kind === 'person-event'), false);
  assert.deepEqual(applyLiubiao196Command(paid, { type: 'advance-day' }).date, { year: 196, month: 1, day: 31 });
  const withOther: Liubiao196State = {
    ...makePayRansomState({ gold: 1500 }),
    notifications: [
      { id: 'captive-liu-biao-196-1-1', kind: 'person-event', title: '被俘', pause: true, personId: 'liu-biao' },
      { id: 'other-player-event', kind: 'event', title: '其它玩家通知', pause: true }
    ]
  };
  const paidWithOther = applyLiubiao196Command(withOther, { type: 'pay-ransom' });
  assert.equal(paidWithOther.notifications.some((notice) => notice.id === 'other-player-event'), true);
  assert.deepEqual(applyLiubiao196Command(paidWithOther, { type: 'advance-day' }).date, paidWithOther.date);
});

test('缴纳赎金 TC-8 执行者权限：调用者非被俘玩家一律拒绝（AC-2/B8）', () => {
  const base = makePayRansomState({ gold: 1500 });
  assertUnchangedOnFailure({ ...base, playerPersonId: 'cai-mao' }, { type: 'pay-ransom' });
  assertUnchangedOnFailure({ ...base, playerPersonId: 'no-one' }, { type: 'pay-ransom' });
  // 被俘玩家本人即使不满足常规城市行动资格，也可执行本命令（TC-1 已验证成功路径）。
  assert.equal(personOf(applyLiubiao196Command(base, { type: 'pay-ransom' }), 'liu-biao').captive, null);
});

test('届满索赎 TC-9 gold≥700：原势力 −700、俘获方 +700、放人、release 记忆（AC-6/B9）', () => {
  const before = makePayRansomState({ gold: 1000, capturerGold: 1000, pauseNotice: false });
  const after = applyLiubiao196Command(before, { type: 'advance-day' });
  assert.equal(goldOf(after, 'liu-biao'), 300);
  assert.equal(goldOf(after, 'cao-cao'), 1700);
  assert.equal(personOf(after, 'liu-biao').captive, null);
  assert.equal(personOf(after, 'liu-biao').status, 'alive');
  assert.equal(newLogs(after, before).filter((entry) => entry.includes('索赎')).length, 1);
  const releases = memoriesOfType(after, before, 'release');
  assert.equal(releases.length > 0, true);
  assert.equal(releases.every((memory) => memory.cityId === null), true);
  assert.equal(memoriesOfType(after, before, 'execution').length, 0);
  assert.deepEqual(after.personRelations, before.personRelations);
});

test('届满索赎/处斩 TC-10 门槛边界：700 索赎、699 处斩（AC-6/B9/B10）', () => {
  const atThreshold = applyLiubiao196Command(makePayRansomState({ gold: 700, pauseNotice: false }), { type: 'advance-day' });
  assert.equal(personOf(atThreshold, 'liu-biao').status, 'alive');
  assert.equal(goldOf(atThreshold, 'liu-biao'), 0);
  assert.equal(goldOf(atThreshold, 'cao-cao'), 1700);
  const belowThreshold = applyLiubiao196Command(makePayRansomState({ gold: 699, pauseNotice: false }), { type: 'advance-day' });
  assert.equal(personOf(belowThreshold, 'liu-biao').status, 'deceased');
  assert.equal(goldOf(belowThreshold, 'liu-biao'), 699);
  assert.equal(goldOf(belowThreshold, 'cao-cao'), 1000);
});

test('届满处斩 TC-11 死亡/好感−10/clamp/execution 记忆，玩家本人排除（AC-6/9/B10/U2）', () => {
  const before: Liubiao196State = {
    ...makePayRansomState({ gold: 699, pauseNotice: false }),
    personRelations: [
      { fromPersonId: 'cai-mao', toPersonId: 'cao-cao', favor: 50, trust: 70 },
      { fromPersonId: 'kuai-yue', toPersonId: 'cao-cao', favor: 5, trust: 60 }
    ]
  };
  const after = applyLiubiao196Command(before, { type: 'advance-day' });
  const target = personOf(after, 'liu-biao');
  assert.equal(target.status, 'deceased');
  assert.deepEqual(target.deathDate, after.date);
  assert.equal(target.captive, null);
  assert.equal(target.office, 'none');
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'cao-cao').favor, 40);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'cao-cao').trust, 70);
  assert.equal(getLiubiaoPersonRelation(after, 'kuai-yue', 'cao-cao').favor, 0);
  assert.equal(getLiubiaoPersonRelation(after, 'kuai-yue', 'cao-cao').trust, 60);
  assert.equal(after.personRelations.some((relation) => relation.fromPersonId === 'liu-biao'), false);
  assert.equal(newLogs(after, before).filter((entry) => entry.includes('处斩')).length, 1);
  const executions = memoriesOfType(after, before, 'execution');
  assert.equal(executions.length > 0, true);
  assert.equal(executions.every((memory) => memory.cityId === 'xiangyang' && memory.importance === 2), true);
  assert.equal(memoriesOfType(after, before, 'release').length, 0);
  assert.equal(goldOf(after, 'liu-biao'), 699);
  assert.equal(goldOf(after, 'cao-cao'), 1000);
});

test('届满处斩 TC-12 玩家为原势力君主：§6 继承+§7 通知、不直接改 playerPersonId（AC-7/B12/U3/U5）', () => {
  const before = makePayRansomState({ gold: 699, pauseNotice: false });
  const after = applyLiubiao196Command(before, { type: 'advance-day' });
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.rulerPersonId, 'liu-qi');
  assert.equal(after.playerPersonId, 'liu-biao');
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice' && notice.pause && notice.personId === 'liu-biao'), true);
  const notice = after.notifications.find((notice) => notice.kind === 'succession-choice')!;
  assert.equal(notice.candidatePersonIds!.includes('liu-biao'), false);
  const chosen = applyLiubiao196Command(after, { type: 'choose-successor', personId: notice.candidatePersonIds![0] });
  assert.equal(chosen.playerPersonId, notice.candidatePersonIds![0]);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('届满处斩 TC-13 玩家非君主：不触发 §6 继承但仍产生 §7 接替通知（AC-7/B13）', () => {
  const base = makePayRansomState({ playerId: 'cai-mao', gold: 699, pauseNotice: false });
  const liuBiaoAmbition = base.ambition;
  const state: Liubiao196State = {
    ...base,
    ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null },
    rulerAmbitions: [liuBiaoAmbition as Liubiao196State['rulerAmbitions'][number]],
    factions: base.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: 'liu-biao' } : faction)
  };
  const after = applyLiubiao196Command(state, { type: 'advance-day' });
  assert.equal(personOf(after, 'cai-mao').status, 'deceased');
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.rulerPersonId, 'liu-biao');
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice' && notice.personId === 'cai-mao'), true);
  assert.equal(after.playerPersonId, 'cai-mao');
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('被俘期间 TC-14 未届满不继承：君主引用保持、无 succession-choice（AC-7/B14）', () => {
  const before = makePayRansomState({ gold: 1500, sinceDate: { year: 196, month: 1, day: 29 }, pauseNotice: false });
  const after = Array.from({ length: 3 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), before);
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.rulerPersonId, 'liu-biao');
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.equal(personOf(after, 'liu-biao').status, 'alive');
  assert.ok(personOf(after, 'liu-biao').captive !== null);
});

test('缴纳赎金 TC-15 原子/确定性：成功仅规定差异、失败深度不变、不耗 RNG/date（AC-8/B15）', () => {
  const before = makePayRansomState({ gold: 1500 });
  const snapshot = structuredClone(before);
  const success = applyLiubiao196Command(before, { type: 'pay-ransom' });
  assert.deepEqual(before, snapshot);
  assert.deepEqual(applyLiubiao196Command(structuredClone(before), { type: 'pay-ransom' }), success);
  assert.equal(success.date.day, before.date.day);
  assert.equal(success.rngState, before.rngState);
  assert.deepEqual(success.factions.map((faction) => faction.resources.food), before.factions.map((faction) => faction.resources.food));
  const failing = makePayRansomState({ gold: 1399 });
  const failingSnapshot = structuredClone(failing);
  assert.throws(() => applyLiubiao196Command(failing, { type: 'pay-ransom' }));
  assert.deepEqual(failing, failingSnapshot);
});

test('缴纳赎金 TC-16 现行版本存档往返（version=25，零 schema 变化，AC-11/B16）', () => {
  const paid = applyLiubiao196Command(makePayRansomState({ gold: 1500 }), { type: 'pay-ransom' });
  const ransomed = applyLiubiao196Command(makePayRansomState({ gold: 1000, pauseNotice: false }), { type: 'advance-day' });
  const executed = applyLiubiao196Command(makePayRansomState({ gold: 699, pauseNotice: false }), { type: 'advance-day' });
  for (const state of [paid, ransomed, executed]) {
    assert.equal(state.version, 29);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  }
});

test('缴纳赎金 TC-17 与 G11 严格区分：无参 ×20 原势力付不入账 vs 带参 ×10 俘获方入账（AC-13/B17）', () => {
  const paidBefore = makePayRansomState({ gold: 1500, capturerGold: 1000 });
  const paid = applyLiubiao196Command(paidBefore, { type: 'pay-ransom' });
  assert.equal(goldOf(paidBefore, 'liu-biao') - goldOf(paid, 'liu-biao'), 1400);
  assert.equal(goldOf(paid, 'cao-cao'), 1000);
  const ransomBefore = makeRansomState();
  const ransomed = applyLiubiao196Command(ransomBefore, ransomCommand);
  assert.equal(goldOf(ransomBefore, 'zhang-xiu') - goldOf(ransomed, 'zhang-xiu'), 720);
  assert.equal(goldOf(ransomed, 'liu-biao'), goldOf(ransomBefore, 'liu-biao') + 720);
});

test('缴纳赎金 TC-18 与 G12 区分：登用效果不串入缴纳分支（AC-13/B18）', () => {
  const drafted = applyLiubiao196Command(makeDraftState(), draftCommand);
  assert.equal(personOf(drafted, 'jia-xu').factionId, 'liu-biao');
  assert.equal(personOf(drafted, 'jia-xu').loyalty, 60);
  assert.equal(memoriesOfType(drafted, makeDraftState(), 'recruitment').length > 0, true);
  const paid = applyLiubiao196Command(makePayRansomState({ gold: 1500 }), { type: 'pay-ransom' });
  assert.equal(personOf(paid, 'liu-biao').factionId, 'liu-biao');
  assert.equal(personOf(paid, 'liu-biao').loyalty, personOf(makePayRansomState({ gold: 1500 }), 'liu-biao').loyalty);
  assert.equal(paid.personMemories.some((memory) => memory.eventType === 'recruitment'), false);
});

test('缴纳赎金 TC-19 与 G17 玩家命令区分：玩家不得以处斩顶替 NPC 分支（AC-13/B19）', () => {
  const before = makePayRansomState({ gold: 699, pauseNotice: false });
  assertUnchangedOnFailure(before, { type: 'execute-captive', factionId: 'cao-cao', personId: 'liu-biao' });
  assertUnchangedOnFailure(before, { type: 'execute-captive', factionId: 'liu-biao', personId: 'liu-biao' });
  const automatic = applyLiubiao196Command(before, { type: 'advance-day' });
  assert.equal(personOf(automatic, 'liu-biao').status, 'deceased');
});

test('缴纳赎金 TC-20 与 G10 区分：非玩家被俘仍一般释放、玩家进入专门分叉（AC-5/B20）', () => {
  const npcBefore: Liubiao196State = {
    ...makePayRansomState({ playerId: 'jia-xu', gold: 1500, pauseNotice: false }),
    persons: createLiubiao196State(196).persons.map((person) => person.id === 'jia-xu'
      ? { ...person, factionId: 'zhang-xiu', charisma: 70, captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person),
    playerPersonId: 'liu-biao'
  };
  const npcAfter = applyLiubiao196Command(npcBefore, { type: 'advance-day' });
  assert.equal(personOf(npcAfter, 'jia-xu').captive, null);
  assert.equal(newLogs(npcAfter, npcBefore).some((entry) => entry.includes('30日届满')), true);
  const playerAfter = applyLiubiao196Command(makePayRansomState({ gold: 700, pauseNotice: false }), { type: 'advance-day' });
  assert.equal(personOf(playerAfter, 'liu-biao').captive, null);
  assert.equal(newLogs(playerAfter, makePayRansomState({ gold: 700, pauseNotice: false })).some((entry) => entry.includes('索赎')), true);
});

test('缴纳赎金 TC-21 恰一事件：缴纳/届满索赎各一 release、届满处斩一 execution（AC-9/B21/U8）', () => {
  const paidBefore = makePayRansomState({ gold: 1500 });
  const paid = applyLiubiao196Command(paidBefore, { type: 'pay-ransom' });
  assert.equal(new Set(memoriesOfType(paid, paidBefore, 'release').map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}`)).size, 1);
  assert.equal(memoriesOfType(paid, paidBefore, 'execution').length, 0);
  const ransomBefore = makePayRansomState({ gold: 1000, pauseNotice: false });
  const ransomed = applyLiubiao196Command(ransomBefore, { type: 'advance-day' });
  assert.equal(new Set(memoriesOfType(ransomed, ransomBefore, 'release').map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}`)).size, 1);
  const executeBefore = makePayRansomState({ gold: 699, pauseNotice: false });
  const executed = applyLiubiao196Command(executeBefore, { type: 'advance-day' });
  const executionEvents = new Set(memoriesOfType(executed, executeBefore, 'execution').map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.cityId}`));
  assert.equal(executionEvents.size, 1);
  assert.equal([...executionEvents][0], 'cao-cao|liu-biao|xiangyang');
  const kinds = new Set(['battle-complete', 'diplomacy', 'event', 'ambition-complete', 'succession-choice', 'person-event']);
  for (const notice of executed.notifications) assert.equal(kinds.has(notice.kind), true);
});

// ===== Gap 21.13 / 21.14：身份即时推导 + 仕官 / 下野（spec/identity-derivation-service-retire-21-13-14.md，TC-1–TC-24）=====
type IdentityRoninOptions = { favor?: number; reputation?: number; lordId?: string | null; cityId?: string; ownerFactionId?: string };
type IdentityOfficerOptions = { favor?: number; reputation?: number; office?: Liubiao196Office; lordId?: string | null };

// v25 整档校验要求每个非玩家势力君主都有活动野望；改君主后必须同步补条目。
function withRulerAmbition(state: Liubiao196State, holderPersonId: string | null): Liubiao196State {
  if (holderPersonId === null || state.rulerAmbitions.some((item) => item.holderPersonId === holderPersonId)) return state;
  return {
    ...state,
    rulerAmbitions: [...state.rulerAmbitions, {
      holderPersonId, id: 'AMB-L-03', title: '广积粮草', generatedIdentity: 'ruler',
      generatedDate: { ...state.date }, chain: 1, targetRegion: null, targetValue: 100,
      status: 'active', completedDate: null
    }]
  };
}
// 经 v25 存读档验证夹具合法，并经统一包装刷新情报快照（玩家为浪人时观察口径变化），
// 借一条临时通知的 acknowledge 走包装：不写 log、不写记忆、不改其它字段。
function validatedIdentityState(state: Liubiao196State): Liubiao196State {
  const validated = deserializeLiubiao196State(serializeLiubiao196State(state));
  const withNotice: Liubiao196State = {
    ...validated,
    notifications: [...validated.notifications, { id: '__identity_refresh__', kind: 'event', title: '临时', pause: false }]
  };
  return applyLiubiao196Command(withNotice, { type: 'acknowledge-notification', notificationId: '__identity_refresh__' });
}

// 玩家转浪人：势力君主改由存活武将担任、顶层君主置空、当前野望改 earn-merit，使夹具通过 v25 整档校验。
function makeRoninPlayerState(options: IdentityRoninOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const lordId = options.lordId === undefined ? 'cai-mao' : options.lordId;
  const cityId = options.cityId ?? 'xiangyang';
  const ownerFactionId = options.ownerFactionId ?? 'liu-biao';
  const favorFrom = lordId ?? 'cai-mao';
  const relations = options.favor === undefined ? initial.personRelations
    : initial.personRelations.filter((relation) => !(relation.fromPersonId === favorFrom && relation.toPersonId === 'liu-biao'))
      .concat({ fromPersonId: favorFrom, toPersonId: 'liu-biao', favor: options.favor, trust: 70 });
  return validatedIdentityState(withRulerAmbition({
    ...initial,
    rulerPersonId: null,
    ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null },
    cities: initial.cities.map((city) => city.id === cityId ? { ...city, ownerFactionId } : city),
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, rulerPersonId: lordId, designatedHeirPersonId: 'liu-qi' } : faction),
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, factionId: null, office: 'none' as const, cityId, reputation: options.reputation ?? person.reputation }
      : person),
    personRelations: relations
  }, lordId));
}

// 玩家仍在 liu-biao 但非君主（势力君主改蔡瑁），顶层君主/野望维持原状。
function makeOfficerPlayerState(options: IdentityOfficerOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const lordId = options.lordId === undefined ? 'cai-mao' : options.lordId;
  const favorFrom = lordId ?? 'cai-mao';
  const relations = options.favor === undefined ? initial.personRelations
    : initial.personRelations.filter((relation) => !(relation.fromPersonId === favorFrom && relation.toPersonId === 'liu-biao'))
      .concat({ fromPersonId: favorFrom, toPersonId: 'liu-biao', favor: options.favor, trust: 70 });
  return validatedIdentityState(withRulerAmbition({
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: lordId } : faction),
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, office: options.office ?? 'administrator' as Liubiao196Office, reputation: options.reputation ?? person.reputation }
      : person),
    personRelations: relations
  }, lordId));
}

// 合法执行失败（threshold-not-met）：不抛、整份状态深度不变。
function assertSoftFailureUnchanged(before: Liubiao196State, command: Liubiao196Command) {
  const snapshot = structuredClone(before);
  const after = applyLiubiao196Command(before, command);
  assert.deepEqual(after, snapshot, '合法执行失败必须整份状态深度不变');
  assert.deepEqual(before, snapshot);
}
function rejectionReason(before: Liubiao196State, command: Liubiao196Command): string {
  try { applyLiubiao196Command(before, command); } catch (error) { return error instanceof Error ? error.message : String(error); }
  return '';
}
function assertRejected(before: Liubiao196State, command: Liubiao196Command, reasonCode: string) {
  const snapshot = structuredClone(before);
  const message = rejectionReason(before, command);
  assert.ok(message.length > 0, `命令应原子拒绝：${reasonCode}`);
  assert.ok(message.includes(reasonCode), `拒绝原因应含 ${reasonCode}，实际：${message}`);
  assert.deepEqual(before, snapshot);
}

test('身份推导 TC-1：纯函数按 ronin/ruler/officer/null 推导，状态与 RNG 不变', () => {
  const initial = createLiubiao196State(196);
  const before = structuredClone(initial);
  const ronin: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: 'kuai-yue' } : faction),
    persons: initial.persons.map((person) => person.id === 'jia-xu' ? { ...person, factionId: null }
      : person.id === 'wen-pin' ? { ...person, status: 'deceased' as const, deathDate: { ...initial.date } } : person)
  };
  assert.equal(getLiubiao196PersonIdentity(ronin, 'jia-xu'), 'ronin');
  assert.equal(getLiubiao196PersonIdentity(ronin, 'kuai-yue'), 'ruler');
  assert.equal(getLiubiao196PersonIdentity(ronin, 'cai-mao'), 'officer');
  assert.equal(getLiubiao196PersonIdentity(ronin, 'no-one'), null);
  assert.equal(getLiubiao196PersonIdentity(ronin, 'wen-pin'), null);
  assert.equal(getLiubiao196PersonIdentity(ronin, 'jia-xu'), 'ronin');
  assert.deepEqual(before, initial);
  assert.equal(before.rngState, initial.rngState);
});

test('玩家势力 TC-2：开局君主为 liu-biao，浪人玩家为 null', () => {
  assert.equal(getLiubiao196PlayerFactionId(createLiubiao196State(196)), 'liu-biao');
  assert.equal(getLiubiao196PlayerFactionId(makeRoninPlayerState()), null);
});

test('关联回退 TC-3：无玩家势力时不按势力比较，回退为玩家本人', () => {
  const state = makeRoninPlayerState();
  assert.equal(getLiubiao196IsRelatedToPlayerFaction(state, 'liu-biao', 'cai-mao'), false);
  assert.equal(getLiubiao196IsRelatedToPlayerFaction(state, null, state.playerPersonId), true);
  const officerState = makeOfficerPlayerState();
  assert.equal(getLiubiao196IsRelatedToPlayerFaction(officerState, 'liu-biao', 'cai-mao'), true);
  assert.equal(getLiubiao196IsRelatedToPlayerFaction(officerState, 'cao-cao', 'cai-mao'), false);
});

test('仕官 TC-4 好感路径（§7 用例 6）：好感 50/名望 150 成功，只写所属/忠诚/官职 + 一 log 一 recruitment', () => {
  const before = makeRoninPlayerState({ favor: 50, reputation: 150 });
  const preview = getLiubiao196ServePreview(before);
  assert.equal(preview.available, true);
  assert.equal(preview.disabledReason, null);
  assert.equal(preview.identity, 'ronin');
  assert.equal(preview.targetFactionName, '刘表');
  assert.equal(preview.lordName, '蔡瑁');
  assert.equal(preview.currentFavor, 50);
  assert.equal(preview.favorThreshold, 50);
  assert.equal(preview.reputation, 150);
  assert.equal(preview.reputationThreshold, 200);
  assert.equal(preview.loyalty, 70);
  const snapshot = structuredClone(before);
  const after = applyLiubiao196Command(before, { type: 'serve-faction' });
  assert.deepEqual(before, snapshot);
  const actor = personOf(after, 'liu-biao');
  assert.equal(actor.factionId, 'liu-biao');
  assert.equal(actor.loyalty, 70);
  assert.equal(actor.office, 'none');
  assert.equal(actor.cityId, 'xiangyang');
  assert.equal(actor.reputation, 150);
  assert.equal(getLiubiao196PersonIdentity(after, 'liu-biao'), 'officer');
  const logs = after.log.slice(before.log.length);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /仕官/);
  assert.match(logs[0], /刘表/);
  const memories = after.personMemories.slice(before.personMemories.length);
  assert.ok(memories.length > 0);
  assert.equal(memories.every((memory) => memory.eventType === 'recruitment' && memory.importance === 1
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'liu-biao' && memory.cityId === 'xiangyang'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.eventType}`)).size, 1);
  for (const key of Object.keys(before) as (keyof Liubiao196State)[]) {
    if (key === 'persons' || key === 'personMemories' || key === 'log' || key === 'intelligenceReports') continue;
    assert.deepEqual(after[key], before[key], `state.${key} must stay unchanged`);
  }
  for (const other of before.persons) {
    if (other.id === 'liu-biao') continue;
    assert.deepEqual({ ...personOf(after, other.id), nextMemorySequence: other.nextMemorySequence }, other);
  }
});

test('仕官 TC-5 名望路径：好感 49/名望 200 取 >= 相等边界成功，好感与名望不变', () => {
  const before = makeRoninPlayerState({ favor: 49, reputation: 200 });
  const after = applyLiubiao196Command(before, { type: 'serve-faction' });
  const actor = personOf(after, 'liu-biao');
  assert.equal(actor.factionId, 'liu-biao');
  assert.equal(actor.loyalty, 70);
  assert.equal(actor.reputation, 200);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'liu-biao').favor, 49);
  assert.equal(getLiubiao196ServePreview(before).meetsThreshold, true);
  assert.equal(getLiubiao196ServePreview(before).meetsFavor, false);
  assert.equal(getLiubiao196ServePreview(before).meetsReputation, true);
});

test('仕官 TC-6 阈值不足为合法执行失败：49/199 与 40/150 状态深度不变、无 log、原因码可区分', () => {
  for (const options of [{ favor: 49, reputation: 199 }, { favor: 40, reputation: 150 }]) {
    const before = makeRoninPlayerState(options);
    const preview = getLiubiao196ServePreview(before);
    assert.equal(preview.available, false);
    assert.equal(preview.disabledReason, 'threshold-not-met');
    assertSoftFailureUnchanged(before, { type: 'serve-faction' });
  }
});

test('仕官 TC-7 资格拒绝：武将与君主均为 not-ronin，状态深度不变', () => {
  const officer = makeOfficerPlayerState();
  assert.equal(getLiubiao196ServeEligibility(officer, officer.playerPersonId).reason, 'not-ronin');
  assertRejected(officer, { type: 'serve-faction' }, 'not-ronin');
  const ruler = createLiubiao196State(196);
  assertRejected(ruler, { type: 'serve-faction' }, 'not-ronin');
});

test('仕官 TC-8 资格拒绝：在途/重病/被俘分别给出稳定原因码', () => {
  const ronin = makeRoninPlayerState();
  const inTransfer: Liubiao196State = {
    ...ronin,
    personTransfers: [{ id: 'pt-identity', factionId: 'liu-biao', personId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye', route: ['xiangyang', 'xinye'], remainingDays: 1 }]
  };
  // 在途/出征引用与浪人身份在 v25 下互斥，此处为明确标注的非法夹具，仅用于断言拒绝路径。
  assertRejected(inTransfer, { type: 'serve-faction' }, 'in-transit');
  const asCommander: Liubiao196State = {
    ...ronin,
    campaigns: [{ id: 'camp-identity', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 1, trainingAtLaunch: 50 }]
  };
  assertRejected(asCommander, { type: 'serve-faction' }, 'in-transit');
  const asDeputy: Liubiao196State = { ...asCommander, campaigns: [{ ...asCommander.campaigns[0]!, commanderId: 'cai-mao', deputyId: 'liu-biao' }] };
  assertRejected(asDeputy, { type: 'serve-faction' }, 'in-transit');
  const severe: Liubiao196State = {
    ...ronin,
    persons: ronin.persons.map((person) => person.id === 'liu-biao' ? { ...person, health: 'severe' as const } : person)
  };
  assertRejected(severe, { type: 'serve-faction' }, 'severe-health');
  const captive: Liubiao196State = {
    ...ronin,
    persons: ronin.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { ...ronin.date } } } : person)
  };
  assertRejected(captive, { type: 'serve-faction' }, 'captive');
});

test('仕官 TC-9 资格拒绝：无势力/无存活君主分别为 no-owner-faction / no-living-ruler', () => {
  const noLord = makeRoninPlayerState({ lordId: null });
  assertRejected(noLord, { type: 'serve-faction' }, 'no-living-ruler');
  // 君主已故与不存在的城主势力在 v25 下均属非法夹具，仅用于断言拒绝路径。
  const deadLord = makeRoninPlayerState();
  const deadLordState: Liubiao196State = {
    ...deadLord,
    persons: deadLord.persons.map((person) => person.id === 'cai-mao' ? { ...person, status: 'deceased' as const, deathDate: { ...deadLord.date } } : person)
  };
  assertRejected(deadLordState, { type: 'serve-faction' }, 'no-living-ruler');
  const noOwner: Liubiao196State = {
    ...deadLord,
    cities: deadLord.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'ghost-faction' } : city)
  };
  assertRejected(noOwner, { type: 'serve-faction' }, 'no-owner-faction');
});

test('仕官 TC-10 浪人驻原俘获城：目标势力取当前城主而非旧势力', () => {
  const base = makeRoninPlayerState({ reputation: 150, favor: 50 });
  const capturedCity: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'cao-cao' } : city)
  };
  const preview = getLiubiao196ServePreview(capturedCity);
  assert.equal(preview.targetFactionName, '曹操');
  const after = applyLiubiao196Command(capturedCity, { type: 'serve-faction' });
  assert.equal(personOf(after, 'liu-biao').factionId, 'cao-cao');
});

test('下野 TC-11 成功（§5.4）：字段/好感−30/名望−20/一 log 无记忆，身份即时变浪人', () => {
  const before = makeOfficerPlayerState({ favor: 60, reputation: 100, office: 'administrator' });
  const preview = getLiubiao196RetirePreview(before);
  assert.equal(preview.available, true);
  assert.equal(preview.identity, 'officer');
  assert.equal(preview.originalFactionName, '刘表');
  assert.equal(preview.originalLordName, '蔡瑁');
  assert.equal(preview.currentFavor, 60);
  assert.equal(preview.favorDelta, -30);
  assert.equal(preview.resultFavor, 30);
  assert.equal(preview.currentReputation, 100);
  assert.equal(preview.reputationDelta, -20);
  assert.equal(preview.resultReputation, 80);
  assert.equal(preview.loyaltyUnchanged, true);
  const snapshot = structuredClone(before);
  const after = applyLiubiao196Command(before, { type: 'retire-from-faction' });
  assert.deepEqual(before, snapshot);
  const actor = personOf(after, 'liu-biao');
  assert.equal(actor.factionId, null);
  assert.equal(actor.office, 'none');
  assert.equal(actor.reputation, 80);
  assert.equal(actor.cityId, 'xiangyang');
  assert.equal(actor.loyalty, personOf(before, 'liu-biao').loyalty);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'liu-biao').favor, 30);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'liu-biao').trust, 70);
  assert.equal(getLiubiao196PersonIdentity(after, 'liu-biao'), 'ronin');
  const logs = after.log.slice(before.log.length);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /下野/);
  assert.match(logs[0], /名望 100 → 80/);
  assert.deepEqual(after.personMemories, before.personMemories);
});

test('下野 TC-12 clamp 边界：名望 10→0、好感 10→0，不越界', () => {
  const before = makeOfficerPlayerState({ favor: 10, reputation: 10 });
  const after = applyLiubiao196Command(before, { type: 'retire-from-faction' });
  assert.equal(personOf(after, 'liu-biao').reputation, 0);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'liu-biao').favor, 0);
  assert.equal(getLiubiaoPersonRelation(after, 'cai-mao', 'liu-biao').trust, 70);
});

test('下野 TC-13 资格拒绝：君主/浪人 not-officer，在途主副将 campaign-reference', () => {
  assertRejected(createLiubiao196State(196), { type: 'retire-from-faction' }, 'not-officer');
  assertRejected(makeRoninPlayerState(), { type: 'retire-from-faction' }, 'not-officer');
  const officer = makeOfficerPlayerState();
  const asCommander: Liubiao196State = {
    ...officer,
    campaigns: [{ id: 'camp-retire', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng', commanderId: 'liu-biao', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 1, trainingAtLaunch: 50 }]
  };
  assert.equal(getLiubiao196RetireEligibility(asCommander, 'liu-biao').reason, 'campaign-reference');
  assertRejected(asCommander, { type: 'retire-from-faction' }, 'campaign-reference');
  const asDeputy: Liubiao196State = { ...asCommander, campaigns: [{ ...asCommander.campaigns[0]!, commanderId: 'cai-mao', deputyId: 'liu-biao' }] };
  assertRejected(asDeputy, { type: 'retire-from-faction' }, 'campaign-reference');
});

test('下野 TC-14 引用闭包：继承人/顶层继承人置 null、野望条目移除，顶层君主不变且 v25 往返', () => {
  const base = makeOfficerPlayerState();
  const holder = base.ambition as Liubiao196State['rulerAmbitions'][number];
  const before: Liubiao196State = {
    ...base,
    rulerAmbitions: [...base.rulerAmbitions, { ...holder, id: 'AMB-L-02', title: '开疆拓土', targetRegion: null, targetValue: 5, status: 'active', completedDate: null }],
    factions: base.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, designatedHeirPersonId: 'liu-biao' } : faction),
    designatedHeirPersonId: 'liu-biao'
  };
  // 注：v25 校验禁止同一持有者同时拥有顶层活动野望与 rulerAmbitions 条目，故本夹具的
  // 「指向玩家的 rulerAmbitions」在输入态不可能整档合法；这是为 §7 用例 9 构造的边界夹具，
  // 仅要求命令产出状态合法（闭包清理后不再重复），不拿非法输入证明合法性。
  const after = applyLiubiao196Command(before, { type: 'retire-from-faction' });
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.designatedHeirPersonId, null);
  assert.equal(after.designatedHeirPersonId, null);
  assert.equal(after.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'liu-biao'), false);
  assert.equal(after.rulerAmbitions.length, base.rulerAmbitions.length);
  assert.equal(after.playerPersonId, base.playerPersonId);
  assert.equal(after.rulerPersonId, base.rulerPersonId);
  assert.deepEqual(after.ambition, before.ambition);
  assert.equal(after.notifications.some((notice) => notice.kind === 'succession-choice'), false);
  assert.equal(deserializeLiubiao196State(serializeLiubiao196State(after)).version, 29);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('下野 TC-15 无存活原君主：仍成功跳过 −30、关系深度不变且 log 注明', () => {
  const before = makeOfficerPlayerState({ lordId: null, favor: 60, reputation: 100 });
  const preview = getLiubiao196RetirePreview(before);
  assert.equal(preview.available, true);
  assert.equal(preview.skipFavorChange, true);
  assert.equal(preview.currentFavor, null);
  const after = applyLiubiao196Command(before, { type: 'retire-from-faction' });
  assert.equal(personOf(after, 'liu-biao').factionId, null);
  assert.equal(personOf(after, 'liu-biao').reputation, 80);
  assert.deepEqual(after.personRelations, before.personRelations);
  assert.match(after.log.slice(before.log.length)[0], /跳过好感变更/);
});

test('原子与确定性 TC-16/TC-17：输入不变、失败深度相等、同状态同命令输出深度相等', () => {
  for (const before of [makeRoninPlayerState({ favor: 50, reputation: 150 }), makeOfficerPlayerState({ favor: 60, reputation: 100 })]) {
    const snapshot = structuredClone(before);
    const command: Liubiao196Command = before.persons.find((person) => person.id === before.playerPersonId)!.factionId === null
      ? { type: 'serve-faction' } : { type: 'retire-from-faction' };
    const after = applyLiubiao196Command(before, command);
    assert.deepEqual(before, snapshot);
    assert.deepEqual(applyLiubiao196Command(structuredClone(before), command), after);
  }
  assertSoftFailureUnchanged(makeRoninPlayerState({ favor: 49, reputation: 199 }), { type: 'serve-faction' });
  const rejected = makeOfficerPlayerState();
  const rejectedSnapshot = structuredClone(rejected);
  assert.throws(() => applyLiubiao196Command(rejected, { type: 'serve-faction' }));
  assert.deepEqual(rejected, rejectedSnapshot);
});

test('存档往返 TC-18：仕官/下野/闭包成功结果均通过 v25，零迁移', () => {
  const served = applyLiubiao196Command(makeRoninPlayerState({ favor: 50, reputation: 150 }), { type: 'serve-faction' });
  const retired = applyLiubiao196Command(makeOfficerPlayerState({ favor: 60, reputation: 100 }), { type: 'retire-from-faction' });
  const base = makeOfficerPlayerState();
  const holder = base.ambition as Liubiao196State['rulerAmbitions'][number];
  const closure = applyLiubiao196Command({
    ...base,
    rulerAmbitions: [...base.rulerAmbitions, { ...holder, id: 'AMB-L-02', title: '开疆拓土', targetRegion: null, targetValue: 5, status: 'active', completedDate: null }],
    factions: base.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, designatedHeirPersonId: 'liu-biao' } : faction),
    designatedHeirPersonId: 'liu-biao'
  }, { type: 'retire-from-faction' });
  for (const state of [served, retired, closure]) {
    assert.equal(state.version, 29);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  }
  assert.equal(personOf(served, 'liu-biao').reputation, 150);
  assert.equal(personOf(retired, 'liu-biao').reputation, 80);
});

test('既有命令区分 TC-19：下野后浪人不得触发出征/征募/外交，仕官不串登用数值', () => {
  const retired = applyLiubiao196Command(makeOfficerPlayerState({ favor: 60, reputation: 100 }), { type: 'retire-from-faction' });
  const before = structuredClone(retired);
  assert.throws(() => applyLiubiao196Command(retired, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: '', infantry: 100, cavalry: 0, navy: 0, food: 100
  }));
  assert.throws(() => applyLiubiao196Command(retired, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 10, cavalry: 0, officerId: 'liu-biao' }));
  // FR-9 明确不改顶层 rulerPersonId，故既有 propose-diplomacy 守卫口径不变（野望/无势力分支属 21.16）。
  const proposed = applyLiubiao196Command(retired, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'alliance' });
  assert.equal(proposed.proposals.length, retired.proposals.length + 1);
  assert.deepEqual(retired, before);
  const served = applyLiubiao196Command(makeRoninPlayerState({ favor: 50, reputation: 150 }), { type: 'serve-faction' });
  assert.equal(personOf(served, 'liu-biao').loyalty, 70);
  assert.equal(getLiubiaoPersonRelation(served, 'cai-mao', 'liu-biao').favor, 50);
  assert.equal(served.persons.some((person) => person.id === 'liu-biao' && person.captive !== null), false);
});

test('资源与天数 TC-20：两命令均不耗金粮/天数/RNG、不改城市数值/通知/冷却', () => {
  const serveBefore = makeRoninPlayerState({ favor: 50, reputation: 150 });
  const served = applyLiubiao196Command(serveBefore, { type: 'serve-faction' });
  const retireBefore = makeOfficerPlayerState({ favor: 60, reputation: 100 });
  const retired = applyLiubiao196Command(retireBefore, { type: 'retire-from-faction' });
  for (const [before, after] of [[serveBefore, served], [retireBefore, retired]] as const) {
    assert.deepEqual(after.factions.map((faction) => faction.resources), before.factions.map((faction) => faction.resources));
    assert.deepEqual(after.cities, before.cities);
    assert.deepEqual(after.date, before.date);
    assert.equal(after.rngState, before.rngState);
    assert.deepEqual(after.notifications, before.notifications);
    assert.deepEqual(after.personActionCooldowns, before.personActionCooldowns);
  }
});

test('身份 helper 可见消费者 TC-24：资格检查实际调用身份推导，错误身份被命令拒绝', () => {
  const source = readFileSync('src/simulation/liubiao196.ts', 'utf8');
  assert.match(source, /function getLiubiao196CommonPersonalEligibility[\s\S]*?getLiubiao196PersonIdentity/);
  assert.match(source, /getLiubiao196ServeEligibility\(state, state\.playerPersonId\)/);
  assert.match(source, /getLiubiao196RetireEligibility\(state, state\.playerPersonId\)/);
  assert.match(source, /if \(command\.type === 'serve-faction'\) return serveFaction\(state\)/);
  assert.match(source, /if \(command\.type === 'retire-from-faction'\) return retireFromFaction\(state\)/);
  const ronin = makeRoninPlayerState();
  assert.equal(getLiubiao196ServeEligibility(ronin, ronin.playerPersonId).identity, 'ronin');
  assert.equal(getLiubiao196RetireEligibility(ronin, ronin.playerPersonId).reason, 'not-officer');
  const officer = makeOfficerPlayerState();
  assert.equal(getLiubiao196RetireEligibility(officer, officer.playerPersonId).identity, 'officer');
  assert.equal(getLiubiao196ServeEligibility(officer, officer.playerPersonId).reason, 'not-ronin');
});

// ===== Gap 21.15 起兵（浪人）/ 自立（武将）（spec/rise-in-arms-21-15.md，TC-1–TC-25）=====
// 合成夹具全部经 v25 存读档校验；成功命令会写顶层 rulerPersonId = playerPersonId，
// 因此 ambition 必须保持 AMB-L-01（holderPersonId = playerPersonId），否则 legacy earn-merit 分支无法通过校验（U12）。
type PoliticalRole = 'ronin' | 'officer' | 'ruler';
type PoliticalOptions = {
  reputation?: number; mobilized?: number; favor?: number; tension?: boolean;
  lordId?: string | null; noLord?: boolean;
  campaignTarget?: string; transferTarget?: string; armyCity?: string; homeCityOwner?: string;
  rebelIdExists?: boolean; onlyOneCity?: boolean; withTreaty?: boolean;
  transit?: 'transfer' | 'commander' | 'deputy';
  health?: Liubiao196Person['health']; captive?: boolean;
  office?: Liubiao196Office; doctrine?: Liubiao196Faction['doctrine'];
};

// 借临时通知的 acknowledge 走统一包装刷新情报快照，使合成夹具成为包装的不动点（拒绝用例深度相等断言成立）。
function validatedPoliticalState(state: Liubiao196State): Liubiao196State {
  const validated = deserializeLiubiao196State(serializeLiubiao196State(state));
  const withNotice: Liubiao196State = {
    ...validated,
    notifications: [...validated.notifications, { id: '__political_refresh__', kind: 'event', title: '临时', pause: false }]
  };
  return applyLiubiao196Command(withNotice, { type: 'acknowledge-notification', notificationId: '__political_refresh__' });
}

function makePoliticalState(role: PoliticalRole = 'ronin', options: PoliticalOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const playerId = initial.playerPersonId;
  const cityId = 'xiangyang';
  const lordId = options.noLord ? null : options.lordId === undefined ? 'cai-mao' : options.lordId;
  const factionRulerId = role === 'ruler' ? playerId : lordId;
  // U12：顶层君主镜像恒为 playerPersonId，使 AMB-L-*（holder=player）通过 v25 校验；
  // 身份仍由 factionId 即时推导（浪人 factionId=null / 武将 faction ruler=他人），与顶层镜像无关。
  const topRulerId = playerId;
  const tension = options.tension !== false;

  const rulerAmbitions: Liubiao196State['rulerAmbitions'] = factionRulerId !== null && factionRulerId !== playerId
    && !initial.rulerAmbitions.some((item) => item.holderPersonId === factionRulerId)
    ? [...initial.rulerAmbitions, {
      holderPersonId: factionRulerId, id: 'AMB-L-03', title: '广积粮草', generatedIdentity: 'ruler',
      generatedDate: { ...initial.date }, chain: 1, targetRegion: null, targetValue: 100,
      status: 'active', completedDate: null
    }] : initial.rulerAmbitions;

  let cities: Liubiao196State['cities'] = initial.cities.map((city) => city.id === cityId
    ? { ...city, mobilizedPopulationPercent: options.mobilized ?? 20 } : city);
  if (options.homeCityOwner) cities = cities.map((city) => city.id === cityId ? { ...city, ownerFactionId: options.homeCityOwner! } : city);
  if (options.onlyOneCity) {
    cities = cities.map((city) => city.ownerFactionId === 'liu-biao' && city.id !== cityId
      ? { ...city, ownerFactionId: 'huang-zu' } : city);
  }

  let factions: Liubiao196State['factions'] = initial.factions.map((faction) => faction.id === 'liu-biao'
    ? { ...faction, rulerPersonId: factionRulerId, doctrine: options.doctrine ?? faction.doctrine } : faction);
  if (options.rebelIdExists) factions = [...factions, {
    id: `rebel-${playerId}`, name: '既有叛军', doctrine: 'local', rulerPersonId: null,
    designatedHeirPersonId: null, resources: { gold: 0, food: 0 }
  }];

  const persons: Liubiao196State['persons'] = initial.persons.map((person) => person.id === playerId ? {
    ...person,
    factionId: role === 'ronin' ? null : person.factionId,
    office: role === 'ronin' ? 'none' : role === 'officer' ? (options.office ?? 'administrator') : person.office,
    health: options.health ?? person.health,
    captive: options.captive ? { byFactionId: 'huang-zu', cityId, sinceDate: { ...initial.date } } : person.captive,
    reputation: options.reputation ?? person.reputation
  } : person);

  const favorFrom = factionRulerId ?? 'cai-mao';
  const personRelations: Liubiao196State['personRelations'] = options.favor === undefined ? initial.personRelations
    : initial.personRelations.filter((relation) => !(relation.fromPersonId === favorFrom && relation.toPersonId === playerId))
      .concat({ fromPersonId: favorFrom, toPersonId: playerId, favor: options.favor, trust: 70 });

  let campaigns: Liubiao196State['campaigns'] = options.campaignTarget ? [{
    id: 'political-campaign', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: options.campaignTarget,
    commanderId: 'zhang-xiu', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100,
    remainingDays: 3, trainingAtLaunch: 50
  }] : [];
  // 调兵 transfers 与静态 armies 各自独立构造，用于证明 TC-5 中二者都不计入「在途出征目标」。
  const transfers: Liubiao196State['transfers'] = options.transferTarget ? [{
    id: 'political-troop-transfer', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: options.transferTarget,
    route: ['xinye', options.transferTarget], infantry: 10, cavalry: 0, navy: 0, food: 10, remainingDays: 1
  }] : [];
  const armies: Liubiao196State['armies'] = options.armyCity ? [{
    id: 'political-army', factionId: 'liu-biao', cityId: options.armyCity, commanderId: 'cai-mao',
    infantry: 10, cavalry: 0, navy: 0, food: 10, morale: 50
  }] : [];
  let personTransfers: Liubiao196State['personTransfers'] = [];
  if (options.transit === 'transfer') personTransfers = [...personTransfers, {
    id: 'political-person-transit', factionId: 'liu-biao', personId: playerId, fromCityId: cityId,
    targetCityId: 'xinye', route: [cityId, 'xinye'], remainingDays: 1
  }];
  if (options.transit === 'commander' || options.transit === 'deputy') campaigns = [...campaigns, {
    id: 'political-transit-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: options.transit === 'commander' ? playerId : 'cai-mao',
    deputyId: options.transit === 'deputy' ? playerId : null,
    infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 1, trainingAtLaunch: 50
  }];
  const treaties: Liubiao196State['treaties'] = options.withTreaty ? [{
    id: 'political-treaty', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', kind: 'peace', formedDate: { ...initial.date }
  }] : initial.treaties;

  return validatedPoliticalState({
    ...initial,
    rulerPersonId: topRulerId,
    ambition: initial.ambition,
    rulerAmbitions,
    historicalEvent: tension
      ? { ...initial.historicalEvent, status: 'active' as const, checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } }
      : initial.historicalEvent,
    cities, factions, persons, personRelations, campaigns, personTransfers, transfers, armies, treaties
  });
}

function politicalActor(state: Liubiao196State) { return state.persons.find((item) => item.id === state.playerPersonId)!; }
function politicalCity(state: Liubiao196State) { return state.cities.find((item) => item.id === 'xiangyang')!; }
function assertNewFaction(state: Liubiao196State) {
  const id = `rebel-${state.playerPersonId}`;
  const faction = state.factions.find((item) => item.id === id);
  assert.ok(faction, `新势力 ${id} 必须存在`);
  assert.equal(state.factions.filter((item) => item.id === id).length, 1);
  return faction!;
}
function assertOnlyOccupationMemory(before: Liubiao196State, after: Liubiao196State) {
  const memories = after.personMemories.slice(before.personMemories.length);
  assert.ok(memories.length > 0, 'occupation 记忆事件必须写入');
  assert.equal(memories.every((memory) => memory.eventType === 'occupation' && memory.importance === 2
    && memory.actorPersonId === before.playerPersonId && memory.targetPersonId === null && memory.cityId === 'xiangyang'), true);
  assert.equal(new Set(memories.map((memory) => `${memory.actorPersonId}|${memory.targetPersonId}|${memory.eventType}|${memory.cityId}`)).size, 1);
}

test('起兵 TC-1 成功（§7 用例 7 数值）：名望 300/治安 50 → 城归新势力、守军 600、金 300/粮 600、一主 log 一撤离 log 一 occupation', () => {
  const before = makePoliticalState('ronin', { reputation: 300, mobilized: 20 });
  assert.equal(getLiubiao196CityPublicOrder(politicalCity(before), true), 50);
  assert.equal(getLiubiao196PersonIdentity(before, before.playerPersonId), 'ronin');
  assert.equal(getLiubiao196RiseEligibility(before, before.playerPersonId).ok, true);
  const snapshot = structuredClone(before);
  const after = applyLiubiao196Command(before, { type: 'rise-in-arms' });
  assert.deepEqual(before, snapshot);
  const faction = assertNewFaction(after);
  assert.equal(faction.name, '刘表');
  assert.equal(faction.doctrine, 'wodao');
  assert.equal(faction.rulerPersonId, before.playerPersonId);
  assert.equal(faction.designatedHeirPersonId, null);
  assert.deepEqual(faction.resources, { gold: 300, food: 600 });
  const city = politicalCity(after);
  assert.equal(city.ownerFactionId, faction.id);
  assert.equal(city.welfare, 0, 'rise-in-arms preserves the city welfare field');
  assert.equal(city.fixedGarrison, 0);
  assert.deepEqual(city.movableGarrison, { infantry: 600, cavalry: 0, navy: 0 });
  assert.equal(liubiao196TroopsTotal(city.movableGarrison), 600);
  assert.equal(politicalActor(after).factionId, faction.id);
  assert.equal(getLiubiao196PersonIdentity(after, after.playerPersonId), 'ruler');
  assert.equal(getLiubiao196PlayerFactionId(after), faction.id);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.equal(after.rulerPersonId, before.playerPersonId);
  assert.deepEqual(after.cities.filter((item) => item.id !== 'xiangyang'), before.cities.filter((item) => item.id !== 'xiangyang'));
  assert.deepEqual(after.factions.find((item) => item.id === 'liu-biao')!.resources, before.factions.find((item) => item.id === 'liu-biao')!.resources);
  const logs = after.log.slice(before.log.length);
  assert.equal(logs.filter((item) => item.includes('起兵：')).length, 1);
  assert.equal(logs.filter((item) => item.includes('撤离')).length > 0, true);
  assertOnlyOccupationMemory(before, after);
  assert.deepEqual(after.date, before.date);
  assert.equal(after.rngState, before.rngState);
  assert.deepEqual(after.notifications, before.notifications);
});

test('起兵 TC-2 资格拒绝：身份/重病/被俘/在途/id 冲突分别给出稳定原因码，输入深度不变', () => {
  const command = { type: 'rise-in-arms' } as const;
  assertRejected(makePoliticalState('ruler'), command, 'not-ronin');
  assertRejected(makePoliticalState('officer'), command, 'not-ronin');
  assertRejected(makePoliticalState('ronin', { health: 'severe' }), command, 'severe-health');
  assertRejected(makePoliticalState('ronin', { captive: true }), command, 'captive');
  // personTransfers 要求 person.factionId 与记录一致，故用武将夹具；通用资格检查先于身份判定，仍得 in-transit。
  assertRejected(makePoliticalState('officer', { transit: 'transfer' }), command, 'in-transit');
  assertRejected(makePoliticalState('officer', { transit: 'commander' }), command, 'in-transit');
  assertRejected(makePoliticalState('officer', { transit: 'deputy' }), command, 'in-transit');
  assertRejected(makePoliticalState('ronin', { reputation: 300, rebelIdExists: true }), command, 'rebel-id-exists');
});

test('起兵 TC-3/TC-4 条件不满足：名望 299、治安 51/100 均为合法执行失败且原因码可区分', () => {
  const lowRep = makePoliticalState('ronin', { reputation: 299, mobilized: 20 });
  assertSoftFailureUnchanged(lowRep, { type: 'rise-in-arms' });
  const lowRepPreview = getLiubiao196RiseInArmsPreview(lowRep);
  assert.equal(lowRepPreview.available, false);
  assert.equal(lowRepPreview.disabledReason, 'reputation-below-threshold');
  const order51 = makePoliticalState('ronin', { reputation: 300, mobilized: 19.5 });
  assert.equal(getLiubiao196CityPublicOrder(politicalCity(order51), true), 51);
  assertSoftFailureUnchanged(order51, { type: 'rise-in-arms' });
  assert.equal(getLiubiao196RiseEligibility(order51, order51.playerPersonId).reason, 'public-order-too-high');
  const order100 = makePoliticalState('ronin', { reputation: 300, mobilized: 0, tension: false });
  assert.equal(getLiubiao196CityPublicOrder(politicalCity(order100), false), 100);
  assertSoftFailureUnchanged(order100, { type: 'rise-in-arms' });
  assert.equal(getLiubiao196RiseInArmsPreview(order100).disabledReason, 'public-order-too-high');
});

test('起兵 TC-5 在途目标口径：仅 campaigns[].targetCityId 计入，transfers 与 armies 不计入', () => {
  const targeted = makePoliticalState('ronin', { reputation: 300, campaignTarget: 'xiangyang' });
  assertSoftFailureUnchanged(targeted, { type: 'rise-in-arms' });
  assert.equal(getLiubiao196RiseInArmsPreview(targeted).disabledReason, 'city-targeted-by-campaign');
  assert.equal(getLiubiao196RiseEligibility(targeted, targeted.playerPersonId).reason, 'city-targeted-by-campaign');
  const transferState = makePoliticalState('ronin', { reputation: 300, transferTarget: 'xiangyang' });
  assert.ok(assertNewFaction(applyLiubiao196Command(transferState, { type: 'rise-in-arms' })));
  const armyState = makePoliticalState('ronin', { reputation: 300, armyCity: 'xiangyang' });
  assert.equal(assertNewFaction(applyLiubiao196Command(armyState, { type: 'rise-in-arms' })).id, 'rebel-liu-biao');
});

test('起兵 TC-6 §5.2 撤离闭包：原势力人物撤离且保留官职，执行者留城；无其他城则转浪人并闭包', () => {
  const before = makePoliticalState('ronin', { reputation: 300, mobilized: 20 });
  const after = applyLiubiao196Command(before, { type: 'rise-in-arms' });
  for (const id of ['cai-mao', 'kuai-yue']) {
    const moved = after.persons.find((item) => item.id === id)!;
    const original = before.persons.find((item) => item.id === id)!;
    assert.notEqual(moved.cityId, 'xiangyang');
    assert.equal(moved.factionId, 'liu-biao');
    assert.equal(moved.office, original.office);
  }
  const actor = politicalActor(after);
  assert.equal(actor.cityId, 'xiangyang');
  assert.equal(actor.factionId, `rebel-${before.playerPersonId}`);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
  const noOtherCity = makePoliticalState('ronin', { reputation: 300, mobilized: 20, onlyOneCity: true });
  const evacuated = applyLiubiao196Command(noOtherCity, { type: 'rise-in-arms' });
  for (const id of ['cai-mao', 'kuai-yue']) {
    const moved = evacuated.persons.find((item) => item.id === id)!;
    assert.equal(moved.factionId, null);
    assert.equal(moved.office, 'none');
    assert.equal(moved.cityId, 'xiangyang');
  }
  assert.equal(evacuated.rulerPersonId, before.playerPersonId);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(evacuated)), evacuated);
});

test('起兵/自立 TC-7 好感 −50 clamp 与无君跳过：30/10 → 0，无君时关系深度不变且 log 注明', () => {
  for (const [role, command] of [['ronin', { type: 'rise-in-arms' }], ['officer', { type: 'declare-independence' }]] as const) {
    for (const favor of [30, 10]) {
      const before = makePoliticalState(role, { reputation: role === 'ronin' ? 300 : 250, favor, mobilized: 20 });
      const after = applyLiubiao196Command(before, command);
      assert.deepEqual(getLiubiaoPersonRelation(after, 'cai-mao', before.playerPersonId), { favor: 0, trust: 70 });
    }
    const noLord = makePoliticalState(role, { reputation: role === 'ronin' ? 300 : 250, noLord: true, mobilized: 20 });
    const afterNoLord = applyLiubiao196Command(noLord, command);
    assert.deepEqual(afterNoLord.personRelations, noLord.personRelations);
    assert.equal(afterNoLord.log.slice(noLord.log.length).some((item) => item.includes('跳过好感变更')), true);
  }
});

test('自立 TC-8 成功（§6.2）：方针沿用 badao、金 500/粮 1000、守军逐字段保留、官职解除、一主 log 一 occupation', () => {
  const initial = makePoliticalState('officer', { reputation: 250, doctrine: 'badao', favor: 80 });
  const before = { ...initial, cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, welfare: 17 } : city) };
  assert.equal(getLiubiao196IndependenceEligibility(before, before.playerPersonId).ok, true);
  const snapshot = structuredClone(before);
  const after = applyLiubiao196Command(before, { type: 'declare-independence' });
  assert.deepEqual(before, snapshot);
  const faction = assertNewFaction(after);
  assert.equal(faction.doctrine, 'badao');
  assert.deepEqual(faction.resources, { gold: 500, food: 1000 });
  assert.equal(faction.rulerPersonId, before.playerPersonId);
  assert.equal(faction.name, '刘表');
  const cityBefore = politicalCity(before);
  const cityAfter = politicalCity(after);
  assert.equal(cityAfter.ownerFactionId, faction.id);
  assert.equal(cityAfter.welfare, 17, 'declare-independence preserves the city welfare field');
  assert.equal(cityAfter.fixedGarrison, cityBefore.fixedGarrison);
  assert.deepEqual(cityAfter.movableGarrison, cityBefore.movableGarrison);
  assert.equal(politicalActor(after).office, 'none');
  assert.equal(politicalActor(after).cityId, cityBefore.id);
  assert.equal(getLiubiao196PersonIdentity(after, after.playerPersonId), 'ruler');
  assert.equal(getLiubiao196PlayerFactionId(after), faction.id);
  assert.equal(after.rulerPersonId, before.playerPersonId);
  assert.equal(after.playerPersonId, before.playerPersonId);
  assert.deepEqual(getLiubiaoPersonRelation(after, 'cai-mao', before.playerPersonId), { favor: 30, trust: 70 });
  assert.deepEqual(after.treaties, before.treaties);
  const logs = after.log.slice(before.log.length);
  assert.equal(logs.filter((item) => item.includes('自立：')).length, 1);
  assertOnlyOccupationMemory(before, after);
});

test('自立 TC-9 单城失败（§7 用例 8）：原势力仅太守城 1 座时 fewer-than-two-cities 原子拒绝', () => {
  const before = makePoliticalState('officer', { reputation: 250, onlyOneCity: true });
  assertSoftFailureUnchanged(before, { type: 'declare-independence' });
  assert.equal(getLiubiao196IndependenceEligibility(before, before.playerPersonId).reason, 'fewer-than-two-cities');
  assert.equal(getLiubiao196DeclareIndependencePreview(before).disabledReason, 'fewer-than-two-cities');
});

test('自立 TC-10 资格拒绝：非武将/非太守/重病/被俘/在途/id 冲突分别给出稳定原因码', () => {
  const command = { type: 'declare-independence' } as const;
  assertRejected(makePoliticalState('ruler'), command, 'not-officer');
  assertRejected(makePoliticalState('ronin'), command, 'not-officer');
  const notGovernor = makePoliticalState('officer', { office: 'general', reputation: 250 });
  assertSoftFailureUnchanged(notGovernor, command);
  assert.equal(getLiubiao196IndependenceEligibility(notGovernor, notGovernor.playerPersonId).reason, 'not-governor');
  assertRejected(makePoliticalState('officer', { health: 'severe' }), command, 'severe-health');
  assertRejected(makePoliticalState('officer', { captive: true }), command, 'captive');
  assertRejected(makePoliticalState('officer', { transit: 'commander' }), command, 'in-transit');
  assertRejected(makePoliticalState('officer', { reputation: 250, rebelIdExists: true }), command, 'rebel-id-exists');
});

test('自立 TC-11 条件不满足：名望 249 / 城归属不符 / 在途目标均为合法执行失败且原因可区分', () => {
  const lowRep = makePoliticalState('officer', { reputation: 249 });
  assertSoftFailureUnchanged(lowRep, { type: 'declare-independence' });
  assert.equal(getLiubiao196DeclareIndependencePreview(lowRep).disabledReason, 'reputation-below-threshold');
  const wrongOwner = makePoliticalState('officer', { reputation: 250, homeCityOwner: 'huang-zu' });
  assertSoftFailureUnchanged(wrongOwner, { type: 'declare-independence' });
  assert.equal(getLiubiao196IndependenceEligibility(wrongOwner, wrongOwner.playerPersonId).reason, 'city-not-owned-by-faction');
  const targeted = makePoliticalState('officer', { reputation: 250, campaignTarget: 'xiangyang' });
  assertSoftFailureUnchanged(targeted, { type: 'declare-independence' });
  assert.equal(getLiubiao196DeclareIndependencePreview(targeted).disabledReason, 'city-targeted-by-campaign');
});

test('自立 TC-12 撤离排除执行者：其他原势力人物撤离，新君主留城且 office=none、身份 ruler', () => {
  const before = makePoliticalState('officer', { reputation: 250 });
  const after = applyLiubiao196Command(before, { type: 'declare-independence' });
  const faction = assertNewFaction(after);
  const actor = politicalActor(after);
  assert.equal(actor.cityId, 'xiangyang');
  assert.equal(actor.factionId, faction.id);
  assert.equal(actor.office, 'none');
  assert.equal(getLiubiao196PersonIdentity(after, actor.id), 'ruler');
  assert.equal(after.persons.filter((item) => item.factionId === faction.id).length, 1);
  const moved = after.persons.find((item) => item.id === 'cai-mao')!;
  assert.notEqual(moved.cityId, 'xiangyang');
  assert.equal(moved.factionId, 'liu-biao');
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('TC-13 原子性与输入不变：全部成功/拒绝前置输入深度相等，软失败输出与输入完整深度相等', () => {
  const successCases: readonly [Liubiao196State, Liubiao196Command][] = [
    [makePoliticalState('ronin', { reputation: 300 }), { type: 'rise-in-arms' }],
    [makePoliticalState('officer', { reputation: 250 }), { type: 'declare-independence' }]
  ];
  const softCases: readonly [Liubiao196State, Liubiao196Command][] = [
    [makePoliticalState('ronin', { reputation: 299 }), { type: 'rise-in-arms' }],
    [makePoliticalState('officer', { reputation: 249 }), { type: 'declare-independence' }],
    [makePoliticalState('officer', { reputation: 250, onlyOneCity: true }), { type: 'declare-independence' }]
  ];
  for (const [before, command] of [...successCases, ...softCases]) {
    const snapshot = structuredClone(before);
    applyLiubiao196Command(before, command);
    assert.deepEqual(before, snapshot);
  }
  for (const [before, command] of softCases) assertSoftFailureUnchanged(before, command);
  for (const [before, command] of successCases) {
    const after = applyLiubiao196Command(before, command);
    assert.notDeepEqual(after, before);
  }
});

test('TC-14 确定性：相同夹具与命令重复执行输出完整深度相等且 RNG 不变', () => {
  for (const command of [{ type: 'rise-in-arms' }, { type: 'declare-independence' }] as const) {
    const role = command.type === 'rise-in-arms' ? 'ronin' : 'officer';
    const first = applyLiubiao196Command(makePoliticalState(role, { reputation: command.type === 'rise-in-arms' ? 300 : 250 }), command);
    const second = applyLiubiao196Command(makePoliticalState(role, { reputation: command.type === 'rise-in-arms' ? 300 : 250 }), command);
    assert.deepEqual(first, second);
    assert.equal(first.rngState, second.rngState);
  }
  const rejectedBefore = makePoliticalState('ronin', { reputation: 299 });
  assert.deepEqual(applyLiubiao196Command(rejectedBefore, { type: 'rise-in-arms' }),
    applyLiubiao196Command(rejectedBefore, { type: 'rise-in-arms' }));
});

test('TC-15 v25 存档往返：起兵/自立成功结果 serialize→deserialize 深度相等且无迁移', () => {
  const risen = applyLiubiao196Command(makePoliticalState('ronin', { reputation: 300 }), { type: 'rise-in-arms' });
  const risenNoDestination = applyLiubiao196Command(makePoliticalState('ronin', { reputation: 300, onlyOneCity: true }), { type: 'rise-in-arms' });
  const independent = applyLiubiao196Command(makePoliticalState('officer', { reputation: 250 }), { type: 'declare-independence' });
  const independentNoDestination = applyLiubiao196Command(makePoliticalState('officer', { reputation: 250, onlyOneCity: true }), { type: 'declare-independence' });
  for (const state of [risen, risenNoDestination, independent, independentNoDestination]) {
    assert.equal(state.version, 29);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  }
});

test('TC-16 身份即时变化与既守卫：成功后 helper 为 ruler、顶层君主镜像写入且既有外交守卫允许执行', () => {
  for (const [role, command] of [['ronin', { type: 'rise-in-arms' }], ['officer', { type: 'declare-independence' }]] as const) {
    const before = makePoliticalState(role, { reputation: role === 'ronin' ? 300 : 250 });
    const after = applyLiubiao196Command(before, command);
    assert.equal(getLiubiao196PersonIdentity(after, after.playerPersonId), 'ruler');
    assert.equal(getLiubiao196PlayerFactionId(after), `rebel-${after.playerPersonId}`);
    assert.equal(after.playerPersonId, before.playerPersonId);
    assert.equal(after.rulerPersonId, after.playerPersonId);
    const proposed = applyLiubiao196Command(after, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'alliance' });
    assert.equal(proposed.proposals.length, after.proposals.length + 1);
  }
  // 顶层君主为 null 的合法浪人夹具（earn-merit 分支）仍被既有「仅君主」守卫拒绝。
  const preRuler = makeRoninPlayerState();
  assertRejected(preRuler, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'alliance' }, 'only the ruler');
});

test('TC-17 与仕官/下野/军事命令区分：成功后两条身份命令按既有规则拒绝，成功前行为不变', () => {
  const risen = applyLiubiao196Command(makePoliticalState('ronin', { reputation: 300 }), { type: 'rise-in-arms' });
  const independent = applyLiubiao196Command(makePoliticalState('officer', { reputation: 250 }), { type: 'declare-independence' });
  for (const state of [risen, independent]) {
    assertRejected(state, { type: 'serve-faction' }, 'not-ronin');
    assertRejected(state, { type: 'retire-from-faction' }, 'not-officer');
  }
  const served = applyLiubiao196Command(makeRoninPlayerState({ favor: 50, reputation: 150 }), { type: 'serve-faction' });
  assert.equal(personOf(served, 'liu-biao').loyalty, 70);
  assert.deepEqual(getLiubiaoPersonRelation(served, 'cai-mao', 'liu-biao'), { favor: 50, trust: 70 });
  const retired = applyLiubiao196Command(makeOfficerPlayerState({ favor: 60 }), { type: 'retire-from-faction' });
  assert.equal(personOf(retired, 'liu-biao').factionId, null);
});

test('TC-18 资源与天数不变量：不耗金粮/天/RNG/通知/冷却/条约，起兵只改目标城三字段、自立守军守恒', () => {
  for (const [role, command, reputation] of [['ronin', { type: 'rise-in-arms' }, 300], ['officer', { type: 'declare-independence' }, 250]] as const) {
    const before = makePoliticalState(role, { reputation, favor: 80 });
    const after = applyLiubiao196Command(before, command);
    assert.deepEqual(after.date, before.date);
    assert.equal(after.rngState, before.rngState);
    assert.deepEqual(after.notifications, before.notifications);
    assert.deepEqual(after.personActionCooldowns, before.personActionCooldowns);
    assert.deepEqual(after.treaties, before.treaties);
    assert.deepEqual(after.factions.find((item) => item.id === 'liu-biao')!.resources, before.factions.find((item) => item.id === 'liu-biao')!.resources);
    assert.deepEqual(after.cities.filter((item) => item.id !== 'xiangyang'), before.cities.filter((item) => item.id !== 'xiangyang'));
    const cityBefore = politicalCity(before);
    const cityAfter = politicalCity(after);
    assert.deepEqual({ ...cityAfter, ownerFactionId: cityBefore.ownerFactionId, fixedGarrison: cityBefore.fixedGarrison, movableGarrison: cityBefore.movableGarrison }, cityBefore);
    if (command.type === 'declare-independence') {
      assert.equal(cityAfter.fixedGarrison, cityBefore.fixedGarrison);
      assert.deepEqual(cityAfter.movableGarrison, cityBefore.movableGarrison);
    }
  }
});

test('TC-19 条约不变量：既有势力条约集合完整不变且新势力不与任何势力产生新条约', () => {
  for (const [role, command, reputation] of [['ronin', { type: 'rise-in-arms' }, 300], ['officer', { type: 'declare-independence' }, 250]] as const) {
    const before = makePoliticalState(role, { reputation, withTreaty: true });
    const after = applyLiubiao196Command(before, command);
    assert.deepEqual(after.treaties, before.treaties);
    assert.equal(after.treaties.some((treaty) => treaty.fromFactionId === `rebel-${before.playerPersonId}` || treaty.toFactionId === `rebel-${before.playerPersonId}`), false);
  }
});

test('TC-20 预览权威派生：两预览字段与资格 helper/实际判定逐字段一致且调用不改状态', () => {
  const riseOk = makePoliticalState('ronin', { reputation: 300, favor: 80 });
  const risePreview = getLiubiao196RiseInArmsPreview(riseOk);
  const riseEligibility = getLiubiao196RiseEligibility(riseOk, riseOk.playerPersonId);
  assert.equal(risePreview.available, riseEligibility.ok);
  assert.equal(risePreview.disabledReason, riseEligibility.reason);
  assert.equal(risePreview.reputation, 300);
  assert.equal(risePreview.reputationThreshold, 300);
  assert.equal(risePreview.publicOrder, 50);
  assert.equal(risePreview.publicOrderThreshold, 50);
  assert.deepEqual(risePreview.garrisonAfter?.movableGarrison, { infantry: 600, cavalry: 0, navy: 0 });
  assert.deepEqual(risePreview.resourcesAfter, { gold: 300, food: 600 });
  assert.equal(risePreview.currentFavor, 80);
  assert.equal(risePreview.resultFavor, 30);
  assert.equal(risePreview.favorDelta, -50);
  assert.equal(risePreview.skipFavorChange, false);
  assert.equal(risePreview.playerPersonIdUnchanged, true);
  const riseAfter = applyLiubiao196Command(riseOk, { type: 'rise-in-arms' });
  assert.deepEqual(assertNewFaction(riseAfter).resources, risePreview.resourcesAfter);
  assert.deepEqual(politicalCity(riseAfter).movableGarrison, risePreview.garrisonAfter!.movableGarrison);

  const indOk = makePoliticalState('officer', { reputation: 250, doctrine: 'badao' });
  const indPreview = getLiubiao196DeclareIndependencePreview(indOk);
  assert.equal(indPreview.available, true);
  assert.equal(indPreview.doctrine, 'badao');
  assert.equal(indPreview.cityCount, getLiubiao196IndependenceEligibility(indOk, indOk.playerPersonId).cityCount);
  assert.equal(indPreview.cityCountThreshold, 2);
  assert.deepEqual(indPreview.resourcesAfter, { gold: 500, food: 1000 });
  assert.deepEqual(indPreview.garrisonAfter, indPreview.garrisonBefore);
  const indAfter = applyLiubiao196Command(indOk, { type: 'declare-independence' });
  assert.deepEqual(assertNewFaction(indAfter).resources, indPreview.resourcesAfter);
  assert.deepEqual(politicalCity(indAfter).movableGarrison, indPreview.garrisonAfter!.movableGarrison);

  for (const state of [riseOk, indOk]) {
    const snapshot = structuredClone(state);
    getLiubiao196RiseInArmsPreview(state);
    getLiubiao196DeclareIndependencePreview(state);
    assert.deepEqual(state, snapshot);
  }
});

test('身份 helper 可见消费者 TC-24：两资格路径均调用身份推导且身份错误被命令拒绝', () => {
  const source = readFileSync('src/simulation/liubiao196.ts', 'utf8');
  assert.match(source, /function getLiubiao196RiseEligibility[\s\S]*?getLiubiao196CommonPersonalEligibility/);
  assert.match(source, /function getLiubiao196IndependenceEligibility[\s\S]*?getLiubiao196CommonPersonalEligibility/);
  assert.match(source, /export function getLiubiao196RiseInArmsPreview\(state/);
  assert.match(source, /export function getLiubiao196DeclareIndependencePreview\(state/);
  assert.match(source, /if \(command\.type === 'rise-in-arms'\) return riseInArms\(state\)/);
  assert.match(source, /if \(command\.type === 'declare-independence'\) return declareIndependence\(state\)/);
  const ronin = makePoliticalState('ronin', { reputation: 300 });
  const officer = makePoliticalState('officer', { reputation: 250 });
  assert.equal(getLiubiao196RiseEligibility(ronin, ronin.playerPersonId).identity, 'ronin');
  assert.equal(getLiubiao196RiseEligibility(officer, officer.playerPersonId).reason, 'not-ronin');
  assert.equal(getLiubiao196IndependenceEligibility(officer, officer.playerPersonId).identity, 'officer');
  assert.equal(getLiubiao196IndependenceEligibility(ronin, ronin.playerPersonId).reason, 'not-officer');
});

test('记忆与通知边界 TC-25：成功仅新增 occupation 事件、eventType/通知联合不变、拒绝不写记忆', () => {
  const source = readFileSync('src/simulation/liubiao196.ts', 'utf8');
  assert.equal(/eventType: 'appointment'[\s\S]*?'occupation'[\s\S]*?'death'/.test(source), true);
  assert.match(source, /kind: 'battle-complete' \| 'diplomacy'/);
  for (const [role, command, reputation] of [['ronin', { type: 'rise-in-arms' }, 300], ['officer', { type: 'declare-independence' }, 250]] as const) {
    const before = makePoliticalState(role, { reputation });
    const after = applyLiubiao196Command(before, command);
    assertOnlyOccupationMemory(before, after);
    assert.deepEqual(after.notifications, before.notifications);
    assert.deepEqual(after.date, before.date);
  }
  const rejected = makePoliticalState('ronin', { reputation: 299 });
  const soft = applyLiubiao196Command(rejected, { type: 'rise-in-arms' });
  assert.deepEqual(soft.personMemories, rejected.personMemories);
  const hardBefore = makePoliticalState('ruler');
  assertRejected(hardBefore, { type: 'rise-in-arms' }, 'not-ronin');
});

// U12 / Simulator C2-01 回归：legacy earn-merit 野望（无 holderPersonId）要求 playerPersonId !== rulerPersonId，
// 而起兵/自立会写顶层 rulerPersonId = playerPersonId。此类组合必须原子拒绝，不得产出非法档、不得私改野望。
test('U12 边界回归：legacy earn-merit 野心组合下起兵/自立原子拒绝且无非法档，正常夹具仍成功', () => {
  const cases = [
    { role: 'ronin' as const, command: { type: 'rise-in-arms' } as const, reputation: 300,
      eligibility: getLiubiao196RiseEligibility, preview: getLiubiao196RiseInArmsPreview },
    { role: 'officer' as const, command: { type: 'declare-independence' } as const, reputation: 250,
      eligibility: getLiubiao196IndependenceEligibility, preview: getLiubiao196DeclareIndependencePreview }
  ];
  for (const item of cases) {
    const base = makePoliticalState(item.role, { reputation: item.reputation });
    const conflict: Liubiao196State = validatedPoliticalState({
      ...base,
      ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null },
      rulerPersonId: null
    });
    // 输入自身必须是合法 v25 档：legacy earn-merit 分支要求 playerPersonId !== rulerPersonId。
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(conflict)), conflict);
    assert.equal(getLiubiao196PersonIdentity(conflict, conflict.playerPersonId), item.role);
    assert.equal(item.eligibility(conflict, conflict.playerPersonId).reason, 'ambition-mirror-conflict');
    const preview = item.preview(conflict);
    assert.equal(preview.available, false);
    assert.equal(preview.disabledReason, 'ambition-mirror-conflict');
    assert.match(preview.disabledMessage ?? '', /野望/);
    // 合法性前提不满足按软失败处理：整份状态深度不变、无新势力/主 log/occupation 记忆，往返仍合法。
    const after = applyLiubiao196Command(conflict, item.command);
    assert.deepEqual(after, conflict);
    assert.equal(after.factions.some((faction) => faction.id === `rebel-${after.playerPersonId}`), false);
    assert.deepEqual(after.log, conflict.log);
    assert.deepEqual(after.personMemories, conflict.personMemories);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
    // 正常夹具（holderPersonId = playerPersonId 的现代 ambition）仍成功产出合法档。
    const normalAfter = applyLiubiao196Command(base, item.command);
    assert.equal(normalAfter.rulerPersonId, base.playerPersonId);
    assert.equal(getLiubiao196PersonIdentity(normalAfter, base.playerPersonId), 'ruler');
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(normalAfter)), normalAfter);
  }
});

// ===== Gap 21.16：按当前玩家身份判定暂停与随机事件（spec/identity-based-pause-events-21-16.md，TC-1–TC-13）=====
function battleReportProbe(state: Liubiao196State, attackerFactionId: string, defenderFactionId: string,
  commanderId: string, deputyId: string | null = null): Liubiao196Notification {
  return {
    id: 'battle-probe-21-16', kind: 'battle-complete', title: '战报探针', pause: false,
    battleReport: {
      date: { ...state.date }, fromCityId: 'xiangyang', targetCityId: 'wancheng',
      attackerFactionId, defenderFactionId, commanderId, deputyId,
      infantry: 100, cavalry: 0, navy: 0, attackPower: 100, defensePower: 100,
      defenderFixedGarrison: 100, defenderMovableGarrison: 100, fort: 50, won: false
    }
  };
}
function deathNoticeProbe(personId: string): Liubiao196Notification {
  return { id: `death-${personId}`, kind: 'event', title: '死亡探针', pause: false };
}
// 玩家 liu-biao 人物改属 cao-cao，原 liu-biao 势力仍由蔡瑁为君主；经 v25 往返校验。
function makeCrossFactionPlayerState(): Liubiao196State {
  const base = makeOfficerPlayerState();
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === base.playerPersonId
      ? { ...person, factionId: 'cao-cao', office: 'none' as const, cityId: 'xuchang' } : person)
  };
  const validated = validatedIdentityState(state);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(validated)), validated);
  return validated;
}
// 将玩家势力全部事件写冷却，避免月初随机事件通知干扰同日结算断言。
function withAllEventsOnCooldown(state: Liubiao196State): Liubiao196State {
  const date = { year: state.date.year, month: state.date.month, day: 1 as const };
  const cities = state.cities.filter((city) => city.ownerFactionId === getLiubiao196PlayerFactionId(state));
  return {
    ...state,
    randomEventHistory: randomEventCatalog.flatMap((definition) => cities.map((city) => ({
      id: definition.id, cityId: city.id, date, choiceId: null, status: 'resolved' as const
    })))
  };
}

test('21.16 TC-1：固定刘表君主战斗/死亡相关性保持基线不回归', () => {
  const state = createLiubiao196State(196);
  assert.equal(isLiubiao196PlayerNotification(state, battleReportProbe(state, 'liu-biao', 'zhang-xiu', 'liu-biao')), true);
  assert.equal(isLiubiao196PlayerNotification(state, battleReportProbe(state, 'liu-biao', 'zhang-xiu', 'cai-mao', 'kuai-yue')), true);
  assert.equal(isLiubiao196PlayerNotification(state, battleReportProbe(state, 'cao-cao', 'liu-biao', 'cao-cao')), true);
  assert.equal(isLiubiao196PlayerNotification(state, battleReportProbe(state, 'cao-cao', 'zhang-xiu', 'cao-cao')), false);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('liu-biao')), true);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('cai-mao')), true);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('cao-cao')), false);
});

test('21.16 TC-2：浪人随机事件候选为空，30% 判定恰耗一次 RNG', () => {
  let rngState = 0;
  for (let seed = 1; seed <= 2000; seed += 1) {
    if (randomInt(nextRandom(seed).state, 100)[0] < 30) { rngState = seed; break; }
  }
  assert.ok(rngState > 0);
  const ronin = makeRoninPlayerState();
  // RNG 隔离探针：从 makeRoninPlayerState() 派生，仅玩家存活，使健康结算恰一次、出生结算零次，
  // 从而把 30% 判定的抽取单独可观测；所在城仍属 NPC 势力 liu-biao。仅用于 RNG 消耗口径验证。
  const before: Liubiao196State = {
    ...ronin,
    date: { year: 196, month: 2, day: 29 }, // 196 为闰年，2 月末为 29 日
    historicalEvent: { id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null },
    persons: ronin.persons.map((person) => person.id === ronin.playerPersonId ? person
      : { ...person, status: 'deceased' as const, deathDate: { ...ronin.date } }),
    rngState, notifications: []
  };
  assert.equal(getLiubiao196PlayerFactionId(before), null);
  const after = applyLiubiao196Command(before, { type: 'advance-day' });
  assert.deepEqual(after.date, { year: 196, month: 3, day: 1 });
  assert.equal(after.notifications.some((notice) => notice.kind === 'event' && notice.eventId), false);
  assert.deepEqual(after.randomEventHistory, before.randomEventHistory);
  // 入口 nextRandom 一次 + 30% 判定一次 + 玩家健康判定一次；若权重/城市抽取也发生则会多两次。
  const [chance, afterChance] = randomInt(nextRandom(rngState).state, 100);
  assert.ok(chance < 30);
  assert.equal(after.rngState, randomInt(afterChance.state, 10000)[1].state);
});

test('21.16 TC-3：随机事件玩家势力来源为派生（非 liu-biao），粮草条件按该势力', () => {
  const base = makeCrossFactionPlayerState();
  assert.equal(getLiubiao196PlayerFactionId(base), 'cao-cao');
  const playerCityIds = base.cities.filter((city) => city.ownerFactionId === 'cao-cao').map((city) => city.id);
  const liuBiaoCityIds = base.cities.filter((city) => city.ownerFactionId === 'liu-biao').map((city) => city.id);
  assert.ok(playerCityIds.length > 0);
  const findEvent = (food: number, eventId: string) => {
    for (let seed = 1; seed <= 3000; seed += 1) {
      const next = applyLiubiao196Command({
        ...base, date: { year: 196, month: 3, day: 31 }, rngState: seed, notifications: [],
        historicalEvent: { id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null },
        factions: base.factions.map((faction) => faction.id === 'cao-cao'
          ? { ...faction, resources: { ...faction.resources, food } } : faction)
      }, { type: 'advance-day' });
      const notice = next.notifications.find((item) => item.kind === 'event' && item.eventId === eventId);
      if (notice) return { notice, state: next };
    }
    throw new Error(`未找到 ${eventId} 的确定种子`);
  };
  const low = findEvent(0, 'grain-price-rise'); // low-food
  assert.ok(low.notice.eventCityId);
  assert.equal(playerCityIds.includes(low.notice.eventCityId), true);
  assert.equal(liuBiaoCityIds.includes(low.notice.eventCityId), false);
  assert.equal(low.state.randomEventHistory.some((record) => record.id === 'grain-price-rise'
    && record.cityId === low.notice.eventCityId), true);
  const high = findEvent(5000, 'spoiled-grain'); // high-food
  assert.ok(high.notice.eventCityId);
  assert.equal(playerCityIds.includes(high.notice.eventCityId), true);
  assert.equal(liuBiaoCityIds.includes(high.notice.eventCityId), false);
});

test('21.16 TC-4：浪人玩家下无关 NPC 战斗 pause=false 且门禁放行', () => {
  const state: Liubiao196State = {
    ...makeRoninPlayerState(), notifications: [],
    campaigns: [{ id: 'npc-battle-21-16', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'cai-mao', deputyId: 'kuai-yue', infantry: 200, cavalry: 0, navy: 0, food: 100,
      remainingDays: 1, trainingAtLaunch: 50 }]
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
  const notice = settled.notifications.find((item) => item.kind === 'battle-complete');
  assert.ok(notice);
  assert.equal(notice.pause, false);
  assert.equal(isLiubiao196PlayerNotification(settled, notice), false);
  const pending = settled.notifications.filter((item) => isLiubiao196PlayerNotification(settled, item));
  assert.equal(pending.includes(notice), false);
  const cleared = pending.reduce((current, item) => applyLiubiao196Command(current, {
    type: 'acknowledge-notification', notificationId: item.id
  }), settled);
  const advanced = applyLiubiao196Command(cleared, { type: 'advance-day' });
  assert.notDeepEqual(advanced.date, cleared.date);
});

test('21.16 TC-5：浪人玩家本人参战判为相关、pause=true 且门禁挡回', () => {
  const ronin = makeRoninPlayerState();
  const report = battleReportProbe(ronin, 'liu-biao', 'zhang-xiu', ronin.playerPersonId, 'cai-mao');
  assert.equal(isLiubiao196PlayerNotification(ronin, report), true);
  const onlyDeputy = battleReportProbe(ronin, 'liu-biao', 'zhang-xiu', 'cai-mao', ronin.playerPersonId);
  assert.equal(isLiubiao196PlayerNotification(ronin, onlyDeputy), true);
  // 夹具限制：v25 不允许浪人本人处于在途出征，以下 campaign 仅作 pause 谓词探针（不作为合法存档往返断言）。
  const state: Liubiao196State = {
    ...ronin, notifications: [],
    campaigns: [{ id: 'ronin-player-battle-21-16', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: ronin.playerPersonId, deputyId: null, infantry: 200, cavalry: 0, navy: 0, food: 100,
      remainingDays: 1, trainingAtLaunch: 50 }]
  };
  const resolved = applyLiubiao196Command(state, { type: 'advance-day' });
  const notice = resolved.notifications.find((item) => item.kind === 'battle-complete');
  assert.ok(notice);
  assert.equal(notice.pause, true);
  assert.equal(isLiubiao196PlayerNotification(resolved, notice), true);
  assert.deepEqual(applyLiubiao196Command(resolved, { type: 'advance-day' }), resolved);
});

test('21.16 TC-6：第 3 步暂停不截断第 4~12 步，恢复后不重放', () => {
  const base = withAllEventsOnCooldown({
    ...createLiubiao196State(196), date: { year: 196, month: 1, day: 31 },
    rulerAmbitions: [...createLiubiao196State(196).rulerAmbitions, {
      holderPersonId: 'cai-mao', id: 'AMB-L-03', title: '广积粮草', generatedIdentity: 'ruler' as const,
      generatedDate: { year: 196, month: 1, day: 1 }, chain: 1, targetRegion: null, targetValue: 100,
      status: 'active' as const, completedDate: null
    }]
  });
  const state: Liubiao196State = {
    ...base,
    campaigns: [{ id: 'same-day-battle-21-16', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'kuai-yue', infantry: 300, cavalry: 0, navy: 0, food: 100,
      remainingDays: 1, trainingAtLaunch: 50 }]
  };
  const first = applyLiubiao196Command(state, { type: 'advance-day' });
  const notice = first.notifications.find((item) => item.kind === 'battle-complete');
  assert.ok(notice);
  assert.equal(notice.pause, true);
  assert.deepEqual(first.date, { year: 196, month: 2, day: 1 });
  assert.equal(first.log.some((entry) => entry.includes('196年2月：月度税收、人口增长已结算。')), true);
  assert.equal(first.ambitionHistory.length > base.ambitionHistory.length, true); // 第 12 步已执行
  const acked = applyLiubiao196Command(first, { type: 'acknowledge-notification', notificationId: notice.id });
  assert.deepEqual(acked.notifications, first.notifications.filter((item) => item.id !== notice.id));
  let cleared = acked;
  for (const item of acked.notifications.filter((entry) => isLiubiao196PlayerNotification(acked, entry))) {
    cleared = applyLiubiao196Command(cleared, { type: 'acknowledge-notification', notificationId: item.id });
  }
  const third = applyLiubiao196Command(cleared, { type: 'advance-day' });
  assert.deepEqual(third.date, { year: 196, month: 2, day: 2 });
  assert.equal(third.notifications.some((item) => item.id === notice.id), false); // 玩家战报不重放（NPC 月初出征与此无关）
  assert.equal(third.log.filter((entry) => entry.includes('196年2月：月度税收、人口增长已结算。')).length, 1);
  assert.equal(third.ambitionHistory.length, first.ambitionHistory.length);
});

test('21.16 TC-7：浪人玩家死亡相关、NPC 死亡不相关', () => {
  const state = makeRoninPlayerState();
  assert.equal(getLiubiao196PlayerFactionId(state), null);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe(state.playerPersonId)), true);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('cai-mao')), false);
});

test('21.16 TC-8：玩家有势力时死亡相关性按派生势力而非固定势力', () => {
  const state = makeCrossFactionPlayerState();
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('cao-cao')), true);
  assert.equal(isLiubiao196PlayerNotification(state, deathNoticeProbe('cai-mao')), false);
});

test('21.16 TC-9：v25 往返保浪人状态与两类通知等价', () => {
  const ronin = makeRoninPlayerState();
  const state: Liubiao196State = {
    ...ronin,
    notifications: [
      battleReportProbe(ronin, 'cao-cao', 'zhang-xiu', 'cao-cao'),
      { id: 'person-event-21-16', kind: 'person-event', title: '人物事件', pause: true, personId: ronin.playerPersonId }
    ]
  };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(state));
  assert.equal(restored.version, 29);
  assert.deepEqual(restored, state);
  assert.equal(restored.notifications[0]?.pause, false);
  assert.ok(restored.notifications[0]?.battleReport);
  assert.equal(restored.notifications[1]?.pause, true);
  assert.equal(getLiubiao196PlayerFactionId(restored), null);
  assert.equal(isLiubiao196PlayerNotification(restored, restored.notifications[0]!), false);
  assert.equal(isLiubiao196PlayerNotification(restored, restored.notifications[1]!), true);
});

test('21.16 TC-10：未处理玩家通知时 advance-day 原子返回原状态', () => {
  const ronin = makeRoninPlayerState();
  const state: Liubiao196State = {
    ...ronin,
    notifications: [{ id: 'person-event-21-16', kind: 'person-event', title: '人物事件', pause: true, personId: ronin.playerPersonId }]
  };
  assert.deepEqual(applyLiubiao196Command(state, { type: 'advance-day' }), state);
});

test('21.16 TC-11：相同种子与操作序列逐字段确定', () => {
  const run = (seed: number, makeState: () => Liubiao196State) => {
    let state = withAllEventsOnCooldown({ ...makeState(), rngState: seed, date: { year: 196, month: 2, day: 28 }, notifications: [] });
    state = applyLiubiao196Command(state, { type: 'advance-day' });
    for (const notice of state.notifications.filter((item) => isLiubiao196PlayerNotification(state, item))) {
      state = applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: notice.id });
    }
    state = applyLiubiao196Command(state, { type: 'advance-day' });
    return state;
  };
  assert.equal(serializeLiubiao196State(run(123, makeRoninPlayerState)), serializeLiubiao196State(run(123, makeRoninPlayerState)));
  assert.equal(serializeLiubiao196State(run(456, makeCrossFactionPlayerState)), serializeLiubiao196State(run(456, makeCrossFactionPlayerState)));
});

test('21.16 TC-12：随机事件通知语义未改（两选项/pause/确认不重复）', () => {
  let found: Liubiao196State | undefined;
  for (let seed = 1; seed <= 1000 && !found; seed += 1) {
    const candidate = applyLiubiao196Command({
      ...createLiubiao196State(seed), date: { year: 196, month: 2, day: 29 },
      historicalEvent: { id: 'jingzhou-tension-196', status: 'missed', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null }
    }, { type: 'advance-day' });
    if (candidate.notifications.some((item) => item.kind === 'event' && item.eventId)) found = candidate;
  }
  assert.ok(found);
  const notice = found.notifications.find((item) => item.kind === 'event' && item.eventId)!;
  assert.equal(notice.pause, true);
  assert.equal(notice.eventChoices?.length, 2);
  const resolved = applyLiubiao196Command(found, {
    type: 'resolve-random-event', notificationId: notice.id, choiceId: notice.eventChoices![0]!.id
  });
  const result = resolved.notifications.find((item) => item.id === notice.id)!;
  assert.equal(result.eventChoices, undefined);
  assert.equal(result.pause, true);
  const confirmed = applyLiubiao196Command(resolved, { type: 'acknowledge-notification', notificationId: result.id });
  assert.equal(confirmed.notifications.some((item) => item.id === result.id), false);
  assert.deepEqual(confirmed.randomEventHistory, resolved.randomEventHistory);
});

test('21.16 TC-13：不改点非回归（历史 pause / 外交文案 / 权限原因码）', () => {
  const intervened = applyLiubiao196Command({
    ...createLiubiao196State(44), date: { year: 206, month: 12, day: 31 },
    historicalEvent: { id: 'jingzhou-tension-196', status: 'ended', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } }
  }, { type: 'advance-day' });
  const caiNotice = intervened.notifications.find((item) => item.id === 'event-cai-intervention-207');
  assert.ok(caiNotice);
  assert.equal(caiNotice.pause, true); // O-2：本切片不按浪人身份改判
  let diplomacy = applyLiubiao196Command(createLiubiao196State(24), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'alliance'
  });
  diplomacy = applyLiubiao196Command(diplomacy, { type: 'acknowledge-notification', notificationId: diplomacy.notifications[0]!.id });
  diplomacy = Array.from({ length: 7 }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), diplomacy);
  assert.equal(diplomacy.notifications.some((item) => item.title.includes('刘表提出的结盟请求')), true); // U9
  assertRejected(makeRoninPlayerState(), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'alliance'
  }, 'only the ruler'); // U2：权限守卫原因码不变
});

// ===== 21.17 浪人婚配与被俘家庭资格（spec/ronin-marriage-captive-family-21-17.md，FR-1..FR-7 / TC-1..TC-14）=====
function m21Captive(state: Liubiao196State, personId: string): Liubiao196State {
  return {
    ...state,
    persons: state.persons.map((entry) => entry.id === personId
      ? { ...entry, captive: { byFactionId: 'cao-cao', cityId: entry.cityId, sinceDate: { ...state.date } } }
      : entry)
  };
}
function m21AssertAtomicReject(before: Liubiao196State, command: Liubiao196Command, reason: RegExp) {
  const snapshot = JSON.parse(serializeLiubiao196State(before));
  assert.throws(() => applyLiubiao196Command(before, command), reason);
  assert.deepEqual(JSON.parse(serializeLiubiao196State(before)), snapshot,
    '21.17 拒绝前后完整序列化必须深度相等（log / 记忆 / 履历 / RNG / 日期 / 通知）');
}
function m21AssertV24RoundTrip(state: Liubiao196State) {
  assert.equal(state.version, 29);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
}
function m21RoninMarriageState(favor = 60): Liubiao196State {
  const base = makeRoninPlayerState();
  return {
    ...base,
    persons: base.persons.map((entry) => entry.id === 'cai-lady'
      ? { ...entry, factionId: null, spouseId: null, captive: null, health: 'healthy' as const, status: 'alive' as const, deathDate: null }
      : entry.id === 'liu-biao' ? { ...entry, spouseId: null } : entry),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor, trust: 50 }]
  };
}
function m21RoninConcubineState(favor = 60): Liubiao196State {
  const base = m21RoninMarriageState(favor);
  const wife = { ...base.persons.find((entry) => entry.id === 'cai-lady')!, spouseId: 'liu-biao' };
  const candidate = { ...wife, id: 'test-ronin-concubine', name: '浪人妾室', spouseId: null, concubineIds: [], politicalBlocId: null };
  return {
    ...base,
    persons: [
      ...base.persons.map((entry) => entry.id === 'liu-biao' ? { ...entry, spouseId: 'cai-lady' }
        : entry.id === 'cai-lady' ? wife : entry),
      candidate
    ],
    personRelations: [{ fromPersonId: candidate.id, toPersonId: 'liu-biao', favor, trust: 50 }]
  };
}
function m21OfficerMarriageState(favor = 60): Liubiao196State {
  const base = makeOfficerPlayerState();
  return {
    ...base,
    persons: base.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, spouseId: null, captive: null }
      : entry.id === 'liu-biao' ? { ...entry, spouseId: null } : entry),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor, trust: 50 }]
  };
}
function m21OfficerConcubineState(favor = 60): Liubiao196State {
  const base = m21OfficerMarriageState(favor);
  const wife = { ...base.persons.find((entry) => entry.id === 'cai-lady')!, spouseId: 'liu-biao' };
  const candidate = { ...wife, id: 'test-officer-concubine', name: '武将妾室', spouseId: null, concubineIds: [], politicalBlocId: null };
  return {
    ...base,
    persons: [
      ...base.persons.map((entry) => entry.id === 'liu-biao' ? { ...entry, spouseId: 'cai-lady' }
        : entry.id === 'cai-lady' ? wife : entry),
      candidate
    ],
    personRelations: [{ fromPersonId: candidate.id, toPersonId: 'liu-biao', favor, trust: 50 }]
  };
}

test('21.17 TC-1：§12 用例 1 好感 60 婚配成功，互记/履历/记忆/一条 log/v25 往返', () => {
  const ready = createMarriageReadyState(60);
  const married = applyLiubiao196Command(ready, { type: 'marry-person', targetPersonId: 'cai-lady' });
  assert.equal(married.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(married.persons.find((entry) => entry.id === 'cai-lady')?.spouseId, 'liu-biao');
  assert.equal(married.familyHistory.length, ready.familyHistory.length + 1);
  const relation = married.familyHistory.at(-1)!;
  assert.equal(relation.kind, 'spouse');
  assert.equal(relation.personAId, 'cai-lady');
  assert.equal(relation.personBId, 'liu-biao');
  assert.deepEqual(relation.formedDate, ready.date);
  assert.equal(relation.endedDate, null);
  assert.ok(married.personMemories.some((memory) => memory.observerPersonId === 'liu-biao'
    && memory.eventType === 'marriage' && memory.source === 'witnessed'));
  assert.ok(married.personMemories.some((memory) => memory.observerPersonId === 'wen-pin'
    && memory.eventType === 'marriage' && memory.source === 'visible'));
  assert.equal(married.log.length, ready.log.length + 1);
  assert.deepEqual(married.log.slice(0, ready.log.length), ready.log);
  m21AssertV24RoundTrip(married);
});

test('21.17 TC-2：好感 59 与未成年/重病/同性/已有配偶均原子拒绝', () => {
  const ready = createMarriageReadyState(60);
  const invalidStates: readonly Liubiao196State[] = [
    createMarriageReadyState(59),
    { ...ready, persons: ready.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, birthYear: 180 } : entry) },
    { ...ready, persons: ready.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, health: 'severe' as const } : entry) },
    { ...ready, persons: ready.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, sex: 'male' as const } : entry) },
    { ...ready, persons: ready.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, spouseId: 'kuai-yue' } : entry) }
  ];
  for (const invalid of invalidStates) {
    m21AssertAtomicReject(invalid, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/);
  }
});

test('21.17 TC-3：双方浪人同城婚配成功，身份与势力保持（U1 行为等价回归）', () => {
  const ready = m21RoninMarriageState(60);
  assert.equal(getLiubiao196PersonIdentity(ready, 'liu-biao'), 'ronin');
  assert.equal(getLiubiao196PersonIdentity(ready, 'cai-lady'), 'ronin');
  const married = applyLiubiao196Command(ready, { type: 'marry-person', targetPersonId: 'cai-lady' });
  assert.equal(married.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(married.persons.find((entry) => entry.id === 'cai-lady')?.spouseId, 'liu-biao');
  assert.equal(married.familyHistory.length, ready.familyHistory.length + 1);
  assert.equal(married.familyHistory.at(-1)!.kind, 'spouse');
  assert.ok(married.personMemories.some((memory) => memory.observerPersonId === 'liu-biao' && memory.eventType === 'marriage'));
  assert.equal(married.log.length, ready.log.length + 1);
  assert.equal(married.persons.find((entry) => entry.id === 'liu-biao')?.factionId, null);
  assert.equal(married.persons.find((entry) => entry.id === 'cai-lady')?.factionId, null);
  assert.equal(married.playerPersonId, ready.playerPersonId);
  assert.equal(getLiubiao196PersonIdentity(married, 'liu-biao'), 'ronin');
  assert.equal(getLiubiao196PersonIdentity(married, 'cai-lady'), 'ronin');
  m21AssertV24RoundTrip(married);
});

test('21.17 TC-4：混合身份与跨势力婚配均原子拒绝（FR-1 口径边界）', () => {
  const mixedBase = makeRoninPlayerState();
  const mixed: Liubiao196State = {
    ...mixedBase,
    persons: mixedBase.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, spouseId: null }
      : entry.id === 'liu-biao' ? { ...entry, spouseId: null } : entry),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
  assert.equal(mixed.persons.find((entry) => entry.id === 'liu-biao')?.factionId, null);
  assert.notEqual(mixed.persons.find((entry) => entry.id === 'cai-lady')?.factionId, null);
  m21AssertAtomicReject(mixed, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/);

  const ready = createMarriageReadyState(60);
  const crossFaction: Liubiao196State = {
    ...ready,
    persons: ready.persons.map((entry) => entry.id === 'cai-lady' ? { ...entry, factionId: 'cao-cao' } : entry)
  };
  assert.notEqual(crossFaction.persons.find((entry) => entry.id === 'liu-biao')?.factionId,
    crossFaction.persons.find((entry) => entry.id === 'cai-lady')?.factionId);
  m21AssertAtomicReject(crossFaction, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/);
});

test('21.17 TC-5：执行者或被俘目标婚配均原子拒绝（FR-2）', () => {
  const ready = createMarriageReadyState(60);
  for (const personId of ['liu-biao', 'cai-lady']) {
    const captiveState = m21Captive(ready, personId);
    assert.notEqual(captiveState.persons.find((entry) => entry.id === personId)?.captive, null);
    m21AssertAtomicReject(captiveState, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/);
  }
});

test('21.17 TC-6：被俘妾室候选原子拒绝（FR-3）', () => {
  const ready = createConcubineReadyState();
  const captiveState = m21Captive(ready, 'test-concubine');
  assert.deepEqual(captiveState.persons.find((entry) => entry.id === 'test-concubine')?.captive,
    { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: ready.date });
  m21AssertAtomicReject(captiveState, { type: 'take-concubine', targetPersonId: 'test-concubine' }, /concubine requirements/);
});

test('21.17 TC-7：浪人纳妾原子拒绝（FR-4，修复前 FAILED / 修复后 PASS 的判别用例）', () => {
  const ronin = m21RoninConcubineState(60);
  assert.equal(getLiubiao196PersonIdentity(ronin, 'liu-biao'), 'ronin');
  assert.equal(ronin.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(ronin.persons.find((entry) => entry.id === 'test-ronin-concubine')?.spouseId, null);
  assert.equal(ronin.persons.find((entry) => entry.id === 'test-ronin-concubine')?.captive, null);
  m21AssertAtomicReject(ronin, { type: 'take-concubine', targetPersonId: 'test-ronin-concubine' }, /concubine requirements/);

  // 同一夹具仅把双方所属改为同一个非空势力，其余资格不变即成功，证明唯一阻断是 FR-4 守卫。
  const sameQualificationsButOfficer: Liubiao196State = {
    ...ronin,
    persons: ronin.persons.map((entry) => entry.id === 'liu-biao' || entry.id === 'test-ronin-concubine'
      ? { ...entry, factionId: 'liu-biao' } : entry)
  };
  const taken = applyLiubiao196Command(sameQualificationsButOfficer, { type: 'take-concubine', targetPersonId: 'test-ronin-concubine' });
  assert.deepEqual(taken.persons.find((entry) => entry.id === 'liu-biao')?.concubineIds, ['test-ronin-concubine']);
});

test('21.17 TC-8：纳妾成功写入一条履历与记忆；三妾上限/好感 59 原子拒绝', () => {
  const ready = createConcubineReadyState();
  const taken = applyLiubiao196Command(ready, { type: 'take-concubine', targetPersonId: 'test-concubine' });
  assert.deepEqual(taken.persons.find((entry) => entry.id === 'liu-biao')?.concubineIds, ['test-concubine']);
  assert.equal(taken.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, 'cai-lady');
  assert.equal(taken.persons.find((entry) => entry.id === 'test-concubine')?.spouseId, null);
  assert.equal(taken.familyHistory.length, ready.familyHistory.length + 1);
  assert.equal(taken.familyHistory.at(-1)!.kind, 'concubine');
  assert.ok(taken.personMemories.some((memory) => memory.eventType === 'marriage' && memory.targetPersonId === 'test-concubine'));
  assert.equal(taken.log.length, ready.log.length + 1);
  m21AssertV24RoundTrip(taken);

  const threeConcubines: Liubiao196State = {
    ...ready,
    persons: ready.persons.map((entry) => entry.id === 'liu-biao' ? { ...entry, concubineIds: ['one', 'two', 'three'] } : entry)
  };
  m21AssertAtomicReject(threeConcubines, { type: 'take-concubine', targetPersonId: 'test-concubine' }, /concubine requirements/);
  const unliked: Liubiao196State = {
    ...ready,
    personRelations: [{ fromPersonId: 'test-concubine', toPersonId: 'liu-biao', favor: 59, trust: 50 }]
  };
  m21AssertAtomicReject(unliked, { type: 'take-concubine', targetPersonId: 'test-concubine' }, /concubine requirements/);
});

test('21.17 TC-9：配偶死亡后再婚新增履历、不覆盖历史、不改子女生父母（FR-7）', () => {
  const ready = createMarriageReadyState(60);
  const married = applyLiubiao196Command(ready, { type: 'marry-person', targetPersonId: 'cai-lady' });
  const deathDate = { year: 196, month: 1, day: 2 };
  const child = {
    ...ready.persons.find((entry) => entry.id === 'cai-lady')!,
    id: 'm21-child', name: '测试子女', sex: 'male' as const, birthYear: 190,
    fatherId: 'liu-biao', motherId: 'cai-lady', birthOrder: 1, lineage: 'legitimate' as const,
    educationFocus: null, spouseId: null, concubineIds: [], adoptiveParentId: null, adoptionDate: null, politicalBlocId: null
  };
  const widowed: Liubiao196State = {
    ...married,
    persons: [
      ...married.persons.map((entry) => entry.id === 'liu-biao' ? { ...entry, spouseId: null }
        : entry.id === 'cai-lady' ? { ...entry, status: 'deceased' as const, deathDate, captive: null, office: 'none' as const } : entry),
      child
    ],
    familyHistory: married.familyHistory.map((entry) => entry.personAId === 'cai-lady' && entry.personBId === 'liu-biao'
      ? { ...entry, endedDate: deathDate } : entry)
  };
  const firstRecord = widowed.familyHistory.find((entry) => entry.personAId === 'cai-lady' && entry.personBId === 'liu-biao')!;
  assert.equal(widowed.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, null);
  assert.deepEqual(firstRecord.endedDate, deathDate);
  m21AssertV24RoundTrip(widowed);

  const secondWife = {
    ...ready.persons.find((entry) => entry.id === 'cai-lady')!,
    id: 'second-wife', name: '继室', spouseId: null, concubineIds: [], politicalBlocId: null
  };
  const withSecondWife: Liubiao196State = {
    ...widowed,
    persons: [...widowed.persons, secondWife],
    personRelations: [{ fromPersonId: secondWife.id, toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
  const remarried = applyLiubiao196Command(withSecondWife, { type: 'marry-person', targetPersonId: secondWife.id });
  assert.equal(remarried.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, secondWife.id);
  assert.equal(remarried.familyHistory.length, withSecondWife.familyHistory.length + 1);
  const newRecord = remarried.familyHistory.at(-1)!;
  assert.equal(newRecord.kind, 'spouse');
  assert.equal(newRecord.endedDate, null);
  assert.deepEqual(remarried.familyHistory.find((entry) => entry.id === firstRecord.id), firstRecord);
  const childAfter = remarried.persons.find((entry) => entry.id === child.id)!;
  assert.equal(childAfter.fatherId, 'liu-biao');
  assert.equal(childAfter.motherId, 'cai-lady');
  assert.equal(remarried.log.length, withSecondWife.log.length + 1);
  assert.ok(remarried.personMemories.length >= withSecondWife.personMemories.length);
  m21AssertV24RoundTrip(remarried);
});

test('21.17 TC-10：拒绝重复执行原子一致，合法重复执行终态确定，日期/RNG/资源/通知不变', () => {
  const ready = createMarriageReadyState(60);
  const concubineReady = createConcubineReadyState();
  const mixedBase = makeRoninPlayerState();
  const mixed: Liubiao196State = {
    ...mixedBase,
    persons: mixedBase.persons.map((entry) => entry.id === 'cai-lady' || entry.id === 'liu-biao' ? { ...entry, spouseId: null } : entry),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor: 60, trust: 50 }]
  };
  const rejections: readonly [Liubiao196State, Liubiao196Command, RegExp][] = [
    [createMarriageReadyState(59), { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/],
    [mixed, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/],
    [m21Captive(ready, 'liu-biao'), { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/],
    [m21Captive(ready, 'cai-lady'), { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/],
    [m21Captive(concubineReady, 'test-concubine'), { type: 'take-concubine', targetPersonId: 'test-concubine' }, /concubine requirements/],
    [m21RoninConcubineState(), { type: 'take-concubine', targetPersonId: 'test-ronin-concubine' }, /concubine requirements/]
  ];
  for (const [before, command, reason] of rejections) {
    const snapshot = serializeLiubiao196State(before);
    for (let attempt = 0; attempt < 2; attempt += 1) {
      m21AssertAtomicReject(before, command, reason);
      assert.equal(serializeLiubiao196State(before), snapshot);
    }
  }

  const marryCommand = { type: 'marry-person' as const, targetPersonId: 'cai-lady' };
  const firstMarried = applyLiubiao196Command(ready, marryCommand);
  const secondMarried = applyLiubiao196Command(createMarriageReadyState(60), marryCommand);
  assert.equal(serializeLiubiao196State(firstMarried), serializeLiubiao196State(secondMarried));
  const concubineCommand = { type: 'take-concubine' as const, targetPersonId: 'test-concubine' };
  const firstTaken = applyLiubiao196Command(concubineReady, concubineCommand);
  const secondTaken = applyLiubiao196Command(createConcubineReadyState(), concubineCommand);
  assert.equal(serializeLiubiao196State(firstTaken), serializeLiubiao196State(secondTaken));
  for (const [before, after] of [[ready, firstMarried], [concubineReady, firstTaken]] as const) {
    assert.deepEqual(after.date, before.date);
    assert.equal(after.rngState, before.rngState);
    assert.deepEqual(after.notifications, before.notifications);
    assert.deepEqual(after.factions, before.factions);
    assert.deepEqual(after.cities, before.cities);
    assert.deepEqual(after.personTransfers, before.personTransfers);
    assert.deepEqual(after.transfers, before.transfers);
  }
});

test('21.17 TC-11：正式婚配三身份皆可，纳妾仅君主/武将，身份不被旁路（§3 权限表）', () => {
  for (const [state, label] of [
    [createMarriageReadyState(60), 'ruler'],
    [m21OfficerMarriageState(60), 'officer'],
    [m21RoninMarriageState(60), 'ronin']
  ] as const) {
    const identity = getLiubiao196PersonIdentity(state, state.playerPersonId);
    assert.ok(identity === 'ruler' || identity === 'officer' || identity === 'ronin');
    assert.equal(identity, label);
    const married = applyLiubiao196Command(state, { type: 'marry-person', targetPersonId: 'cai-lady' });
    assert.equal(married.persons.find((entry) => entry.id === 'liu-biao')?.spouseId, 'cai-lady');
    assert.equal(getLiubiao196PersonIdentity(married, married.playerPersonId), identity);
  }
  for (const [state, targetId, label] of [
    [createConcubineReadyState(), 'test-concubine', 'ruler'],
    [m21OfficerConcubineState(60), 'test-officer-concubine', 'officer']
  ] as const) {
    assert.equal(getLiubiao196PersonIdentity(state, state.playerPersonId), label);
    const taken = applyLiubiao196Command(state, { type: 'take-concubine', targetPersonId: targetId });
    assert.deepEqual(taken.persons.find((entry) => entry.id === 'liu-biao')?.concubineIds, [targetId]);
  }
  const ronin = m21RoninConcubineState(60);
  assert.equal(getLiubiao196PersonIdentity(ronin, ronin.playerPersonId), 'ronin');
  m21AssertAtomicReject(ronin, { type: 'take-concubine', targetPersonId: 'test-ronin-concubine' }, /concubine requirements/);
});

test('21.17 TC-12：联姻条约/子女/收养与非婚配身份权限均不被本切片改变', () => {
  const base = createConcubineReadyState();
  const source = base.persons.find((entry) => entry.id === 'cai-lady')!;
  const child = {
    ...source, id: 'm21-child', name: '测试子女', sex: 'male' as const, birthYear: 190,
    fatherId: 'liu-biao', motherId: 'cai-lady', birthOrder: 1, lineage: 'legitimate' as const,
    educationFocus: null, spouseId: null, concubineIds: [], adoptiveParentId: null, adoptionDate: null, politicalBlocId: null
  };
  const adopted = {
    ...child, id: 'm21-adopted', name: '测试养子', fatherId: null, motherId: null,
    adoptiveParentId: 'liu-biao', adoptionDate: { ...base.date }, lineage: 'none' as const, birthOrder: null
  };
  const state: Liubiao196State = {
    ...base,
    persons: [...base.persons, child, adopted],
    treaties: [...base.treaties, {
      id: 'm21-marriage-treaty', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', kind: 'marriage' as const, formedDate: { ...base.date }
    }],
    familyHistory: [...base.familyHistory, {
      id: 'family-adoption-liu-biao-m21-adopted', personAId: 'liu-biao', personBId: 'm21-adopted',
      kind: 'adoption' as const, formedDate: { ...base.date }, endedDate: null
    }]
  };
  m21AssertV24RoundTrip(state);
  const taken = applyLiubiao196Command(state, { type: 'take-concubine', targetPersonId: 'test-concubine' });
  assert.deepEqual(taken.treaties, state.treaties);
  // 记忆序号因同城见证自然递增；只核对子女生父母 / 收养关系与教育重点未被婚配动作改写。
  const childAfter = taken.persons.find((entry) => entry.id === child.id)!;
  const adoptedAfter = taken.persons.find((entry) => entry.id === adopted.id)!;
  for (const field of ['fatherId', 'motherId', 'adoptiveParentId', 'adoptionDate', 'birthOrder', 'lineage', 'educationFocus', 'factionId', 'cityId'] as const) {
    assert.deepEqual(childAfter[field], child[field]);
    assert.deepEqual(adoptedAfter[field], adopted[field]);
  }
  assert.equal(taken.familyHistory.length, state.familyHistory.length + 1);
  assert.deepEqual(taken.familyHistory.slice(0, state.familyHistory.length), state.familyHistory);
  assert.equal(taken.familyHistory.at(-1)!.kind, 'concubine');
  m21AssertV24RoundTrip(taken);
  assert.equal(getLiubiao196PersonIdentity(makeRoninPlayerState(), 'liu-biao'), 'ronin');
  m21AssertAtomicReject(makeRoninPlayerState(), {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'alliance'
  }, /only the ruler/);
});

test('21.17 TC-14：v25 零 schema，成功往返深度相等且拒绝无可持久化差分', () => {
  const ready = createMarriageReadyState(60);
  const married = applyLiubiao196Command(ready, { type: 'marry-person', targetPersonId: 'cai-lady' });
  const concubineReady = createConcubineReadyState();
  const taken = applyLiubiao196Command(concubineReady, { type: 'take-concubine', targetPersonId: 'test-concubine' });
  for (const state of [married, taken]) {
    assert.equal(state.version, 29);
    assert.deepEqual(Object.keys(state).sort(), Object.keys(ready).sort());
    m21AssertV24RoundTrip(state);
  }
  const rejected = createMarriageReadyState(59);
  const snapshot = serializeLiubiao196State(rejected);
  m21AssertAtomicReject(rejected, { type: 'marry-person', targetPersonId: 'cai-lady' }, /marriage requirements/);
  assert.equal(serializeLiubiao196State(rejected), snapshot);
  assert.deepEqual(deserializeLiubiao196State(snapshot), rejected);
});

// ===== 21.07 发起侧最小切片：TC-1..TC-12（仅发起侧，回应判定/停战/冷却/并入属 21.08-21.10）=====
function s07State(seed: number): Liubiao196State { return createLiubiao196State(seed); }
function s07Propose(state: Liubiao196State, target: string, action: Liubiao196DiplomacyAction): Liubiao196State {
  return applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action });
}
function s07AssertReject(state: Liubiao196State, command: Liubiao196Command): void {
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, command));
  assert.equal(serializeLiubiao196State(state), before);
}
function s07Advance(state: Liubiao196State, days: number): Liubiao196State {
  return Array.from({ length: days }).reduce<Liubiao196State>((current) => applyLiubiao196Command(current, { type: 'advance-day' }), state);
}
function s07Ack(state: Liubiao196State, id: string): Liubiao196State {
  return applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: id });
}
function s07WithAlliance(state: Liubiao196State, target: string): Liubiao196State {
  return { ...state, treaties: [...state.treaties, {
    id: `s07-alliance-${target}`, fromFactionId: 'liu-biao', toFactionId: target,
    kind: 'alliance' as const, formedDate: state.date
  }] };
}
function s07PersonCore(state: Liubiao196State) {
  return state.persons.map((person) => ({ ...person, nextMemorySequence: 0 }));
}
function s07ProposeAndWithdraw(base: Liubiao196State, target: string, action: Liubiao196DiplomacyAction) {
  const proposed = s07Propose(base, target, action);
  const id = proposed.proposals.at(-1)!.id;
  const withdrawn = applyLiubiao196Command(proposed, { type: 'withdraw-diplomacy', proposalId: id });
  return { proposed, withdrawn, id };
}

test('21.07 TC-1 六类提议各自成功发起：31日/字段/通知/日志/记忆/零副作用', () => {
  const cases: ReadonlyArray<{ action: Liubiao196DiplomacyAction; target: string; seed: number }> = [
    { action: 'peace', target: 'huang-zu', seed: 401 },
    { action: 'alliance', target: 'huang-zu', seed: 402 },
    { action: 'marriage', target: 'huang-zu', seed: 403 },
    { action: 'truce', target: 'huang-zu', seed: 404 },
    { action: 'submission', target: 'zhang-xiu', seed: 405 },
    { action: 'aid', target: 'huang-zu', seed: 406 }
  ];
  for (const { action, target, seed } of cases) {
    const base = action === 'aid' ? s07WithAlliance(s07State(seed), target) : s07State(seed);
    const snapshot = serializeLiubiao196State(base);
    const after = s07Propose(base, target, action);
    assert.equal(serializeLiubiao196State(base), snapshot);
    const proposal = after.proposals[after.proposals.length - 1]!;
    assert.equal(proposal.action, action);
    assert.equal(proposal.status, 'pending');
    assert.equal(proposal.daysRemaining, 31);
    assert.deepEqual(proposal.createdDate, base.date);
    assert.deepEqual(proposal.expiresDate, { year: 196, month: 2, day: 1 });
    assert.equal(proposal.fromFactionId, 'liu-biao');
    assert.equal(proposal.toFactionId, target);
    const label = liubiao196DiplomacyActionLabel(action);
    assert.equal(after.notifications.filter((n) => n.id === `diplomacy-${proposal.id}` && n.pause === true && n.title.includes(label)).length, 1);
    assert.equal(after.log.filter((line) => line === `外交提议：${proposal.id}`).length, 1);
    assert.ok(after.personMemories.slice(base.personMemories.length).some((memory) => memory.eventType === 'proposal'));
    for (const key of ['factions', 'cities', 'treaties'] as const) assert.deepEqual(after[key], base[key], key);
    assert.deepEqual(after.date, base.date);
    assert.equal(after.rngState, base.rngState);
    assert.deepEqual(s07PersonCore(after), s07PersonCore(base));
  }
  assert.deepEqual(liubiao196DiplomacyActions, ['peace', 'alliance', 'marriage', 'truce', 'submission', 'aid']);
});

test('21.07 TC-2 劝降城数门槛：2城拒绝且状态深度不变，1城与0城成功', () => {
  s07AssertReject(s07State(411), { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'submission' });
  for (const [seed, target] of [[412, 'zhang-xiu'], [413, 'he-yi']] as const) {
    const after = s07Propose(s07State(seed), target, 'submission');
    assert.equal(after.proposals.at(-1)?.status, 'pending');
    assert.equal(after.proposals.at(-1)?.action, 'submission');
  }
});

test('21.07 TC-3 借兵盟约前置：无盟约/仅待回应结盟拒绝，生效结盟条约成功', () => {
  const command: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'aid' };
  s07AssertReject(s07State(414), command);
  const pendingAlliance = s07Propose(s07State(415), 'huang-zu', 'alliance');
  assert.equal(pendingAlliance.proposals.at(-1)?.status, 'pending');
  s07AssertReject(pendingAlliance, command);
  const after = s07Propose(s07WithAlliance(s07State(416), 'huang-zu'), 'huang-zu', 'aid');
  assert.equal(after.proposals.at(-1)?.action, 'aid');
});

test('21.07 TC-4 发起权限与目标：非君主/NPC/自指/不存在目标拒绝且状态深度不变', () => {
  const base = s07State(417);
  s07AssertReject({ ...base, rulerPersonId: 'cai-mao' }, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'peace' });
  s07AssertReject(base, { type: 'propose-diplomacy', fromFactionId: 'cao-cao', toFactionId: 'huang-zu', action: 'peace' });
  s07AssertReject(base, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'liu-biao', action: 'peace' });
  s07AssertReject(base, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'no-such-faction', action: 'peace' });
});

test('21.07 TC-5 同类去重与不同类共存', () => {
  s07AssertReject(s07WithAlliance(s07State(418), 'huang-zu'), { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'alliance' });
  const pending = s07Propose(s07State(419), 'huang-zu', 'marriage');
  s07AssertReject(pending, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'marriage' });
  const after = s07Propose(pending, 'huang-zu', 'truce');
  assert.equal(after.proposals.length, pending.proposals.length + 1);
  assert.equal(after.proposals.at(-1)?.action, 'truce');
});

test('21.07 TC-6 撤回：仅玩家君主撤回本方 pending，非君主/NPC/非本方/非pending拒绝', () => {
  const state = s07Propose(s07State(420), 'huang-zu', 'peace');
  const id = state.proposals.at(-1)!.id;
  const withdrawn = applyLiubiao196Command(state, { type: 'withdraw-diplomacy', proposalId: id });
  assert.equal(withdrawn.proposals.find((proposal) => proposal.id === id)?.status, 'withdrawn');
  assert.equal(withdrawn.log.length, state.log.length + 1);
  assert.deepEqual(withdrawn.treaties, state.treaties);
  // 21.07 撤回收口：既有断言全部保留，并加强「撤回恰新增一条玩家相关 diplomacy/pause 通知」。
  const addedNotices = withdrawn.notifications.slice(state.notifications.length);
  assert.equal(addedNotices.length, 1);
  assert.equal(addedNotices[0]!.kind, 'diplomacy');
  assert.equal(addedNotices[0]!.pause, true);
  assert.equal(addedNotices[0]!.id, `diplomacy-withdraw-${id}`);
  assert.deepEqual(withdrawn.notifications.slice(0, state.notifications.length), state.notifications);
  s07AssertReject({ ...state, rulerPersonId: 'cai-mao' }, { type: 'withdraw-diplomacy', proposalId: id });
  const incoming = { ...s07State(421), proposals: [{ ...state.proposals.at(-1)!, id: 's07-incoming', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', status: 'pending' as const }] };
  s07AssertReject(incoming, { type: 'withdraw-diplomacy', proposalId: 's07-incoming' });
  const notPending = { ...state, proposals: state.proposals.map((proposal) => proposal.id === id ? { ...proposal, status: 'withdrawn' as const } : proposal) };
  s07AssertReject(notPending, { type: 'withdraw-diplomacy', proposalId: id });
});

// ===== 21.07 撤回收口具名测试：DIP-WD-01..08（按清单 C-06..C-17）=====
test('DIP-WD-01 submission 撤回写冷却：规范化势力对/action/treatyKinds=[]/撤回日为起点', () => {
  const base = s07State(501);
  const { proposed, withdrawn, id } = s07ProposeAndWithdraw(base, 'zhang-xiu', 'submission');
  assert.equal(withdrawn.proposals.find((proposal) => proposal.id === id)?.status, 'withdrawn');
  assert.equal(withdrawn.diplomacyCooldowns.length, 1);
  const record = withdrawn.diplomacyCooldowns[0]!;
  assert.equal(record.factionAId, 'liu-biao');
  assert.equal(record.factionBId, 'zhang-xiu');
  assert.equal(record.action, 'submission');
  assert.deepEqual(record.treatyKinds, []);
  assert.deepEqual(record.lastUsedDate, base.date);
  assert.deepEqual(getLiubiao196DiplomacyCooldownDeadline(record.lastUsedDate), { year: 196, month: 1, day: 31 });
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(withdrawn, 'zhang-xiu', 'liu-biao', 'submission'), 30);
  assert.equal(withdrawn.log.length, proposed.log.length + 1);
  const added = withdrawn.notifications.slice(proposed.notifications.length);
  assert.equal(added.length, 1);
  assert.equal(added[0]!.kind, 'diplomacy');
  assert.equal(added[0]!.pause, true);
  assert.equal(added[0]!.id, `diplomacy-withdraw-${id}`);
  assert.deepEqual(withdrawn.treaties, proposed.treaties);
  assert.deepEqual(withdrawn.truces, proposed.truces);
  assert.deepEqual(withdrawn.factions, proposed.factions);
  assert.deepEqual(withdrawn.cities, proposed.cities);
  assert.deepEqual(withdrawn.persons, proposed.persons);
  assert.deepEqual(withdrawn.campaigns, proposed.campaigns);
  assert.deepEqual(withdrawn.intelligenceReports, proposed.intelligenceReports);
  assert.equal(withdrawn.rngState, proposed.rngState);
  assert.deepEqual(withdrawn.date, proposed.date);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(withdrawn)), withdrawn);
});

test('DIP-WD-02 aid 撤回写冷却：盟约双方反向势力对规范化且不改写其它冷却', () => {
  const base = s07WithAlliance(s07State(502), 'huang-zu');
  const { proposed, withdrawn, id } = s07ProposeAndWithdraw(base, 'huang-zu', 'aid');
  assert.equal(withdrawn.proposals.find((proposal) => proposal.id === id)?.status, 'withdrawn');
  assert.equal(withdrawn.diplomacyCooldowns.length, 1);
  const record = withdrawn.diplomacyCooldowns[0]!;
  // 'huang-zu' < 'liu-biao'：反向发起也必须规范化到同一势力对键。
  assert.equal(record.factionAId, 'huang-zu');
  assert.equal(record.factionBId, 'liu-biao');
  assert.equal(record.action, 'aid');
  assert.deepEqual(record.treatyKinds, []);
  assert.deepEqual(record.lastUsedDate, base.date);
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(withdrawn, 'liu-biao', 'huang-zu', 'aid'), 30);
  assert.equal(withdrawn.log.length, proposed.log.length + 1);
  assert.equal(withdrawn.notifications.filter((notice) => notice.id === `diplomacy-withdraw-${id}` && notice.kind === 'diplomacy' && notice.pause).length, 1);
  assert.deepEqual(withdrawn.treaties, proposed.treaties);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(withdrawn)), withdrawn);
});

test('DIP-WD-03 撤回日起点：lastUsedDate=撤回当日，剩余天数由权威记录派生', () => {
  const base: Liubiao196State = { ...s07State(503), date: { year: 196, month: 1, day: 10 } };
  const { withdrawn } = s07ProposeAndWithdraw(base, 'zhang-xiu', 'submission');
  const record = withdrawn.diplomacyCooldowns[0]!;
  assert.deepEqual(record.lastUsedDate, { year: 196, month: 1, day: 10 });
  const deadline = getLiubiao196DiplomacyCooldownDeadline(record.lastUsedDate);
  assert.deepEqual(deadline, { year: 196, month: 2, day: 9 });
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(withdrawn, 'liu-biao', 'zhang-xiu', 'submission'), 30);
  assert.equal(getLiubiao196DiplomacyCooldownRemaining({ ...withdrawn, date: { year: 196, month: 2, day: 8 } }, 'liu-biao', 'zhang-xiu', 'submission'), 1);
  assert.equal(getLiubiao196DiplomacyCooldownRemaining({ ...withdrawn, date: deadline }, 'liu-biao', 'zhang-xiu', 'submission'), 0);
});

test('DIP-WD-04 D+29 拒绝与 D+30 恢复：劝降/借兵同口径且拒绝时状态深度不变', () => {
  for (const [action, target, seed] of [['submission', 'zhang-xiu', 504], ['aid', 'huang-zu', 505]] as const) {
    const base = action === 'aid' ? s07WithAlliance(s07State(seed), target) : s07State(seed);
    const { withdrawn } = s07ProposeAndWithdraw(base, target, action);
    const command: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action };
    const day29: Liubiao196State = { ...withdrawn, date: { year: 196, month: 1, day: 30 } };
    assert.equal(getLiubiao196DiplomacyCooldownRemaining(day29, 'liu-biao', target, action), 1);
    assert.equal(getLiubiao196ProposalPreview(day29, target, action).available, false);
    s07AssertReject(day29, command);
    const day30: Liubiao196State = { ...withdrawn, date: { year: 196, month: 1, day: 31 } };
    assert.equal(getLiubiao196DiplomacyCooldownRemaining(day30, 'liu-biao', target, action), 0);
    assert.equal(getLiubiao196ProposalPreview(day30, target, action).available, true);
    const allowed = applyLiubiao196Command(day30, command);
    assert.equal(allowed.proposals.at(-1)?.status, 'pending');
    assert.equal(allowed.proposals.length, withdrawn.proposals.length + 1);
  }
});

test('DIP-WD-05 撤回后立刻重发原子拒绝：proposal/日志/通知/冷却/RNG/日期全不变', () => {
  for (const [action, target, seed] of [['submission', 'zhang-xiu', 506], ['aid', 'huang-zu', 507]] as const) {
    const base = action === 'aid' ? s07WithAlliance(s07State(seed), target) : s07State(seed);
    const { proposed, withdrawn } = s07ProposeAndWithdraw(base, target, action);
    const before = serializeLiubiao196State(withdrawn);
    s07AssertReject(withdrawn, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action });
    assert.equal(serializeLiubiao196State(withdrawn), before);
    assert.equal(withdrawn.proposals.length, 1);
    assert.equal(withdrawn.proposals[0]!.status, 'withdrawn');
    assert.equal(withdrawn.diplomacyCooldowns.length, 1);
    assert.equal(withdrawn.log.length, proposed.log.length + 1);
    assert.equal(withdrawn.notifications.filter((notice) => notice.kind === 'diplomacy' && notice.pause).length, 2);
    assert.equal(withdrawn.rngState, base.rngState);
    assert.deepEqual(withdrawn.date, base.date);
    assert.deepEqual(withdrawn.factions, base.factions);
    assert.deepEqual(withdrawn.cities, base.cities);
  }
});

test('DIP-WD-06 撤回冷却跨存读档保留：逐项一致且 D+29 拒绝/D+30 恢复', () => {
  for (const [action, target, seed] of [['submission', 'zhang-xiu', 508], ['aid', 'huang-zu', 509]] as const) {
    const base = action === 'aid' ? s07WithAlliance(s07State(seed), target) : s07State(seed);
    const { withdrawn } = s07ProposeAndWithdraw(base, target, action);
    const restored = deserializeLiubiao196State(serializeLiubiao196State(withdrawn));
    assert.deepEqual(restored, withdrawn);
    assert.deepEqual(restored.diplomacyCooldowns, withdrawn.diplomacyCooldowns);
    assert.equal(restored.version, 29);
    const command: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action };
    const day29: Liubiao196State = { ...restored, date: { year: 196, month: 1, day: 30 } };
    assert.equal(getLiubiao196DiplomacyCooldownRemaining(day29, 'liu-biao', target, action), 1);
    s07AssertReject(day29, command);
    const day30: Liubiao196State = { ...restored, date: { year: 196, month: 1, day: 31 } };
    assert.equal(getLiubiao196ProposalPreview(day30, target, action).available, true);
    assert.equal(applyLiubiao196Command(day30, command).proposals.at(-1)?.status, 'pending');
    assert.deepEqual(restored.diplomacyCooldowns, withdrawn.diplomacyCooldowns);
  }
});

test('DIP-WD-07 预览与提交同口径中文原因：剩余天数一致且预览不改状态', () => {
  for (const [action, target, seed] of [['submission', 'zhang-xiu', 510], ['aid', 'huang-zu', 511]] as const) {
    const base = action === 'aid' ? s07WithAlliance(s07State(seed), target) : s07State(seed);
    const { withdrawn } = s07ProposeAndWithdraw(base, target, action);
    const snapshot = serializeLiubiao196State(withdrawn);
    const record = withdrawn.diplomacyCooldowns[0]!;
    const deadline = getLiubiao196DiplomacyCooldownDeadline(record.lastUsedDate);
    const remaining = getLiubiao196DiplomacyCooldownRemaining(withdrawn, 'liu-biao', target, action);
    const expected = `30日内已发起，冷却至${deadline.year}-${deadline.month}-${deadline.day}（剩余${remaining}日）`;
    const preview = getLiubiao196ProposalPreview(withdrawn, target, action);
    assert.equal(preview.available, false);
    assert.equal(preview.disabledReason, expected);
    assert.equal(serializeLiubiao196State(withdrawn), snapshot);
    let thrown: Error | null = null;
    try {
      applyLiubiao196Command(withdrawn, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action });
    } catch (error) {
      thrown = error as Error;
    }
    assert.ok(thrown);
    assert.equal(thrown!.message, `Liubiao 196 command failed: ${expected}`);
  }
});

test('DIP-WD-08 拒绝路径原子性：撤回资格拒绝与冷却重发拒绝全字段不变', () => {
  const base = s07State(512);
  const { proposed, withdrawn, id } = s07ProposeAndWithdraw(base, 'zhang-xiu', 'submission');
  const incoming = { ...s07State(513), proposals: [{ ...proposed.proposals[0]!, id: 's07-wd-incoming', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', status: 'pending' as const }] };
  const notPending = { ...proposed, proposals: proposed.proposals.map((proposal) => proposal.id === id ? { ...proposal, status: 'withdrawn' as const } : proposal) };
  const cases: ReadonlyArray<{ state: Liubiao196State; command: Liubiao196Command }> = [
    { state: { ...proposed, rulerPersonId: 'cai-mao' }, command: { type: 'withdraw-diplomacy', proposalId: id } },
    { state: incoming, command: { type: 'withdraw-diplomacy', proposalId: 's07-wd-incoming' } },
    { state: notPending, command: { type: 'withdraw-diplomacy', proposalId: id } },
    { state: withdrawn, command: { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'submission' } }
  ];
  for (const { state, command } of cases) {
    const before = serializeLiubiao196State(state);
    const fields = ['rngState', 'date', 'log', 'notifications', 'diplomacyCooldowns', 'proposals', 'factions', 'personRelations', 'persons', 'treaties', 'truces'] as const;
    const snapshot = Object.fromEntries(fields.map((key) => [key, JSON.stringify(state[key])]));
    assert.throws(() => applyLiubiao196Command(state, command));
    assert.equal(serializeLiubiao196State(state), before);
    for (const key of fields) assert.equal(JSON.stringify(state[key]), snapshot[key], key);
  }
});

test('DIP-WD-09 其它四类撤回不写冷却：peace/alliance/marriage/truce 撤回后 diplomacyCooldowns 深度不变', () => {
  for (const [index, action] of (['peace', 'alliance', 'marriage', 'truce'] as const).entries()) {
    const base = s07State(520 + index);
    const proposed = s07Propose(base, 'huang-zu', action);
    const id = proposed.proposals.at(-1)!.id;
    const withdrawn = applyLiubiao196Command(proposed, { type: 'withdraw-diplomacy', proposalId: id });
    // 负向边界：只有 submission/aid 撤回写冷却，其它四类 MUST NOT 写入任何 30 日冷却。
    assert.deepEqual(withdrawn.diplomacyCooldowns, proposed.diplomacyCooldowns, action);
    assert.equal(withdrawn.diplomacyCooldowns.length, 0, action);
    assert.equal(withdrawn.proposals.find((proposal) => proposal.id === id)?.status, 'withdrawn', action);
    assert.equal(withdrawn.log.length, proposed.log.length + 1, action);
    const added = withdrawn.notifications.slice(proposed.notifications.length);
    assert.equal(added.length, 1, action);
    assert.equal(added[0]!.kind, 'diplomacy', action);
    assert.equal(added[0]!.pause, true, action);
    assert.equal(added[0]!.id, `diplomacy-withdraw-${id}`, action);
    assert.deepEqual(withdrawn.notifications.slice(0, proposed.notifications.length), proposed.notifications, action);
    // 其余状态不变（提议/通知/日志按撤回语义变更，冷却已单独逐字段断言）。
    for (const key of Object.keys(proposed) as Array<keyof Liubiao196State>) {
      if (key === 'proposals' || key === 'notifications' || key === 'log' || key === 'diplomacyCooldowns') continue;
      assert.deepEqual(withdrawn[key], proposed[key], `${action}:${key}`);
    }
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(withdrawn)), withdrawn, action);
  }
});

test('21.07 TC-7 加载白名单：六类与旧三类存档通过、第七类 action 与第四类 Treaty.kind 拒绝', () => {
  const states = liubiao196DiplomacyActions.map((action, index) => {
    const base = action === 'aid' ? s07WithAlliance(s07State(430 + index), 'huang-zu') : s07State(430 + index);
    return s07Propose(base, 'huang-zu', action);
  });
  for (const state of states) assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  const badAction = JSON.parse(serializeLiubiao196State(states[0]!));
  badAction.proposals[0].action = 'surrender';
  const snapshot = serializeLiubiao196State(states[0]!);
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(badAction)), /invalid state data/);
  assert.equal(serializeLiubiao196State(states[0]!), snapshot);
  const badTreaty = JSON.parse(serializeLiubiao196State(s07State(440)));
  badTreaty.treaties = [{ id: 's07-bad-treaty', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', kind: 'truce', formedDate: { year: 196, month: 1, day: 1 } }];
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(badTreaty)), /invalid state data/);
});

test('21.07 TC-8 遗产：劝降/借兵第7日回应终态与一条暂停通知，判定与后果已移交切片 A', () => {
  const labels: Readonly<Record<string, string>> = { submission: '劝降', aid: '借兵' };
  let seed = 450;
  for (const action of ['submission', 'aid'] as const) {
    const target = 'huang-zu';
    const base = action === 'aid' ? s07WithAlliance(s07State(seed++), target) : s07State(seed++);
    let pending = s07Propose(base, target, action);
    const id = pending.proposals.at(-1)!.id;
    pending = s07Ack(pending, pending.notifications.at(-1)!.id);
    const resolved = s07Advance(pending, 7);
    assert.deepEqual(resolved.date, { year: 196, month: 1, day: 8 });
    // 好感默认 50：劝降门槛 60 拒绝；借兵门槛 50 接受（判定口径见切片 A TC-3/TC-11）。
    assert.equal(resolved.proposals.find((proposal) => proposal.id === id)?.status, action === 'submission' ? 'rejected' : 'accepted');
    assert.equal(resolved.proposals.find((proposal) => proposal.id === id)?.daysRemaining, 24);
    const notices = resolved.notifications.filter((notification) => notification.id === `diplomacy-response-${id}`);
    assert.equal(notices.length, 1);
    assert.equal(notices[0]!.pause, true);
    assert.match(notices[0]!.title, new RegExp(`${labels[action]}请求`));
    assert.doesNotMatch(notices[0]!.title, /联姻/);
    assert.equal(resolved.log.filter((line) => line.includes(`${labels[action]}请求`)).length, 1);
    assert.deepEqual(resolved.treaties, pending.treaties);
    assert.deepEqual(resolved.truces, []);
    assert.equal(resolved.diplomacyCooldowns.length, 1);
    assert.deepEqual(resolved.diplomacyCooldowns[0]!.lastUsedDate, resolved.date);
    let next = s07Ack(resolved, notices[0]!.id);
    next = s07Advance(next, 1);
    assert.equal(next.notifications.filter((notification) => notification.id === `diplomacy-response-${id}`).length, 0);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  }
});

test('21.07 TC-9 只读资格 helper：六类资格与中文原因从权威状态派生且不改状态', () => {
  const state = s07State(460);
  const snapshot = serializeLiubiao196State(state);
  for (const action of liubiao196DiplomacyActions) {
    const preview = getLiubiao196ProposalPreview(state, 'cao-cao', action);
    assert.equal(preview.action, action);
    assert.equal(preview.label, liubiao196DiplomacyActionLabel(action));
    if (action === 'submission') assert.equal(preview.available, false);
    if (action === 'aid') assert.equal(preview.disabledReason, '双方尚无结盟条约，无法借兵');
  }
  const allied = s07WithAlliance(state, 'cao-cao');
  assert.equal(getLiubiao196ProposalPreview(allied, 'cao-cao', 'aid').available, true);
  assert.equal(getLiubiao196ProposalPreview(state, 'missing', 'peace').disabledReason, '目标势力不存在');
  assert.equal(getLiubiao196ProposalPreview(state, 'liu-biao', 'peace').disabledReason, '不能向己方势力发起外交提议');
  assert.equal(getLiubiao196ProposalPreview({ ...state, rulerPersonId: 'cai-mao' }, 'cao-cao', 'peace').disabledReason, '仅势力君主可发起外交提议');
  assert.equal(serializeLiubiao196State(state), snapshot);
});

test('21.07 TC-10 v26 往返：版本与字段集合不变，六类存档深度相等', () => {
  const keys = Object.keys(s07State(461)).sort();
  for (const [index, action] of liubiao196DiplomacyActions.entries()) {
    const base = action === 'aid' ? s07WithAlliance(s07State(470 + index), 'huang-zu') : s07State(470 + index);
    const proposed = s07Propose(base, 'huang-zu', action);
    const restored = deserializeLiubiao196State(serializeLiubiao196State(proposed));
    assert.deepEqual(restored, proposed);
    assert.equal(restored.version, 29);
    assert.deepEqual(Object.keys(restored).sort(), keys);
  }
});

test('21.07 TC-11 六类发起零消耗：除提议/通知/日志/记忆外字段深度不变且通知暂停', () => {
  for (const [index, action] of liubiao196DiplomacyActions.entries()) {
    const base = action === 'aid' ? s07WithAlliance(s07State(480 + index), 'huang-zu') : s07State(480 + index);
    const after = s07Propose(base, 'huang-zu', action);
    for (const key of Object.keys(base) as Array<keyof Liubiao196State>) {
      if (key === 'proposals' || key === 'notifications' || key === 'log' || key === 'personMemories' || key === 'persons') continue;
      assert.deepEqual(after[key], base[key], `${action}:${String(key)}`);
    }
    const notice = after.notifications.at(-1)!;
    assert.equal(notice.kind, 'diplomacy');
    assert.equal(notice.pause, true);
  }
});

test('21.07 TC-12 expanded: adviser returns only preview-legal diplomacy candidates across all seven action IDs', () => {
  const base = applyLiubiao196Command(createLiubiao196State(9), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'chief-of-staff'
  });
  const state = withReportAge(base, 'xuchang', 60);
  const recommendation = recommendationFor(state, 'kuai-yue');
  assert.equal(recommendation.actionId, 'A-DIP-001');
  assert.equal(recommendation.command?.type, 'propose-diplomacy');
  const allowed = ['peace', 'alliance', 'marriage', 'truce', 'submission', 'aid'];
  for (const item of getLiubiao196AdviserRecommendations(state, 'liu-biao')) {
    if (item.office !== 'chief-of-staff' || !item.command) continue;
    assert.ok(['A-DIP-001', 'A-DIP-002', 'A-DIP-003', 'A-DIP-004', 'A-DIP-005', 'A-DIP-006', 'A-DIP-007'].includes(item.actionId!));
    if (item.command.type === 'propose-diplomacy') {
      assert.equal(allowed.includes(item.command.action), true);
      assert.equal(getLiubiao196ProposalPreview(state, item.command.toFactionId, item.command.action).available, true);
      if (item.actionId === 'A-DIP-001') assert.match(item.rationale, /\[状态: 推断\]/);
    }
  }

  const visibleCityIds = new Set(getLiubiao196VisibleCityIds(state, 'liu-biao'));
  const targetIds = [...new Set(state.cities.filter((city) =>
    visibleCityIds.has(city.id) && city.ownerFactionId !== 'liu-biao').map((city) => city.ownerFactionId))].sort();
  const treatyFixture: Liubiao196State = {
    ...state,
    factions: state.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 0 } } : item),
    proposals: [],
    treaties: targetIds.flatMap((targetId) => (['peace', 'alliance', 'marriage'] as const).map((kind) => ({
      id: `tc12-${targetId}-${kind}`, fromFactionId: 'liu-biao', toFactionId: targetId, kind, formedDate: state.date
    })))
  };
  const diplomatAction = (fixture: Liubiao196State) => recommendationFor(fixture, 'kuai-yue');
  const pending = applyLiubiao196Command(treatyFixture, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'truce'
  });
  const withdraw = diplomatAction(pending);
  assert.equal(withdraw.actionId, 'A-DIP-002');
  assert.equal(withdraw.command?.type, 'withdraw-diplomacy');
  assert.doesNotThrow(() => applyLiubiao196Command(pending, withdraw.command!));

  const giftFixture = { ...treatyFixture, factions: treatyFixture.factions.map((item) => item.id === 'liu-biao'
    ? { ...item, resources: { ...item.resources, gold: 100000 } } : item) };
  const gift = diplomatAction(giftFixture);
  assert.equal(gift.actionId, 'A-DIP-003');
  assert.equal(gift.command?.type, 'gift-diplomacy');
  if (gift.command?.type !== 'gift-diplomacy') throw new Error('expected a gift command');
  assert.equal(getLiubiao196InstantDiplomacyPreview(giftFixture, 'gift', gift.command.toFactionId).available, true);

  const truce = diplomatAction(treatyFixture);
  assert.equal(truce.actionId, 'A-DIP-004');
  assert.equal(truce.command?.type, 'propose-diplomacy');
  if (truce.command?.type !== 'propose-diplomacy') throw new Error('expected a truce proposal');
  assert.equal(truce.command.action, 'truce');
  assert.equal(getLiubiao196ProposalPreview(treatyFixture, truce.command.toFactionId, 'truce').available, true);

  const withTruces: Liubiao196State = {
    ...treatyFixture,
    truces: targetIds.map((targetId) => s09TruceRecord(treatyFixture, 'liu-biao', targetId))
  };
  const aid = diplomatAction(withTruces);
  assert.equal(aid.actionId, 'A-DIP-006');
  assert.equal(aid.command?.type, 'propose-diplomacy');
  if (aid.command?.type !== 'propose-diplomacy') throw new Error('expected an aid proposal');
  assert.equal(aid.command.action, 'aid');
  assert.equal(getLiubiao196ProposalPreview(withTruces, aid.command.toFactionId, 'aid').available, true);

  const withAidCooldown: Liubiao196State = {
    ...withTruces,
    diplomacyCooldowns: targetIds.map((targetId) => {
      const [factionAId, factionBId] = ['liu-biao', targetId].sort();
      return { factionAId, factionBId, action: 'aid' as const, treatyKinds: [], lastUsedDate: { ...state.date } };
    })
  };
  const brokenTreaty = diplomatAction(withAidCooldown);
  assert.equal(brokenTreaty.actionId, 'A-DIP-007');
  assert.equal(brokenTreaty.command?.type, 'break-treaty');
  if (brokenTreaty.command?.type !== 'break-treaty') throw new Error('expected a break-treaty command');
  assert.equal(getLiubiao196InstantDiplomacyPreview(withAidCooldown, 'break-treaty', brokenTreaty.command.toFactionId).available, true);
  assert.doesNotMatch(brokenTreaty.rationale, /自动执行/);

  const allVisibleTargets = diplomacyAdviserWithTwoSingleCityTargets(base);
  const submissionTargetIds = ['cao-cao', 'zhang-xiu'].sort((first, second) => first.localeCompare(second));
  const submissionFixture: Liubiao196State = {
    ...allVisibleTargets,
    factions: allVisibleTargets.factions.map((item) => item.id === 'liu-biao'
      ? { ...item, resources: { ...item.resources, gold: 0 } } : item),
    treaties: submissionTargetIds.flatMap((targetId) => (['alliance', 'marriage', 'peace'] as const).map((kind) => ({
      id: `tc12-${targetId}-${kind}`, fromFactionId: 'liu-biao', toFactionId: targetId,
      kind, formedDate: allVisibleTargets.date
    }))),
    truces: submissionTargetIds.map((targetId) => s09TruceRecord(allVisibleTargets, 'liu-biao', targetId))
  };
  assert.equal(getLiubiao196ProposalPreview(submissionFixture, submissionTargetIds[0]!, 'submission').available, true);
  const submission = recommendationFor(submissionFixture, 'kuai-yue');
  assert.equal(submission.actionId, 'A-DIP-005');
  assert.deepEqual(submission.command, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao',
    toFactionId: submissionTargetIds[0], action: 'submission'
  });
  assert.doesNotThrow(() => applyLiubiao196Command(submissionFixture, submission.command!));
});

// ===== 21.09 停战完整切片：TC-1..TC-11（AC-1..AC-11）=====
function s09State(seed: number): Liubiao196State { return createLiubiao196State(seed); }
function s09AddDays(date: Liubiao196Date, amount: number): Liubiao196Date {
  const daysIn = (year: number, month: number) => month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
  const result = { ...date };
  for (let index = 0; index < amount; index += 1) {
    result.day += 1;
    if (result.day > daysIn(result.year, result.month)) { result.day = 1; result.month += 1; }
    if (result.month > 12) { result.month = 1; result.year += 1; }
  }
  return result;
}
function s09TruceRecord(state: Liubiao196State, first: string, second: string): Liubiao196Truce {
  const [factionAId, factionBId] = [first, second].sort((left, right) => left.localeCompare(right));
  return {
    factionAId, factionBId, effectiveDate: state.date,
    expiresDate: s09AddDays(state.date, liubiao196TruceDurationDays.initialRemainingDays),
    remainingDays: liubiao196TruceDurationDays.initialRemainingDays
  };
}
function s09ProposeTruce(state: Liubiao196State, target = 'zhang-xiu'): Liubiao196State {
  return applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action: 'truce' });
}
function s09AckLast(state: Liubiao196State): Liubiao196State {
  const notice = state.notifications.at(-1);
  assert.ok(notice, 'expected a notice to acknowledge');
  return applyLiubiao196Command(state, { type: 'acknowledge-notification', notificationId: notice!.id });
}
function s09AdvanceDays(state: Liubiao196State, days: number): Liubiao196State {
  let next = state;
  for (let index = 0; index < days; index += 1) {
    next = applyLiubiao196Command(next, { type: 'advance-day' });
    while (true) {
      const notice = next.notifications.find((item) => item.pause && isLiubiao196PlayerNotification(next, item));
      if (!notice) break;
      if (notice.eventChoices) {
        next = applyLiubiao196Command(next, { type: 'resolve-random-event', notificationId: notice.id, choiceId: notice.eventChoices[0]!.id });
      } else {
        next = applyLiubiao196Command(next, { type: 'acknowledge-notification', notificationId: notice.id });
      }
    }
  }
  return next;
}
function s09ResolveTruce(seed: number): Liubiao196State {
  let state = s09AckLast(s09ProposeTruce(s09State(seed)));
  for (let index = 0; index < 7; index += 1) state = applyLiubiao196Command(state, { type: 'advance-day' });
  return state;
}
function s09WithGarrison(state: Liubiao196State, cityId: string, infantry: number): Liubiao196State {
  return { ...state, cities: state.cities.map((city) => city.id === cityId
    ? { ...city, movableGarrison: { infantry, cavalry: 0, navy: 0 } } : city) };
}
function s09CampaignTo(state: Liubiao196State, targetCityId: string, food: number): Liubiao196Command {
  return {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId,
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food
  };
}
function s09Treaty(kind: 'peace' | 'alliance' | 'marriage', date: Liubiao196Date, id = `s09-treaty-${kind}`) {
  return { id, fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', kind, formedDate: date } as const;
}

test('21.09 TC-1 v25→v26 迁移：注入 truces=[] 且其余字段/RNG/日志/通知不变，v4/v24 逐级到 26', () => {
  const base = s09ProposeTruce(s09State(901));
  const raw: any = JSON.parse(serializeLiubiao196State(base));
  raw.version = 25;
  delete raw.truces;
  const migrated = deserializeLiubiao196State(JSON.stringify(raw));
  assert.equal(migrated.version, 29);
  assert.deepEqual(migrated.truces, []);
  assert.deepEqual(migrated, { ...base, version: 29, truces: [], diplomacyCooldowns: [] });
  for (const version of [4, 24]) {
    const legacy: any = JSON.parse(serializeLiubiao196State(base));
    legacy.version = version;
    delete legacy.truces;
    const loaded = deserializeLiubiao196State(JSON.stringify(legacy));
    assert.equal(loaded.version, 29);
    assert.deepEqual(loaded.truces, []);
    assert.deepEqual(loaded.proposals, base.proposals);
    assert.deepEqual(loaded.treaties, base.treaties);
    assert.deepEqual(loaded.notifications, base.notifications);
    assert.deepEqual(loaded.log, base.log);
  }
});

test('21.09 TC-2 v26 整档校验：缺字段/形状/引用/有序对/日期/残留/重复键/条约混同均整档拒绝', () => {
  const valid: any = JSON.parse(serializeLiubiao196State(s09ResolveTruce(902)));
  assert.equal(deserializeLiubiao196State(JSON.stringify(valid)).truces.length, 1);
  const cases: ReadonlyArray<readonly [string, (draft: any) => void]> = [
    ['缺 truces', (draft) => { delete draft.truces; }],
    ['truces 非数组', (draft) => { draft.truces = {}; }],
    ['非法势力引用', (draft) => { draft.truces[0].factionBId = 'ghost'; }],
    ['端点相等', (draft) => { draft.truces[0].factionBId = draft.truces[0].factionAId; }],
    ['非字典序', (draft) => { draft.truces[0].factionAId = 'zhang-xiu'; draft.truces[0].factionBId = 'liu-biao'; }],
    ['失效日不等于生效日加60', (draft) => { draft.truces[0].expiresDate = s09AddDays(draft.truces[0].effectiveDate, 59); }],
    ['失效日不晚于当前日期', (draft) => { draft.truces[0].effectiveDate = { year: 195, month: 1, day: 1 }; draft.truces[0].expiresDate = { year: 195, month: 3, day: 2 }; draft.truces[0].remainingDays = 1; }],
    ['剩余天数与失效日不一致', (draft) => { draft.truces[0].remainingDays -= 1; }],
    ['归零残留', (draft) => { draft.truces[0].remainingDays = 0; }],
    ['同一对两条', (draft) => { draft.truces.push({ ...draft.truces[0] }); }],
    ['停战写成条约', (draft) => { draft.treaties.push(s09Treaty('peace' as any, { year: 196, month: 1, day: 1 }, 's09-bad-kind')); draft.treaties[0].kind = 'truce'; }]
  ];
  for (const [name, mutate] of cases) {
    const draft = structuredClone(valid);
    mutate(draft);
    const snapshot = JSON.stringify(draft);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(draft)), /invalid state data/, name);
    assert.equal(JSON.stringify(draft), snapshot, name);
  }
  const coexisting = structuredClone(valid);
  coexisting.treaties.push(s09Treaty('peace', { year: 196, month: 1, day: 1 }, 's09-coexist'));
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(coexisting)), coexisting);
});

test('21.09 TC-3 发起去重：未到期停战/反向势力对/pending 均拒绝且状态深度不变，预览同步禁用', () => {
  const active = s09AckLast(s09ResolveTruce(903));
  const snapshot = serializeLiubiao196State(active);
  assert.throws(() => s09ProposeTruce(active), /active truce/);
  assert.equal(serializeLiubiao196State(active), snapshot);
  const reversed = { ...active, truces: active.truces.map((truce) => ({ ...truce, factionAId: 'zhang-xiu', factionBId: 'liu-biao' })) };
  assert.throws(() => s09ProposeTruce(reversed), /active truce/);
  const pending = s09AckLast(s09ProposeTruce(s09State(904)));
  assert.throws(() => s09ProposeTruce(pending), /equivalent diplomacy proposal is already pending/);
  const preview = getLiubiao196ProposalPreview(active, 'zhang-xiu', 'truce');
  assert.equal(preview.available, false);
  assert.equal(preview.disabledReason, '已有未到期停战');
  assert.equal(serializeLiubiao196State(active), snapshot);
  const other = applyLiubiao196Command(active, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'peace' });
  assert.equal(other.proposals.length, active.proposals.length + 1);
});

test('21.09 TC-4 第7日接受生成停战：生效日 196-01-08、失效日 196-03-08（D5）、剩余60且只写日志不追加通知', () => {
  const pending = s09AckLast(s09ProposeTruce(s09State(905)));
  const beforeNoticeCount = pending.notifications.length;
  let resolved = pending;
  for (let index = 0; index < 7; index += 1) resolved = applyLiubiao196Command(resolved, { type: 'advance-day' });
  assert.deepEqual(resolved.date, { year: 196, month: 1, day: 8 });
  assert.equal(resolved.proposals.at(-1)?.status, 'accepted');
  assert.equal(resolved.proposals.at(-1)?.daysRemaining, 24);
  assert.equal(resolved.truces.length, 1);
  assert.deepEqual(resolved.truces[0], {
    factionAId: 'liu-biao', factionBId: 'zhang-xiu',
    effectiveDate: { year: 196, month: 1, day: 8 }, expiresDate: { year: 196, month: 3, day: 8 }, remainingDays: 60
  });
  assert.equal(resolved.log.filter((line) => line.includes('停战生效')).length, 1);
  assert.equal(resolved.notifications.length, beforeNoticeCount + 1);
  assert.equal(resolved.notifications.at(-1)?.id, `diplomacy-response-${resolved.proposals.at(-1)!.id}`);
  assert.equal(resolved.notifications.at(-1)?.pause, true);
  assert.deepEqual(resolved.treaties, pending.treaties);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('21.09 TC-5 接受判定：霸道方针不妨碍停战、同类条约不触发、在途互攻按 §4 拒绝', () => {
  assert.equal(s09State(906).factions.find((faction) => faction.id === 'zhang-xiu')?.doctrine, 'badao');
  assert.equal(s09ResolveTruce(906).proposals.at(-1)?.status, 'accepted');
  const withTreaty = { ...s09State(907), treaties: [s09Treaty('peace', { year: 196, month: 1, day: 1 })] };
  let accepted = s09AckLast(s09ProposeTruce(withTreaty));
  for (let index = 0; index < 7; index += 1) accepted = applyLiubiao196Command(accepted, { type: 'advance-day' });
  assert.equal(accepted.proposals.at(-1)?.status, 'accepted');
  assert.equal(accepted.truces.length, 1);
  assert.deepEqual(accepted.treaties, withTreaty.treaties);
  let mutual = s09AckLast(s09ProposeTruce(s09State(908)));
  const campaign = (id: string, factionId: string, from: string, target: string): Liubiao196CampaignLike => ({
    id, factionId, fromCityId: from, targetCityId: target, commanderId: factionId === 'liu-biao' ? 'liu-biao' : 'zhang-xiu',
    deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 300, remainingDays: 20, trainingAtLaunch: 50
  });
  mutual = {
    ...mutual,
    campaigns: [
      campaign('s09-atk-a', 'liu-biao', 'xiangyang', 'wancheng'),
      campaign('s09-atk-b', 'zhang-xiu', 'wancheng', 'xiangyang')
    ]
  };
  for (let index = 0; index < 7; index += 1) mutual = applyLiubiao196Command(mutual, { type: 'advance-day' });
  assert.equal(mutual.proposals.at(-1)?.status, 'rejected');
  assert.deepEqual(mutual.truces, []);
  assert.equal(mutual.log.some((line) => line.includes('停战生效')), false);
  assert.equal(mutual.notifications.filter((item) => item.id.startsWith('diplomacy-response-')).length, 1);
});

type Liubiao196CampaignLike = NonNullable<Liubiao196State['campaigns'][number]>;

test('21.09 TC-6 每日第1步递减：逐日 59…1、失效日移除并写一条日志、无通知暂停', () => {
  const active = s09AckLast(s09ResolveTruce(909));
  let state = s09AdvanceDays(active, 59);
  assert.deepEqual(state.date, { year: 196, month: 3, day: 7 });
  assert.equal(state.truces[0]?.remainingDays, 1);
  const beforeNotices = state.notifications.length;
  state = s09AdvanceDays(state, 1);
  assert.deepEqual(state.date, { year: 196, month: 3, day: 8 });
  assert.deepEqual(state.truces, []);
  assert.equal(state.log.filter((line) => /的停战于.*失效。/.test(line)).length, 1);
  assert.equal(state.notifications.length, beforeNotices);
  assert.equal(state.notifications.some((notice) => notice.title.includes('停战')), false);
  assert.deepEqual(s09AdvanceDays(active, 60), state);
});

test('21.09 TC-7 出征原子拒绝与不阻断项：调兵/第三方/提议不受限，失效后可出击', () => {
  const active = s09WithGarrison(s09AckLast(s09ResolveTruce(910)), 'xiangyang', 1000);
  const snapshot = serializeLiubiao196State(active);
  assert.throws(() => applyLiubiao196Command(active, s09CampaignTo(active, 'wancheng', 400)), /active truce/);
  assert.equal(serializeLiubiao196State(active), snapshot);
  const moved = applyLiubiao196Command(active, {
    type: 'move-garrison', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye',
    officerId: 'cai-mao', infantry: 10, cavalry: 0, navy: 0, food: 10
  });
  assert.equal(moved.transfers.length, active.transfers.length + 1);
  const third = applyLiubiao196Command(active, s09CampaignTo(active, 'jiangxia', 300));
  assert.equal(third.campaigns.at(-1)?.targetCityId, 'jiangxia');
  const offered = applyLiubiao196Command(active, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'peace' });
  assert.equal(offered.proposals.at(-1)?.action, 'peace');
  const expired = s09AdvanceDays(active, 60);
  assert.deepEqual(expired.truces, []);
  const afterExpiry = applyLiubiao196Command(expired, s09CampaignTo(expired, 'wancheng', 400));
  assert.equal(afterExpiry.campaigns.at(-1)?.targetCityId, 'wancheng');
});

test('21.09 TC-8 NPC 选敌四处入口：顾问/月度出征/征募优先级/208历史事件均避开停战对方', () => {
  // ① 顾问军事选敌（:2702）
  const adviserBase = militaryAdviserState();
  const adviserCities = adviserBase.cities.map((city) => city.id === 'jiangxia' ? { ...city, ownerFactionId: 'liu-biao' } : city);
  const adviserControl = recommendationFor({ ...adviserBase, cities: adviserCities }, 'cai-mao');
  assert.equal(adviserControl.command?.type, 'launch-campaign');
  assert.equal(adviserControl.command.targetCityId, 'wancheng');
  const adviserTruce = recommendationFor({
    ...adviserBase, cities: adviserCities, truces: [s09TruceRecord(adviserBase, 'liu-biao', 'zhang-xiu')]
  }, 'cai-mao');
  assert.notEqual(adviserTruce.command?.type === 'launch-campaign' && adviserTruce.command.targetCityId === 'wancheng', true);

  // ② 月度 NPC 出征选敌（:3381）
  const prepareNpc = (withTruce: boolean): Liubiao196State => {
    const base = s09State(911);
    const state: Liubiao196State = {
      ...base,
      cities: base.cities.map((city) => city.id === 'wancheng'
        ? { ...city, movableGarrison: { infantry: 1500, cavalry: 0, navy: 0 } } : city),
      factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
        ? { ...faction, resources: { gold: 10000, food: 10000 } } : faction),
      truces: withTruce ? [s09TruceRecord(base, 'liu-biao', 'zhang-xiu')] : []
    };
    return state;
  };
  const attacksPlayer = (state: Liubiao196State) => state.campaigns.some((campaign) =>
    campaign.factionId === 'zhang-xiu'
    && state.cities.find((city) => city.id === campaign.targetCityId)?.ownerFactionId === 'liu-biao');
  assert.equal(attacksPlayer(s09AdvanceDays(prepareNpc(false), 31)), true);
  assert.equal(attacksPlayer(s09AdvanceDays(prepareNpc(true), 31)), false);

  // ③ 征募优先级中的敌对邻邦计数（:3293）
  const prepareRecruit = (withTruce: boolean): Liubiao196State => {
    const base = s09State(912);
    const state: Liubiao196State = {
      ...base,
      cities: base.cities.map((city) => ['hanzhong', 'chengdu', 'tianshui'].includes(city.id)
        ? { ...city, ownerFactionId: 'zhang-xiu' } : city),
      persons: base.persons.map((person) => person.id === 'jia-xu' ? { ...person, cityId: 'hanzhong' } : person),
      factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
        ? { ...faction, resources: { gold: 10000, food: 10000 } } : faction),
      truces: withTruce ? [s09TruceRecord(base, 'liu-biao', 'zhang-xiu')] : []
    };
    return state;
  };
  const firstRecruitCity = (state: Liubiao196State) => state.log.filter((line) =>
    line.includes('【张绣】') && line.includes('征募步军'))[0] ?? '';
  assert.match(firstRecruitCity(s09AdvanceDays(prepareRecruit(false), 31)), /宛城/);
  assert.match(firstRecruitCity(s09AdvanceDays(prepareRecruit(true), 31)), /汉中/);

  // ④ 208 曹操南下历史事件（:3078）
  const prepare208 = (withTruce: boolean): Liubiao196State => {
    const base = s09State(913);
    return {
      ...base,
      date: { year: 208, month: 8, day: 31 },
      cities: base.cities.map((city) => city.id === 'wancheng'
        ? { ...city, ownerFactionId: 'cao-cao', movableGarrison: { infantry: 1500, cavalry: 0, navy: 0 } } : city),
      persons: base.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'wancheng' } : person),
      factions: base.factions.map((faction) => faction.id === 'cao-cao'
        ? { ...faction, resources: { gold: 10000, food: 10000 } } : faction),
      historicalEvents: base.historicalEvents.map((record) => record.id === 'cao-cao-south-208'
        ? { ...record, status: 'unseen' as const, checkedDate: null }
        : { ...record, status: 'missed' as const, checkedDate: { year: 196, month: 1, day: 1 } }),
      truces: withTruce ? [s09TruceRecord(base, 'cao-cao', 'liu-biao')] : []
    };
  };
  const southward = (state: Liubiao196State) => state.campaigns.some((campaign) =>
    campaign.factionId === 'cao-cao' && campaign.targetCityId === 'xiangyang');
  assert.equal(southward(applyLiubiao196Command(prepare208(false), { type: 'advance-day' })), true);
  assert.equal(southward(applyLiubiao196Command(prepare208(true), { type: 'advance-day' })), false);
});

test('21.09 TC-9 存档往返：truces 字段一致，读档后第1步继续递减并在原失效日失效', () => {
  const active = s09AckLast(s09ResolveTruce(914));
  const serialized = serializeLiubiao196State(active);
  const restored = deserializeLiubiao196State(serialized);
  assert.deepEqual(restored, active);
  assert.deepEqual(restored.truces, active.truces);
  assert.equal(restored.version, 29);
  const expired = s09AdvanceDays(restored, 60);
  assert.deepEqual(expired.date, { year: 196, month: 3, day: 8 });
  assert.deepEqual(expired.truces, []);
  assert.equal(expired.log.filter((line) => /的停战于.*失效。/.test(line)).length, 1);
  assert.deepEqual(expired, s09AdvanceDays(active, 60));
});

test('21.09 TC-10 分离边界：停战不写 treaties/Treaty.kind 仍三类，与永久条约共存互不影响', () => {
  const active = s09AckLast(s09ResolveTruce(915));
  const coexisting = { ...active, treaties: [...active.treaties, s09Treaty('peace', { year: 196, month: 1, day: 1 })] };
  assert.equal(active.treaties.length, 0);
  assert.equal(active.truces.length, 1);
  assert.equal(coexisting.treaties.every((treaty) => ['alliance', 'peace', 'marriage'].includes(treaty.kind)), true);
  assert.equal(coexisting.truces.length, 1);
  assert.deepEqual(liubiao196DiplomacyActions, ['peace', 'alliance', 'marriage', 'truce', 'submission', 'aid']);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(coexisting)), coexisting);
  const pendingState = applyLiubiao196Command(coexisting, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'peace' });
  const withdrawn = applyLiubiao196Command(pendingState, { type: 'withdraw-diplomacy', proposalId: pendingState.proposals.at(-1)!.id });
  assert.deepEqual(withdrawn.truces, coexisting.truces);
  assert.deepEqual(withdrawn.treaties, coexisting.treaties);
});

test('21.09 TC-11 无存活接受方：第7日跳过回应，提议继续倒计时至作废且不生成停战', () => {
  const base = s09State(916);
  const rulerless = { ...base, factions: base.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, rulerPersonId: null } : faction) };
  let state = s09AdvanceDays(s09AckLast(s09ProposeTruce(rulerless)), 7);
  assert.deepEqual(state.date, { year: 196, month: 1, day: 8 });
  assert.equal(state.proposals.at(-1)?.status, 'pending');
  assert.deepEqual(state.truces, []);
  assert.equal(state.notifications.filter((notice) => notice.id.startsWith('diplomacy-response-')).length, 0);
  state = s09AdvanceDays(state, 24);
  assert.deepEqual(state.date, { year: 196, month: 2, day: 1 });
  assert.equal(state.proposals.at(-1)?.status, 'expired');
  assert.equal(state.proposals.at(-1)?.daysRemaining, 0);
  assert.deepEqual(state.truces, []);
  assert.equal(state.log.filter((line) => line.includes('已过期')).length, 1);
});

// ===== 21.08/21.10 切片 A：AC-1..AC-20 / TC-1..TC-22（稳定场景 ID A-TC-1..A-TC-20）=====
// 清空 NPC 君主野望以隔离每日野望奖励对资源/守军的干扰；本切片判定与结算不依赖 NPC 野望。
function aState(seed: number): Liubiao196State { return { ...createLiubiao196State(seed), rulerAmbitions: [] }; }
function aPropose(state: Liubiao196State, target: string, action: Liubiao196DiplomacyAction): Liubiao196State {
  return applyLiubiao196Command(state, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: target, action });
}
function aAssertReject(state: Liubiao196State, command: Liubiao196Command, pattern: RegExp): void {
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, command), pattern);
  assert.equal(serializeLiubiao196State(state), before);
}
function aAckAll(state: Liubiao196State): Liubiao196State {
  return state.notifications.filter((notice) => !notice.eventChoices)
    .reduce((current, notice) => applyLiubiao196Command(current, { type: 'acknowledge-notification', notificationId: notice.id }), state);
}
function aAdvanceAck(state: Liubiao196State, days: number): Liubiao196State {
  let current = state;
  for (let index = 0; index < days; index += 1) current = applyLiubiao196Command(aAckAll(current), { type: 'advance-day' });
  return current;
}
function aResolve(state: Liubiao196State, target: string, action: Liubiao196DiplomacyAction): { resolved: Liubiao196State; id: string } {
  const proposed = aPropose(state, target, action);
  const id = proposed.proposals.at(-1)!.id;
  return { resolved: aAdvanceAck(aAckAll(proposed), 7), id };
}
// 劝降成功后目标势力消亡，其提议（含已接受记录）随之一并清理；判定结果由回应通知承载（D4）。
function aLastDecision(state: Liubiao196State): 'accepted' | 'rejected' | null {
  const notice = [...state.notifications].reverse().find((item) => item.id.startsWith('diplomacy-response-'));
  if (!notice) return null;
  return notice.title.includes('接受了') ? 'accepted' : notice.title.includes('拒绝了') ? 'rejected' : null;
}
function aSetFavor(state: Liubiao196State, from: string, to: string, favor: number): Liubiao196State {
  return { ...state, personRelations: [...state.personRelations.filter((item) => item.fromPersonId !== from || item.toPersonId !== to), { fromPersonId: from, toPersonId: to, favor, trust: 50 }] };
}
function aSetTroops(state: Liubiao196State, cityId: string, infantry: number): Liubiao196State {
  return { ...state, cities: state.cities.map((item) => item.id === cityId ? { ...item, movableGarrison: { infantry, cavalry: 0, navy: 0 } } : item) };
}
function aSetResources(state: Liubiao196State, factionId: string, gold: number, food: number): Liubiao196State {
  return { ...state, factions: state.factions.map((item) => item.id === factionId ? { ...item, resources: { gold, food } } : item) };
}
function aAddTreaty(state: Liubiao196State, from: string, to: string, kind: 'peace' | 'alliance' | 'marriage'): Liubiao196State {
  return { ...state, treaties: [...state.treaties, { id: `a-treaty-${from}-${to}-${kind}-${state.treaties.length}`, fromFactionId: from, toFactionId: to, kind, formedDate: state.date }] };
}
function aCooldown(state: Liubiao196State, first: string, second: string, action: 'submission' | 'aid', lastUsedDate: Liubiao196Date): Liubiao196State {
  const [factionAId, factionBId] = first.localeCompare(second) <= 0 ? [first, second] : [second, first];
  const entry: Liubiao196DiplomacyCooldown = { factionAId, factionBId, action, treatyKinds: [], lastUsedDate };
  return { ...state, diplomacyCooldowns: [...state.diplomacyCooldowns.filter((item) => item.factionAId !== factionAId || item.factionBId !== factionBId || item.action !== action), entry]
    .sort((left, right) => left.factionAId.localeCompare(right.factionAId) || left.factionBId.localeCompare(right.factionBId) || left.action.localeCompare(right.action)) };
}
function aAssertNoActiveRef(state: Liubiao196State, extinctId: string): void {
  assert.equal(state.factions.some((item) => item.id === extinctId), false);
  assert.equal(state.cities.some((item) => item.ownerFactionId === extinctId), false);
  assert.equal(state.persons.some((item) => item.factionId === extinctId), false);
  assert.equal(state.treaties.some((item) => item.fromFactionId === extinctId || item.toFactionId === extinctId), false);
  assert.equal(state.proposals.some((item) => item.fromFactionId === extinctId || item.toFactionId === extinctId), false);
  assert.equal(state.campaigns.some((item) => item.factionId === extinctId), false);
  assert.equal(state.armies.some((item) => item.factionId === extinctId), false);
  assert.equal(state.transfers.some((item) => item.factionId === extinctId), false);
  assert.equal(state.personTransfers.some((item) => item.factionId === extinctId), false);
  assert.equal(state.scoutedRoads.some((item) => item.observerFactionId === extinctId || item.scoutedFactionId === extinctId), false);
  assert.equal(state.intelligenceReports.some((item) => item.observerFactionId === extinctId), false);
  assert.equal(state.diplomacyCooldowns.some((item) => item.factionAId === extinctId || item.factionBId === extinctId), false);
}

test('A-TC-1/AC-1 v26→v27 迁移：注入 diplomacyCooldowns=[] 且其余字段/RNG/日志/通知不变，v4/v25/v26 逐级到 27', () => {
  // 逐级迁移路径需保留场景自带 NPC 君主野望（旧档迁移会在 <18 分支按君主重建），故此处用原始工厂。
  const base = createLiubiao196State(1001);
  const raw: any = JSON.parse(serializeLiubiao196State(base));
  raw.version = 26;
  delete raw.diplomacyCooldowns;
  const migrated = deserializeLiubiao196State(JSON.stringify(raw));
  assert.equal(migrated.version, 29);
  assert.deepEqual(migrated.diplomacyCooldowns, []);
  assert.deepEqual(migrated, { ...base, version: 29 });
  const withProposal = aPropose(base, 'zhang-xiu', 'submission');
  for (const version of [4, 25, 26]) {
    const legacy: any = JSON.parse(serializeLiubiao196State(withProposal));
    legacy.version = version;
    delete legacy.diplomacyCooldowns;
    const loaded = deserializeLiubiao196State(JSON.stringify(legacy));
    assert.equal(loaded.version, 29, `v${version}`);
    assert.deepEqual(loaded.diplomacyCooldowns, [], `v${version}`);
    assert.deepEqual(loaded.proposals, withProposal.proposals, `v${version}`);
    assert.deepEqual(loaded.treaties, withProposal.treaties, `v${version}`);
    assert.deepEqual(loaded.notifications, withProposal.notifications, `v${version}`);
    assert.deepEqual(loaded.log, withProposal.log, `v${version}`);
    assert.equal(loaded.rngState, withProposal.rngState, `v${version}`);
  }
});

test('A-TC-2/AC-2 v27 整档校验：形状/引用/字典序/日期/动作/重复键/排序非法即拒绝，合法档往返保留', () => {
  const resolved = aResolve(aSetFavor(aState(1002), 'zhang-xiu', 'liu-biao', 59), 'zhang-xiu', 'submission').resolved;
  const valid: any = JSON.parse(serializeLiubiao196State(resolved));
  assert.equal(valid.diplomacyCooldowns.length, 1);
  assert.deepEqual(deserializeLiubiao196State(JSON.stringify(valid)), resolved);
  const cases: ReadonlyArray<readonly [string, (draft: any) => void]> = [
    ['缺字段', (draft) => { delete draft.diplomacyCooldowns; }],
    ['非数组', (draft) => { draft.diplomacyCooldowns = {}; }],
    ['悬挂势力引用', (draft) => { draft.diplomacyCooldowns[0].factionBId = 'ghost'; }],
    ['端点相等', (draft) => { draft.diplomacyCooldowns[0].factionBId = draft.diplomacyCooldowns[0].factionAId; }],
    ['非字典序', (draft) => { draft.diplomacyCooldowns[0].factionAId = 'zhang-xiu'; draft.diplomacyCooldowns[0].factionBId = 'liu-biao'; }],
    ['非法动作', (draft) => { draft.diplomacyCooldowns[0].action = 'giftx'; }],
    ['未来日期', (draft) => { draft.diplomacyCooldowns[0].lastUsedDate = { year: 196, month: 2, day: 1 }; }],
    ['重复键', (draft) => { draft.diplomacyCooldowns.push({ ...draft.diplomacyCooldowns[0] }); }],
    ['treatyKinds 非空', (draft) => { draft.diplomacyCooldowns[0].treatyKinds = ['peace']; }],
    ['形状多余字段', (draft) => { draft.diplomacyCooldowns[0].extra = 1; }],
    ['数组未按势力对排序', (draft) => { draft.diplomacyCooldowns.unshift({ factionAId: 'sun-quan', factionBId: 'zhang-xiu', action: 'aid', treatyKinds: [], lastUsedDate: { year: 196, month: 1, day: 1 } }); }]
  ];
  for (const [name, mutate] of cases) {
    const draft = structuredClone(valid);
    mutate(draft);
    const snapshot = JSON.stringify(draft);
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(draft)), /invalid state data/, name);
    assert.equal(JSON.stringify(draft), snapshot, name);
  }
});

test('A-TC-3/AC-3+AC-8+AC-10 劝降好感 60 接受：逐字段不变、钱粮并入、人物转属、原君主为武将、无新条约', () => {
  const initial = aState(1003);
  const source = { ...initial, cities: initial.cities.map((city) => city.id === 'wancheng' ? { ...city, welfare: 17 } : city) };
  const originalCity = source.cities.find((item) => item.id === 'wancheng')!;
  const sourceXiangyang = source.cities.find((item) => item.id === 'xiangyang')!;
  const base = aSetFavor({
    ...source,
    cities: source.cities.map((item) => item.id === 'wancheng' ? { ...item, developmentFocus: 'commerce' as const } : item)
  }, 'zhang-xiu', 'liu-biao', 60);
  const { resolved, id } = aResolve(base, 'zhang-xiu', 'submission');
  assert.equal(aLastDecision(resolved), 'accepted');
  const mergedCity = resolved.cities.find((item) => item.id === 'wancheng')!;
  assert.equal(mergedCity.ownerFactionId, 'liu-biao');
  assert.equal(mergedCity.developmentFocus, null);
  for (const field of ['name', 'region', 'x', 'y', 'population', 'land', 'agriculture', 'welfare', 'fort', 'mobilizedPopulationPercent', 'training', 'civicWorks', 'cityWorks', 'fixedGarrison', 'movableGarrison'] as const) {
    assert.deepEqual(mergedCity[field], originalCity[field], field);
  }
  assert.deepEqual(resolved.cities.find((item) => item.id === 'xiangyang'), sourceXiangyang);
  assert.equal(resolved.factions.find((item) => item.id === 'liu-biao')!.resources.gold, 2200);
  assert.equal(resolved.factions.find((item) => item.id === 'liu-biao')!.resources.food, 5000);
  for (const original of base.persons.filter((item) => item.factionId === 'zhang-xiu')) {
    const after = resolved.persons.find((item) => item.id === original.id)!;
    assert.equal(after.factionId, 'liu-biao');
    assert.equal(after.loyalty, 40);
    assert.equal(after.office, 'none');
    assert.equal(after.cityId, original.cityId);
    assert.deepEqual(after.health, original.health);
  }
  assert.equal(resolved.persons.find((item) => item.id === 'zhang-xiu')?.status, 'alive');
  assert.equal(resolved.persons.find((item) => item.id === 'zhang-xiu')?.office, 'none');
  assert.equal(resolved.rulerPersonId, base.rulerPersonId);
  assert.equal(resolved.designatedHeirPersonId, base.designatedHeirPersonId);
  assert.deepEqual(resolved.treaties, base.treaties);
  assert.deepEqual(resolved.truces, base.truces);
  assert.equal(resolved.notifications.filter((item) => item.id === `diplomacy-response-${id}` && item.pause).length, 1);
  assert.equal(resolved.diplomacyCooldowns.length, 0);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('A-TC-4/AC-3 劝降条件 2（D8）：相邻可调守军合计 2D+2 接受、2D 拒绝，严格小于且方整', () => {
  const defense = liubiao196CityDefense(aState(1004).cities.find((item) => item.id === 'wancheng')!);
  const accepted = aResolve(aSetFavor(aSetTroops(aState(1004), 'xiangyang', 2 * defense + 2), 'zhang-xiu', 'liu-biao', 59), 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(accepted), 'accepted');
  const rejected = aResolve(aSetFavor(aSetTroops(aState(1004), 'xiangyang', 2 * defense), 'zhang-xiu', 'liu-biao', 59), 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(rejected), 'rejected');
});

test('A-TC-5/AC-4 目标无城只按好感：60 接受、59 拒绝且条件 2 不适用', () => {
  const prepare = (favor: number): Liubiao196State => {
    const source = aState(1005);
    const target: Liubiao196State = {
      ...source,
      factions: source.factions.map((item) => item.id === 'he-yi' ? { ...item, rulerPersonId: 'jia-xu' } : item),
      persons: source.persons.map((item) => item.id === 'jia-xu' ? { ...item, factionId: 'he-yi', cityId: 'wancheng' } : item)
    };
    return aSetFavor(target, 'jia-xu', 'liu-biao', favor);
  };
  assert.equal(aLastDecision(aResolve(prepare(60), 'he-yi', 'submission').resolved), 'accepted');
  assert.equal(aLastDecision(aResolve(prepare(59), 'he-yi', 'submission').resolved), 'rejected');
});

test('A-TC-6/AC-4 第三方结盟阻断劝降，与发起方求和/联姻不阻断且成功后清除', () => {
  const blocked = aResolve(aAddTreaty(aSetFavor(aState(1006), 'zhang-xiu', 'liu-biao', 80), 'zhang-xiu', 'cao-cao', 'alliance'), 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(blocked), 'rejected');
  assert.equal(getLiubiaoPersonRelation(blocked, 'zhang-xiu', 'liu-biao').favor, 60);
  const friendly = aAddTreaty(aSetFavor(aState(1007), 'zhang-xiu', 'liu-biao', 60), 'liu-biao', 'zhang-xiu', 'marriage');
  const accepted = aResolve(friendly, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(accepted), 'accepted');
  assert.equal(accepted.treaties.length, friendly.treaties.length - 1);
  assert.equal(accepted.treaties.some((item) => item.fromFactionId === 'zhang-xiu' || item.toFactionId === 'zhang-xiu'), false);
});

test('A-TC-7/AC-5 共同拒绝优先：在途互攻即使好感 80 也拒绝；同类条约对两类恒不成立', () => {
  const base = aSetFavor(aState(1008), 'zhang-xiu', 'liu-biao', 80);
  const campaign: Liubiao196State = { ...base, campaigns: [{
    id: 'a-attack', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 50,
    remainingDays: 30, trainingAtLaunch: 50
  }] };
  const rejected = aResolve(campaign, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(rejected), 'rejected');
  assert.equal(rejected.factions.some((item) => item.id === 'zhang-xiu'), true);
  const withPeace = aAddTreaty(aState(1008), 'liu-biao', 'zhang-xiu', 'peace');
  const accepted = aResolve(aSetFavor(withPeace, 'zhang-xiu', 'liu-biao', 80), 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(accepted), 'accepted');
});

test('A-TC-8/AC-6 劝降发起拒绝：2 城、同类 pending、冷却未满均状态深度不变，预览给出中文原因', () => {
  const base = aState(1009);
  const twoCities: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'submission' };
  aAssertReject(base, twoCities, /at most one city/);
  assert.match(getLiubiao196ProposalPreview(base, 'cao-cao', 'submission').disabledReason ?? '', /城池数/);
  const pending = aPropose(base, 'zhang-xiu', 'submission');
  const same: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'submission' };
  aAssertReject(pending, same, /already pending/);
  assert.match(getLiubiao196ProposalPreview(pending, 'zhang-xiu', 'submission').disabledReason ?? '', /同类待回应/);
  const cooling = aCooldown(base, 'zhang-xiu', 'liu-biao', 'submission', base.date);
  aAssertReject(cooling, same, /冷却/);
  const preview = getLiubiao196ProposalPreview(cooling, 'zhang-xiu', 'submission');
  assert.equal(preview.available, false);
  assert.match(preview.disabledReason ?? '', /30日内已发起，冷却至196-1-31/);
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(cooling, 'liu-biao', 'zhang-xiu', 'submission'), 30);
});

test('A-TC-9/AC-7 劝降拒绝后果：好感 −20，提议终态/通知/日志/记忆/冷却外深度不变', () => {
  const base = aSetFavor(aState(1010), 'zhang-xiu', 'liu-biao', 59);
  const proposed = aPropose(base, 'zhang-xiu', 'submission');
  const id = proposed.proposals.at(-1)!.id;
  const resolved = aAdvanceAck(aAckAll(proposed), 7);
  assert.equal(aLastDecision(resolved), 'rejected');
  assert.equal(getLiubiaoPersonRelation(resolved, 'zhang-xiu', 'liu-biao').favor, 39);
  // intelligenceReports 由 applyLiubiao196Command 每次按当前日期刷新，逐日推进必然更新 observedDate；
  // 此处只核对与劝降拒绝无关的实体字段，情报快照语义由 A-TC-17 单独覆盖。
  assert.deepEqual(resolved.date, { year: 196, month: 1, day: 8 });
  // rngState 由逐日推进的 nextRandom 改写，不属劝降拒绝后果；此处的比较集合排除日期/RNG/情报刷新。
  for (const key of ['cities', 'factions', 'treaties', 'truces', 'campaigns', 'armies', 'transfers', 'personTransfers', 'scoutedRoads'] as const) {
    assert.deepEqual(resolved[key], base[key], key);
  }
  assert.equal(resolved.diplomacyCooldowns.length, 1);
  assert.deepEqual(resolved.diplomacyCooldowns[0]!.lastUsedDate, { year: 196, month: 1, day: 8 });
  assert.deepEqual(getLiubiao196DiplomacyCooldownDeadline(resolved.diplomacyCooldowns[0]!.lastUsedDate), { year: 196, month: 2, day: 7 });
});

test('A-TC-10/AC-15 借兵转移：1000/3000→250/750，2500/5000→500/1000，双向守恒、不生成条约', () => {
  const cases: ReadonlyArray<readonly [number, number, number, number]> = [[1000, 3000, 250, 750], [2500, 5000, 500, 1000]];
  for (const [gold, food, expectedGold, expectedFood] of cases) {
    const base = aAddTreaty(aSetResources(aState(gold === 1000 ? 1011 : 1012), 'huang-zu', gold, food), 'liu-biao', 'huang-zu', 'alliance');
    const { resolved, id } = aResolve(base, 'huang-zu', 'aid');
    assert.equal(aLastDecision(resolved), 'accepted');
    const sender = resolved.factions.find((item) => item.id === 'liu-biao')!;
    const recipient = resolved.factions.find((item) => item.id === 'huang-zu')!;
    assert.equal(sender.resources.gold, 1200 + expectedGold);
    assert.equal(sender.resources.food, 2400 + expectedFood);
    assert.equal(recipient.resources.gold, gold - expectedGold);
    assert.equal(recipient.resources.food, food - expectedFood);
    assert.equal(recipient.resources.gold >= 0 && recipient.resources.food >= 0, true);
    assert.deepEqual(resolved.treaties, base.treaties);
    assert.deepEqual(resolved.truces, base.truces);
    assert.equal(resolved.notifications.filter((item) => item.id === `diplomacy-response-${id}` && item.pause).length, 1);
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  }
});

test('A-TC-11/AC-16 借兵好感门槛：50 接受、49 拒绝且 −10；在途互攻优先拒绝', () => {
  const prepare = (favor: number): Liubiao196State => aAddTreaty(aSetFavor(aState(1013), 'huang-zu', 'liu-biao', favor), 'liu-biao', 'huang-zu', 'alliance');
  assert.equal(aLastDecision(aResolve(prepare(50), 'huang-zu', 'aid').resolved), 'accepted');
  const rejected = aResolve(prepare(49), 'huang-zu', 'aid').resolved;
  assert.equal(aLastDecision(rejected), 'rejected');
  assert.equal(getLiubiaoPersonRelation(rejected, 'huang-zu', 'liu-biao').favor, 39);
  assert.deepEqual(rejected.factions, prepare(49).factions);
  const hostile = aAddTreaty(aSetFavor(aState(1013), 'huang-zu', 'liu-biao', 80), 'liu-biao', 'huang-zu', 'alliance');
  const campaign: Liubiao196State = { ...hostile, campaigns: [{
    id: 'a-aid-attack', factionId: 'huang-zu', fromCityId: 'jiangxia', targetCityId: 'xiangyang',
    commanderId: 'huang-zu', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 50,
    remainingDays: 30, trainingAtLaunch: 50
  }] };
  assert.equal(aLastDecision(aResolve(campaign, 'huang-zu', 'aid').resolved), 'rejected');
});

test('A-TC-12/AC-16 借兵发起拒绝：无盟约、冷却未满均深度不变且预览原因正确', () => {
  const base = aState(1014);
  const command: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'aid' };
  aAssertReject(base, command, /alliance/);
  assert.match(getLiubiao196ProposalPreview(base, 'huang-zu', 'aid').disabledReason ?? '', /结盟条约/);
  const allied = aAddTreaty(base, 'liu-biao', 'huang-zu', 'alliance');
  const cooling = aCooldown(allied, 'huang-zu', 'liu-biao', 'aid', base.date);
  aAssertReject(cooling, command, /冷却/);
  assert.match(getLiubiao196ProposalPreview(cooling, 'huang-zu', 'aid').disabledReason ?? '', /冷却至/);
});

test('A-TC-13/AC-7+AC-17 冷却跨档：拒绝日计起点、往返逐项一致、截止日前拒绝、截止日当日恢复', () => {
  const resolved = aResolve(aSetFavor(aState(1015), 'zhang-xiu', 'liu-biao', 59), 'zhang-xiu', 'submission').resolved;
  const restored = deserializeLiubiao196State(serializeLiubiao196State(resolved));
  assert.deepEqual(restored.diplomacyCooldowns, resolved.diplomacyCooldowns);
  // 以权威记录改写观察日期隔离 30 日内的 NPC 扩张/事件干扰；冷却派生只依赖 lastUsedDate 与当前日期。
  const before = { ...restored, date: { year: 196, month: 2, day: 6 } };
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(before, 'liu-biao', 'zhang-xiu', 'submission'), 1);
  aAssertReject(before, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'submission' }, /冷却/);
  const onDeadline = { ...restored, date: { year: 196, month: 2, day: 7 } };
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(onDeadline, 'liu-biao', 'zhang-xiu', 'submission'), 0);
  assert.equal(getLiubiao196ProposalPreview(onDeadline, 'zhang-xiu', 'submission').available, true);
  const allowed = aPropose(onDeadline, 'zhang-xiu', 'submission');
  assert.equal(allowed.proposals.at(-1)?.status, 'pending');
});

test('A-TC-14/AC-17 借兵成功冷却：30 日内与存读档后重复发起均拒绝', () => {
  const resolved = aResolve(aAddTreaty(aState(1016), 'liu-biao', 'huang-zu', 'alliance'), 'huang-zu', 'aid').resolved;
  assert.equal(resolved.diplomacyCooldowns.length, 1);
  assert.equal(resolved.diplomacyCooldowns[0]!.action, 'aid');
  const command: Liubiao196Command = { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'aid' };
  aAssertReject(aAckAll(resolved), command, /冷却/);
  aAssertReject(deserializeLiubiao196State(serializeLiubiao196State(resolved)), command, /冷却/);
});

test('A-TC-15/AC-9+AC-11 并入清理：三类条约全解除、truces 保留递减、目标 ID 无活动引用', () => {
  let base = aSetFavor(aState(1017), 'zhang-xiu', 'liu-biao', 60);
  base = aAddTreaty(aAddTreaty(aAddTreaty(base, 'zhang-xiu', 'cao-cao', 'peace'), 'zhang-xiu', 'sun-quan', 'marriage'), 'liu-biao', 'zhang-xiu', 'alliance');
  base = { ...base, truces: [{ factionAId: 'cao-cao', factionBId: 'liu-biao', effectiveDate: base.date, expiresDate: { year: 196, month: 3, day: 1 }, remainingDays: 60 }] };
  const resolved = aResolve(base, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(resolved), 'accepted');
  assert.equal(resolved.treaties.length, 0);
  assert.equal(resolved.truces.length, 1);
  assert.equal(resolved.truces[0]!.remainingDays, 53);
  const next = aAdvanceAck(aAckAll(resolved), 1);
  assert.equal(next.truces[0]!.remainingDays, 52);
  assert.equal(next.truces.some((item) => item.factionAId === 'zhang-xiu' || item.factionBId === 'zhang-xiu'), false);
  aAssertNoActiveRef(resolved, 'zhang-xiu');
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
});

test('A-TC-16/AC-12 在途出征：目标 2 支解散不返兵，第三方在途不受影响', () => {
  const base = aSetFavor(aState(1018), 'zhang-xiu', 'liu-biao', 60);
  const campaign = (id: string, factionId: string, fromCityId: string, targetCityId: string, commanderId: string): Liubiao196CampaignInput => ({
    id, factionId, fromCityId, targetCityId, commanderId, deputyId: null,
    infantry: 100, cavalry: 0, navy: 0, food: 50, remainingDays: 20, trainingAtLaunch: 50
  });
  const withCampaigns: Liubiao196State = { ...base, campaigns: [
    // 目标出征对准第三方，避免触发与发起方的「在途互攻」共同拒绝（该分支由 A-TC-7 覆盖）。
    campaign('a-target-1', 'zhang-xiu', 'wancheng', 'xuchang', 'zhang-xiu'),
    campaign('a-target-2', 'zhang-xiu', 'wancheng', 'runan', 'jia-xu'),
    campaign('a-third', 'cao-cao', 'xuchang', 'xiangyang', 'cao-cao')
  ] };
  const resolved = aResolve(withCampaigns, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(resolved), 'accepted');
  assert.equal(resolved.campaigns.some((item) => item.factionId === 'zhang-xiu'), false);
  assert.equal(resolved.campaigns.filter((item) => item.id === 'a-third').length, 1);
  assert.deepEqual(resolved.cities.find((item) => item.id === 'xiangyang')?.movableGarrison, base.cities.find((item) => item.id === 'xiangyang')?.movableGarrison);
});

test('A-TC-17/AC-13 情报清理回归（用例 21）：目标观察者报告全删、其他观察者快照保留', () => {
  const base = aSetFavor(aState(1019), 'zhang-xiu', 'liu-biao', 60);
  const targetReports = base.intelligenceReports.filter((item) => item.observerFactionId === 'zhang-xiu');
  assert.ok(targetReports.length > 0);
  const snapshot: Liubiao196IntelligenceReportInput = {
    observerFactionId: 'huang-zu', observerPersonId: null, cityId: 'wancheng', observedDate: base.date,
    source: 'adjacent-city', ownerFactionName: '张绣', population: 11000, land: 7,
    fort: 70, fixedGarrison: 300, movableGarrison: 0
  };
  const withSnapshot: Liubiao196State = { ...base, intelligenceReports: [...base.intelligenceReports.filter((item) => item.observerFactionId !== 'huang-zu' || item.cityId !== 'wancheng'), snapshot] };
  const resolved = aResolve(withSnapshot, 'zhang-xiu', 'submission').resolved;
  assert.equal(resolved.intelligenceReports.some((item) => item.observerFactionId === 'zhang-xiu'), false);
  assert.deepEqual(resolved.intelligenceReports.find((item) => item.observerFactionId === 'huang-zu' && item.cityId === 'wancheng'), snapshot);
  // 每次命令都会按当前日期刷新可见城报告，故不比较总数；只核对目标观察者报告全删与无关快照保留。
  assert.equal(resolved.intelligenceReports.some((item) => item.observerFactionId === 'zhang-xiu'), false);
});

test('A-TC-18/AC-14 被俘人物不并入：转浪人留俘获城、多城多俘独立、其余属性不变', () => {
  const base = aSetFavor(aState(1020), 'zhang-xiu', 'liu-biao', 60);
  const captives: Liubiao196State = { ...base, persons: base.persons.map((item) => {
    if (item.id === 'hu-che-er') return { ...item, factionId: 'zhang-xiu', cityId: 'xiangyang', captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: base.date } };
    if (item.id === 'jia-xu') return { ...item, factionId: 'zhang-xiu', cityId: 'xinye', captive: { byFactionId: 'liu-biao', cityId: 'xinye', sinceDate: base.date } };
    return item;
  }) };
  const resolved = aResolve(captives, 'zhang-xiu', 'submission').resolved;
  for (const [id, cityId] of [['hu-che-er', 'xiangyang'], ['jia-xu', 'xinye']] as const) {
    const before = captives.persons.find((item) => item.id === id)!;
    const after = resolved.persons.find((item) => item.id === id)!;
    assert.equal(after.captive, null);
    assert.equal(after.factionId, null);
    assert.equal(after.office, 'none');
    assert.equal(after.cityId, cityId);
    assert.equal(after.health, before.health);
    assert.equal(after.loyalty, before.loyalty);
  }
  assert.equal(resolved.persons.find((item) => item.id === 'zhang-xiu')?.factionId, 'liu-biao');
  aAssertNoActiveRef(resolved, 'zhang-xiu');
});

test('A-TC-19/AC-18 原子性：拒绝无半状态、接受同一步完成全部后果且无中途态', () => {
  const rejectedBase = aSetFavor(aState(1021), 'zhang-xiu', 'liu-biao', 59);
  const rejected = aResolve(rejectedBase, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(rejected), 'rejected');
  assert.deepEqual(rejected.cities, rejectedBase.cities);
  assert.deepEqual(rejected.factions, rejectedBase.factions);
  assert.equal(rejected.factions.some((item) => item.id === 'zhang-xiu'), true);
  assert.equal(rejected.cities.some((item) => item.ownerFactionId === 'liu-biao' && item.id === 'wancheng'), false);
  const acceptedBase = aSetFavor(aState(1022), 'zhang-xiu', 'liu-biao', 60);
  const accepted = aResolve(acceptedBase, 'zhang-xiu', 'submission').resolved;
  assert.equal(aLastDecision(accepted), 'accepted');
  assert.equal(accepted.factions.some((item) => item.id === 'zhang-xiu'), false);
  assert.equal(accepted.cities.find((item) => item.id === 'wancheng')?.ownerFactionId, 'liu-biao');
  assert.equal(accepted.notifications.filter((item) => item.kind === 'diplomacy').length, 1);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(accepted)), accepted);
});

test('A-TC-20/AC-18 通知与条约边界：劝降/借兵接受与拒绝各恰一条暂停回应，不新增条约或停战', () => {
  const cases: ReadonlyArray<readonly ['submission' | 'aid', string, number]> = [
    ['submission', 'zhang-xiu', 60], ['submission', 'zhang-xiu', 59], ['aid', 'huang-zu', 50], ['aid', 'huang-zu', 49]
  ];
  for (const [action, target, favor] of cases) {
    let base = aSetFavor(aState(action === 'submission' ? 1023 : 1024), `${target}`, 'liu-biao', favor);
    if (action === 'aid') base = aAddTreaty(base, 'liu-biao', target, 'alliance');
    const { resolved, id } = aResolve(base, target, action);
    const notices = resolved.notifications.filter((item) => item.id === `diplomacy-response-${id}`);
    assert.equal(notices.length, 1, `${action}/${favor}`);
    assert.equal(notices[0]!.pause, true, `${action}/${favor}`);
    assert.deepEqual(resolved.treaties, action === 'aid' ? base.treaties : base.treaties, `${action}/${favor}`);
    assert.deepEqual(resolved.truces, base.truces, `${action}/${favor}`);
  }
});

test('A-TC-23/AC-21 D10 回归：劝降并入移除涉消亡势力停战，第三方存续停战继续递减且整档往返通过', () => {
  // 前置必须是合法 v27 存档：保留场景自带 NPC 君主野望（清空会使整档校验拒绝）。
  const base = aSetFavor(createLiubiao196State(1025), 'zhang-xiu', 'liu-biao', 60);
  const truce = (factionAId: string, factionBId: string): Liubiao196Truce => ({
    factionAId, factionBId, effectiveDate: base.date, expiresDate: { year: 196, month: 3, day: 1 }, remainingDays: 60
  });
  const targetTruce = truce('liu-biao', 'zhang-xiu');
  const thirdPartyTruce = truce('cao-cao', 'liu-biao');
  const withTruces: Liubiao196State = { ...base, truces: [thirdPartyTruce, targetTruce] };
  // 前置合法 v27 档：两条停战引用均存在、字典序与剩余天数自洽。
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(withTruces)), withTruces);
  const { resolved } = aResolve(withTruces, 'zhang-xiu', 'submission');
  assert.equal(aLastDecision(resolved), 'accepted');
  // (a) 涉及消亡目标势力的停战随永久条约一并移除。
  assert.equal(resolved.truces.some((item) => item.factionAId === 'zhang-xiu' || item.factionBId === 'zhang-xiu'), false);
  assert.equal(resolved.truces.length, 1);
  // (b) 第三方存续双方的停战保留且逐日递减 7 日：60 → 53。
  assert.deepEqual(resolved.truces[0], { ...thirdPartyTruce, remainingDays: 53 });
  const next = aAdvanceAck(aAckAll(resolved), 1);
  assert.equal(next.truces[0]!.remainingDays, 52);
  // (c) 并入后立即整档校验通过（修复前此处因 targetId 悬挂引用抛 invalid state data）。
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(resolved)), resolved);
  aAssertNoActiveRef(resolved, 'zhang-xiu');
  // (d) 与并入无关的字段逐项不变。
  // 野望随每日结算自动生成 / 完成，不属劝降并入后果，故不纳入逐项比较。
  for (const key of ['personRelations', 'armies', 'transfers', 'personTransfers', 'campaigns', 'treaties', 'scoutedRoads', 'historicalEvents', 'randomEventHistory', 'court', 'seed'] as const) {
    assert.deepEqual(resolved[key], base[key], key);
  }
});

type Liubiao196CampaignInput = {
  id: string; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string | null;
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number; trainingAtLaunch: number;
};
type Liubiao196IntelligenceReportInput = {
  observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: Liubiao196Date;
  source: 'own-city' | 'adjacent-city' | 'person-location' | 'scouted'; ownerFactionName: string;
  population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number;
};

// ===== 21.05/21.06 被俘全面资格联动（spec/captive-command-guard-21-05-06.md，TC-1–TC-7）=====
function cgCaptiveState(seed: number, personId = 'liu-biao', byFactionId = 'cao-cao'): Liubiao196State {
  const base = aState(seed);
  return {
    ...base,
    notifications: [],
    persons: base.persons.map((person) => person.id === personId
      ? { ...person, captive: { byFactionId, cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
}

function cgAmbition(holderPersonId: string, date: Liubiao196Date): Liubiao196State['rulerAmbitions'][number] {
  return {
    holderPersonId, id: 'AMB-L-05', title: '声名远播', generatedIdentity: 'ruler',
    generatedDate: { ...date }, chain: 1, targetRegion: null, targetValue: 0,
    status: 'active', completedDate: null
  };
}

test('被俘全面联动 TC-1/AC-1：被俘玩家执行玩家面向命令一律原子拒绝', () => {
  const base = cgCaptiveState(1031);
  const commands: readonly Liubiao196Command[] = [
    { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' },
    { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'cai-mao' },
    { type: 'resolve-random-event', notificationId: 'any-notice', choiceId: 'choice-a' },
    { type: 'move-person', factionId: 'liu-biao', personId: 'liu-biao', targetCityId: 'xinye' },
    { type: 'scout-faction', factionId: 'cao-cao' }
  ];
  for (const command of commands) {
    assertUnchangedOnFailure(base, command);
  }
});

test('被俘全面联动 TC-2/AC-1：被俘的执行者/目标/主副将字段均被统一守卫拒绝', () => {
  const captiveState = cgCaptiveState(1032);
  const withPlayer = { ...captiveState, playerPersonId: 'cai-mao' };
  assertUnchangedOnFailure(withPlayer, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'liu-biao'
  });
  assertUnchangedOnFailure(withPlayer, {
    type: 'appoint', factionId: 'liu-biao', personId: 'liu-biao', cityId: 'xiangyang', office: 'general'
  });
  assertUnchangedOnFailure(withPlayer, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 100, cavalry: 0, navy: 0, food: 200
  });
});

test('被俘全面联动 TC-3/AC-2：advance-day 与 pay-ransom 例外、俘虏处置目标豁免不回归', () => {
  const advanced = applyLiubiao196Command(cgCaptiveState(1033), { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  const payBase = makeRansomState({
    captiveId: 'liu-biao', capturerId: 'cao-cao', originalFactionId: 'liu-biao',
    playerPersonId: 'liu-biao', payerGold: 1500
  });
  const paid = applyLiubiao196Command({
    ...payBase, persons: payBase.persons.map((person) => person.id === 'liu-biao' ? { ...person, charisma: 70 } : person)
  }, { type: 'pay-ransom' });
  assert.equal(personOf(paid, 'liu-biao').captive, null);
  assert.equal(paid.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 100);
  const lawfulRansom = applyLiubiao196Command(makeRansomState({}), ransomCommand);
  assert.equal(personOf(lawfulRansom, 'jia-xu').captive, null);
});

test('被俘全面联动 TC-4/AC-3：被俘玩家野望当日不判定，非被俘对照正常完成', () => {
  const base = aState(1035);
  const ambitious = {
    ...base, notifications: [], ambition: cgAmbition('liu-biao', base.date)
  };
  const captive = {
    ...ambitious,
    persons: ambitious.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
  const skipped = applyLiubiao196Command(captive, { type: 'advance-day' });
  assert.deepEqual(skipped.ambition, ambitious.ambition);
  assert.deepEqual(skipped.ambitionHistory, []);
  assert.equal(skipped.notifications.some((notice) => notice.kind === 'ambition-complete'), false);
  const judged = applyLiubiao196Command(ambitious, { type: 'advance-day' });
  assert.notEqual(judged.ambition.id, 'AMB-L-05');
  assert.equal(judged.ambitionHistory.some((record) => record.ambition.id === 'AMB-L-05'), true);
});

test('被俘全面联动 TC-5/AC-4：当日结算内释放仍跳过，次日恢复判定', () => {
  const base = { ...aState(1036), date: { year: 196, month: 1, day: 31 } };
  const ambition = cgAmbition('zhang-xiu', base.date);
  const withAmbition = {
    ...base, notifications: [], rulerAmbitions: [ambition],
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const captive = {
    ...withAmbition,
    persons: withAmbition.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, captive: { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const skipped = applyLiubiao196Command(captive, { type: 'advance-day' });
  assert.equal(personOf(skipped, 'zhang-xiu').captive, null);
  assert.equal(skipped.rulerAmbitions.some((item) => item.holderPersonId === 'zhang-xiu' && item.id === 'AMB-L-05'), true);
  assert.equal(skipped.ambitionHistory.some((record) => record.ambition.holderPersonId === 'zhang-xiu' && record.ambition.id === 'AMB-L-05'), false);
  const recovered = applyLiubiao196Command(skipped, { type: 'advance-day' });
  assert.equal(recovered.ambitionHistory.some((record) => record.ambition.holderPersonId === 'zhang-xiu' && record.ambition.id === 'AMB-L-05'), true);
  const control = applyLiubiao196Command(withAmbition, { type: 'advance-day' });
  assert.equal(control.ambitionHistory.some((record) => record.ambition.holderPersonId === 'zhang-xiu' && record.ambition.id === 'AMB-L-05'), true);
});

test('被俘全面联动 TC-6/AC-5~AC-6：非被俘命令零回归、确定性与存档往返', () => {
  const normal = aState(1037);
  const normalSnapshot = serializeLiubiao196State(normal);
  const proposed = applyLiubiao196Command(normal, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace'
  });
  assert.equal(proposed.proposals.length, 1);
  assert.equal(serializeLiubiao196State(normal), normalSnapshot);
  const payBase = makeRansomState({
    captiveId: 'liu-biao', capturerId: 'cao-cao', originalFactionId: 'liu-biao',
    playerPersonId: 'liu-biao', payerGold: 1500
  });
  const compound = {
    ...payBase, persons: payBase.persons.map((person) => person.id === 'liu-biao' ? { ...person, charisma: 70 } : person)
  };
  const first = applyLiubiao196Command(compound, { type: 'pay-ransom' });
  const second = applyLiubiao196Command(compound, { type: 'pay-ransom' });
  assert.deepEqual(first, second);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(first)), first);
});

test('被俘全面联动 TC-7/AC-2/U4：被俘玩家不得反向处置他人俘虏（目标豁免不放宽执行者）', () => {
  const base = makeRansomState({ payerGold: 100000, capturerGold: 100000 });
  const before: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(before)), before);
  for (const type of ['ransom-captive', 'draft-captive', 'execute-captive'] as const) {
    assertUnchangedOnFailure(before, { type, factionId: 'liu-biao', personId: 'jia-xu' });
  }
});

// ===== 21.05/21.06 验证型收口（spec/captive-guard-closure-21-05-06.md，checklist C-01–C-16）=====
function cgAssertRejected(before: Liubiao196State, command: Liubiao196Command, reason: RegExp) {
  const snapshot = serializeLiubiao196State(before);
  assert.throws(() => applyLiubiao196Command(before, command), reason);
  assert.equal(serializeLiubiao196State(before), snapshot);
}

test('被俘资格联动收口 C-01：多类玩家面向命令被统一守卫原子拒绝且保留失败原因', () => {
  const base = cgCaptiveState(1041);
  const commands: readonly Liubiao196Command[] = [
    { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' },
    { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'cai-mao' },
    { type: 'move-person', factionId: 'liu-biao', personId: 'liu-biao', targetCityId: 'xinye' },
    { type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'cai-mao', deputyId: 'cai-mao', infantry: 100, cavalry: 0, navy: 0, food: 200 },
    { type: 'scout-faction', factionId: 'cao-cao' }
  ];
  for (const command of commands) cgAssertRejected(base, command, /a captive person cannot execute commands/);
});

test('被俘资格联动收口 C-02：appoint 目标被俘保留专用原因码且官职/所属/驻地不变', () => {
  const base = cgCaptiveState(1042, 'kuai-yue');
  const official = personOf(base, 'kuai-yue');
  assert.ok(official.captive !== null);
  const before = { office: official.office, factionId: official.factionId, cityId: official.cityId };
  cgAssertRejected(base, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: official.cityId, office: 'general'
  }, /a captive person cannot be appointed/);
  const after = personOf(base, 'kuai-yue');
  assert.deepEqual({ office: after.office, factionId: after.factionId, cityId: after.cityId }, before);
});

test('被俘资格联动收口 C-24：被俘玩家不得任命非俘目标', () => {
  const base = cgCaptiveState(1042);
  const actor = personOf(base, 'liu-biao');
  const official = personOf(base, 'kuai-yue');
  assert.ok(actor.captive !== null);
  assert.equal(official.captive, null);
  const before = { office: official.office, factionId: official.factionId, cityId: official.cityId };
  const logsBefore = [...base.log];
  cgAssertRejected(base, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: official.cityId, office: 'principal-clerk'
  }, /a captive person cannot be appointed/);
  const after = personOf(base, 'kuai-yue');
  assert.deepEqual({ office: after.office, factionId: after.factionId, cityId: after.cityId }, before);
  assert.deepEqual(base.log, logsBefore);
});

test('被俘资格联动收口 C-03：顾问建议排除被俘者且其余条目逐项一致、查询只读', () => {
  const appointed = applyLiubiao196Command(aState(1043), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
  const captiveId = 'kuai-yue';
  const captive = {
    ...appointed,
    persons: appointed.persons.map((person) => person.id === captiveId
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...appointed.date } } }
      : person)
  };
  const control = {
    ...appointed,
    persons: appointed.persons.map((person) => person.id === captiveId ? { ...person, captive: null } : person)
  };
  const snapshot = serializeLiubiao196State(captive);
  const controlRecommendations = getLiubiao196AdviserRecommendations(control, 'liu-biao');
  assert.equal(controlRecommendations.some((item) => item.adviserPersonId === captiveId), true);
  const actual = getLiubiao196AdviserRecommendations(captive, 'liu-biao');
  assert.deepEqual(actual, controlRecommendations.filter((item) => item.adviserPersonId !== captiveId));
  assert.equal(actual.some((item) => item.adviserPersonId === captiveId), false);
  for (const item of actual) {
    if (item.command && 'personId' in item.command) assert.notEqual(item.command.personId, captiveId);
    if (item.command && 'officerId' in item.command) assert.notEqual(item.command.officerId, captiveId);
    if (item.command && 'commanderId' in item.command) assert.notEqual(item.command.commanderId, captiveId);
  }
  assert.equal(serializeLiubiao196State(captive), snapshot);
});

test('被俘资格联动收口 C-04：继承/接替候选排除被俘者且继承与接替照常完成', () => {
  const base = makeRansomState({ captiveId: 'zhang-xiu', capturerId: 'liu-biao', originalFactionId: 'zhang-xiu', payerGold: 100000 });
  const withHeirs: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, designatedHeirPersonId: 'jia-xu' } : faction),
    persons: base.persons.map((person) => {
      if (person.id === 'jia-xu') return {
        ...person, fatherId: 'zhang-xiu',
        captive: { byFactionId: 'liu-biao', cityId: person.cityId, sinceDate: { ...base.date } }
      };
      if (person.id === 'hu-che-er') return { ...person, fatherId: 'zhang-xiu' };
      return person;
    })
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(withHeirs)), withHeirs);
  const inherited = applyLiubiao196Command(withHeirs, { type: 'execute-captive', factionId: 'liu-biao', personId: 'zhang-xiu' });
  assert.equal(personOf(inherited, 'zhang-xiu').status, 'deceased');
  assert.equal(personOf(inherited, 'zhang-xiu').captive, null);
  assert.equal(inherited.factions.find((faction) => faction.id === 'zhang-xiu')!.rulerPersonId, 'hu-che-er');
  assert.equal(inherited.factions.find((faction) => faction.id === 'zhang-xiu')!.designatedHeirPersonId, null);
  assert.equal(personOf(inherited, 'hu-che-er').loyalty, personOf(withHeirs, 'hu-che-er').loyalty - 10);
  assert.equal(inherited.log.some((line) => line.includes('继位')), true);
  assert.equal(inherited.personMemories.some((memory) => memory.eventType === 'succession' && memory.targetPersonId === 'hu-che-er'), true);
  assert.equal(inherited.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'jia-xu'), false);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(inherited)), inherited);

  const dyingPlayer = makePayRansomState({ gold: 699, pauseNotice: false });
  const withCaptiveCandidate: Liubiao196State = {
    ...dyingPlayer,
    persons: dyingPlayer.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...dyingPlayer.date } } }
      : person)
  };
  const succession = applyLiubiao196Command(withCaptiveCandidate, { type: 'advance-day' });
  const notice = succession.notifications.find((item) => item.kind === 'succession-choice')!;
  assert.equal(notice.candidatePersonIds!.includes('cai-mao'), false);
  assert.equal(notice.candidatePersonIds!.length > 0, true);
  const chosen = applyLiubiao196Command(succession, { type: 'choose-successor', personId: notice.candidatePersonIds![0] });
  assert.equal(chosen.playerPersonId, notice.candidatePersonIds![0]);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(succession)), succession);
});

test('被俘资格联动收口 C-05：被俘野望持有者整日跳过且不发奖/不写史/不生成/不额外耗 RNG', () => {
  const base = { ...aState(1047), date: { year: 196, month: 1, day: 2 }, notifications: [], rulerAmbitions: [] };
  const playerAmbition = cgAmbition('liu-biao', base.date);
  const npcAmbition = cgAmbition('cao-cao', base.date);
  const captive = {
    ...base,
    ambition: playerAmbition,
    rulerAmbitions: [npcAmbition],
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
  const inertControl = { ...captive, ambition: { ...playerAmbition, targetValue: 100000 } };
  const skipped = applyLiubiao196Command(captive, { type: 'advance-day' });
  const control = applyLiubiao196Command(inertControl, { type: 'advance-day' });
  assert.deepEqual(skipped.ambition, playerAmbition);
  assert.equal(skipped.ambitionHistory.some((record) => record.ambition.holderPersonId === 'liu-biao'), false);
  assert.equal(skipped.rngState, control.rngState);
  assert.deepEqual(skipped.factions, control.factions);
  assert.deepEqual(skipped.personRelations, control.personRelations);
  assert.equal(personOf(skipped, 'liu-biao').reputation, personOf(control, 'liu-biao').reputation);
  assert.equal(skipped.ambitionHistory.some((record) => record.ambition.holderPersonId === 'cao-cao' && record.status === 'completed'), true);
  assert.equal(skipped.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'cao-cao' && ambition.id === npcAmbition.id), false);
  const free = { ...captive, persons: captive.persons.map((person) => person.id === 'liu-biao' ? { ...person, captive: null } : person) };
  const judged = applyLiubiao196Command(free, { type: 'advance-day' });
  assert.equal(judged.ambitionHistory.some((record) => record.ambition.holderPersonId === 'liu-biao' && record.status === 'completed'), true);
});

test('被俘资格联动收口 C-06：被俘玩家提交 advance-day 不被守卫拦截且按既有日结算推进', () => {
  const before = cgCaptiveState(1044);
  const advanced = applyLiubiao196Command(before, { type: 'advance-day' });
  assert.deepEqual(advanced.date, { year: 196, month: 1, day: 2 });
  assert.notEqual(serializeLiubiao196State(advanced), serializeLiubiao196State(before));
  assert.equal(personOf(advanced, 'liu-biao').captive !== null, true);
});

test('被俘资格联动收口 C-07：被俘玩家确认通知不被拦截、仅通知按既有语义移除', () => {
  const notice: Liubiao196Notification = { id: 'cg-notice', kind: 'diplomacy', title: '外交文书', pause: true };
  const before = { ...cgCaptiveState(1045), notifications: [notice] };
  const after = applyLiubiao196Command(before, { type: 'acknowledge-notification', notificationId: notice.id });
  assert.equal(after.notifications.some((item) => item.id === notice.id), false);
  assert.deepEqual(after.log, before.log);
  assert.deepEqual(after.date, before.date);
  assert.equal(after.rngState, before.rngState);
  assert.deepEqual(after.persons, before.persons);
});

test('被俘资格联动收口 C-08：pay-ransom 是被俘玩家唯一成功命令并按既有赎金语义释放', () => {
  const before = makePayRansomState({ gold: 1500, charisma: 70 });
  const after = applyLiubiao196Command(before, { type: 'pay-ransom' });
  assert.equal(personOf(after, 'liu-biao').captive, null);
  assert.equal(after.notifications.some((item) => item.personId === 'liu-biao' && item.pause), false);
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1500 - liubiao196PayRansomAmount(70));
  cgAssertRejected(before, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' },
    /a captive person cannot execute commands/);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('被俘资格联动收口 C-09：三类处置目标豁免统一守卫、被俘执行者由专用守卫拒绝', () => {
  const base = makeRansomState({ payerGold: 100000, capturerGold: 100000 });
  const commands = [
    { type: 'ransom-captive', factionId: 'liu-biao', personId: 'jia-xu' },
    { type: 'draft-captive', factionId: 'liu-biao', personId: 'jia-xu' },
    { type: 'execute-captive', factionId: 'liu-biao', personId: 'jia-xu' }
  ] as const;
  for (const command of commands) {
    const after = applyLiubiao196Command(base, command as Liubiao196Command);
    assert.equal(personOf(after, 'jia-xu').captive, null);
    assert.equal(personOf(after, 'jia-xu').status, command.type === 'execute-captive' ? 'deceased' : 'alive');
    assert.equal(after.log.length > base.log.length, true);
  }
  const captiveExecutor: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
  for (const command of commands) {
    cgAssertRejected(captiveExecutor, command as Liubiao196Command, /a captive person cannot execute commands/);
  }
});

test('被俘资格联动收口 C-10：玩家被俘时 NPC 内部调用不继承玩家被俘态', () => {
  const base = { ...aState(1040), date: { year: 196, month: 1, day: 31 }, notifications: [] };
  const captive = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, captive: { byFactionId: 'cao-cao', cityId: person.cityId, sinceDate: { ...base.date } } }
      : person)
  };
  const npcLogs = (state: Liubiao196State) => state.log.filter((line) => line.startsWith('【'));
  const advanced = applyLiubiao196Command(captive, { type: 'advance-day' });
  const control = applyLiubiao196Command(base, { type: 'advance-day' });
  assert.equal(npcLogs(advanced).length > 0, true);
  assert.deepEqual(npcLogs(advanced), npcLogs(control));
});

test('被俘资格联动收口 C-11：日内释放仍按起始快照跳过、次日恢复且零奖励/零额外 RNG', () => {
  const base = { ...aState(1048), date: { year: 196, month: 1, day: 31 }, notifications: [], rulerAmbitions: [] };
  const ambition = cgAmbition('zhang-xiu', base.date);
  const withAmbition = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city),
    rulerAmbitions: [ambition]
  };
  const captive = {
    ...withAmbition,
    persons: withAmbition.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, captive: { byFactionId: 'liu-biao', cityId: 'wancheng', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const inertControl = { ...captive, rulerAmbitions: [{ ...ambition, targetValue: 100000 }] };
  const skipped = applyLiubiao196Command(captive, { type: 'advance-day' });
  const control = applyLiubiao196Command(inertControl, { type: 'advance-day' });
  assert.equal(personOf(skipped, 'zhang-xiu').captive, null);
  assert.equal(skipped.ambitionHistory.some((record) => record.ambition.holderPersonId === 'zhang-xiu'), false);
  assert.equal(skipped.rulerAmbitions.some((item) => item.holderPersonId === 'zhang-xiu' && item.status === 'active'), true);
  assert.equal(skipped.rngState, control.rngState);
  assert.deepEqual(skipped.factions, control.factions);
  assert.equal(skipped.ambitionHistory.length, control.ambitionHistory.length);
  const recovered = applyLiubiao196Command(skipped, { type: 'advance-day' });
  assert.equal(recovered.ambitionHistory.some((record) => record.ambition.holderPersonId === 'zhang-xiu' && record.status === 'completed'), true);
});

test('被俘资格联动收口 C-12：命令提前释放后当日起始快照不含该持有者、野望照常判定', () => {
  const base = makeRansomState({ date: { year: 196, month: 1, day: 2 } });
  const withAmbition = { ...base, notifications: [], rulerAmbitions: [cgAmbition('jia-xu', base.date)] };
  const released = applyLiubiao196Command(withAmbition, ransomCommand);
  assert.equal(personOf(released, 'jia-xu').captive, null);
  const advanced = applyLiubiao196Command(released, { type: 'advance-day' });
  assert.equal(advanced.ambitionHistory.some((record) => record.ambition.holderPersonId === 'jia-xu' && record.status === 'completed'), true);
  assert.equal(advanced.rulerAmbitions.some((item) => item.holderPersonId === 'jia-xu'), false);
});

test('被俘资格联动收口 C-13：被俘持有者死亡终止照常执行、不被跳过遮蔽且不发奖', () => {
  const base = { ...createLiubiao196State(1050), date: { year: 196, month: 1, day: 31 }, notifications: [],
    ambition: { ...cgAmbition('liu-biao', { year: 196, month: 1, day: 31 }), targetValue: 1 } };
  const dying = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, health: 'severe' as const, deathYear: 196,
          captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { ...base.date } } }
      : person)
  };
  const after = applyLiubiao196Command(dying, { type: 'advance-day' });
  assert.equal(personOf(after, 'liu-biao').status, 'deceased');
  assert.equal(personOf(after, 'liu-biao').captive, null);
  assert.equal(after.ambition.id, base.ambition.id);
  assert.equal(after.ambition.status, 'failed');
  assert.deepEqual(after.ambition.completedDate, null);
  const record = after.ambitionHistory.find((item) => item.ambition.holderPersonId === 'liu-biao')!;
  assert.equal(record.status, 'failed');
  assert.deepEqual(record.reward, { gold: 0, food: 0, reputation: 0, favor: 0 });
  assert.equal(after.notifications.some((item) => item.kind === 'ambition-complete'), false);
  assert.equal(after.log.some((line) => line.includes('去世')), true);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(after)), after);
});

test('被俘资格联动收口 C-15：拒绝/例外/野望判定的相同命令序列两次执行完整状态深度相等', () => {
  const base = {
    ...makeRansomState({ captiveId: 'liu-biao', capturerId: 'cao-cao', originalFactionId: 'liu-biao', playerPersonId: 'liu-biao', payerGold: 3000 }),
    notifications: [], rulerAmbitions: []
  };
  const sequence: readonly Liubiao196Command[] = [
    { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' },
    { type: 'advance-day' },
    { type: 'pay-ransom' }
  ];
  const run = () => sequence.reduce<Liubiao196State>((state, command) => {
    try {
      return applyLiubiao196Command(state, command);
    } catch {
      return state;
    }
  }, base);
  const first = run();
  assert.equal(personOf(first, 'liu-biao').captive, null);
  assert.deepEqual(run(), first);
});

test('被俘资格联动收口 C-16：拒绝态与野望跳过态经现行整档校验与序列化往返逐字段不变', () => {
  const base = makeRansomState({ captiveId: 'liu-biao', capturerId: 'cao-cao', originalFactionId: 'liu-biao', playerPersonId: 'liu-biao' });
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(base)), base);
  const snapshot = serializeLiubiao196State(base);
  cgAssertRejected(base, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' },
    /a captive person cannot execute commands/);
  const skipped = applyLiubiao196Command({ ...base, ambition: { ...cgAmbition('liu-biao', base.date), targetValue: 100000 } }, { type: 'advance-day' });
  for (const state of [base, skipped]) {
    const restored = deserializeLiubiao196State(serializeLiubiao196State(state));
    assert.deepEqual(restored, state);
    assert.equal(restored.version, state.version);
  }
  assert.equal(serializeLiubiao196State(base), snapshot);
});

// ===== 21.10 切片 B：AC-1..AC-11 / B-TC-1..B-TC-8（spec/gift-break-diplomacy-21-10-b.md）=====
function bRuler(state: Liubiao196State, factionId: string): string {
  const id = state.factions.find((faction) => faction.id === factionId)?.rulerPersonId;
  assert.ok(id);
  return id;
}
test('B-TC-1/AC-1 赠礼足额：扣金、好感十点、冷却、单条暂停通知与不变字段', () => {
  const base = aSetResources(createLiubiao196State(1041), 'liu-biao', 1000, 1000);
  const beforeFavor = getLiubiaoPersonRelation(base, bRuler(base, 'cao-cao'), bRuler(base, 'liu-biao')).favor;
  const next = applyLiubiao196Command(base, { type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao' });
  assert.equal(next.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold, 1000 - diplomacyParams.giftCostGold);
  assert.equal(getLiubiaoPersonRelation(next, bRuler(next, 'cao-cao'), bRuler(next, 'liu-biao')).favor,
    Math.min(diplomacyParams.favorMax, beforeFavor + diplomacyParams.giftFavorDelta));
  const cooldown = next.diplomacyCooldowns.find((item) => item.action === 'gift');
  assert.equal(cooldown?.treatyKinds.length, 0);
  assert.deepEqual(cooldown?.lastUsedDate, base.date);
  assert.equal(next.notifications.filter((notice) => notice.id.startsWith('diplomacy-gift-')).length, 1);
  assert.equal(next.notifications.some((notice) => notice.id.startsWith('diplomacy-gift-') && notice.pause), true);
  assert.deepEqual(next.proposals, base.proposals);
  assert.deepEqual(next.treaties, base.treaties);
  assert.deepEqual(next.truces, base.truces);
  assert.deepEqual(next.cities, base.cities);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(next)), next);
});

test('B-TC-2/AC-2 赠礼失败原子：199 金、非玩家势力、己方目标与非君主均拒绝且深度不变', () => {
  const poor = aSetResources(createLiubiao196State(1041), 'liu-biao', 199, 1000);
  const gift = { type: 'gift-diplomacy' as const, fromFactionId: 'liu-biao', toFactionId: 'cao-cao' };
  aAssertReject(poor, gift, /insufficient gold/);
  const rich = aSetResources(poor, 'liu-biao', 1000, 1000);
  aAssertReject(rich, { ...gift, fromFactionId: 'cao-cao', toFactionId: 'liu-biao' }, /only the player faction/);
  aAssertReject(rich, { ...gift, toFactionId: 'liu-biao' }, /only the player faction/);
  const otherPerson = rich.persons.find((person) => person.id !== rich.rulerPersonId && person.factionId === 'liu-biao' && person.status === 'alive');
  assert.ok(otherPerson);
  aAssertReject({ ...rich, playerPersonId: otherPerson!.id }, gift, /only the player ruler/);
});

test('B-TC-3/AC-3/AC-4 赠礼冷却与保护期：30 日内拒绝、方向隔离、第 31 日恢复', () => {
  const base = aSetResources(createLiubiao196State(1042), 'liu-biao', 100000, 100000);
  const gifted = applyLiubiao196Command(base, { type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao' });
  const gift = { type: 'gift-diplomacy' as const, fromFactionId: 'liu-biao', toFactionId: 'cao-cao' };
  aAssertReject(gifted, gift, /30日内已发起/);
  assert.equal(getLiubiao196GiftProtectionRemaining(gifted, 'cao-cao', 'liu-biao'), diplomacyParams.giftProtectionDays);
  assert.equal(getLiubiao196GiftProtectionRemaining(gifted, 'liu-biao', 'cao-cao'), 0);
  assert.equal(getLiubiao196GiftProtectionRemaining(gifted, 'cao-cao', 'zhang-xiu'), 0);
  assert.equal(getLiubiao196InstantDiplomacyPreview(gifted, 'gift', 'cao-cao').available, false);
  const day29 = aAdvanceAck(gifted, 29);
  assert.equal(getLiubiao196GiftProtectionRemaining(day29, 'cao-cao', 'liu-biao'), 1);
  const day30 = aAdvanceAck(gifted, 30);
  assert.equal(getLiubiao196GiftProtectionRemaining(day30, 'cao-cao', 'liu-biao'), 0);
  assert.equal(getLiubiao196InstantDiplomacyPreview(day30, 'gift', 'cao-cao').available, true);
});

test('B-TC-4/AC-5 断交解除全部永久条约而保留停战，好感/名望按规则变化', () => {
  let base = createLiubiao196State(1043);
  for (const kind of ['peace', 'alliance', 'marriage'] as const) base = aAddTreaty(base, 'liu-biao', 'cao-cao', kind);
  base = {
    ...base,
    truces: [...base.truces, {
      factionAId: 'cao-cao', factionBId: 'liu-biao', effectiveDate: { ...base.date },
      expiresDate: { year: 196, month: 3, day: 1 }, remainingDays: 60
    }],
    personRelations: aSetFavor(base, bRuler(base, 'cao-cao'), bRuler(base, 'liu-biao'), 50).personRelations,
    persons: base.persons.map((person) => person.id === bRuler(base, 'liu-biao') ? { ...person, reputation: 500 } : person)
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(base)), base);
  const next = applyLiubiao196Command(base, { type: 'break-treaty', fromFactionId: 'liu-biao', toFactionId: 'cao-cao' });
  assert.equal(next.treaties.some((treaty) => treaty.fromFactionId === 'liu-biao' && treaty.toFactionId === 'cao-cao'
    || treaty.fromFactionId === 'cao-cao' && treaty.toFactionId === 'liu-biao'), false);
  assert.equal(next.truces.length, 1);
  assert.equal(getLiubiaoPersonRelation(next, bRuler(next, 'cao-cao'), bRuler(next, 'liu-biao')).favor, 20);
  assert.equal(next.persons.find((person) => person.id === bRuler(next, 'liu-biao'))!.reputation, 490);
  assert.deepEqual(next.diplomacyCooldowns.find((item) => item.action === 'break-treaty')?.treatyKinds, ['peace', 'alliance', 'marriage']);
  assert.equal(next.notifications.filter((notice) => notice.id.startsWith('diplomacy-break-')).length, 1);
  assert.equal(next.notifications.some((notice) => notice.id.startsWith('diplomacy-break-') && notice.pause), true);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(next)), next);
});

test('B-TC-5/AC-6 断交无条约拒绝；30 日内冻结被解除类型提议而赠礼不受影响', () => {
  const base = createLiubiao196State(1044);
  const brokenCommand = { type: 'break-treaty' as const, fromFactionId: 'liu-biao', toFactionId: 'cao-cao' };
  aAssertReject(base, brokenCommand, /no permanent treaty/);
  aAssertReject(base, { ...brokenCommand, fromFactionId: 'cao-cao', toFactionId: 'liu-biao' }, /only the player faction/);
  const withPeace = aAddTreaty(base, 'liu-biao', 'cao-cao', 'peace');
  const broken = applyLiubiao196Command(withPeace, brokenCommand);
  aAssertReject(broken, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action: 'peace' }, /断交后30日/);
  const peacePreview = getLiubiao196ProposalPreview(broken, 'cao-cao', 'peace');
  assert.equal(peacePreview.available, false);
  assert.match(peacePreview.disabledReason!, /断交后30日/);
  // D2：只冻结实际被解除的类型；peace-only 断交不阻断 alliance / marriage。
  assert.equal(getLiubiao196ProposalPreview(broken, 'cao-cao', 'alliance').available, true);
  assert.equal(getLiubiao196ProposalPreview(broken, 'cao-cao', 'marriage').available, true);
  assert.equal(getLiubiao196InstantDiplomacyPreview(broken, 'gift', 'cao-cao').available, true);
  let multi = createLiubiao196State(1046);
  for (const kind of ['peace', 'alliance', 'marriage'] as const) multi = aAddTreaty(multi, 'liu-biao', 'cao-cao', kind);
  const multiBroken = applyLiubiao196Command(multi, brokenCommand);
  for (const action of ['peace', 'alliance', 'marriage'] as const) {
    aAssertReject(multiBroken, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao', action }, /断交后30日/);
    const preview = getLiubiao196ProposalPreview(multiBroken, 'cao-cao', action);
    assert.equal(preview.available, false);
    assert.match(preview.disabledReason!, /断交后30日/);
  }
  const restored = aAdvanceAck(multiBroken, 30);
  assert.equal(getLiubiao196ProposalPreview(restored, 'cao-cao', 'peace').available, true);
});

test('B-TC-6/AC-7/AC-8 v27 往返保留断交冷却；空/重复 treatyKinds 整档拒绝', () => {
  const base = aAddTreaty(createLiubiao196State(1045), 'liu-biao', 'cao-cao', 'peace');
  const broken = applyLiubiao196Command(base, { type: 'break-treaty', fromFactionId: 'liu-biao', toFactionId: 'cao-cao' });
  const saved = JSON.parse(serializeLiubiao196State(broken));
  assert.equal(saved.version, 29);
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(broken)), broken);
  const emptyKinds = JSON.parse(serializeLiubiao196State(broken));
  emptyKinds.diplomacyCooldowns[0].treatyKinds = [];
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(emptyKinds)));
  const duplicateKinds = JSON.parse(serializeLiubiao196State(broken));
  duplicateKinds.diplomacyCooldowns[0].treatyKinds = ['peace', 'peace'];
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(duplicateKinds)));
});

test('B-TC-7/AC-9 运行消费者与生成模块同源，无独立手写副本', () => {
  assert.equal(diplomacyParams.giftCostGold, 200);
  assert.equal(liubiao196DiplomacyParams.cooldownDays, diplomacyParams.submissionCooldownDays);
  assert.equal(liubiao196TruceDurationDays.initialRemainingDays, diplomacyParams.truceDays);
  assert.equal(liubiao196DiplomacyParams.submissionFavorThreshold, diplomacyParams.submissionFavorThreshold);
  assert.equal(liubiao196DiplomacyParams.aidGoldCap, diplomacyParams.aidGoldCap);
});

function civicCommand(state: Liubiao196State, type: 'pacify-city' | 'levy-tax', cityId = 'xiangyang', officerId = 'liu-biao'): Liubiao196State {
  const city = state.cities.find((item) => item.id === cityId)!;
  return applyLiubiao196Command(state, type === 'pacify-city'
    ? { type, factionId: city.ownerFactionId, cityId, officerId }
    : { type, factionId: city.ownerFactionId, cityId, officerId });
}

function civicState(): Liubiao196State {
  return createLiubiao196State(196);
}

function addCivicDays(date: Liubiao196Date, days: number): Liubiao196Date {
  const result = new Date(date.year, date.month - 1, date.day + days);
  return { year: result.getFullYear(), month: result.getMonth() + 1, day: result.getDate() };
}

function withCivicCity(state: Liubiao196State, cityId: string, update: (city: Liubiao196City) => Liubiao196City): Liubiao196State {
  return { ...state, cities: state.cities.map((city) => city.id === cityId ? update(city) : city) };
}

test('CIV-AC7/TC1 public-order and monthly-growth consumers use welfare, mobilization, and frontier tension', () => {
  const state = civicState();
  const xiangyang = { ...state.cities.find((item) => item.id === 'xiangyang')!, welfare: -40, mobilizedPopulationPercent: 5 };
  const jingzhouOrder = civicCityPublicOrder(xiangyang, true);
  assert.equal(jingzhouOrder, 40);
  assert.equal(civicCityPublicOrder(xiangyang, false), 50);
  assert.equal(civicPopulationGrowthRate(xiangyang, true), 0.06);
  assert.equal(civicCityPublicOrder({ id: 'xiangyang', welfare: -40, mobilizedPopulationPercent: 100 }, true), 0);
  assert.equal(civicPopulationGrowthRate({ id: 'xiangyang', welfare: -40, mobilizedPopulationPercent: 100 }, true), 0);
  const zeroOrderProjection = getLiubiao196NextMonthCityProjection({
    ...state.cities.find((item) => item.id === 'xiangyang')!, population: 100, welfare: -40, mobilizedPopulationPercent: 100
  }, true);
  assert.equal(zeroOrderProjection.population, 100, 'zero public order yields zero population increase and never a negative population');
  assert.equal(civicCityPublicOrder({ id: 'jiangling', welfare: 0, mobilizedPopulationPercent: 5 }, true), 90);
  let monthInput: Liubiao196State = {
    ...state, date: { year: 196, month: 12, day: 31 }, rulerAmbitions: [], notifications: [],
    historicalEvent: { ...state.historicalEvent, status: 'ended' },
    historicalEvents: state.historicalEvents.map((event) => ({ ...event, status: 'missed' }))
  };
  monthInput = withCivicCity(monthInput, 'xiangyang', (city) => ({ ...city, welfare: -20, population: 12000, mobilizedPopulationPercent: 5 }));
  const monthCity = monthInput.cities.find((item) => item.id === 'xiangyang')!;
  const expectedMonthPopulation = getLiubiao196NextMonthCityProjection(monthCity, false).population;
  const monthSettled = applyLiubiao196Command(monthInput, { type: 'advance-day' });
  assert.equal(monthSettled.cities.find((item) => item.id === 'xiangyang')!.population, expectedMonthPopulation,
    'actual month-start population growth matches the welfare-aware projection');
});

test('C-02 player pacification always charges both resources and atomically applies the gold-path improvement', () => {
  const initial = civicState();
  let state = withCivicCity(initial, 'xiangyang', (city) => ({ ...city, welfare: 25, mobilizedPopulationPercent: 0 }));
  state = {
    ...state,
    factions: state.factions.map((faction) => faction.id === 'liu-biao' ? {
      ...faction,
      resources: { gold: liubiao196CivicParams.pacifyCostGold, food: liubiao196CivicParams.pacifyFoodCost }
    } : faction)
  };
  const before = structuredClone(state);
  const beforeCity = state.cities.find((city) => city.id === 'xiangyang')!;
  const preview = getLiubiao196CivicActionPreview(beforeCity, 'pacify-city');
  const result = applyLiubiao196Command(state, {
    type: 'pacify-city', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao'
  });
  const afterCity = result.cities.find((city) => city.id === 'xiangyang')!;
  const afterFaction = result.factions.find((faction) => faction.id === 'liu-biao')!;
  assert.equal(afterCity.welfare, liubiao196CivicParams.maxWelfare, 'gold-path increment is capped at the existing welfare maximum');
  assert.equal(afterCity.welfare, preview.welfare);
  assert.equal(civicCityPublicOrder(afterCity), preview.publicOrder, 'public order is recalculated in the same command');
  assert.deepEqual(afterCity.civicWorks.lastPacifyDate, state.date);
  assert.equal(afterFaction.resources.gold, 0);
  assert.equal(afterFaction.resources.food, 0);
  assert.deepEqual(result.date, before.date);
  assert.equal(result.rngState, before.rngState);
  assert.deepEqual(result.notifications, before.notifications);
  assert.equal(afterCity.population, beforeCity.population);
  assert.equal(afterCity.land, beforeCity.land);
  assert.equal(afterCity.fort, beforeCity.fort);
  assert.deepEqual(afterCity.movableGarrison, beforeCity.movableGarrison);
  assert.equal(result.log.length, before.log.length + 1);
  assert.match(result.log.at(-1)!, /襄阳安民，民生修正由25变为30.*耗费80金与250粮/);

  const rejectAtomically = (input: Liubiao196State, reason: RegExp) => {
    const snapshot = structuredClone(input);
    assert.throws(() => applyLiubiao196Command(input, {
      type: 'pacify-city', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao'
    }), reason);
    assert.deepEqual(input, snapshot, 'rejected player pacification leaves all canonical state unchanged');
  };
  for (const shortResource of ['gold', 'food'] as const) {
    const insufficient = {
      ...state,
      factions: state.factions.map((faction) => faction.id === 'liu-biao' ? {
        ...faction,
        resources: {
          gold: shortResource === 'gold' ? liubiao196CivicParams.pacifyCostGold - 1 : liubiao196CivicParams.pacifyCostGold,
          food: shortResource === 'food' ? liubiao196CivicParams.pacifyFoodCost - 1 : liubiao196CivicParams.pacifyFoodCost
        }
      } : faction)
    };
    rejectAtomically(insufficient, /insufficient gold or food/);
  }
  rejectAtomically(withCivicCity(state, 'xiangyang', (city) => ({ ...city, welfare: liubiao196CivicParams.maxWelfare })), /welfare cap/);
  rejectAtomically(withCivicCity(state, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { ...state.date } }
  })), /cooldown/);
  const ineligible = {
    ...state,
    persons: state.persons.map((person) => person.id === 'liu-biao' ? { ...person, health: 'severe' as const } : person)
  };
  rejectAtomically(ineligible, /eligible resident officer/);
});

test('C-07/CIV-AC3/4/5/10 安民固定双资源成本、增量、冷却与非民生字段', () => {
  let state = civicState();
  state = withCivicCity(state, 'xiangyang', (city) => ({
    ...city, welfare: 25, population: 12000, land: 3, mobilizedPopulationPercent: 0,
    civicWorks: { lastTrainDate: { ...state.date }, lastLevyDate: undefined },
    cityWorks: { lastFortifyDate: { ...state.date } }, developmentFocus: 'commerce'
  }));
  const beforeCity = structuredClone(state.cities.find((item) => item.id === 'xiangyang')!);
  const beforeFaction = structuredClone(state.factions.find((item) => item.id === 'liu-biao')!);
  const beforeDate = structuredClone(state.date);
  const beforeRng = state.rngState;
  const beforeNotifications = structuredClone(state.notifications);
  const preview = getLiubiao196CivicActionPreview(beforeCity, 'pacify-city');
  assert.equal(preview.welfare, 30);
  assert.equal(preview.resourceAmount, liubiao196CivicParams.pacifyCostGold);
  assert.equal(preview.resource, 'gold');
  assert.equal(preview.foodAmount, liubiao196CivicParams.pacifyFoodCost);
  const pacified = civicCommand(state, 'pacify-city');
  const pacifiedCity = pacified.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(pacifiedCity.welfare, 30);
  assert.deepEqual(pacifiedCity.civicWorks.lastPacifyDate, state.date);
  assert.equal(pacifiedCity.civicWorks.lastPacifyDate?.day, state.date.day);
  assert.equal(Object.hasOwn(pacifiedCity.civicWorks, 'lastRelieveDate'), false);
  assert.equal(pacified.factions.find((item) => item.id === 'liu-biao')!.resources.gold, beforeFaction.resources.gold - liubiao196CivicParams.pacifyCostGold);
  assert.equal(pacified.factions.find((item) => item.id === 'liu-biao')!.resources.food, beforeFaction.resources.food - liubiao196CivicParams.pacifyFoodCost);
  assert.equal(pacifiedCity.population, beforeCity.population);
  assert.equal(pacifiedCity.land, beforeCity.land);
  assert.equal(pacifiedCity.agriculture, beforeCity.agriculture);
  assert.equal(pacifiedCity.fort, beforeCity.fort);
  assert.equal(pacifiedCity.mobilizedPopulationPercent, beforeCity.mobilizedPopulationPercent);
  assert.deepEqual(pacifiedCity.movableGarrison, beforeCity.movableGarrison);
  assert.equal(pacifiedCity.fixedGarrison, beforeCity.fixedGarrison);
  assert.equal(pacifiedCity.training, beforeCity.training);
  assert.equal(pacifiedCity.ownerFactionId, beforeCity.ownerFactionId);
  assert.deepEqual(pacifiedCity.cityWorks, beforeCity.cityWorks);
  assert.deepEqual(pacifiedCity.civicWorks.lastTrainDate, beforeCity.civicWorks.lastTrainDate);
  assert.deepEqual(pacifiedCity.civicWorks.lastLevyDate, beforeCity.civicWorks.lastLevyDate);
  assert.equal(pacifiedCity.developmentFocus, beforeCity.developmentFocus);
  assert.deepEqual(pacified.date, beforeDate);
  assert.equal(pacified.rngState, beforeRng);
  assert.deepEqual(pacified.notifications, beforeNotifications);
  assert.equal(pacified.log.length, state.log.length + 1);
  assert.deepEqual(pacified.cities.filter((item) => item.id !== 'xiangyang'), state.cities.filter((item) => item.id !== 'xiangyang'));
  assert.match(pacified.log.at(-1)!, /襄阳安民，民生修正由25变为30.*耗费80金与250粮/);
  assert.equal(civicCityPublicOrder(pacifiedCity), 100);
});

test('C-08/CIV-AC3/10 安民不再提供粮草路径并沿用 gold 增量', () => {
  const state = withCivicCity(civicState(), 'xiangyang', (city) => ({ ...city, welfare: -12 }));
  const beforeCity = state.cities.find((item) => item.id === 'xiangyang')!;
  const beforeFaction = state.factions.find((item) => item.id === 'liu-biao')!;
  const preview = getLiubiao196CivicActionPreview(beforeCity, 'pacify-city');
  assert.equal(preview.welfare, -4);
  assert.equal(preview.resourceAmount, liubiao196CivicParams.pacifyCostGold);
  assert.equal(preview.foodAmount, liubiao196CivicParams.pacifyFoodCost);
  const fed = civicCommand(state, 'pacify-city');
  const fedCity = fed.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(fedCity.welfare, -4);
  assert.equal(civicCityPublicOrder(fedCity), 96);
  assert.deepEqual(fedCity.civicWorks.lastPacifyDate, state.date);
  assert.equal(Object.hasOwn(fedCity.civicWorks, 'lastRelieveDate'), false);
  assert.equal(fed.factions.find((item) => item.id === 'liu-biao')!.resources.gold, beforeFaction.resources.gold - liubiao196CivicParams.pacifyCostGold);
  assert.equal(fed.factions.find((item) => item.id === 'liu-biao')!.resources.food, beforeFaction.resources.food - liubiao196CivicParams.pacifyFoodCost);
  assert.equal(fed.log.length, state.log.length + 1);
  assert.match(fed.log.at(-1)!, /襄阳安民，民生修正由-12变为-4.*耗费80金与250粮/);

  const levied = civicCommand(withCivicCity(state, 'xiangyang', (city) => ({ ...city, welfare: 0 })), 'levy-tax');
  const levyCity = levied.cities.find((item) => item.id === 'xiangyang')!;
  const expectedLevy = liubiao196CivicParams.levyBaseGold + liubiao196CivicParams.levyPerLandGold * beforeCity.land
    + Math.floor(beforeCity.population / liubiao196CivicParams.levyPopulationDivisor);
  assert.equal(expectedLevy, 306, 'levy formula and numbers are unchanged by the merge');
  assert.equal(levyCity.welfare, -liubiao196CivicParams.levyDecrement);
  assert.equal(levied.factions.find((item) => item.id === 'liu-biao')!.resources.gold, beforeFaction.resources.gold + expectedLevy);
  assert.equal(civicCityPublicOrder(levyCity), 100 - liubiao196CivicParams.levyDecrement);
});

test('C-09/CIV-B1/B2/B3/TC6 welfare caps, exact resource balances, and one-below failures are atomic', () => {
  const base = civicState();
  const cases: Array<{ welfare: number }> = [
    { welfare: 25 }, { welfare: 26 }, { welfare: liubiao196CivicParams.maxWelfare - 1 }
  ];
  for (const entry of cases) {
    let input = withCivicCity(base, 'xiangyang', (city) => ({ ...city, welfare: entry.welfare }));
    input = { ...input, factions: input.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { gold: liubiao196CivicParams.pacifyCostGold, food: liubiao196CivicParams.pacifyFoodCost } } : faction) };
    const result = civicCommand(input, 'pacify-city');
    const after = result.factions.find((item) => item.id === 'liu-biao')!.resources;
    assert.equal(after.gold, 0);
    assert.equal(after.food, 0);
  }
  for (const entry of [
    { welfare: liubiao196CivicParams.maxWelfare, gold: 500, food: 500 },
    { welfare: 0, gold: liubiao196CivicParams.pacifyCostGold - 1, food: liubiao196CivicParams.pacifyFoodCost },
    { welfare: 0, gold: liubiao196CivicParams.pacifyCostGold, food: liubiao196CivicParams.pacifyFoodCost - 1 }
  ]) {
    let input = withCivicCity(base, 'xiangyang', (city) => ({ ...city, welfare: entry.welfare }));
    input = { ...input, factions: input.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { gold: entry.gold, food: entry.food } } : faction) };
    const snapshot = structuredClone(input);
    assert.throws(() => civicCommand(input, 'pacify-city'));
    assert.deepEqual(input, snapshot, 'rejection must not partially mutate state');
  }
  const levyFloor = withCivicCity(base, 'xiangyang', (city) => ({ ...city, welfare: liubiao196CivicParams.minWelfare }));
  const levySnapshot = structuredClone(levyFloor);
  assert.throws(() => civicCommand(levyFloor, 'levy-tax'));
  assert.deepEqual(levyFloor, levySnapshot, 'levy floor rejection is unchanged');
  const zeroYield = withCivicCity(base, 'xiangyang', (city) => ({ ...city, population: 0, land: 0, welfare: 0 }));
  assert.equal(getLiubiao196CivicActionPreview(zeroYield.cities.find((item) => item.id === 'xiangyang')!, 'levy-tax').resourceAmount, liubiao196CivicParams.levyBaseGold);
  assert.equal(civicCommand(zeroYield, 'levy-tax').factions.find((item) => item.id === 'liu-biao')!.resources.gold,
    base.factions.find((item) => item.id === 'liu-biao')!.resources.gold + liubiao196CivicParams.levyBaseGold);
});

test('C-10 安民共用 30 日冷却', () => {
  const initial = { ...civicState(), date: { year: 200, month: 3, day: 1 } };
  let state = withCivicCity(initial, 'xiangyang', (city) => ({ ...city, welfare: 0 }));
  const first = civicCommand(state, 'pacify-city');
  assert.deepEqual(first.cities.find((item) => item.id === 'xiangyang')!.civicWorks.lastPacifyDate, initial.date);
  const snapshot = structuredClone(first);
  assert.throws(() => civicCommand(first, 'pacify-city'), /cooldown/);
  assert.deepEqual(first, snapshot, 'the shared cooldown blocks a second pacification');
  const short = { ...first, date: addCivicDays(first.date, liubiao196CivicParams.pacifyCooldownDays - 1) };
  assert.throws(() => civicCommand(short, 'pacify-city'), /cooldown/);
  assert.equal(getLiubiao196PacifyCooldownRemaining(short, short.cities.find((item) => item.id === 'xiangyang')!), 1);
  const ready = { ...first, date: addCivicDays(first.date, liubiao196CivicParams.pacifyCooldownDays) };
  assert.equal(getLiubiao196PacifyCooldownRemaining(ready, ready.cities.find((item) => item.id === 'xiangyang')!), 0);
  const second = civicCommand(ready, 'pacify-city');
  assert.deepEqual(second.cities.find((item) => item.id === 'xiangyang')!.civicWorks.lastPacifyDate, ready.date);
  assert.equal(Object.hasOwn(second.cities.find((item) => item.id === 'xiangyang')!.civicWorks, 'lastRelieveDate'), false);
  const crossYear = { ...state, date: { year: 200, month: 1, day: 1 } };
  const crossYearCity = withCivicCity(crossYear, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { year: 199, month: 12, day: 1 } }
  }));
  assert.equal(getLiubiao196PacifyCooldownRemaining(crossYearCity, crossYearCity.cities.find((item) => item.id === 'xiangyang')!), 0);
  const leapState = { ...state, date: { year: 2000, month: 3, day: 2 } };
  const leapCity = withCivicCity(leapState, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { year: 2000, month: 2, day: 1 } }
  }));
  assert.equal(getLiubiao196PacifyCooldownRemaining(leapState, leapCity.cities.find((item) => item.id === 'xiangyang')!), 0,
    'Feb 1 to Mar 2 in a leap year is 30 calendar days');
});

test('C-11 安民冷却按城市独立，乙城成功不改写甲城记录', () => {
  const date = { year: 200, month: 3, day: 1 };
  const state = withCivicCity({ ...civicState(), date }, 'xiangyang', (city) => ({
    ...city, welfare: 0, civicWorks: { ...city.civicWorks, lastPacifyDate: { ...date } }
  }));
  const coolingCity = state.cities.find((item) => item.id === 'xiangyang')!;
  const otherInput = { ...state, persons: state.persons.map((person) => person.id === 'liu-biao' ? { ...person, cityId: 'jiangling' } : person) };
  const other = civicCommand(otherInput, 'pacify-city', 'jiangling');
  assert.deepEqual(other.cities.find((item) => item.id === 'xiangyang')!.civicWorks, coolingCity.civicWorks);
  assert.equal(other.cities.find((item) => item.id === 'xiangyang')!.welfare, coolingCity.welfare);
  assert.deepEqual(other.cities.find((item) => item.id === 'jiangling')!.civicWorks.lastPacifyDate, date);
});

test('C-13 临时征税与安民冷却互不阻塞且数值不变', () => {
  const initial = { ...civicState(), date: { year: 200, month: 3, day: 1 } };
  const state = withCivicCity(initial, 'xiangyang', (city) => ({ ...city, welfare: 0 }));
  const levyCooling = withCivicCity(state, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastLevyDate: { ...initial.date } }
  }));
  assert.doesNotThrow(() => civicCommand(levyCooling, 'pacify-city'), 'levy cooldown does not block pacification');
  const pacifyCooling = withCivicCity(state, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { ...initial.date } }
  }));
  assert.doesNotThrow(() => civicCommand(pacifyCooling, 'levy-tax'), 'pacify cooldown does not block levy');
  const both = civicCommand(civicCommand(state, 'levy-tax'), 'pacify-city');
  assert.throws(() => civicCommand(both, 'pacify-city'), /cooldown/, 'the shared pacification cooldown blocks a second action');
  assert.equal(both.cities.find((item) => item.id === 'xiangyang')!.civicWorks.lastPacifyDate?.day, initial.date.day);
  assert.deepEqual(both.cities.find((item) => item.id === 'xiangyang')!.civicWorks.lastLevyDate, initial.date);
  assert.equal(getLiubiao196PacifyCooldownRemaining(both, both.cities.find((item) => item.id === 'xiangyang')!), liubiao196CivicParams.pacifyCooldownDays);
  assert.equal(getLiubiao196LevyCooldownRemaining(both, both.cities.find((item) => item.id === 'xiangyang')!), liubiao196CivicParams.levyCooldownDays);
  const beforeReady = withCivicCity(state, 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastLevyDate: { year: 200, month: 1, day: 1 } }
  }));
  const oneShort = { ...beforeReady, date: addCivicDays({ year: 200, month: 1, day: 1 }, liubiao196CivicParams.levyCooldownDays - 1) };
  assert.throws(() => civicCommand(oneShort, 'levy-tax'), /cooldown/);
  const ready = { ...beforeReady, date: addCivicDays({ year: 200, month: 1, day: 1 }, liubiao196CivicParams.levyCooldownDays) };
  assert.doesNotThrow(() => civicCommand(ready, 'levy-tax'));
});

test('C-16 固定双资源安民预览与结算共用同一权威派生', () => {
  const state = withCivicCity(civicState(), 'xiangyang', (city) => ({ ...city, welfare: 10 }));
  const city = state.cities.find((item) => item.id === 'xiangyang')!;
  const preview = getLiubiao196CivicActionPreview(city, 'pacify-city');
  const result = civicCommand(state, 'pacify-city');
  const after = result.cities.find((item) => item.id === 'xiangyang')!;
  assert.equal(after.welfare, preview.welfare);
  assert.equal(civicCityPublicOrder(after), preview.publicOrder);
  assert.equal(preview.foodAmount, liubiao196CivicParams.pacifyFoodCost);
  const resources = result.factions.find((item) => item.id === 'liu-biao')!.resources;
  assert.equal(resources.gold, state.factions.find((item) => item.id === 'liu-biao')!.resources.gold - preview.resourceAmount);
  assert.equal(resources.food, state.factions.find((item) => item.id === 'liu-biao')!.resources.food - preview.foodAmount);
  assert.equal(preview.publicOrder, civicCityPublicOrder({ ...city, welfare: preview.welfare }));
});

test('C-17 民生参数数值不变且安民冷却只有单一来源', () => {
  assert.equal(liubiao196CivicParams.minWelfare, -40);
  assert.equal(liubiao196CivicParams.maxWelfare, 30);
  assert.equal(liubiao196CivicParams.pacifyCostGold, 80);
  assert.equal(liubiao196CivicParams.pacifyIncrement, 8);
  assert.equal(liubiao196CivicParams.pacifyFoodCost, 250);
  assert.equal(liubiao196CivicParams.levyCooldownDays, 60);
  assert.equal(liubiao196CivicParams.pacifyCooldownDays, 30);
  assert.equal(Object.hasOwn(liubiao196CivicParams, 'relieveCooldownDays'), false);
  const state = civicCommand(civicState(), 'pacify-city');
  const twoMethods = withCivicCity(civicState(), 'xiangyang', (city) => ({
    ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { ...state.date } }
  }));
  assert.equal(getLiubiao196PacifyCooldownRemaining(twoMethods, twoMethods.cities.find((item) => item.id === 'xiangyang')!), liubiao196CivicParams.pacifyCooldownDays);
  assert.throws(() => civicCommand(twoMethods, 'pacify-city'), /cooldown/);
  assert.throws(() => civicCommand(twoMethods, 'pacify-city'), /cooldown/);
});

test('CIV-AC8 non-civic recruitment and city works preserve welfare', () => {
  const base = withCivicCity(civicState(), 'xiangyang', (city) => ({ ...city, welfare: 17 }));
  const recruit = applyLiubiao196Command(base, {
    type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 1, cavalry: 0, officerId: 'cai-mao'
  });
  assert.equal(recruit.cities.find((city) => city.id === 'xiangyang')!.welfare, 17);
  const trained = applyLiubiao196Command(base, { type: 'train-troops', factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' });
  assert.equal(trained.cities.find((city) => city.id === 'xiangyang')!.welfare, 17);
  const noGovernor = { ...base, persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'none' as const } : person) };
  for (const command of [
    { type: 'develop-commerce' as const, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' },
    { type: 'develop-agriculture' as const, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' },
    { type: 'fortify-city' as const, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' }
  ]) {
    const result = applyLiubiao196Command(noGovernor, command);
    assert.equal(result.cities.find((city) => city.id === 'xiangyang')!.welfare, 17, `${command.type} preserves welfare`);
  }
});

test('C-15/CIV-AC1/2/B10/B11 every ineligible actor and target is rejected without changing state', () => {
  const base = civicState();
  const valid = { type: 'pacify-city' as const, factionId: 'liu-biao', cityId: 'xiangyang', officerId: 'liu-biao' };
  const invalidStates: Array<{ label: string; state: Liubiao196State; command?: typeof valid }> = [];
  invalidStates.push({ label: 'ruler stationed elsewhere', state: { ...base, persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, cityId: 'xinye' } : person) } });
  for (const [label, change] of [
    ['underage', { birthYear: 181 }],
    ['severely ill', { health: 'severe' as const }],
    ['dead', { status: 'deceased' as const }],
    ['captive', { captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { ...base.date } } }]
  ] as const) {
    invalidStates.push({ label, state: { ...base, persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, ...change } : person) } });
  }
  invalidStates.push({ label: 'in person transit', state: { ...base, personTransfers: [{
    id: 'civic-person-transfer', factionId: 'liu-biao', personId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye',
    route: ['xiangyang', 'xinye'], remainingDays: 2
  }] } });
  invalidStates.push({ label: 'in campaign as commander', state: { ...base, campaigns: [{
    id: 'civic-commander-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye',
    commanderId: 'liu-biao', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 2, trainingAtLaunch: 0
  }] } });
  invalidStates.push({ label: 'in campaign as deputy', state: { ...base, campaigns: [{
    id: 'civic-deputy-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'xinye',
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 100, cavalry: 0, navy: 0, food: 100, remainingDays: 2, trainingAtLaunch: 0
  }] } });
  invalidStates.push({ label: 'foreign officer', state: { ...base, persons: base.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'xiangyang' } : person) }, command: { ...valid, officerId: 'cao-cao' } });
  invalidStates.push({ label: 'neither ruler nor governor', state: base, command: { ...valid, officerId: 'cai-mao' } });
  invalidStates.push({ label: '武将 on another city', state: { ...base, playerPersonId: 'cai-mao' }, command: { ...valid, cityId: 'jiangling', officerId: 'cai-mao' } });
  invalidStates.push({ label: 'ronin', state: { ...base, persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, factionId: null } : person) } });
  invalidStates.push({ label: 'enemy city', state: base, command: { ...valid, factionId: 'liu-biao', cityId: 'xuchang' } });
  invalidStates.push({ label: 'missing city', state: base, command: { ...valid, cityId: 'missing' } });
  invalidStates.push({ label: 'missing faction', state: base, command: { ...valid, factionId: 'missing' } });
  for (const entry of invalidStates) {
    const command = entry.command ?? valid;
    const snapshot = structuredClone(entry.state);
    assert.throws(() => applyLiubiao196Command(entry.state, command), entry.label);
    assert.deepEqual(entry.state, snapshot, `${entry.label} rejection is atomic`);
  }
  const governorState = { ...base, playerPersonId: 'cai-mao', persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'administrator' as const } : person) };
  assert.equal(getLiubiao196CivicActionOfficers(governorState, 'liu-biao', 'xiangyang').some((person) => person.id === 'cai-mao'), true);
  assert.doesNotThrow(() => applyLiubiao196Command(governorState, { ...valid, officerId: 'cai-mao' }));
  const governorOtherCity = { ...governorState, cities: governorState.cities.map((city) => city.id === 'jiangling' ? { ...city, ownerFactionId: 'liu-biao' } : city) };
  assert.throws(() => applyLiubiao196Command(governorOtherCity, { ...valid, cityId: 'jiangling', officerId: 'cai-mao' }));
  assert.doesNotThrow(() => applyLiubiao196Command(base, valid), 'the ruler may act in any friendly city regardless of its incumbent governor');
});

test('C-18 v29 版本常量、序列化与读档范围 4–29', () => {
  const state = civicState();
  assert.equal(state.version, 29);
  const serialized = serializeLiubiao196State(state);
  assert.equal((JSON.parse(serialized) as { version: number }).version, 29);
  assert.deepEqual(deserializeLiubiao196State(serialized), state);
  const v30 = JSON.parse(serialized) as { version: number };
  v30.version = 30;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(v30)), /unsupported version/);
  (v30 as { version: number }).version = 3;
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(v30)), /unsupported version/);
  const v4 = JSON.parse(serialized) as Record<string, unknown>;
  v4.version = 4;
  delete v4.treaties; delete v4.personRelations; delete v4.playerPersonId; delete v4.playerPersonId;
  delete v4.rulerPersonId; delete v4.historicalEvents; delete v4.randomEventHistory;
  delete v4.transfers; delete v4.personTransfers; delete v4.politicalBlocs;
  delete v4.designatedHeirPersonId; delete v4.scenarioId; delete v4.familyHistory;
  delete v4.personActionCooldowns; delete v4.personMemories; delete v4.rulerAmbitions;
  delete v4.ambitionHistory; delete v4.intelligenceReports; delete v4.truces; delete v4.diplomacyCooldowns;
  delete v4.scoutedRoads;
  for (const city of v4.cities as Array<Record<string, unknown>>) {
    delete city.welfare; delete city.training; delete city.civicWorks;
    delete city.agriculture; delete city.cityWorks; delete city.developmentFocus; delete city.captive;
    delete city.captive;
  }
  for (const person of v4.persons as Array<Record<string, unknown>>) delete person.captive;
  for (const campaign of v4.campaigns as Array<Record<string, unknown>>) delete campaign.trainingAtLaunch;
  assert.equal(deserializeLiubiao196State(JSON.stringify(v4)).version, 29, 'the oldest accepted version migrates step by step to 29');
});

test('C-19 28→29 迁移取较晚冷却并删除 lastRelieveDate', () => {
  const base = civicState();
  const save = JSON.parse(serializeLiubiao196State(base)) as { version: number; cities: Array<{ id: string; civicWorks: Record<string, unknown> }>; rngState: number };
  save.version = 28;
  const target = save.cities.find((city) => city.id === 'xiangyang')!;
  target.civicWorks = {
    lastPacifyDate: { year: 195, month: 12, day: 1 },
    lastRelieveDate: { year: 195, month: 12, day: 20 },
    lastLevyDate: { year: 195, month: 11, day: 1 },
    lastTrainDate: { year: 195, month: 10, day: 1 }
  };
  const otherWorks = structuredClone(save.cities.find((city) => city.id === 'jiangling')!.civicWorks);
  const migrated = deserializeLiubiao196State(JSON.stringify(save));
  const migratedCity = migrated.cities.find((city) => city.id === 'xiangyang')!;
  assert.deepEqual(migratedCity.civicWorks.lastPacifyDate, { year: 195, month: 12, day: 20 });
  assert.equal(Object.hasOwn(migratedCity.civicWorks, 'lastRelieveDate'), false);
  assert.deepEqual(migratedCity.civicWorks.lastLevyDate, { year: 195, month: 11, day: 1 });
  assert.deepEqual(migratedCity.civicWorks.lastTrainDate, { year: 195, month: 10, day: 1 });
  assert.deepEqual(migrated.cities.find((city) => city.id === 'jiangling')!.civicWorks, otherWorks);
  assert.equal(migrated.rngState, save.rngState);
  assert.equal(migrated.version, 29);
  assert.deepEqual(migrated.log, base.log);
  assert.deepEqual(migrated.notifications, base.notifications);
  assert.deepEqual(migrated.factions, base.factions);

  target.civicWorks = {
    lastPacifyDate: { year: 195, month: 12, day: 21 },
    lastRelieveDate: { year: 195, month: 12, day: 2 }
  };
  const reversed = deserializeLiubiao196State(JSON.stringify(save));
  assert.deepEqual(reversed.cities.find((city) => city.id === 'xiangyang')!.civicWorks.lastPacifyDate, { year: 195, month: 12, day: 21 });
  delete target.civicWorks.lastPacifyDate;
  target.civicWorks = { lastRelieveDate: { year: 195, month: 12, day: 2 } };
  const relieveOnly = deserializeLiubiao196State(JSON.stringify(save));
  assert.deepEqual(relieveOnly.cities.find((city) => city.id === 'xiangyang')!.civicWorks.lastPacifyDate, { year: 195, month: 12, day: 2 });
});

test('C-20 v4/v21/v27/v28 旧档逐级迁移到 29 后重跑完整校验', () => {
  const state = withCivicCity(civicState(), 'xiangyang', (city) => ({
    ...city, welfare: 5,
    civicWorks: { ...city.civicWorks, lastPacifyDate: { year: 195, month: 12, day: 1 }, lastRelieveDate: { year: 195, month: 12, day: 2 } }
  }));
  for (const version of [4, 21, 27, 28]) {
    const oldSave = JSON.parse(serializeLiubiao196State(state)) as Record<string, any>;
    oldSave.version = version;
    if (version < 7) delete oldSave.treaties;
    if (version < 9) delete oldSave.playerPersonId;
    if (version < 10) delete oldSave.rulerPersonId;
    if (version < 11) delete oldSave.personRelations;
    if (version < 12) { delete oldSave.politicalBlocs; delete oldSave.designatedHeirPersonId; }
    if (version < 13) { delete oldSave.historicalEvents; delete oldSave.randomEventHistory; }
    if (version < 15) delete oldSave.transfers;
    if (version < 16) delete oldSave.personTransfers;
    if (version < 17) {
      delete oldSave.scenarioId; delete oldSave.familyHistory; delete oldSave.personActionCooldowns;
      delete oldSave.personMemories; delete oldSave.rulerAmbitions; delete oldSave.ambitionHistory;
    }
    if (version < 19) delete oldSave.intelligenceReports;
    if (version < 20) {
      for (const item of oldSave.cities) item.movableGarrison = item.movableGarrison.infantry + item.movableGarrison.cavalry + item.movableGarrison.navy;
    }
    if (version < 21) {
      for (const item of oldSave.cities) { delete item.training; delete item.civicWorks; }
      for (const item of oldSave.campaigns) delete item.trainingAtLaunch;
    }
    if (version < 22) for (const item of oldSave.cities) { delete item.agriculture; delete item.cityWorks; }
    if (version < 23) for (const item of oldSave.persons) delete item.captive;
    if (version < 24) delete oldSave.scoutedRoads;
    if (version < 25) for (const item of oldSave.cities) delete item.developmentFocus;
    if (version < 26) delete oldSave.truces;
    if (version < 27) delete oldSave.diplomacyCooldowns;
    if (version < 28) for (const item of oldSave.cities) delete item.welfare;
    const loaded = deserializeLiubiao196State(JSON.stringify(oldSave));
    assert.equal(loaded.version, 29, `v${version} reaches 29`);
    const city = loaded.cities.find((item) => item.id === 'xiangyang')!;
    if (version >= 21) {
      assert.deepEqual(city.civicWorks.lastPacifyDate, { year: 195, month: 12, day: 2 });
      assert.equal(Object.hasOwn(city.civicWorks, 'lastRelieveDate'), false);
    }
    const invalid = JSON.parse(JSON.stringify(oldSave)) as Record<string, any>;
    invalid.rngState = -1;
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(invalid)), /invalid state data/, `full validation reruns after v${version} migration`);
    assert.equal(state.version, 29, 'failed load leaves the current state untouched');
  }
});

test('C-21 v29 原生档含 lastRelieveDate 整档拒绝', () => {
  const state = civicState();
  const snapshot = structuredClone(state);
  const save = JSON.parse(serializeLiubiao196State(state)) as { cities: Array<{ id: string; civicWorks: Record<string, unknown> }> };
  save.cities.find((city) => city.id === 'xiangyang')!.civicWorks.lastRelieveDate = { year: 195, month: 12, day: 1 };
  assert.throws(() => deserializeLiubiao196State(JSON.stringify(save)), /lastRelieveDate/);
  assert.deepEqual(state, snapshot);
});

test('C-22 v29 冷却字段/民生非法值整档拒绝且合法档往返一致', () => {
  const base = withCivicCity(civicState(), 'xiangyang', (city) => ({
    ...city, welfare: 3, civicWorks: { ...city.civicWorks, lastPacifyDate: { year: 195, month: 12, day: 1 } }
  }));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(base)), base);
  const snapshot = structuredClone(base);
  for (const value of [null, '195-12-01', { year: 195, month: 2, day: 30 }, { year: 300, month: 1, day: 1 }]) {
    const save = JSON.parse(serializeLiubiao196State(base)) as { cities: Array<{ id: string; civicWorks: Record<string, unknown> }> };
    save.cities.find((city) => city.id === 'xiangyang')!.civicWorks.lastPacifyDate = value;
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(save)), /invalid state data/, `invalid lastPacifyDate ${JSON.stringify(value)}`);
  }
  for (const welfare of [undefined, null, 1.5, liubiao196CivicParams.minWelfare - 1, liubiao196CivicParams.maxWelfare + 1]) {
    const save = JSON.parse(serializeLiubiao196State(base)) as { cities: Array<Record<string, unknown>> };
    const city = save.cities.find((item) => item.id === 'xiangyang')!;
    if (welfare === undefined) delete city.welfare; else city.welfare = welfare;
    assert.throws(() => deserializeLiubiao196State(JSON.stringify(save)), /invalid state data/);
  }
  assert.deepEqual(base, snapshot);
});

test('C-22 合法空 civicWorks 往返一致', () => {
  const state = civicState();
  assert.ok(state.cities.every((city) => Object.keys(city.civicWorks).length === 0));
  const restored = deserializeLiubiao196State(serializeLiubiao196State(state));
  assert.deepEqual(restored, state);
  assert.ok(restored.cities.every((city) => Object.keys(city.civicWorks).length === 0));
});

test('C-23 迁移后按较晚冷却判定安民重新可用日', () => {
  const base = civicState();
  const makeSave = (earlier: Liubiao196Date, later: Liubiao196Date, pacifyFirst: boolean) => {
    const save = JSON.parse(serializeLiubiao196State(base)) as { version: number; cities: Array<{ id: string; civicWorks: Record<string, unknown> }> };
    save.version = 28;
    save.cities.find((city) => city.id === 'xiangyang')!.civicWorks = pacifyFirst
      ? { lastPacifyDate: earlier, lastRelieveDate: later }
      : { lastPacifyDate: later, lastRelieveDate: earlier };
    return save;
  };
  const earlier = { year: 195, month: 11, day: 20 };
  const later = { year: 195, month: 12, day: 20 };
  for (const pacifyFirst of [true, false]) {
    const migrated = deserializeLiubiao196State(JSON.stringify(makeSave(earlier, later, pacifyFirst)));
    const city = migrated.cities.find((item) => item.id === 'xiangyang')!;
    assert.deepEqual(city.civicWorks.lastPacifyDate, later);
    assert.equal(getLiubiao196PacifyCooldownRemaining(migrated, city), liubiao196CivicParams.pacifyCooldownDays - 12,
      'the later of the two legacy dates is the only cooldown source');
    const atLaterPlus29 = { ...migrated, date: { year: 196, month: 1, day: 18 } };
    const snapshot = structuredClone(atLaterPlus29);
    assert.throws(() => civicCommand(atLaterPlus29, 'pacify-city'), /cooldown/);
    assert.deepEqual(atLaterPlus29, snapshot);
    const atLaterPlus30 = { ...migrated, date: { year: 196, month: 1, day: 19 } };
    assert.doesNotThrow(() => civicCommand(atLaterPlus30, 'pacify-city'));
  }
});

test('C-12/C-24 易主后安民冷却与 welfare 随城保留并跨存读档生效', () => {
  let state = civicState();
  state = withCivicCity(state, 'jiangling', (city) => ({
    ...city, welfare: 17,
    civicWorks: { ...city.civicWorks, lastPacifyDate: { ...state.date }, lastLevyDate: { year: 195, month: 11, day: 2 } }
  }));
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'jingnan-gentry', cityId: 'changsha', infantry: 500, cavalry: 0, officerId: 'jingnan-commander' });
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'cai-mao' });
  state = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'jingnan-gentry', fromCityId: 'changsha', targetCityId: 'jiangling',
    commanderId: 'jingnan-commander', deputyId: 'jingnan-commander', infantry: 500, cavalry: 0, navy: 0,
    food: getLiubiao196CampaignFoodRequirement(state, 'changsha', 'jiangling', 500)
  });
  const travelDays = state.campaigns[0]!.remainingDays;
  for (let day = 0; day < travelDays; day += 1) state = applyLiubiao196Command(state, { type: 'advance-day' });
  const occupied = state.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(occupied.ownerFactionId, 'jingnan-gentry');
  assert.equal(occupied.welfare, 17);
  assert.deepEqual(occupied.civicWorks.lastPacifyDate, { year: 196, month: 1, day: 1 });
  assert.deepEqual(occupied.civicWorks.lastLevyDate, { year: 195, month: 11, day: 2 });
  const restored = deserializeLiubiao196State(serializeLiubiao196State(state));
  assert.deepEqual(restored.cities.find((city) => city.id === 'jiangling'), occupied);
  const newOwnerState = {
    ...restored,
    persons: restored.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'jiangling' } : person)
  };
  assert.throws(() => civicCommand(newOwnerState, 'pacify-city', 'jiangling'), /civic action requires/);
  assert.equal(getLiubiao196PacifyCooldownRemaining(restored, restored.cities.find((city) => city.id === 'jiangling')!),
    liubiao196CivicParams.pacifyCooldownDays - travelDays, 'the cooldown keeps running across the save round-trip');
});

// 把玩家视角切到攻占后的新势力君主；同步野心持有人以维持 v29 存档校验口径。
function withJingnanPlayer(state: Liubiao196State): Liubiao196State {
  return {
    ...state,
    playerPersonId: 'jingnan-commander',
    rulerPersonId: 'jingnan-commander',
    ambition: { ...state.ambition, holderPersonId: 'jingnan-commander' } as Liubiao196State['ambition'],
    rulerAmbitions: state.rulerAmbitions.filter((ambition) => ambition.holderPersonId !== 'jingnan-commander'),
    factions: state.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: null } : faction)
  };
}

function civicOccupationByJingnan(input: Liubiao196State): { occupied: Liubiao196State; travelDays: number } {
  let state = applyLiubiao196Command(input, { type: 'recruit', factionId: 'jingnan-gentry', cityId: 'changsha', infantry: 500, cavalry: 0, officerId: 'jingnan-commander' });
  state = applyLiubiao196Command(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'cai-mao' });
  state = applyLiubiao196Command(state, {
    type: 'launch-campaign', factionId: 'jingnan-gentry', fromCityId: 'changsha', targetCityId: 'jiangling',
    commanderId: 'jingnan-commander', deputyId: 'jingnan-commander', infantry: 500, cavalry: 0, navy: 0,
    food: getLiubiao196CampaignFoodRequirement(state, 'changsha', 'jiangling', 500)
  });
  const travelDays = state.campaigns[0]!.remainingDays;
  for (let day = 0; day < travelDays; day += 1) state = applyLiubiao196Command(state, { type: 'advance-day' });
  return { occupied: state, travelDays };
}

test('C-42 合法新势力在易主城受原安民冷却约束，第29日拒绝第30日成功', () => {
  const initial = civicState();
  let state = withCivicCity(initial, 'jiangling', (city) => ({ ...city, welfare: 9 }));
  state = { ...state, persons: state.persons.map((person) => person.id === 'wen-pin' ? { ...person, office: 'administrator' as const } : person) };
  state = civicCommand(state, 'pacify-city', 'jiangling', 'wen-pin');
  const pacifiedCity = state.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(pacifiedCity.welfare, 17);
  assert.deepEqual(pacifiedCity.civicWorks.lastPacifyDate, initial.date);

  const { occupied, travelDays } = civicOccupationByJingnan(state);
  assert.ok(travelDays < liubiao196CivicParams.pacifyCooldownDays);
  const occupiedCity = occupied.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(occupiedCity.ownerFactionId, 'jingnan-gentry');
  assert.equal(occupiedCity.welfare, 17);
  assert.deepEqual(occupiedCity.civicWorks.lastPacifyDate, initial.date);

  const legalOwner = withJingnanPlayer(occupied);
  assert.equal(legalOwner.factions.find((faction) => faction.id === 'jingnan-gentry')!.rulerPersonId, 'jingnan-commander');
  assert.equal(getLiubiao196CivicActionOfficers(legalOwner, 'jingnan-gentry', 'jiangling').some((person) => person.id === 'jingnan-commander'), true);
  const command = {
    type: 'pacify-city' as const,
    factionId: 'jingnan-gentry', cityId: 'jiangling', officerId: 'jingnan-commander'
  };
  const day29 = { ...legalOwner, date: addCivicDays(initial.date, liubiao196CivicParams.pacifyCooldownDays - 1) };
  const day29Snapshot = structuredClone(day29);
  let rejection: unknown;
  try { applyLiubiao196Command(day29, command); } catch (error) { rejection = error; }
  assert.ok(rejection instanceof Error, 'the day-29 command must be rejected');
  assert.match(rejection.message, /cooldown/);
  assert.equal(/civic action requires/.test(rejection.message), false, 'the rejection must be the cooldown, not faction eligibility');
  assert.deepEqual(day29, day29Snapshot);
  assert.equal(getLiubiao196PacifyCooldownRemaining(day29, day29.cities.find((city) => city.id === 'jiangling')!), 1);

  const day30 = { ...legalOwner, date: addCivicDays(initial.date, liubiao196CivicParams.pacifyCooldownDays) };
  const beforeCity = structuredClone(day30.cities.find((city) => city.id === 'jiangling')!);
  const beforeGold = day30.factions.find((faction) => faction.id === 'jingnan-gentry')!.resources.gold;
  const success = applyLiubiao196Command(day30, command);
  const afterCity = success.cities.find((city) => city.id === 'jiangling')!;
  assert.deepEqual(afterCity, {
    ...beforeCity,
    welfare: 25,
    civicWorks: { ...beforeCity.civicWorks, lastPacifyDate: { ...day30.date } }
  });
  assert.equal(Object.hasOwn(afterCity.civicWorks, 'lastRelieveDate'), false);
  assert.equal(success.factions.find((faction) => faction.id === 'jingnan-gentry')!.resources.gold, beforeGold - liubiao196CivicParams.pacifyCostGold);
  assert.equal(success.log.length, day30.log.length + 1);
  assert.match(success.log.at(-1)!, /江陵安民，民生修正由17变为25.*耗费80金与250粮/);
});

test('C-43 v28 迁移往返后易主城安民冷却与 welfare 跨存读档持续', () => {
  const base = civicState();
  const legacyDate = { year: 195, month: 12, day: 22 };
  const save = JSON.parse(serializeLiubiao196State(base)) as Record<string, any>;
  save.version = 28;
  const legacyCity = save.cities.find((city: Record<string, any>) => city.id === 'jiangling');
  legacyCity.welfare = 9;
  legacyCity.civicWorks = {
    lastPacifyDate: addCivicDays(legacyDate, -1),
    lastRelieveDate: { ...legacyDate },
    lastLevyDate: { year: 195, month: 11, day: 2 },
    lastTrainDate: { year: 195, month: 10, day: 1 }
  };
  const migrated = deserializeLiubiao196State(JSON.stringify(save));
  assert.equal(migrated.version, 29);
  const migratedCity = migrated.cities.find((city) => city.id === 'jiangling')!;
  assert.deepEqual(migratedCity.civicWorks.lastPacifyDate, legacyDate);
  assert.equal(Object.hasOwn(migratedCity.civicWorks, 'lastRelieveDate'), false);
  assert.equal(migratedCity.welfare, 9);
  const roundTripped = deserializeLiubiao196State(serializeLiubiao196State(migrated));
  assert.deepEqual(roundTripped, migrated);

  const { occupied, travelDays } = civicOccupationByJingnan(migrated);
  assert.ok(travelDays < liubiao196CivicParams.pacifyCooldownDays);
  const occupiedCity = occupied.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(occupiedCity.ownerFactionId, 'jingnan-gentry');
  assert.equal(occupiedCity.welfare, 9);
  assert.deepEqual(occupiedCity.civicWorks.lastPacifyDate, legacyDate);

  const legalOwner = withJingnanPlayer(occupied);
  assert.equal(getLiubiao196CivicActionOfficers(legalOwner, 'jingnan-gentry', 'jiangling').some((person) => person.id === 'jingnan-commander'), true);
  const command = {
    type: 'pacify-city' as const,
    factionId: 'jingnan-gentry', cityId: 'jiangling', officerId: 'jingnan-commander'
  };
  const day29 = { ...legalOwner, date: addCivicDays(legacyDate, liubiao196CivicParams.pacifyCooldownDays - 1) };
  const day29Snapshot = structuredClone(day29);
  let rejection: unknown;
  try { applyLiubiao196Command(day29, command); } catch (error) { rejection = error; }
  assert.ok(rejection instanceof Error, 'the day-29 command must be rejected');
  assert.match(rejection.message, /cooldown/);
  assert.equal(/civic action requires/.test(rejection.message), false, 'the rejection must be the cooldown, not faction eligibility');
  assert.deepEqual(day29, day29Snapshot);
  assert.equal(getLiubiao196PacifyCooldownRemaining(day29, day29.cities.find((city) => city.id === 'jiangling')!), 1);

  const day30 = { ...legalOwner, date: addCivicDays(legacyDate, liubiao196CivicParams.pacifyCooldownDays) };
  const beforeCity = structuredClone(day30.cities.find((city) => city.id === 'jiangling')!);
  const success = applyLiubiao196Command(day30, command);
  const afterCity = success.cities.find((city) => city.id === 'jiangling')!;
  assert.deepEqual(afterCity, {
    ...beforeCity,
    welfare: 17,
    civicWorks: { ...beforeCity.civicWorks, lastPacifyDate: { ...day30.date } }
  });
  assert.notDeepEqual(afterCity.civicWorks.lastPacifyDate, legacyDate);
  assert.match(success.log.at(-1)!, /江陵安民，民生修正由9变为17.*耗费80金与250粮/);

  const reloaded = deserializeLiubiao196State(serializeLiubiao196State(success));
  assert.deepEqual(reloaded, success);
  const reloadedCity = reloaded.cities.find((city) => city.id === 'jiangling')!;
  assert.equal(reloadedCity.welfare, 17);
  assert.deepEqual(reloadedCity.civicWorks.lastPacifyDate, day30.date);
  assert.equal(getLiubiao196PacifyCooldownRemaining(reloaded, reloadedCity), liubiao196CivicParams.pacifyCooldownDays);
  const reloadedSnapshot = structuredClone(reloaded);
  let reloadRejection: unknown;
  try { applyLiubiao196Command(reloaded, command); } catch (error) { reloadRejection = error; }
  assert.ok(reloadRejection instanceof Error, 'the cooldown must survive the save round-trip');
  assert.match(reloadRejection.message, /cooldown/);
  assert.deepEqual(reloaded, reloadedSnapshot);
});

function npcCivicMonth(incomingToYe: boolean, trainingPass: boolean, reverseCities = false): Liubiao196State {
  const original = civicState();
  let state: Liubiao196State = {
    ...original,
    date: { year: 196, month: 12, day: 31 },
    rulerAmbitions: [],
    historicalEvent: { ...original.historicalEvent, status: 'ended', checkedDate: { year: 196, month: 12, day: 31 } },
    historicalEvents: original.historicalEvents.map((event) => ({ ...event, status: 'missed', checkedDate: { year: 196, month: 12, day: 31 } })),
    randomEventHistory: [],
    notifications: [],
    campaigns: incomingToYe ? [{
      id: 'npc-incoming-beta', factionId: 'liu-biao', fromCityId: 'xinye', targetCityId: 'ye',
      commanderId: 'liu-biao', deputyId: null, infantry: 0, cavalry: 0, navy: 0, food: 0, remainingDays: 20, trainingAtLaunch: 0
    }] : [],
    cities: original.cities.map((city) => ({
      ...city, ownerFactionId: 'cao-cao', population: 0, land: 0, agriculture: 0,
      welfare: liubiao196CivicParams.maxWelfare, training: 100,
      mobilizedPopulationPercent: liubiao196MaxMobilizedPopulationPercent
    })),
    persons: original.persons.map((person) => {
      if (person.id === 'cao-cao') return { ...person, factionId: 'cao-cao', cityId: 'xuchang', status: 'alive' as const, captive: null };
      if (person.id === 'cai-mao') return { ...person, factionId: 'cao-cao', cityId: 'ye', office: 'administrator' as const, status: 'alive' as const, captive: null, health: 'healthy' as const };
      return person;
    }),
    factions: original.factions.map((faction) => faction.id === 'cao-cao'
      ? { ...faction, rulerPersonId: 'cao-cao', resources: trainingPass
        ? { gold: liubiao196TrainingParams.costGold, food: liubiao196TrainingParams.costFood }
        : incomingToYe ? { gold: 0, food: 0 } : { gold: 0, food: 0 } }
      : faction.id === 'liu-biao' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  state = withCivicCity(state, 'xuchang', (city) => ({
    ...city, population: trainingPass ? 0 : 15000, welfare: trainingPass ? -40 : liubiao196CivicParams.maxWelfare,
    training: trainingPass ? 0 : 100, fixedGarrison: 300, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 },
    mobilizedPopulationPercent: trainingPass ? liubiao196MaxMobilizedPopulationPercent : 0
  }));
  state = withCivicCity(state, 'ye', (city) => ({
    ...city, population: trainingPass ? 0 : 15000, welfare: trainingPass ? -40 : liubiao196CivicParams.maxWelfare,
    training: trainingPass ? 0 : 100, fixedGarrison: 300, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 },
    mobilizedPopulationPercent: trainingPass ? liubiao196MaxMobilizedPopulationPercent : 0
  }));
  if (reverseCities) state = { ...state, cities: [...state.cities].reverse() };
  return state;
}

test('C-14/CIV-AC8/AC14/B14 NPC trains instead of pacifying when training conditions hold', () => {
  const input = npcCivicMonth(false, true);
  const settled = applyLiubiao196Command(input, { type: 'advance-day' });
  const xuchang = settled.cities.find((city) => city.id === 'xuchang')!;
  const ye = settled.cities.find((city) => city.id === 'ye')!;
  assert.ok(xuchang.training > 0, 'the first eligible city trains');
  assert.equal(ye.training, 0, 'shared training funds are unavailable to the later city');
  assert.ok([xuchang, ye].every((city) => city.welfare === -40), 'training branch never falls through to pacification');
  assert.ok(settled.log.some((entry) => /训练/.test(entry) || /演练/.test(entry)), 'training attempt is recorded');
  assert.equal(settled.log.some((entry) => entry.includes('安民') || entry.includes('临时征税')), false,
    'a successful training branch does not fall through to any civic action');
  assert.equal(settled.factions.find((faction) => faction.id === 'cao-cao')!.resources.gold, 0);
  assert.equal(settled.factions.find((faction) => faction.id === 'cao-cao')!.resources.food, 0);
});

test('C-03 NPC pacification preserves gold-only cost and atomically skips on gold shortage', () => {
  const base = civicState();
  const citySetup = (state: Liubiao196State, id: string, welfare: number, mobilized: number) => withCivicCity(state, id, (city) => ({
    ...city, ownerFactionId: 'cao-cao', welfare, mobilizedPopulationPercent: mobilized, training: 100
  }));
  let input: Liubiao196State = {
    ...base, date: { year: 196, month: 12, day: 31 }, rulerAmbitions: [], notifications: [],
    historicalEvent: { ...base.historicalEvent, status: 'ended' },
    factions: base.factions.map((faction) => faction.id === 'cao-cao' ? { ...faction, resources: { gold: 1000, food: 0 } } : faction)
  };
  input = citySetup(input, 'xuchang', -40, 0);
  input = citySetup(input, 'ye', liubiao196CivicParams.maxWelfare, 0);
  input = citySetup(input, 'chen', 0, 15);
  input = { ...input, cities: input.cities.map((city) => city.id === 'chen' ? { ...city, population: 0 } : city) };
  input = { ...input, persons: input.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'xuchang' }
    : person.id === 'cai-mao' ? { ...person, factionId: 'cao-cao', cityId: 'ye', office: 'administrator' as const }
      : person.id === 'liu-biao' ? { ...person, factionId: 'cao-cao', cityId: 'chen', office: 'administrator' as const }
        : person) };
  assert.equal(getLiubiao196CityPublicOrder(input.cities.find((city) => city.id === 'chen')!), 70, 'test input is exactly at the NPC threshold');
  const result = applyLiubiao196Command(input, { type: 'advance-day' });
  assert.equal(result.cities.find((city) => city.id === 'xuchang')!.welfare, -32);
  const maxWelfareCity = result.cities.find((city) => city.id === 'ye')!;
  assert.equal(maxWelfareCity.welfare, liubiao196CivicParams.maxWelfare);
  assert.equal(getLiubiao196CityPublicOrder(result.cities.find((city) => city.id === 'chen')!), 70);
  assert.equal(result.cities.find((city) => city.id === 'chen')!.welfare, 0);
  const civicLogs = result.log.filter((line) => line.includes('安民'));
  assert.equal(civicLogs.length, 1, 'eligible low-order city receives exactly one monthly pacification');
  assert.match(civicLogs[0]!, /安民（gold）/);
  assert.ok(result.log.every((line) => !line.includes('安民（food）') && !line.includes('临时征税')));
  // 月结同时包含征募/训练等既有分支；以同夹具跳过安民的对照档隔离 NPC 安民的资源后果。
  const controlInput = {
    ...input,
    cities: input.cities.map((city) => city.id === 'xuchang' ? { ...city, welfare: liubiao196CivicParams.maxWelfare } : city)
  };
  const control = applyLiubiao196Command(controlInput, { type: 'advance-day' });
  assert.equal(result.factions.find((faction) => faction.id === 'cao-cao')!.resources.gold,
    control.factions.find((faction) => faction.id === 'cao-cao')!.resources.gold - liubiao196CivicParams.pacifyCostGold);
  assert.equal(result.factions.find((faction) => faction.id === 'cao-cao')!.resources.food,
    control.factions.find((faction) => faction.id === 'cao-cao')!.resources.food,
    'NPC pacification succeeds with no food and never spends it');

  const goldShort = {
    ...input,
    factions: input.factions.map((faction) => faction.id === 'cao-cao'
      ? { ...faction, resources: { gold: liubiao196CivicParams.pacifyCostGold - 1, food: 1000 } } : faction)
  };
  const skipped = applyLiubiao196Command(goldShort, { type: 'advance-day' });
  const skipControl = applyLiubiao196Command({
    ...goldShort,
    cities: goldShort.cities.map((city) => city.id === 'xuchang' ? { ...city, welfare: liubiao196CivicParams.maxWelfare } : city)
  }, { type: 'advance-day' });
  assert.equal(skipped.cities.find((city) => city.id === 'xuchang')!.welfare, -40);
  assert.equal(skipped.factions.find((faction) => faction.id === 'cao-cao')!.resources.gold,
    skipControl.factions.find((faction) => faction.id === 'cao-cao')!.resources.gold,
    'insufficient gold leaves the same gold as a skipped pacification');
  assert.equal(skipped.factions.find((faction) => faction.id === 'cao-cao')!.resources.food,
    skipControl.factions.find((faction) => faction.id === 'cao-cao')!.resources.food,
    'insufficient gold skips atomically without falling back to food');
  const skippedWorks = skipped.cities.find((city) => city.id === 'xuchang')!.civicWorks;
  assert.deepEqual(skippedWorks, skipControl.cities.find((city) => city.id === 'xuchang')!.civicWorks,
    'insufficient gold leaves civicWorks identical to the skipped-pacification control');
  assert.deepEqual(skippedWorks.lastPacifyDate, goldShort.cities.find((city) => city.id === 'xuchang')!.civicWorks.lastPacifyDate,
    'insufficient gold does not write the pacification cooldown');
  assert.equal(skipped.log.some((line) => line.includes('安民')), false);
});

test('C-14/CIV-AC14/TC17 NPC 无合格本地执行者时不产生安民效果', () => {
  const base = npcCivicMonth(false, false);
  const setup = (welfare: number): Liubiao196State => ({
    ...base,
    factions: base.factions.map((faction) => faction.id === 'cao-cao'
      ? { ...faction, resources: { gold: 1000, food: 0 } } : faction),
    persons: base.persons.map((person) => person.id === 'cao-cao'
      ? { ...person, cityId: 'chen', office: 'none' as const }
      : person),
    cities: base.cities.map((city) => city.id === 'xuchang'
      ? { ...city, population: 0, welfare, training: 100, mobilizedPopulationPercent: 0 }
      : city.id === 'ye' || city.id === 'chen'
        ? { ...city, population: 0, welfare: liubiao196CivicParams.maxWelfare, training: 100 }
        : { ...city, population: 0, training: 100, welfare: liubiao196CivicParams.maxWelfare })
  });
  const eligibleConditionsButNoOfficer = setup(liubiao196CivicParams.minWelfare);
  const snapshotCity = structuredClone(eligibleConditionsButNoOfficer.cities.find((city) => city.id === 'xuchang')!);
  const attempted = applyLiubiao196Command(eligibleConditionsButNoOfficer, { type: 'advance-day' });
  const skippedControl = applyLiubiao196Command(setup(liubiao196CivicParams.maxWelfare), { type: 'advance-day' });
  const afterCity = attempted.cities.find((city) => city.id === 'xuchang')!;
  assert.equal(afterCity.welfare, snapshotCity.welfare);
  assert.deepEqual(afterCity.civicWorks, snapshotCity.civicWorks);
  assert.deepEqual(attempted.factions.find((faction) => faction.id === 'cao-cao')!.resources,
    skippedControl.factions.find((faction) => faction.id === 'cao-cao')!.resources, 'failed shared qualification consumes no NPC resources');
  assert.equal(attempted.log.some((line) => line.includes('安民')), false, 'no qualified local actor means no pacification log');
});

test('C-14/CIV-AC14/B15/B16 shared NPC order: incoming enemy campaigns precede ID in recruitment, training, and pacification passes', () => {
  const recruitmentOrder = (incoming: boolean, reverse = false) => {
    const input = npcCivicMonth(incoming, false, reverse);
    const result = applyLiubiao196Command(input, { type: 'advance-day' });
    const names = result.log.filter((line) => /征募步军/.test(line));
    return { result, names };
  };
  const noIncoming = recruitmentOrder(false);
  assert.equal(noIncoming.names[0]?.includes('许昌'), true, 'ID order selects xuchang before ye when incoming counts tie');
  const incoming = recruitmentOrder(true);
  assert.equal(incoming.names[0]?.includes('邺'), true, 'an incoming enemy campaign makes beta/ye the first recruitment target');
  const incomingReversed = recruitmentOrder(true, true);
  assert.deepEqual(incomingReversed.names, incoming.names, 'reversing city storage does not change recruitment processing order');
  assert.deepEqual(
    incomingReversed.result.cities.map((city) => [city.id, city.movableGarrison.infantry]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    incoming.result.cities.map((city) => [city.id, city.movableGarrison.infantry]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  );

  const trainingOrder = (hasIncoming: boolean, reverse = false) => {
    const input = npcCivicMonth(hasIncoming, true, reverse);
    const result = applyLiubiao196Command(input, { type: 'advance-day' });
    const logs = result.log.filter((line) => /训练/.test(line) || /演练/.test(line));
    return { result, logs, trained: result.cities.filter((city) => (city.id === 'xuchang' || city.id === 'ye') && city.training > 0).map((city) => city.id).sort() };
  };
  const trainWithoutIncoming = trainingOrder(false);
  assert.deepEqual(trainWithoutIncoming.trained, ['xuchang'], 'training pass uses ID order when incoming counts tie');
  const trainWithIncoming = trainingOrder(true);
  assert.deepEqual(trainWithIncoming.trained, ['ye'], 'training pass gives the sole shared-cost training to incoming target ye');
  assert.deepEqual(trainingOrder(true).logs, trainWithIncoming.logs, 'identical state and RNG reproduce training processing logs');
  const trainWithIncomingReversed = trainingOrder(true, true);
  assert.deepEqual(trainWithIncomingReversed.trained, trainWithIncoming.trained, 'reversing city storage does not alter training priority result');
  assert.deepEqual(trainWithIncomingReversed.logs, trainWithIncoming.logs, 'reversing city storage does not alter training processing logs');

  const pacificationOrder = (hasIncoming: boolean, reverse = false) => {
    let input = npcCivicMonth(hasIncoming, false, reverse);
    input = {
      ...input,
      factions: input.factions.map((faction) => faction.id === 'cao-cao'
        ? { ...faction, resources: { gold: liubiao196CivicParams.pacifyCostGold, food: 0 } } : faction),
      cities: input.cities.map((city) => city.id === 'xuchang' || city.id === 'ye'
        ? { ...city, population: 0, welfare: liubiao196CivicParams.minWelfare, training: 100, mobilizedPopulationPercent: 0 }
        : city)
    };
    const result = applyLiubiao196Command(input, { type: 'advance-day' });
    const logs = result.log.filter((line) => line.includes('安民'));
    return { result, logs };
  };
  const reliefWithoutIncoming = pacificationOrder(false);
  assert.match(reliefWithoutIncoming.logs[0]!, /许昌/, 'pacification pass uses city-ID order when incoming counts tie');
  const reliefWithIncoming = pacificationOrder(true);
  assert.match(reliefWithIncoming.logs[0]!, /邺/, 'incoming enemy campaign takes priority in the pacification pass');
  assert.equal(reliefWithIncoming.result.cities.find((city) => city.id === 'ye')!.welfare, liubiao196CivicParams.minWelfare + liubiao196CivicParams.pacifyIncrement);
  assert.equal(reliefWithIncoming.result.cities.find((city) => city.id === 'xuchang')!.welfare, liubiao196CivicParams.minWelfare);
  const reliefWithIncomingReversed = pacificationOrder(true, true);
  assert.deepEqual(reliefWithIncomingReversed.logs, reliefWithIncoming.logs, 'reversing storage leaves NPC pacification processing logs unchanged');
  assert.deepEqual(
    reliefWithIncomingReversed.result.cities.map((city) => [city.id, city.welfare]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    reliefWithIncoming.result.cities.map((city) => [city.id, city.welfare]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  );
});

test('C-07 gift and treaty-break memories are written only after success and notify only the participating rulers', () => {
  const base = aSetResources(createLiubiao196State(1707), 'liu-biao', 100000, 100000);
  const gifted = applyLiubiao196Command(base, {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  for (const observerPersonId of ['liu-biao', 'cao-cao']) {
    const memory = gifted.personMemories.find((item) => item.observerPersonId === observerPersonId
      && item.actorPersonId === 'liu-biao' && item.targetPersonId === 'cao-cao'
      && item.cityId === null && item.eventType === 'gift');
    assert.ok(memory);
    assert.deepEqual({
      id: memory!.id, sequence: memory!.sequence, date: memory!.date,
      source: memory!.source, importance: memory!.importance
    }, {
      id: `memory-${observerPersonId}-1`, sequence: 1, date: gifted.date,
      source: 'witnessed', importance: 1
    });
    assert.ok(gifted.personMemories.some((memory) => memory.observerPersonId === observerPersonId
      && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cao-cao'
      && memory.cityId === null && memory.eventType === 'gift'));
  }
  assert.equal(gifted.personMemories.some((memory) => memory.observerPersonId === 'zhang-xiu'
    && memory.actorPersonId === 'liu-biao' && memory.eventType === 'gift'), false);

  const treatyState = aAddTreaty(base, 'liu-biao', 'cao-cao', 'alliance');
  const broken = applyLiubiao196Command(treatyState, {
    type: 'break-treaty', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  for (const observerPersonId of ['liu-biao', 'cao-cao']) {
    const memory = broken.personMemories.find((item) => item.observerPersonId === observerPersonId
      && item.actorPersonId === 'liu-biao' && item.targetPersonId === 'cao-cao'
      && item.cityId === null && item.eventType === 'break-treaty');
    assert.ok(memory);
    assert.deepEqual({
      id: memory!.id, sequence: memory!.sequence, date: memory!.date,
      source: memory!.source, importance: memory!.importance
    }, {
      id: `memory-${observerPersonId}-1`, sequence: 1, date: broken.date,
      source: 'witnessed', importance: 1
    });
    assert.ok(broken.personMemories.some((memory) => memory.observerPersonId === observerPersonId
      && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'cao-cao'
      && memory.cityId === null && memory.eventType === 'break-treaty'));
  }
  assert.equal(broken.personMemories.some((memory) => memory.observerPersonId === 'zhang-xiu'
    && memory.actorPersonId === 'liu-biao' && memory.eventType === 'break-treaty'), false);

  const poor = aSetResources(base, 'liu-biao', 0, 100000);
  const poorSnapshot = serializeLiubiao196State(poor);
  assert.throws(() => applyLiubiao196Command(poor, {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  }), /insufficient gold/);
  assert.equal(serializeLiubiao196State(poor), poorSnapshot);
  assert.equal(poor.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence, 1);

  const noTreaty = serializeLiubiao196State(base);
  assert.throws(() => applyLiubiao196Command(base, {
    type: 'break-treaty', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  }));
  assert.equal(serializeLiubiao196State(base), noTreaty);
  assert.equal(base.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence, 1);
});

test('C-08 battle memory batches attack, capture, occupation in sequence order and accepted aid is labeled aid', () => {
  const battleFixture = makeCaptiveState({ commanderId: 'liu-biao', deputyId: null });
  const battle = applyLiubiao196Command(battleFixture, { type: 'advance-day' });
  assert.equal(battle.persons.find((person) => person.id === 'zhang-xiu')!.captive?.byFactionId, 'liu-biao');
  const battleEvents = battle.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.cityId === 'wancheng')
    .sort((first, second) => first.sequence - second.sequence);
  assert.deepEqual(battleEvents.map((memory) => memory.eventType), ['attack', 'capture', 'occupation']);
  assert.deepEqual(battleEvents.map((memory) => memory.sequence), [1, 2, 3]);
  assert.deepEqual(battleEvents.map((memory) => [memory.eventType, memory.targetPersonId]), [
    ['attack', 'zhang-xiu'], ['capture', 'zhang-xiu'], ['occupation', 'zhang-xiu']
  ], 'attack/occupation target the defending ruler and capture targets the captured person');
  assert.deepEqual(battleEvents.map((memory) => memory.id), [
    'memory-liu-biao-1', 'memory-liu-biao-2', 'memory-liu-biao-3'
  ], 'each batched record ID uses the observer and its assigned sequence');
  assert.deepEqual(battleEvents.map((memory) => memory.date), [battle.date, battle.date, battle.date],
    'each battle memory records the simulated date on which the battle resolves');
  assert.deepEqual(battleEvents.map((memory) => [memory.source, memory.importance]), [
    ['witnessed', 0], ['witnessed', 2], ['witnessed', 2]
  ]);
  const aidBase = aSetFavor(aAddTreaty(aState(1808), 'liu-biao', 'huang-zu', 'alliance'),
    'huang-zu', 'liu-biao', liubiao196DiplomacyParams.aidFavorThreshold);
  const aid = aResolve(aidBase, 'huang-zu', 'aid').resolved;
  const aidMemory = aid.personMemories.find((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'huang-zu' && memory.eventType === 'aid');
  assert.ok(aidMemory);
  assert.deepEqual({
    sequence: aidMemory!.sequence, date: aidMemory!.date, source: aidMemory!.source, importance: aidMemory!.importance
  }, { sequence: 2, date: aid.date, source: 'witnessed', importance: 1 });

  assert.ok(aid.personMemories.some((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'huang-zu' && memory.eventType === 'aid'));
  assert.equal(aid.personMemories.some((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'huang-zu' && memory.eventType === 'treaty'), false);

  const acceptedTruce = aResolve(aState(1812), 'huang-zu', 'truce').resolved;
  const truceMemory = acceptedTruce.personMemories.find((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'huang-zu' && memory.eventType === 'treaty');
  assert.ok(truceMemory, 'accepted truce remains classified as a treaty memory');
  assert.deepEqual({
    sequence: truceMemory!.sequence, date: truceMemory!.date,
    source: truceMemory!.source, importance: truceMemory!.importance
  }, { sequence: 2, date: acceptedTruce.date, source: 'witnessed', importance: 1 });
  const acceptedSubmission = aResolve(aSetFavor(aState(1813), 'zhang-xiu', 'liu-biao', 60),
    'zhang-xiu', 'submission').resolved;
  const submissionMemory = acceptedSubmission.personMemories.find((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'zhang-xiu' && memory.eventType === 'treaty');
  assert.ok(submissionMemory, 'accepted submission remains classified as a treaty memory');
  assert.deepEqual({
    sequence: submissionMemory!.sequence, date: submissionMemory!.date,
    source: submissionMemory!.source, importance: submissionMemory!.importance
  }, { sequence: 2, date: acceptedSubmission.date, source: 'witnessed', importance: 1 });

  const invalidAid = aState(1808);
  const invalidAidSnapshot = serializeLiubiao196State(invalidAid);
  assert.throws(() => applyLiubiao196Command(invalidAid, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', action: 'aid'
  }));
  assert.equal(serializeLiubiao196State(invalidAid), invalidAidSnapshot);

  const invalidAttack = aState(1808);
  const invalidAttackSnapshot = serializeLiubiao196State(invalidAttack);
  assert.throws(() => applyLiubiao196Command(invalidAttack, {
    type: 'launch-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'unknown-city',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1, cavalry: 0, navy: 0, food: 1
  }));
  assert.equal(serializeLiubiao196State(invalidAttack), invalidAttackSnapshot);
});

test('C-09 education-setting writes one memory while annual education growth writes none', () => {
  const base = createLiubiao196State(1809);
  const before = {
    ...base,
    date: { year: 196, month: 12, day: 31 },
    persons: base.persons.map((person) => person.id === 'liu-cong'
      ? { ...person, birthYear: 184 } : person)
  };
  const focused = applyLiubiao196Command(before, {
    type: 'set-education-focus', targetPersonId: 'liu-cong', focus: 'strategy'
  });
  const educationMemory = focused.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao'
    && memory.actorPersonId === 'liu-biao' && memory.targetPersonId === 'liu-cong' && memory.eventType === 'education');
  assert.equal(educationMemory.length, 1);
  assert.equal(educationMemory[0]!.cityId, 'xiangyang');
  assert.deepEqual({
    sequence: educationMemory[0]!.sequence, id: educationMemory[0]!.id,
    date: educationMemory[0]!.date, source: educationMemory[0]!.source, importance: educationMemory[0]!.importance
  }, { sequence: 1, id: 'memory-liu-biao-1', date: focused.date, source: 'witnessed', importance: 0 });
  const tooYoung: Liubiao196State = {
    ...before, persons: before.persons.map((person) => person.id === 'liu-cong'
      ? { ...person, birthYear: 190 } : person)
  };
  const tooYoungSnapshot = serializeLiubiao196State(tooYoung);
  assert.throws(() => applyLiubiao196Command(tooYoung, {
    type: 'set-education-focus', targetPersonId: 'liu-cong', focus: 'strategy'
  }));
  assert.equal(serializeLiubiao196State(tooYoung), tooYoungSnapshot);
  const annual = applyLiubiao196Command(focused, { type: 'advance-day' });
  assert.equal(annual.persons.find((person) => person.id === 'liu-cong')!.intellect,
    focused.persons.find((person) => person.id === 'liu-cong')!.intellect + 1);
  assert.deepEqual(annual.personMemories.filter((memory) => memory.eventType === 'education'),
    focused.personMemories.filter((memory) => memory.eventType === 'education'),
  'annual education growth adds no education memory');
  const priorObserverMemoryIds = new Set(focused.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao')
    .map((memory) => memory.id));
  const annualObserverMemories = annual.personMemories.filter((memory) =>
    memory.observerPersonId === 'liu-biao' && !priorObserverMemoryIds.has(memory.id));
  assert.equal(annualObserverMemories.some((memory) => memory.eventType === 'education'), false);
  assert.equal(annual.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence,
    focused.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence + annualObserverMemories.length,
  'sequence advances only for actual memories recorded during the annual settlement, not for education growth');
});

test('C-10 memory writes are deterministic, capped, failure-atomic, RNG-neutral, and survive save round-trip', () => {
  const base = createLiubiao196State(1810);
  const history = Array.from({ length: 100 }, (_, index) => ({
    id: `memory-liu-biao-${index + 1}`, observerPersonId: 'liu-biao', sequence: index + 1,
    actorPersonId: 'liu-biao', targetPersonId: 'liu-qi', cityId: 'xiangyang',
    eventType: 'education' as const, date: { ...base.date }, source: 'witnessed' as const, importance: 0 as const
  }));
  const full: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, nextMemorySequence: 101 } : person),
    personMemories: history
  };
  const rngBefore = full.rngState;
  const favorBefore = getLiubiaoPersonRelation(full, 'cao-cao', 'liu-biao').favor;
  const gifted = applyLiubiao196Command(aSetResources(full, 'liu-biao', 100000, 100000), {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  const repeated = applyLiubiao196Command(aSetResources(full, 'liu-biao', 100000, 100000), {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  assert.deepEqual(repeated, gifted);
  const rulerMemories = gifted.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao');
  assert.equal(rulerMemories.length, 100);
  assert.equal(rulerMemories.some((memory) => memory.id === 'memory-liu-biao-1'), false);
  assert.ok(rulerMemories.some((memory) => memory.id === 'memory-liu-biao-101' && memory.eventType === 'gift'));
  assert.equal(gifted.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence, 102);
  assert.equal(gifted.rngState, rngBefore);
  assert.equal(getLiubiaoPersonRelation(gifted, 'cao-cao', 'liu-biao').favor,
    Math.min(100, favorBefore + diplomacyParams.giftFavorDelta));
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(gifted)), gifted);

  const priorityHistory = history.map((memory, index) => ({
    ...memory,
    date: index === 99 ? { ...base.date } : { year: 195, month: 12, day: 31 },
    importance: index === 99 ? 0 as const : 2 as const
  }));
  const priorityCapped = applyLiubiao196Command(aSetResources({
    ...full, personMemories: priorityHistory
  }, 'liu-biao', 100000, 100000), {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  const priorityRulerMemories = priorityCapped.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao');
  assert.equal(priorityRulerMemories.length, 100);
  assert.equal(priorityRulerMemories.some((memory) => memory.id === 'memory-liu-biao-100'), false,
    'the only importance-0 record is removed before older importance-2 records and the new importance-1 event');
  assert.ok(priorityRulerMemories.some((memory) => memory.id === 'memory-liu-biao-101'));

  const olderDateHistory = history.map((memory, index) => ({
    ...memory,
    date: index === 99 ? { year: 195, month: 12, day: 31 } : { ...base.date },
    importance: 1 as const
  }));
  const dateCapped = applyLiubiao196Command(aSetResources({
    ...full, personMemories: olderDateHistory
  }, 'liu-biao', 100000, 100000), {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  });
  const dateRulerMemories = dateCapped.personMemories.filter((memory) => memory.observerPersonId === 'liu-biao');
  assert.equal(dateRulerMemories.length, 100);
  assert.equal(dateRulerMemories.some((memory) => memory.id === 'memory-liu-biao-100'), false,
    'among equal-importance memories the earliest date is removed even when its ID sorts last');
  assert.equal(dateRulerMemories.some((memory) => memory.id === 'memory-liu-biao-1'), true,
    'date priority takes precedence over the lower ID of a later record');
  assert.ok(dateRulerMemories.some((memory) => memory.id === 'memory-liu-biao-101'));

  const battleFixture = makeCaptiveState({ seed: 1811, commanderId: 'liu-biao', deputyId: null });
  const resolveBattle = (fixture: Liubiao196State) => applyLiubiao196Command(fixture, { type: 'advance-day' });
  const battleResult = resolveBattle(battleFixture);
  const reversedPersonsResult = resolveBattle({ ...battleFixture, persons: [...battleFixture.persons].reverse() });
  const battleRecords = (result: Liubiao196State, source: Liubiao196State) => result.personMemories
    .filter((memory) => !source.personMemories.some((prior) => prior.id === memory.id)
      && memory.cityId === 'wancheng'
      && ['attack', 'capture', 'occupation'].includes(memory.eventType));
  const battleSortKey = (records: Liubiao196State['personMemories']) => records.map((memory) => ({
    observerPersonId: memory.observerPersonId, eventType: memory.eventType,
    actorPersonId: memory.actorPersonId, targetPersonId: memory.targetPersonId,
    sequence: memory.sequence, source: memory.source, importance: memory.importance
  }));
  const sortedBattleRecords = battleRecords(battleResult, battleFixture);
  assert.ok(new Set(sortedBattleRecords.map((memory) => memory.observerPersonId)).size > 1,
    'the same battle facts are observed by multiple people');
  const compareBattleMemory = (
    first: Liubiao196State['personMemories'][number],
    second: Liubiao196State['personMemories'][number]
  ) => first.observerPersonId.localeCompare(second.observerPersonId)
    || first.eventType.localeCompare(second.eventType)
    || (first.actorPersonId ?? '').localeCompare(second.actorPersonId ?? '')
    || (first.targetPersonId ?? '').localeCompare(second.targetPersonId ?? '');
  assert.deepEqual(sortedBattleRecords, [...sortedBattleRecords].sort(compareBattleMemory),
    'batched memories are appended in observer/event/actor/target ID order');
  for (const observerId of new Set(sortedBattleRecords.map((memory) => memory.observerPersonId))) {
    const observerRecords = sortedBattleRecords.filter((memory) => memory.observerPersonId === observerId);
    const firstSequence = battleFixture.persons.find((person) => person.id === observerId)!.nextMemorySequence;
    assert.deepEqual(observerRecords.map((memory) => memory.sequence),
      observerRecords.map((_, index) => firstSequence + index), `observer ${observerId} receives consecutive ordered sequences`);
  }
  assert.deepEqual(battleSortKey(sortedBattleRecords), battleSortKey(battleRecords(reversedPersonsResult, battleFixture)),
    'reversing person storage does not change batched observer order or sequence assignment');

  const poor = aSetResources(full, 'liu-biao', 0, 0);
  const snapshot = serializeLiubiao196State(poor);
  assert.throws(() => applyLiubiao196Command(poor, {
    type: 'gift-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'cao-cao'
  }), /insufficient gold/);
  assert.equal(serializeLiubiao196State(poor), snapshot);
  assert.equal(poor.persons.find((person) => person.id === 'liu-biao')!.nextMemorySequence, 101);
});
