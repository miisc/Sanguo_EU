import { normalizeSeed, nextRandom } from './rng';

export type MvpDate = Readonly<{ year: number; month: number }>;
export type Terrain = 'land' | 'water';
export type City = Readonly<{
  id: string; name: string; state: 'Jingzhou' | 'Yangzhou'; x: number; y: number;
  ownerFactionId: string; fort: number; supply: number; population: number; governance: number;
}>;
export type Road = Readonly<{ id: string; from: string; to: string; terrain: Terrain; distance: number; pass?: boolean }>;
export type MvpMap = Readonly<{ cities: readonly City[]; roads: readonly Road[]; rivers: readonly string[] }>;
export type Faction = Readonly<{
  id: string; name: string; legitimacy: number; external: boolean;
  resources: Readonly<{ gold: number; food: number; manpower: number }>;
}>;
export type Army = Readonly<{
  id: string; factionId: string; cityId: string; kind: 'land' | 'navy'; strength: number;
  morale: number; food: number; supply: number; siege: number;
}>;
export type Person = Readonly<{ id: string; name: string; factionId: string; role: string; loyalty: number }>;
export type War = Readonly<{ a: string; b: string; scoreA: number; scoreB: number }>;
export type DiplomaticRelation = Readonly<{ from: string; to: string; kind: 'alliance' | 'truce' }>;
export type MvpEvent = Readonly<{ id: string; title: string; choice: 'historical' | 'alternate' }>;
export type ExternalPower = Readonly<{
  id: string; name: string; external: true; pressure: number; stance: 'neutral' | 'hostile' | 'truce';
}>;
export type MvpCommand =
  | Readonly<{ type: 'advance-month' }>
  | Readonly<{ type: 'move-army'; armyId: string; toCityId: string }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; amount: number }>
  | Readonly<{ type: 'govern'; factionId: string; cityId: string; amount: number }>
  | Readonly<{ type: 'diplomacy'; factionId: string; targetFactionId: string; action: 'alliance' | 'truce' }>
  | Readonly<{ type: 'declare-war'; factionId: string; targetFactionId: string }>
  | Readonly<{ type: 'battle'; attackerArmyId: string; defenderArmyId: string }>
  | Readonly<{ type: 'siege'; armyId: string; cityId: string }>
  | Readonly<{ type: 'peace'; factionId: string; targetFactionId: string }>
  | Readonly<{ type: 'external-diplomacy'; factionId: string; externalId: string; action: 'truce' | 'tribute' }>;
export type MvpState = Readonly<{
  version: 2; seed: number; rngState: number; date: MvpDate; map: MvpMap;
  factions: readonly Faction[]; cities: readonly City[]; armies: readonly Army[];
  persons: readonly Person[]; wars: readonly War[]; diplomacy: readonly DiplomaticRelation[];
  events: readonly MvpEvent[]; log: readonly string[]; flags: Readonly<Record<string, boolean>>;
  externalPowers: readonly ExternalPower[];
  provenance: readonly string[];
}>;

const BASE_GOVERNANCE = 50;
const GOVERNANCE_GOLD_COST = 2;
const PRESSURE_PER_MONTH = 2;
const PRESSURE_MAX = 100;
const PRESSURE_EVENT_THRESHOLD = 50;
const TRIBUTE_GOLD_COST = 30;
const TRIBUTE_PRESSURE_RELIEF = 20;
const FRONTIER_CITY_ID = 'xinye';

const cityData: readonly Omit<City, 'ownerFactionId'>[] = [
  { id: 'xiangyang', name: '襄阳', state: 'Jingzhou', x: 18, y: 20, fort: 3, supply: 20, population: 80, governance: BASE_GOVERNANCE },
  { id: 'jiangling', name: '江陵', state: 'Jingzhou', x: 25, y: 38, fort: 2, supply: 18, population: 60, governance: BASE_GOVERNANCE },
  { id: 'jiangxia', name: '江夏', state: 'Jingzhou', x: 38, y: 30, fort: 2, supply: 16, population: 55, governance: BASE_GOVERNANCE },
  { id: 'wuling', name: '武陵', state: 'Jingzhou', x: 20, y: 62, fort: 1, supply: 12, population: 45, governance: BASE_GOVERNANCE },
  { id: 'changsha', name: '长沙', state: 'Jingzhou', x: 35, y: 67, fort: 2, supply: 14, population: 55, governance: BASE_GOVERNANCE },
  { id: 'shouchun', name: '寿春', state: 'Yangzhou', x: 58, y: 16, fort: 3, supply: 20, population: 75, governance: BASE_GOVERNANCE },
  { id: 'hefei', name: '合肥', state: 'Yangzhou', x: 62, y: 29, fort: 3, supply: 18, population: 65, governance: BASE_GOVERNANCE },
  { id: 'lujiang', name: '庐江', state: 'Yangzhou', x: 64, y: 43, fort: 2, supply: 16, population: 60, governance: BASE_GOVERNANCE },
  { id: 'jianye', name: '建业', state: 'Yangzhou', x: 78, y: 48, fort: 3, supply: 20, population: 90, governance: BASE_GOVERNANCE },
  { id: 'wujun', name: '吴郡', state: 'Yangzhou', x: 86, y: 62, fort: 2, supply: 15, population: 75, governance: BASE_GOVERNANCE },
  { id: 'kuaiji', name: '会稽', state: 'Yangzhou', x: 90, y: 78, fort: 1, supply: 12, population: 50, governance: BASE_GOVERNANCE },
  { id: 'xinye', name: '新野', state: 'Jingzhou', x: 30, y: 10, fort: 1, supply: 12, population: 40, governance: BASE_GOVERNANCE }
];
const roads: readonly Road[] = [
  ['xiangyang', 'jiangling', 'land', 2], ['xiangyang', 'jiangxia', 'water', 3], ['xiangyang', 'xinye', 'land', 2],
  ['jiangling', 'wuling', 'land', 3], ['jiangling', 'changsha', 'water', 3], ['jiangxia', 'lujiang', 'water', 3],
  ['xinye', 'shouchun', 'land', 4, true], ['shouchun', 'hefei', 'land', 2], ['hefei', 'lujiang', 'land', 2],
  ['lujiang', 'jianye', 'water', 3], ['jianye', 'wujun', 'land', 2], ['wujun', 'kuaiji', 'land', 2]
].map(([from, to, terrain, distance, pass]) => ({ id: `${from}-${to}`, from: String(from), to: String(to), terrain: terrain as Terrain, distance: Number(distance), pass: Boolean(pass) }));
const provenance = [
  'Scenario boundary follows the MVP design: Jingzhou and Yangzhou only, January 196.',
  'Internal starting factions model Liu Biao, Yuan Shu, Sun Ce, Liu Yao, and Wang Lang; Cao Cao is an external neighbor.',
  'Simplification: strategic nodes represent selected commanderies and passes, not every county; names and 196 relationships are a compact scenario dataset based on the design brief.',
  'Cao Cao is modelled only as an external northern neighbour: he owns no MVP city, army, or playable faction slot, and acts through bounded pressure and external diplomacy.',
  'Conditional transition: Liu Bei may enter Jingzhou as a person under Liu Biao from 201 when the northern frontier (Xinye) is still held and Cao Cao pressure is high; he never becomes a static 196 starting faction.',
  'Conditional transition: Sun Ce succession promotes Sun Quan as ruler inside the existing Jiangdong faction from 200; Sun Quan never becomes a separate static 196 starting faction.',
  'Simplification: transition years are compact state-based approximations of the historical 200-201 window, not exact dated records.'
];
const initialOwners: Record<string, string> = {
  xiangyang: 'liu-biao', jiangling: 'liu-biao', jiangxia: 'liu-biao', wuling: 'liu-biao', changsha: 'liu-biao',
  shouchun: 'yuan-shu', hefei: 'yuan-shu', lujiang: 'sun-ce', jianye: 'sun-ce', wujun: 'liu-yao', kuaiji: 'wang-lang', xinye: 'liu-biao'
};

function fail(message: string): never { throw new Error(`MVP command failed: ${message}`); }
function invalidSave(message: string): never { throw new Error(`Invalid MVP save: ${message}`); }
function faction(state: MvpState, id: string) { const value = state.factions.find((item) => item.id === id); if (!value) fail(`faction "${id}" does not exist`); return value; }
function city(state: MvpState, id: string) { const value = state.cities.find((item) => item.id === id); if (!value) fail(`city "${id}" does not exist`); return value; }
function army(state: MvpState, id: string) { const value = state.armies.find((item) => item.id === id); if (!value) fail(`army "${id}" does not exist`); return value; }
function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) { return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)); }
function oppositeRoad(state: MvpState, from: string, to: string) { return state.map.roads.find((road) => (road.from === from && road.to === to) || (road.from === to && road.to === from)); }
function withCities(state: MvpState, cities: readonly City[]): MvpState { return { ...state, cities, map: { ...state.map, cities } }; }

export function createMvpState(seed: number): MvpState {
  const normalized = normalizeSeed(seed);
  const factions: Faction[] = [
    ['liu-biao', '刘表', 72], ['yuan-shu', '袁术', 45], ['sun-ce', '孙策', 58], ['liu-yao', '刘繇', 62], ['wang-lang', '王朗', 54]
  ].map(([id, name, legitimacy]) => ({ id: String(id), name: String(name), legitimacy: Number(legitimacy), external: false, resources: { gold: 100, food: 100, manpower: 80 } }));
  const cities = cityData.map((item) => ({ ...item, ownerFactionId: initialOwners[item.id] }));
  const armies: Army[] = [
    { id: 'liu-biao-army', factionId: 'liu-biao', cityId: 'xiangyang', kind: 'land', strength: 100, morale: 80, food: 30, supply: 100, siege: 0 },
    { id: 'yuan-shu-army', factionId: 'yuan-shu', cityId: 'shouchun', kind: 'land', strength: 90, morale: 75, food: 30, supply: 100, siege: 0 },
    { id: 'sun-ce-navy', factionId: 'sun-ce', cityId: 'lujiang', kind: 'navy', strength: 70, morale: 85, food: 25, supply: 100, siege: 0 }
  ];
  return { version: 2, seed: normalized, rngState: normalized, date: { year: 196, month: 1 }, map: { cities, roads, rivers: ['汉水', '长江', '淮河'] }, factions, cities, armies, persons: [
    { id: 'liu-biao-person', name: '刘表', factionId: 'liu-biao', role: 'ruler', loyalty: 90 },
    { id: 'sun-ce-person', name: '孙策', factionId: 'sun-ce', role: 'ruler', loyalty: 88 }
  ], wars: [], diplomacy: [], events: [], log: ['196年1月：荆州与扬州场景开始。'], flags: {},
  externalPowers: [{ id: 'cao-cao', name: '曹操', external: true, pressure: 10, stance: 'neutral' }], provenance };
}

export function getLegalMoves(state: MvpState, armyId: string) {
  const unit = army(state, armyId);
  return state.map.roads.flatMap((road) => {
    if (road.from !== unit.cityId && road.to !== unit.cityId) return [];
    const to = road.from === unit.cityId ? road.to : road.from;
    const target = city(state, to);
    if (unit.kind === 'land' && road.terrain === 'water') return [];
    if (unit.kind === 'navy' && road.terrain === 'land') return [];
    if (target.ownerFactionId !== unit.factionId && !state.wars.some((war) => (war.a === unit.factionId && war.b === target.ownerFactionId) || (war.b === unit.factionId && war.a === target.ownerFactionId))) return [];
    return [{ to, terrain: road.terrain, distance: road.distance, pass: road.pass ?? false }];
  });
}

export function getRecruitmentCapacity(state: MvpState, cityId: string): number {
  return Math.floor(city(state, cityId).governance / 2);
}

function hasEvent(state: MvpState, id: string): boolean {
  return state.events.some((item) => item.id === id);
}

function applyExternalPressure(state: MvpState): MvpState {
  const power = state.externalPowers.find((item) => item.id === 'cao-cao');
  if (!power || state.flags['skip-caocao-pressure'] || hasEvent(state, 'caocao-pressure')) return state;
  if (power.pressure < PRESSURE_EVENT_THRESHOLD || power.stance === 'truce') return state;
  const frontier = state.cities.find((item) => item.id === FRONTIER_CITY_ID);
  if (!frontier) return state;
  const penalised = withCities(state, state.cities.map((item) => item.id === FRONTIER_CITY_ID ? { ...item, governance: clamp(item.governance - 5, 0, 100) } : item));
  return {
    ...penalised,
    externalPowers: penalised.externalPowers.map((item) => item.id === 'cao-cao' ? { ...item, stance: 'hostile' } : item),
    events: [...penalised.events, { id: 'caocao-pressure', title: '曹操南压', choice: 'historical' }],
    log: [...penalised.log, `Event: 曹操南压，${frontier.name}治理下降。`]
  };
}

function applyLiuBeiTransition(state: MvpState): MvpState {
  if (state.flags['skip-liu-bei-jingzhou'] || hasEvent(state, 'liu-bei-jingzhou')) return state;
  const power = state.externalPowers.find((item) => item.id === 'cao-cao');
  const frontier = state.cities.find((item) => item.id === FRONTIER_CITY_ID);
  const host = state.factions.find((item) => item.id === 'liu-biao');
  if (!power || !frontier || !host) return state;
  if (state.date.year < 201 || power.pressure < 40 || frontier.ownerFactionId !== 'liu-biao') return state;
  if (state.flags['alternate-liu-bei-jingzhou']) {
    return {
      ...state,
      events: [...state.events, { id: 'liu-bei-jingzhou', title: '刘备去留', choice: 'alternate' }],
      log: [...state.log, 'Alternate outcome: 刘备未入荆州，荆州独力面对北方压力。']
    };
  }
  return {
    ...state,
    persons: [...state.persons, { id: 'liu-bei', name: '刘备', factionId: 'liu-biao', role: 'general', loyalty: 60 }],
    factions: state.factions.map((item) => item.id === 'liu-biao' ? { ...item, legitimacy: clamp(item.legitimacy + 3) } : item),
    events: [...state.events, { id: 'liu-bei-jingzhou', title: '刘备入荆州', choice: 'historical' }],
    log: [...state.log, `Event: 刘备入荆州，驻${frontier.name}，刘表名分上升。`]
  };
}

function applySunCeSuccession(state: MvpState): MvpState {
  if (state.flags['skip-sun-ce-succession'] || hasEvent(state, 'sun-ce-succession')) return state;
  const ruler = state.persons.find((item) => item.id === 'sun-ce-person');
  const jiangdong = state.factions.find((item) => item.id === 'sun-ce');
  if (!ruler || !jiangdong || state.date.year < 200) return state;
  if (!state.cities.some((item) => item.ownerFactionId === 'sun-ce')) return state;
  if (state.flags['alternate-sun-ce-succession']) {
    return {
      ...state,
      events: [...state.events, { id: 'sun-ce-succession', title: '孙策遇刺', choice: 'alternate' }],
      log: [...state.log, 'Alternate outcome: 孙策幸存，江东未换主。']
    };
  }
  return {
    ...state,
    persons: [...state.persons.filter((item) => item.id !== 'sun-ce-person'), { id: 'sun-quan-person', name: '孙权', factionId: 'sun-ce', role: 'ruler', loyalty: 85 }],
    factions: state.factions.map((item) => item.id === 'sun-ce' ? { ...item, name: '孙权（江东）', legitimacy: clamp(item.legitimacy - 2) } : item),
    events: [...state.events, { id: 'sun-ce-succession', title: '孙权继位', choice: 'historical' }],
    log: [...state.log, 'Event: 孙策身故，孙权继领江东。']
  };
}

function advanceMonth(state: MvpState): MvpState {
  const month = state.date.month === 12 ? 1 : state.date.month + 1;
  const date = { year: state.date.year + (month === 1 ? 1 : 0), month };
  let next: MvpState = { ...state, date, rngState: nextRandom(state.rngState).state };
  const factions = next.factions.map((item) => {
    const owned = next.cities.filter((candidate) => candidate.ownerFactionId === item.id);
    const gold = owned.reduce((sum, candidate) => sum + Math.floor(8 * candidate.governance / BASE_GOVERNANCE), 0);
    const food = owned.reduce((sum, candidate) => sum + Math.floor(10 * candidate.governance / BASE_GOVERNANCE), 0);
    const manpower = owned.reduce((sum, candidate) => sum + Math.floor(5 * candidate.governance / BASE_GOVERNANCE), 0);
    return { ...item, resources: { gold: clamp(item.resources.gold + gold), food: clamp(item.resources.food + food), manpower: clamp(item.resources.manpower + manpower) } };
  });
  const armies = next.armies.map((unit) => {
    const location = next.cities.find((candidate) => candidate.id === unit.cityId);
    const friendly = location !== undefined && location.ownerFactionId === unit.factionId;
    const regen = friendly ? Math.max(1, Math.floor(location.governance / 25)) : 1;
    const consumption = Math.max(1, Math.ceil(unit.strength / 50));
    const food = unit.food - consumption;
    return food >= 0 ? { ...unit, food, supply: clamp(unit.supply + regen, 0, 100) } : { ...unit, food: 0, supply: clamp(unit.supply - 20, 0, 100), strength: clamp(unit.strength - 10), morale: clamp(unit.morale - 8) };
  });
  const externalPowers = next.externalPowers.map((power) => ({ ...power, pressure: clamp(Math.min(power.pressure + PRESSURE_PER_MONTH, PRESSURE_MAX), 0, PRESSURE_MAX) }));
  next = { ...next, factions, armies, externalPowers };
  next = applyExternalPressure(next);
  next = applyLiuBeiTransition(next);
  next = applySunCeSuccession(next);
  if (date.year === 196 && date.month === 2 && !next.flags['skip-jingzhou-tension']) {
    const choice = next.flags['alternate-jingzhou-tension'] ? 'alternate' : 'historical';
    next = { ...next, events: [...next.events, { id: 'jingzhou-tension', title: '荆州士族议论', choice }], log: [...next.log, `Event: 荆州士族议论`, choice === 'alternate' ? 'Alternate outcome: Jingzhou factions seek compromise.' : 'Historical outcome: Jingzhou legitimacy is tested.'] };
  }
  return next;
}

export function resolveBattle(state: MvpState, attackerArmyId: string, defenderArmyId: string): MvpState {
  const attacker = army(state, attackerArmyId); const defender = army(state, defenderArmyId);
  if (attacker.factionId === defender.factionId) fail('armies must belong to different factions');
  if (!state.wars.some((war) => (war.a === attacker.factionId && war.b === defender.factionId) || (war.b === attacker.factionId && war.a === defender.factionId))) fail('factions are not at war');
  const road = oppositeRoad(state, attacker.cityId, defender.cityId);
  if (!road) fail('armies are not in an adjacent battle location');
  const attackPower = attacker.strength * attacker.morale * (attacker.supply / 100);
  const defensePower = defender.strength * defender.morale * (defender.supply / 100) * 1.1;
  const attackerWins = attackPower >= defensePower;
  const winner = attackerWins ? attacker : defender; const loser = attackerWins ? defender : attacker;
  const survivors = { ...winner, strength: clamp(winner.strength - Math.ceil(loser.strength * 0.15)), morale: clamp(winner.morale + 4) };
  const retreatCity = state.map.roads.find((item) => item.from === loser.cityId || item.to === loser.cityId);
  const retreatTo = retreatCity ? (retreatCity.from === loser.cityId ? retreatCity.to : retreatCity.from) : loser.cityId;
  const defeated = { ...loser, cityId: retreatTo, strength: clamp(Math.floor(loser.strength * 0.55)), morale: clamp(loser.morale - 20), supply: clamp(loser.supply - 15) };
  const armies = state.armies.map((item) => item.id === winner.id ? survivors : item.id === loser.id ? defeated : item);
  const wars = state.wars.map((war) => (war.a === attacker.factionId && war.b === defender.factionId) || (war.b === attacker.factionId && war.a === defender.factionId) ? { ...war, scoreA: war.scoreA + (attackerWins ? 12 : 0), scoreB: war.scoreB + (attackerWins ? 0 : 12) } : war);
  return { ...state, armies, wars, log: [...state.log, `Battle: ${winner.id} defeated ${loser.id}; retreat to ${retreatTo}.`] };
}

export function applyMvpCommand(state: MvpState, command: MvpCommand): MvpState {
  if (command.type === 'advance-month') return advanceMonth(state);
  if (command.type === 'move-army') {
    const unit = army(state, command.armyId); const move = getLegalMoves(state, unit.id).find((item) => item.to === command.toCityId);
    if (!move) fail('move is not connected, not owned, or illegal for this army type/current war state');
    const cost = move.distance * 4; if (unit.food < cost) fail('army lacks food for movement');
    return { ...state, armies: state.armies.map((item) => item.id === unit.id ? { ...item, cityId: command.toCityId, food: item.food - cost, supply: clamp(item.supply - move.distance * 2, 0, 100) } : item), log: [...state.log, `${unit.id} moved to ${command.toCityId}.`] };
  }
  if (command.type === 'recruit') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('recruitment amount must be a positive integer');
    const capacity = getRecruitmentCapacity(state, target.id);
    if (command.amount > capacity) fail(`recruitment exceeds the city governance capacity of ${capacity}`);
    if (owner.resources.manpower < command.amount || owner.resources.gold < command.amount) fail('insufficient manpower or gold');
    return { ...state, factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, manpower: item.resources.manpower - command.amount, gold: item.resources.gold - command.amount } } : item), armies: [...state.armies, { id: `${owner.id}-army-${state.armies.length}`, factionId: owner.id, cityId: target.id, kind: 'land', strength: command.amount, morale: 60, food: command.amount, supply: 100, siege: 0 }], log: [...state.log, `${owner.name} recruited ${command.amount}.`] };
  }
  if (command.type === 'govern') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('governance amount must be a positive integer');
    if (target.governance + command.amount > 100) fail('governance cannot exceed 100');
    const cost = command.amount * GOVERNANCE_GOLD_COST;
    if (owner.resources.gold < cost) fail(`insufficient gold: governance costs ${cost}`);
    const governed = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, governance: item.governance + command.amount, supply: item.supply + command.amount } : item));
    return { ...governed, factions: governed.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item), log: [...governed.log, `${target.name} governance raised to ${target.governance + command.amount}.`] };
  }
  if (command.type === 'diplomacy') {
    const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
    if (source.id === target.id) fail('cannot negotiate with self');
    if ((source.legitimacy < 50 || target.legitimacy < 60) && command.action === 'alliance') fail('insufficient legitimacy for alliance');
    if (state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('factions are already at war');
    return { ...state, diplomacy: [...state.diplomacy, { from: source.id, to: target.id, kind: command.action }], log: [...state.log, `${source.name} and ${target.name}: ${command.action} accepted.`] };
  }
  if (command.type === 'declare-war') {
    faction(state, command.factionId); faction(state, command.targetFactionId); if (command.factionId === command.targetFactionId) fail('cannot declare war on self');
    return { ...state, wars: [...state.wars, { a: command.factionId, b: command.targetFactionId, scoreA: 0, scoreB: 0 }], log: [...state.log, `War declared: ${command.factionId} vs ${command.targetFactionId}.`] };
  }
  if (command.type === 'external-diplomacy') {
    const source = faction(state, command.factionId);
    const power = state.externalPowers.find((item) => item.id === command.externalId);
    if (!power) fail(`external power "${command.externalId}" does not exist`);
    if (command.action === 'truce') {
      if (source.legitimacy < 60) fail('insufficient legitimacy to negotiate with an external power');
      if (power.pressure >= 80) fail('external pressure is too high for a truce');
      return { ...state, externalPowers: state.externalPowers.map((item) => item.id === power.id ? { ...item, stance: 'truce' } : item), log: [...state.log, `${source.name} secured a truce with ${power.name}.`] };
    }
    if (source.resources.gold < TRIBUTE_GOLD_COST) fail(`insufficient gold: tribute costs ${TRIBUTE_GOLD_COST}`);
    return {
      ...state,
      factions: state.factions.map((item) => item.id === source.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - TRIBUTE_GOLD_COST } } : item),
      externalPowers: state.externalPowers.map((item) => item.id === power.id ? { ...item, pressure: clamp(item.pressure - TRIBUTE_PRESSURE_RELIEF, 0, PRESSURE_MAX), stance: 'truce' } : item),
      log: [...state.log, `${source.name} sent tribute to ${power.name}; pressure eased.`]
    };
  }
  if (command.type === 'battle') return resolveBattle(state, command.attackerArmyId, command.defenderArmyId);
  if (command.type === 'siege') {
    const unit = army(state, command.armyId); const target = city(state, command.cityId);
    if (unit.cityId !== target.id || unit.factionId === target.ownerFactionId) fail('siege requires an enemy city and army at its location');
    const siege = unit.siege + 1;
    if (siege >= target.fort * 2) {
      const captured = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, ownerFactionId: unit.factionId } : item));
      return { ...captured, armies: captured.armies.map((item) => item.id === unit.id ? { ...item, siege: 0, morale: clamp(item.morale - 2) } : item), log: [...captured.log, `${unit.id} captured ${target.name} after a siege.`] };
    }
    return { ...state, armies: state.armies.map((item) => item.id === unit.id ? { ...item, siege, morale: clamp(item.morale - 2) } : item), log: [...state.log, `${unit.id} began siege of ${target.name}.`] };
  }
  const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
  if (!state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('no war to end');
  return { ...state, wars: state.wars.filter((war) => !((war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))), diplomacy: [...state.diplomacy, { from: source.id, to: target.id, kind: 'truce' }], log: [...state.log, `Peace concluded between ${source.name} and ${target.name}.`] };
}

export function serializeMvpState(state: MvpState) { return JSON.stringify(state); }

function requireArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) invalidSave(`${path} must be an array`);
  return value;
}
function requireObject(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalidSave(`${path} must be an object`);
  return value as Record<string, unknown>;
}
function requireId(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0) invalidSave(`${path} must be a non-empty string id`);
  return value;
}
function assertFiniteNumbers(entity: Record<string, unknown>, path: string): void {
  for (const [key, value] of Object.entries(entity)) {
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) invalidSave(`${path}.${key} contains invalid negative or non-finite values`);
    if (value && typeof value === 'object' && !Array.isArray(value)) assertFiniteNumbers(value as Record<string, unknown>, `${path}.${key}`);
  }
}

export function deserializeMvpState(serialized: string): MvpState {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { invalidSave('save is not valid JSON'); }
  const root = requireObject(parsed, 'root');
  if (root.version !== 2) invalidSave('save version is unsupported');
  if (!Number.isInteger(root.seed) || (root.seed as number) < 0) invalidSave('seed must be a non-negative integer');
  if (!Number.isInteger(root.rngState) || (root.rngState as number) < 0) invalidSave('rngState must be a non-negative integer');

  const date = requireObject(root.date, 'date');
  const year = date.year; const month = date.month;
  if (!Number.isInteger(year) || !Number.isInteger(month) || (year as number) < 196 || (month as number) < 1 || (month as number) > 12) invalidSave('date must be 196-01 or later with a month from 1 to 12');

  const factions = requireArray(root.factions, 'factions');
  const cities = requireArray(root.cities, 'cities');
  const armies = requireArray(root.armies, 'armies');
  const persons = requireArray(root.persons, 'persons');
  const wars = requireArray(root.wars, 'wars');
  const diplomacy = requireArray(root.diplomacy, 'diplomacy');
  requireArray(root.events, 'events');
  requireArray(root.log, 'log');
  requireArray(root.provenance, 'provenance');
  requireObject(root.flags, 'flags');
  const externalPowers = requireArray(root.externalPowers, 'externalPowers');
  for (const [index, item] of externalPowers.entries()) {
    const entity = requireObject(item, `externalPowers[${index}]`);
    const id = requireId(entity.id, `externalPowers[${index}].id`);
    if (entity.stance !== 'neutral' && entity.stance !== 'hostile' && entity.stance !== 'truce') invalidSave(`external power "${id}" stance must be neutral, hostile, or truce`);
    assertFiniteNumbers(entity, `external power "${id}"`);
    if (typeof entity.pressure !== 'number' || entity.pressure > 100) invalidSave(`external power "${id}" pressure must be between 0 and 100`);
  }
  const map = requireObject(root.map, 'map');
  const mapCities = requireArray(map.cities, 'map.cities');
  const mapRoads = requireArray(map.roads, 'map.roads');
  requireArray(map.rivers, 'map.rivers');

  const factionIds = new Set(factions.map((item, index) => requireId(requireObject(item, `factions[${index}]`).id, `factions[${index}].id`)));
  const cityIds = new Set(cities.map((item, index) => requireId(requireObject(item, `cities[${index}]`).id, `cities[${index}].id`)));

  for (const [index, item] of cities.entries()) {
    const entity = requireObject(item, `cities[${index}]`);
    const id = requireId(entity.id, `cities[${index}].id`);
    const owner = requireId(entity.ownerFactionId, `cities[${index}].ownerFactionId`);
    if (!factionIds.has(owner)) invalidSave(`city "${id}" references unknown faction "${owner}"`);
    if (!Number.isInteger(entity.governance) || (entity.governance as number) < 0 || (entity.governance as number) > 100) invalidSave(`city "${id}" governance must be an integer from 0 to 100`);
    assertFiniteNumbers(entity, `city "${id}"`);
  }
  for (const [index, item] of mapCities.entries()) {
    const entity = requireObject(item, `map.cities[${index}]`);
    if (!cityIds.has(requireId(entity.id, `map.cities[${index}].id`))) invalidSave(`map city "${String(entity.id)}" is missing from cities`);
  }
  for (const [index, item] of mapRoads.entries()) {
    const entity = requireObject(item, `map.roads[${index}]`);
    const id = requireId(entity.id, `map.roads[${index}].id`);
    const from = requireId(entity.from, `map.roads[${index}].from`);
    const to = requireId(entity.to, `map.roads[${index}].to`);
    if (!cityIds.has(from)) invalidSave(`road "${id}" references unknown city "${from}"`);
    if (!cityIds.has(to)) invalidSave(`road "${id}" references unknown city "${to}"`);
    if (entity.terrain !== 'land' && entity.terrain !== 'water') invalidSave(`road "${id}" must use land or water terrain`);
    if (!Number.isFinite(entity.distance) || (entity.distance as number) <= 0) invalidSave(`road "${id}" distance must be a positive number`);
  }
  for (const [index, item] of factions.entries()) {
    const entity = requireObject(item, `factions[${index}]`);
    const id = requireId(entity.id, `factions[${index}].id`);
    const resources = requireObject(entity.resources, `faction "${id}".resources`);
    for (const key of ['gold', 'food', 'manpower'] as const) {
      const value = resources[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) invalidSave(`faction "${id}".${key} contains invalid negative or non-finite values`);
    }
    if (typeof entity.legitimacy !== 'number' || !Number.isFinite(entity.legitimacy) || entity.legitimacy < 0) invalidSave(`faction "${id}".legitimacy contains invalid negative or non-finite values`);
    assertFiniteNumbers(entity, `faction "${id}"`);
  }
  for (const [index, item] of armies.entries()) {
    const entity = requireObject(item, `armies[${index}]`);
    const id = requireId(entity.id, `armies[${index}].id`);
    const factionId = requireId(entity.factionId, `armies[${index}].factionId`);
    const cityId = requireId(entity.cityId, `armies[${index}].cityId`);
    if (!factionIds.has(factionId)) invalidSave(`army "${id}" references unknown faction "${factionId}"`);
    if (!cityIds.has(cityId)) invalidSave(`army "${id}" references unknown city "${cityId}"`);
    if (entity.kind !== 'land' && entity.kind !== 'navy') invalidSave(`army "${id}" must be land or navy`);
    assertFiniteNumbers(entity, `army "${id}"`);
  }
  for (const [index, item] of persons.entries()) {
    const entity = requireObject(item, `persons[${index}]`);
    const id = requireId(entity.id, `persons[${index}].id`);
    const factionId = requireId(entity.factionId, `persons[${index}].factionId`);
    if (!factionIds.has(factionId)) invalidSave(`person "${id}" references unknown faction "${factionId}"`);
    assertFiniteNumbers(entity, `person "${id}"`);
  }
  for (const [index, item] of wars.entries()) {
    const entity = requireObject(item, `wars[${index}]`);
    for (const key of ['a', 'b'] as const) {
      const value = requireId(entity[key], `wars[${index}].${key}`);
      if (!factionIds.has(value)) invalidSave(`war references unknown faction "${value}"`);
    }
    assertFiniteNumbers(entity, `wars[${index}]`);
  }
  for (const [index, item] of diplomacy.entries()) {
    const entity = requireObject(item, `diplomacy[${index}]`);
    for (const key of ['from', 'to'] as const) {
      const value = requireId(entity[key], `diplomacy[${index}].${key}`);
      if (!factionIds.has(value)) invalidSave(`diplomacy references unknown faction "${value}"`);
    }
    if (entity.kind !== 'alliance' && entity.kind !== 'truce') invalidSave(`diplomacy[${index}].kind must be alliance or truce`);
  }

  return root as unknown as MvpState;
}

export { provenance };

