import { normalizeSeed, nextRandom } from './rng';

export type MvpDate = Readonly<{ year: number; month: number }>;
export type Terrain = 'land' | 'water';
export type City = Readonly<{
  id: string; name: string; state: 'Jingzhou' | 'Yangzhou'; x: number; y: number;
  ownerFactionId: string; fort: number; supply: number; population: number; governance: number; commerce: number; agriculture: number; occupationMonths: number;
}>;
export type Road = Readonly<{ id: string; from: string; to: string; terrain: Terrain; distance: number; pass?: boolean }>;
export type MvpMap = Readonly<{ cities: readonly City[]; roads: readonly Road[]; rivers: readonly string[] }>;
export type Faction = Readonly<{
  id: string; name: string; legitimacy: number; external: boolean;
  resources: Readonly<{ gold: number; food: number; manpower: number }>;
}>;
export type UnitType = 'infantry' | 'cavalry' | 'archer' | 'navy';
export type Army = Readonly<{
  id: string; factionId: string; cityId: string; kind: 'land' | 'navy'; strength: number;
  morale: number; food: number; supply: number; siege: number; unitType: UnitType; training: number;
}>;
export type Person = Readonly<{ id: string; name: string; factionId: string; role: string; loyalty: number; politics: number; leadership: number; intellect: number; might: number; cityId?: string }>;
export type War = Readonly<{ a: string; b: string; scoreA: number; scoreB: number }>;
export type DiplomaticRelation = Readonly<{ from: string; to: string; kind: 'alliance' | 'truce' }>;
export type MvpEvent = Readonly<{ id: string; title: string; choice: 'historical' | 'alternate' }>;
export type ExternalPower = Readonly<{
  id: string; name: string; external: true; pressure: number; stance: 'neutral' | 'hostile' | 'truce';
}>;
export type Relation = Readonly<{ a: string; b: string; value: number }>;
export type MvpCommand =
  | Readonly<{ type: 'advance-month' }>
  | Readonly<{ type: 'move-army'; armyId: string; toCityId: string }>
  | Readonly<{ type: 'move-officer'; factionId: string; officerId: string; toCityId: string }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; amount: number; unitType?: 'infantry' | 'cavalry' | 'archer'; officerId?: string }>
  | Readonly<{ type: 'govern'; factionId: string; cityId: string; amount: number; officerId?: string }>
  | Readonly<{ type: 'develop'; factionId: string; cityId: string; amount: number; officerId?: string }>
  | Readonly<{ type: 'cultivate'; factionId: string; cityId: string; amount: number; officerId?: string }>
  | Readonly<{ type: 'build-fort'; factionId: string; cityId: string }>
  | Readonly<{ type: 'levy'; factionId: string; cityId: string; officerId?: string }>
  | Readonly<{ type: 'train'; factionId: string; armyId: string; amount: number; officerId?: string }>
  | Readonly<{ type: 'resupply'; factionId: string; armyId: string; amount: number }>
  | Readonly<{ type: 'diplomacy'; factionId: string; targetFactionId: string; action: 'alliance' | 'truce' }>
  | Readonly<{ type: 'aid'; factionId: string; targetFactionId: string; resource: 'gold' | 'food'; amount: number }>
  | Readonly<{ type: 'marriage'; factionId: string; targetFactionId: string }>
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
  relations: readonly Relation[];
  provenance: readonly string[];
}>;
export type GameOutcome = 'playing' | 'victory' | 'defeat';

const BASE_GOVERNANCE = 50;
const GOVERNANCE_GOLD_COST = 2;
const DEVELOP_GOLD_COST = 3;
const CULTIVATE_GOLD_COST = 2;
const BUILD_FORT_GOLD_COST = 40;
const FORT_MAX = 5;
const TRAIN_GOLD_COST = 2;
const MARRIAGE_GOLD_COST = 40;
const ALLIANCE_RELATION_MIN = 55;
const RELATION_DEFAULT = 50;
const RELATION_MAX = 100;
const PRESSURE_PER_MONTH = 2;
const PRESSURE_MAX = 100;
const PRESSURE_EVENT_THRESHOLD = 50;
const TRIBUTE_GOLD_COST = 30;
const TRIBUTE_PRESSURE_RELIEF = 20;
const FRONTIER_CITY_ID = 'xinye';
const PLAYER_FACTION_ID = 'liu-biao';
const OCCUPATION_PENALTY_MONTHS = 3;
const OCCUPATION_INCOME_FACTOR = 0.5;

const cityData: readonly Omit<City, 'ownerFactionId' | 'commerce' | 'agriculture' | 'occupationMonths'>[] = [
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
function officerFactor(state: MvpState, factionId: string, officerId: string | undefined, ability: 'politics' | 'leadership' | 'intellect' | 'might'): number {
  if (officerId === undefined) return 1;
  const person = state.persons.find((item) => item.id === officerId);
  if (!person) fail(`officer "${officerId}" does not exist`);
  if (person.factionId !== factionId) fail('officer does not belong to faction');
  return person[ability] / 50;
}
function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) { return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)); }
function oppositeRoad(state: MvpState, from: string, to: string) { return state.map.roads.find((road) => (road.from === from && road.to === to) || (road.from === to && road.to === from)); }
function withCities(state: MvpState, cities: readonly City[]): MvpState { return { ...state, cities, map: { ...state.map, cities } }; }
function relationValue(state: MvpState, a: string, b: string): number {
  const found = state.relations.find((item) => (item.a === a && item.b === b) || (item.a === b && item.b === a));
  return found ? found.value : RELATION_DEFAULT;
}
function withRelation(state: MvpState, a: string, b: string, delta: number, absolute?: number): MvpState {
  const current = relationValue(state, a, b);
  const value = clamp(absolute !== undefined ? absolute : current + delta, 0, RELATION_MAX);
  const others = state.relations.filter((item) => !((item.a === a && item.b === b) || (item.a === b && item.b === a)));
  return { ...state, relations: [...others, { a, b, value }] };
}
export function getFactionStatus(state: MvpState, factionId: string): 'active' | 'eliminated' {
  return state.cities.some((item) => item.ownerFactionId === factionId) ? 'active' : 'eliminated';
}
export function getGameOutcome(state: MvpState, playerFactionId = PLAYER_FACTION_ID): GameOutcome {
  if (getFactionStatus(state, playerFactionId) === 'eliminated') return 'defeat';
  const remaining = new Set(state.cities.map((item) => item.ownerFactionId));
  return remaining.size === 1 && remaining.has(playerFactionId) ? 'victory' : 'playing';
}
function unitCounter(attacker: UnitType, defender: UnitType): number {
  if (attacker === 'navy' || defender === 'navy') return 1;
  const beats: Record<'infantry' | 'cavalry' | 'archer', UnitType> = { cavalry: 'archer', archer: 'infantry', infantry: 'cavalry' };
  if (beats[attacker] === defender) return 1.15;
  if (beats[defender] === attacker) return 0.87;
  return 1;
}

export function getCityIncome(city: City): { gold: number; food: number; manpower: number } {
  const occupationFactor = city.occupationMonths > 0 ? OCCUPATION_INCOME_FACTOR : 1;
  return {
    gold: Math.floor(8 * city.governance / BASE_GOVERNANCE * city.commerce / BASE_GOVERNANCE * occupationFactor),
    food: Math.floor(10 * city.governance / BASE_GOVERNANCE * city.agriculture / BASE_GOVERNANCE * occupationFactor),
    manpower: Math.floor(5 * city.governance / BASE_GOVERNANCE * occupationFactor)
  };
}

export function createMvpState(seed: number): MvpState {
  const normalized = normalizeSeed(seed);
  const factions: Faction[] = [
    ['liu-biao', '刘表', 72], ['yuan-shu', '袁术', 45], ['sun-ce', '孙策', 58], ['liu-yao', '刘繇', 62], ['wang-lang', '王朗', 54]
  ].map(([id, name, legitimacy]) => ({ id: String(id), name: String(name), legitimacy: Number(legitimacy), external: false, resources: { gold: 100, food: 100, manpower: 80 } }));
  const cities = cityData.map((item) => ({ ...item, ownerFactionId: initialOwners[item.id], commerce: BASE_GOVERNANCE, agriculture: BASE_GOVERNANCE, occupationMonths: 0 }));
  const armies: Army[] = [
    { id: 'liu-biao-army', factionId: 'liu-biao', cityId: 'xiangyang', kind: 'land', strength: 100, morale: 80, food: 30, supply: 100, siege: 0, unitType: 'infantry', training: 50 },
    { id: 'yuan-shu-army', factionId: 'yuan-shu', cityId: 'shouchun', kind: 'land', strength: 90, morale: 75, food: 30, supply: 100, siege: 0, unitType: 'infantry', training: 50 },
    { id: 'sun-ce-navy', factionId: 'sun-ce', cityId: 'lujiang', kind: 'navy', strength: 70, morale: 85, food: 25, supply: 100, siege: 0, unitType: 'navy', training: 50 }
  ];
  return { version: 2, seed: normalized, rngState: normalized, date: { year: 196, month: 1 }, map: { cities, roads, rivers: ['汉水', '长江', '淮河'] }, factions, cities, armies, persons: [
    { id: 'liu-biao-person', name: '刘表', factionId: 'liu-biao', role: 'ruler', loyalty: 90, politics: 78, leadership: 55, intellect: 68, might: 60, cityId: 'xiangyang' },
    { id: 'kuai-yue', name: '蒯越', factionId: 'liu-biao', role: 'advisor', loyalty: 80, politics: 88, leadership: 60, intellect: 84, might: 45, cityId: 'xiangyang' },
    { id: 'cai-mao', name: '蔡瑁', factionId: 'liu-biao', role: 'general', loyalty: 76, politics: 68, leadership: 74, intellect: 58, might: 70, cityId: 'xiangyang' },
    { id: 'zhang-yun', name: '张允', factionId: 'liu-biao', role: 'general', loyalty: 74, politics: 52, leadership: 70, intellect: 48, might: 68, cityId: 'xiangyang' },
    { id: 'yi-ji', name: '伊籍', factionId: 'liu-biao', role: 'advisor', loyalty: 84, politics: 82, leadership: 42, intellect: 78, might: 38, cityId: 'xiangyang' },
    { id: 'wang-can', name: '王粲', factionId: 'liu-biao', role: 'advisor', loyalty: 80, politics: 86, leadership: 35, intellect: 91, might: 30, cityId: 'xiangyang' },
    { id: 'sima-hui', name: '司马徽', factionId: 'liu-biao', role: 'advisor', loyalty: 88, politics: 90, leadership: 30, intellect: 94, might: 25, cityId: 'xiangyang' },
    { id: 'ma-liang', name: '马良', factionId: 'liu-biao', role: 'advisor', loyalty: 86, politics: 84, leadership: 38, intellect: 88, might: 32, cityId: 'xiangyang' },
    { id: 'ma-su', name: '马谡', factionId: 'liu-biao', role: 'advisor', loyalty: 72, politics: 70, leadership: 54, intellect: 76, might: 40, cityId: 'xiangyang' },
    { id: 'xiang-lang', name: '向朗', factionId: 'liu-biao', role: 'advisor', loyalty: 82, politics: 76, leadership: 45, intellect: 72, might: 35, cityId: 'xiangyang' },
    { id: 'huang-zhong', name: '黄忠', factionId: 'liu-biao', role: 'general', loyalty: 78, politics: 42, leadership: 88, intellect: 62, might: 93, cityId: 'changsha' },
    { id: 'wen-pin', name: '文聘', factionId: 'liu-biao', role: 'general', loyalty: 82, politics: 55, leadership: 82, intellect: 66, might: 82, cityId: 'jiangxia' },
    { id: 'sun-ce-person', name: '孙策', factionId: 'sun-ce', role: 'ruler', loyalty: 88, politics: 62, leadership: 92, intellect: 66, might: 92, cityId: 'lujiang' },
    { id: 'zhou-yu', name: '周瑜', factionId: 'sun-ce', role: 'advisor', loyalty: 90, politics: 82, leadership: 92, intellect: 96, might: 71, cityId: 'lujiang' },
    { id: 'ji-ling', name: '纪灵', factionId: 'yuan-shu', role: 'general', loyalty: 70, politics: 40, leadership: 80, intellect: 52, might: 85, cityId: 'shouchun' }
  ], wars: [], diplomacy: [], events: [], log: ['196年1月：荆州与扬州场景开始。'], flags: {},
  externalPowers: [{ id: 'cao-cao', name: '曹操', external: true, pressure: 10, stance: 'neutral' }], relations: [], provenance };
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
    persons: [...state.persons, { id: 'liu-bei', name: '刘备', factionId: 'liu-biao', role: 'general', loyalty: 60, politics: 74, leadership: 76, intellect: 74, might: 73, cityId: FRONTIER_CITY_ID }],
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
    persons: [...state.persons.filter((item) => item.id !== 'sun-ce-person'), { id: 'sun-quan-person', name: '孙权', factionId: 'sun-ce', role: 'ruler', loyalty: 85, politics: 82, leadership: 78, intellect: 79, might: 66, cityId: 'lujiang' }],
    factions: state.factions.map((item) => item.id === 'sun-ce' ? { ...item, name: '孙权（江东）', legitimacy: clamp(item.legitimacy - 2) } : item),
    events: [...state.events, { id: 'sun-ce-succession', title: '孙权继位', choice: 'historical' }],
    log: [...state.log, 'Event: 孙策身故，孙权继领江东。']
  };
}

function isAtWar(state: MvpState, a: string, b: string): boolean {
  return state.wars.some((war) => (war.a === a && war.b === b) || (war.a === b && war.b === a));
}

function findAiFrontier(state: MvpState, factionId: string): { fromCityId: string; targetCityId: string; targetFactionId: string } | undefined {
  for (const owned of state.cities.filter((item) => item.ownerFactionId === factionId)) {
    const road = state.map.roads.find((item) => item.from === owned.id || item.to === owned.id);
    if (!road) continue;
    const targetCityId = road.from === owned.id ? road.to : road.from;
    const target = state.cities.find((item) => item.id === targetCityId);
    if (target && target.ownerFactionId !== factionId) return { fromCityId: owned.id, targetCityId, targetFactionId: target.ownerFactionId };
  }
  return undefined;
}

function runAiEconomy(state: MvpState, factionId: string): MvpState {
  const owned = state.cities.filter((item) => item.ownerFactionId === factionId);
  const owner = faction(state, factionId);
  const priority = owned.find((item) => item.governance < 70) ?? owned.find((item) => item.commerce < 70) ?? owned.find((item) => item.agriculture < 70);
  let next = state;
  if (priority && owner.resources.gold >= 10) {
    if (priority.governance < 70) next = applyMvpCommand(next, { type: 'govern', factionId, cityId: priority.id, amount: 5 });
    else if (priority.commerce < 70) next = applyMvpCommand(next, { type: 'develop', factionId, cityId: priority.id, amount: 5 });
    else if (priority.agriculture < 70) next = applyMvpCommand(next, { type: 'cultivate', factionId, cityId: priority.id, amount: 5 });
  }
  const armyNeedingFood = next.armies.find((item) => item.factionId === factionId && item.food < 10);
  if (armyNeedingFood && faction(next, factionId).resources.food >= 10) {
    const location = next.cities.find((item) => item.id === armyNeedingFood.cityId);
    if (location?.ownerFactionId === factionId) next = applyMvpCommand(next, { type: 'resupply', factionId, armyId: armyNeedingFood.id, amount: 10 });
  }
  return next;
}

function runAiDiplomacy(state: MvpState, factionId: string): MvpState {
  const target = state.factions.find((item) => item.id !== factionId && !item.external && !isAtWar(state, factionId, item.id)
    && !state.diplomacy.some((relation) => (relation.from === factionId && relation.to === item.id) || (relation.from === item.id && relation.to === factionId)));
  if (!target) return state;
  return applyMvpCommand(state, { type: 'diplomacy', factionId, targetFactionId: target.id, action: 'truce' });
}

function runAiTurns(state: MvpState): MvpState {
  let next = state;
  for (const computer of next.factions.filter((item) => item.id !== PLAYER_FACTION_ID && !item.external)) {
    next = runAiEconomy(next, computer.id);
    next = runAiDiplomacy(next, computer.id);
    const frontier = findAiFrontier(next, computer.id);
    if (!frontier) continue;
    let attacker = next.armies.find((item) => item.factionId === computer.id && item.cityId === frontier.fromCityId);
    if (!attacker && !next.armies.some((item) => item.factionId === computer.id)) {
      const capacity = getRecruitmentCapacity(next, frontier.fromCityId);
      const owner = faction(next, computer.id);
      if (capacity >= 8 && owner.resources.gold >= 8 && owner.resources.manpower >= 8) {
        next = applyMvpCommand(next, { type: 'recruit', factionId: computer.id, cityId: frontier.fromCityId, amount: 8 });
        attacker = next.armies.find((item) => item.factionId === computer.id && item.cityId === frontier.fromCityId);
      }
    }
    if (!isAtWar(next, computer.id, frontier.targetFactionId)) {
      next = applyMvpCommand(next, { type: 'declare-war', factionId: computer.id, targetFactionId: frontier.targetFactionId });
    }
    if (!attacker) continue;
    const defender = next.armies.find((item) => item.factionId === frontier.targetFactionId && item.cityId === frontier.targetCityId);
    if (defender) {
      next = resolveBattle(next, attacker.id, defender.id);
      continue;
    }
    const move = getLegalMoves(next, attacker.id).find((item) => item.to === frontier.targetCityId);
    if (!move) continue;
    next = applyMvpCommand(next, { type: 'move-army', armyId: attacker.id, toCityId: frontier.targetCityId });
    next = applyMvpCommand(next, { type: 'siege', armyId: attacker.id, cityId: frontier.targetCityId });
  }
  return next;
}

function advanceMonth(state: MvpState): MvpState {
  const month = state.date.month === 12 ? 1 : state.date.month + 1;
  const date = { year: state.date.year + (month === 1 ? 1 : 0), month };
  let next: MvpState = { ...state, date, rngState: nextRandom(state.rngState).state };
  const factions = next.factions.map((item) => {
    const owned = next.cities.filter((candidate) => candidate.ownerFactionId === item.id);
    const income = owned.reduce((total, candidate) => {
      const cityIncome = getCityIncome(candidate);
      return { gold: total.gold + cityIncome.gold, food: total.food + cityIncome.food, manpower: total.manpower + cityIncome.manpower };
    }, { gold: 0, food: 0, manpower: 0 });
    const gold = income.gold;
    const food = income.food;
    const manpower = income.manpower;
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
  const recoveredCities = next.cities.map((item) => item.occupationMonths > 0 ? { ...item, occupationMonths: item.occupationMonths - 1 } : item);
  next = { ...next, factions, armies, externalPowers, cities: recoveredCities, map: { ...next.map, cities: recoveredCities } };
  next = applyExternalPressure(next);
  next = applyLiuBeiTransition(next);
  next = applySunCeSuccession(next);
  next = runAiTurns(next);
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
  const attackPower = attacker.strength * attacker.morale * (attacker.supply / 100) * (attacker.training / 50) * unitCounter(attacker.unitType, defender.unitType);
  const defensePower = defender.strength * defender.morale * (defender.supply / 100) * (defender.training / 50) * 1.1;
  const attackerWins = attackPower >= defensePower;
  const winner = attackerWins ? attacker : defender; const loser = attackerWins ? defender : attacker;
  const survivors = { ...winner, strength: clamp(winner.strength - Math.ceil(loser.strength * 0.15)), morale: clamp(winner.morale + 4) };
  const retreatRoad = state.map.roads.find((item) => {
    if (item.from !== loser.cityId && item.to !== loser.cityId) return false;
    const dest = item.from === loser.cityId ? item.to : item.from;
    if (dest === winner.cityId) return false;
    if (loser.kind === 'land' && item.terrain === 'water') return false;
    if (loser.kind === 'navy' && item.terrain === 'land') return false;
    return true;
  });
  const retreatTo = retreatRoad ? (retreatRoad.from === loser.cityId ? retreatRoad.to : retreatRoad.from) : loser.cityId;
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
  if (command.type === 'move-officer') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.toCityId);
    const person = state.persons.find((item) => item.id === command.officerId);
    if (!person) fail(`officer "${command.officerId}" does not exist`);
    if (person.factionId !== owner.id) fail('officer does not belong to faction');
    if (person.cityId === undefined) fail('officer has no current city');
    if (target.ownerFactionId !== owner.id) fail('officer destination is not owned by faction');
    if (person.cityId === target.id) fail('officer is already in the destination city');
    return { ...state, persons: state.persons.map((item) => item.id === person.id ? { ...item, cityId: target.id } : item), log: [...state.log, `${person.name} 调任至${target.name}。`] };
  }
  if (command.type === 'recruit') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('recruitment amount must be a positive integer');
    const unitType = command.unitType ?? 'infantry';
    if (unitType !== 'infantry' && unitType !== 'cavalry' && unitType !== 'archer') fail('recruit unit type must be infantry, cavalry, or archer');
    const morale = clamp(60 + Math.floor((officerFactor(state, owner.id, command.officerId, 'politics') - 1) * 10), 0, 100);
    const capacity = getRecruitmentCapacity(state, target.id);
    if (command.amount > capacity) fail(`recruitment exceeds the city governance capacity of ${capacity}`);
    if (owner.resources.manpower < command.amount || owner.resources.gold < command.amount) fail('insufficient manpower or gold');
    return { ...state, factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, manpower: item.resources.manpower - command.amount, gold: item.resources.gold - command.amount } } : item), armies: [...state.armies, { id: `${owner.id}-army-${state.armies.length}`, factionId: owner.id, cityId: target.id, kind: 'land', strength: command.amount, morale, food: command.amount, supply: 100, siege: 0, unitType, training: 50 }], log: [...state.log, `${owner.name} recruited ${command.amount}.`] };
  }
  if (command.type === 'govern') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('governance amount must be a positive integer');
    const gain = Math.max(1, Math.floor(command.amount * officerFactor(state, owner.id, command.officerId, 'politics')));
    if (target.governance + gain > 100) fail('governance cannot exceed 100');
    const cost = command.amount * GOVERNANCE_GOLD_COST;
    if (owner.resources.gold < cost) fail(`insufficient gold: governance costs ${cost}`);
    const governed = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, governance: item.governance + gain, supply: item.supply + gain, occupationMonths: Math.max(0, item.occupationMonths - gain) } : item));
    return { ...governed, factions: governed.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item), log: [...governed.log, `${target.name} governance raised to ${target.governance + gain}.`] };
  }
  if (command.type === 'develop') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('develop amount must be a positive integer');
    const gain = Math.max(1, Math.floor(command.amount * officerFactor(state, owner.id, command.officerId, 'politics')));
    if (target.commerce + gain > 100) fail('commerce cannot exceed 100');
    const cost = command.amount * DEVELOP_GOLD_COST;
    if (owner.resources.gold < cost) fail(`insufficient gold: develop costs ${cost}`);
    const developed = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, commerce: item.commerce + gain } : item));
    return { ...developed, factions: developed.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item), log: [...developed.log, `${target.name} 商业提升至 ${target.commerce + gain}。`] };
  }
  if (command.type === 'cultivate') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('cultivate amount must be a positive integer');
    const gain = Math.max(1, Math.floor(command.amount * officerFactor(state, owner.id, command.officerId, 'politics')));
    if (target.agriculture + gain > 100) fail('agriculture cannot exceed 100');
    const cost = command.amount * CULTIVATE_GOLD_COST;
    if (owner.resources.gold < cost) fail(`insufficient gold: cultivate costs ${cost}`);
    const cultivated = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, agriculture: item.agriculture + gain } : item));
    return { ...cultivated, factions: cultivated.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item), log: [...cultivated.log, `${target.name} 农业提升至 ${target.agriculture + gain}。`] };
  }
  if (command.type === 'build-fort') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (target.fort >= FORT_MAX) fail(`fort cannot exceed ${FORT_MAX}`);
    const cost = (target.fort + 1) * BUILD_FORT_GOLD_COST;
    if (owner.resources.gold < cost) fail(`insufficient gold: fort costs ${cost}`);
    const built = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, fort: item.fort + 1 } : item));
    return { ...built, factions: built.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item), log: [...built.log, `${target.name} 城防提升至 ${target.fort + 1}。`] };
  }
  if (command.type === 'levy') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId);
    if (target.ownerFactionId !== owner.id) fail('city is not owned by faction');
    if (target.population <= 0) fail('city has no population to levy');
    const gain = Math.max(1, Math.floor(target.population / 2 * officerFactor(state, owner.id, command.officerId, 'politics')));
    const loss = Math.floor(target.population / 10);
    const levied = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, population: clamp(item.population - loss) } : item));
    return { ...levied, factions: levied.factions.map((item) => item.id === owner.id ? { ...item, legitimacy: clamp(item.legitimacy - 1), resources: { ...item.resources, gold: item.resources.gold + gain } } : item), log: [...levied.log, `${target.name} 征税获得 ${gain} 黄金，民心受损。`] };
  }
  if (command.type === 'train') {
    const owner = faction(state, command.factionId); const unit = army(state, command.armyId);
    if (unit.factionId !== owner.id) fail('army is not owned by faction');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('train amount must be a positive integer');
    const gain = Math.max(1, Math.floor(command.amount * officerFactor(state, owner.id, command.officerId, 'leadership')));
    if (unit.training + gain > 100) fail('training cannot exceed 100');
    const goldCost = command.amount * TRAIN_GOLD_COST; const foodCost = command.amount;
    if (owner.resources.gold < goldCost || owner.resources.food < foodCost) fail('insufficient gold or food to train');
    return { ...state, factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - goldCost, food: item.resources.food - foodCost } } : item), armies: state.armies.map((item) => item.id === unit.id ? { ...item, training: item.training + gain, morale: clamp(item.morale + Math.floor(gain / 2), 0, 100) } : item), log: [...state.log, `${unit.id} 训练提升至 ${unit.training + gain}。`] };
  }
  if (command.type === 'resupply') {
    const owner = faction(state, command.factionId); const unit = army(state, command.armyId);
    if (unit.factionId !== owner.id) fail('army is not owned by faction');
    const location = city(state, unit.cityId);
    if (location.ownerFactionId !== owner.id) fail('resupply requires the army to be in a friendly city');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('resupply amount must be a positive integer');
    if (owner.resources.food < command.amount) fail('insufficient food to resupply');
    return { ...state, factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.amount } } : item), armies: state.armies.map((item) => item.id === unit.id ? { ...item, food: item.food + command.amount } : item), log: [...state.log, `${unit.id} 补给粮草 ${command.amount}。`] };
  }
  if (command.type === 'diplomacy') {
    const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
    if (source.id === target.id) fail('cannot negotiate with self');
    if ((source.legitimacy < 50 || target.legitimacy < 60) && command.action === 'alliance') fail('insufficient legitimacy for alliance');
    if (command.action === 'alliance' && relationValue(state, source.id, target.id) < ALLIANCE_RELATION_MIN) fail('insufficient relations for alliance');
    if (state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('factions are already at war');
    if (state.diplomacy.some((relation) => relation.kind === command.action && ((relation.from === source.id && relation.to === target.id) || (relation.from === target.id && relation.to === source.id)))) fail(`${command.action} already exists between these factions`);
    const accepted = { ...state, diplomacy: [...state.diplomacy, { from: source.id, to: target.id, kind: command.action }], log: [...state.log, `${source.name} and ${target.name}: ${command.action} accepted.`] };
    return withRelation(accepted, source.id, target.id, command.action === 'alliance' ? 10 : 5);
  }
  if (command.type === 'aid') {
    const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
    if (source.id === target.id) fail('cannot aid self');
    if (target.external) fail('cannot aid an external power');
    if (command.resource !== 'gold' && command.resource !== 'food') fail('aid resource must be gold or food');
    if (!Number.isInteger(command.amount) || command.amount <= 0) fail('aid amount must be a positive integer');
    if (source.resources[command.resource] < command.amount) fail(`insufficient ${command.resource} to aid`);
    const factions = state.factions.map((item) => {
      if (item.id === source.id) return { ...item, resources: { ...item.resources, [command.resource]: item.resources[command.resource] - command.amount } };
      if (item.id === target.id) return { ...item, resources: { ...item.resources, [command.resource]: item.resources[command.resource] + command.amount } };
      return item;
    });
    const gained = Math.max(1, Math.floor(command.amount / 10));
    return withRelation({ ...state, factions, log: [...state.log, `${source.name} 援助 ${target.name} ${command.amount} ${command.resource === 'gold' ? '黄金' : '粮草'}。`] }, source.id, target.id, gained);
  }
  if (command.type === 'marriage') {
    const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
    if (source.id === target.id) fail('cannot marry self');
    if (target.external) fail('cannot arrange marriage with an external power');
    if (state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('cannot arrange marriage while at war');
    const flagKey = ['marriage', source.id, target.id].sort().join('-');
    if (state.flags[flagKey]) fail('a marriage alliance already exists between these factions');
    if (source.resources.gold < MARRIAGE_GOLD_COST) fail(`insufficient gold: marriage costs ${MARRIAGE_GOLD_COST}`);
    const married = { ...state, factions: state.factions.map((item) => item.id === source.id ? { ...item, resources: { ...item.resources, gold: item.resources.gold - MARRIAGE_GOLD_COST } } : item), flags: { ...state.flags, [flagKey]: true }, log: [...state.log, `${source.name} 与 ${target.name} 联姻，关系大幅改善。`] };
    return withRelation(married, source.id, target.id, 20);
  }
  if (command.type === 'declare-war') {
    const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId); if (source.id === target.id) fail('cannot declare war on self');
    if (state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('factions are already at war');
    const diplomacy = state.diplomacy.filter((relation) => !((relation.from === source.id && relation.to === target.id) || (relation.from === target.id && relation.to === source.id)));
    const declared = { ...state, wars: [...state.wars, { a: source.id, b: target.id, scoreA: 0, scoreB: 0 }], diplomacy, log: [...state.log, `War declared: ${source.id} vs ${target.id}.`] };
    return withRelation(declared, source.id, target.id, 0, 10);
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
      const captured = withCities(state, state.cities.map((item) => item.id === target.id ? { ...item, ownerFactionId: unit.factionId, occupationMonths: OCCUPATION_PENALTY_MONTHS, governance: Math.min(item.governance, 30) } : item));
      const wars = captured.wars.map((war) => {
        if (war.a === unit.factionId && war.b === target.ownerFactionId) return { ...war, scoreA: war.scoreA + 25 };
        if (war.b === unit.factionId && war.a === target.ownerFactionId) return { ...war, scoreB: war.scoreB + 25 };
        return war;
      });
      return { ...captured, wars, armies: captured.armies.map((item) => item.id === unit.id ? { ...item, siege: 0, morale: clamp(item.morale - 2) } : item), log: [...captured.log, `${unit.id} captured ${target.name} after a siege.`] };
    }
    return { ...state, armies: state.armies.map((item) => item.id === unit.id ? { ...item, siege, morale: clamp(item.morale - 2) } : item), log: [...state.log, `${unit.id} began siege of ${target.name}.`] };
  }
  const source = faction(state, command.factionId); const target = faction(state, command.targetFactionId);
  if (!state.wars.some((war) => (war.a === source.id && war.b === target.id) || (war.b === source.id && war.a === target.id))) fail('no war to end');
  const war = state.wars.find((item) => (item.a === source.id && item.b === target.id) || (item.b === source.id && item.a === target.id))!;
  const sourceScore = war.a === source.id ? war.scoreA : war.scoreB;
  const targetScore = war.a === source.id ? war.scoreB : war.scoreA;
  const reparations = Math.min(target.resources.gold, Math.max(0, Math.floor((sourceScore - targetScore) / 2)));
  const concluded = {
    ...state,
    wars: state.wars.filter((item) => item !== war),
    diplomacy: [...state.diplomacy, { from: source.id, to: target.id, kind: 'truce' as const }],
    factions: state.factions.map((item) => item.id === source.id
      ? { ...item, resources: { ...item.resources, gold: item.resources.gold + reparations } }
      : item.id === target.id
        ? { ...item, resources: { ...item.resources, gold: item.resources.gold - reparations } }
        : item),
    log: [...state.log, `Peace concluded between ${source.name} and ${target.name}.${reparations > 0 ? ` ${target.name} paid ${reparations} gold in reparations.` : ''}`]
  };
  return withRelation(concluded, source.id, target.id, 10);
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
  const relations = requireArray(root.relations, 'relations');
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
    if (entity.occupationMonths !== undefined && (!Number.isInteger(entity.occupationMonths) || (entity.occupationMonths as number) < 0)) invalidSave(`city "${id}" occupationMonths must be a non-negative integer`);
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
    if (entity.unitType !== 'infantry' && entity.unitType !== 'cavalry' && entity.unitType !== 'archer' && entity.unitType !== 'navy') invalidSave(`army "${id}" unit type must be infantry, cavalry, archer, or navy`);
    assertFiniteNumbers(entity, `army "${id}"`);
  }
  for (const [index, item] of persons.entries()) {
    const entity = requireObject(item, `persons[${index}]`);
    const id = requireId(entity.id, `persons[${index}].id`);
    const factionId = requireId(entity.factionId, `persons[${index}].factionId`);
    if (!factionIds.has(factionId)) invalidSave(`person "${id}" references unknown faction "${factionId}"`);
    if (entity.cityId !== undefined && !cityIds.has(requireId(entity.cityId, `persons[${index}].cityId`))) invalidSave(`person "${id}" references unknown city "${String(entity.cityId)}"`);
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
  for (const [index, item] of relations.entries()) {
    const entity = requireObject(item, `relations[${index}]`);
    for (const key of ['a', 'b'] as const) {
      const value = requireId(entity[key], `relations[${index}].${key}`);
      if (!factionIds.has(value)) invalidSave(`relations references unknown faction "${value}"`);
    }
    if (typeof entity.value !== 'number' || !Number.isFinite(entity.value) || entity.value < 0 || entity.value > 100) invalidSave(`relations[${index}].value must be between 0 and 100`);
  }

  const normalizedCities = (cities as Record<string, unknown>[]).map((item) => ({ ...item, occupationMonths: typeof item.occupationMonths === 'number' ? item.occupationMonths : 0 })) as unknown as readonly City[];
  const normalizedMapCities = (mapCities as Record<string, unknown>[]).map((item): City => {
    const source = normalizedCities.find((cityItem) => cityItem.id === item.id);
    return { ...item, occupationMonths: source?.occupationMonths ?? 0 } as unknown as City;
  });
  return { ...(root as unknown as MvpState), cities: normalizedCities, map: { ...(root.map as unknown as MvpMap), cities: normalizedMapCities } };
}

export { provenance };

