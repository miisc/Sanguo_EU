import { normalizeSeed, nextRandom, randomInt } from './rng';
import { additionalHistoricalEvents, randomEventCatalog, type EventEffect } from './eventCatalog';

export type Liubiao196Date = Readonly<{ year: number; month: number; day: number }>;
export type Liubiao196Region = 'Jizhou' | 'Qingzhou' | 'Yanzhou' | 'Yuzhou' | 'Xuzhou' | 'Yangzhou' | 'Jingzhou' | 'Yizhou' | 'Liangzhou';
export type Liubiao196Office = 'none' | 'administrator';
export type Liubiao196BlocId = 'cai-aligned' | 'liu-qi-aligned' | 'jingzhou-officials';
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
  status: 'alive' | 'deceased'; deathDate: Liubiao196Date | null; successorId: string | null;
  politicalBlocId: Liubiao196BlocId | null;
}>;
export type Liubiao196PersonRelation = Readonly<{ fromPersonId: string; toPersonId: string; favor: number; trust: number }>;
export type Liubiao196PoliticalBloc = Readonly<{
  id: Liubiao196BlocId; name: string; leaderPersonId: string; heirCandidateId: string; support: number;
}>;
export type Liubiao196SuccessionEvent = Readonly<{
  id: 'cai-intervention-207'; status: 'unseen' | 'triggered' | 'missed'; checkedDate: Liubiao196Date | null;
}>;
export type Liubiao196Army = Readonly<{
  id: string; factionId: string; cityId: string; commanderId: string;
  infantry: number; cavalry: number; navy: number; food: number; morale: number;
}>;
export type Liubiao196Campaign = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string;
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
}>;
export type Liubiao196Transfer = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; route: readonly string[];
  troops: number; food: number; remainingDays: number;
}>;
export type Liubiao196PersonTransfer = Readonly<{
  id: string; factionId: string; personId: string; fromCityId: string; targetCityId: string;
  route: readonly string[]; remainingDays: number;
}>;
export type Liubiao196Proposal = Readonly<{
  id: string; fromFactionId: string; toFactionId: string; action: 'alliance' | 'peace' | 'marriage'; daysRemaining: number;
  createdDate: Liubiao196Date; expiresDate: Liubiao196Date; status: 'pending' | 'withdrawn' | 'expired' | 'accepted' | 'rejected';
}>;
export type Liubiao196RecruitmentAllocation = Readonly<{ cityId: string; infantry: number; cavalry: number }>;
export type Liubiao196BattleReport = Readonly<{
  date: Liubiao196Date; fromCityId: string; targetCityId: string;
  attackerFactionId: string; defenderFactionId: string; commanderId: string; deputyId: string;
  infantry: number; cavalry: number; navy: number; attackPower: number; defensePower: number;
  defenderFixedGarrison: number; defenderMovableGarrison: number; fort: number; won: boolean;
  casualties?: Readonly<{
    attackerInfantry: number; attackerCavalry: number; attackerNavy: number;
    defenderFixedGarrison: number; defenderMovableGarrison: number;
  }>;
}>;
export type Liubiao196Notification = Readonly<{
  id: string; kind: 'battle-complete' | 'diplomacy' | 'event' | 'ambition-complete'; title: string; pause: boolean;
  battleReport?: Liubiao196BattleReport; eventDescription?: string;
  eventId?: string; eventCityId?: string;
  eventChoices?: readonly Readonly<{ id: string; label: string; description: string }>[];
}>;
export type Liubiao196HistoricalEventRecord = Readonly<{
  id: string; status: 'unseen' | 'triggered' | 'missed'; checkedDate: Liubiao196Date | null;
}>;
export type Liubiao196RandomEventRecord = Readonly<{
  id: string; cityId: string; date: Liubiao196Date; choiceId: string | null; status: 'pending' | 'resolved';
}>;
export type Liubiao196Ambition = Readonly<{
  id: 'unify-jingzhou' | 'earn-merit'; title: '据有荆州' | '以功立名'; status: 'active' | 'completed'; completedDate: Liubiao196Date | null;
}>;
export type Liubiao196Treaty = Readonly<{
  id: string; fromFactionId: string; toFactionId: string; kind: 'alliance' | 'peace' | 'marriage'; formedDate: Liubiao196Date;
}>;
export type Liubiao196HistoricalEvent = Readonly<{
  id: 'jingzhou-tension-196'; status: 'unseen' | 'active' | 'missed' | 'ended';
  checkedDate: Liubiao196Date | null; endsDate: Liubiao196Date | null;
}>;
export type Liubiao196State = Readonly<{
  version: 16; seed: number; rngState: number; date: Liubiao196Date; playerPersonId: string; rulerPersonId: string; designatedHeirPersonId: string; ambition: Liubiao196Ambition;
  historicalEvent: Liubiao196HistoricalEvent;
  historicalEvents: readonly Liubiao196HistoricalEventRecord[]; randomEventHistory: readonly Liubiao196RandomEventRecord[];
  successionEvent: Liubiao196SuccessionEvent; politicalBlocs: readonly Liubiao196PoliticalBloc[];
  court: Readonly<{ capital: 'changan'; rank: number }>;
  factions: readonly Liubiao196Faction[]; cities: readonly Liubiao196City[];
  persons: readonly Liubiao196Person[]; personRelations: readonly Liubiao196PersonRelation[]; armies: readonly Liubiao196Army[]; campaigns: readonly Liubiao196Campaign[]; transfers: readonly Liubiao196Transfer[]; personTransfers: readonly Liubiao196PersonTransfer[];
  proposals: readonly Liubiao196Proposal[]; treaties: readonly Liubiao196Treaty[]; notifications: readonly Liubiao196Notification[];
  log: readonly string[];
}>;
export const liubiao196MaxMobilizedPopulationPercent = 20;
const baseMonthlyPopulationGrowthPercent = 0.15;
const maxLogEntries = 500;

export function isLiubiao196PlayerNotification(state: Liubiao196State, notification: Liubiao196Notification): boolean {
  if (notification.battleReport) {
    return notification.battleReport.attackerFactionId === 'liu-biao'
      || notification.battleReport.defenderFactionId === 'liu-biao';
  }
  const historicalEvent = additionalHistoricalEvents.find((event) => notification.id === `event-${event.id}`);
  if (historicalEvent) return historicalEvent.factionIds.includes('liu-biao');
  if (notification.id.startsWith('death-')) {
    return state.persons.some((person) => notification.id === `death-${person.id}` && person.factionId === 'liu-biao');
  }
  // Other current notices concern the player; legacy battle notices may lack a report.
  return true;
}

export type Liubiao196Command =
  | Readonly<{ type: 'advance-day' }>
  | Readonly<{ type: 'select-player-character'; personId: string }>
  | Readonly<{ type: 'designate-heir'; personId: 'liu-qi' | 'liu-cong' }>
  | Readonly<{ type: 'appoint'; factionId: string; personId: string; cityId: string; office: 'administrator' }>
  | Readonly<{ type: 'move-person'; factionId: string; personId: string; targetCityId: string }>
  | Readonly<{ type: 'appease-bloc'; blocId: Liubiao196BlocId }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; infantry: number; cavalry: number; officerId: string }>
  | Readonly<{ type: 'recruit-muster'; factionId: string; allocations: readonly Liubiao196RecruitmentAllocation[] }>
  | Readonly<{ type: 'move-garrison'; factionId: string; fromCityId: string; targetCityId: string; troops: number; food: number }>
  | Readonly<{ type: 'launch-campaign'; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'propose-diplomacy'; fromFactionId: string; toFactionId: string; action: 'alliance' | 'peace' | 'marriage' }>
  | Readonly<{ type: 'withdraw-diplomacy'; proposalId: string }>
  | Readonly<{ type: 'respond-diplomacy'; proposalId: string; response: 'accept' | 'reject' }>
  | Readonly<{ type: 'acknowledge-notification'; notificationId: string }>
  | Readonly<{ type: 'resolve-random-event'; notificationId: string; choiceId: string }>;

const cities: readonly Omit<Liubiao196City, 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison'>[] = [
  ['xiangyang', '襄阳', 'Jingzhou', 'liu-biao', 48, 65, 12000, 8, 70], ['xinye', '新野', 'Jingzhou', 'liu-biao', 43, 58, 7000, 5, 50],
  ['wancheng', '宛城', 'Jingzhou', 'zhang-xiu', 39, 48, 11000, 7, 70], ['jiangling', '江陵', 'Jingzhou', 'liu-biao', 48, 77, 9000, 7, 50],
  ['jiangxia', '江夏', 'Jingzhou', 'huang-zu', 58, 70, 8000, 6, 50], ['changsha', '长沙', 'Jingzhou', 'jingnan-gentry', 56, 88, 8500, 7, 50], ['wuling', '武陵', 'Jingzhou', 'jingnan-gentry', 41, 85, 6000, 5, 50],
  ['ye', '邺', 'Jizhou', 'yuan-shao', 48, 14, 15000, 9, 75], ['nanpi', '南皮', 'Jizhou', 'yuan-shao', 59, 12, 9000, 7, 60], ['pingyuan', '平原', 'Jizhou', 'yuan-shao', 66, 21, 8500, 7, 55],
  ['beihai', '北海', 'Qingzhou', 'kong-rong', 83, 19, 8000, 6, 55], ['linzi', '临淄', 'Qingzhou', 'qingzhou-turbans', 75, 28, 10000, 8, 65], ['donglai', '东莱', 'Qingzhou', 'qingzhou-turbans', 93, 18, 7000, 5, 45],
  ['chenliu', '陈留', 'Yanzhou', 'cao-cao', 60, 36, 14000, 9, 70], ['puyang', '濮阳', 'Yanzhou', 'lu-bu', 71, 34, 10000, 8, 65], ['dingtao', '定陶', 'Yanzhou', 'cao-cao', 65, 45, 9000, 7, 60],
  ['xuchang', '许昌', 'Yuzhou', 'cao-cao', 51, 47, 15000, 9, 75], ['runan', '汝南', 'Yuzhou', 'yuan-shu', 50, 57, 11000, 8, 60], ['chen', '陈县', 'Yuzhou', 'cao-cao', 55, 52, 9000, 7, 55],
  ['xiapi', '下邳', 'Xuzhou', 'lu-bu', 82, 48, 13000, 9, 75], ['pengcheng', '彭城', 'Xuzhou', 'liu-bei', 78, 40, 10000, 8, 65], ['guangling', '广陵', 'Xuzhou', 'liu-yao', 84, 59, 9000, 7, 55],
  ['shouchun', '寿春', 'Yangzhou', 'yuan-shu', 67, 59, 13000, 9, 70], ['lujiang', '庐江', 'Yangzhou', 'sun-quan', 72, 70, 9000, 7, 55], ['jianye', '建业', 'Yangzhou', 'sun-quan', 83, 72, 10000, 8, 65], ['kuaiji', '会稽', 'Yangzhou', 'sun-quan', 91, 84, 8000, 6, 50],
  ['chengdu', '成都', 'Yizhou', 'liu-yan', 20, 68, 14000, 9, 70], ['hanzhong', '汉中', 'Yizhou', 'zhang-lu', 32, 54, 9000, 8, 65], ['jiangzhou', '江州', 'Yizhou', 'liu-yan', 27, 78, 8000, 6, 50],
  ['wuwei', '武威', 'Liangzhou', 'han-sui', 12, 17, 9000, 7, 60], ['jincheng', '金城', 'Liangzhou', 'han-sui', 21, 27, 8000, 6, 55], ['tianshui', '天水', 'Liangzhou', 'ma-teng', 29, 38, 9000, 7, 60],
].map(([id, name, region, ownerFactionId, x, y, population, land, fort]) => ({ id: String(id), name: String(name), region: region as Liubiao196Region, ownerFactionId: String(ownerFactionId), x: Number(x), y: Number(y), population: Number(population), land: Number(land), fort: Number(fort) }));

const factions: readonly Omit<Liubiao196Faction, 'resources'>[] = [
  ['liu-biao', '刘表', 'wangdao'], ['zhang-xiu', '张绣', 'badao'], ['huang-zu', '黄祖', 'local'], ['jingnan-gentry', '荆南豪强', 'local'], ['cao-cao', '曹操', 'badao'], ['yuan-shao', '袁绍', 'badao'], ['sun-quan', '孙权', 'wodao'],
  ['liu-bei', '刘备', 'wangdao'], ['yuan-shu', '袁术', 'badao'], ['kong-rong', '孔融', 'local'], ['qingzhou-turbans', '青州黄巾', 'badao'],
  ['lu-bu', '吕布', 'badao'], ['liu-yao', '刘繇', 'local'], ['ma-teng', '马腾', 'badao'], ['han-sui', '韩遂', 'badao'], ['liu-yan', '刘焉', 'local'], ['zhang-lu', '张鲁', 'local'],
  ['he-yi', '何仪', 'badao'], ['huang-shao', '黄邵', 'badao'], ['liu-pi', '刘辟', 'badao'], ['he-man', '何曼', 'badao'],
  ['local-xuchang', '许县地方势力', 'local'], ['local-ruyang', '汝阳地方势力', 'local'], ['local-chen', '陈县地方势力', 'local']
].map(([id, name, doctrine]) => ({ id, name, doctrine: doctrine as Liubiao196Faction['doctrine'] }));

export const liubiao196Roads = [
  ['xiangyang', 'xinye', 1], ['xiangyang', 'wancheng', 3], ['xiangyang', 'jiangling', 2], ['xiangyang', 'jiangxia', 2], ['jiangling', 'changsha', 2], ['changsha', 'wuling', 2],
  ['xinye', 'xuchang', 2], ['wancheng', 'xinye', 1], ['jiangxia', 'lujiang', 2], ['jiangxia', 'shouchun', 3],
  ['ye', 'nanpi', 2], ['ye', 'pingyuan', 2], ['nanpi', 'pingyuan', 1], ['pingyuan', 'beihai', 2],
  ['beihai', 'linzi', 2], ['beihai', 'donglai', 2], ['linzi', 'dingtao', 3],
  ['chenliu', 'puyang', 1], ['chenliu', 'dingtao', 1], ['dingtao', 'xuchang', 2], ['puyang', 'xiapi', 2],
  ['xuchang', 'runan', 2], ['xuchang', 'chen', 1], ['xiapi', 'pengcheng', 1], ['xiapi', 'guangling', 2],
  ['pengcheng', 'shouchun', 2], ['guangling', 'shouchun', 2], ['shouchun', 'lujiang', 2],
  ['lujiang', 'jianye', 2], ['jianye', 'kuaiji', 3],
  ['chengdu', 'jiangzhou', 1], ['chengdu', 'hanzhong', 3], ['hanzhong', 'tianshui', 3],
  ['tianshui', 'jincheng', 2], ['jincheng', 'wuwei', 2], ['hanzhong', 'wancheng', 4], ['jiangzhou', 'wuling', 3],
] as const;

export function getLiubiao196FriendlyRoute(state: Liubiao196State, factionId: string, fromCityId: string, targetCityId: string) {
  const cityById = new Map(state.cities.map((city) => [city.id, city]));
  if (fromCityId === targetCityId || cityById.get(fromCityId)?.ownerFactionId !== factionId || cityById.get(targetCityId)?.ownerFactionId !== factionId) return null;

  const remaining = new Set(state.cities.filter((city) => city.ownerFactionId === factionId).map((city) => city.id));
  const distances = new Map([...remaining].map((cityId) => [cityId, Number.POSITIVE_INFINITY]));
  const previous = new Map<string, string>();
  distances.set(fromCityId, 0);

  while (remaining.size > 0) {
    const current = [...remaining].sort((first, second) => distances.get(first)! - distances.get(second)! || first.localeCompare(second))[0]!;
    const currentDistance = distances.get(current)!;
    if (!Number.isFinite(currentDistance)) break;
    remaining.delete(current);
    if (current === targetCityId) break;
    for (const [first, second, days] of liubiao196Roads) {
      const neighbor = first === current ? second : second === current ? first : null;
      if (!neighbor || !remaining.has(neighbor)) continue;
      const nextDistance = currentDistance + days;
      if (nextDistance >= distances.get(neighbor)!) continue;
      distances.set(neighbor, nextDistance);
      previous.set(neighbor, current);
    }
  }

  const days = distances.get(targetCityId)!;
  if (!Number.isFinite(days)) return null;
  const route = [targetCityId];
  while (route[0] !== fromCityId) {
    const predecessor = previous.get(route[0]!);
    if (!predecessor) return null;
    route.unshift(predecessor);
  }
  return { cityIds: route, days } as const;
}

export function getLiubiao196TransferFoodRequirement(state: Liubiao196State, troops: number, days: number) {
  const baseFood = Math.max(0, Math.ceil(troops * days));
  return isJingzhouTensionActive(state) ? Math.ceil(baseFood * 1.1) : baseFood;
}

const persons: readonly Liubiao196Person[] = [
  ['liu-biao', '刘表', 'liu-biao', 'xiangyang', 65, 55, 75, 80, 78, 85], ['cai-mao', '蔡瑁', 'liu-biao', 'xiangyang', 72, 70, 60, 65, 65, 72],
  ['kuai-yue', '蒯越', 'liu-biao', 'xiangyang', 55, 40, 88, 80, 75, 84], ['huang-zu', '黄祖', 'huang-zu', 'jiangxia', 68, 72, 52, 54, 50, 70], ['wen-pin', '文聘', 'liu-biao', 'jiangling', 80, 78, 68, 60, 55, 82],
  ['cai-lady', '蔡夫人', 'liu-biao', 'xiangyang', 25, 20, 68, 70, 82, 78], ['liu-qi', '刘琦', 'liu-biao', 'jiangling', 58, 45, 62, 55, 68, 78], ['liu-cong', '刘琮', 'liu-biao', 'xiangyang', 45, 42, 65, 62, 65, 75],
  ['zhang-xiu', '张绣', 'zhang-xiu', 'wancheng', 78, 82, 68, 52, 58, 85], ['jia-xu', '贾诩', 'zhang-xiu', 'wancheng', 62, 48, 96, 82, 72, 80], ['hu-che-er', '胡车儿', 'zhang-xiu', 'wancheng', 72, 86, 42, 30, 40, 76],
  ['jingnan-commander', '荆南主将', 'jingnan-gentry', 'changsha', 74, 75, 67, 62, 68, 74], ['jingnan-officer', '荆南守将', 'jingnan-gentry', 'wuling', 65, 70, 70, 72, 64, 70],
  ['liu-bei', '刘备', 'liu-bei', 'pengcheng', 85, 75, 78, 75, 99, 95], ['cao-cao', '曹操', 'cao-cao', 'xuchang', 95, 72, 96, 95, 90, 92],
  ['yuan-shao', '袁绍', 'yuan-shao', 'ye', 88, 70, 82, 80, 90, 86], ['sun-quan', '孙权', 'sun-quan', 'jianye', 78, 70, 82, 85, 85, 90],
  ['yuan-shu', '袁术', 'yuan-shu', 'runan', 70, 62, 78, 75, 80, 70], ['kong-rong', '孔融', 'kong-rong', 'beihai', 45, 30, 82, 85, 86, 75],
  ['lu-bu', '吕布', 'lu-bu', 'xiapi', 90, 100, 30, 25, 65, 70], ['liu-yao', '刘繇', 'liu-yao', 'guangling', 65, 55, 70, 72, 68, 75],
  ['ma-teng', '马腾', 'ma-teng', 'tianshui', 85, 85, 62, 60, 75, 86], ['han-sui', '韩遂', 'han-sui', 'jincheng', 78, 70, 80, 78, 75, 82],
  ['liu-yan', '刘焉', 'liu-yan', 'chengdu', 68, 52, 80, 85, 76, 80], ['zhang-lu', '张鲁', 'zhang-lu', 'hanzhong', 72, 55, 78, 75, 75, 84],
  ['qingzhou-commander', '黄巾渠帅', 'qingzhou-turbans', 'linzi', 70, 75, 45, 38, 52, 72]
].map(([id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty]) => ({
  id: String(id), name: String(name), factionId: String(factionId), cityId: String(cityId), office: 'none' as const,
  leadership: Number(leadership), might: Number(might), intellect: Number(intellect), politics: Number(politics), charisma: Number(charisma), loyalty: Number(loyalty),
  status: 'alive' as const, deathDate: id === 'liu-biao' ? { year: 208, month: 1, day: 1 } : null,
  successorId: id === 'liu-biao' ? 'liu-qi' : null,
  politicalBlocId: id === 'cai-mao' || id === 'cai-lady' || id === 'liu-cong' ? 'cai-aligned' as const
    : id === 'liu-qi' ? 'liu-qi-aligned' as const
      : ['kuai-yue', 'wen-pin'].includes(String(id)) ? 'jingzhou-officials' as const : null
}));
const successionHeirs: Readonly<Record<string, Liubiao196Person>> = {
  'liu-qi': persons.find((item) => item.id === 'liu-qi')!,
  'liu-cong': {
    id: 'liu-cong', name: '刘琮', factionId: 'liu-biao', cityId: 'xiangyang', office: 'none',
    leadership: 45, might: 42, intellect: 65, politics: 62, charisma: 65, loyalty: 75,
    status: 'alive', deathDate: null, successorId: null, politicalBlocId: 'cai-aligned'
  }
};
const initialPoliticalBlocs: readonly Liubiao196PoliticalBloc[] = [
  { id: 'cai-aligned', name: '蔡氏拥刘琮', leaderPersonId: 'cai-lady', heirCandidateId: 'liu-cong', support: 55 },
  { id: 'liu-qi-aligned', name: '刘琦支持者', leaderPersonId: 'liu-qi', heirCandidateId: 'liu-qi', support: 72 },
  { id: 'jingzhou-officials', name: '荆州官僚', leaderPersonId: 'kuai-yue', heirCandidateId: 'liu-qi', support: 55 }
];
export const liubiao196PlayableCharacterIds = ['liu-biao'] as const;

function fail(message: string): never { throw new Error(`Liubiao 196 command failed: ${message}`); }
function faction(state: Liubiao196State, id: string) { const found = state.factions.find((item) => item.id === id); if (!found) fail(`faction "${id}" does not exist`); return found; }
function city(state: Liubiao196State, id: string) { const found = state.cities.find((item) => item.id === id); if (!found) fail(`city "${id}" does not exist`); return found; }
function person(state: Liubiao196State, id: string) { const found = state.persons.find((item) => item.id === id); if (!found) fail(`person "${id}" does not exist`); return found; }
export function getLiubiaoPersonRelation(state: Liubiao196State, fromPersonId: string, toPersonId: string) {
  if (fromPersonId === toPersonId) return { favor: 100, trust: 100 };
  const relation = state.personRelations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId);
  return relation ? { favor: relation.favor, trust: relation.trust } : { favor: 50, trust: 50 };
}
function adjustPersonRelation(
  relations: readonly Liubiao196PersonRelation[], fromPersonId: string, toPersonId: string, favorDelta: number, trustDelta: number
) {
  const current = relations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId)
    ?? { fromPersonId, toPersonId, favor: 50, trust: 50 };
  const updated = { ...current, favor: clamp(current.favor + favorDelta, 0, 100), trust: clamp(current.trust + trustDelta, 0, 100) };
  return relations.some((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId)
    ? relations.map((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId ? updated : item)
    : [...relations, updated];
}
function campaignAttack(troops: number, commander: Liubiao196Person) { return Math.floor(troops * (1 + commander.leadership / 100)); }
function minimumWinningTroops(defense: number, commander: Liubiao196Person) {
  let troops = Math.max(1, Math.ceil(defense / (1 + commander.leadership / 100)));
  while (campaignAttack(troops, commander) < defense) troops += 1;
  while (troops > 1 && campaignAttack(troops - 1, commander) >= defense) troops -= 1;
  return troops;
}
function cityDefense(target: Liubiao196City) { return target.fixedGarrison + target.movableGarrison + Math.floor(target.fixedGarrison * target.fort / 100); }
function hasNonAggressionAgreement(state: Liubiao196State, firstFactionId: string, secondFactionId: string) {
  return state.treaties.some((treaty) => treaty.kind !== 'marriage'
    && ((treaty.fromFactionId === firstFactionId && treaty.toFactionId === secondFactionId)
      || (treaty.fromFactionId === secondFactionId && treaty.toFactionId === firstFactionId)));
}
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

function addYears(date: Liubiao196Date, amount: number): Liubiao196Date {
  const year = date.year + amount;
  return { year, month: date.month, day: Math.min(date.day, daysInMonth(year, date.month)) };
}

export function getLiubiao196GovernorYieldBonus(politics: number) {
  return Math.max(0, Math.floor((politics - 50) / 10));
}

export function getLiubiao196CityYields(city: Pick<Liubiao196City, 'population' | 'land'>, governorPolitics?: number) {
  void governorPolitics;
  return { gold: Math.floor(city.population / 1000) + city.land, food: Math.floor(city.population / 1000) };
}

export function getLiubiao196CampaignFoodRequirement(
  state: Liubiao196State,
  fromCityId: string,
  targetCityId: string,
  troops: number
) {
  void fromCityId;
  void targetCityId;
  const minimumFood = Math.max(0, Math.ceil(troops));
  return isJingzhouTensionActive(state) ? Math.ceil(minimumFood * 1.1) : minimumFood;
}

export function getLiubiao196CityAutumnHarvest(city: Pick<Liubiao196City, 'population'>) {
  return Math.floor(city.population / 1000) * 2;
}

export function getLiubiao196CityPublicOrder(
  city: Pick<Liubiao196City, 'mobilizedPopulationPercent'> & Partial<Pick<Liubiao196City, 'id'>>,
  frontierTension = false
) {
  const penalty = frontierTension && ['xiangyang', 'xinye', 'wancheng'].includes(city.id ?? '') ? 10 : 0;
  return Math.max(0, Math.min(100, Math.round(100 - city.mobilizedPopulationPercent * 2 - penalty)));
}

export function getLiubiao196CityMonthlyPopulationGrowthRate(
  city: Pick<Liubiao196City, 'mobilizedPopulationPercent'> & Partial<Pick<Liubiao196City, 'id'>>,
  frontierTension = false
) {
  return baseMonthlyPopulationGrowthPercent * getLiubiao196CityPublicOrder(city, frontierTension) / 100;
}

export function planLiubiao196Recruitment(
  state: Liubiao196State,
  factionId: string,
  ratioPercent: number,
  includedCityIds?: readonly string[],
  cavalrySharePercent = 0
): Liubiao196RecruitmentAllocation[] {
  if (!Number.isFinite(ratioPercent) || ratioPercent < 0 || ratioPercent > liubiao196MaxMobilizedPopulationPercent) fail('recruitment ratio must be between zero and twenty percent');
  if (!Number.isFinite(cavalrySharePercent) || cavalrySharePercent < 0 || cavalrySharePercent > 100) fail('cavalry share must be between zero and one hundred percent');
  const includedCities = includedCityIds ? new Set(includedCityIds) : null;
  const eligibleCities = state.cities.filter((item) => item.ownerFactionId === factionId && (!includedCities || includedCities.has(item.id)));
  return eligibleCities.flatMap((item) => {
    const additionalRatio = Math.max(0, Math.min(ratioPercent, liubiao196MaxMobilizedPopulationPercent) - item.mobilizedPopulationPercent);
    const recruits = Math.floor(item.population * additionalRatio / 100 + 1e-8);
    if (recruits <= 0) return [];
    const cavalry = Math.floor(recruits * cavalrySharePercent / 100);
    return [{ cityId: item.id, infantry: recruits - cavalry, cavalry }];
  });
}

export function createLiubiao196State(seed: number): Liubiao196State {
  const normalized = normalizeSeed(seed);
  return {
    version: 16, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, playerPersonId: 'liu-biao', rulerPersonId: 'liu-biao', designatedHeirPersonId: 'liu-qi',
    ambition: { id: 'unify-jingzhou', title: '据有荆州', status: 'active', completedDate: null },
    historicalEvent: { id: 'jingzhou-tension-196', status: 'unseen', checkedDate: null, endsDate: null },
    historicalEvents: additionalHistoricalEvents.map((event) => ({ id: event.id, status: 'unseen', checkedDate: null })),
    randomEventHistory: [],
    successionEvent: { id: 'cai-intervention-207', status: 'unseen', checkedDate: null },
    politicalBlocs: initialPoliticalBlocs,
    court: { capital: 'changan', rank: 1 },
    factions: factions.map((item) => ({
      ...item,
      resources: item.id === 'liu-biao' ? { gold: 1200, food: 2400 }
        : item.id === 'zhang-xiu' ? { gold: 1000, food: 2600 }
          : item.id === 'huang-zu' || item.id === 'jingnan-gentry' ? { gold: 1000, food: 1800 }
          : { gold: 1000, food: 1500 }
    })),
    cities: cities.map((item) => ({ ...item, mobilizedPopulationPercent: 0, movableGarrison: 0, fixedGarrison: 300 })),
    persons, personRelations: [], armies: [], campaigns: [], transfers: [], personTransfers: [], proposals: [], treaties: [], notifications: [], log: ['196年1月1日：刘表势力开始经营。']
  };
}

function allocateBattleLosses(counts: readonly number[], rate: number, preserveSurvivor: boolean) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return counts.map(() => 0);
  const totalLosses = Math.min(total - (preserveSurvivor ? 1 : 0), Math.ceil(total * rate));
  const losses = counts.map((count) => Math.floor(totalLosses * count / total));
  let remainder = totalLosses - losses.reduce((sum, loss) => sum + loss, 0);
  for (let index = 0; index < counts.length && remainder > 0; index += 1) {
    if (losses[index] < counts[index]) {
      losses[index] += 1;
      remainder -= 1;
    }
  }
  return losses;
}

function resolveCampaigns(state: Liubiao196State): Liubiao196State {
  const resolved = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  if (resolved.length === 0) return state;
  let next = { ...state, campaigns: state.campaigns.filter((campaign) => campaign.remainingDays > 0) };
  for (const campaign of resolved) {
    const target = city(next, campaign.targetCityId);
    const commander = person(next, campaign.commanderId);
    const troops = campaign.infantry + campaign.cavalry + campaign.navy;
    const attack = campaignAttack(troops, commander);
    const defense = cityDefense(target);
    const won = attack >= defense;
    const combinedPower = Math.max(1, attack + defense);
    const attackerLossRate = defense === 0 ? 0 : won ? 0.05 + 0.4 * defense / combinedPower : 0.3 + 0.6 * defense / combinedPower;
    const defenderLossRate = won ? 0.3 + 0.6 * attack / combinedPower : 0.05 + 0.4 * attack / combinedPower;
    const [attackerInfantry, attackerCavalry, attackerNavy] = allocateBattleLosses([campaign.infantry, campaign.cavalry, campaign.navy], attackerLossRate, won);
    const [defenderFixedGarrison, defenderMovableGarrison] = allocateBattleLosses([target.fixedGarrison, target.movableGarrison], defenderLossRate, !won);
    const attackerLosses = attackerInfantry + attackerCavalry + attackerNavy;
    const defenderLosses = defenderFixedGarrison + defenderMovableGarrison;
    const survivors = troops - attackerLosses;
    const cities = next.cities.map((item) => {
      if (item.id === target.id) return won
        ? { ...item, ownerFactionId: campaign.factionId, fixedGarrison: 0, movableGarrison: survivors }
        : { ...item, fixedGarrison: item.fixedGarrison - defenderFixedGarrison, movableGarrison: item.movableGarrison - defenderMovableGarrison };
      if (!won && item.id === campaign.fromCityId) return { ...item, movableGarrison: item.movableGarrison + survivors };
      return item;
    });
    const result = won ? `${target.name}已被${faction(next, campaign.factionId).name}攻占。` : `${target.name}守军击退了进攻。`;
    const title = result;
    const battleReport: Liubiao196BattleReport = {
      date: { ...next.date }, fromCityId: campaign.fromCityId, targetCityId: target.id,
      attackerFactionId: campaign.factionId, defenderFactionId: target.ownerFactionId,
      commanderId: commander.id, deputyId: campaign.deputyId,
      infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy,
      attackPower: attack, defensePower: defense, defenderFixedGarrison: target.fixedGarrison,
      defenderMovableGarrison: target.movableGarrison, fort: target.fort, won,
      casualties: { attackerInfantry, attackerCavalry, attackerNavy, defenderFixedGarrison, defenderMovableGarrison }
    };
    const pause = campaign.factionId === 'liu-biao' || target.ownerFactionId === 'liu-biao';
    next = { ...next, cities, notifications: [...next.notifications, { id: `battle-${campaign.id}`, kind: 'battle-complete', title, pause, battleReport }], log: [...next.log, `${title} 进攻方战损${attackerLosses}人，守城方战损${defenderLosses}人。`] };
  }
  return next;
}

function resolveTransfers(state: Liubiao196State): Liubiao196State {
  const arrived = state.transfers.filter((transfer) => transfer.remainingDays <= 0);
  if (arrived.length === 0) return state;
  let next: Liubiao196State = { ...state, transfers: state.transfers.filter((transfer) => transfer.remainingDays > 0) };
  for (const transfer of arrived) {
    const destination = [...transfer.route].reverse().map((cityId) => next.cities.find((item) => item.id === cityId)!)
      .find((item) => item.ownerFactionId === transfer.factionId);
    if (!destination) {
      next = { ...next, log: [...next.log, `${transfer.troops}名调动士兵失去己方道路接应，被敌军俘获。`] };
      continue;
    }
    next = {
      ...next,
      cities: next.cities.map((item) => item.id === destination.id ? { ...item, movableGarrison: item.movableGarrison + transfer.troops } : item),
      log: [...next.log, `${transfer.troops}名调动士兵已抵达${destination.name}。`]
    };
  }
  return next;
}

function resolvePersonTransfers(state: Liubiao196State): Liubiao196State {
  const arrived = state.personTransfers.filter((transfer) => transfer.remainingDays <= 0);
  if (arrived.length === 0) return state;
  let next: Liubiao196State = { ...state, personTransfers: state.personTransfers.filter((transfer) => transfer.remainingDays > 0) };
  for (const transfer of arrived) {
    const traveler = next.persons.find((person) => person.id === transfer.personId);
    if (!traveler || traveler.status !== 'alive') continue;
    const destination = [...transfer.route].reverse().map((cityId) => next.cities.find((item) => item.id === cityId)!)
      .find((item) => item.ownerFactionId === transfer.factionId);
    if (!destination) continue;
    next = {
      ...next,
      persons: next.persons.map((person) => person.id === traveler.id ? { ...person, cityId: destination.id, office: 'none' } : person),
      log: [...next.log, `${traveler.name}已抵达${destination.name}。`]
    };
  }
  return next;
}

function isPersonInTransit(state: Liubiao196State, personId: string) {
  return state.personTransfers.some((transfer) => transfer.personId === personId);
}

function resolvePersonDeaths(state: Liubiao196State): Liubiao196State {
  const deaths = state.persons.filter((item) => item.status === 'alive' && item.deathDate && dateOrdinal(item.deathDate) <= dateOrdinal(state.date));
  if (deaths.length === 0) return state;
  let next = state;
  for (const deceased of deaths) {
    const successor = deceased.successorId ? successionHeirs[deceased.successorId] : undefined;
    const succeedsToRuler = next.rulerPersonId === deceased.id && successor !== undefined;
    const successorPerson = successor && next.persons.find((item) => item.id === successor.id) || successor;
    const transferPlayer = next.playerPersonId === deceased.id && succeedsToRuler && successorPerson !== undefined;
    const dissentingBlocs = succeedsToRuler && successorPerson
      ? new Set(next.politicalBlocs.filter((bloc) => bloc.heirCandidateId !== successorPerson.id && bloc.support >= 60).map((bloc) => bloc.id))
      : new Set<Liubiao196BlocId>();
    const title = succeedsToRuler && successorPerson
      ? `${deceased.name}去世，${successorPerson.name}继位。`
      : `${deceased.name}去世。`;
    next = {
      ...next,
      persons: [
        ...next.persons.map((item) => item.id === deceased.id
          ? { ...item, status: 'deceased' as const, office: 'none' as const }
          : item.politicalBlocId && dissentingBlocs.has(item.politicalBlocId) && item.status === 'alive'
            ? { ...item, loyalty: clamp(item.loyalty - 15, 0, 100) }
            : item),
        ...(successor && !next.persons.some((item) => item.id === successor.id) ? [successor] : [])
      ],
      personTransfers: next.personTransfers.filter((transfer) => transfer.personId !== deceased.id),
      factions: succeedsToRuler && successorPerson
        ? next.factions.map((item) => item.id === deceased.factionId ? { ...item, name: successorPerson.name } : item)
        : next.factions,
      rulerPersonId: succeedsToRuler && successorPerson ? successorPerson.id : next.rulerPersonId,
      playerPersonId: transferPlayer && successorPerson ? successorPerson.id : next.playerPersonId,
      designatedHeirPersonId: succeedsToRuler && successorPerson ? successorPerson.id : next.designatedHeirPersonId,
      notifications: [...next.notifications, { id: `death-${deceased.id}`, kind: 'event', title, pause: deceased.factionId === 'liu-biao' }],
      log: [...next.log, title]
    };
  }
  return next;
}

function resolveNpcDiplomacy(state: Liubiao196State): Liubiao196State {
  let next = state;
  const pending = state.proposals.filter((proposal) => proposal.status === 'pending'
    && proposal.fromFactionId === 'liu-biao' && proposal.daysRemaining <= 24);
  for (const proposal of pending) {
    const recipient = faction(next, proposal.toFactionId);
    if (!next.persons.some((item) => item.factionId === recipient.id && item.status === 'alive')) continue;
    const campaignInvolvesBothFactions = next.campaigns.some((campaign) => {
      const defenderId = next.cities.find((item) => item.id === campaign.targetCityId)?.ownerFactionId;
      return campaign.factionId === proposal.fromFactionId && defenderId === recipient.id
        || campaign.factionId === recipient.id && defenderId === proposal.fromFactionId;
    });
    const hasEquivalentTreaty = next.treaties.some((treaty) => treaty.kind === proposal.action
      && ((treaty.fromFactionId === proposal.fromFactionId && treaty.toFactionId === recipient.id)
        || (treaty.fromFactionId === recipient.id && treaty.toFactionId === proposal.fromFactionId)));
    const accepted = !campaignInvolvesBothFactions && !hasEquivalentTreaty
      && (proposal.action === 'peace' || proposal.action === 'alliance' && recipient.doctrine !== 'badao');
    const status = accepted ? 'accepted' : 'rejected';
    const actionName = proposal.action === 'peace' ? '求和' : proposal.action === 'alliance' ? '结盟' : '联姻';
    const decision = accepted ? '接受' : '拒绝';
    const treaty: Liubiao196Treaty[] = accepted ? [{
      id: `treaty-${proposal.id}`, fromFactionId: proposal.fromFactionId, toFactionId: proposal.toFactionId,
      kind: proposal.action, formedDate: next.date
    }] : [];
    next = {
      ...next,
      proposals: next.proposals.map((item) => item.id === proposal.id ? { ...item, status } : item),
      treaties: [...next.treaties, ...treaty],
      notifications: [...next.notifications, {
        id: `diplomacy-response-${proposal.id}`, kind: 'diplomacy',
        title: `${recipient.name}${decision}了刘表提出的${actionName}请求。`, pause: true
      }],
      log: [...next.log, `${recipient.name}${decision}了刘表提出的${actionName}请求。`]
    };
  }
  return next;
}

function isJingzhouTensionActive(state: Liubiao196State) {
  return state.historicalEvent.status === 'active';
}

function hasStableNorthCorridor(state: Liubiao196State) {
  return ['xiangyang', 'xinye', 'wancheng'].every((id) => state.cities.some((item) => item.id === id && item.ownerFactionId === 'liu-biao'))
    && liubiao196Roads.some(([first, second]) => first === 'xiangyang' && second === 'wancheng');
}

function updateJingzhouTension(state: Liubiao196State): Liubiao196State {
  let next = state;
  const openingDate = { year: 196, month: 2, day: 1 };
  if (next.historicalEvent.status === 'unseen' && dateOrdinal(next.date) >= dateOrdinal(openingDate)) {
    const independentFactions = new Set(next.cities.filter((item) => item.region === 'Jingzhou').map((item) => item.ownerFactionId));
    const holdsCore = ['xiangyang', 'xinye'].every((id) => next.cities.some((item) => item.id === id && item.ownerFactionId === 'liu-biao'));
    const northGateDisputed = next.cities.some((item) => item.id === 'wancheng' && item.ownerFactionId !== 'liu-biao');
    const triggered = independentFactions.size > 1 && holdsCore && northGateDisputed;
    next = {
      ...next,
      historicalEvent: {
        id: 'jingzhou-tension-196', status: triggered ? 'active' : 'missed', checkedDate: next.date,
        endsDate: triggered ? addYears(next.date, 1) : null
      },
      notifications: triggered ? [...next.notifications, {
        id: 'event-jingzhou-tension-196', kind: 'event',
        title: '荆州局势恶化：北部门户仍受外势控制，边境治安与征兵压力上升。夺回宛城可提前平息局势。', pause: true
      }] : next.notifications,
      log: [...next.log, triggered ? '历史事件：荆州局势恶化，边境压力上升。' : '历史事件错过：荆州局势恶化的触发条件未满足。']
    };
  }
  const event = next.historicalEvent;
  if (event.status !== 'active' || !event.endsDate) return next;
  if (dateOrdinal(next.date) < dateOrdinal(event.endsDate) && !hasStableNorthCorridor(next)) return next;
  return {
    ...next,
    historicalEvent: { ...event, status: 'ended' },
    log: [...next.log, '荆州局势恶化的区域影响已结束。']
  };
}

function updateSuccessionPolitics(state: Liubiao196State): Liubiao196State {
  if (state.successionEvent.status !== 'unseen' || dateOrdinal(state.date) < dateOrdinal({ year: 207, month: 1, day: 1 })) return state;
  const rulerAlive = state.persons.some((item) => item.id === 'liu-biao' && item.status === 'alive');
  const liuQiAlive = state.persons.some((item) => item.id === 'liu-qi' && item.status === 'alive');
  const liuCongAlive = state.persons.some((item) => item.id === 'liu-cong' && item.status === 'alive');
  const triggered = state.date.year === 207 && state.date.month === 1 && state.date.day === 1 && rulerAlive && liuQiAlive && liuCongAlive;
  const title = triggered
    ? '蔡夫人干政：劝立刘琮为嗣。刘表改立刘琮，刘琦忠诚降至 0，荆州派系支持重新分化。'
    : '历史事件错过：蔡夫人干政的触发条件未满足。';
  return {
    ...state,
    successionEvent: { id: 'cai-intervention-207', status: triggered ? 'triggered' : 'missed', checkedDate: state.date },
    designatedHeirPersonId: triggered ? 'liu-cong' : state.designatedHeirPersonId,
    persons: state.persons.map((item) => {
      if (triggered && item.id === 'liu-biao') return { ...item, successorId: 'liu-cong' };
      if (triggered && item.id === 'liu-qi') return { ...item, loyalty: 0 };
      return item;
    }),
    politicalBlocs: triggered ? state.politicalBlocs.map((bloc) => ({
      ...bloc,
      support: clamp(bloc.support + (bloc.id === 'cai-aligned' ? 20 : bloc.id === 'liu-qi-aligned' ? -35 : -10), 0, 100)
    })) : state.politicalBlocs,
    notifications: triggered ? [...state.notifications, { id: 'event-cai-intervention-207', kind: 'event', title, pause: true }] : state.notifications,
    log: [...state.log, triggered ? '历史事件：蔡夫人干政，刘琮被立为继承人，荆州派系支持发生变化。' : title]
  };
}

function updateAdditionalHistoricalEvents(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const definition of additionalHistoricalEvents) {
    const record = next.historicalEvents.find((item) => item.id === definition.id);
    if (!record || record.status !== 'unseen') continue;
    const eventDate = { year: definition.year, month: definition.month, day: definition.day };
    if (dateOrdinal(next.date) < dateOrdinal(eventDate)) continue;
    let triggered = false;
    let result = '';

    if (definition.id === 'zhang-xiu-submits-199') {
      const wancheng = next.cities.find((item) => item.id === 'wancheng');
      triggered = wancheng?.ownerFactionId === 'zhang-xiu'
        && next.factions.some((item) => item.id === 'cao-cao')
        && next.persons.some((item) => item.id === 'zhang-xiu' && item.status === 'alive');
      if (triggered) {
        next = {
          ...next,
          cities: next.cities.map((item) => item.id === 'wancheng' ? { ...item, ownerFactionId: 'cao-cao' } : item),
          persons: next.persons.map((item) => item.factionId === 'zhang-xiu' ? { ...item, factionId: 'cao-cao' } : item)
        };
        result = '张绣率部归附曹操，宛城及张绣部众转入曹操势力。';
      }
    } else if (definition.id === 'liu-bei-arrives-201') {
      const liuBei = next.persons.find((item) => item.id === 'liu-bei');
      const xinye = next.cities.find((item) => item.id === 'xinye');
      triggered = Boolean(liuBei && liuBei.status === 'alive' && liuBei.factionId !== 'liu-biao'
        && xinye?.ownerFactionId === 'liu-biao' && next.factions.some((item) => item.id === liuBei.factionId)
        && !next.cities.some((item) => item.ownerFactionId === liuBei.factionId));
      if (triggered && liuBei) {
        const arrivingFactionId = liuBei.factionId;
        next = {
          ...next,
          persons: next.persons.map((item) => item.factionId === arrivingFactionId
            ? { ...item, factionId: 'liu-biao', cityId: 'xinye' }
            : item)
        };
        result = '刘备及其部众入驻新野，归附刘表。';
      }
    } else if (definition.id === 'cai-intervention-207') {
      next = updateSuccessionPolitics(next);
      triggered = next.successionEvent.status === 'triggered';
      result = triggered ? '蔡夫人干政，刘琮被立为继承人，荆州派系支持发生变化。' : '蔡夫人干政的必要人物条件未满足。';
    } else if (definition.id === 'sun-quan-takes-jiangxia-208') {
      const jiangxia = next.cities.find((item) => item.id === 'jiangxia');
      const huangZu = next.persons.find((item) => item.id === 'huang-zu');
      triggered = jiangxia?.ownerFactionId === 'huang-zu' && huangZu?.status === 'alive'
        && next.factions.some((item) => item.id === 'sun-quan');
      if (triggered) {
        next = {
          ...next,
          cities: next.cities.map((item) => item.id === 'jiangxia' ? { ...item, ownerFactionId: 'sun-quan' } : item),
          persons: next.persons.map((item) => item.id === 'huang-zu'
            ? { ...item, status: 'deceased', deathDate: eventDate, successorId: null, office: 'none' }
            : item)
        };
        result = '孙权攻取江夏，黄祖战死，江夏归孙权势力。';
      }
    } else if (definition.id === 'cao-cao-south-208') {
      const existingCampaign = next.campaigns.some((campaign) => campaign.factionId === 'cao-cao'
        && next.cities.some((item) => item.id === campaign.targetCityId && item.ownerFactionId === 'liu-biao'));
      const source = next.cities.find((item) => item.id === 'wancheng');
      const target = next.cities.find((item) => item.id === 'xiangyang');
      const officers = next.persons.filter((item) => item.factionId === 'cao-cao' && item.status === 'alive')
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      triggered = existingCampaign;
      if (!triggered && source?.ownerFactionId === 'cao-cao' && target?.ownerFactionId === 'liu-biao' && officers.length > 0) {
        const commander = officers[0]!;
        const troops = minimumWinningTroops(cityDefense(target), commander);
        const food = getLiubiao196CampaignFoodRequirement(next, source.id, target.id, troops);
        if (source.movableGarrison >= troops && faction(next, 'cao-cao').resources.food >= food
          && !hasNonAggressionAgreement(next, 'cao-cao', 'liu-biao')) {
          next = applyLiubiao196Command(next, {
            type: 'launch-campaign', factionId: 'cao-cao', fromCityId: source.id, targetCityId: target.id,
            commanderId: commander.id, deputyId: officers[1]?.id ?? commander.id,
            infantry: troops, cavalry: 0, navy: 0, food
          });
          triggered = true;
        }
      }
      if (triggered) result = '曹操由宛城向襄阳发动南下攻势，战事按常规战斗规则推进。';
    }

    if (definition.id !== 'cai-intervention-207' && triggered) {
      next = {
        ...next,
        notifications: [...next.notifications, { id: `event-${definition.id}`, kind: 'event', title: result, pause: definition.factionIds.includes('liu-biao') }]
      };
    }
    next = {
      ...next,
      historicalEvents: next.historicalEvents.map((item) => item.id === definition.id
        ? { ...item, status: triggered ? 'triggered' : 'missed', checkedDate: eventDate }
        : item),
      log: [...next.log, triggered ? `历史事件：${result}` : `历史事件错过：${definition.title}的必要前提未满足，史实不再强行推进。`]
    };
  }
  return next;
}

function randomEventCityMatches(state: Liubiao196State, target: Liubiao196City, condition: string | undefined) {
  const playerFaction = faction(state, 'liu-biao');
  switch (condition) {
    case 'low-food': return playerFaction.resources.food < 900;
    case 'high-food': return playerFaction.resources.food >= 2200;
    case 'low-order': return getLiubiao196CityPublicOrder(target, isJingzhouTensionActive(state)) < 90;
    case 'at-war': return state.campaigns.some((campaign) => campaign.fromCityId === target.id || campaign.targetCityId === target.id);
    case 'no-war': return state.campaigns.length === 0;
    case 'low-fort': return target.fort < 30;
    case 'garrison': return target.movableGarrison > 0;
    default: return true;
  }
}

function rollMonthlyRandomEvent(state: Liubiao196State): Liubiao196State {
  if (state.notifications.some((notification) => isLiubiao196PlayerNotification(state, notification))) return state;
  const [chance, afterChance] = randomInt(state.rngState, 100);
  if (chance >= 30) return { ...state, rngState: afterChance.state };
  const eligible = randomEventCatalog.flatMap((definition) => {
    if (definition.months && !definition.months.includes(state.date.month)) return [];
    const cityOptions = state.cities.filter((item) => item.ownerFactionId === 'liu-biao'
      && randomEventCityMatches(state, item, definition.condition)
      && !state.randomEventHistory.some((record) => record.id === definition.id && record.cityId === item.id
        && dateOrdinal(state.date) - dateOrdinal(record.date) < 365));
    return cityOptions.length ? [{ definition, cityOptions }] : [];
  });
  if (eligible.length === 0) return { ...state, rngState: afterChance.state };
  const totalWeight = eligible.reduce((total, item) => total + item.definition.weight, 0);
  const [weightedRoll, afterEvent] = randomInt(afterChance.state, totalWeight);
  let remainingWeight = weightedRoll;
  const selected = eligible.find((item) => {
    remainingWeight -= item.definition.weight;
    return remainingWeight < 0;
  })!;
  const [cityIndex, afterCity] = randomInt(afterEvent.state, selected.cityOptions.length);
  const target = selected.cityOptions[cityIndex]!;
  const definition = selected.definition;
  return {
    ...state,
    rngState: afterCity.state,
    randomEventHistory: [...state.randomEventHistory, {
      id: definition.id, cityId: target.id, date: state.date, choiceId: null, status: 'pending'
    }],
    notifications: [...state.notifications, {
      id: `random-event-${definition.id}-${state.date.year}-${state.date.month}-${target.id}`,
      kind: 'event', title: definition.title, eventId: definition.id, eventCityId: target.id,
      eventDescription: `${target.name}：${definition.description}`,
      eventChoices: definition.choices.map(({ id, label, description }) => ({ id, label, description })),
      pause: true
    }],
    log: [...state.log, `随机事件：${target.name}发生“${definition.title}”，等待玩家选择。`]
  };
}

function applyEventEffect(state: Liubiao196State, cityId: string, effect: EventEffect): Liubiao196State {
  const target = city(state, cityId);
  return {
    ...state,
    factions: state.factions.map((item) => item.id === 'liu-biao' ? {
      ...item,
      resources: {
        gold: clamp(item.resources.gold + (effect.gold ?? 0)),
        food: clamp(item.resources.food + (effect.food ?? 0))
      }
    } : item),
    cities: state.cities.map((item) => item.id === target.id ? {
      ...item,
      population: clamp(item.population + (effect.population ?? 0), 1),
      fort: clamp(item.fort + (effect.fort ?? 0), 0, 100),
      movableGarrison: clamp(item.movableGarrison + (effect.soldiers ?? 0))
    } : item)
  };
}

function reinforceNpcCampaignTargets(state: Liubiao196State): Liubiao196State {
  let next = state;
  const incomingCampaigns = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  for (const campaign of incomingCampaigns) {
    const target = city(next, campaign.targetCityId);
    const defenderId = target.ownerFactionId;
    if (defenderId === 'liu-biao' || defenderId === campaign.factionId) continue;
    const attacker = person(next, campaign.commanderId);
    const attack = campaignAttack(campaign.infantry + campaign.cavalry + campaign.navy, attacker);
    const requiredRecruits = Math.max(0, attack - cityDefense(target) + 1);
    if (requiredRecruits === 0) continue;
    const defender = faction(next, defenderId);
    const officer = next.persons
      .filter((item) => item.factionId === defenderId && item.status === 'alive')
      .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id))[0];
    if (!officer) continue;
    const remainingCapacity = Math.floor(target.population * (liubiao196MaxMobilizedPopulationPercent - target.mobilizedPopulationPercent) / 100 + 1e-8);
    const emergencyRecruitmentLimit = Math.floor(target.population * 0.02);
    const recruits = Math.min(requiredRecruits, emergencyRecruitmentLimit, remainingCapacity, defender.resources.gold, defender.resources.food);
    if (recruits <= 0) continue;
    const previousLogLength = next.log.length;
    next = applyLiubiao196Command(next, {
      type: 'recruit', factionId: defenderId, cityId: target.id,
      infantry: recruits, cavalry: 0, officerId: officer.id
    });
    next = {
      ...next,
      log: [...next.log.slice(0, previousLogLength), `【${defender.name}】${target.name}临战征募步军${recruits}应对来袭。`]
    };
  }
  return next;
}

function runMonthlyNpcStrategy(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const currentFaction of next.factions) {
    if (currentFaction.id === 'liu-biao') continue;
    const officers = next.persons
      .filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && !isPersonInTransit(next, item.id))
      .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
    if (officers.length === 0) continue;
    const ownedCities = next.cities.filter((item) => item.ownerFactionId === currentFaction.id);
    const recruitmentPriority = (target: Liubiao196City) => {
      const incomingCampaigns = next.campaigns.filter((campaign) => campaign.targetCityId === target.id && campaign.factionId !== currentFaction.id).length;
      const hostileNeighbors = liubiao196Roads.reduce((total, [first, second]) => {
        const neighborId = first === target.id ? second : second === target.id ? first : null;
        if (!neighborId) return total;
        const neighborOwner = next.cities.find((item) => item.id === neighborId)?.ownerFactionId;
        return neighborOwner && neighborOwner !== currentFaction.id && !hasNonAggressionAgreement(next, currentFaction.id, neighborOwner)
          ? total + 1
          : total;
      }, 0);
      return { incomingCampaigns, hostileNeighbors };
    };
    const recruitmentTargets = [...ownedCities].sort((first, second) => {
      const firstPriority = recruitmentPriority(first);
      const secondPriority = recruitmentPriority(second);
      return secondPriority.incomingCampaigns - firstPriority.incomingCampaigns
        || secondPriority.hostileNeighbors - firstPriority.hostileNeighbors
        || first.id.localeCompare(second.id);
    });
    for (const target of recruitmentTargets) {
      const monthlyRecruitmentPercent = isJingzhouTensionActive(next) ? 0.03 : 0.02;
      const monthlyTarget = Math.floor(target.population * monthlyRecruitmentPercent);
      const remainingCapacity = Math.floor(target.population * (liubiao196MaxMobilizedPopulationPercent - target.mobilizedPopulationPercent) / 100 + 1e-8);
      const owner = faction(next, currentFaction.id);
      const recruits = Math.min(monthlyTarget, remainingCapacity, owner.resources.gold, owner.resources.food);
      if (recruits <= 0) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, {
        type: 'recruit', factionId: currentFaction.id, cityId: target.id,
        infantry: recruits, cavalry: 0, officerId: officers[0]!.id
      });
      next = {
        ...next,
        log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】${target.name}征募步军${recruits}。`]
      };
    }
    for (const target of ownedCities) {
      if (next.persons.some((item) => item.factionId === currentFaction.id && item.cityId === target.id && item.office === 'administrator')) continue;
      const governor = next.persons.filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && item.office === 'none' && !isPersonInTransit(next, item.id))
        .sort((first, second) => second.politics - first.politics || first.id.localeCompare(second.id))[0];
      if (!governor) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, { type: 'appoint', factionId: currentFaction.id, personId: governor.id, cityId: target.id, office: 'administrator' });
      next = { ...next, log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】任命${governor.name}为${target.name}太守。`] };
    }
    for (const source of next.cities.filter((item) => item.ownerFactionId === currentFaction.id)) {
      const troops = source.movableGarrison;
      if (troops <= 0 || next.campaigns.some((campaign) => campaign.fromCityId === source.id)) continue;
      const commander = officers[0]!;
      const deputy = officers[1] ?? commander;
      const target = liubiao196Roads.flatMap(([first, second, distance]) => {
        const targetId = first === source.id ? second : second === source.id ? first : null;
        if (!targetId) return [];
        const candidate = next.cities.find((item) => item.id === targetId)!;
        if (candidate.ownerFactionId === currentFaction.id || hasNonAggressionAgreement(next, currentFaction.id, candidate.ownerFactionId)
          || next.campaigns.some((campaign) => campaign.targetCityId === candidate.id)) return [];
        const defense = cityDefense(candidate);
        const attackTroops = minimumWinningTroops(defense, commander);
        return attackTroops <= troops ? [{ city: candidate, defense, distance, troops: attackTroops }] : [];
      }).sort((first, second) => first.defense - second.defense || first.distance - second.distance || first.city.id.localeCompare(second.city.id))[0];
      const foodRequirement = target ? getLiubiao196CampaignFoodRequirement(next, source.id, target.city.id, target.troops) : 0;
      if (!target || faction(next, currentFaction.id).resources.food < foodRequirement) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, {
        type: 'launch-campaign', factionId: currentFaction.id, fromCityId: source.id, targetCityId: target.city.id,
        commanderId: commander.id, deputyId: deputy.id, infantry: target.troops, cavalry: 0, navy: 0, food: foodRequirement
      });
      next = {
        ...next,
        log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】${commander.name}率${target.troops}人出征${target.city.name}。`]
      };
    }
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
    transfers: state.transfers.map((transfer) => ({ ...transfer, remainingDays: transfer.remainingDays - 1 })),
    personTransfers: state.personTransfers.map((transfer) => ({ ...transfer, remainingDays: transfer.remainingDays - 1 })),
    proposals: state.proposals.map((proposal) => proposal.status === 'pending' ? { ...proposal, daysRemaining: proposal.daysRemaining - 1 } : proposal)
  };
  next = reinforceNpcCampaignTargets(next);
  next = resolveCampaigns(next);
  next = resolveTransfers(next);
  next = resolvePersonTransfers(next);
  next = updateJingzhouTension(next);
  next = updateAdditionalHistoricalEvents(next);
  next = resolveNpcDiplomacy(next);
  const expired = next.proposals.filter((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0);
  if (expired.length > 0) next = {
    ...next,
    proposals: next.proposals.map((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0 ? { ...proposal, daysRemaining: 0, status: 'expired' } : proposal),
    log: [...next.log, ...expired.map((proposal) => `外交提议${proposal.id}已过期。`)]
  };
  if (date.day !== 1) return next;
  const grownCities = next.cities.map((item) => ({
    ...item,
    population: item.population + Math.floor(item.population * getLiubiao196CityMonthlyPopulationGrowthRate(item, isJingzhouTensionActive(next)) / 100)
  }));
  const updatedFactions = next.factions.map((current) => {
    const yields = grownCities.filter((item) => item.ownerFactionId === current.id).reduce((total, item) => {
      const governor = next.persons.find((person) => person.factionId === current.id && person.cityId === item.id && person.office === 'administrator');
      const yields = getLiubiao196CityYields(item, governor?.politics);
      return { gold: total.gold + yields.gold, food: total.food + yields.food };
    }, { gold: 0, food: 0 });
    return { ...current, resources: { gold: current.resources.gold + yields.gold, food: current.resources.food + yields.food } };
  });
  const settled = { ...next, cities: grownCities, factions: updatedFactions, log: [...next.log, `${date.year}年${date.month}月：月度税收、人口增长已结算。`] };
  const npcSettled = runMonthlyNpcStrategy(settled);
  return rollMonthlyRandomEvent(npcSettled);
}

function applyLiubiao196CommandCore(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  if (command.type === 'advance-day') return advanceDay(state);
  if (command.type === 'select-player-character') {
    void command;
    fail('selecting another player character is not part of the MVP');
  }
  if (command.type === 'designate-heir') {
    void command;
    fail('heir designation is not part of the MVP');
  }
  if (command.type === 'appease-bloc') {
    void command;
    fail('political bloc actions are not part of the MVP');
  }
  if (command.type === 'appoint') {
    const owner = faction(state, command.factionId); const target = city(state, command.cityId); const official = person(state, command.personId);
    if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId) fail('only the ruler can appoint administrators');
    if (official.status !== 'alive') fail('a deceased person cannot hold office');
    if (isPersonInTransit(state, official.id)) fail('a person in transit cannot be appointed');
    if (official.factionId !== owner.id || target.ownerFactionId !== owner.id) fail('appointment requires a friendly person and city');
    return {
      ...state,
      persons: state.persons.map((item) => item.id === official.id
        ? { ...item, cityId: target.id, office: command.office }
        : item.office === command.office && item.cityId === target.id ? { ...item, office: 'none' } : item),
      log: [...state.log, `${official.name}任${target.name}太守。`]
    };
  }
  if (command.type === 'move-person') {
    const owner = faction(state, command.factionId);
    const traveler = person(state, command.personId);
    const source = city(state, traveler.cityId);
    const target = city(state, command.targetCityId);
    const route = getLiubiao196FriendlyRoute(state, owner.id, source.id, target.id);
    if (traveler.status !== 'alive' || traveler.factionId !== owner.id || source.ownerFactionId !== owner.id || !route) fail('person movement requires a living friendly person and a friendly road route');
    if (isPersonInTransit(state, traveler.id)) fail('a person is already in transit');
    if (state.campaigns.some((campaign) => campaign.commanderId === traveler.id || campaign.deputyId === traveler.id)) fail('a campaign officer cannot be moved');
    const transfer: Liubiao196PersonTransfer = {
      id: `person-transfer-${state.log.length}`, factionId: owner.id, personId: traveler.id,
      fromCityId: source.id, targetCityId: target.id, route: route.cityIds, remainingDays: route.days
    };
    return {
      ...state,
      persons: state.persons.map((person) => person.id === traveler.id ? { ...person, office: 'none' } : person),
      personTransfers: [...state.personTransfers, transfer],
      log: [...state.log, `${traveler.name}自${source.name}启程前往${target.name}，预计${route.days}日抵达。`]
    };
  }
  if (command.type === 'launch-campaign') {
    const owner = faction(state, command.factionId); const source = city(state, command.fromCityId); const target = city(state, command.targetCityId);
    const commander = person(state, command.commanderId); const deputy = person(state, command.deputyId);
    const road = liubiao196Roads.find(([from, to]) => (from === source.id && to === target.id) || (to === source.id && from === target.id));
    const troops = command.infantry + command.cavalry + command.navy;
    if (!road || source.ownerFactionId !== owner.id || target.ownerFactionId === owner.id) fail('campaign requires an adjacent enemy city');
    if (hasNonAggressionAgreement(state, owner.id, target.ownerFactionId)) fail('campaign blocked by an active non-aggression agreement');
    if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId && (commander.id !== state.playerPersonId || commander.cityId !== source.id)) fail('the selected officer must lead a campaign from their assigned city');
    if (commander.status !== 'alive' || deputy.status !== 'alive' || isPersonInTransit(state, commander.id) || isPersonInTransit(state, deputy.id)) fail('campaign commanders must be alive and present');
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, troops);
    if (commander.factionId !== owner.id || deputy.factionId !== owner.id || ![command.infantry, command.cavalry, command.navy, command.food].every(Number.isInteger) || command.infantry < 0 || command.cavalry < 0 || command.navy < 0 || command.food < 0 || troops <= 0 || source.movableGarrison < troops || command.food < minimumFood || owner.resources.food < command.food) fail('campaign composition is invalid');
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
    if (state.playerPersonId !== state.rulerPersonId) fail('only the ruler can send diplomacy proposals');
    if (command.fromFactionId === command.toFactionId) fail('cannot propose diplomacy to self');
    if (state.treaties.some((treaty) => treaty.fromFactionId === sender.id && treaty.toFactionId === command.toFactionId && treaty.kind === command.action
      || treaty.fromFactionId === command.toFactionId && treaty.toFactionId === sender.id && treaty.kind === command.action)) fail('an equivalent diplomacy agreement is already active');
    if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === sender.id && proposal.toFactionId === command.toFactionId && proposal.action === command.action)) fail('an equivalent diplomacy proposal is already pending');
    const proposal: Liubiao196Proposal = { id: `proposal-${state.log.length}`, fromFactionId: sender.id, toFactionId: command.toFactionId, action: command.action, daysRemaining: 31, createdDate: state.date, expiresDate: addDays(state.date, 31), status: 'pending' };
    const actionName = command.action === 'peace' ? '求和' : command.action === 'alliance' ? '结盟' : '联姻';
    return { ...state, proposals: [...state.proposals, proposal], notifications: [...state.notifications, { id: `diplomacy-${proposal.id}`, kind: 'diplomacy', title: `已向${faction(state, command.toFactionId).name}提出${actionName}请求。`, pause: true }], log: [...state.log, `外交提议：${proposal.id}`] };
  }
  if (command.type === 'withdraw-diplomacy') {
    const proposal = state.proposals.find((item) => item.id === command.proposalId);
    if (state.playerPersonId !== state.rulerPersonId) fail('only the ruler can manage diplomacy proposals');
    if (!proposal || proposal.status !== 'pending' || proposal.fromFactionId !== 'liu-biao') fail('only a pending player proposal can be withdrawn');
    return { ...state, proposals: state.proposals.map((item) => item.id === proposal.id ? { ...item, status: 'withdrawn' } : item), log: [...state.log, `外交提议${proposal.id}已撤回。`] };
  }
  if (command.type === 'respond-diplomacy') {
    void command;
    fail('responding to NPC diplomacy is not part of the MVP');
  }
  if (command.type === 'acknowledge-notification') {
    const notification = state.notifications.find((item) => item.id === command.notificationId);
    if (!notification) fail('notification does not exist');
    if (notification.eventChoices) fail('a random event requires a choice before it can be acknowledged');
    return { ...state, notifications: state.notifications.filter((notification) => notification.id !== command.notificationId) };
  }
  if (command.type === 'recruit') {
    const officer = person(state, command.officerId);
    if (isPersonInTransit(state, officer.id)) fail('a person in transit cannot recruit');
  }
  if (command.type === 'resolve-random-event') {
    const notification = state.notifications.find((item) => item.id === command.notificationId);
    if (!notification?.eventId || !notification.eventCityId || !notification.eventChoices) fail('random event notification does not exist');
    const definition = randomEventCatalog.find((item) => item.id === notification.eventId);
    const selectedChoice = definition?.choices.find((item) => item.id === command.choiceId);
    if (!definition || !selectedChoice || !notification.eventChoices.some((item) => item.id === command.choiceId)) fail('random event choice does not exist');
    const eventRecordIndex = state.randomEventHistory.findIndex((item) => item.id === definition.id
      && item.cityId === notification.eventCityId && item.status === 'pending');
    if (eventRecordIndex < 0) fail('random event has already been resolved');
    const effected = applyEventEffect(state, notification.eventCityId, selectedChoice.effect);
    const history = [...effected.randomEventHistory];
    history[eventRecordIndex] = { ...history[eventRecordIndex]!, choiceId: selectedChoice.id, status: 'resolved' };
    return {
      ...effected,
      randomEventHistory: history,
      notifications: effected.notifications.filter((item) => item.id !== command.notificationId),
      log: [...effected.log, `${city(state, notification.eventCityId).name}的“${definition.title}”已处理：${selectedChoice.label}。`]
    };
  }
  if (command.type === 'move-garrison') {
    const owner = faction(state, command.factionId);
    const source = city(state, command.fromCityId);
    const target = city(state, command.targetCityId);
    const route = getLiubiao196FriendlyRoute(state, owner.id, source.id, target.id);
    if (!route) fail('troop movement requires a friendly road route');
    if (!Number.isInteger(command.troops) || command.troops <= 0 || !Number.isInteger(command.food) || command.food < 0) fail('movement numbers must be positive integer troops and non-negative integer food');
    if (source.movableGarrison < command.troops) fail('insufficient movable garrison');
    const minimumFood = getLiubiao196TransferFoodRequirement(state, command.troops, route.days);
    if (command.food < minimumFood || owner.resources.food < command.food) fail('insufficient food for troop movement');
    const transfer: Liubiao196Transfer = {
      id: `transfer-${state.seed}-${state.rngState.toString(36)}-${state.transfers.length}`,
      factionId: owner.id, fromCityId: source.id, targetCityId: target.id, route: route.cityIds,
      troops: command.troops, food: command.food, remainingDays: route.days
    };
    return {
      ...state,
      cities: state.cities.map((item) => item.id === source.id ? { ...item, movableGarrison: item.movableGarrison - command.troops } : item),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.food } } : item),
      transfers: [...state.transfers, transfer],
      log: [...state.log, `${command.troops}名士兵自${source.name}调往${target.name}，预计${route.days}日抵达。`]
    };
  }
  if (command.type === 'recruit-muster') {
    const owner = faction(state, command.factionId);
    if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId) fail('only the ruler can issue a faction-wide recruitment order');
    if (!Array.isArray(command.allocations) || command.allocations.length === 0) fail('recruitment order has no city allocations');
    const allocationByCity = new Map<string, Liubiao196RecruitmentAllocation>();
    let goldCost = 0;
    for (const allocation of command.allocations) {
      if (allocationByCity.has(allocation.cityId)) fail('recruitment order contains duplicate cities');
      const target = city(state, allocation.cityId);
      if (target.ownerFactionId !== owner.id) fail('recruitment requires friendly cities');
      if (![allocation.infantry, allocation.cavalry].every((amount) => Number.isInteger(amount) && amount >= 0)) fail('recruitment numbers must be non-negative integers');
      const recruits = allocation.infantry + allocation.cavalry;
      if (recruits <= 0) fail('recruitment order must include soldiers');
      if (target.mobilizedPopulationPercent + recruits / target.population * 100 > liubiao196MaxMobilizedPopulationPercent) fail('recruitment cannot exceed twenty percent of population');
      goldCost += allocation.infantry + allocation.cavalry * 3;
      allocationByCity.set(target.id, allocation);
    }
    if (owner.resources.gold < goldCost || owner.resources.food < goldCost) fail('insufficient gold or food');
    return {
      ...state,
      cities: state.cities.map((item) => {
        const allocation = allocationByCity.get(item.id);
        if (!allocation) return item;
        const recruits = allocation.infantry + allocation.cavalry;
        return { ...item, movableGarrison: item.movableGarrison + recruits, mobilizedPopulationPercent: item.mobilizedPopulationPercent + recruits / item.population * 100 };
      }),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { gold: item.resources.gold - goldCost, food: item.resources.food - goldCost } } : item),
      log: [...state.log, `${owner.name}颁布征兵令：共征募步军${command.allocations.reduce((total, item) => total + item.infantry, 0)}、马军${command.allocations.reduce((total, item) => total + item.cavalry, 0)}。`]
    };
  }
  const owner = faction(state, command.factionId); const target = city(state, command.cityId); const officer = person(state, command.officerId);
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('recruitment requires a friendly city and officer');
  if (officer.status !== 'alive') fail('a deceased person cannot recruit');
  if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId && (officer.id !== state.playerPersonId || officer.cityId !== target.id)) fail('the selected officer can only recruit at their assigned city');
  if (!Number.isInteger(command.infantry) || !Number.isInteger(command.cavalry) || command.infantry < 0 || command.cavalry < 0) fail('recruitment numbers must be non-negative integers');
  const recruits = command.infantry + command.cavalry;
  if (recruits <= 0) fail('recruitment must include soldiers');
  const percentage = recruits / target.population * 100;
  if (target.mobilizedPopulationPercent + percentage > liubiao196MaxMobilizedPopulationPercent) fail('recruitment cannot exceed twenty percent of population');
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

export function applyLiubiao196Command(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  const next = applyLiubiao196CommandCore(state, command);
  return next.log.length > maxLogEntries ? { ...next, log: next.log.slice(-maxLogEntries) } : next;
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

function dateOrdinal(date: Liubiao196Date) {
  const previousYear = date.year - 1;
  let ordinal = previousYear * 365 + Math.floor(previousYear / 4) - Math.floor(previousYear / 100) + Math.floor(previousYear / 400);
  for (let month = 1; month < date.month; month += 1) ordinal += daysInMonth(date.year, month);
  return ordinal + date.day;
}

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  if (!isRecord(parsed) || typeof parsed.version !== 'number' || ![4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].includes(parsed.version)) throw new Error('Invalid Liubiao 196 save: unsupported version');
  const saveVersion = Number(parsed.version);
  parsed.version = 16;
  function invalid(): never { throw new Error('Invalid Liubiao 196 save: invalid state data'); }
  if (!isIntegerInRange(parsed.seed, 0, 0xffffffff) || !isIntegerInRange(parsed.rngState, 0, 0xffffffff)) invalid();
  if (!isValidDate(parsed.date)) invalid();
  if (!isRecord(parsed.court) || parsed.court.capital !== 'changan' || !isIntegerInRange(parsed.court.rank, 1, 100)) invalid();
  const savedFactions = parsed.factions;
  const savedCities = parsed.cities;
  const savedPersons = parsed.persons;
  const savedPersonRelations = saveVersion < 11 ? [] : parsed.personRelations;
  const savedPoliticalBlocs = saveVersion < 12 ? initialPoliticalBlocs : parsed.politicalBlocs;
  const savedArmies = parsed.armies;
  const savedCampaigns = parsed.campaigns;
  const savedTransfers = saveVersion < 15 ? [] : parsed.transfers;
  const savedPersonTransfers = saveVersion < 16 ? [] : parsed.personTransfers;
  const savedProposals = parsed.proposals;
  const savedTreaties = saveVersion < 7 ? [] : parsed.treaties;
  const savedNotifications = parsed.notifications;
  const savedLog = parsed.log;
  if (!Array.isArray(savedFactions) || !Array.isArray(savedCities) || !Array.isArray(savedPersons) || !Array.isArray(savedPersonRelations) || !Array.isArray(savedPoliticalBlocs) || !Array.isArray(savedArmies) || !Array.isArray(savedCampaigns) || !Array.isArray(savedTransfers) || !Array.isArray(savedPersonTransfers) || !Array.isArray(savedProposals) || !Array.isArray(savedTreaties) || !Array.isArray(savedNotifications) || !Array.isArray(savedLog)
    || !Array.isArray(savedFactions)) invalid();
  parsed.transfers = savedTransfers;
  parsed.personTransfers = savedPersonTransfers;
  if (saveVersion < 7) parsed.treaties = savedTreaties;
  if (saveVersion < 11) parsed.personRelations = savedPersonRelations;
  if (saveVersion < 9) parsed.playerPersonId = 'liu-biao';
  if (saveVersion < 10) {
    parsed.rulerPersonId = 'liu-biao';
    for (const entry of savedPersons) {
      if (!isRecord(entry)) invalid();
      entry.status = 'alive';
      entry.deathDate = entry.id === 'liu-biao' ? { year: 208, month: 1, day: 1 } : null;
      entry.successorId = entry.id === 'liu-biao' ? 'liu-cong' : null;
    }
  }
  if (saveVersion < 12) {
    const knownPersonIds = new Set<string>();
    for (const entry of savedPersons) {
      if (!isRecord(entry)) invalid();
      entry.politicalBlocId = entry.id === 'cai-mao' || entry.id === 'cai-lady' || entry.id === 'liu-cong' ? 'cai-aligned'
        : entry.id === 'liu-qi' ? 'liu-qi-aligned'
          : ['kuai-yue', 'wen-pin'].includes(String(entry.id)) ? 'jingzhou-officials' : null;
      if (typeof entry.id === 'string') knownPersonIds.add(entry.id);
    }
    for (const entry of persons) if (entry.politicalBlocId && !knownPersonIds.has(entry.id)) savedPersons.push(entry);
    const successionOpeningDate = { year: 207, month: 1, day: 1 };
    const eventAlreadyPassed = dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal(successionOpeningDate);
    const savedLiuBiao = savedPersons.find((entry) => isRecord(entry) && entry.id === 'liu-biao');
    const eventAlreadyResolved = parsed.rulerPersonId === 'liu-cong'
      || isRecord(savedLiuBiao) && savedLiuBiao.status === 'deceased' && savedLiuBiao.successorId === 'liu-cong';
    parsed.politicalBlocs = eventAlreadyResolved
      ? initialPoliticalBlocs.map((bloc) => ({
        ...bloc,
        support: clamp(bloc.support + (bloc.id === 'cai-aligned' ? 20 : bloc.id === 'liu-qi-aligned' ? -35 : -10), 0, 100)
      }))
      : initialPoliticalBlocs;
    if (eventAlreadyResolved) {
      const savedLiuQi = savedPersons.find((entry) => isRecord(entry) && entry.id === 'liu-qi');
      if (isRecord(savedLiuQi)) savedLiuQi.loyalty = 0;
    }
    parsed.successionEvent = {
      id: 'cai-intervention-207', status: eventAlreadyResolved ? 'triggered' : eventAlreadyPassed ? 'missed' : 'unseen',
      checkedDate: eventAlreadyResolved || eventAlreadyPassed ? successionOpeningDate : null
    };
    if (!eventAlreadyPassed && isRecord(savedLiuBiao) && savedLiuBiao.status === 'alive') savedLiuBiao.successorId = 'liu-qi';
    parsed.designatedHeirPersonId = parsed.rulerPersonId === 'liu-cong'
      ? 'liu-cong'
      : isRecord(savedLiuBiao) && typeof savedLiuBiao.successorId === 'string' ? savedLiuBiao.successorId : 'liu-qi';
  }
  if (saveVersion < 13) {
    const succession = parsed.successionEvent;
    parsed.historicalEvents = additionalHistoricalEvents.map((event) => {
      const eventDate = { year: event.year, month: event.month, day: event.day };
      const alreadyChecked = dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal(eventDate);
      const successionStatus = event.id === 'cai-intervention-207' && isRecord(succession)
        ? succession.status
        : undefined;
      const status = successionStatus === 'triggered' ? 'triggered'
        : successionStatus === 'missed' ? 'missed'
          : alreadyChecked ? 'missed' : 'unseen';
      return { id: event.id, status, checkedDate: status === 'unseen' ? null : eventDate };
    });
    parsed.randomEventHistory = [];
    if (!savedFactions.some((entry) => isRecord(entry) && entry.id === 'sun-quan')) {
      const sunQuan = factions.find((item) => item.id === 'sun-quan')!;
      savedFactions.push({ ...sunQuan, resources: { gold: 1000, food: 1500 } });
    }
  }
  if (saveVersion < 14) {
    const expandedWorld = createLiubiao196State(196);
    const initialCityById = new Map(expandedWorld.cities.map((item) => [item.id, item]));
    for (const savedCity of savedCities) {
      if (!isRecord(savedCity)) invalid();
      const initialCity = initialCityById.get(String(savedCity.id));
      if (initialCity) {
        savedCity.region = initialCity.region;
        savedCity.x = initialCity.x;
        savedCity.y = initialCity.y;
      }
    }
    const savedCityIds = new Set(savedCities.filter(isRecord).map((item) => item.id));
    for (const initialCity of expandedWorld.cities) {
      if (!savedCityIds.has(initialCity.id)) savedCities.push(initialCity);
    }

    const savedFactionIds = new Set(savedFactions.filter(isRecord).map((item) => item.id));
    for (const initialFaction of expandedWorld.factions) {
      if (!savedFactionIds.has(initialFaction.id)) savedFactions.push(initialFaction);
    }

    const savedPersonIds = new Set(savedPersons.filter(isRecord).map((item) => item.id));
    for (const initialPerson of expandedWorld.persons) {
      if (!savedPersonIds.has(initialPerson.id)) savedPersons.push(initialPerson);
    }
  }
  const savedHistoricalEvents = parsed.historicalEvents;
  const savedRandomEventHistory = parsed.randomEventHistory;
  if (!Array.isArray(savedHistoricalEvents) || !Array.isArray(savedRandomEventHistory)) invalid();
  if (typeof parsed.playerPersonId !== 'string' || typeof parsed.rulerPersonId !== 'string' || typeof parsed.designatedHeirPersonId !== 'string') invalid();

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
    if (!['Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'].includes(String(entry.region)) || typeof entry.ownerFactionId !== 'string' || !factionIds.has(entry.ownerFactionId)) invalid();
    if (![entry.x, entry.y].every((value) => typeof value === 'number' && Number.isFinite(value))) invalid();
    if (!isIntegerInRange(entry.population, 1, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.fort, 0, 100)) invalid();
    if (typeof entry.mobilizedPopulationPercent !== 'number' || !Number.isFinite(entry.mobilizedPopulationPercent) || entry.mobilizedPopulationPercent < 0 || entry.mobilizedPopulationPercent > liubiao196MaxMobilizedPopulationPercent) invalid();
    if (!isIntegerInRange(entry.movableGarrison, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
    cityIds.add(entry.id);
  }

  if (saveVersion < 6) {
    const jingzhouCityIds = new Set(cities.filter((item) => item.region === 'Jingzhou').map((item) => item.id));
    const savedJingzhouCities = savedCities.filter((entry) => isRecord(entry) && jingzhouCityIds.has(String(entry.id)));
    const ambitionCompleted = savedJingzhouCities.length === jingzhouCityIds.size
      && savedJingzhouCities.every((entry) => isRecord(entry) && entry.ownerFactionId === 'liu-biao');
    parsed.ambition = {
      id: 'unify-jingzhou', title: '据有荆州', status: ambitionCompleted ? 'completed' : 'active',
      completedDate: ambitionCompleted ? parsed.date : null
    };
  }
  if (!isRecord(parsed.ambition)) invalid();
  const ambitionForPlayer = parsed.playerPersonId === parsed.rulerPersonId
    ? parsed.ambition.id === 'unify-jingzhou' && parsed.ambition.title === '据有荆州'
    : parsed.ambition.id === 'earn-merit' && parsed.ambition.title === '以功立名';
  if (!ambitionForPlayer) invalid();
  if (!['active', 'completed'].includes(String(parsed.ambition.status))) invalid();
  if (parsed.ambition.status === 'active' && parsed.ambition.completedDate !== null) invalid();
  if (parsed.ambition.status === 'completed' && (!isValidDate(parsed.ambition.completedDate) || dateOrdinal(parsed.ambition.completedDate) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();

  if (saveVersion < 8) {
    const openingDate = { year: 196, month: 2, day: 1 };
    const eventAlreadyPassed = dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal(openingDate);
    parsed.historicalEvent = {
      id: 'jingzhou-tension-196', status: eventAlreadyPassed ? 'missed' : 'unseen',
      checkedDate: eventAlreadyPassed ? openingDate : null, endsDate: null
    };
  }
  if (!isRecord(parsed.historicalEvent) || parsed.historicalEvent.id !== 'jingzhou-tension-196'
    || !['unseen', 'active', 'missed', 'ended'].includes(String(parsed.historicalEvent.status))) invalid();
  const historicalEvent = parsed.historicalEvent;
  const historicalOpeningDate = { year: 196, month: 2, day: 1 };
  if (historicalEvent.status === 'unseen' && (historicalEvent.checkedDate !== null || historicalEvent.endsDate !== null)) invalid();
  if (historicalEvent.status === 'active' || historicalEvent.status === 'ended' || historicalEvent.status === 'missed') {
    if (!isValidDate(historicalEvent.checkedDate) || dateOrdinal(historicalEvent.checkedDate) !== dateOrdinal(historicalOpeningDate)) invalid();
  }
  if (historicalEvent.status === 'missed' && historicalEvent.endsDate !== null) invalid();
  if (historicalEvent.status === 'active' || historicalEvent.status === 'ended') {
    if (!isValidDate(historicalEvent.endsDate) || dateOrdinal(historicalEvent.endsDate) !== dateOrdinal(addYears(historicalEvent.checkedDate as Liubiao196Date, 1))) invalid();
  }
  if (historicalEvent.status === 'active' && dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal(historicalEvent.endsDate as Liubiao196Date)) invalid();
  if (historicalEvent.status === 'ended' && dateOrdinal(parsed.date as Liubiao196Date) < dateOrdinal(historicalEvent.checkedDate as Liubiao196Date)) invalid();

  const personIds = new Set<string>();
  for (const entry of savedPersons) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || personIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId)) invalid();
    if (!['none', 'administrator'].includes(String(entry.office))) invalid();
    if (![entry.leadership, entry.might, entry.intellect, entry.politics, entry.charisma, entry.loyalty].every((value) => isIntegerInRange(value, 0, 100))) invalid();
    if (!['alive', 'deceased'].includes(String(entry.status)) || entry.deathDate !== null && !isValidDate(entry.deathDate)) invalid();
    if (entry.successorId !== null && typeof entry.successorId !== 'string') invalid();
    if (entry.politicalBlocId !== null && !['cai-aligned', 'liu-qi-aligned', 'jingzhou-officials'].includes(String(entry.politicalBlocId))) invalid();
    personIds.add(entry.id);
  }
  if (!personIds.has(parsed.rulerPersonId) || !savedPersons.some((entry) => isRecord(entry) && entry.id === parsed.rulerPersonId && entry.status === 'alive')) invalid();
  if (!personIds.has(parsed.playerPersonId) || !savedPersons.some((entry) => isRecord(entry) && entry.id === parsed.playerPersonId && entry.status === 'alive')) invalid();
  const relationPairs = new Set<string>();
  for (const entry of savedPersonRelations) {
    if (!isRecord(entry) || typeof entry.fromPersonId !== 'string' || !personIds.has(entry.fromPersonId)
      || typeof entry.toPersonId !== 'string' || !personIds.has(entry.toPersonId) || entry.fromPersonId === entry.toPersonId) invalid();
    const pair = `${entry.fromPersonId}:${entry.toPersonId}`;
    if (relationPairs.has(pair) || !isIntegerInRange(entry.favor, 0, 100) || !isIntegerInRange(entry.trust, 0, 100)) invalid();
    relationPairs.add(pair);
  }
  const politicalBlocIds = new Set<string>();
  for (const entry of savedPoliticalBlocs) {
    if (!isRecord(entry) || !['cai-aligned', 'liu-qi-aligned', 'jingzhou-officials'].includes(String(entry.id))
      || politicalBlocIds.has(String(entry.id)) || typeof entry.name !== 'string' || !entry.name) invalid();
    if (typeof entry.leaderPersonId !== 'string' || !personIds.has(entry.leaderPersonId)
      || typeof entry.heirCandidateId !== 'string' || !personIds.has(entry.heirCandidateId)
      || !isIntegerInRange(entry.support, 0, 100)) invalid();
    politicalBlocIds.add(String(entry.id));
  }
  if (politicalBlocIds.size !== initialPoliticalBlocs.length) invalid();
  const designatedHeir = savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.designatedHeirPersonId);
  if (!isRecord(designatedHeir) || designatedHeir.status !== 'alive' || designatedHeir.factionId !== 'liu-biao') invalid();
  if (!isRecord(parsed.successionEvent) || parsed.successionEvent.id !== 'cai-intervention-207'
    || !['unseen', 'triggered', 'missed'].includes(String(parsed.successionEvent.status))) invalid();
  if (parsed.successionEvent.status === 'unseen') {
    if (parsed.successionEvent.checkedDate !== null || dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal({ year: 207, month: 1, day: 1 })) invalid();
  } else if (!isValidDate(parsed.successionEvent.checkedDate)
    || dateOrdinal(parsed.successionEvent.checkedDate) !== dateOrdinal({ year: 207, month: 1, day: 1 })) invalid();
  if (parsed.successionEvent.status === 'triggered' && parsed.designatedHeirPersonId !== 'liu-cong') invalid();

  if (savedHistoricalEvents.length !== additionalHistoricalEvents.length) invalid();
  const historicalEventIds = new Set<string>();
  for (const entry of savedHistoricalEvents) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || historicalEventIds.has(entry.id)
      || !['unseen', 'triggered', 'missed'].includes(String(entry.status))) invalid();
    const definition = additionalHistoricalEvents.find((item) => item.id === entry.id);
    if (!definition) invalid();
    const scheduledDate = { year: definition.year, month: definition.month, day: definition.day };
    if (entry.status === 'unseen') {
      if (entry.checkedDate !== null || dateOrdinal(parsed.date as Liubiao196Date) >= dateOrdinal(scheduledDate)) invalid();
    } else if (!isValidDate(entry.checkedDate) || dateOrdinal(entry.checkedDate) !== dateOrdinal(scheduledDate)
      || dateOrdinal(parsed.date as Liubiao196Date) < dateOrdinal(scheduledDate)) invalid();
    if (entry.id === 'cai-intervention-207' && entry.status !== parsed.successionEvent.status) invalid();
    historicalEventIds.add(entry.id);
  }

  const randomEventIds = new Set(randomEventCatalog.map((item) => item.id));
  for (const entry of savedRandomEventHistory) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !randomEventIds.has(entry.id)
      || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId) || !isValidDate(entry.date)
      || entry.date.day !== 1 || dateOrdinal(entry.date) > dateOrdinal(parsed.date as Liubiao196Date)
      || !['pending', 'resolved'].includes(String(entry.status))) invalid();
    if (entry.status === 'pending') {
      if (entry.choiceId !== null) invalid();
    } else {
      const event = randomEventCatalog.find((item) => item.id === entry.id);
      if (typeof entry.choiceId !== 'string' || !event?.choices.some((item) => item.id === entry.choiceId)) invalid();
    }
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
    if (![entry.infantry, entry.cavalry, entry.navy, entry.food].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER))) invalid();
    const road = liubiao196Roads.find(([from, to]) => from === entry.fromCityId && to === entry.targetCityId || from === entry.targetCityId && to === entry.fromCityId);
    if (!road || !isIntegerInRange(entry.remainingDays, 1, road[2])) invalid();
    campaignIds.add(entry.id);
  }

  const transferIds = new Set<string>();
  for (const entry of savedTransfers) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || transferIds.has(entry.id)) invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.fromCityId !== 'string' || !cityIds.has(entry.fromCityId) || typeof entry.targetCityId !== 'string' || !cityIds.has(entry.targetCityId)) invalid();
    if (!Array.isArray(entry.route) || entry.route.length < 2 || entry.route[0] !== entry.fromCityId || entry.route.at(-1) !== entry.targetCityId
      || !entry.route.every((cityId) => typeof cityId === 'string' && cityIds.has(cityId))) invalid();
    let routeDays = 0;
    for (let index = 1; index < entry.route.length; index += 1) {
      const previousCityId = entry.route[index - 1];
      const nextCityId = entry.route[index];
      const road = liubiao196Roads.find(([from, to]) => from === previousCityId && to === nextCityId || from === nextCityId && to === previousCityId);
      if (!road) invalid();
      routeDays += road[2];
    }
    if (!isIntegerInRange(entry.troops, 1, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.food, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.remainingDays, 1, routeDays)) invalid();
    transferIds.add(entry.id);
  }

  const personTransferIds = new Set<string>();
  const travelingPersonIds = new Set<string>();
  for (const entry of savedPersonTransfers) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || personTransferIds.has(entry.id)) invalid();
    if (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId) || typeof entry.personId !== 'string' || !personIds.has(entry.personId)
      || typeof entry.fromCityId !== 'string' || !cityIds.has(entry.fromCityId) || typeof entry.targetCityId !== 'string' || !cityIds.has(entry.targetCityId)) invalid();
    if (travelingPersonIds.has(entry.personId) || !Array.isArray(entry.route) || entry.route.length < 2
      || entry.route[0] !== entry.fromCityId || entry.route.at(-1) !== entry.targetCityId
      || !entry.route.every((cityId) => typeof cityId === 'string' && cityIds.has(cityId))) invalid();
    const traveler = savedPersons.find((person) => isRecord(person) && person.id === entry.personId);
    if (!isRecord(traveler) || traveler.status !== 'alive' || traveler.factionId !== entry.factionId || traveler.cityId !== entry.fromCityId) invalid();
    let routeDays = 0;
    for (let index = 1; index < entry.route.length; index += 1) {
      const previousCityId = entry.route[index - 1];
      const nextCityId = entry.route[index];
      const road = liubiao196Roads.find(([from, to]) => from === previousCityId && to === nextCityId || from === nextCityId && to === previousCityId);
      if (!road) invalid();
      routeDays += road[2];
    }
    if (!isIntegerInRange(entry.remainingDays, 1, routeDays)) invalid();
    personTransferIds.add(entry.id);
    travelingPersonIds.add(entry.personId);
  }

  const proposalIds = new Set<string>();
  for (const entry of savedProposals) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || proposalIds.has(entry.id)) invalid();
    if (typeof entry.fromFactionId !== 'string' || !factionIds.has(entry.fromFactionId) || typeof entry.toFactionId !== 'string' || !factionIds.has(entry.toFactionId)) invalid();
    if (!['alliance', 'peace', 'marriage'].includes(String(entry.action)) || !['pending', 'withdrawn', 'expired', 'accepted', 'rejected'].includes(String(entry.status))) invalid();
    if (!isValidDate(entry.createdDate) || !isValidDate(entry.expiresDate)) invalid();
    const expectedExpiry = addDays(entry.createdDate, 31);
    if (entry.expiresDate.year !== expectedExpiry.year || entry.expiresDate.month !== expectedExpiry.month || entry.expiresDate.day !== expectedExpiry.day) invalid();
    if (!isIntegerInRange(entry.daysRemaining, 0, 31) || (entry.status === 'pending' && entry.daysRemaining === 0) || (entry.status === 'expired' && entry.daysRemaining !== 0)) invalid();
    const currentOrdinal = dateOrdinal(parsed.date as Liubiao196Date);
    const createdOrdinal = dateOrdinal(entry.createdDate);
    const expiresOrdinal = dateOrdinal(entry.expiresDate);
    if (currentOrdinal < createdOrdinal) invalid();
    if (entry.status === 'pending' && (entry.daysRemaining !== expiresOrdinal - currentOrdinal || entry.daysRemaining <= 0)) invalid();
    if (entry.status === 'expired' && currentOrdinal < expiresOrdinal) invalid();
    if (entry.status === 'accepted' && (entry.fromFactionId === 'liu-biao' || entry.toFactionId !== 'liu-biao')) invalid();
    if (entry.status === 'rejected' && (entry.fromFactionId === 'liu-biao' || entry.toFactionId !== 'liu-biao')) invalid();
    proposalIds.add(entry.id);
  }

  const treatyIds = new Set<string>();
  const treatyPairs = new Set<string>();
  for (const entry of savedTreaties) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || treatyIds.has(entry.id)) invalid();
    if (typeof entry.fromFactionId !== 'string' || !factionIds.has(entry.fromFactionId) || typeof entry.toFactionId !== 'string' || !factionIds.has(entry.toFactionId) || entry.fromFactionId === entry.toFactionId) invalid();
    if (!['alliance', 'peace', 'marriage'].includes(String(entry.kind)) || !isValidDate(entry.formedDate)) invalid();
    if (dateOrdinal(entry.formedDate) > dateOrdinal(parsed.date as Liubiao196Date)) invalid();
    const pairKey = [entry.fromFactionId, entry.toFactionId].sort().join(':') + `:${entry.kind}`;
    if (treatyPairs.has(pairKey)) invalid();
    treatyIds.add(entry.id);
    treatyPairs.add(pairKey);
  }

  const notificationIds = new Set<string>();
  for (const entry of savedNotifications) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || notificationIds.has(entry.id) || typeof entry.title !== 'string') invalid();
    if (!['battle-complete', 'diplomacy', 'event', 'ambition-complete'].includes(String(entry.kind)) || typeof entry.pause !== 'boolean') invalid();
    if (entry.eventDescription !== undefined && typeof entry.eventDescription !== 'string') invalid();
    if (entry.eventChoices !== undefined) {
      const definition = randomEventCatalog.find((item) => item.id === entry.eventId);
      if (entry.kind !== 'event' || !entry.pause || typeof entry.eventDescription !== 'string' || !definition
        || typeof entry.eventCityId !== 'string' || !cityIds.has(entry.eventCityId)
        || !Array.isArray(entry.eventChoices) || entry.eventChoices.length !== definition.choices.length) invalid();
      const eventChoiceIds = new Set<string>();
      for (const choice of entry.eventChoices) {
        if (!isRecord(choice) || typeof choice.id !== 'string' || eventChoiceIds.has(choice.id)
          || typeof choice.label !== 'string' || typeof choice.description !== 'string'
          || !definition.choices.some((item) => item.id === choice.id && item.label === choice.label && item.description === choice.description)) invalid();
        eventChoiceIds.add(choice.id);
      }
      if (!savedRandomEventHistory.some((record) => isRecord(record) && record.id === entry.eventId
        && record.cityId === entry.eventCityId && record.status === 'pending')) invalid();
    } else if (entry.eventId !== undefined || entry.eventCityId !== undefined) invalid();
    if (entry.battleReport !== undefined) {
      const report = entry.battleReport;
      if (entry.kind !== 'battle-complete' || !isRecord(report) || !isValidDate(report.date) || typeof report.won !== 'boolean') invalid();
      if (dateOrdinal(report.date as Liubiao196Date) > dateOrdinal(parsed.date as Liubiao196Date)) invalid();
      for (const field of ['fromCityId', 'targetCityId']) {
        if (typeof report[field] !== 'string' || !cityIds.has(report[field] as string)) invalid();
      }
      for (const field of ['attackerFactionId', 'defenderFactionId']) {
        if (typeof report[field] !== 'string' || !factionIds.has(report[field] as string)) invalid();
      }
      for (const field of ['commanderId', 'deputyId']) {
        if (typeof report[field] !== 'string' || !personIds.has(report[field] as string)) invalid();
      }
      for (const field of ['infantry', 'cavalry', 'navy', 'defenderFixedGarrison', 'defenderMovableGarrison', 'fort']) {
        if (!isIntegerInRange(report[field], 0, Number.MAX_SAFE_INTEGER)) invalid();
      }
      for (const field of ['attackPower', 'defensePower']) {
        if (typeof report[field] !== 'number' || !Number.isFinite(report[field]) || (report[field] as number) < 0) invalid();
      }
      if (report.casualties !== undefined) {
        if (!isRecord(report.casualties)) invalid();
        const troopFields = {
          attackerInfantry: 'infantry', attackerCavalry: 'cavalry', attackerNavy: 'navy',
          defenderFixedGarrison: 'defenderFixedGarrison', defenderMovableGarrison: 'defenderMovableGarrison'
        };
        for (const [lossField, troopField] of Object.entries(troopFields)) {
          if (!isIntegerInRange(report.casualties[lossField], 0, report[troopField] as number)) invalid();
        }
      }
    }
    notificationIds.add(entry.id);
  }
  for (const record of savedRandomEventHistory) {
    if (isRecord(record) && record.status === 'pending'
      && !savedNotifications.some((entry) => isRecord(entry) && entry.eventId === record.id
        && entry.eventCityId === record.cityId && entry.eventChoices !== undefined)) invalid();
  }
  if (!savedLog.every((entry) => typeof entry === 'string')) invalid();

  return parsed as unknown as Liubiao196State;
}