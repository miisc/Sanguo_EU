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
}>;
export type Liubiao196Notification = Readonly<{
  id: string; kind: 'battle-complete' | 'diplomacy' | 'event'; title: string; pause: boolean;
}>;
export type Liubiao196State = Readonly<{
  version: 3; seed: number; rngState: number; date: Liubiao196Date;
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
  | Readonly<{ type: 'respond-diplomacy'; proposalId: string; response: 'accept' | 'reject' | 'defer' }>;

const cities: readonly Omit<Liubiao196City, 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison'>[] = [
  ['xiangyang', '襄阳', 'Jingzhou', 'liu-biao', 18, 56, 12000, 8, 70], ['xinye', '新野', 'Jingzhou', 'liu-biao', 24, 44, 7000, 5, 50],
  ['wancheng', '宛城', 'Jingzhou', 'zhang-xiu', 30, 35, 11000, 7, 70], ['jiangling', '江陵', 'Jingzhou', 'liu-biao', 22, 70, 9000, 7, 50],
  ['jiangxia', '江夏', 'Jingzhou', 'liu-biao', 35, 66, 8000, 6, 50], ['changsha', '长沙', 'Jingzhou', 'liu-biao', 29, 86, 8500, 7, 50], ['wuling', '武陵', 'Jingzhou', 'liu-biao', 15, 92, 6000, 5, 50],
  ['xuchang', '许县', 'Yuzhou', 'local-xuchang', 50, 41, 10000, 7, 70], ['yangdi', '阳翟', 'Yuzhou', 'he-yi', 43, 46, 7000, 5, 50], ['ruyang', '汝阳', 'Yuzhou', 'local-ruyang', 51, 58, 6000, 5, 50],
  ['pingyu', '平舆', 'Yuzhou', 'huang-shao', 57, 65, 6500, 5, 50], ['shangcai', '上蔡', 'Yuzhou', 'liu-pi', 54, 71, 6500, 5, 50], ['xincai', '新蔡', 'Yuzhou', 'he-man', 58, 76, 6000, 5, 50], ['chen', '陈县', 'Yuzhou', 'local-chen', 63, 52, 7000, 5, 50],
  ['chenliu', '陈留', 'Yanzhou', 'cao-cao', 60, 30, 11000, 8, 70], ['juancheng', '鄄城', 'Yanzhou', 'cao-cao', 65, 20, 8000, 6, 50], ['dingtao', '定陶', 'Yanzhou', 'cao-cao', 70, 27, 7000, 5, 50],
  ['puyang', '濮阳', 'Yanzhou', 'cao-cao', 72, 14, 9000, 7, 50], ['donge', '东阿', 'Yanzhou', 'cao-cao', 78, 22, 6500, 5, 50], ['jibei', '济北', 'Yanzhou', 'cao-cao', 82, 15, 6000, 5, 50],
  ['ye', '邺', 'Jizhou', 'yuan-shao', 70, 5, 13000, 9, 70], ['handan', '邯郸', 'Jizhou', 'yuan-shao', 61, 6, 9000, 7, 50], ['julu', '巨鹿', 'Jizhou', 'yuan-shao', 57, 13, 7500, 6, 50],
  ['nanpi', '南皮', 'Jizhou', 'yuan-shao', 86, 5, 7500, 6, 50], ['pingyuan', '平原', 'Jizhou', 'yuan-shao', 90, 14, 7000, 5, 50], ['qinghe', '清河', 'Jizhou', 'yuan-shao', 80, 10, 6000, 5, 50], ['liyang', '黎阳', 'Jizhou', 'yuan-shao', 75, 12, 6500, 5, 100]
].map(([id, name, region, ownerFactionId, x, y, population, land, fort]) => ({ id: String(id), name: String(name), region: region as Liubiao196Region, ownerFactionId: String(ownerFactionId), x: Number(x), y: Number(y), population: Number(population), land: Number(land), fort: Number(fort) }));

const factions: readonly Omit<Liubiao196Faction, 'resources'>[] = [
  ['liu-biao', '刘表', 'wangdao'], ['zhang-xiu', '张绣', 'badao'], ['cao-cao', '曹操', 'badao'], ['yuan-shao', '袁绍', 'badao'],
  ['he-yi', '何仪', 'badao'], ['huang-shao', '黄邵', 'badao'], ['liu-pi', '刘辟', 'badao'], ['he-man', '何曼', 'badao'],
  ['local-xuchang', '许县地方势力', 'local'], ['local-ruyang', '汝阳地方势力', 'local'], ['local-chen', '陈县地方势力', 'local']
].map(([id, name, doctrine]) => ({ id, name, doctrine: doctrine as Liubiao196Faction['doctrine'] }));

export const liubiao196Roads = [
  ['xiangyang', 'xinye', 1], ['xiangyang', 'wancheng', 3], ['xiangyang', 'jiangling', 2], ['xiangyang', 'jiangxia', 2], ['jiangling', 'changsha', 2], ['changsha', 'wuling', 2],
  ['xinye', 'xuchang', 2], ['xuchang', 'yangdi', 1], ['yangdi', 'ruyang', 1], ['ruyang', 'pingyu', 1], ['pingyu', 'shangcai', 1], ['shangcai', 'xincai', 1], ['xuchang', 'chen', 2],
  ['chen', 'chenliu', 2], ['chenliu', 'juancheng', 1], ['chenliu', 'dingtao', 1], ['juancheng', 'puyang', 1], ['puyang', 'donge', 1], ['donge', 'jibei', 1],
  ['puyang', 'liyang', 1], ['liyang', 'ye', 1], ['ye', 'handan', 1], ['ye', 'julu', 1], ['ye', 'qinghe', 1], ['qinghe', 'nanpi', 1], ['nanpi', 'pingyuan', 1]
] as const;

const persons: readonly Liubiao196Person[] = [
  ['liu-biao', '刘表', 'liu-biao', 'xiangyang', 65, 55, 75, 80, 78, 85], ['cai-mao', '蔡瑁', 'liu-biao', 'xiangyang', 72, 70, 60, 65, 65, 72],
  ['kuai-yue', '蒯越', 'liu-biao', 'xiangyang', 55, 40, 88, 80, 75, 84], ['huang-zu', '黄祖', 'liu-biao', 'jiangxia', 68, 72, 52, 54, 50, 70], ['wen-pin', '文聘', 'liu-biao', 'jiangxia', 80, 78, 68, 60, 55, 82],
  ['zhang-xiu', '张绣', 'zhang-xiu', 'wancheng', 78, 82, 68, 52, 58, 85], ['jia-xu', '贾诩', 'zhang-xiu', 'wancheng', 62, 48, 96, 82, 72, 80], ['hu-che-er', '胡车儿', 'zhang-xiu', 'wancheng', 72, 86, 42, 30, 40, 76],
  ['cao-cao', '曹操', 'cao-cao', 'chenliu', 92, 72, 94, 91, 90, 100], ['xiahou-dun', '夏侯惇', 'cao-cao', 'chenliu', 88, 90, 66, 58, 75, 92], ['xun-yu', '荀彧', 'cao-cao', 'chenliu', 52, 35, 97, 93, 89, 95],
  ['yuan-shao', '袁绍', 'yuan-shao', 'ye', 76, 68, 70, 74, 85, 100], ['yan-liang', '颜良', 'yuan-shao', 'ye', 84, 92, 48, 42, 55, 88], ['tian-feng', '田丰', 'yuan-shao', 'ye', 55, 40, 92, 85, 70, 82]
].map(([id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty]) => ({ id: String(id), name: String(name), factionId: String(factionId), cityId: String(cityId), office: 'none' as const, leadership: Number(leadership), might: Number(might), intellect: Number(intellect), politics: Number(politics), charisma: Number(charisma), loyalty: Number(loyalty) }));

function fail(message: string): never { throw new Error(`Liubiao 196 command failed: ${message}`); }
function faction(state: Liubiao196State, id: string) { const found = state.factions.find((item) => item.id === id); if (!found) fail(`faction "${id}" does not exist`); return found; }
function city(state: Liubiao196State, id: string) { const found = state.cities.find((item) => item.id === id); if (!found) fail(`city "${id}" does not exist`); return found; }
function person(state: Liubiao196State, id: string) { const found = state.persons.find((item) => item.id === id); if (!found) fail(`person "${id}" does not exist`); return found; }
function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) { return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)); }
function daysInMonth(year: number, month: number) { return month === 2 ? (year % 4 === 0 ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31; }

export function createLiubiao196State(seed: number): Liubiao196State {
  const normalized = normalizeSeed(seed);
  return {
    version: 3, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, court: { capital: 'changan', rank: 1 },
    factions: factions.map((item) => ({ ...item, resources: { gold: 1000, food: 1500 } })),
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
    const deputy = person(next, campaign.deputyId);
    const attack = campaign.infantry + campaign.cavalry * 3 + campaign.navy + commander.leadership * 12 + deputy.leadership * 6;
    const defense = target.fixedGarrison + target.movableGarrison + target.fort * 5;
    const won = attack >= defense;
    const cities = won ? next.cities.map((item) => item.id === target.id ? { ...item, ownerFactionId: campaign.factionId, movableGarrison: 0 } : item) : next.cities;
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
    proposals: state.proposals.map((proposal) => ({ ...proposal, daysRemaining: proposal.daysRemaining - 1 }))
  };
  next = resolveCampaigns(next);
  const expired = next.proposals.filter((proposal) => proposal.daysRemaining <= 0);
  if (expired.length > 0) next = { ...next, proposals: next.proposals.filter((proposal) => proposal.daysRemaining > 0), log: [...next.log, ...expired.map((proposal) => `外交提议${proposal.id}已过期。`)] };
  if (date.day !== 1) return next;
  const updatedFactions = next.factions.map((current) => {
    const gold = next.cities.filter((item) => item.ownerFactionId === current.id).reduce((sum, item) => sum + Math.floor(item.population / 1000 * item.land), 0);
    return { ...current, resources: { ...current.resources, gold: current.resources.gold + gold } };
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
    if (commander.factionId !== owner.id || deputy.factionId !== owner.id || troops <= 0 || source.movableGarrison < command.infantry + command.cavalry || command.food < troops) fail('campaign composition is invalid');
    const campaign: Liubiao196Campaign = { id: `campaign-${state.campaigns.length}`, factionId: owner.id, fromCityId: source.id, targetCityId: target.id, commanderId: commander.id, deputyId: deputy.id, infantry: command.infantry, cavalry: command.cavalry, navy: command.navy, food: command.food, remainingDays: road[2] };
    return { ...state, cities: state.cities.map((item) => item.id === source.id ? { ...item, movableGarrison: item.movableGarrison - command.infantry - command.cavalry } : item), campaigns: [...state.campaigns, campaign], log: [...state.log, `${commander.name}自${source.name}出征${target.name}。`] };
  }
  if (command.type === 'propose-diplomacy') {
    faction(state, command.fromFactionId); faction(state, command.toFactionId);
    if (command.fromFactionId === command.toFactionId) fail('cannot propose diplomacy to self');
    const proposal: Liubiao196Proposal = { id: `proposal-${state.proposals.length}`, fromFactionId: command.fromFactionId, toFactionId: command.toFactionId, action: command.action, daysRemaining: 31 };
    return { ...state, proposals: [...state.proposals, proposal], notifications: [...state.notifications, { id: `diplomacy-${proposal.id}`, kind: 'diplomacy', title: `${faction(state, command.fromFactionId).name}提出${command.action}。`, pause: true }], log: [...state.log, `外交提议：${proposal.id}`] };
  }
  if (command.type === 'respond-diplomacy') {
    const proposal = state.proposals.find((item) => item.id === command.proposalId);
    if (!proposal) fail('proposal does not exist');
    if (command.response === 'defer') return { ...state, log: [...state.log, `外交提议${proposal.id}暂不处理。`] };
    return { ...state, proposals: state.proposals.filter((item) => item.id !== proposal.id), log: [...state.log, `外交提议${proposal.id}${command.response === 'accept' ? '已接受。' : '已拒绝。'}`] };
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

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  if (!parsed || typeof parsed !== 'object' || (parsed as { version?: unknown }).version !== 3) throw new Error('Invalid Liubiao 196 save: unsupported version');
  const state = parsed as Liubiao196State;
  if (!Array.isArray(state.cities) || !Array.isArray(state.factions) || !Array.isArray(state.persons) || !state.date || state.court?.capital !== 'changan') throw new Error('Invalid Liubiao 196 save: missing required state');
  return state;
}