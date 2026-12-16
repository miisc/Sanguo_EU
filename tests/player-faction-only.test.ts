import { assert, test } from './test-harness';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196GiftProtectionRemaining,
  getLiubiao196PlayerFactionId,
  isLiubiao196PlayerNotification,
  isLiubiao196BlockingNotification,
  serializeLiubiao196State
} from '../src/simulation/liubiao196';
import type { Liubiao196Command, Liubiao196Siege, Liubiao196State } from '../src/simulation/liubiao196';
import { nextRandom } from '../src/simulation/rng';
import { existsSync, readFileSync } from 'node:fs';

function assertRejectedWithoutMutation(state: Liubiao196State, command: Liubiao196Command, reason: RegExp): void {
  const before = serializeLiubiao196State(state);
  assert.throws(() => applyLiubiao196Command(state, command), reason);
  assert.equal(serializeLiubiao196State(state), before);
}

function legacyV29(state: Liubiao196State): Record<string, any> {
  const legacy: Record<string, any> = JSON.parse(serializeLiubiao196State(state));
  legacy.version = 29;
  delete legacy.playerFactionId;
  delete legacy.gameOutcome;
  return legacy;
}

function acceptPlayerSubmission(state: Liubiao196State): Liubiao196State {
  const targetRuler = state.persons.find((person) => person.id === 'zhang-xiu')!;
  const playerRuler = state.persons.find((person) => person.id === 'liu-biao')!;
  const favorable: Liubiao196State = {
    ...state,
    personRelations: [
      ...state.personRelations.filter((relation) =>
        relation.fromPersonId !== targetRuler.id || relation.toPersonId !== playerRuler.id),
      { fromPersonId: targetRuler.id, toPersonId: playerRuler.id, favor: 80, trust: 50 }
    ]
  };
  let next = applyLiubiao196Command(favorable, {
    type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'submission'
  });
  for (let day = 0; day < 8; day += 1) {
    for (const notification of [...next.notifications]) {
      if (isLiubiao196BlockingNotification(next, notification)) {
        next = applyLiubiao196Command(next, { type: 'acknowledge-notification', notificationId: notification.id });
      }
    }
    next = applyLiubiao196Command(next, { type: 'advance-day' });
  }
  return next;
}

function finalCityBattle(state: Liubiao196State, survivingPlayerCity = false): Liubiao196State {
  const targetCityId = 'xiangyang';
  const campaign = {
    id: 'checklist-final-city-campaign', factionId: 'cao-cao', fromCityId: 'wancheng', targetCityId,
    commanderId: 'cao-cao', deputyId: null, infantry: 100000, cavalry: 0, navy: 0,
    food: 100000, remainingDays: 1, trainingAtLaunch: 50
  };
  const siege: Liubiao196Siege = {
    id: `siege-${campaign.id}`, campaignId: campaign.id, factionId: campaign.factionId,
    defenderFactionId: state.playerFactionId, fromCityId: campaign.fromCityId, targetCityId: campaign.targetCityId,
    commanderId: campaign.commanderId, deputyId: campaign.deputyId,
    infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy,
    trainingAtLaunch: campaign.trainingAtLaunch, morale: 70, supplyStatus: 'carried',
    startDate: { year: 196, month: 1, day: 30 }, day: 0,
    winterLaunch: false, winterSiegeEntry: false, withdrawalBaselineTroops: campaign.infantry,
    consecutiveSetbacks: 0, consumedKeyNodes: []
  };
  return {
    ...state,
    date: { year: 196, month: 1, day: 31 },
    cities: state.cities.map((city) => ({
      ...city,
      ownerFactionId: city.id === targetCityId || survivingPlayerCity && city.id === 'jiangling'
        ? state.playerFactionId : 'cao-cao',
      ...(city.id === targetCityId ? { fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : {})
    })),
    persons: state.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'wancheng' } : person),
    campaigns: [],
    sieges: [siege]
  };
}

function npcCaptive(state: Liubiao196State, personId = 'jia-xu', byFactionId = state.playerFactionId): Liubiao196State {
  const captive = state.persons.find((person) => person.id === personId)!;
  return {
    ...state,
    persons: state.persons.map((person) => person.id === personId
      ? { ...person, captive: { byFactionId, cityId: 'xiangyang', sinceDate: { ...state.date } } }
      : person)
  };
}

function acknowledgeAndAdvance(state: Liubiao196State): Liubiao196State {
  let next = state;
  while (true) {
    const notice = next.notifications.find((item) => isLiubiao196BlockingNotification(next, item));
    if (!notice) break;
    if (notice.eventChoices) {
      next = applyLiubiao196Command(next, {
        type: 'resolve-random-event', notificationId: notice.id, choiceId: notice.eventChoices[0]!.id
      });
    } else {
      next = applyLiubiao196Command(next, { type: 'acknowledge-notification', notificationId: notice.id });
    }
  }
  return applyLiubiao196Command(next, { type: 'advance-day' });
}

test('C-07 player control remains anchored to the fixed faction when ruler/person changes', () => {
  const initial = createLiubiao196State(7101);
  const changedRuler = {
    ...initial,
    playerPersonId: 'liu-qi',
    rulerPersonId: 'liu-qi',
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: 'liu-qi' } : faction)
  };
  assert.equal(getLiubiao196PlayerFactionId(changedRuler), 'liu-biao');
  assert.equal(changedRuler.playerFactionId, initial.playerFactionId);
  assert.equal(getLiubiao196PlayerFactionId({ ...changedRuler, playerPersonId: 'cao-cao' }), 'liu-biao');
  const appointed = applyLiubiao196Command(changedRuler, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  assert.equal(appointed.persons.find((person) => person.id === 'cai-mao')?.office, 'administrator');
  assertRejectedWithoutMutation(changedRuler, {
    type: 'appoint', factionId: 'cao-cao', personId: 'cao-cao', cityId: 'xuchang', office: 'administrator'
  }, /not controlled|player faction|player command/i);
});

test('C-08 governance and retained NPC strategy, relationships, and family simulation remain available', () => {
  const base = createLiubiao196State(7102);
  const initial: Liubiao196State = {
    ...base, date: { year: 196, month: 1, day: 31 },
    factions: base.factions.map((faction) => faction.id === 'cao-cao'
      ? { ...faction, resources: { ...faction.resources, food: 100_000 } } : faction),
    cities: base.cities.map((city) => city.id === 'xuchang'
      ? { ...city, movableGarrison: { infantry: 1000, cavalry: 0, navy: 0 } } : city)
  };
  const appointed = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator'
  });
  assert.equal(appointed.persons.find((person) => person.id === 'cai-mao')?.office, 'administrator');
  const adoptable = {
    ...appointed,
    persons: appointed.persons.map((person) => person.id === 'liu-cong'
      ? { ...person, birthYear: 181, fatherId: null, motherId: null, adoptiveParentId: null }
      : person)
  };
  const adopted = applyLiubiao196Command(adoptable, { type: 'adopt-child', targetPersonId: 'liu-cong' });
  assert.equal(adopted.persons.find((person) => person.id === 'liu-cong')?.adoptiveParentId, 'liu-biao');
  assert.equal(adopted.familyHistory.length, initial.familyHistory.length + 1);
  assert.deepEqual(adopted.personRelations.find((relation) =>
    relation.fromPersonId === 'liu-biao' && relation.toPersonId === 'liu-cong'), {
    fromPersonId: 'liu-biao', toPersonId: 'liu-cong', favor: 80, trust: 80
  });
  const afterNpcMonth = applyLiubiao196Command(adopted, { type: 'advance-day' });
  assert.ok(afterNpcMonth.campaigns.some((campaign) => campaign.factionId === 'cao-cao'),
    'the NPC monthly strategy still launches an eligible campaign');
});

test('C-72 faction move-person persists a legal owned-city route and rejects non-player/illegal paths atomically', () => {
  const base = createLiubiao196State(7172);
  const routeCityIds = new Set([
    'beihai', 'linzi', 'dingtao', 'chenliu', 'puyang', 'xiapi', 'pengcheng', 'shouchun', 'lujiang',
    'xuchang', 'xinye', 'xiangyang', 'jiangxia'
  ]);
  const state: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => routeCityIds.has(city.id)
      ? { ...city, ownerFactionId: base.playerFactionId }
      : city),
    persons: base.persons.map((person) => person.id === base.playerPersonId
      ? { ...person, cityId: 'beihai' }
      : person)
  };
  const foodBefore = state.factions.find((faction) => faction.id === state.playerFactionId)!.resources.food;
  const dispatched = applyLiubiao196Command(state, {
    type: 'move-person', factionId: state.playerFactionId, personId: state.playerPersonId, targetCityId: 'lujiang'
  });
  const expectedRoute = [
    'beihai', 'linzi', 'dingtao', 'chenliu', 'puyang', 'xiapi', 'pengcheng', 'shouchun', 'lujiang'
  ];
  assert.equal(dispatched.playerFactionId, state.playerFactionId);
  assert.equal(dispatched.persons.find((person) => person.id === state.playerPersonId)?.cityId, 'beihai');
  assert.deepEqual(dispatched.personTransfers[0]?.route, expectedRoute,
    'equal-day routes choose the lexicographically smallest full city-ID sequence');
  assert.equal(dispatched.personTransfers[0]?.remainingDays, 14);
  assert.equal(dispatched.factions.find((faction) => faction.id === state.playerFactionId)!.resources.food, foodBefore,
    'person movement does not consume faction food');

  const loaded = deserializeLiubiao196State(serializeLiubiao196State(dispatched));
  assert.deepEqual(loaded.personTransfers[0]?.route, expectedRoute, 'save/load preserves the route fixed at dispatch');
  const cityChangedEnRoute: Liubiao196State = {
    ...loaded,
    cities: loaded.cities.map((city) => city.id === 'dingtao' ? { ...city, ownerFactionId: 'cao-cao' } : city)
  };
  const loadedAfterCityChange = deserializeLiubiao196State(serializeLiubiao196State(cityChangedEnRoute));
  assert.deepEqual(loadedAfterCityChange.personTransfers[0]?.route, expectedRoute,
    'a route remains fixed after an intermediate city changes owner');
  assert.equal(loadedAfterCityChange.playerFactionId, state.playerFactionId);

  assertRejectedWithoutMutation(base, {
    type: 'move-person', factionId: 'cao-cao', personId: 'cao-cao', targetCityId: 'xuchang'
  }, /fixed player faction/i);

  const noFriendlyRoute: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => ({
      ...city,
      ownerFactionId: city.id === 'xinye' || city.id === 'jiangling' ? base.playerFactionId : 'cao-cao'
    })),
    persons: base.persons.map((person) => person.id === base.playerPersonId
      ? { ...person, cityId: 'xinye' }
      : person)
  };
  assertRejectedWithoutMutation(noFriendlyRoute, {
    type: 'move-person', factionId: noFriendlyRoute.playerFactionId,
    personId: noFriendlyRoute.playerPersonId, targetCityId: 'jiangling'
  }, /friendly road route/i);
});

test('C-10 player-person visit command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7104), { type: 'visit-person', targetPersonId: 'cai-mao' }, /player.*person|identity/i);
});

test('C-11 player-person personal recruitment command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7105), { type: 'recruit-person', targetPersonId: 'cai-mao' }, /player.*person|identity/i);
});

test('C-12 player-person gift command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7106), { type: 'gift-person', targetPersonId: 'cai-mao' }, /player.*person|identity/i);
});

test('C-13 player service command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7107), { type: 'serve-faction' }, /player.*person|identity/i);
});

test('C-14 player retirement command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7108), { type: 'retire-from-faction' }, /player.*person|identity/i);
});

test('C-15 player uprising command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7109), { type: 'rise-in-arms' }, /player.*person|identity/i);
});

test('C-16 player independence command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7110), { type: 'declare-independence' }, /player.*person|identity/i);
});

test('C-17 expired player-character successor selection command is rejected without state mutation', () => {
  assertRejectedWithoutMutation(createLiubiao196State(7111), { type: 'choose-successor', personId: 'liu-qi' }, /player.*person|identity|successor/i);
});

test('C-27 successful player submission adds the target city without defeat', () => {
  const initial = createLiubiao196State(7127);
  const initialCities = initial.cities.filter((city) => city.ownerFactionId === initial.playerFactionId).length;
  const resolved = acceptPlayerSubmission(initial);
  assert.equal(resolved.cities.filter((city) => city.ownerFactionId === resolved.playerFactionId).length, initialCities + 1);
  assert.equal(resolved.gameOutcome, null);
});

test('C-47 successful submission remains nonterminal and permits the next day', () => {
  const resolved = acceptPlayerSubmission(createLiubiao196State(7147));
  assert.equal(resolved.gameOutcome, null);
  const before = resolved.date;
  const continued = applyLiubiao196Command(resolved, { type: 'advance-day' });
  assert.notDeepEqual(continued.date, before);
  assert.equal(continued.gameOutcome, null);
});

test('C-31 defeat rejects all state-changing commands and time progression without mutation', () => {
  const base = createLiubiao196State(7131);
  const noCities = {
    ...base,
    cities: base.cities.map((city) => city.ownerFactionId === base.playerFactionId ? { ...city, ownerFactionId: 'cao-cao' } : city),
    gameOutcome: { result: 'defeat' as const, reason: 'last-city-lost' as const, date: base.date }
  };
  assertRejectedWithoutMutation(noCities, { type: 'advance-day' }, /game has ended|defeat/i);
  assertRejectedWithoutMutation(noCities, { type: 'appoint', factionId: 'liu-biao', personId: 'cai-mao', cityId: 'xiangyang', office: 'administrator' }, /game has ended|defeat/i);
});

test('C-32 defeat save/load round trip preserves terminal state and blocks continuation', () => {
  const base = createLiubiao196State(7132);
  const defeated = applyLiubiao196Command(finalCityBattle(base), { type: 'advance-day' });
  const saved = serializeLiubiao196State(defeated);
  assert.deepEqual(deserializeLiubiao196State(saved), defeated);
  const restored = deserializeLiubiao196State(saved);
  assert.equal(restored.playerFactionId, base.playerFactionId);
  assert.deepEqual(restored.gameOutcome, defeated.gameOutcome);
  assert.deepEqual(restored.date, defeated.date);
  assertRejectedWithoutMutation(restored, { type: 'advance-day' }, /game has ended|defeat/i);
});

test('C-33 legacy save maps player faction from the referenced living person current ownership', () => {
  const legacy = legacyV29(createLiubiao196State(7133));
  legacy.playerPersonId = 'cao-cao';
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(migrated.playerFactionId, 'cao-cao');
  const protectedState: Liubiao196State = {
    ...migrated,
    diplomacyCooldowns: [{
      factionAId: 'cao-cao', factionBId: 'zhang-xiu', action: 'gift',
      treatyKinds: [], lastUsedDate: { ...migrated.date }
    }]
  };
  assert.ok(getLiubiao196GiftProtectionRemaining(protectedState, 'zhang-xiu', 'cao-cao') > 0,
    'gift protection targets the migrated player faction');
  assert.equal(getLiubiao196GiftProtectionRemaining(protectedState, 'zhang-xiu', 'liu-biao'), 0,
    'the former default faction does not inherit player-specific protection');
});

test('C-67 migrated Cao faction continues as player through diplomacy, NPC turns, defense, and notices', () => {
  const legacy = legacyV29(createLiubiao196State(7167));
  legacy.playerPersonId = 'cao-cao';
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.equal(migrated.playerFactionId, 'cao-cao');
  assert.equal(isLiubiao196PlayerNotification(migrated, {
    id: 'event-zhang-xiu-submits-199', kind: 'event', title: '张绣归附曹操', pause: false
  }), true, 'historical notices involving the mapped player faction are relevant');
  assert.equal(isLiubiao196PlayerNotification(migrated, {
    id: 'event-liu-bei-arrives-201', kind: 'event', title: '刘备入荆州', pause: false
  }), false, 'events involving only NPC factions are not player-relevant');

  let proposalState = applyLiubiao196Command(migrated, {
    type: 'propose-diplomacy', fromFactionId: 'cao-cao', toFactionId: 'liu-biao', action: 'peace'
  });
  const proposalId = proposalState.proposals.at(-1)!.id;
  for (let day = 0; day < 7; day += 1) proposalState = acknowledgeAndAdvance(proposalState);
  const resolvedProposal = proposalState.proposals.find((proposal) => proposal.id === proposalId);
  assert.notEqual(resolvedProposal?.status, 'pending',
    'the NPC response cycle resolves proposals sent by the migrated player faction');
  const response = proposalState.notifications.find((notification) => notification.id === `diplomacy-response-${proposalId}`);
  assert.ok(response);
  assert.match(response!.title, /曹操提出/, 'response notice attributes the proposal to the mapped Cao player faction');
  assert.doesNotMatch(response!.title, /刘表提出/);
  assert.ok(proposalState.log.some((entry) => /曹操提出/.test(entry)),
    'response log attributes the proposal to the mapped Cao player faction');
  assert.equal(deserializeLiubiao196State(serializeLiubiao196State(proposalState)).playerFactionId, 'cao-cao',
    'settled player proposals remain valid under the mapped faction anchor');

  const defenseLegacy = legacyV29(createLiubiao196State(7168));
  defenseLegacy.playerPersonId = 'cao-cao';
  defenseLegacy.date = { year: 196, month: 1, day: 30 };
  defenseLegacy.persons = defenseLegacy.persons.map((person: any) =>
    person.id === 'cao-cao' ? { ...person, cityId: 'xuchang' } : person);
  defenseLegacy.cities = defenseLegacy.cities.map((city: any) => city.id === 'xuchang'
    ? { ...city, fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
    : city);
  defenseLegacy.campaigns = [{
    id: 'npc-assault-on-mapped-player',
    factionId: 'zhang-xiu', fromCityId: 'xinye', targetCityId: 'xuchang',
    commanderId: 'zhang-xiu', deputyId: null, infantry: 100000, cavalry: 0, navy: 0,
    food: 100000, remainingDays: 1, trainingAtLaunch: 50
  }];
  let defenseState = deserializeLiubiao196State(JSON.stringify(defenseLegacy));
  defenseState = applyLiubiao196Command(defenseState, { type: 'advance-day' });
  assert.equal(defenseState.log.some((entry) => entry.includes('临战征募')), false,
    'the mapped player faction is excluded from NPC emergency recruitment');
  for (const notification of [...defenseState.notifications]) {
    if (isLiubiao196BlockingNotification(defenseState, notification)) {
      defenseState = applyLiubiao196Command(defenseState, { type: 'acknowledge-notification', notificationId: notification.id });
    }
  }
  defenseState = applyLiubiao196Command(defenseState, { type: 'advance-day' });
  assert.equal(defenseState.campaigns.some((campaign) => campaign.factionId === 'cao-cao'), false,
    'the mapped player faction is excluded from monthly NPC strategy');

  const unchanged = createLiubiao196State(7169);
  const before = serializeLiubiao196State(unchanged);
  const invalidLegacy = legacyV29(unchanged);
  invalidLegacy.playerPersonId = 'missing-person';
  const invalidInput = JSON.stringify(invalidLegacy);
  assert.throws(() => deserializeLiubiao196State(invalidInput), /legacy player person reference does not exist/);
  assert.equal(JSON.stringify(invalidLegacy), invalidInput, 'rejected migration does not mutate its input');
  assert.equal(serializeLiubiao196State(unchanged), before, 'rejected migration leaves the existing state unchanged');
});

test('C-34 legacy migration sets defeat only when its mapped faction owns no cities', () => {
  const initial = legacyV29(createLiubiao196State(7134));
  initial.playerPersonId = 'cao-cao';
  const nonempty = deserializeLiubiao196State(JSON.stringify(initial));
  assert.equal(nonempty.gameOutcome, null);
  const empty = structuredClone(initial);
  empty.cities = empty.cities.map((city: any) => city.ownerFactionId === 'cao-cao' ? { ...city, ownerFactionId: 'liu-biao' } : city);
  const migratedEmpty = deserializeLiubiao196State(JSON.stringify(empty));
  assert.equal(migratedEmpty.playerFactionId, 'cao-cao');
  assert.equal(migratedEmpty.gameOutcome?.result, 'defeat');
});

test('C-35 invalid legacy player-person references reject the whole save with a specific error', () => {
  const invalidCases: ReadonlyArray<readonly [string, (legacy: Record<string, any>) => void, RegExp]> = [
    ['missing person', (legacy) => { legacy.playerPersonId = 'missing-person'; }, /legacy player person reference does not exist/],
    ['deceased person', (legacy) => { legacy.persons.find((person: any) => person.id === 'liu-biao').status = 'deceased'; }, /legacy player person is deceased/],
    ['no faction', (legacy) => { legacy.persons.find((person: any) => person.id === 'liu-biao').factionId = null; }, /legacy player person has no faction/],
    ['invalid faction', (legacy) => { legacy.persons.find((person: any) => person.id === 'liu-biao').factionId = 'ghost'; }, /legacy player faction reference is invalid/]
  ];
  for (const [label, mutate, reason] of invalidCases) {
    const legacy = legacyV29(createLiubiao196State(7135));
    mutate(legacy);
    const legacyInput = JSON.stringify(legacy);
    const currentState = createLiubiao196State(7135);
    const currentStateBefore = serializeLiubiao196State(currentState);
    assert.throws(() => deserializeLiubiao196State(legacyInput), reason, label);
    assert.equal(JSON.stringify(legacy), legacyInput, `${label}: rejected migration does not mutate legacy input`);
    assert.equal(serializeLiubiao196State(currentState), currentStateBefore,
      `${label}: rejected migration does not replace or partially mutate current state`);
  }
});

test('C-65 v29 migration removes obsolete personal notices while preserving faction and NPC notices', () => {
  const legacy = legacyV29(createLiubiao196State(7165));
  legacy.notifications = [
    { id: 'illness-liu-biao', kind: 'person-event', title: '刘表重病', pause: true, personId: 'liu-biao' },
    { id: 'death-liu-biao', kind: 'person-event', title: '刘表死亡', pause: true, personId: 'liu-biao' },
    { id: 'ransom-liu-biao', kind: 'person-event', title: '刘表赎金', pause: true, personId: 'liu-biao' },
    { id: 'ambition-liu-biao-1', kind: 'ambition-complete', title: '刘表个人野望达成', pause: true, personId: 'liu-biao' },
    { id: 'succession-choice-liu-biao', kind: 'succession-choice', title: '选择玩家接替人物', pause: true,
      personId: 'liu-biao', candidatePersonIds: ['liu-qi'] },
    { id: 'faction-diplomacy', kind: 'diplomacy', title: '势力外交待处理', pause: true },
    { id: 'npc-history', kind: 'event', title: '张绣归附曹操', pause: false },
    { id: 'npc-battle', kind: 'battle-complete', title: 'NPC战斗结果', pause: false }
  ];
  const migrated = deserializeLiubiao196State(JSON.stringify(legacy));
  assert.deepEqual(migrated.notifications.map((notice) => notice.id), ['faction-diplomacy', 'npc-history', 'npc-battle']);
  const diplomacy = migrated.notifications.find((notice) => notice.id === 'faction-diplomacy')!;
  assert.equal(isLiubiao196BlockingNotification(migrated, diplomacy), true);
  const acknowledged = applyLiubiao196Command(migrated, {
    type: 'acknowledge-notification', notificationId: diplomacy.id
  });
  const continued = applyLiubiao196Command(acknowledged, { type: 'advance-day' });
  assert.deepEqual(continued.date, { year: 196, month: 1, day: 2 });
  assert.ok(continued.notifications.some((notice) => notice.id === 'npc-history'));
  assert.ok(continued.notifications.some((notice) => notice.id === 'npc-battle'));
});

test('C-18 captured player-faction ruler remains the NPC ruler without succession or personal ransom flow', () => {
  const initial = finalCityBattle(createLiubiao196State(7118), true);
  const prepared = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, cityId: 'xiangyang', office: 'administrator' as const }
      : person)
  };
  const captured = applyLiubiao196Command(prepared, { type: 'advance-day' });
  assert.notEqual(captured.persons.find((person) => person.id === 'liu-biao')?.captive, null);
  assert.equal(captured.factions.find((faction) => faction.id === 'liu-biao')?.rulerPersonId, 'liu-biao');
  assert.equal(captured.notifications.some((notification) => notification.kind === 'succession-choice'), false);
  assert.equal(captured.notifications.some((notification) => /赎金|接替/.test(notification.title)), false);
  assertRejectedWithoutMutation(captured, { type: 'pay-ransom' }, /unsupported player-person action/i);
  let commandable = captured;
  for (const notification of [...commandable.notifications]) {
    if (isLiubiao196BlockingNotification(commandable, notification)) {
      commandable = applyLiubiao196Command(commandable, { type: 'acknowledge-notification', notificationId: notification.id });
    }
  }
  const officer = commandable.persons.find((person) => person.factionId === commandable.playerFactionId
    && person.status === 'alive' && person.id !== commandable.playerPersonId && commandable.cities.some((city) =>
      city.id === person.cityId && city.ownerFactionId === commandable.playerFactionId));
  assert.ok(officer);
  const governed = applyLiubiao196Command(commandable, {
    type: 'appoint', factionId: commandable.playerFactionId, personId: officer!.id, cityId: officer!.cityId, office: 'general'
  });
  assert.equal(governed.persons.find((person) => person.id === officer!.id)?.office, 'general');
});

test('C-19 player-captured NPC remains actionable while terminal capture produces no post-defeat notice', () => {
  const base = createLiubiao196State(7119);
  const capturedNpc = npcCaptive(base, 'jia-xu');
  assert.deepEqual(capturedNpc.persons.find((person) => person.id === 'jia-xu')?.captive, {
    byFactionId: base.playerFactionId, cityId: 'xiangyang', sinceDate: base.date
  });
  const drafted = applyLiubiao196Command(capturedNpc, { type: 'draft-captive', factionId: base.playerFactionId, personId: 'jia-xu' });
  assert.equal(drafted.persons.find((person) => person.id === 'jia-xu')?.factionId, base.playerFactionId);
  const terminal = applyLiubiao196Command(finalCityBattle(createLiubiao196State(7119)), { type: 'advance-day' });
  assert.equal(terminal.gameOutcome?.result, 'defeat');
  assert.equal(terminal.notifications.some((notification) => notification.id.startsWith('battle-checklist-final-city-campaign')), false);
});

test('C-20 player-faction ruler health continues without person-specific pause notifications', () => {
  const base = createLiubiao196State(7120);
  const prepared: Liubiao196State = {
    ...base,
    date: { year: 196, month: 1, day: 31 },
    persons: base.persons.map((person) => person.id === 'liu-biao' ? { ...person, health: 'ill' } : person)
  };
  const after = applyLiubiao196Command(prepared, { type: 'advance-day' });
  assert.equal(after.date.month, 2);
  assert.equal(after.notifications.some((notification) => notification.kind === 'person-event' && notification.personId === 'liu-biao'), false);
  assert.equal(after.notifications.some((notification) => notification.kind === 'succession-choice'), false);
  assert.equal(after.persons.find((person) => person.id === 'liu-biao')?.status === 'deceased'
    || after.persons.find((person) => person.id === 'liu-biao')?.health !== 'healthy', true);
});

test('C-21 player-faction ruler death applies NPC succession without changing fixed player faction', () => {
  const base = createLiubiao196State(7121);
  const prepared: Liubiao196State = {
    ...base,
    date: { year: 207, month: 12, day: 31 },
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, birthYear: 130, health: 'severe', deathYear: 207 }
      : person)
  };
  let after = prepared;
  for (let attempt = 0; attempt < 20 && after.persons.find((person) => person.id === 'liu-biao')?.status !== 'deceased'; attempt += 1) {
    after = acknowledgeAndAdvance(after);
  }
  assert.equal(after.persons.find((person) => person.id === 'liu-biao')?.status, 'deceased');
  assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')?.rulerPersonId, after.playerPersonId);
  assert.equal(after.playerFactionId, 'liu-biao');
  assert.equal(after.gameOutcome, null);
  assert.equal(after.notifications.some((notification) => notification.kind === 'succession-choice' || notification.kind === 'person-event'), false);
});

test('C-76 removed personal-action previews and execution paths while NPC and governance systems remain', () => {
  const source = readFileSync(new URL('../src/simulation/liubiao196.ts', import.meta.url), 'utf8');
  for (const removed of [
    'getLiubiao196VisitPreview', 'getLiubiao196RecruitPreview', 'getLiubiao196GiftPreview',
    'getLiubiao196PayRansomPreview', 'getLiubiao196RiseInArmsPreview', 'getLiubiao196DeclareIndependencePreview',
    'function serveFaction(', 'function retireFromFaction(', 'function riseInArms(', 'function declareIndependence('
  ]) assert.equal(source.includes(removed), false, `${removed} must not remain as player-person action code`);
  assert.match(source, /command\.type === 'appoint'/);
  assert.match(source, /function settleLiubiao196MonthlyBirths\(/);
  assert.match(source, /function advanceDay\(/);
});

test('C-77 serve and retire helpers are absent and both legacy commands reject atomically', () => {
  const source = readFileSync(new URL('../src/simulation/liubiao196.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /getLiubiao196ServeEligibility|getLiubiao196RetireEligibility|function serveFaction\(|function retireFromFaction\(/);
  const state = createLiubiao196State(7177);
  assertRejectedWithoutMutation(state, { type: 'serve-faction' }, /unsupported player-person action/i);
  assertRejectedWithoutMutation(state, { type: 'retire-from-faction' }, /unsupported player-person action/i);
  assert.match(source, /command\.type === 'appoint'/,
    'faction appointment remains implemented independently of personal service');
});

test('C-78 identity action generator, output, and package hooks are absent', () => {
  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    scripts: Record<string, string>;
  };
  assert.equal(Object.keys(packageJson.scripts).some((name) => name.includes('identity-action-params')), false);
  assert.equal(Object.values(packageJson.scripts).some((script) => script.includes('generate:identity-action-params')), false);
  assert.equal(existsSync(new URL('../scripts/generate-identity-action-params.ts', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/simulation/generated/identityActionParams.ts', import.meta.url)), false);
  assert.ok(packageJson.scripts['generate:domestic-development-params']);
  assert.ok(packageJson.scripts['generate:diplomacy-params']);
});

test('C-79 legacy personal-action success bodies and dynamic replacement are removed', () => {
  const legacyTests = readFileSync(new URL('./liubiao196.test.ts', import.meta.url), 'utf8');
  const runner = readFileSync(new URL('./run-tests.ts', import.meta.url), 'utf8');
  const replacementMechanism = ['replacedRemoved', 'PlayerAction', 'TestNames'].join('');
  const removedParams = ['identityAction', 'Params'].join('');

  assert.doesNotMatch(legacyTests, new RegExp(replacementMechanism));
  assert.doesNotMatch(legacyTests, /C-68 rejection replacement:/);
  assert.doesNotMatch(legacyTests, new RegExp(removedParams));
  assert.doesNotMatch(legacyTests, /makePoliticalState|getLiubiao196(?:Serve|Retire|Rise|Independence|DeclareIndependence)/);
  assert.doesNotMatch(legacyTests, /test\('(Legacy visit|Legacy recruitment|Legacy person-gift|Removed personal actions create no memories|Legacy action memory|Removed action memories|Legacy gift-memory|Removed actions do not change relations|Legacy cooldown and memory saves|仕官 TC-|下野 TC-|起兵 TC-|自立 TC-|起兵\/自立 TC-)/);
  assert.doesNotMatch(runner, new RegExp(['identity-action-', 'params.test'].join('')));

  assert.match(legacyTests, /test\('C-68 removed personal actions reject every command family atomically without state mutation'/);
  assert.match(legacyTests, /assert\.throws\(\(\) => applyLiubiao196Command\(legacyState, command\)/);
  assert.match(legacyTests, /assert\.equal\(serializeLiubiao196State\(legacyState\), before/);
  assert.match(legacyTests, /test\('身份推导 TC-1/);
  assert.match(legacyTests, /function m21OfficerMarriageState/);
});

test('C-81 required faction anchor and legacy person cooldown fields survive save roundtrip', () => {
  const base = createLiubiao196State(7181);
  const compatible: Liubiao196State = {
    ...base,
    playerPersonId: 'liu-biao',
    playerFactionId: 'liu-biao',
    personActionCooldowns: [{
      actorPersonId: 'liu-biao', targetPersonId: 'cai-mao', action: 'visit', lastUsedDate: { ...base.date }
    }]
  };
  const restored = deserializeLiubiao196State(serializeLiubiao196State(compatible));
  assert.deepEqual(restored, compatible);
  assert.equal(restored.playerFactionId, 'liu-biao');
  assert.equal(restored.personActionCooldowns[0]?.action, 'visit');
  assert.equal(restored.playerPersonId, 'liu-biao');
});

test('C-22 player state has no personal ambition holder, goal, result, or ambition notice', () => {
  const state = createLiubiao196State(7122);
  assert.equal('holderPersonId' in state.ambition, false);
  assert.equal(state.rulerAmbitions.some((ambition) => ambition.holderPersonId === 'liu-biao'), true);
  assert.equal(state.notifications.some((notification) => notification.kind === 'ambition-complete'), false);
  assert.equal(state.gameOutcome, null);
});

test('C-23 NPC ruler ambition rewards and history continue without player-facing ambition notices', () => {
  const base = createLiubiao196State(7123);
  const npcAmbition = base.rulerAmbitions.find((ambition) => ambition.holderPersonId === 'cao-cao');
  assert.ok(npcAmbition);
  const beforeFaction = base.factions.find((faction) => faction.id === 'cao-cao')!;
  const beforeRuler = base.persons.find((person) => person.id === 'cao-cao')!;
  const prepared: Liubiao196State = {
    ...base,
    rulerAmbitions: base.rulerAmbitions.map((ambition) => ambition === npcAmbition
      ? { ...ambition, id: 'AMB-L-02' as const, targetRegion: null, targetValue: 0 }
      : ambition)
  };
  const after = applyLiubiao196Command(prepared, { type: 'advance-day' });
  const completion = after.ambitionHistory.find((entry) => entry.ambition.holderPersonId === 'cao-cao' && entry.status === 'completed');
  assert.ok(completion);
  assert.deepEqual(completion!.reward, { gold: 400, food: 800, reputation: 50, favor: 0 });
  assert.equal(after.factions.find((faction) => faction.id === 'cao-cao')?.resources.gold, beforeFaction.resources.gold + 400);
  assert.equal(after.factions.find((faction) => faction.id === 'cao-cao')?.resources.food, beforeFaction.resources.food + 800);
  assert.equal(after.persons.find((person) => person.id === 'cao-cao')?.reputation, beforeRuler.reputation + 50);
  assert.deepEqual(after.personRelations, base.personRelations, 'the catalog reward has no favor delta');
  const npcNotice = after.notifications.find((notification) => notification.kind === 'ambition-complete');
  if (npcNotice) assert.equal(isLiubiao196PlayerNotification(after, npcNotice), false);
  assert.equal(after.gameOutcome, null);
});

test('C-24 winning battle transfers the player last city atomically into defeat', () => {
  const initial = finalCityBattle(createLiubiao196State(7124));
  const after = applyLiubiao196Command(initial, { type: 'advance-day' });
  assert.equal(after.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'cao-cao');
  assert.equal(after.gameOutcome?.result, 'defeat');
  const captive = after.persons.find((person) => person.id === 'cai-lady')!;
  assert.deepEqual(captive.captive, {
    byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: after.date
  });
  for (const evacueeId of ['liu-biao', 'cai-mao', 'kuai-yue', 'liu-cong']) {
    const evacuee = after.persons.find((person) => person.id === evacueeId)!;
    assert.equal(evacuee.factionId, null, `${evacueeId} is evacuated to ronin when the former faction has no city`);
    assert.equal(evacuee.cityId, 'xiangyang');
  }
  assert.equal(after.campaigns.some((campaign) => campaign.id === 'checklist-final-city-campaign'), false);
  assert.equal(after.gameOutcome?.date.day, after.date.day);
  assert.equal(after.notifications.some((notification) => notification.id === 'battle-checklist-final-city-campaign'), false);
});

test('C-25 losing a city while retaining another does not end the game', () => {
  const after = applyLiubiao196Command(finalCityBattle(createLiubiao196State(7125), true), { type: 'advance-day' });
  assert.equal(after.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'cao-cao');
  assert.equal(after.cities.some((city) => city.ownerFactionId === after.playerFactionId), true);
  assert.equal(after.gameOutcome, null);
});

test('C-29 NPC faction extinction does not affect a living player faction outcome', () => {
  const base = createLiubiao196State(7129);
  const historicalStart: Liubiao196State = { ...base, date: { year: 198, month: 12, day: 31 } };
  const after = applyLiubiao196Command(historicalStart, { type: 'advance-day' });
  assert.equal(after.historicalEvents.find((event) => event.id === 'zhang-xiu-submits-199')?.status, 'triggered');
  assert.equal(after.cities.some((city) => city.ownerFactionId === 'zhang-xiu'), false);
  assert.equal(after.factions.find((faction) => faction.id === 'zhang-xiu')?.rulerPersonId, null);
  assert.equal(after.cities.some((city) => city.ownerFactionId === after.playerFactionId), true);
  assert.equal(after.gameOutcome, null);
});

test('C-28 battle and historical city transfers preserve the shared last-city outcome rule', () => {
  const historicalBase = createLiubiao196State(7128);
  const eventState: Liubiao196State = {
    ...historicalBase,
    date: { year: 208, month: 2, day: 29 },
    cities: historicalBase.cities.map((city) => city.id === 'jiangxia' ? { ...city, ownerFactionId: 'huang-zu' } : city),
    persons: historicalBase.persons.map((person) => person.id === 'huang-zu'
      ? { ...person, status: 'alive', factionId: 'huang-zu' }
      : person),
    factions: historicalBase.factions.some((faction) => faction.id === 'huang-zu')
      ? historicalBase.factions
      : [...historicalBase.factions, { ...historicalBase.factions[0]!, id: 'huang-zu', name: '黄祖' }]
  };
  const afterNpcHistoricalTransfer = applyLiubiao196Command(eventState, { type: 'advance-day' });
  assert.equal(afterNpcHistoricalTransfer.historicalEvents.find((event) => event.id === 'sun-quan-takes-jiangxia-208')?.status, 'triggered');
  assert.equal(afterNpcHistoricalTransfer.cities.find((city) => city.id === 'jiangxia')?.ownerFactionId, 'sun-quan');
  assert.ok(afterNpcHistoricalTransfer.cities.some((city) => city.ownerFactionId === afterNpcHistoricalTransfer.playerFactionId));
  assert.equal(afterNpcHistoricalTransfer.gameOutcome, null);

  const afterPlayerLastCityTransfer = applyLiubiao196Command(finalCityBattle(createLiubiao196State(7128)), { type: 'advance-day' });
  assert.equal(afterPlayerLastCityTransfer.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, 'cao-cao');
  assert.equal(afterPlayerLastCityTransfer.gameOutcome?.reason, 'last-city-lost');
});

test('C-30 final-city battle is the last daily step and performs no monthly/NPC follow-up', () => {
  const initial = finalCityBattle(createLiubiao196State(7130));
  const after = applyLiubiao196Command(initial, { type: 'advance-day' });
  assert.equal(after.gameOutcome?.result, 'defeat');
  assert.deepEqual(after.date, { year: 196, month: 2, day: 1 });
  assert.equal(after.rngState, nextRandom(initial.rngState).state);
  assert.deepEqual(after.notifications, initial.notifications);
  assert.deepEqual(after.historicalEvents, initial.historicalEvents);
  assert.equal(after.log.some((entry) => entry.includes('月度税收、人口增长已结算')), false);
  assert.equal(after.notifications.some((notification) => notification.id.startsWith('ambition-')), false);
  assert.equal(after.campaigns.some((campaign) => campaign.factionId !== initial.playerFactionId), false,
    'monthly NPC strategy did not launch a queued campaign after the defeat point');
  assert.deepEqual(after.factions.map((faction) => [faction.id, faction.resources]),
    initial.factions.map((faction) => [faction.id, faction.resources]),
    'no monthly faction resource settlement occurs after defeat');
  assert.equal(after.log.some((entry) => entry.includes('战略')), false);
});

test('C-26 historical Cao invasion proceeds through ordinary final-city battle defeat', () => {
  const base = createLiubiao196State(7126);
  const eventStart: Liubiao196State = {
    ...base,
    date: { year: 208, month: 8, day: 31 },
    cities: base.cities.map((city) => ({
      ...city,
      ownerFactionId: city.id === 'xiangyang' ? base.playerFactionId : city.id === 'wancheng' ? 'cao-cao' : 'sun-quan',
      ...(city.id === 'xiangyang'
        ? { fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
        : city.id === 'wancheng' ? { movableGarrison: { infantry: 100000, cavalry: 0, navy: 0 } } : {})
    })),
    persons: base.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'wancheng' } : person),
    factions: base.factions.map((faction) => faction.id === 'cao-cao'
      ? { ...faction, resources: { ...faction.resources, food: 100000 } }
      : faction.id === 'zhang-xiu'
        ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } }
        : faction)
  };
  const invasion = applyLiubiao196Command(eventStart, { type: 'advance-day' });
  assert.equal(invasion.historicalEvents.find((event) => event.id === 'cao-cao-south-208')?.status, 'triggered');
  assert.equal(invasion.gameOutcome, null);
  let afterBattle = invasion;
  for (let day = 0; day < 365 && afterBattle.gameOutcome === null; day += 1) {
    afterBattle = acknowledgeAndAdvance(afterBattle);
  }
  assert.equal(afterBattle.gameOutcome?.result, 'defeat');
  assert.equal(afterBattle.cities.some((city) => city.ownerFactionId === afterBattle.playerFactionId), false);
});

test('C-52 releasing an NPC captive preserves ownership and moves to original faction city', () => {
  const base = createLiubiao196State(7152);
  const prepared = npcCaptive(base);
  const released = applyLiubiao196Command(prepared, { type: 'release-captive', factionId: base.playerFactionId, personId: 'jia-xu' });
  const jiaXu = released.persons.find((person) => person.id === 'jia-xu')!;
  assert.equal(jiaXu.captive, null);
  assert.equal(jiaXu.factionId, 'zhang-xiu');
  assert.equal(jiaXu.cityId, 'wancheng');
});

test('C-53 player faction can recruit an NPC captive with the existing person consequences', () => {
  const before = npcCaptive(createLiubiao196State(7153));
  const formerRulerFavor = before.personRelations.find((item) => item.fromPersonId === 'zhang-xiu' && item.toPersonId === 'liu-biao')?.favor ?? 50;
  const formerRulerTrust = before.personRelations.find((item) => item.fromPersonId === 'zhang-xiu' && item.toPersonId === 'liu-biao')?.trust ?? 50;
  const after = applyLiubiao196Command(before, { type: 'draft-captive', factionId: before.playerFactionId, personId: 'jia-xu' });
  const jiaXu = after.persons.find((person) => person.id === 'jia-xu')!;
  assert.equal(jiaXu.factionId, before.playerFactionId);
  assert.equal(jiaXu.loyalty, 60);
  assert.equal(jiaXu.office, 'none');
  assert.equal(jiaXu.cityId, 'xiangyang');
  assert.equal(jiaXu.captive, null);
  const formerRulerRelation = after.personRelations.find((item) => item.fromPersonId === 'zhang-xiu' && item.toPersonId === 'liu-biao');
  assert.equal(formerRulerRelation?.favor, Math.max(0, formerRulerFavor - 40));
  assert.equal(formerRulerRelation?.trust, formerRulerTrust);
});

test('C-54 player faction can execute an NPC captive and update surviving former-faction relations', () => {
  const before = npcCaptive(createLiubiao196State(7154));
  const after = applyLiubiao196Command(before, { type: 'execute-captive', factionId: before.playerFactionId, personId: 'jia-xu' });
  assert.equal(after.persons.find((person) => person.id === 'jia-xu')?.status, 'deceased');
  assert.notEqual(after.persons.find((person) => person.id === 'jia-xu')?.deathDate, null);
  const formerFactionSurvivors = before.persons.filter((person) =>
    person.factionId === 'zhang-xiu' && person.status === 'alive' && person.id !== 'jia-xu');
  for (const survivor of formerFactionSurvivors) {
    const oldRelation = before.personRelations.find((item) => item.fromPersonId === survivor.id && item.toPersonId === 'liu-biao');
    const newRelation = after.personRelations.find((item) => item.fromPersonId === survivor.id && item.toPersonId === 'liu-biao');
    assert.equal(newRelation?.favor, Math.max(0, (oldRelation?.favor ?? 50) - 10), `${survivor.id} favor`);
    assert.equal(newRelation?.trust, oldRelation?.trust ?? 50, `${survivor.id} trust remains unchanged`);
  }
  assert.deepEqual(
    after.personRelations.find((item) => item.fromPersonId === 'liu-biao' && item.toPersonId === 'cai-mao'),
    before.personRelations.find((item) => item.fromPersonId === 'liu-biao' && item.toPersonId === 'cai-mao'),
    'unrelated relationship dimensions are unchanged'
  );
});

test('C-55 player ransom transfers the specified gold and insufficient funds reject atomically', () => {
  const before = npcCaptive(createLiubiao196State(7155));
  const originalGold = before.factions.find((faction) => faction.id === 'zhang-xiu')!.resources.gold;
  const amount = before.persons.find((person) => person.id === 'jia-xu')!.charisma * 10;
  const paid = applyLiubiao196Command(before, { type: 'ransom-captive', factionId: before.playerFactionId, personId: 'jia-xu' });
  assert.equal(paid.factions.find((faction) => faction.id === 'zhang-xiu')!.resources.gold, originalGold - amount);
  assert.equal(paid.persons.find((person) => person.id === 'jia-xu')?.captive, null);
  const poor: Liubiao196State = {
    ...before,
    factions: before.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, resources: { ...faction.resources, gold: 0 } }
      : faction)
  };
  assertRejectedWithoutMutation(poor, { type: 'ransom-captive', factionId: poor.playerFactionId, personId: 'jia-xu' }, /cannot afford/i);
});

test('C-56 captive handling rejects repeat decisions and automatically settles at the deadline', () => {
  const before = npcCaptive(createLiubiao196State(7156));
  const once = applyLiubiao196Command(before, { type: 'draft-captive', factionId: before.playerFactionId, personId: 'jia-xu' });
  assertRejectedWithoutMutation(once, { type: 'execute-captive', factionId: once.playerFactionId, personId: 'jia-xu' }, /no such captive/i);
  const deadline: Liubiao196State = {
    ...before,
    date: { year: 196, month: 1, day: 31 },
    persons: before.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, captive: { byFactionId: before.playerFactionId, cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const released = applyLiubiao196Command(deadline, { type: 'advance-day' });
  assert.equal(released.persons.find((person) => person.id === 'jia-xu')?.captive, null);
  assert.equal(released.persons.find((person) => person.id === 'jia-xu')?.factionId, 'zhang-xiu');
});

test('C-61 NPC-on-NPC captive outcome does not pause the player', () => {
  const base = createLiubiao196State(7161);
  const npcBattle: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, ownerFactionId: 'cao-cao' }
      : city.id === 'wancheng'
        ? { ...city, ownerFactionId: 'zhang-xiu', fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
        : city),
    persons: base.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'xiangyang' } : person),
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } }
      : faction),
    campaigns: [{
      id: 'npc-vs-npc-battle', factionId: 'cao-cao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'cao-cao', deputyId: null, infantry: 100000, cavalry: 0, navy: 0,
      food: 100000, remainingDays: 1, trainingAtLaunch: 50,
      winterLaunch: false, withdrawalBaselineTroops: 100000
    }]
  };
  let after = applyLiubiao196Command(npcBattle, { type: 'advance-day' });
  after = applyLiubiao196Command(after, { type: 'advance-day' });
  const battle = after.notifications.find((notification) => notification.id === 'battle-npc-vs-npc-battle');
  assert.ok(battle);
  assert.equal(isLiubiao196BlockingNotification(after, battle!), false);
});
