import { normalizeSeed, nextRandom } from './rng';

export type Liubiao196Date = Readonly<{ year: number; month: number; day: number }>;
export type Liubiao196Region = 'Jingzhou' | 'Yuzhou' | 'Yanzhou' | 'Jizhou';
export type Liubiao196Office = 'none' | 'administrator';
export type Liubiao196City = Readonly<{
  id: string; name: string; region: Liubiao196Region; ownerFactionId: string;
  x: number; y: number; population: number; land: number; fort: number;
  mobilizedPopulationPercent: number; movableGarrison: number; fixedGarrison: number;
}>;
export type Liubiao196Faction = Readonly<{
  id: string; name: string; doctrine: 'wangdao' | 'badao' | 'wodao' | 'local';
  resources: Readonly<{ gold: number; food: number }>;
}>;
export type Liubiao196Person = Readonly<{
  id: string; name: string; factionId: string; cityId: string; office: Liubiao196Office;
  leadership: number; might: number; intellect: number; politics: number; charisma: number; loyalty: number;
}>;
export type Liubiao196Army = Readonly<{
  id: string; factionId: string; cityId: string; commanderId: string;
  infantry: number; cavalry: number; navy: number; food: number; morale: number;
}>;
export type Liubiao196Campaign = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string;
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
}>;
export type Liubiao196Proposal = Readonly<{
  id: string; fromFactionId: string; toFactionId: string; action: 'alliance' | 'peace' | 'marriage'; daysRemaining: number;
  createdDate: Liubiao196Date; expiresDate: Liubiao196Date; status: 'pending' | 'withdrawn' | 'expired';
}>;
export type Liubiao196Notification = Readonly<{
  id: string; kind: 'battle-complete' | 'diplomacy' | 'event'; title: string; pause: boolean;
}>;
export type Liubiao196State = Readonly<{
  version: 4; seed: number; rngState: number; date: Liubiao196Date;
  court: Readonly<{ capital: 'changan'; rank: number }>;
  factions: readonly Liubiao196Faction[]; cities: readonly Liubiao196City[];
  persons: readonly Liubiao196Person[]; armies: readonly Liubiao196Army[]; campaigns: readonly Liubiao196Campaign[];
  proposals: readonly Liubiao196Proposal[]; notifications: readonly Liubiao196Notification[];
  log: readonly string[];
}>;
export type Liubiao196Command =
  | Readonly<{ type: 'advance-day' }>
  | Readonly<{ type: 'appoint'; factionId: string; personId: string; cityId: string; office: 'administrator' }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; infantry: number; cavalry: number; officerId: string }>
  | Readonly<{ type: 'launch-campaign'; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'propose-diplomacy'; fromFactionId: string; toFactionId: string; action: 'alliance' | 'peace' | 'marriage' }>
  | Readonly<{ type: 'withdraw-diplomacy'; proposalId: string }>
  | Readonly<{ type: 'acknowledge-notification'; notificationId: string }>;

const cities: readonly Omit<Liubiao196City, 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison'>[] = [
  ['xiangyang', '襄阳', 'Jingzhou', 'liu-biao', 18, 56, 12000, 8, 70], ['xinye', '新野', 'Jingzhou', 'liu-biao', 24, 44, 7000, 5, 50],
  ['wancheng', '宛城', 'Jingzhou', 'zhang-xiu', 30, 35, 11000, 7, 70], ['jiangling', '江陵', 'Jingzhou', 'liu-biao', 22, 70, 9000, 7, 50],
  ['jiangxia', '江夏', 'Jingzhou', 'liu-biao', 35, 66, 8000, 6, 50], ['changsha', '长沙', 'Jingzhou', 'liu-biao', 29, 86, 8500, 7, 50], ['wuling', '武陵', 'Jingzhou', 'liu-biao', 15, 92, 6000, 5, 50],
].map(([id, name, region, ownerFactionId, x, y, population, land, fort]) => ({ id: String(id), name: String(name), region: region as Liubiao196Region, ownerFactionId: String(ownerFactionId), x: Number(x), y: Number(y), population: Number(population), land: Number(land), fort: Number(fort) }));

const factions: readonly Omit<Liubiao196Faction, 'resources'>[] = [
  ['liu-biao', '刘表', 'wangdao'], ['zhang-xiu', '张绣', 'badao'], ['cao-cao', '曹操', 'badao'], ['yuan-shao', '袁绍', 'badao'],
  ['he-yi', '何仪', 'badao'], ['huang-shao', '黄邵', 'badao'], ['liu-pi', '刘辟', 'badao'], ['he-man', '何曼', 'badao'],
  ['local-xuchang', '许县地方势力', 'local'], ['local-ruyang', '汝阳地方势力', 'local'], ['local-chen', '陈县地方势力', 'local']
].map(([id, name, doctrine]) => ({ id, name, doctrine: doctrine as Liubiao196Faction['doctrine'] }));

export const liubiao196Roads = [
  ['xiangyang', 'xinye', 1], ['xiangyang', 'wancheng', 3], ['xiangyang', 'jiangling', 2], ['xiangyang', 'jiangxia', 2], ['jiangling', 'changsha', 2], ['changsha', 'wuling', 2],
] as const;

const persons: readonly Liubiao196Person[] = [
  ['liu-biao', '刘表', 'liu-biao', 'xiangyang', 65, 55, 75, 80, 78, 85], ['cai-mao', '蔡瑁', 'liu-biao', 'xiangyang', 72, 70, 60, 65, 65, 72],
  ['kuai-yue', '蒯越', 'liu-biao', 'xiangyang', 55, 40, 88, 80, 75, 84], ['huang-zu', '黄祖', 'liu-biao', 'jiangxia', 68, 72, 52, 54, 50, 70], ['wen-pin', '文聘', 'liu-biao', 'jiangxia', 80, 78, 68, 60, 55, 82],
  ['zhang-xiu', '张绣', 'zhang-xiu', 'wancheng', 78, 82, 68, 52, 58, 85], ['jia-xu', '贾诩', 'zhang-xiu', 'wancheng', 62, 48, 96, 82, 72, 80], ['hu-che-er', '胡车儿', 'zhang-xiu', 'wancheng', 72, 86, 42, 30, 40, 76]
].map(([id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty]) => ({ id: String(id), name: String(name), factionId: String(factionId), cityId: String(cityId), office: 'none' as const, leadership: Number(leadership), might: Number(might), intellect: Number(intellect), politics: Number(politics), charisma: Number(charisma), loyalty: Number(loyalty) }));

function fail(message: string): never { throw new Error(`Liubiao 196 command failed: ${message}`); }
function faction(state: Liubiao196State, id: string) { const found = state.factions.find((item) => item.id === id); if (!found) fail(`faction "${id}" does not exist`); return found; }
function city(state: Liubiao196State, id: string) { const found = state.cities.find((item) => item.id === id); if (!found) fail(`city "${id}" does not exist`); return found; }
function person(state: Liubiao196State, id: string) { const found = state.persons.find((item) => item.id === id); if (!found) fail(`person "${id}" does not exist`); return found; }
function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) { return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)); }
function daysInMonth(year: number, month: number) { return month === 2 ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31; }
function addDays(date: Liubiao196Date, amount: number): Liubiao196Date {
  let year = date.year;
  let month = date.month;
  let day = date.day;
  for (let elapsed = 0; elapsed < amount; elapsed += 1) {
    day += 1;
    if (day > daysInMonth(year, month)) {
      day = 1;
      month += 1;
      if (month > 12) { month = 1; year += 1; }
    }
  }
  return { year, month, day };
}

export function getLiubiao196CityYields(city: Pick<Liubiao196City, 'population' | 'land'>) {
  return { gold: Math.floor(city.population / 1000) + city.land, food: Math.floor(city.population / 1000) };
}

export function createLiubiao196State(seed: number): Liubiao196State {
  const normalized = normalizeSeed(seed);
  return {
    version: 4, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, court: { capital: 'changan', rank: 1 },
    factions: factions.map((item) => ({ ...item, resources: item.id === 'liu-biao' ? { gold: 1200, food: 2400 } : { gold: 1000, food: 1500 } })),
    cities: cities.map((item) => ({ ...item, mobilizedPopulationPercent: 0, movableGarrison: 0, fixedGarrison: item.population > 10000 ? 1000 : 500 })),
    persons, armies: [], campaigns: [], proposals: [], notifications: [], log: ['196年1月1日：刘表势力开始经营。']
  };
}

function resolveCampaigns(state: Liubiao196State): Liubiao196State {
  const resolved = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  if (resolved.length === 0) return state;
  let next = { ...state, campaigns: state.campaigns.filter((campaign) => campaign.remainingDays > 0) };
  for (const campaign of resolved) {
    const target = city(next, campaign.targetCityId);
    const commander = person(next, campaign.commanderId);
    const troops = campaign.infantry + campaign.cavalry + campaign.navy;
    const attack = Math.floor(troops * (1 + commander.leadership / 100));
    const defense = target.fixedGarrison + target.movableGarrison + Math.floor(target.fixedGarrison * target.fort / 100);
    const won = attack >= defense;
    const cities = next.cities.map((item) => {
      if (won && item.id === target.id) return { ...item, ownerFactionId: campaign.factionId, movableGarrison: troops };
      if (!won && item.id === campaign.fromCityId) return { ...item, movableGarrison: item.movableGarrison + troops };
      return item;
    });
    const title = won ? `${target.name}已被${faction(next, campaign.factionId).name}攻占。` : `${target.name}守军击退了进攻。`;
    next = { ...next, cities, notifications: [...next.notifications, { id: `battle-${campaign.id}`, kind: 'battle-complete', title, pause: true }], log: [...next.log, title] };
  }
  return next;
}

function advanceDay(state: Liubiao196State): Liubiao196State {
  const lastDay = daysInMonth(state.date.year, state.date.month);
  const newMonth = state.date.day === lastDay ? state.date.month === 12 ? 1 : state.date.month + 1 : state.date.month;
  const date = {
    year: state.date.year + (state.date.day === lastDay && state.date.month === 12 ? 1 : 0),
    month: newMonth,
    day: state.date.day === lastDay ? 1 : state.date.day + 1
  };
  let next: Liubiao196State = {
    ...state,
    date,
    rngState: nextRandom(state.rngState).state,
    campaigns: state.campaigns.map((campaign) => ({ ...campaign, remainingDays: campaign.remainingDays - 1 })),
    proposals: state.proposals.map((proposal) => proposal.status === 'pending' ? { ...proposal, daysRemaining: proposal.daysRemaining - 1 } : proposal)
  };
  next = resolveCampaigns(next);
  const expired = next.proposals.filter((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0);
  if (expired.length > 0) next = {
    ...next,
    proposals: next.proposals.map((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0 ? { ...proposal, daysRemaining: 0, status: 'expired' } : proposal),
    log: [...next.log, ...expired.map((proposal) => `外交提议${proposal.id}已过期。`)]
  };
  if (date.day !== 1) return next;
  const updatedFactions = next.factions.map((current) => {
    const yields = next.cities.filter((item) => item.ownerFactionId === current.id).reduce((total, item) => {
      const cityYields = getLiubiao196CityYields(item);
      return { gold: total.gold + cityYields.gold, food: total.food + cityYields.food };
    }, { gold: 0, food: 0 });
    return { ...current, resources: { gold: current.resources.gold + yields.gold, food: current.resources.food + yields.food } };
  });
  return { ...next, factions: updatedFactions, log: [...next.log, `${date.year}年${date.month}月：月税收已结算。`] };
}

export function applyLiubiao196Command(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  if (command.type === 'advance-day') return advanceDay(state);
  if (command.type === 'appoint') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId); const official = person(state, command.personId);
    if (official.factionId !== owner.id || target.ownerFactionId !== owner.id) fail('appointment requires a friendly person and city');
    return { ...state, persons: state.persons.map((item) => item.id === official.id ? { ...item, cityId: target.id, office: command.office } : item), log: [...state.log, `${official.name}任${target.name}太守。`] };
  }
  if (command.type === 'launch-campaign') {
    const owner = faction(state, command.factionId); const source = city(state, command.fromCityId); const target = city(state, command.targetCityId);
    const commander = person(state, command.commanderId); const deputy = person(state, command.deputyId);
    const road = liubiao196Roads.find(([from, to]) => (from === source.id && to === target.id) || (to === source.id && from === target.id));
    const troops = command.infantry + command.cavalry + command.navy;
    if (!road || source.ownerFactionId !== owner.id || target.ownerFactionId === owner.id) fail('campaign requires an adjacent enemy city');
    if (commander.factionId !== owner.id || deputy.factionId !== owner.id || ![command.infantry, command.cavalry, command.navy, command.food].every(Number.isInteger) || command.infantry < 0 || command.cavalry < 0 || command.navy < 0 || command.food < 0 || troops <= 0 || source.movableGarrison < troops || command.food < troops || owner.resources.food < command.food) fail('campaign composition is invalid');
    const campaign: Liubiao196Campaign = { id: `campaign-${state.log.length}`, factionId: owner.id, fromCityId: source.id, targetCityId: target.id, commanderId: commander.id, deputyId: deputy.id, infantry: command.infantry, cavalry: command.cavalry, navy: command.navy, food: command.food, remainingDays: road[2] };
    return {
      ...state,
      cities: state.cities.map((item) => item.id === source.id ? { ...item, movableGarrison: item.movableGarrison - troops } : item),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.food } } : item),
      campaigns: [...state.campaigns, campaign],
      log: [...state.log, `${commander.name}自${source.name}出征${target.name}。`]
    };
  }
  if (command.type === 'propose-diplomacy') {
    const sender = faction(state, command.fromFactionId); faction(state, command.toFactionId);
    if (sender.id !== 'liu-biao') fail('only the player faction can send diplomacy proposals');
    if (command.fromFactionId === command.toFactionId) fail('cannot propose diplomacy to self');
    if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === sender.id && proposal.toFactionId === command.toFactionId && proposal.action === command.action)) fail('an equivalent diplomacy proposal is already pending');
    const proposal: Liubiao196Proposal = { id: `proposal-${state.log.length}`, fromFactionId: sender.id, toFactionId: command.toFactionId, action: command.action, daysRemaining: 31, createdDate: state.date, expiresDate: addDays(state.date, 31), status: 'pending' };
    const actionName = command.action === 'peace' ? '求和' : command.action === 'alliance' ? '结盟' : '联姻';
    return { ...state, proposals: [...state.proposals, proposal], notifications: [...state.notifications, { id: `diplomacy-${proposal.id}`, kind: 'diplomacy', title: `已向${faction(state, command.toFactionId).name}提出${actionName}请求。`, pause: true }], log: [...state.log, `外交提议：${proposal.id}`] };
  }
  if (command.type === 'withdraw-diplomacy') {
    const proposal = state.proposals.find((item) => item.id === command.proposalId);
    if (!proposal || proposal.status !== 'pending' || proposal.fromFactionId !== 'liu-biao') fail('only a pending player proposal can be withdrawn');
    return { ...state, proposals: state.proposals.map((item) => item.id === proposal.id ? { ...item, status: 'withdrawn' } : item), log: [...state.log, `外交提议${proposal.id}已撤回。`] };
  }
  if (command.type === 'acknowledge-notification') {
    if (!state.notifications.some((notification) => notification.id === command.notificationId)) fail('notification does not exist');
    return { ...state, notifications: state.notifications.filter((notification) => notification.id !== command.notificationId) };
  }
  const owner = faction(state, command.factionId); const target = city(state, command.cityId); const officer = person(state, command.officerId);
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('recruitment requires a friendly city and officer');
  if (!Number.isInteger(command.infantry) || !Number.isInteger(command.cavalry) || command.infantry < 0 || command.cavalry < 0) fail('recruitment numbers must be non-negative integers');
  const recruits = command.infantry + command.cavalry;
  if (recruits <= 0) fail('recruitment must include soldiers');
  const percentage = recruits / target.population * 100;
  if (target.mobilizedPopulationPercent + percentage > 10) fail('recruitment cannot exceed ten percent of population');
  const goldCost = command.infantry + command.cavalry * 3;
  const foodCost = command.infantry + command.cavalry * 3;
  if (owner.resources.gold < goldCost || owner.resources.food < foodCost) fail('insufficient gold or food');
  const nextCity = { ...target, movableGarrison: target.movableGarrison + recruits, mobilizedPopulationPercent: target.mobilizedPopulationPercent + percentage };
  return {
    ...state,
    cities: state.cities.map((item) => item.id === target.id ? nextCity : item),
    factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { gold: item.resources.gold - goldCost, food: item.resources.food - foodCost } } : item),
    log: [...state.log, `${target.name}征募步军${command.infantry}、马军${command.cavalry}。`]
  };
}

export function serializeLiubiao196State(state: Liubiao196State): string { return JSON.stringify(state); }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isIntegerInRange(value: unknown, minimum: number, maximum: number) {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function isValidDate(value: unknown): value is Liubiao196Date {
  return isRecord(value)
    && isIntegerInRange(value.year, 1, 9999)
    && isIntegerInRange(value.month, 1, 12)
    && isIntegerInRange(value.day, 1, daysInMonth(Number(value.year), Number(value.month)));
}

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  if (!isRecord(parsed) || parsed.version !== 4) throw new Error('Invalid Liubiao 196 save: unsupported version');
  function invalid(): never { throw new Error('Invalid Liubiao 196 save: invalid state data'); }
  if (!isIntegerInRange(parsed.seed, 0, 0xffffffff) || !isIntegerInRange(parsed.rngState, 0, 0xffffffff)) invalid();
  if (!isValidDate(parsed.date)) invalid();
  if (!isRecord(parsed.court) || parsed.court.capital !== 'changan' || !isIntegerInRange(parsed.court.rank, 1, 100)) invalid();
  const savedFactions = parsed.factions;
  const savedCities = parsed.cities;
  const savedPersons = parsed.persons;
  const savedArmies = parsed.armies;
  const savedCampaigns = parsed.campaigns;
  const savedProposals = parsed.proposals;
  const savedNotifications = parsed.notifications;
  const savedLog = parsed.log;
  if (!Array.isArray(savedFactions) || !Array.isArray(savedCities) || !Array.isArray(savedPersons) || !Array.isArray(savedArmies) || !Array.isArray(savedCampaigns) || !Array.isArray(savedProposals) || !Array.isArray(savedNotifications) || !Array.isArray(savedLog)) invalid();

  const factionIds = new Set<string>();
  for (const entry of savedFactions) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || factionIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (!['wangdao', 'badao', 'wodao', 'local'].includes(String(entry.doctrine)) || !isRecord(entry.resources)) invalid();
    if (!isIntegerInRange(entry.resources.gold, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.resources.food, 0, Number.MAX_SAFE_INTEGER)) invalid();
    factionIds.add(entry.id);
  }

  const cityIds = new Set<string>();
  for (const entry of savedCities) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || cityIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (!['Jingzhou', 'Yuzhou', 'Yanzhou', 'Jizhou'].includes(String(entry.region)) || typeof entry.ownerFactionId !== 'string' || !factionIds.has(entry.ownerFactionId)) invalid();
    if (![entry.x, entry.y].every((value) => typeof value === 'number' && Number.isFinite(value))) invalid();
    if (!isIntegerInRange(entry.population, 1, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.fort, 0, 100)) invalid();
    if (typeof entry.mobilizedPopulationPercent !== 'number' || !Number.isFinite(entry.mobilizedPopulationPercent) || entry.mobilizedPopulationPercent < 0 || entry.mobilizedPopulationPercent > 10) invalid();
    if (!isIntegerInRange(entry.movableGarrison, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
    cityIds.add(entry.id);
  }

  const personIds = new Set<string>();
  for (const entry of savedPersons) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || personIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId)) invalid();
    if (!['none', 'administrator'].includes(String(entry.office))) invalid();
    if (![entry.leadership, entry.might, entry.intellect, entry.politics, entry.charisma, entry.loyalty].every((value) => isIntegerInRange(value, 0, 100))) invalid();
    personIds.add(entry.id);
  }

  const armyIds = new Set<string>();
  for (const entry of savedArmies) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || armyIds.has(entry.id)) invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId) || typeof entry.commanderId !== 'string' || !personIds.has(entry.commanderId)) invalid();
    if (![entry.infantry, entry.cavalry, entry.navy, entry.food].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER)) || !isIntegerInRange(entry.morale, 0, 100)) invalid();
    armyIds.add(entry.id);
  }

  const campaignIds = new Set<string>();
  for (const entry of savedCampaigns) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || campaignIds.has(entry.id)) invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.fromCityId !== 'string' || !cityIds.has(entry.fromCityId) || typeof entry.targetCityId !== 'string' || !cityIds.has(entry.targetCityId)) invalid();
    if (typeof entry.commanderId !== 'string' || !personIds.has(entry.commanderId) || typeof entry.deputyId !== 'string' || !personIds.has(entry.deputyId)) invalid();
    if (![entry.infantry, entry.cavalry, entry.navy, entry.food, entry.remainingDays].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER))) invalid();
    campaignIds.add(entry.id);
  }

  const proposalIds = new Set<string>();
  for (const entry of savedProposals) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || proposalIds.has(entry.id)) invalid();
    if (typeof entry.fromFactionId !== 'string' || !factionIds.has(entry.fromFactionId) || typeof entry.toFactionId !== 'string' || !factionIds.has(entry.toFactionId)) invalid();
    if (!['alliance', 'peace', 'marriage'].includes(String(entry.action)) || !['pending', 'withdrawn', 'expired'].includes(String(entry.status))) invalid();
    if (!isValidDate(entry.createdDate) || !isValidDate(entry.expiresDate)) invalid();
    const expectedExpiry = addDays(entry.createdDate, 31);
    if (entry.expiresDate.year !== expectedExpiry.year || entry.expiresDate.month !== expectedExpiry.month || entry.expiresDate.day !== expectedExpiry.day) invalid();
    if (!isIntegerInRange(entry.daysRemaining, 0, 31) || (entry.status === 'pending' && entry.daysRemaining === 0) || (entry.status === 'expired' && entry.daysRemaining !== 0)) invalid();
    proposalIds.add(entry.id);
  }

  const notificationIds = new Set<string>();
  for (const entry of savedNotifications) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || notificationIds.has(entry.id) || typeof entry.title !== 'string') invalid();
    if (!['battle-complete', 'diplomacy', 'event'].includes(String(entry.kind)) || typeof entry.pause !== 'boolean') invalid();
    notificationIds.add(entry.id);
  }
  if (!savedLog.every((entry) => typeof entry === 'string')) invalid();

  return parsed as unknown as Liubiao196State;
}