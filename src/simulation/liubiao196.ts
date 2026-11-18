import { normalizeSeed, nextRandom, randomInt } from './rng';
import { additionalHistoricalEvents, randomEventCatalog, type EventEffect } from './eventCatalog';
import { domesticDevelopmentParams } from './generated/domesticDevelopmentParams';

export type Liubiao196Troops = Readonly<{ infantry: number; cavalry: number; navy: number }>;

export function liubiao196TroopsTotal(troops: Liubiao196Troops): number {
  return troops.infantry + troops.cavalry + troops.navy;
}

export type Liubiao196Date = Readonly<{ year: number; month: number; day: number }>;
export type Liubiao196Region = 'Jizhou' | 'Qingzhou' | 'Yanzhou' | 'Yuzhou' | 'Xuzhou' | 'Yangzhou' | 'Jingzhou' | 'Yizhou' | 'Liangzhou';
export type Liubiao196Office = 'none' | 'administrator' | 'strategist' | 'chief-of-staff' | 'principal-clerk' | 'regional-inspector' | 'regional-clerk' | 'staff-officer' | 'general';
export type Liubiao196BlocId = 'cai-aligned' | 'liu-qi-aligned' | 'jingzhou-officials';
export type Liubiao196CivicWorks = Readonly<{
  lastPacifyDate?: Liubiao196Date; lastRelieveDate?: Liubiao196Date;
  lastLevyDate?: Liubiao196Date; lastTrainDate?: Liubiao196Date;
}>;
export type Liubiao196CityWorks = Readonly<{ lastDevelopDate?: Liubiao196Date; lastAgricultureDate?: Liubiao196Date; lastFortifyDate?: Liubiao196Date }>;
export type Liubiao196City = Readonly<{
  id: string; name: string; region: Liubiao196Region; ownerFactionId: string;
  x: number; y: number; population: number; land: number; agriculture: number; fort: number;
  mobilizedPopulationPercent: number; movableGarrison: Liubiao196Troops; fixedGarrison: number;
  training: number; civicWorks: Liubiao196CivicWorks; cityWorks: Liubiao196CityWorks;
}>;
export type Liubiao196Faction = Readonly<{
  id: string; name: string; doctrine: 'wangdao' | 'badao' | 'wodao' | 'local';
  rulerPersonId: string | null; designatedHeirPersonId: string | null;
  resources: Readonly<{ gold: number; food: number }>;
}>;
export type Liubiao196Person = Readonly<{
  id: string; name: string; factionId: string; cityId: string; office: Liubiao196Office;
  sex: 'male' | 'female'; birthYear: number; deathYear: number | null; health: 'healthy' | 'ill' | 'severe';
  reputation: number; spouseId: string | null; concubineIds: readonly string[];
  fatherId: string | null; motherId: string | null; birthOrder: number | null;
  adoptiveParentId: string | null; adoptionDate: Liubiao196Date | null;
  lineage: 'none' | 'legitimate' | 'concubine'; educationFocus: 'civil' | 'martial' | 'strategy' | 'administration' | 'diplomacy' | null;
  nextMemorySequence: number;
  leadership: number; might: number; intellect: number; politics: number; charisma: number; loyalty: number;
  status: 'alive' | 'deceased'; deathDate: Liubiao196Date | null; successorId: string | null;
  politicalBlocId: Liubiao196BlocId | null;
}>;
export type Liubiao196PersonRelation = Readonly<{ fromPersonId: string; toPersonId: string; favor: number; trust: number }>;
export type Liubiao196FamilyRelation = Readonly<{ id: string; personAId: string; personBId: string; kind: 'spouse' | 'concubine' | 'adoption'; formedDate: Liubiao196Date | null; endedDate: Liubiao196Date | null }>;
export type Liubiao196PersonActionCooldown = Readonly<{ actorPersonId: string; targetPersonId: string; action: 'visit' | 'recruit' | 'gift'; lastUsedDate: Liubiao196Date }>;
export type Liubiao196PersonMemory = Readonly<{ id: string; observerPersonId: string; sequence: number; actorPersonId: string | null; targetPersonId: string | null; cityId: string | null; eventType: 'appointment' | 'visit' | 'gift' | 'recruitment' | 'aid' | 'proposal' | 'treaty' | 'break-treaty' | 'attack' | 'occupation' | 'capture' | 'release' | 'execution' | 'succession' | 'marriage' | 'adoption' | 'birth' | 'education' | 'death'; date: Liubiao196Date; source: 'witnessed' | 'visible' | 'public'; importance: 0 | 1 | 2 }>;
export type Liubiao196IntelligenceReport = Readonly<{
  observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: Liubiao196Date;
  source: 'own-city' | 'adjacent-city' | 'person-location'; ownerFactionName: string;
  population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number;
}>;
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
  id: string; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string | null;
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
  trainingAtLaunch: number;
}>;
export type Liubiao196Transfer = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; route: readonly string[];
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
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
  attackerFactionId: string; defenderFactionId: string; commanderId: string; deputyId: string | null;
  infantry: number; cavalry: number; navy: number; attackPower: number; defensePower: number;
  defenderFixedGarrison: number; defenderMovableGarrison: number; fort: number; won: boolean;
  casualties?: Readonly<{
    attackerInfantry: number; attackerCavalry: number; attackerNavy: number;
    defenderFixedGarrison: number; defenderMovableGarrison: number;
  }>;
}>;
export type Liubiao196Notification = Readonly<{
  id: string; kind: 'battle-complete' | 'diplomacy' | 'event' | 'ambition-complete' | 'succession-choice' | 'person-event'; title: string; pause: boolean;
  battleReport?: Liubiao196BattleReport; eventDescription?: string;
  eventId?: string; eventCityId?: string;
  personId?: string; candidatePersonIds?: readonly string[];
  eventChoices?: readonly Readonly<{ id: string; label: string; description: string }>[];
}>;
export type Liubiao196HistoricalEventRecord = Readonly<{
  id: string; status: 'unseen' | 'triggered' | 'missed'; checkedDate: Liubiao196Date | null;
}>;
export type Liubiao196RandomEventRecord = Readonly<{
  id: string; cityId: string; date: Liubiao196Date; choiceId: string | null; status: 'pending' | 'resolved';
}>;
export type Liubiao196Ambition = Readonly<{
  holderPersonId: string;
  id: 'AMB-L-01' | 'AMB-L-02' | 'AMB-L-03' | 'AMB-L-04' | 'AMB-L-05';
  title: string; generatedIdentity: 'ruler'; generatedDate: Liubiao196Date; chain: number;
  targetRegion: Liubiao196Region | null; targetValue: number | null;
  status: 'active' | 'completed' | 'failed'; completedDate: Liubiao196Date | null;
}>;
type Liubiao196LegacyAmbition = Readonly<{
  id: 'unify-jingzhou' | 'earn-merit'; title: string; status: 'active' | 'completed'; completedDate: Liubiao196Date | null;
}>;
export type Liubiao196AmbitionRecord = Readonly<{
  ambition: Liubiao196Ambition; status: 'completed' | 'failed'; resolvedDate: Liubiao196Date;
  reward: Readonly<{ gold: number; food: number; reputation: number; favor: number }>;
}>;
export type Liubiao196Treaty = Readonly<{
  id: string; fromFactionId: string; toFactionId: string; kind: 'alliance' | 'peace' | 'marriage'; formedDate: Liubiao196Date;
}>;
export type Liubiao196HistoricalEvent = Readonly<{
  id: 'jingzhou-tension-196'; status: 'unseen' | 'active' | 'missed' | 'ended';
  checkedDate: Liubiao196Date | null; endsDate: Liubiao196Date | null;
}>;
export type Liubiao196State = Readonly<{
  version: 22; seed: number; rngState: number; date: Liubiao196Date; scenarioId: 's196' | 's200' | 's208'; playerPersonId: string; rulerPersonId: string | null; designatedHeirPersonId: string | null; ambition: Liubiao196Ambition | Liubiao196LegacyAmbition;
  rulerAmbitions: readonly Liubiao196Ambition[]; ambitionHistory: readonly Liubiao196AmbitionRecord[];
  historicalEvent: Liubiao196HistoricalEvent;
  historicalEvents: readonly Liubiao196HistoricalEventRecord[]; randomEventHistory: readonly Liubiao196RandomEventRecord[];
  successionEvent: Liubiao196SuccessionEvent; politicalBlocs: readonly Liubiao196PoliticalBloc[];
  court: Readonly<{ capital: 'changan'; rank: number }>;
  factions: readonly Liubiao196Faction[]; cities: readonly Liubiao196City[];
  persons: readonly Liubiao196Person[]; personRelations: readonly Liubiao196PersonRelation[]; familyHistory: readonly Liubiao196FamilyRelation[]; personActionCooldowns: readonly Liubiao196PersonActionCooldown[]; personMemories: readonly Liubiao196PersonMemory[]; armies: readonly Liubiao196Army[]; campaigns: readonly Liubiao196Campaign[]; transfers: readonly Liubiao196Transfer[]; personTransfers: readonly Liubiao196PersonTransfer[];
  intelligenceReports: readonly Liubiao196IntelligenceReport[];
  proposals: readonly Liubiao196Proposal[]; treaties: readonly Liubiao196Treaty[]; notifications: readonly Liubiao196Notification[];
  log: readonly string[];
}>;
export type Liubiao196AdviserRecommendation = Readonly<{
  adviserPersonId: string; office: Exclude<Liubiao196Office, 'none'>; actionId: string | null;
  command: Liubiao196Command | null; rationale: string; observedDate: Liubiao196Date; risk: 'low' | 'medium' | 'high';
}>;
export const liubiao196MaxMobilizedPopulationPercent = 20;
// [状态: 推断] 训练度参数：依用户 2026-11-15 授权对「待确认」数值做合理推断并落地。
// 非来源核验通过、非用户明确确认具体数值；为本切片单一带类型常量对象，未新建文档读取/生成入口。
export const liubiao196TrainingParams: Readonly<{
  min: number; max: number; initial: number; base: number; divisor: number;
  costGold: number; costFood: number; increment: number; cooldownDays: number; npcThreshold: number;
}> = { min: 0, max: 100, initial: 50, base: 50, divisor: 100, costGold: 120, costFood: 120, increment: 5, cooldownDays: 30, npcThreshold: 60 };
const baseMonthlyPopulationGrowthPercent = 0.15;
const maxLogEntries = 500;

export function isLiubiao196PlayerNotification(state: Liubiao196State, notification: Liubiao196Notification): boolean {
  if (notification.kind === 'succession-choice' || notification.kind === 'person-event') return notification.personId === state.playerPersonId;
  if (notification.kind === 'ambition-complete') return notification.id.startsWith(`ambition-${state.playerPersonId}-`);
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
  | Readonly<{ type: 'choose-successor'; personId: string }>
  | Readonly<{ type: 'marry-person'; targetPersonId: string }>
  | Readonly<{ type: 'take-concubine'; targetPersonId: string }>
  | Readonly<{ type: 'adopt-child'; targetPersonId: string }>
  | Readonly<{ type: 'set-education-focus'; targetPersonId: string; focus: NonNullable<Liubiao196Person['educationFocus']> }>
  | Readonly<{ type: 'designate-heir'; personId: 'liu-qi' | 'liu-cong' }>
  | Readonly<{ type: 'appoint'; factionId: string; personId: string; cityId: string; office: Liubiao196Office }>
  | Readonly<{ type: 'move-person'; factionId: string; personId: string; targetCityId: string }>
  | Readonly<{ type: 'appease-bloc'; blocId: Liubiao196BlocId }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; infantry: number; cavalry: number; officerId: string }>
  | Readonly<{ type: 'train-troops'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'develop-commerce' | 'develop-agriculture'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'recruit-muster'; factionId: string; allocations: readonly Liubiao196RecruitmentAllocation[] }>
  | Readonly<{ type: 'move-garrison'; factionId: string; fromCityId: string; targetCityId: string; officerId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'launch-campaign'; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'propose-diplomacy'; fromFactionId: string; toFactionId: string; action: 'alliance' | 'peace' | 'marriage' }>
  | Readonly<{ type: 'withdraw-diplomacy'; proposalId: string }>
  | Readonly<{ type: 'respond-diplomacy'; proposalId: string; response: 'accept' | 'reject' }>
  | Readonly<{ type: 'acknowledge-notification'; notificationId: string }>
  | Readonly<{ type: 'resolve-random-event'; notificationId: string; choiceId: string }>;

const cities: readonly Omit<Liubiao196City, 'agriculture' | 'cityWorks' | 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison' | 'training' | 'civicWorks'>[] = [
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

const factions: readonly Omit<Liubiao196Faction, 'resources' | 'rulerPersonId' | 'designatedHeirPersonId'>[] = [
  ['liu-biao', '刘表', 'wangdao'], ['zhang-xiu', '张绣', 'badao'], ['huang-zu', '黄祖', 'local'], ['jingnan-gentry', '荆南豪强', 'local'], ['cao-cao', '曹操', 'badao'], ['yuan-shao', '袁绍', 'badao'], ['sun-quan', '孙权', 'wodao'],
  ['liu-bei', '刘备', 'wangdao'], ['yuan-shu', '袁术', 'badao'], ['kong-rong', '孔融', 'local'], ['qingzhou-turbans', '青州黄巾', 'badao'],
  ['lu-bu', '吕布', 'badao'], ['liu-yao', '刘繇', 'local'], ['ma-teng', '马腾', 'badao'], ['han-sui', '韩遂', 'badao'], ['liu-yan', '刘焉', 'local'], ['zhang-lu', '张鲁', 'local'],
  ['he-yi', '何仪', 'badao'], ['huang-shao', '黄邵', 'badao'], ['liu-pi', '刘辟', 'badao'], ['he-man', '何曼', 'badao'],
  ['local-xuchang', '许县地方势力', 'local'], ['local-ruyang', '汝阳地方势力', 'local'], ['local-chen', '陈县地方势力', 'local']
].map(([id, name, doctrine]) => ({ id, name, doctrine: doctrine as Liubiao196Faction['doctrine'] }));

const initialRulers: Readonly<Record<string, string>> = {
  'liu-biao': 'liu-biao', 'zhang-xiu': 'zhang-xiu', 'huang-zu': 'huang-zu', 'jingnan-gentry': 'jingnan-commander',
  'cao-cao': 'cao-cao', 'yuan-shao': 'yuan-shao', 'sun-quan': 'sun-quan', 'liu-bei': 'liu-bei', 'yuan-shu': 'yuan-shu',
  'kong-rong': 'kong-rong', 'qingzhou-turbans': 'qingzhou-commander', 'lu-bu': 'lu-bu', 'liu-yao': 'liu-yao',
  'ma-teng': 'ma-teng', 'han-sui': 'han-sui', 'liu-yan': 'liu-yan', 'zhang-lu': 'zhang-lu'
};
const initialHeirs: Readonly<Record<string, string>> = { 'liu-biao': 'liu-qi' };
const initialFamilyHistory: readonly Liubiao196FamilyRelation[] = [
  { id: 'family-spouse-cai-lady-liu-biao', personAId: 'cai-lady', personBId: 'liu-biao', kind: 'spouse', formedDate: null, endedDate: null }
];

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
  return isJingzhouTensionActive(state) ? baseFood + Math.ceil(baseFood / 10) : baseFood;
}

const personLifeData: Readonly<Record<string, Readonly<{ sex: 'male' | 'female'; birthYear: number; deathYear: number | null }>>> = {
  'liu-biao': { sex: 'male', birthYear: 142, deathYear: 208 }, 'cai-mao': { sex: 'male', birthYear: 158, deathYear: null },
  'kuai-yue': { sex: 'male', birthYear: 155, deathYear: 214 }, 'huang-zu': { sex: 'male', birthYear: 150, deathYear: 208 },
  'wen-pin': { sex: 'male', birthYear: 165, deathYear: 226 }, 'cai-lady': { sex: 'female', birthYear: 165, deathYear: null },
  'liu-qi': { sex: 'male', birthYear: 170, deathYear: 209 }, 'liu-cong': { sex: 'male', birthYear: 176, deathYear: null },
  'zhang-xiu': { sex: 'male', birthYear: 165, deathYear: 207 }, 'jia-xu': { sex: 'male', birthYear: 147, deathYear: 223 },
  'hu-che-er': { sex: 'male', birthYear: 170, deathYear: null }, 'jingnan-commander': { sex: 'male', birthYear: 155, deathYear: null },
  'jingnan-officer': { sex: 'male', birthYear: 160, deathYear: null }, 'liu-bei': { sex: 'male', birthYear: 161, deathYear: 223 },
  'cao-cao': { sex: 'male', birthYear: 155, deathYear: 220 }, 'yuan-shao': { sex: 'male', birthYear: 154, deathYear: 202 },
  'sun-quan': { sex: 'male', birthYear: 182, deathYear: 252 }, 'yuan-shu': { sex: 'male', birthYear: 155, deathYear: 199 },
  'kong-rong': { sex: 'male', birthYear: 153, deathYear: 208 }, 'lu-bu': { sex: 'male', birthYear: 161, deathYear: 199 },
  'liu-yao': { sex: 'male', birthYear: 157, deathYear: 198 }, 'ma-teng': { sex: 'male', birthYear: 155, deathYear: 212 },
  'han-sui': { sex: 'male', birthYear: 140, deathYear: 215 }, 'liu-yan': { sex: 'male', birthYear: 145, deathYear: null },
  'zhang-lu': { sex: 'male', birthYear: 155, deathYear: 216 }, 'qingzhou-commander': { sex: 'male', birthYear: 160, deathYear: null }
};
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
  ...personLifeData[String(id)], health: 'healthy' as const,
  reputation: Number(charisma) * 2 + (initialRulers[String(factionId)] === String(id) ? cities.filter((item) => item.ownerFactionId === String(factionId)).length * 20 : 0),
  spouseId: id === 'liu-biao' ? 'cai-lady' : id === 'cai-lady' ? 'liu-biao' : null, concubineIds: [],
  fatherId: null, motherId: null, birthOrder: null, adoptiveParentId: null, adoptionDate: null,
  lineage: 'none' as const, educationFocus: null, nextMemorySequence: 1,
  leadership: Number(leadership), might: Number(might), intellect: Number(intellect), politics: Number(politics), charisma: Number(charisma), loyalty: Number(loyalty),
  status: 'alive' as const, deathDate: null,
  successorId: id === 'liu-biao' ? 'liu-qi' : null,
  politicalBlocId: id === 'cai-mao' || id === 'cai-lady' || id === 'liu-cong' ? 'cai-aligned' as const
    : id === 'liu-qi' ? 'liu-qi-aligned' as const
      : ['kuai-yue', 'wen-pin'].includes(String(id)) ? 'jingzhou-officials' as const : null
}));
const successionHeirs: Readonly<Record<string, Liubiao196Person>> = {
  'liu-qi': persons.find((item) => item.id === 'liu-qi')!,
  'liu-cong': {
    id: 'liu-cong', name: '刘琮', factionId: 'liu-biao', cityId: 'xiangyang', office: 'none',
    ...personLifeData['liu-cong'], health: 'healthy', reputation: 130, spouseId: null, concubineIds: [],
    fatherId: null, motherId: null, birthOrder: null, adoptiveParentId: null, adoptionDate: null,
    lineage: 'none', educationFocus: null, nextMemorySequence: 1,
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
export function getLiubiao196PersonAge(person: Pick<Liubiao196Person, 'birthYear'>, date: Liubiao196Date) {
  return date.year - person.birthYear;
}

export function getLiubiao196EffectiveAttribute(person: Pick<Liubiao196Person, 'health'> & Record<'leadership' | 'might' | 'intellect' | 'politics', number>, attribute: 'leadership' | 'might' | 'intellect' | 'politics') {
  const scale = person.health === 'ill' ? 0.8 : person.health === 'severe' ? 0.5 : 1;
  return Math.floor(person[attribute] * scale);
}

export function getLiubiao196HealthOutcome(
  person: Pick<Liubiao196Person, 'birthYear' | 'deathYear' | 'health'>,
  date: Liubiao196Date,
  roll: number
): Readonly<{ health: Liubiao196Person['health']; dies: boolean }> {
  if (!Number.isInteger(roll) || roll < 0 || roll >= 10000) throw new RangeError('health roll must be an integer from zero to 9999');
  const age = getLiubiao196PersonAge(person, date);
  const reachedDeathYear = person.deathYear !== null ? date.year >= person.deathYear : date.year >= person.birthYear + 65;
  if (person.health === 'healthy') {
    const incidence = reachedDeathYear ? 2000 : age < 40 ? 30 : age < 50 ? 60 : age < 60 ? 120 : age < 70 ? 250 : 500;
    return { health: roll < incidence ? 'ill' : 'healthy', dies: false };
  }
  if (person.health === 'ill') {
    const severeRate = reachedDeathYear ? 4000 : 1500;
    if (roll < 3000) return { health: 'healthy', dies: false };
    if (roll < 3000 + severeRate) return { health: 'severe', dies: false };
    return { health: 'ill', dies: false };
  }
  const baseDeathRate = age < 50 ? 1000 : age < 60 ? 2000 : age < 70 ? 3000 : 4000;
  const deathRate = reachedDeathYear ? Math.min(10000, baseDeathRate * 2) : baseDeathRate;
  if (roll < deathRate) return { health: 'severe', dies: true };
  if (roll < deathRate + 2000) return { health: 'ill', dies: false };
  return { health: 'severe', dies: false };
}

// 攻方战力 / 守方防御共享公式（UI 预览与模拟结算共用，避免重复计算）。
// 训练度乘数只作用于可调守军；初值 50 → 乘数 1.0 → 既有战斗零回归。
export function liubiao196AttackPower(troops: number, commander: Liubiao196Person, training: number) {
  const multiplier = 1 + (training - liubiao196TrainingParams.base) / liubiao196TrainingParams.divisor;
  return Math.floor(troops * (1 + getLiubiao196EffectiveAttribute(commander, 'leadership') / 100) * multiplier);
}
function minimumWinningTroops(defense: number, commander: Liubiao196Person, training: number) {
  let troops = Math.max(1, Math.ceil(defense / (1 + commander.leadership / 100)));
  while (liubiao196AttackPower(troops, commander, training) < defense) troops += 1;
  while (troops > 1 && liubiao196AttackPower(troops - 1, commander, training) >= defense) troops -= 1;
  return troops;
}
export function liubiao196CityDefense(target: Liubiao196City) {
  const multiplier = 1 + (target.training - liubiao196TrainingParams.base) / liubiao196TrainingParams.divisor;
  return target.fixedGarrison
    + Math.floor(liubiao196TroopsTotal(target.movableGarrison) * multiplier)
    + Math.floor(target.fixedGarrison * target.fort / 100);
}
// 训练执行者：该城太守或该势力君主，且满足驻城资格（存活、年满 16、未在途、非重病、驻城）。
export function getLiubiao196TrainTroopsOfficers(state: Liubiao196State, factionId: string, cityId: string) {
  const owner = state.factions.find((item) => item.id === factionId);
  return getLiubiao196CityActionPersons(state, factionId, cityId)
    .filter((item) => (item.office === 'administrator' && item.cityId === cityId) || item.id === owner?.rulerPersonId)
    .sort((first, second) => first.id.localeCompare(second.id));
}
// 同城训练冷却剩余（按 dateOrdinal 差）；恰好 30 日返回 0（允许），29 日返回 1（拒绝）。
export function getLiubiao196TrainingCooldownRemaining(state: Liubiao196State, city: Liubiao196City) {
  const last = city.civicWorks.lastTrainDate;
  if (!last) return 0;
  return Math.max(0, liubiao196TrainingParams.cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
}

export function getLiubiao196DevelopmentOfficers(state: Liubiao196State, factionId: string, cityId: string) {
  const owner = state.factions.find((item) => item.id === factionId);
  return getLiubiao196CityActionPersons(state, factionId, cityId)
    .filter((item) => (item.office === 'administrator' && item.cityId === cityId) || item.id === owner?.rulerPersonId)
    .sort((first, second) => first.id.localeCompare(second.id));
}

export function getLiubiao196DevelopmentCooldownRemaining(state: Liubiao196State, city: Liubiao196City, kind: 'commerce' | 'agriculture') {
  const last = kind === 'commerce' ? city.cityWorks.lastDevelopDate : city.cityWorks.lastAgricultureDate;
  if (!last) return 0;
  return Math.max(0, domesticDevelopmentParams[kind].cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
}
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

export function getLiubiao196CityYields(city: Pick<Liubiao196City, 'population' | 'land'> & Partial<Pick<Liubiao196City, 'agriculture'>>, governorPolitics?: number) {
  void governorPolitics;
  return {
    gold: Math.floor(city.population / 1000) + city.land * domesticDevelopmentParams.commerce.monthlyYieldPerLevel,
    food: Math.floor(city.population / 1000) + (city.agriculture ?? 0) * domesticDevelopmentParams.agriculture.monthlyYieldPerLevel
  };
}

export function getLiubiao196CampaignFoodRequirement(
  state: Liubiao196State,
  fromCityId: string,
  targetCityId: string,
  troops: number
) {
  const road = liubiao196Roads.find(([from, to]) => from === fromCityId && to === targetCityId || from === targetCityId && to === fromCityId);
  if (!road) throw new Error('Campaign food requirement requires adjacent cities');
  const minimumFood = Math.max(0, Math.ceil(troops * road[2]));
  return isJingzhouTensionActive(state) ? minimumFood + Math.ceil(minimumFood / 10) : minimumFood;
}

export function getLiubiao196CityAutumnHarvest(city: Pick<Liubiao196City, 'population'>) {
  return Math.floor(city.population / 1000) * 2;
}

type RulerAmbitionCandidate = Readonly<{
  id: Liubiao196Ambition['id']; title: string; weight: number;
  targetRegion: Liubiao196Region | null; targetValue: number | null;
}>;

const rulerAmbitionDefinitions: readonly Readonly<{ id: Liubiao196Ambition['id']; title: string; weight: number }>[] = [
  { id: 'AMB-L-01', title: '据有一州', weight: 4 },
  { id: 'AMB-L-02', title: '开疆拓土', weight: 3 },
  { id: 'AMB-L-03', title: '广积粮草', weight: 2 },
  { id: 'AMB-L-04', title: '合纵连横', weight: 1 },
  { id: 'AMB-L-05', title: '威震天下', weight: 2 }
];

function factionForPerson(state: Liubiao196State, personId: string) {
  const holder = state.persons.find((item) => item.id === personId);
  return holder ? state.factions.find((item) => item.id === holder.factionId) : undefined;
}

function getRulerCandidate(state: Liubiao196State, holderPersonId: string, id: Liubiao196Ambition['id']): RulerAmbitionCandidate | null {
  const holder = state.persons.find((item) => item.id === holderPersonId);
  const owner = factionForPerson(state, holderPersonId);
  if (!holder || !owner) return null;
  const ownedCities = state.cities.filter((item) => item.ownerFactionId === owner.id);
  if (id === 'AMB-L-01') {
    const regionCounts = new Map<Liubiao196Region, number>();
    for (const city of state.cities) if (ownedCities.some((owned) => owned.id === city.id)) {
      regionCounts.set(city.region, (regionCounts.get(city.region) ?? 0) + 1);
    }
    const incompleteRegions = [...regionCounts.entries()]
      .filter(([region, count]) => count < state.cities.filter((city) => city.region === region).length)
      .sort((first, second) => second[1] - first[1] || state.cities.findIndex((city) => city.region === first[0]) - state.cities.findIndex((city) => city.region === second[0]));
    const region = incompleteRegions[0]?.[0];
    if (!region) return null;
    return { ...rulerAmbitionDefinitions[0]!, targetRegion: region, targetValue: null };
  }
  if (id === 'AMB-L-02') {
    const previousTargets = state.ambitionHistory.filter((record) => record.ambition.holderPersonId === holderPersonId && record.ambition.id === id)
      .map((record) => record.ambition.targetValue ?? 0);
    return { ...rulerAmbitionDefinitions[1]!, targetRegion: null, targetValue: Math.max(ownedCities.length + 2, (previousTargets.at(-1) ?? 0) + 2) };
  }
  if (id === 'AMB-L-03') return { ...rulerAmbitionDefinitions[2]!, targetRegion: null, targetValue: owner.resources.food + 3000 };
  if (id === 'AMB-L-04') {
    const eligibleFaction = state.factions.some((other) => other.id !== owner.id && other.doctrine !== 'badao'
      && !state.treaties.some((treaty) => treaty.kind === 'alliance'
        && (treaty.fromFactionId === owner.id && treaty.toFactionId === other.id || treaty.fromFactionId === other.id && treaty.toFactionId === owner.id)));
    if (!eligibleFaction) return null;
    const alliances = state.treaties.filter((treaty) => treaty.kind === 'alliance' && (treaty.fromFactionId === owner.id || treaty.toFactionId === owner.id)).length;
    return { ...rulerAmbitionDefinitions[3]!, targetRegion: null, targetValue: alliances + 1 };
  }
  if (id === 'AMB-L-05') {
    if (holder.reputation >= 1000) return null;
    return { ...rulerAmbitionDefinitions[4]!, targetRegion: null, targetValue: Math.min(1000, holder.reputation + 150) };
  }
  return null;
}

function rulerAmbitionIsComplete(state: Liubiao196State, ambition: Liubiao196Ambition) {
  const holder = state.persons.find((item) => item.id === ambition.holderPersonId);
  const owner = factionForPerson(state, ambition.holderPersonId);
  if (!holder || !owner) return false;
  if (ambition.id === 'AMB-L-01' && ambition.targetRegion) {
    const regionCities = state.cities.filter((city) => city.region === ambition.targetRegion);
    return regionCities.length > 0 && regionCities.every((city) => city.ownerFactionId === owner.id);
  }
  if (ambition.id === 'AMB-L-02') return state.cities.filter((city) => city.ownerFactionId === owner.id).length >= (ambition.targetValue ?? Number.MAX_SAFE_INTEGER);
  if (ambition.id === 'AMB-L-03') return owner.resources.food >= (ambition.targetValue ?? Number.MAX_SAFE_INTEGER);
  if (ambition.id === 'AMB-L-04') {
    const alliances = state.treaties.filter((treaty) => treaty.kind === 'alliance' && (treaty.fromFactionId === owner.id || treaty.toFactionId === owner.id)).length;
    return alliances >= (ambition.targetValue ?? Number.MAX_SAFE_INTEGER);
  }
  if (ambition.id === 'AMB-L-05') return holder.reputation >= (ambition.targetValue ?? Number.MAX_SAFE_INTEGER);
  return false;
}

export function getLiubiao196AmbitionReward(id: Liubiao196Ambition['id']) {
  switch (id) {
    case 'AMB-L-01': return { gold: 600, food: 1200, reputation: 100, favor: 0 };
    case 'AMB-L-02': return { gold: 400, food: 800, reputation: 50, favor: 0 };
    case 'AMB-L-03': return { gold: 300, food: 0, reputation: 30, favor: 0 };
    case 'AMB-L-04': return { gold: 300, food: 300, reputation: 40, favor: 0 };
    case 'AMB-L-05': return { gold: 200, food: 400, reputation: 0, favor: 0 };
  }
}

function generateRulerAmbition(
  state: Liubiao196State, holderPersonId: string, chain: number, previousId: Liubiao196Ambition['id'] | null,
  generatedDate: Liubiao196Date
): Readonly<{ ambition: Liubiao196Ambition; rngState: number }> {
  const candidates = rulerAmbitionDefinitions.flatMap((definition) => {
    const candidate = getRulerCandidate(state, holderPersonId, definition.id);
    return candidate && !rulerAmbitionIsComplete(state, { ...candidate, holderPersonId, generatedIdentity: 'ruler', generatedDate, chain, status: 'active', completedDate: null })
      ? [candidate] : [];
  });
  let eligible = candidates.filter((candidate) => candidate.id !== previousId);
  if (eligible.length === 0) eligible = candidates;
  if (eligible.length === 0) {
    const fallback = getRulerCandidate(state, holderPersonId, 'AMB-L-05');
    if (fallback) eligible = [fallback];
  }
  const totalWeight = eligible.reduce((total, candidate) => total + candidate.weight, 0);
  const [roll, rng] = randomInt(state.rngState, totalWeight);
  let remaining = roll;
  const selected = eligible.find((candidate) => {
    remaining -= candidate.weight;
    return remaining < 0;
  });
  if (!selected) throw new Error('Unable to generate an ambition from an empty candidate set');
  return {
    ambition: {
      holderPersonId, id: selected.id, title: selected.title, generatedIdentity: 'ruler', generatedDate: { ...generatedDate }, chain,
      targetRegion: selected.targetRegion, targetValue: selected.targetValue, status: 'active', completedDate: null
    },
    rngState: rng.state
  };
}

function getHistoricalRulerAmbition(state: Liubiao196State, holderPersonId: string): RulerAmbitionCandidate | null {
  const initial: Readonly<Record<string, Readonly<{ id: Liubiao196Ambition['id']; region?: Liubiao196Region; targetValue?: number }>>> = {
    'cao-cao': { id: 'AMB-L-01', region: 'Yuzhou' },
    'yuan-shao': { id: 'AMB-L-01', region: 'Qingzhou' },
    'sun-quan': { id: 'AMB-L-01', region: 'Yangzhou' },
    'liu-bei': { id: 'AMB-L-02', targetValue: 3 }
  };
  const historical = initial[holderPersonId];
  if (!historical) return null;
  const definition = rulerAmbitionDefinitions.find((item) => item.id === historical.id)!;
  const targetRegion = historical.region ?? null;
  const targetValue = historical.targetValue ?? null;
  const candidate = { ...definition, targetRegion, targetValue };
  return rulerAmbitionIsComplete(state, {
    ...candidate, holderPersonId, generatedIdentity: 'ruler', generatedDate: state.date, chain: 1,
    status: 'active', completedDate: null
  }) ? null : candidate;
}

function ensureRulerAmbitions(state: Liubiao196State, useHistoricalAmbitions = false): Liubiao196State {
  let next = {
    ...state,
    rulerAmbitions: state.rulerAmbitions.filter((ambition) => {
      const owner = factionForPerson(state, ambition.holderPersonId);
      return ambition.holderPersonId !== state.playerPersonId && owner?.rulerPersonId === ambition.holderPersonId;
    })
  };
  const rulers = next.factions.map((owner) => owner.rulerPersonId)
    .filter((personId): personId is string => personId !== null && personId !== state.playerPersonId
      && next.persons.some((person) => person.id === personId && person.status === 'alive'))
    .sort((first, second) => first.localeCompare(second));
  for (const holderPersonId of rulers) {
    if (next.rulerAmbitions.some((ambition) => ambition.holderPersonId === holderPersonId)) continue;
    const history = next.ambitionHistory.filter((record) => record.ambition.holderPersonId === holderPersonId);
    const chain = history.filter((record) => record.status === 'completed').length + 1;
    const previousId = history.at(-1)?.ambition.id ?? null;
    const historical = useHistoricalAmbitions ? getHistoricalRulerAmbition(next, holderPersonId) : null;
    if (historical) {
      next = { ...next, rulerAmbitions: [...next.rulerAmbitions, {
        holderPersonId, id: historical.id, title: historical.title, generatedIdentity: 'ruler',
        generatedDate: { ...next.date }, chain, targetRegion: historical.targetRegion, targetValue: historical.targetValue,
        status: 'active', completedDate: null
      }] };
    } else {
      const generated = generateRulerAmbition(next, holderPersonId, chain, previousId, next.date);
      next = { ...next, rulerAmbitions: [...next.rulerAmbitions, generated.ambition], rngState: generated.rngState };
    }
  }
  return next;
}

function initializeRulerAmbitions(state: Liubiao196State, useHistoricalAmbitions = false): Liubiao196State {
  return ensureRulerAmbitions({ ...state, rulerAmbitions: [] }, useHistoricalAmbitions);
}

export function getLiubiao196AmbitionProgress(state: Liubiao196State, ambition: Liubiao196Ambition | Liubiao196LegacyAmbition) {
  if (!('holderPersonId' in ambition)) return { current: 0, target: 0 };
  const holder = state.persons.find((item) => item.id === ambition.holderPersonId);
  const owner = factionForPerson(state, ambition.holderPersonId);
  if (!holder || !owner) return { current: 0, target: ambition.targetValue ?? 0 };
  if (ambition.id === 'AMB-L-01' && ambition.targetRegion) {
    return {
      current: state.cities.filter((city) => city.ownerFactionId === owner.id && city.region === ambition.targetRegion).length,
      target: state.cities.filter((city) => city.region === ambition.targetRegion).length
    };
  }
  if (ambition.id === 'AMB-L-02') return { current: state.cities.filter((city) => city.ownerFactionId === owner.id).length, target: ambition.targetValue ?? 0 };
  if (ambition.id === 'AMB-L-03') return { current: owner.resources.food, target: ambition.targetValue ?? 0 };
  if (ambition.id === 'AMB-L-04') return {
    current: state.treaties.filter((treaty) => treaty.kind === 'alliance' && (treaty.fromFactionId === owner.id || treaty.toFactionId === owner.id)).length,
    target: ambition.targetValue ?? 0
  };
  if (ambition.id === 'AMB-L-05') return { current: holder.reputation, target: ambition.targetValue ?? 0 };
  return { current: 0, target: ambition.targetValue ?? 0 };
}

function settleDailyAmbitions(state: Liubiao196State): Liubiao196State {
  const ordered = [state.ambition, ...state.rulerAmbitions]
    .filter((ambition): ambition is Liubiao196Ambition => 'holderPersonId' in ambition)
    .filter((ambition, index, ambitions) => ambitions.findIndex((entry) => entry.holderPersonId === ambition.holderPersonId) === index)
    .sort((first, second) => first.holderPersonId === state.playerPersonId ? -1
      : second.holderPersonId === state.playerPersonId ? 1 : first.holderPersonId.localeCompare(second.holderPersonId));
  let next = state;
  for (const ambition of ordered) {
    const holder = next.persons.find((person) => person.id === ambition.holderPersonId);
    if (!holder || holder.status !== 'alive') {
      if (ambition.holderPersonId === next.playerPersonId && ambition.status === 'active') {
        const terminated = { ...ambition, status: 'failed' as const, completedDate: null };
        next = {
          ...next, ambition: terminated,
          ambitionHistory: [...next.ambitionHistory, {
            ambition: terminated, status: 'failed', resolvedDate: { ...next.date },
            reward: { gold: 0, food: 0, reputation: 0, favor: 0 }
          }]
        };
      } else if (ambition.holderPersonId !== next.playerPersonId) {
        next = { ...next, rulerAmbitions: next.rulerAmbitions.filter((item) => item.holderPersonId !== ambition.holderPersonId) };
      }
      continue;
    }
    const owner = factionForPerson(next, holder.id);
    const isRuler = owner?.rulerPersonId === holder.id;
    const completed = rulerAmbitionIsComplete(next, ambition);
    const identityChanged = !isRuler;
    if (!completed && !identityChanged) continue;

    const reward = completed ? getLiubiao196AmbitionReward(ambition.id) : { gold: 0, food: 0, reputation: 0, favor: 0 };
    const resolvedAmbition = { ...ambition, status: completed ? 'completed' as const : 'failed' as const, completedDate: completed ? { ...next.date } : null };
    const historyRecord: Liubiao196AmbitionRecord = {
      ambition: resolvedAmbition, status: completed ? 'completed' : 'failed', resolvedDate: { ...next.date },
      reward: { gold: reward.gold, food: reward.food, reputation: reward.reputation, favor: reward.favor }
    };
    const awardsResources = completed && isRuler && owner;
    next = {
      ...next,
      persons: next.persons.map((person) => person.id === holder.id
        ? { ...person, reputation: Math.max(0, Math.min(1000, person.reputation + reward.reputation)) }
        : person),
      factions: awardsResources ? next.factions.map((faction) => faction.id === owner.id
        ? { ...faction, resources: { gold: faction.resources.gold + reward.gold, food: faction.resources.food + reward.food } }
        : faction) : next.factions,
      personRelations: completed && reward.favor > 0 && owner?.rulerPersonId
        ? adjustPersonRelation(next.personRelations, owner.rulerPersonId, holder.id, reward.favor, 0)
        : next.personRelations,
      ambitionHistory: [...next.ambitionHistory, historyRecord]
    };

    const chain = completed ? ambition.chain + 1 : ambition.chain;
    const generated = isRuler ? generateRulerAmbition(next, holder.id, chain, ambition.id, next.date) : null;
    if (generated) next = { ...next, rngState: generated.rngState };
    if (holder.id === next.playerPersonId) {
      const nextAmbition: Liubiao196Ambition | Liubiao196LegacyAmbition = generated?.ambition ?? {
        id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null
      };
      next = { ...next, ambition: nextAmbition };
      if (completed || identityChanged) {
        const rewardText = [
          reward.gold ? `金钱 +${reward.gold}` : '',
          reward.food ? `粮草 +${reward.food}` : '',
          reward.reputation ? `名望 +${reward.reputation}` : '',
          reward.favor ? `君主好感 +${reward.favor}` : ''
        ].filter(Boolean).join('、');
        next = {
          ...next,
          notifications: [...next.notifications, {
            id: `ambition-${holder.id}-${dateOrdinal(next.date)}-${next.ambitionHistory.length}`,
            kind: 'ambition-complete',
            title: completed
              ? `${ambition.title}达成：${rewardText || '无奖励'}；新野望：${nextAmbition.title}`
              : `${ambition.title}因身份改变而失效；新野望：${nextAmbition.title}`,
            pause: true
          }]
        };
      }
    } else if (generated) {
      next = {
        ...next,
        rulerAmbitions: [...next.rulerAmbitions.filter((item) => item.holderPersonId !== holder.id), generated.ambition]
      };
    } else {
      next = { ...next, rulerAmbitions: next.rulerAmbitions.filter((item) => item.holderPersonId !== holder.id) };
    }
    if (holder.id !== next.playerPersonId) {
      const rewardText = [
        reward.gold ? `金钱 +${reward.gold}` : '',
        reward.food ? `粮草 +${reward.food}` : '',
        reward.reputation ? `名望 +${reward.reputation}` : ''
      ].filter(Boolean).join('、');
      next = {
        ...next,
        notifications: [...next.notifications, {
          id: `ambition-${holder.id}-${dateOrdinal(next.date)}-${next.ambitionHistory.length}`,
          kind: 'ambition-complete',
          title: completed
            ? `${holder.name}达成野望“${ambition.title}”：${rewardText || '无奖励'}。`
            : `${holder.name}的野望“${ambition.title}”因身份改变而失效。`,
          pause: false
        }]
      };
    }
    const logMessage = completed
      ? `${holder.name}达成野望“${ambition.title}”。`
      : `${holder.name}的野望“${ambition.title}”因身份改变而失效。`;
    next = { ...next, log: [...next.log, logMessage] };
  }
  return ensureRulerAmbitions(next);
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

export function getLiubiao196NextMonthCityProjection(
  city: Liubiao196City,
  frontierTension = false
) {
  const population = city.population + Math.floor(
    city.population * getLiubiao196CityMonthlyPopulationGrowthRate(city, frontierTension) / 100
  );
  return { population, yields: getLiubiao196CityYields({ ...city, population }) };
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
  const eligibleCities = state.cities.filter((item) => item.ownerFactionId === factionId && (!includedCities || includedCities.has(item.id))
    && getLiubiao196CityActionPersons(state, factionId, item.id).length > 0);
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
  const initial: Liubiao196State = {
    version: 22, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, scenarioId: 's196', playerPersonId: 'liu-biao', rulerPersonId: 'liu-biao', designatedHeirPersonId: 'liu-qi',
    ambition: {
      holderPersonId: 'liu-biao', id: 'AMB-L-01', title: '据有一州', generatedIdentity: 'ruler',
      generatedDate: { year: 196, month: 1, day: 1 }, chain: 1, targetRegion: 'Jingzhou',
      targetValue: null, status: 'active', completedDate: null
    },
    rulerAmbitions: [], ambitionHistory: [],
    historicalEvent: { id: 'jingzhou-tension-196', status: 'unseen', checkedDate: null, endsDate: null },
    historicalEvents: additionalHistoricalEvents.map((event) => ({ id: event.id, status: 'unseen', checkedDate: null })),
    randomEventHistory: [],
    successionEvent: { id: 'cai-intervention-207', status: 'unseen', checkedDate: null },
    politicalBlocs: initialPoliticalBlocs,
    court: { capital: 'changan', rank: 1 },
    factions: factions.map((item) => ({
      ...item,
      rulerPersonId: initialRulers[item.id] ?? null,
      designatedHeirPersonId: initialHeirs[item.id] ?? null,
      resources: item.id === 'liu-biao' ? { gold: 1200, food: 2400 }
        : item.id === 'zhang-xiu' ? { gold: 1000, food: 2600 }
          : item.id === 'huang-zu' || item.id === 'jingnan-gentry' ? { gold: 1000, food: 1800 }
          : { gold: 1000, food: 1500 }
    })),
    cities: cities.map((item) => ({ ...item, agriculture: domesticDevelopmentParams.agriculture.initialLevel, mobilizedPopulationPercent: 0, movableGarrison: emptyTroops(), fixedGarrison: 300, training: liubiao196TrainingParams.initial, civicWorks: {}, cityWorks: {} })),
    persons: persons.map((item) => ({ ...item, concubineIds: [...item.concubineIds] })), personRelations: [], familyHistory: initialFamilyHistory.map((item) => ({ ...item })),
    personActionCooldowns: [], personMemories: [], armies: [], campaigns: [], transfers: [], personTransfers: [], intelligenceReports: [], proposals: [], treaties: [], notifications: [], log: ['196年1月1日：刘表势力开始经营。']
  };
  return refreshLiubiao196Intelligence(initializeRulerAmbitions(initial, true));
}

function emptyTroops(): Liubiao196Troops { return { infantry: 0, cavalry: 0, navy: 0 }; }

function isValidTroopComposition(troops: Liubiao196Troops): boolean {
  return [troops.infantry, troops.cavalry, troops.navy].every(
    (value) => typeof value === 'number' && Number.isInteger(value) && value >= 0
  );
}

// 玩家、NPC、顾问建议与历史出征/调兵共用的按兵种独立校验入口。
function hasSufficientGarrison(city: Liubiao196City, troops: Liubiao196Troops): boolean {
  return isValidTroopComposition(troops)
    && troops.infantry <= city.movableGarrison.infantry
    && troops.cavalry <= city.movableGarrison.cavalry
    && troops.navy <= city.movableGarrison.navy;
}

function subtractGarrison(city: Liubiao196City, troops: Liubiao196Troops): Liubiao196City {
  return {
    ...city,
    movableGarrison: {
      infantry: city.movableGarrison.infantry - troops.infantry,
      cavalry: city.movableGarrison.cavalry - troops.cavalry,
      navy: city.movableGarrison.navy - troops.navy
    }
  };
}

function addTroops(garrison: Liubiao196Troops, troops: Liubiao196Troops): Liubiao196Troops {
  return {
    infantry: garrison.infantry + troops.infantry,
    cavalry: garrison.cavalry + troops.cavalry,
    navy: garrison.navy + troops.navy
  };
}

function addGarrison(city: Liubiao196City, troops: Liubiao196Troops): Liubiao196City {
  return { ...city, movableGarrison: addTroops(city.movableGarrison, troops) };
}

// 按步→骑→水军固定顺序，生成每一兵种都不超过该城库存的合法编组。
function composeWithinStock(city: Liubiao196City, desiredTotal: number): Liubiao196Troops {
  let remaining = Math.max(0, Math.floor(desiredTotal));
  const infantry = Math.min(remaining, city.movableGarrison.infantry);
  remaining -= infantry;
  const cavalry = Math.min(remaining, city.movableGarrison.cavalry);
  remaining -= cavalry;
  const navy = Math.min(remaining, city.movableGarrison.navy);
  return { infantry, cavalry, navy };
}

// 给定损失总额，按各兵种现有兵力比例分摊，余数按固定顺序补足（rules/04_military.md §4）。
function proportionalLosses(counts: readonly number[], totalLosses: number): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0 || totalLosses <= 0) return counts.map(() => 0);
  const cappedLosses = Math.min(totalLosses, total);
  const losses = counts.map((count) => Math.floor(cappedLosses * count / total));
  let remainder = cappedLosses - losses.reduce((sum, loss) => sum + loss, 0);
  for (let index = 0; index < counts.length && remainder > 0; index += 1) {
    if (losses[index] < counts[index]) {
      losses[index] += 1;
      remainder -= 1;
    }
  }
  return losses;
}

function subtractProportionalLosses(garrison: Liubiao196Troops, loss: number): Liubiao196Troops {
  const [infantry, cavalry, navy] = proportionalLosses(
    [garrison.infantry, garrison.cavalry, garrison.navy], loss
  );
  return {
    infantry: garrison.infantry - infantry,
    cavalry: garrison.cavalry - cavalry,
    navy: garrison.navy - navy
  };
}

function allocateBattleLosses(counts: readonly number[], rate: number, preserveSurvivor: boolean) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return counts.map(() => 0);
  const totalLosses = Math.min(total - (preserveSurvivor ? 1 : 0), Math.ceil(total * rate));
  return proportionalLosses(counts, totalLosses);
}

function resolveCampaigns(state: Liubiao196State): Liubiao196State {
  const resolved = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  if (resolved.length === 0) return state;
  let next: Liubiao196State = { ...state, campaigns: state.campaigns.filter((campaign) => campaign.remainingDays > 0) };
  for (const campaign of resolved) {
    const target = city(next, campaign.targetCityId);
    const commander = person(next, campaign.commanderId);
    const campaignTroops: Liubiao196Troops = { infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy };
    const troops = liubiao196TroopsTotal(campaignTroops);
    if (target.ownerFactionId === campaign.factionId) {
      next = {
        ...next,
        cities: next.cities.map((item) => item.id === target.id ? addGarrison(item, campaignTroops) : item),
        persons: next.persons.map((item) => item.status === 'alive' && (item.id === campaign.commanderId || item.id === campaign.deputyId) ? { ...item, cityId: target.id } : item),
        log: [...next.log, `${commander.name}率军抵达${target.name}，直接入城。`]
      };
      continue;
    }
    const attack = commander.status === 'alive' ? liubiao196AttackPower(troops, commander, campaign.trainingAtLaunch) : troops;
    const defense = liubiao196CityDefense(target);
    const won = attack >= defense;
    const combinedPower = Math.max(1, attack + defense);
    const attackerLossRate = defense === 0 ? 0 : won ? 0.05 + 0.4 * defense / combinedPower : 0.3 + 0.6 * defense / combinedPower;
    const defenderLossRate = won ? 0.3 + 0.6 * attack / combinedPower : 0.05 + 0.4 * attack / combinedPower;
    const defenderMovableTotal = liubiao196TroopsTotal(target.movableGarrison);
    const [attackerInfantry, attackerCavalry, attackerNavy] = allocateBattleLosses([campaign.infantry, campaign.cavalry, campaign.navy], attackerLossRate, won);
    const [defenderFixedGarrison, defenderMovableGarrison] = allocateBattleLosses([target.fixedGarrison, defenderMovableTotal], defenderLossRate, !won);
    const attackerLosses = attackerInfantry + attackerCavalry + attackerNavy;
    const defenderLosses = defenderFixedGarrison + defenderMovableGarrison;
    const attackerSurvivors: Liubiao196Troops = {
      infantry: campaign.infantry - attackerInfantry,
      cavalry: campaign.cavalry - attackerCavalry,
      navy: campaign.navy - attackerNavy
    };
    const defenderMovableLosses = proportionalLosses(
      [target.movableGarrison.infantry, target.movableGarrison.cavalry, target.movableGarrison.navy],
      defenderMovableGarrison
    );
    const cities = next.cities.map((item) => {
      if (item.id === target.id) return won
        ? { ...item, ownerFactionId: campaign.factionId, fixedGarrison: 0, movableGarrison: attackerSurvivors }
        : { ...item, fixedGarrison: item.fixedGarrison - defenderFixedGarrison,
            movableGarrison: {
              infantry: item.movableGarrison.infantry - defenderMovableLosses[0]!,
              cavalry: item.movableGarrison.cavalry - defenderMovableLosses[1]!,
              navy: item.movableGarrison.navy - defenderMovableLosses[2]!
            }};
      if (!won && item.id === campaign.fromCityId) return addGarrison(item, attackerSurvivors);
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
      defenderMovableGarrison: defenderMovableTotal, fort: target.fort, won,
      casualties: { attackerInfantry, attackerCavalry, attackerNavy, defenderFixedGarrison, defenderMovableGarrison }
    };
    const pause = campaign.factionId === 'liu-biao' || target.ownerFactionId === 'liu-biao';
    const battleState: Liubiao196State = {
      ...next, cities,
      persons: next.persons.map((item) => item.status === 'alive' && (item.id === campaign.commanderId || item.id === campaign.deputyId)
        ? { ...item, cityId: won ? target.id : campaign.fromCityId } : item),
      notifications: [...next.notifications, { id: `battle-${campaign.id}`, kind: 'battle-complete', title, pause, battleReport }],
      log: [...next.log, `${title} 进攻方战损${attackerLosses}人，守城方战损${defenderLosses}人。`]
    };
    const defenderRulerId = faction(next, target.ownerFactionId).rulerPersonId;
    let memoryState = recordPersonMemory(battleState, {
      actorPersonId: commander.id, targetPersonId: defenderRulerId, cityId: target.id, eventType: 'attack'
    });
    if (won) memoryState = recordPersonMemory({ ...battleState, persons: memoryState.persons, personMemories: memoryState.personMemories }, {
      actorPersonId: commander.id, targetPersonId: defenderRulerId, cityId: target.id, eventType: 'occupation'
    });
    next = { ...battleState, persons: memoryState.persons, personMemories: memoryState.personMemories };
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
    const transferTroops: Liubiao196Troops = { infantry: transfer.infantry, cavalry: transfer.cavalry, navy: transfer.navy };
    const troops = liubiao196TroopsTotal(transferTroops);
    if (!destination) {
      next = { ...next, log: [...next.log, `${troops}名调动士兵失去己方道路接应，被敌军俘获。`] };
      continue;
    }
    next = {
      ...next,
      cities: next.cities.map((item) => item.id === destination.id ? addGarrison(item, transferTroops) : item),
      log: [...next.log, `${troops}名调动士兵已抵达${destination.name}。`]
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
  return state.personTransfers.some((transfer) => transfer.personId === personId)
    || state.campaigns.some((campaign) => campaign.commanderId === personId || campaign.deputyId === personId);
}

export function getLiubiao196CityActionPersons(state: Liubiao196State, factionId: string, cityId: string) {
  return state.persons.filter((item) => item.factionId === factionId && item.cityId === cityId
    && item.status === 'alive' && getLiubiao196PersonAge(item, state.date) >= 16
    && item.health !== 'severe' && !isPersonInTransit(state, item.id));
}

type Liubiao196MemoryEvent = Readonly<{
    actorPersonId: string | null; targetPersonId: string | null; cityId: string | null;
    eventType: Liubiao196PersonMemory['eventType']; source?: 'public';
  }>;

function recordPersonMemories(state: Liubiao196State, events: readonly Liubiao196MemoryEvent[]) {
  const memoryEvents = events.flatMap((event) => {
    const cityNeighbors = new Set<string>(event.cityId
      ? liubiao196Roads.flatMap(([first, second]) => first === event.cityId ? [second] : second === event.cityId ? [first] : [])
      : []);
    const importance = ['death', 'succession', 'capture', 'execution', 'occupation'].includes(event.eventType) ? 2
      : ['appointment', 'visit', 'gift', 'recruitment', 'aid', 'proposal', 'treaty', 'break-treaty', 'marriage', 'adoption'].includes(event.eventType) ? 1
        : 0;
    return state.persons.flatMap((observer) => {
      if (observer.status !== 'alive') return [];
      if (event.source !== 'public' && observer.id !== event.actorPersonId && observer.id !== event.targetPersonId
        && observer.cityId !== event.cityId && (event.cityId === null || !state.cities.some((ownedCity) => ownedCity.ownerFactionId === observer.factionId
          && (ownedCity.id === event.cityId || cityNeighbors.has(ownedCity.id))))) return [];
      const source: Liubiao196PersonMemory['source'] = event.source === 'public' ? 'public'
        : observer.id === event.actorPersonId || observer.id === event.targetPersonId || event.cityId !== null && observer.cityId === event.cityId ? 'witnessed' : 'visible';
      return [{ observerPersonId: observer.id, event, source, importance: importance as Liubiao196PersonMemory['importance'] }];
    });
  }).sort((first, second) => first.observerPersonId.localeCompare(second.observerPersonId)
    || first.event.eventType.localeCompare(second.event.eventType)
    || (first.event.actorPersonId ?? '').localeCompare(second.event.actorPersonId ?? '')
    || (first.event.targetPersonId ?? '').localeCompare(second.event.targetPersonId ?? ''));
  const sequenceByObserver = new Map(state.persons.map((person) => [person.id, person.nextMemorySequence]));
  const memories = memoryEvents.map(({ observerPersonId, event, source, importance }): Liubiao196PersonMemory => {
    const sequence = sequenceByObserver.get(observerPersonId)!;
    sequenceByObserver.set(observerPersonId, sequence + 1);
    return {
      id: `memory-${observerPersonId}-${sequence}`, observerPersonId, sequence,
      actorPersonId: event.actorPersonId, targetPersonId: event.targetPersonId,
      cityId: event.cityId, eventType: event.eventType, date: state.date, source, importance
    };
  });
  const memoryIdsToRemove = new Set<string>();
  for (const observerPersonId of new Set(memoryEvents.map((memory) => memory.observerPersonId))) {
    const observerMemories = [...state.personMemories, ...memories].filter((memory) => memory.observerPersonId === observerPersonId)
      .sort((first, second) => first.importance - second.importance || dateOrdinal(first.date) - dateOrdinal(second.date) || first.id.localeCompare(second.id));
    for (const memory of observerMemories.slice(0, Math.max(0, observerMemories.length - 100))) memoryIdsToRemove.add(memory.id);
  }
  return {
    persons: state.persons.map((person) => sequenceByObserver.has(person.id)
      ? { ...person, nextMemorySequence: sequenceByObserver.get(person.id)! } : person),
    personMemories: [...state.personMemories, ...memories].filter((memory) => !memoryIdsToRemove.has(memory.id))
  };
}

function recordPersonMemory(state: Liubiao196State, event: Liubiao196MemoryEvent) {
  return recordPersonMemories(state, [event]);
}

export function getLiubiao196BirthOutcome(roll: number) {
  return Number.isInteger(roll) && roll >= 0 && roll < 10000 && roll < 100;
}

export function settleLiubiao196MonthlyBirths(state: Liubiao196State): Liubiao196State {
  if (state.date.day !== 1) return state;
  let next = state;
  const motherIds = state.persons.filter((item) => item.sex === 'female' && item.status === 'alive'
    && getLiubiao196PersonAge(item, state.date) >= 18 && getLiubiao196PersonAge(item, state.date) <= 40
    && item.health !== 'severe' && !isPersonInTransit(state, item.id))
    .map((item) => item.id).sort((first, second) => first.localeCompare(second));
  const relationAtBirth = (relations: readonly Liubiao196PersonRelation[], fromPersonId: string, toPersonId: string) => {
    const existing = relations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId);
    if (existing) return relations;
    const updated = { fromPersonId, toPersonId, favor: 80, trust: 80 };
    return [...relations, updated];
  };

  for (const motherId of motherIds) {
    const mother = next.persons.find((item) => item.id === motherId);
    if (!mother || mother.status !== 'alive' || mother.health === 'severe') continue;
    const partner = mother.spouseId
      ? next.persons.find((item) => item.id === mother.spouseId)
      : next.persons.filter((item) => item.concubineIds.includes(mother.id)).sort((first, second) => first.id.localeCompare(second.id))[0];
    if (!partner || partner.sex !== 'male' || partner.status !== 'alive' || getLiubiao196PersonAge(partner, next.date) < 18
      || partner.health === 'severe' || partner.factionId !== mother.factionId) continue;

    const [fertilityRoll, afterFertility] = randomInt(next.rngState, 10000);
    next = { ...next, rngState: afterFertility.state };
    if (!getLiubiao196BirthOutcome(fertilityRoll)) continue;
    const [sexRoll, afterSex] = randomInt(next.rngState, 10000);
    next = { ...next, rngState: afterSex.state };
    const birthOrder = next.persons.filter((item) => item.motherId === mother.id).length + 1;
    const childId = `child-${mother.id}-${birthOrder}`;
    if (next.persons.some((item) => item.id === childId)) {
      next = { ...next, log: [...next.log, `出生失败：子女 ID ${childId} 已存在，未覆盖人物。`] };
      continue;
    }
    const childSex = sexRoll < 5000 ? 'female' : 'male';
    const child = {
      id: childId, name: `${partner.name.slice(0, 1)}${childSex === 'female' ? '女' : '子'}${birthOrder}`,
      factionId: partner.factionId, cityId: partner.cityId, office: 'none' as const,
      sex: childSex, birthYear: next.date.year, deathYear: null, health: 'healthy' as const,
      reputation: Math.floor((partner.charisma + mother.charisma) / 2) * 2, spouseId: null, concubineIds: [],
      fatherId: partner.id, motherId: mother.id, birthOrder, adoptiveParentId: null, adoptionDate: null,
      lineage: mother.spouseId === partner.id ? 'legitimate' as const : 'concubine' as const,
      educationFocus: null, nextMemorySequence: 1,
      leadership: Math.floor((partner.leadership + mother.leadership) / 2),
      might: Math.floor((partner.might + mother.might) / 2),
      intellect: Math.floor((partner.intellect + mother.intellect) / 2),
      politics: Math.floor((partner.politics + mother.politics) / 2),
      charisma: Math.floor((partner.charisma + mother.charisma) / 2), loyalty: 50,
      status: 'alive' as const, deathDate: null, successorId: null, politicalBlocId: null
    } satisfies Liubiao196Person;

    let personRelations = next.personRelations;
    const siblings = next.persons.filter((item) => item.fatherId === partner.id && item.motherId === mother.id)
      .sort((first, second) => first.id.localeCompare(second.id));
    const relatedPairs = [
      [partner.id, mother.id], [mother.id, partner.id],
      [child.id, partner.id], [partner.id, child.id], [child.id, mother.id], [mother.id, child.id],
      ...siblings.flatMap((sibling) => [[child.id, sibling.id], [sibling.id, child.id]])
    ];
    for (const [fromPersonId, toPersonId] of relatedPairs) personRelations = relationAtBirth(personRelations, fromPersonId!, toPersonId!);

    const memoryState = recordPersonMemory(next, {
      actorPersonId: partner.id, targetPersonId: mother.id, cityId: partner.cityId, eventType: 'birth'
    });
    next = {
      ...next,
      persons: [...memoryState.persons, child], personRelations,
      personMemories: memoryState.personMemories,
      log: [...next.log, `${partner.name}与${mother.name}育有${child.name}。`]
    };
  }
  return next;
}

export function getLiubiao196AdviserRecommendations(state: Liubiao196State, factionId: string): Liubiao196AdviserRecommendation[] {
  if (state.playerPersonId !== state.rulerPersonId || state.rulerPersonId !== faction(state, factionId).rulerPersonId) return [];
  const player = person(state, state.playerPersonId);
  if (player.status !== 'alive' || getLiubiao196PersonAge(player, state.date) < 16 || player.health === 'severe' || isPersonInTransit(state, player.id)) return [];
  const domainByOffice: Partial<Record<Liubiao196Office, 'governance' | 'military' | 'diplomacy'>> = {
    administrator: 'governance', strategist: 'military', 'chief-of-staff': 'diplomacy',
    'principal-clerk': 'governance', 'regional-inspector': 'governance', 'regional-clerk': 'governance',
    'staff-officer': 'military', general: 'military'
  };
  const eligibleAdvisers = state.persons.filter((item): item is Liubiao196Person & Readonly<{ office: Exclude<Liubiao196Office, 'none'> }> =>
    item.factionId === factionId && item.office !== 'none'
    && item.status === 'alive' && item.health === 'healthy' && !isPersonInTransit(state, item.id)
    && state.cities.some((ownedCity) => ownedCity.id === item.cityId && ownedCity.ownerFactionId === factionId)
    && (item.office !== 'administrator' || state.cities.some((ownedCity) => ownedCity.id === item.cityId && ownedCity.ownerFactionId === factionId)))
    .sort((first, second) => first.id.localeCompare(second.id));
  return eligibleAdvisers.map((adviser) => {
    const domain = domainByOffice[adviser.office];
    if (!domain) return {
      adviserPersonId: adviser.id, office: adviser.office, actionId: null, command: null,
      rationale: '无可执行建议。', observedDate: state.date, risk: 'low'
    };
    const ownedCityIds = new Set(state.cities.filter((item) => item.ownerFactionId === factionId).map((item) => item.id));
    const visibleCityIds = new Set(getLiubiao196VisibleCityIds(state, factionId));
    const candidates: Array<Readonly<{ actionId: string; targetId: string; command: Liubiao196Command; rationale: string }>> = [];
    const availablePersons = state.persons.filter((item) => item.factionId === factionId && item.status === 'alive'
      && item.id !== faction(state, factionId).rulerPersonId && getLiubiao196PersonAge(item, state.date) >= 16
      && item.health !== 'severe' && item.office === 'none' && !isPersonInTransit(state, item.id));

    if (domain === 'governance') {
      const owner = faction(state, factionId);
      for (const target of state.cities.filter((item) => item.ownerFactionId === factionId).sort((a, b) => a.id.localeCompare(b.id))) {
        const officer = getLiubiao196CityActionPersons(state, factionId, target.id)[0];
        if (!officer) continue;
        const capacity = Math.floor(target.population * (liubiao196MaxMobilizedPopulationPercent - target.mobilizedPopulationPercent) / 100 + 1e-8);
        const recruits = Math.min(100, capacity, owner.resources.gold, owner.resources.food);
        if (recruits <= 0) continue;
        candidates.push({
          actionId: 'A-ECO-001', targetId: target.id,
          command: { type: 'recruit', factionId, cityId: target.id, infantry: recruits, cavalry: 0, officerId: officer.id },
          rationale: `己方城市${target.name}仍有动员容量，且库存足以完成该征募。`
        });
      }
      for (const target of state.cities.filter((item) => item.ownerFactionId === factionId && visibleCityIds.has(item.id)
        && !state.persons.some((official) => official.factionId === factionId && official.cityId === item.id && official.office === 'administrator'))
        .sort((a, b) => a.id.localeCompare(b.id))) {
        const governor = availablePersons.filter((item) => item.cityId === target.id)
          .sort((first, second) => second.politics - first.politics || first.id.localeCompare(second.id))[0];
        if (governor) candidates.push({
          actionId: 'A-GOV-001', targetId: target.id,
          command: { type: 'appoint', factionId, personId: governor.id, cityId: target.id, office: 'administrator' },
          rationale: `${target.name}尚无太守；${governor.name}是该城符合任职条件的最高政治候选人。`
        });
      }
      const vacantOffices: readonly Exclude<Liubiao196Office, 'none' | 'administrator'>[] = [
        'strategist', 'chief-of-staff', 'principal-clerk', 'regional-inspector', 'regional-clerk', 'staff-officer', 'general'
      ];
      for (const office of vacantOffices) {
        if (state.persons.some((item) => item.factionId === factionId && item.office === office)) continue;
        const official = availablePersons.sort((first, second) => first.id.localeCompare(second.id))[0];
        if (!official) continue;
        candidates.push({
          actionId: 'A-GOV-003', targetId: official.id,
          command: { type: 'appoint', factionId, personId: official.id, cityId: official.cityId, office },
          rationale: `本势力${office}席位空缺，${official.name}符合任命资格。`
        });
      }
    }

    if (domain === 'military') {
      const officers = state.persons.filter((item) => item.factionId === factionId && item.status === 'alive'
        && getLiubiao196PersonAge(item, state.date) >= 16 && item.health !== 'severe' && !isPersonInTransit(state, item.id))
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      const commander = officers[0];
      if (commander) {
        for (const source of state.cities.filter((item) => item.ownerFactionId === factionId && visibleCityIds.has(item.id) && liubiao196TroopsTotal(item.movableGarrison) > 0)) {
          const commander = getLiubiao196CityActionPersons(state, factionId, source.id)
            .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id))[0];
          if (!commander) continue;
          const targets = liubiao196Roads.flatMap(([first, second]) => {
            const targetId = first === source.id ? second : second === source.id ? first : null;
            if (!targetId || !visibleCityIds.has(targetId)) return [];
            const target = state.cities.find((item) => item.id === targetId)!;
            if (target.ownerFactionId === factionId || hasNonAggressionAgreement(state, factionId, target.ownerFactionId)
              || state.campaigns.some((campaign) => campaign.factionId === factionId && campaign.targetCityId === target.id)) return [];
            const troops = minimumWinningTroops(liubiao196CityDefense(target), commander, source.training);
            const food = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, troops);
            return troops <= liubiao196TroopsTotal(source.movableGarrison) && food <= faction(state, factionId).resources.food
              ? [{ target, troops, food }] : [];
          }).sort((first, second) => first.target.id.localeCompare(second.target.id));
          for (const item of targets) candidates.push({
            actionId: 'A-MIL-001', targetId: item.target.id,
            command: {
              type: 'launch-campaign', factionId, fromCityId: source.id, targetCityId: item.target.id,
              commanderId: commander.id, deputyId: commander.id, ...composeWithinStock(source, item.troops), food: item.food
            },
            rationale: `${source.name}有足以出征的可调守军与粮草，${item.target.name}为当前可见的合法相邻目标。`
          });
        }
      }
      for (const source of state.cities.filter((item) => item.ownerFactionId === factionId && liubiao196TroopsTotal(item.movableGarrison) > 0)) {
        const officer = getLiubiao196CityActionPersons(state, factionId, source.id)[0];
        if (!officer) continue;
        for (const target of state.cities.filter((item) => item.ownerFactionId === factionId).sort((a, b) => a.id.localeCompare(b.id))) {
          const route = getLiubiao196FriendlyRoute(state, factionId, source.id, target.id);
          if (!route) continue;
          const troops = Math.min(liubiao196TroopsTotal(source.movableGarrison), 100);
          const food = getLiubiao196TransferFoodRequirement(state, troops, route.days);
          if (food > faction(state, factionId).resources.food) continue;
          candidates.push({
            actionId: 'A-MIL-002', targetId: target.id,
            command: { type: 'move-garrison', factionId, fromCityId: source.id, targetCityId: target.id, officerId: officer.id, ...composeWithinStock(source, troops), food },
            rationale: `${source.name}有可调守军，且存在通往${target.name}的己方道路。`
          });
        }
      }
    }

    if (domain === 'diplomacy') {
      const visibleFactionIds = [...new Set(state.cities.filter((item) => visibleCityIds.has(item.id) && item.ownerFactionId !== factionId)
        .map((item) => item.ownerFactionId))].sort((a, b) => a.localeCompare(b));
      for (const targetFactionId of visibleFactionIds) {
        const action = (['alliance', 'marriage', 'peace'] as const).find((kind) => !state.treaties.some((item) => item.kind === kind
          && ((item.fromFactionId === factionId && item.toFactionId === targetFactionId) || (item.toFactionId === factionId && item.fromFactionId === targetFactionId)))
          && !state.proposals.some((item) => item.status === 'pending' && item.fromFactionId === factionId && item.toFactionId === targetFactionId && item.action === kind));
        if (!action) continue;
        candidates.push({
          actionId: 'A-DIP-001', targetId: targetFactionId,
          command: { type: 'propose-diplomacy', fromFactionId: factionId, toFactionId: targetFactionId, action },
          rationale: `${targetFactionId}位于当前可见城市，双方没有同类有效条约或待回应提议。`
        });
      }
    }

    candidates.sort((first, second) => first.actionId.localeCompare(second.actionId) || first.targetId.localeCompare(second.targetId));
    const selected = candidates[0];
    const insufficientInformation = !selected && domain !== 'governance' && visibleCityIds.size < state.cities.length;
    return {
      adviserPersonId: adviser.id, office: adviser.office, actionId: selected?.actionId ?? null,
      command: selected?.command ?? null,
      rationale: selected?.rationale ?? (insufficientInformation ? '情报不足：当前可见范围内没有已验证的合法行动，未观测城市可能改变判断。' : '无可执行建议。'),
      observedDate: state.date, risk: insufficientInformation ? 'high' : 'low'
    };
  });
}

function resolvePersonDeaths(state: Liubiao196State): Liubiao196State {
  const deaths = state.persons.filter((item) => item.status === 'alive' && item.deathDate && dateOrdinal(item.deathDate) <= dateOrdinal(state.date));
  if (deaths.length === 0) return state;
  let next = state;
  for (const deceased of deaths) {
    const formerFaction = next.factions.find((item) => item.id === deceased.factionId);
    const eligibleHeir = (candidate: Liubiao196Person | undefined) => candidate !== undefined
      && candidate.id !== deceased.id && candidate.factionId === deceased.factionId && candidate.status === 'alive'
      && getLiubiao196PersonAge(candidate, next.date) >= 16 && candidate.health !== 'severe';
    const designatedHeir = next.persons.find((item) => item.id === formerFaction?.designatedHeirPersonId);
    const biologicalChildren = next.persons.filter((item) => (item.fatherId === deceased.id || item.motherId === deceased.id) && eligibleHeir(item));
    const oldestChild = (lineage: Liubiao196Person['lineage']) => biologicalChildren.filter((item) => item.lineage === lineage)
      .sort((first, second) => first.birthYear - second.birthYear || first.id.localeCompare(second.id))[0];
    const oldestAdopted = next.persons.filter((item) => item.adoptiveParentId === deceased.id && eligibleHeir(item))
      .sort((first, second) => (first.adoptionDate ? dateOrdinal(first.adoptionDate) : 0) - (second.adoptionDate ? dateOrdinal(second.adoptionDate) : 0) || first.id.localeCompare(second.id))[0];
    const fallbackHeir = next.persons.filter((item) => item.id !== deceased.id && item.factionId === deceased.factionId
      && item.status === 'alive' && getLiubiao196PersonAge(item, next.date) >= 16 && item.health !== 'severe')
      .sort((first, second) => (second.politics + second.charisma) - (first.politics + first.charisma) || first.id.localeCompare(second.id))[0];
    const successorPerson = eligibleHeir(designatedHeir) ? designatedHeir
      : oldestChild('legitimate') ?? oldestAdopted ?? oldestChild('concubine') ?? fallbackHeir;
    const succeedsToRuler = formerFaction?.rulerPersonId === deceased.id;
    const designatedSuccession = successorPerson?.id === formerFaction?.designatedHeirPersonId;
    const remainingPersons = next.persons.map((item) => {
      if (item.id === deceased.id) return { ...item, status: 'deceased' as const, deathDate: item.deathDate ?? next.date, office: 'none' as const };
      if (succeedsToRuler && successorPerson && item.factionId === deceased.factionId && item.status === 'alive' && !designatedSuccession) {
        return { ...item, loyalty: clamp(item.loyalty - 10, 0, 100) };
      }
      if (item.spouseId === deceased.id) return { ...item, spouseId: null };
      if (item.concubineIds.includes(deceased.id)) return { ...item, concubineIds: item.concubineIds.filter((id) => id !== deceased.id) };
      return item;
    });
    const title = succeedsToRuler && successorPerson
      ? `${deceased.name}去世，${successorPerson.name}继位。`
      : `${deceased.name}去世。`;
    const candidatePeople = remainingPersons.filter((item) => item.status === 'alive' && getLiubiao196PersonAge(item, next.date) >= 16 && item.health !== 'severe');
    const playerCandidates = next.playerPersonId === deceased.id
      ? [
        ...candidatePeople.filter((item) => item.factionId === deceased.factionId).sort((first, second) => Number(second.id === successorPerson?.id) - Number(first.id === successorPerson?.id) || first.id.localeCompare(second.id)),
        ...candidatePeople.filter((item) => item.factionId !== deceased.factionId && getLiubiaoPersonRelation(next, item.id, deceased.id).favor >= 50).sort((first, second) => first.id.localeCompare(second.id)),
        ...candidatePeople.filter((item) => item.factionId !== deceased.factionId && getLiubiaoPersonRelation(next, item.id, deceased.id).favor < 50).sort((first, second) => first.id.localeCompare(second.id))
      ] : [];
    const uniquePlayerCandidates = [...new Map(playerCandidates.map((item) => [item.id, item])).values()];
    const familyHistory = next.familyHistory.map((record) => record.kind !== 'adoption'
      && (record.personAId === deceased.id || record.personBId === deceased.id)
      ? { ...record, endedDate: record.endedDate ?? (deceased.deathDate ?? next.date) }
      : record);
    const memoryEvents: Liubiao196MemoryEvent[] = [
      { actorPersonId: deceased.id, targetPersonId: null, cityId: deceased.cityId, eventType: 'death' },
      ...(succeedsToRuler && successorPerson
        ? [{ actorPersonId: deceased.id, targetPersonId: successorPerson.id, cityId: deceased.cityId, eventType: 'succession' as const }]
        : [])
    ];
    const memoryState = recordPersonMemories({ ...next, persons: remainingPersons }, memoryEvents);
    const campaigns = next.campaigns.map((campaign) => campaign.commanderId === deceased.id && campaign.deputyId
      ? { ...campaign, commanderId: campaign.deputyId, deputyId: null }
      : campaign.deputyId === deceased.id ? { ...campaign, deputyId: null } : campaign);
    const notifications = next.playerPersonId === deceased.id
      ? [...next.notifications, { id: `successor-choice-${deceased.id}-${next.date.year}-${next.date.month}-${next.date.day}`, kind: 'succession-choice' as const, title: '请选择接替人物。', pause: true, personId: deceased.id, candidatePersonIds: uniquePlayerCandidates.map((item) => item.id) }]
      : next.notifications;
    next = {
      ...next,
      persons: memoryState.persons,
      personMemories: memoryState.personMemories,
      familyHistory,
      campaigns,
      personTransfers: next.personTransfers.filter((transfer) => transfer.personId !== deceased.id),
      factions: next.factions.map((item) => {
        if (item.id !== deceased.factionId) return item;
        if (succeedsToRuler) return { ...item, name: successorPerson?.name ?? item.name, rulerPersonId: successorPerson?.id ?? null, designatedHeirPersonId: null };
        return item.designatedHeirPersonId === deceased.id ? { ...item, designatedHeirPersonId: null } : item;
      }),
      rulerPersonId: succeedsToRuler ? successorPerson?.id ?? null : next.rulerPersonId,
      designatedHeirPersonId: succeedsToRuler || next.designatedHeirPersonId === deceased.id ? null : next.designatedHeirPersonId,
      notifications,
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
    if (recipient.rulerPersonId === null || !next.persons.some((item) => item.id === recipient.rulerPersonId && item.status === 'alive')) continue;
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
    const resolved: Liubiao196State = {
      ...next,
      proposals: next.proposals.map((item) => item.id === proposal.id ? { ...item, status } : item),
      treaties: [...next.treaties, ...treaty],
      notifications: [...next.notifications, {
        id: `diplomacy-response-${proposal.id}`, kind: 'diplomacy',
        title: `${recipient.name}${decision}了刘表提出的${actionName}请求。`, pause: true
      }],
      log: [...next.log, `${recipient.name}${decision}了刘表提出的${actionName}请求。`]
    };
    const memoryState = recordPersonMemory(resolved, {
      actorPersonId: faction(next, proposal.fromFactionId).rulerPersonId,
      targetPersonId: recipient.rulerPersonId, cityId: null, eventType: accepted ? 'treaty' : 'proposal'
    });
    next = { ...resolved, persons: memoryState.persons, personMemories: memoryState.personMemories };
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
    factions: triggered ? state.factions.map((currentFaction) => currentFaction.id === 'liu-biao'
      ? { ...currentFaction, designatedHeirPersonId: 'liu-cong' }
      : currentFaction) : state.factions,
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
          persons: next.persons.map((item) => item.factionId === 'zhang-xiu' ? { ...item, factionId: 'cao-cao' } : item),
          factions: next.factions.map((item) => item.id === 'zhang-xiu' ? { ...item, rulerPersonId: null } : item)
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
            : item),
          factions: next.factions.map((item) => item.id === arrivingFactionId ? { ...item, rulerPersonId: null } : item)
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
            : item),
          factions: next.factions.map((item) => item.id === 'huang-zu' ? { ...item, rulerPersonId: null } : item)
        };
        result = '孙权攻取江夏，黄祖战死，江夏归孙权势力。';
      }
    } else if (definition.id === 'cao-cao-south-208') {
      const existingCampaign = next.campaigns.some((campaign) => campaign.factionId === 'cao-cao'
        && next.cities.some((item) => item.id === campaign.targetCityId && item.ownerFactionId === 'liu-biao'));
      const source = next.cities.find((item) => item.id === 'wancheng');
      const target = next.cities.find((item) => item.id === 'xiangyang');
      const officers = getLiubiao196CityActionPersons(next, 'cao-cao', 'wancheng')
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      triggered = existingCampaign;
      if (!triggered && source?.ownerFactionId === 'cao-cao' && target?.ownerFactionId === 'liu-biao' && officers.length > 0) {
        const commander = officers[0]!;
        const troops = minimumWinningTroops(liubiao196CityDefense(target), commander, source.training);
        const food = getLiubiao196CampaignFoodRequirement(next, source.id, target.id, troops);
        if (liubiao196TroopsTotal(source.movableGarrison) >= troops && faction(next, 'cao-cao').resources.food >= food
          && !hasNonAggressionAgreement(next, 'cao-cao', 'liu-biao')) {
          next = applyLiubiao196Command(next, {
            type: 'launch-campaign', factionId: 'cao-cao', fromCityId: source.id, targetCityId: target.id,
            commanderId: commander.id, deputyId: officers[1]?.id ?? commander.id,
            ...composeWithinStock(source, troops), food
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
    case 'garrison': return liubiao196TroopsTotal(target.movableGarrison) > 0;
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

function settleMonthlyPersonHealth(state: Liubiao196State): Liubiao196State {
  let next = state;
  const personIds = state.persons.filter((item) => item.status === 'alive').map((item) => item.id).sort((first, second) => first.localeCompare(second));
  for (const personId of personIds) {
    const currentPerson = next.persons.find((item) => item.id === personId);
    if (!currentPerson || currentPerson.status !== 'alive') continue;
    const [roll, afterRoll] = randomInt(next.rngState, 10000);
    const outcome = getLiubiao196HealthOutcome(currentPerson, next.date, roll);
    next = { ...next, rngState: afterRoll.state };
    if (outcome.dies) {
      next = {
        ...next,
        persons: next.persons.map((item) => item.id === personId ? { ...item, health: 'severe', deathDate: next.date } : item)
      };
      next = resolvePersonDeaths(next);
      continue;
    }
    if (outcome.health === currentPerson.health) continue;
    const healthLabel = outcome.health === 'healthy' ? '痊愈' : outcome.health === 'ill' ? '患病' : '转为重病';
    const title = `${currentPerson.name}${healthLabel}。`;
    const playerHealthNotice = currentPerson.id === next.playerPersonId && outcome.health === 'severe'
      ? [{ id: `person-health-${currentPerson.id}-${next.date.year}-${next.date.month}`, kind: 'person-event' as const, title, pause: true, personId: currentPerson.id }]
      : [];
    next = {
      ...next,
      persons: next.persons.map((item) => item.id === personId ? { ...item, health: outcome.health } : item),
      notifications: [...next.notifications, ...playerHealthNotice],
      log: [...next.log, title]
    };
  }
  return settleLiubiao196MonthlyBirths(next);
}

function advanceAnnualEducation(state: Liubiao196State): Liubiao196State {
  if (state.date.month !== 1 || state.date.day !== 1) return state;
  const personById = new Map(state.persons.map((item) => [item.id, item]));
  return {
    ...state,
    persons: state.persons.map((child) => {
      const age = getLiubiao196PersonAge(child, state.date);
      if (child.status !== 'alive' || age < 7 || age > 15) return child;
      const father = child.fatherId ? personById.get(child.fatherId) : undefined;
      const mother = child.motherId ? personById.get(child.motherId) : undefined;
      const focus = child.educationFocus ?? (father && mother
        ? ([
          { id: 'civil' as const, score: (father.politics + mother.politics) / 2 },
          { id: 'martial' as const, score: (father.leadership + mother.leadership) / 2 },
          { id: 'strategy' as const, score: (father.intellect + mother.intellect) / 2 },
          { id: 'administration' as const, score: (father.loyalty + mother.loyalty) / 2 },
          { id: 'diplomacy' as const, score: (father.charisma + mother.charisma) / 2 }
        ].sort((first, second) => second.score - first.score || ['civil', 'martial', 'strategy', 'administration', 'diplomacy'].indexOf(first.id) - ['civil', 'martial', 'strategy', 'administration', 'diplomacy'].indexOf(second.id))[0]!.id)
        : 'civil');
      const attribute = focus === 'civil' ? 'politics' : focus === 'martial' ? 'leadership' : focus === 'strategy' ? 'intellect' : focus === 'administration' ? 'loyalty' : 'charisma';
      return { ...child, educationFocus: focus, [attribute]: Math.min(100, child[attribute] + 1) };
    })
  };
}

function applyEventEffect(state: Liubiao196State, cityId: string, effect: EventEffect): Liubiao196State {
  const target = city(state, cityId);
  const soldiers = effect.soldiers ?? 0;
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
      population: clamp(item.population + (effect.population ?? 0)),
      fort: clamp(item.fort + (effect.fort ?? 0), 0, 100),
      movableGarrison: soldiers > 0
        ? { ...item.movableGarrison, infantry: item.movableGarrison.infantry + soldiers }
        : soldiers < 0 ? subtractProportionalLosses(item.movableGarrison, -soldiers) : item.movableGarrison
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
    if (faction(next, defenderId).rulerPersonId === null) continue;
    const attacker = person(next, campaign.commanderId);
    const attack = liubiao196AttackPower(campaign.infantry + campaign.cavalry + campaign.navy, attacker, campaign.trainingAtLaunch);
    const requiredRecruits = Math.max(0, attack - liubiao196CityDefense(target) + 1);
    if (requiredRecruits === 0) continue;
    const defender = faction(next, defenderId);
    const officer = getLiubiao196CityActionPersons(next, defenderId, target.id)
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
    if (currentFaction.id === 'liu-biao' || currentFaction.rulerPersonId === null) continue;
    const officers = next.persons
      .filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && getLiubiao196PersonAge(item, next.date) >= 16
        && item.health !== 'severe' && !isPersonInTransit(next, item.id))
      .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
    if (officers.length === 0) continue;
    const ownedCities = next.cities.filter((item) => item.ownerFactionId === currentFaction.id);
    const recruitmentPriority = (target: Liubiao196City) => {
      const hostileNeighbors = liubiao196Roads.reduce((total, [first, second]) => {
        const neighborId = first === target.id ? second : second === target.id ? first : null;
        if (!neighborId) return total;
        const observedOwnerName = next.intelligenceReports.find((report) =>
          report.observerFactionId === currentFaction.id && report.cityId === neighborId)?.ownerFactionName;
        const neighborOwner = next.factions.find((item) => item.name === observedOwnerName)?.id;
        return neighborOwner && neighborOwner !== currentFaction.id && !hasNonAggressionAgreement(next, currentFaction.id, neighborOwner)
          ? total + 1
          : total;
      }, 0);
      return { hostileNeighbors };
    };
    const recruitmentTargets = [...ownedCities].sort((first, second) => {
      const firstPriority = recruitmentPriority(first);
      const secondPriority = recruitmentPriority(second);
      return secondPriority.hostileNeighbors - firstPriority.hostileNeighbors
        || first.id.localeCompare(second.id);
    });
    for (const target of recruitmentTargets) {
      const officer = getLiubiao196CityActionPersons(next, currentFaction.id, target.id)[0];
      if (!officer) continue;
      const monthlyRecruitmentPercent = isJingzhouTensionActive(next) ? 0.03 : 0.02;
      const monthlyTarget = Math.floor(target.population * monthlyRecruitmentPercent);
      const remainingCapacity = Math.floor(target.population * (liubiao196MaxMobilizedPopulationPercent - target.mobilizedPopulationPercent) / 100 + 1e-8);
      const owner = faction(next, currentFaction.id);
      const recruits = Math.min(monthlyTarget, remainingCapacity, owner.resources.gold, owner.resources.food);
      if (recruits <= 0) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, {
        type: 'recruit', factionId: currentFaction.id, cityId: target.id,
        infantry: recruits, cavalry: 0, officerId: officer.id
      });
      next = {
        ...next,
        log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】${target.name}征募步军${recruits}。`]
      };
    }
    // NPC 月度训练：征募之后、任命之前，城市处理顺序沿用 §2（recruitmentTargets）。
    // 阈值 < npcThreshold 才发起；经同一 train-troops 命令提交，前置由共享命令处理判定。
    // 「不满足训练条件→民生行动」属 21.02，本切片显式跳过，不内联复制规则。
    for (const target of recruitmentTargets) {
      const current = city(next, target.id);
      if (current.training >= liubiao196TrainingParams.npcThreshold) continue;
      const executor = getLiubiao196TrainTroopsOfficers(next, currentFaction.id, current.id)[0];
      const officerId = executor?.id ?? faction(next, currentFaction.id).rulerPersonId ?? '';
      try {
        next = applyLiubiao196Command(next, {
          type: 'train-troops', factionId: currentFaction.id, cityId: current.id, officerId
        });
      } catch {
        // 命令前置不满足或无合格执行者 → 该城跳过训练，状态保持不变。
      }
    }
    for (const target of ownedCities) {
      if (next.persons.some((item) => item.factionId === currentFaction.id && item.cityId === target.id && item.office === 'administrator')) continue;
      const governor = next.persons.filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && getLiubiao196PersonAge(item, next.date) >= 16
        && item.cityId === target.id && item.id !== faction(next, currentFaction.id).rulerPersonId && item.health !== 'severe' && item.office === 'none' && !isPersonInTransit(next, item.id))
        .sort((first, second) => second.politics - first.politics || first.id.localeCompare(second.id))[0];
      if (!governor) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, { type: 'appoint', factionId: currentFaction.id, personId: governor.id, cityId: target.id, office: 'administrator' });
      next = { ...next, log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】任命${governor.name}为${target.name}太守。`] };
    }
    const officeAssignments: readonly Readonly<{ office: Exclude<Liubiao196Office, 'none' | 'administrator'>; attribute: 'intellect' | 'politics' | 'leadership' }>[] = [
      { office: 'strategist', attribute: 'intellect' }, { office: 'chief-of-staff', attribute: 'politics' },
      { office: 'principal-clerk', attribute: 'politics' }, { office: 'regional-inspector', attribute: 'politics' },
      { office: 'regional-clerk', attribute: 'politics' }, { office: 'staff-officer', attribute: 'intellect' },
      { office: 'general', attribute: 'leadership' }
    ];
    for (const assignment of officeAssignments) {
      if (next.persons.some((item) => item.factionId === currentFaction.id && item.office === assignment.office)) continue;
      const official = next.persons.filter((item) => item.factionId === currentFaction.id && item.status === 'alive'
        && item.id !== faction(next, currentFaction.id).rulerPersonId && getLiubiao196PersonAge(item, next.date) >= 16
        && item.health !== 'severe' && item.office === 'none' && !isPersonInTransit(next, item.id))
        .sort((first, second) => second[assignment.attribute] - first[assignment.attribute] || first.id.localeCompare(second.id))[0];
      if (!official) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, {
        type: 'appoint', factionId: currentFaction.id, personId: official.id, cityId: official.cityId, office: assignment.office
      });
      next = { ...next, log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】任命${official.name}为${assignment.office}。`] };
    }
    for (const source of next.cities.filter((item) => item.ownerFactionId === currentFaction.id)) {
      const troops = liubiao196TroopsTotal(source.movableGarrison);
      if (troops <= 0 || next.campaigns.some((campaign) => campaign.fromCityId === source.id)) continue;
      const localOfficers = getLiubiao196CityActionPersons(next, currentFaction.id, source.id)
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      const commander = localOfficers[0];
      if (!commander) continue;
      const deputy = localOfficers[1] ?? commander;
      const target = liubiao196Roads.flatMap(([first, second, distance]) => {
        const targetId = first === source.id ? second : second === source.id ? first : null;
        if (!targetId) return [];
        const candidate = next.cities.find((item) => item.id === targetId)!;
        if (candidate.ownerFactionId === currentFaction.id || hasNonAggressionAgreement(next, currentFaction.id, candidate.ownerFactionId)
          || next.campaigns.some((campaign) => campaign.targetCityId === candidate.id)) return [];
        const defense = liubiao196CityDefense(candidate);
        const attackTroops = minimumWinningTroops(defense, commander, source.training);
        return attackTroops <= troops ? [{ city: candidate, defense, distance, troops: attackTroops }] : [];
      }).sort((first, second) => first.defense - second.defense || first.distance - second.distance || first.city.id.localeCompare(second.city.id))[0];
      const foodRequirement = target ? getLiubiao196CampaignFoodRequirement(next, source.id, target.city.id, target.troops) : 0;
      if (!target || faction(next, currentFaction.id).resources.food < foodRequirement) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196Command(next, {
        type: 'launch-campaign', factionId: currentFaction.id, fromCityId: source.id, targetCityId: target.city.id,
        commanderId: commander.id, deputyId: deputy.id, ...composeWithinStock(source, target.troops), food: foodRequirement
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
  if (state.notifications.some((notification) => isLiubiao196PlayerNotification(state, notification))) return state;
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
  next = advanceAnnualEducation(next);
  next = reinforceNpcCampaignTargets(next);
  next = resolveCampaigns(next);
  next = resolveTransfers(next);
  next = resolvePersonTransfers(next);
  if (date.month === 9 && date.day === 1) {
    const harvestByFaction = next.cities.reduce<Record<string, number>>((totals, city) => {
      totals[city.ownerFactionId] = (totals[city.ownerFactionId] ?? 0) + Math.floor(city.population / 1000) * 2;
      return totals;
    }, {});
    next = {
      ...next,
      factions: next.factions.map((currentFaction) => ({
        ...currentFaction,
        resources: { ...currentFaction.resources, food: currentFaction.resources.food + (harvestByFaction[currentFaction.id] ?? 0) }
      })),
      log: [
        ...next.log,
        ...next.factions
          .filter((currentFaction) => (harvestByFaction[currentFaction.id] ?? 0) > 0)
          .map((currentFaction) => `${date.year}年9月：${currentFaction.name}秋收入库${harvestByFaction[currentFaction.id]}粮草。`)
      ]
    };
  }
  next = updateJingzhouTension(next);
  next = updateAdditionalHistoricalEvents(next);
  next = resolveNpcDiplomacy(next);
  const expired = next.proposals.filter((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0);
  if (expired.length > 0) next = {
    ...next,
    proposals: next.proposals.map((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0 ? { ...proposal, daysRemaining: 0, status: 'expired' } : proposal),
    log: [...next.log, ...expired.map((proposal) => `外交提议${proposal.id}已过期。`)]
  };
  if (date.day !== 1) return settleDailyAmbitions(next);
  const frontierTension = isJingzhouTensionActive(next);
  const monthlyCityProjections = next.cities.map((item) => {
    const projection = getLiubiao196NextMonthCityProjection(item, frontierTension);
    return { city: { ...item, population: projection.population }, yields: projection.yields };
  });
  const grownCities = monthlyCityProjections.map((projection) => projection.city);
  const updatedFactions = next.factions.map((current) => {
    const yields = monthlyCityProjections.filter(({ city: item }) => item.ownerFactionId === current.id).reduce((total, projection) => ({
      gold: total.gold + projection.yields.gold, food: total.food + projection.yields.food
    }), { gold: 0, food: 0 });
    return { ...current, resources: { gold: current.resources.gold + yields.gold, food: current.resources.food + yields.food } };
  });
  const settled = { ...next, cities: grownCities, factions: updatedFactions, log: [...next.log, `${date.year}年${date.month}月：月度税收、人口增长已结算。`] };
  const npcSettled = runMonthlyNpcStrategy(refreshLiubiao196Intelligence(settled));
  return settleDailyAmbitions(settleMonthlyPersonHealth(rollMonthlyRandomEvent(npcSettled)));
}

function applyLiubiao196CommandCore(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  if (command.type === 'advance-day') return advanceDay(state);
  if (command.type === 'select-player-character') {
    void command;
    fail('selecting another player character is not part of the MVP');
  }
  if (command.type === 'choose-successor') {
    const notice = state.notifications.find((item) => item.kind === 'succession-choice' && item.personId === state.playerPersonId);
    if (!notice?.candidatePersonIds?.includes(command.personId)) fail('successor is not a valid candidate');
    const successor = person(state, command.personId);
    if (successor.status !== 'alive' || getLiubiao196PersonAge(successor, state.date) < 16 || successor.health === 'severe') fail('successor is not eligible');
    const successorFaction = state.factions.find((item) => item.id === successor.factionId);
    const successorRuler = successorFaction?.rulerPersonId ?? null;
    const isRuler = successorRuler === successor.id;
    const chain = state.ambitionHistory.filter((record) => record.ambition.holderPersonId === successor.id && record.status === 'completed').length + 1;
    const historicalAmbition = isRuler ? getHistoricalRulerAmbition(state, successor.id) : null;
    const generated = isRuler && !historicalAmbition
      ? generateRulerAmbition(state, successor.id, chain, null, state.date)
      : null;
    const successorAmbition: Liubiao196Ambition | Liubiao196LegacyAmbition = historicalAmbition ? {
      holderPersonId: successor.id, id: historicalAmbition.id, title: historicalAmbition.title, generatedIdentity: 'ruler',
      generatedDate: { ...state.date }, chain, targetRegion: historicalAmbition.targetRegion, targetValue: historicalAmbition.targetValue,
      status: 'active', completedDate: null
    } : generated?.ambition ?? {
      id: isRuler ? 'unify-jingzhou' : 'earn-merit',
      title: isRuler ? '据有荆州' : '以功立名', status: 'active', completedDate: null
    };
    return {
      ...state,
      rngState: generated?.rngState ?? state.rngState,
      playerPersonId: successor.id,
      rulerPersonId: successorRuler,
      designatedHeirPersonId: successorFaction?.designatedHeirPersonId ?? null,
      ambition: successorAmbition,
      rulerAmbitions: state.rulerAmbitions.filter((item) => item.holderPersonId !== successor.id),
      notifications: state.notifications.filter((item) => item.id !== notice.id),
      log: [...state.log, `玩家接替人物：${successor.name}。`]
    };
  }
  if (command.type === 'marry-person') {
    const actor = person(state, state.playerPersonId);
    const target = person(state, command.targetPersonId);
    if (actor.id === target.id || actor.status !== 'alive' || target.status !== 'alive'
      || getLiubiao196PersonAge(actor, state.date) < 18 || getLiubiao196PersonAge(target, state.date) < 18
      || actor.health === 'severe' || target.health === 'severe'
      || actor.sex === target.sex || actor.factionId !== target.factionId || actor.cityId !== target.cityId
      || actor.spouseId !== null || target.spouseId !== null
      || isPersonInTransit(state, actor.id) || isPersonInTransit(state, target.id)
      || getLiubiaoPersonRelation(state, target.id, actor.id).favor < 60) fail('marriage requirements are not met');
    const [personAId, personBId] = [actor.id, target.id].sort((first, second) => first.localeCompare(second));
    const relationId = `family-spouse-${personAId}-${personBId}-${state.date.year}-${state.date.month}-${state.date.day}`;
    if (state.familyHistory.some((relation) => relation.id === relationId)) fail('family relation already exists for this date');
    const memoryState = recordPersonMemory(state, {
      actorPersonId: actor.id, targetPersonId: target.id, cityId: actor.cityId, eventType: 'marriage'
    });
    return {
      ...state,
      persons: memoryState.persons.map((item) => item.id === actor.id ? { ...item, spouseId: target.id }
        : item.id === target.id ? { ...item, spouseId: actor.id } : item),
      familyHistory: [...state.familyHistory, {
        id: relationId, personAId, personBId, kind: 'spouse', formedDate: state.date, endedDate: null
      }],
      personMemories: memoryState.personMemories,
      log: [...state.log, `${actor.name}与${target.name}结为夫妻。`]
    };
  }
  if (command.type === 'take-concubine') {
    const actor = person(state, state.playerPersonId);
    const target = person(state, command.targetPersonId);
    const spouse = actor.spouseId ? person(state, actor.spouseId) : null;
    if (actor.id === target.id || actor.status !== 'alive' || target.status !== 'alive'
      || getLiubiao196PersonAge(actor, state.date) < 18 || getLiubiao196PersonAge(target, state.date) < 18
      || actor.sex !== 'male' || target.sex !== 'female' || actor.health === 'severe' || target.health === 'severe'
      || !spouse || spouse.status !== 'alive' || actor.concubineIds.length >= 3
      || actor.factionId !== target.factionId || actor.cityId !== target.cityId || target.spouseId !== null
      || state.persons.some((item) => item.concubineIds.includes(target.id))
      || isPersonInTransit(state, actor.id) || isPersonInTransit(state, target.id)
      || getLiubiaoPersonRelation(state, target.id, actor.id).favor < 60) fail('concubine requirements are not met');
    const [personAId, personBId] = [actor.id, target.id].sort((first, second) => first.localeCompare(second));
    const relationId = `family-concubine-${personAId}-${personBId}-${state.date.year}-${state.date.month}-${state.date.day}`;
    if (state.familyHistory.some((relation) => relation.id === relationId)) fail('family relation already exists for this date');
    const memoryState = recordPersonMemory(state, {
      actorPersonId: actor.id, targetPersonId: target.id, cityId: actor.cityId, eventType: 'marriage'
    });
    return {
      ...state,
      persons: memoryState.persons.map((item) => item.id === actor.id ? { ...item, concubineIds: [...item.concubineIds, target.id] } : item),
      familyHistory: [...state.familyHistory, {
        id: relationId, personAId, personBId, kind: 'concubine', formedDate: state.date, endedDate: null
      }],
      personMemories: memoryState.personMemories,
      log: [...state.log, `${actor.name}纳${target.name}为妾。`]
    };
  }
  if (command.type === 'adopt-child') {
    const actor = person(state, state.playerPersonId);
    const owner = faction(state, actor.factionId);
    const target = person(state, command.targetPersonId);
    if (actor.id !== owner.rulerPersonId || actor.status !== 'alive' || actor.health === 'severe' || isPersonInTransit(state, actor.id)
      || target.status !== 'alive' || getLiubiao196PersonAge(target, state.date) < 1 || getLiubiao196PersonAge(target, state.date) >= 16
      || target.factionId !== owner.id || target.adoptiveParentId !== null) fail('adoption requirements are not met');
    const relationId = `family-adoption-${actor.id}-${target.id}-${state.date.year}-${state.date.month}-${state.date.day}`;
    if (state.familyHistory.some((relation) => relation.id === relationId)) fail('family relation already exists for this date');
    let relations = state.personRelations;
    for (const [fromPersonId, toPersonId] of [[actor.id, target.id], [target.id, actor.id]]) {
      const current = relations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId);
      relations = current
        ? adjustPersonRelation(relations, fromPersonId, toPersonId, 20, 20)
        : [...relations, { fromPersonId, toPersonId, favor: 80, trust: 80 }];
    }
    const memoryState = recordPersonMemory(state, {
      actorPersonId: actor.id, targetPersonId: target.id, cityId: target.cityId, eventType: 'adoption'
    });
    return {
      ...state,
      persons: memoryState.persons.map((item) => item.id === target.id
        ? { ...item, adoptiveParentId: actor.id, adoptionDate: state.date } : item),
      personRelations: relations,
      familyHistory: [...state.familyHistory, {
        id: relationId, personAId: actor.id, personBId: target.id, kind: 'adoption', formedDate: state.date, endedDate: null
      }],
      personMemories: memoryState.personMemories,
      log: [...state.log, `${actor.name}收养${target.name}为养子女。`]
    };
  }
  if (command.type === 'set-education-focus') {
    const actor = person(state, state.playerPersonId);
    const owner = faction(state, actor.factionId);
    const child = person(state, command.targetPersonId);
    if (actor.id !== owner.rulerPersonId || actor.status !== 'alive' || actor.health === 'severe' || isPersonInTransit(state, actor.id)
      || child.factionId !== owner.id || child.status !== 'alive' || getLiubiao196PersonAge(child, state.date) < 7
      || getLiubiao196PersonAge(child, state.date) > 15
      || !['civil', 'martial', 'strategy', 'administration', 'diplomacy'].includes(command.focus)) fail('education requirements are not met');
    return {
      ...state,
      persons: state.persons.map((item) => item.id === child.id ? { ...item, educationFocus: command.focus } : item),
      log: [...state.log, `${actor.name}为${child.name}设定教育重点。`]
    };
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
    const owner = faction(state, command.factionId); const official = person(state, command.personId);
    if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId) fail('only the ruler can manage offices');
    if (owner.rulerPersonId === null || official.factionId !== owner.id || official.id === owner.rulerPersonId) fail('office management requires a ruling faction and a non-ruler person');
    if (command.office === 'none') {
      if (official.office === 'none') fail('the person does not hold an office');
      const updatedPersons = state.persons.map((item) => item.id === official.id ? { ...item, office: 'none' as const } : item);
      const memoryState = recordPersonMemory({ ...state, persons: updatedPersons }, {
        actorPersonId: owner.rulerPersonId, targetPersonId: official.id, cityId: official.cityId, eventType: 'appointment'
      });
      return {
        ...state,
        persons: memoryState.persons, personMemories: memoryState.personMemories,
        log: [...state.log, `${official.name}被免去官职。`]
      };
    }
    if (official.status !== 'alive') fail('a deceased person cannot hold office');
    if (getLiubiao196PersonAge(official, state.date) < 16 || official.health === 'severe') fail('the official is not eligible for office');
    if (isPersonInTransit(state, official.id)) fail('a person in transit cannot be appointed');
    const target = command.office === 'administrator' ? city(state, command.cityId) : null;
    if (target && target.ownerFactionId !== owner.id) fail('appointment requires a friendly city');
    if (target && official.cityId !== target.id) fail('the appointed person must already be in the target city');
    if (official.office !== 'none' && !(official.office === 'administrator' && command.office === 'administrator' && official.cityId === target?.id)) fail('a person with another office cannot be appointed');
    if (command.office === 'administrator' && !target) fail('a governor appointment requires a city');
    const updatedPersons = state.persons.map((item) => item.id === official.id
        ? { ...item, office: command.office }
        : item.office === command.office && (command.office !== 'administrator' || item.cityId === target?.id) && item.factionId === owner.id
          ? { ...item, office: 'none' as const } : item);
    const memoryState = recordPersonMemory({ ...state, persons: updatedPersons }, {
      actorPersonId: owner.rulerPersonId, targetPersonId: official.id, cityId: target?.id ?? official.cityId, eventType: 'appointment'
    });
    return {
      ...state,
      persons: memoryState.persons, personMemories: memoryState.personMemories,
      log: [...state.log, command.office === 'administrator' ? `${official.name}任${target!.name}太守。` : `${official.name}担任${command.office}。`]
    };
  }
  if (command.type === 'move-person') {
    const owner = faction(state, command.factionId);
    const traveler = person(state, command.personId);
    const source = city(state, traveler.cityId);
    const target = city(state, command.targetCityId);
    const route = getLiubiao196FriendlyRoute(state, owner.id, source.id, target.id);
    if (traveler.status !== 'alive' || getLiubiao196PersonAge(traveler, state.date) < 16 || traveler.health === 'severe'
      || traveler.factionId !== owner.id || source.ownerFactionId !== owner.id || !route) fail('person movement requires an eligible living person and a friendly road route');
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
    const composition: Liubiao196Troops = { infantry: command.infantry, cavalry: command.cavalry, navy: command.navy };
    const troops = liubiao196TroopsTotal(composition);
    if (!road || source.ownerFactionId !== owner.id || target.ownerFactionId === owner.id) fail('campaign requires an adjacent enemy city');
    if (hasNonAggressionAgreement(state, owner.id, target.ownerFactionId)) fail('campaign blocked by an active non-aggression agreement');
    if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId && (commander.id !== state.playerPersonId || commander.cityId !== source.id)) fail('the selected officer must lead a campaign from their assigned city');
    if (commander.status !== 'alive' || deputy.status !== 'alive' || getLiubiao196PersonAge(commander, state.date) < 16
      || getLiubiao196PersonAge(deputy, state.date) < 16 || commander.health === 'severe' || deputy.health === 'severe'
      || isPersonInTransit(state, commander.id) || isPersonInTransit(state, deputy.id)) fail('campaign commanders must be eligible, alive, and present');
    if (commander.cityId !== source.id || deputy.cityId !== source.id) fail('campaign commanders must be stationed in the departure city');
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, troops);
    if (commander.factionId !== owner.id || deputy.factionId !== owner.id || !Number.isInteger(command.food) || command.food < 0
      || !hasSufficientGarrison(source, composition) || troops <= 0
      || command.food < minimumFood || owner.resources.food < command.food) fail('campaign composition is invalid');
    const campaign: Liubiao196Campaign = { id: `campaign-${state.log.length}`, factionId: owner.id, fromCityId: source.id, targetCityId: target.id, commanderId: commander.id, deputyId: deputy.id, infantry: command.infantry, cavalry: command.cavalry, navy: command.navy, food: command.food, remainingDays: road[2], trainingAtLaunch: source.training };
    return {
      ...state,
      cities: state.cities.map((item) => item.id === source.id ? subtractGarrison(item, composition) : item),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.food } } : item),
      campaigns: [...state.campaigns, campaign],
      log: [...state.log, `${commander.name}自${source.name}出征${target.name}。`]
    };
  }
  if (command.type === 'propose-diplomacy') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== 'liu-biao') fail('only the player faction can send diplomacy proposals');
    if (state.playerPersonId !== state.rulerPersonId) fail('only the ruler can send diplomacy proposals');
    if (command.fromFactionId === command.toFactionId) fail('cannot propose diplomacy to self');
    if (state.treaties.some((treaty) => treaty.fromFactionId === sender.id && treaty.toFactionId === command.toFactionId && treaty.kind === command.action
      || treaty.fromFactionId === command.toFactionId && treaty.toFactionId === sender.id && treaty.kind === command.action)) fail('an equivalent diplomacy agreement is already active');
    if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === sender.id && proposal.toFactionId === command.toFactionId && proposal.action === command.action)) fail('an equivalent diplomacy proposal is already pending');
    const proposal: Liubiao196Proposal = { id: `proposal-${state.log.length}`, fromFactionId: sender.id, toFactionId: command.toFactionId, action: command.action, daysRemaining: 31, createdDate: state.date, expiresDate: addDays(state.date, 31), status: 'pending' };
    const actionName = command.action === 'peace' ? '求和' : command.action === 'alliance' ? '结盟' : '联姻';
    const memoryState = recordPersonMemory(state, {
      actorPersonId: sender.rulerPersonId, targetPersonId: recipient.rulerPersonId, cityId: null, eventType: 'proposal'
    });
    return {
      ...state, persons: memoryState.persons, personMemories: memoryState.personMemories,
      proposals: [...state.proposals, proposal],
      notifications: [...state.notifications, { id: `diplomacy-${proposal.id}`, kind: 'diplomacy', title: `已向${recipient.name}提出${actionName}请求。`, pause: true }],
      log: [...state.log, `外交提议：${proposal.id}`]
    };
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
    if (notification.kind === 'succession-choice') fail('a successor must be selected before the notice can be dismissed');
    if (notification.eventChoices) fail('a random event requires a choice before it can be acknowledged');
    return { ...state, notifications: state.notifications.filter((notification) => notification.id !== command.notificationId) };
  }
  if (command.type === 'develop-commerce' || command.type === 'develop-agriculture') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const officer = person(state, command.officerId);
    const playerCharacter = person(state, state.playerPersonId);
    const kind = command.type === 'develop-commerce' ? 'commerce' : 'agriculture';
    const params = domesticDevelopmentParams[kind];
    if (target.ownerFactionId !== owner.id || playerCharacter.factionId !== owner.id) fail("development requires the player faction's friendly city");
    const playerIsRuler = owner.rulerPersonId === playerCharacter.id;
    const playerIsGovernor = playerCharacter.office === 'administrator' && playerCharacter.cityId === target.id;
    if (!playerIsRuler && !playerIsGovernor) fail('development requires the player to be the city governor or faction ruler');
    if (!getLiubiao196DevelopmentOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) fail('development requires an eligible resident city governor or faction ruler as executor');
    const currentLevel = kind === 'commerce' ? target.land : target.agriculture;
    if (currentLevel >= params.maxLevel) fail(`${kind} has reached the cap`);
    if (getLiubiao196DevelopmentCooldownRemaining(state, target, kind) > 0) fail(`${kind} development cooldown has not elapsed`);
    const cost = params.baseCostGold + params.costPerLevelGold * currentLevel;
    if (owner.resources.gold < cost) fail(`insufficient gold for ${kind} development`);
    const nextLevel = currentLevel + 1;
    return {
      ...state,
      cities: state.cities.map((item) => item.id !== target.id ? item : kind === 'commerce'
        ? { ...item, land: nextLevel, cityWorks: { ...item.cityWorks, lastDevelopDate: { ...state.date } } }
        : { ...item, agriculture: nextLevel, cityWorks: { ...item.cityWorks, lastAgricultureDate: { ...state.date } } }),
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, resources: { ...item.resources, gold: item.resources.gold - cost } } : item),
      log: [...state.log, `${target.name}发展${kind === 'commerce' ? '商业' : '农业'}，等级由${currentLevel}提升至${nextLevel}，耗费${cost}金。`]
    };
  }
  if (command.type === 'train-troops') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const officer = person(state, command.officerId);
    if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('training requires a friendly city and faction officer');
    if (!getLiubiao196TrainTroopsOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) fail('training requires the city governor or the faction ruler as an eligible officer');
    if (target.fixedGarrison + liubiao196TroopsTotal(target.movableGarrison) <= 0) fail('training requires a non-empty garrison');
    if (target.training >= liubiao196TrainingParams.max) fail('training has reached the cap');
    if (getLiubiao196TrainingCooldownRemaining(state, target) > 0) fail('training cooldown has not elapsed');
    if (owner.resources.gold < liubiao196TrainingParams.costGold || owner.resources.food < liubiao196TrainingParams.costFood) fail('insufficient gold or food for training');
    const nextTraining = Math.min(liubiao196TrainingParams.max, target.training + liubiao196TrainingParams.increment);
    // §13 第 12 条：训练成功仅追加一条 log；不新增 notifications、不暂停、不构造/扩 battleReport。
    return {
      ...state,
      cities: state.cities.map((item) => item.id === target.id
        ? { ...item, training: nextTraining, civicWorks: { ...item.civicWorks, lastTrainDate: { ...state.date } } }
        : item),
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, resources: { gold: item.resources.gold - liubiao196TrainingParams.costGold, food: item.resources.food - liubiao196TrainingParams.costFood } }
        : item),
      log: [...state.log, `${target.name}训练守军，训练度由${target.training}提升至${nextTraining}。`]
    };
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
    const cityBefore = city(state, notification.eventCityId);
    const cityAfter = city(effected, notification.eventCityId);
    const resourcesBefore = faction(state, cityBefore.ownerFactionId).resources;
    const resourcesAfter = faction(effected, cityBefore.ownerFactionId).resources;
    const changes: readonly [string, number][] = [
      ['黄金', resourcesAfter.gold - resourcesBefore.gold],
      ['粮草', resourcesAfter.food - resourcesBefore.food],
      ['人口', cityAfter.population - cityBefore.population],
      ['城防', cityAfter.fort - cityBefore.fort],
      ['可调守军', liubiao196TroopsTotal(cityAfter.movableGarrison) - liubiao196TroopsTotal(cityBefore.movableGarrison)]
    ];
    const result = changes.filter(([, delta]) => delta !== 0)
      .map(([label, delta]) => `${label} ${delta > 0 ? '+' : ''}${delta}`).join('；');
    return {
      ...effected,
      randomEventHistory: history,
      notifications: effected.notifications.map((item) => item.id === command.notificationId ? {
        id: item.id, kind: 'event' as const, pause: true,
        title: `${cityBefore.name}的“${definition.title}”已处理：${selectedChoice.label}。`,
        eventDescription: result || '各项数值未发生变化（已达上下限）。'
      } : item),
      log: [...effected.log, `${city(state, notification.eventCityId).name}的“${definition.title}”已处理：${selectedChoice.label}。`]
    };
  }
  if (command.type === 'move-garrison') {
    const owner = faction(state, command.factionId);
    const source = city(state, command.fromCityId);
    const target = city(state, command.targetCityId);
    const composition: Liubiao196Troops = { infantry: command.infantry, cavalry: command.cavalry, navy: command.navy };
    const troops = liubiao196TroopsTotal(composition);
    if (!getLiubiao196CityActionPersons(state, owner.id, source.id).some((item) => item.id === command.officerId)) fail('troop movement requires an eligible officer stationed in the departure city');
    const route = getLiubiao196FriendlyRoute(state, owner.id, source.id, target.id);
    if (!route) fail('troop movement requires a friendly road route');
    if (!hasSufficientGarrison(source, composition) || troops <= 0 || !Number.isInteger(command.food) || command.food < 0) fail('movement numbers must be positive integer troops and non-negative integer food');
    const minimumFood = getLiubiao196TransferFoodRequirement(state, troops, route.days);
    if (command.food < minimumFood || owner.resources.food < command.food) fail('insufficient food for troop movement');
    const transfer: Liubiao196Transfer = {
      id: `transfer-${state.seed}-${state.rngState.toString(36)}-${state.transfers.length}`,
      factionId: owner.id, fromCityId: source.id, targetCityId: target.id, route: route.cityIds,
      infantry: command.infantry, cavalry: command.cavalry, navy: command.navy, food: command.food, remainingDays: route.days
    };
    return {
      ...state,
      cities: state.cities.map((item) => item.id === source.id ? subtractGarrison(item, composition) : item),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.food } } : item),
      transfers: [...state.transfers, transfer],
      log: [...state.log, `${troops}名士兵自${source.name}调往${target.name}，预计${route.days}日抵达。`]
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
      if (getLiubiao196CityActionPersons(state, owner.id, target.id).length === 0) fail('recruitment requires an eligible officer stationed in each city');
      if (![allocation.infantry, allocation.cavalry].every((amount) => Number.isInteger(amount) && amount >= 0)) fail('recruitment numbers must be non-negative integers');
      const recruits = allocation.infantry + allocation.cavalry;
      if (recruits <= 0) fail('recruitment order must include soldiers');
      if (target.population === 0) fail('cannot recruit from a city with zero population');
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
        return { ...item, movableGarrison: addTroops(item.movableGarrison, { infantry: allocation.infantry, cavalry: allocation.cavalry, navy: 0 }), mobilizedPopulationPercent: item.mobilizedPopulationPercent + recruits / item.population * 100 };
      }),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { gold: item.resources.gold - goldCost, food: item.resources.food - goldCost } } : item),
      log: [...state.log, `${owner.name}颁布征兵令：共征募步军${command.allocations.reduce((total, item) => total + item.infantry, 0)}、马军${command.allocations.reduce((total, item) => total + item.cavalry, 0)}。`]
    };
  }
  if (command.type !== 'recruit') fail('unsupported command');
  const owner = faction(state, command.factionId); const target = city(state, command.cityId); const officer = person(state, command.officerId);
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('recruitment requires a friendly city and officer');
  if (officer.status !== 'alive' || getLiubiao196PersonAge(officer, state.date) < 16 || officer.health === 'severe') fail('the officer is not eligible to recruit');
  if (officer.cityId !== target.id) fail('recruitment requires an officer stationed in the target city');
  if (owner.id === 'liu-biao' && state.playerPersonId !== state.rulerPersonId && (officer.id !== state.playerPersonId || officer.cityId !== target.id)) fail('the selected officer can only recruit at their assigned city');
  if (!Number.isInteger(command.infantry) || !Number.isInteger(command.cavalry) || command.infantry < 0 || command.cavalry < 0) fail('recruitment numbers must be non-negative integers');
  const recruits = command.infantry + command.cavalry;
  if (recruits <= 0) fail('recruitment must include soldiers');
  if (target.population === 0) fail('cannot recruit from a city with zero population');
  const percentage = recruits / target.population * 100;
  if (target.mobilizedPopulationPercent + percentage > liubiao196MaxMobilizedPopulationPercent) fail('recruitment cannot exceed twenty percent of population');
  const goldCost = command.infantry + command.cavalry * 3;
  const foodCost = command.infantry + command.cavalry * 3;
  if (owner.resources.gold < goldCost || owner.resources.food < foodCost) fail('insufficient gold or food');
  const nextCity = { ...target, movableGarrison: addTroops(target.movableGarrison, { infantry: command.infantry, cavalry: command.cavalry, navy: 0 }), mobilizedPopulationPercent: target.mobilizedPopulationPercent + percentage };
  return {
    ...state,
    cities: state.cities.map((item) => item.id === target.id ? nextCity : item),
    factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { gold: item.resources.gold - goldCost, food: item.resources.food - foodCost } } : item),
    log: [...state.log, `${target.name}征募步军${command.infantry}、马军${command.cavalry}。`]
  };
}

export function applyLiubiao196Command(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  const next = applyLiubiao196CommandCore(state, command);
  const logged = next.log.length > maxLogEntries ? { ...next, log: next.log.slice(-maxLogEntries) } : next;
  return refreshLiubiao196Intelligence(logged);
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

function getObserverVisibleCityIds(state: Liubiao196State, observerFactionId: string | null, observerPersonId: string | null) {
  const centers = observerFactionId
    ? state.factions.some((faction) => faction.id === observerFactionId && faction.rulerPersonId
      && state.persons.some((person) => person.id === faction.rulerPersonId && person.status === 'alive'))
      ? state.cities.filter((item) => item.ownerFactionId === observerFactionId).map((item) => item.id)
      : []
    : observerPersonId
      ? [state.persons.find((item) => item.id === observerPersonId && item.status === 'alive')?.cityId].filter((id): id is string => id !== undefined)
      : [];
  const centerIds = new Set(centers);
  const visible = new Set(centerIds);
  for (const [first, second] of liubiao196Roads) {
    if (centerIds.has(first)) visible.add(second);
    if (centerIds.has(second)) visible.add(first);
  }
  return visible;
}

export function getLiubiao196VisibleCityIds(state: Liubiao196State, observerFactionId: string | null, observerPersonId: string | null = null) {
  return [...getObserverVisibleCityIds(state, observerFactionId, observerPersonId)].sort((first, second) => first.localeCompare(second));
}

export function getLiubiao196IntelligenceForObserver(
  state: Liubiao196State,
  observerFactionId: string | null,
  observerPersonId: string | null = null
) {
  if ((observerFactionId === null) === (observerPersonId === null)) throw new Error('Exactly one intelligence observer must be specified');
  const visibleCityIds = getObserverVisibleCityIds(state, observerFactionId, observerPersonId);
  const byCityId = new Map(state.intelligenceReports
    .filter((report) => report.observerFactionId === observerFactionId && report.observerPersonId === observerPersonId)
    .map((report) => [report.cityId, report]));
  return state.cities.map((city) => {
    const report = byCityId.get(city.id);
    if (!report) return { cityId: city.id, status: 'unknown' as const, report: null, everObserved: false };
    const age = dateOrdinal(state.date) - dateOrdinal(report.observedDate);
    const status = visibleCityIds.has(city.id) ? 'current'
      : age <= 30 ? 'recent'
        : age <= 90 ? 'expired'
          : 'unknown';
    return { cityId: city.id, status, report: status === 'unknown' ? null : report, everObserved: true };
  });
}

function refreshLiubiao196Intelligence(state: Liubiao196State): Liubiao196State {
  const factionIds = new Set(state.factions.map((item) => item.id));
  const personIds = new Set(state.persons.map((item) => item.id));
  const reports = new Map<string, Liubiao196IntelligenceReport>();
  const reportKey = (factionId: string | null, personId: string | null, cityId: string) => `${factionId ?? ''}:${personId ?? ''}:${cityId}`;
  for (const report of state.intelligenceReports) {
    if ((!report.observerFactionId || factionIds.has(report.observerFactionId))
      && (!report.observerPersonId || personIds.has(report.observerPersonId))) {
      reports.set(reportKey(report.observerFactionId, report.observerPersonId, report.cityId), report);
    }
  }
  const observe = (observerFactionId: string | null, observerPersonId: string | null) => {
    const visibleCityIds = getObserverVisibleCityIds(state, observerFactionId, observerPersonId);
    const centers = new Set(observerFactionId
      ? state.cities.filter((item) => item.ownerFactionId === observerFactionId).map((item) => item.id)
      : observerPersonId
        ? [state.persons.find((item) => item.id === observerPersonId)?.cityId].filter((id): id is string => id !== undefined)
        : []);
    for (const target of state.cities) {
      if (!visibleCityIds.has(target.id)) continue;
      const owner = state.factions.find((item) => item.id === target.ownerFactionId);
      if (!owner) continue;
      const source = centers.has(target.id)
        ? observerPersonId ? 'person-location' : 'own-city'
        : 'adjacent-city';
      reports.set(reportKey(observerFactionId, observerPersonId, target.id), {
        observerFactionId, observerPersonId, cityId: target.id, observedDate: state.date, source,
        ownerFactionName: owner.name, population: target.population, land: target.land, fort: target.fort,
        fixedGarrison: target.fixedGarrison, movableGarrison: liubiao196TroopsTotal(target.movableGarrison)
      });
    }
  };
  for (const observer of state.factions) {
    const ruler = state.persons.find((item) => item.id === observer.rulerPersonId && item.status === 'alive');
    if (observer.rulerPersonId && ruler) observe(observer.id, null);
  }
  const player = state.persons.find((item) => item.id === state.playerPersonId && item.status === 'alive');
  if (player && player.id !== state.rulerPersonId) observe(null, player.id);
  return { ...state, intelligenceReports: [...reports.values()].sort((first, second) =>
    (first.observerFactionId ?? first.observerPersonId ?? '').localeCompare(second.observerFactionId ?? second.observerPersonId ?? '')
    || first.cityId.localeCompare(second.cityId)) };
}

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  if (!isRecord(parsed) || typeof parsed.version !== 'number' || ![4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].includes(parsed.version)) throw new Error('Invalid Liubiao 196 save: unsupported version');
  const saveVersion = Number(parsed.version);
  parsed.version = 22;
  if (saveVersion < 19) parsed.intelligenceReports = [];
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
  if (!Array.isArray(savedFactions) || !Array.isArray(savedCities) || !Array.isArray(savedPersons) || !Array.isArray(savedPersonRelations) || !Array.isArray(savedPoliticalBlocs) || !Array.isArray(savedArmies) || !Array.isArray(savedCampaigns) || !Array.isArray(savedTransfers) || !Array.isArray(savedPersonTransfers) || !Array.isArray(savedProposals) || !Array.isArray(savedTreaties) || !Array.isArray(savedNotifications) || !Array.isArray(savedLog) || !Array.isArray(parsed.intelligenceReports)
    || !Array.isArray(savedFactions)) invalid();
  parsed.transfers = savedTransfers;
  parsed.personTransfers = savedPersonTransfers;
  // 19 -> 20：旧合计可调守军与在途调兵合计全量注入步兵，骑兵/水军置 0。
  // 已是三兵种结构的存档保持其兵种数值，与其余既有迁移链一起交由后面的完整加载校验。
  if (saveVersion < 20) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      if (typeof entry.movableGarrison === 'number') {
        if (!isIntegerInRange(entry.movableGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
        entry.movableGarrison = { infantry: entry.movableGarrison, cavalry: 0, navy: 0 };
      }
    }
    for (const entry of savedTransfers) {
      if (!isRecord(entry)) invalid();
      if (typeof entry.troops === 'number') {
        if (!isIntegerInRange(entry.troops, 1, Number.MAX_SAFE_INTEGER)) invalid();
        entry.infantry = entry.troops;
        entry.cavalry = 0;
        entry.navy = 0;
        delete entry.troops;
      }
    }
  }
  // 20 -> 21：旧档注入训练度中性基准、空训练冷却记录与在途出征训练度快照。
  // MUST NOT 猜测历史训练值；v21 存档不注入，缺字段交由加载校验整档拒绝。
  // 本块位于 < 20 分兵种迁移之后，保持扁平 if (saveVersion < N) 链顺序。
  if (saveVersion < 21) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      entry.training = liubiao196TrainingParams.initial;
      entry.civicWorks = {};
    }
    for (const entry of savedCampaigns) {
      if (!isRecord(entry)) invalid();
      entry.trainingAtLaunch = liubiao196TrainingParams.initial;
    }
  }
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
    for (const entry of persons) if (entry.politicalBlocId && !knownPersonIds.has(entry.id)) savedPersons.push({ ...entry, concubineIds: [...entry.concubineIds] });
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
      if (!savedPersonIds.has(initialPerson.id)) savedPersons.push({ ...initialPerson, concubineIds: [...initialPerson.concubineIds] });
    }
  }
  // 21 -> 22：扩展城市商业/农业工程字段；所有旧版本城市农业初值为 0、工程冷却为空。
  if (saveVersion < 22) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      entry.agriculture = domesticDevelopmentParams.agriculture.initialLevel;
      entry.cityWorks = {};
    }
  }
  if (saveVersion < 17) {
    parsed.scenarioId = 's196';
    parsed.familyHistory = initialFamilyHistory;
    parsed.personActionCooldowns = [];
    parsed.personMemories = [];
    for (const savedFaction of savedFactions) {
      if (!isRecord(savedFaction)) invalid();
      savedFaction.rulerPersonId = savedFaction.id === 'liu-biao'
        ? parsed.rulerPersonId
        : initialRulers[String(savedFaction.id)] ?? null;
      savedFaction.designatedHeirPersonId = savedFaction.id === 'liu-biao'
        ? parsed.designatedHeirPersonId
        : initialHeirs[String(savedFaction.id)] ?? null;
    }
    const cityCountByFaction = savedCities.reduce<Record<string, number>>((totals, savedCity) => {
      if (!isRecord(savedCity) || typeof savedCity.ownerFactionId !== 'string') invalid();
      totals[savedCity.ownerFactionId] = (totals[savedCity.ownerFactionId] ?? 0) + 1;
      return totals;
    }, {});
    for (const savedPerson of savedPersons) {
      if (!isRecord(savedPerson) || typeof savedPerson.id !== 'string') invalid();
      const biography = personLifeData[savedPerson.id];
      if (!biography) invalid();
      savedPerson.sex = biography.sex;
      savedPerson.birthYear = biography.birthYear;
      savedPerson.deathYear = biography.deathYear;
      savedPerson.health = 'healthy';
      if (savedPerson.status === 'alive') savedPerson.deathDate = null;
      savedPerson.reputation = Number(savedPerson.charisma) * 2
        + (initialRulers[String(savedPerson.factionId)] === savedPerson.id ? (cityCountByFaction[String(savedPerson.factionId)] ?? 0) * 20 : 0);
      savedPerson.spouseId = null;
      savedPerson.concubineIds = [];
      savedPerson.fatherId = null;
      savedPerson.motherId = null;
      savedPerson.birthOrder = null;
      savedPerson.adoptiveParentId = null;
      savedPerson.adoptionDate = null;
      savedPerson.lineage = 'none';
      savedPerson.educationFocus = null;
      savedPerson.nextMemorySequence = 1;
    }
    const savedLiuBiao = savedPersons.find((entry) => isRecord(entry) && entry.id === 'liu-biao');
    const savedCaiLady = savedPersons.find((entry) => isRecord(entry) && entry.id === 'cai-lady');
    if (!isRecord(savedLiuBiao) || !isRecord(savedCaiLady)) invalid();
    const marriageEndedDate = savedLiuBiao.status === 'deceased' ? savedLiuBiao.deathDate
      : savedCaiLady.status === 'deceased' ? savedCaiLady.deathDate : null;
    const marriageActive = savedLiuBiao.status === 'alive' && savedCaiLady.status === 'alive';
    savedLiuBiao.spouseId = marriageActive ? 'cai-lady' : null;
    savedCaiLady.spouseId = marriageActive ? 'liu-biao' : null;
    parsed.familyHistory = [{ ...initialFamilyHistory[0]!, endedDate: marriageEndedDate }];
  }
  const savedHistoricalEvents = parsed.historicalEvents;
  const savedRandomEventHistory = parsed.randomEventHistory;
  if (!Array.isArray(savedHistoricalEvents) || !Array.isArray(savedRandomEventHistory)) invalid();
  const savedFamilyHistory = parsed.familyHistory;
  const savedPersonActionCooldowns = parsed.personActionCooldowns;
  const savedPersonMemories = parsed.personMemories;
  const hasPendingSuccession = Array.isArray(parsed.notifications) && parsed.notifications.some((entry) => isRecord(entry) && entry.kind === 'succession-choice');
  if (parsed.scenarioId !== 's196' || !Array.isArray(savedFamilyHistory)
    || !Array.isArray(savedPersonActionCooldowns) || !Array.isArray(savedPersonMemories)) invalid();
  if (typeof parsed.playerPersonId !== 'string' || parsed.rulerPersonId !== null && typeof parsed.rulerPersonId !== 'string'
    || parsed.designatedHeirPersonId !== null && typeof parsed.designatedHeirPersonId !== 'string') invalid();

  const factionIds = new Set<string>();
  for (const entry of savedFactions) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || factionIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (!['wangdao', 'badao', 'wodao', 'local'].includes(String(entry.doctrine)) || !isRecord(entry.resources)) invalid();
    if (entry.rulerPersonId !== null && typeof entry.rulerPersonId !== 'string') invalid();
    if (entry.designatedHeirPersonId !== null && typeof entry.designatedHeirPersonId !== 'string') invalid();
    if (!isIntegerInRange(entry.resources.gold, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.resources.food, 0, Number.MAX_SAFE_INTEGER)) invalid();
    factionIds.add(entry.id);
  }

  const cityIds = new Set<string>();
  for (const entry of savedCities) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || cityIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (!['Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'].includes(String(entry.region)) || typeof entry.ownerFactionId !== 'string' || !factionIds.has(entry.ownerFactionId)) invalid();
    if (![entry.x, entry.y].every((value) => typeof value === 'number' && Number.isFinite(value))) invalid();
    if (!isIntegerInRange(entry.population, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.agriculture, domesticDevelopmentParams.agriculture.initialLevel, domesticDevelopmentParams.agriculture.maxLevel) || !isIntegerInRange(entry.fort, 0, 100)) invalid();
    if (typeof entry.mobilizedPopulationPercent !== 'number' || !Number.isFinite(entry.mobilizedPopulationPercent) || entry.mobilizedPopulationPercent < 0 || entry.mobilizedPopulationPercent > liubiao196MaxMobilizedPopulationPercent) invalid();
    if (!isRecord(entry.movableGarrison)
      || !isIntegerInRange(entry.movableGarrison.infantry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.cavalry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.navy, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
    const civicWorks = entry.civicWorks;
    if (!isIntegerInRange(entry.training, liubiao196TrainingParams.min, liubiao196TrainingParams.max) || !isRecord(civicWorks)) invalid();
    for (const key of ['lastPacifyDate', 'lastRelieveDate', 'lastLevyDate', 'lastTrainDate'] as const) {
      const recorded = civicWorks[key];
      if (recorded !== undefined && (!isValidDate(recorded) || dateOrdinal(recorded) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
    }
    const cityWorks = entry.cityWorks;
    if (!isRecord(cityWorks)) invalid();
    for (const key of ['lastDevelopDate', 'lastAgricultureDate', 'lastFortifyDate'] as const) {
      const recorded = cityWorks[key];
      if (recorded !== undefined && (!isValidDate(recorded) || dateOrdinal(recorded) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
    }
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
  if (saveVersion < 18) {
    if (!('holderPersonId' in parsed.ambition)) {
      const ambitionForPlayer = parsed.playerPersonId === parsed.rulerPersonId
        ? parsed.ambition.id === 'unify-jingzhou' && parsed.ambition.title === '据有荆州'
        : parsed.ambition.id === 'earn-merit' && parsed.ambition.title === '以功立名';
      if (!hasPendingSuccession && !ambitionForPlayer) invalid();
      if (!['active', 'completed'].includes(String(parsed.ambition.status))) invalid();
      if (parsed.ambition.status === 'active' && parsed.ambition.completedDate !== null) invalid();
      if (parsed.ambition.status === 'completed' && (!isValidDate(parsed.ambition.completedDate) || dateOrdinal(parsed.ambition.completedDate) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
    }
  } else if ('holderPersonId' in parsed.ambition) {
    if (typeof parsed.ambition.holderPersonId !== 'string' || parsed.ambition.holderPersonId !== parsed.playerPersonId
      || !['AMB-L-01', 'AMB-L-02', 'AMB-L-03', 'AMB-L-04', 'AMB-L-05'].includes(String(parsed.ambition.id))
      || typeof parsed.ambition.title !== 'string' || parsed.ambition.generatedIdentity !== 'ruler'
      || !isValidDate(parsed.ambition.generatedDate) || !isIntegerInRange(parsed.ambition.chain, 1, Number.MAX_SAFE_INTEGER)
      || parsed.ambition.targetRegion !== null && !['Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'].includes(String(parsed.ambition.targetRegion))
      || parsed.ambition.targetValue !== null && !isIntegerInRange(parsed.ambition.targetValue, 1, Number.MAX_SAFE_INTEGER)
      || parsed.ambition.id === 'AMB-L-01' && (!parsed.ambition.targetRegion || parsed.ambition.targetValue !== null)
      || parsed.ambition.id !== 'AMB-L-01' && (parsed.ambition.targetRegion !== null || !isIntegerInRange(parsed.ambition.targetValue, 1, Number.MAX_SAFE_INTEGER))
      || !['active', 'failed'].includes(String(parsed.ambition.status))
      || parsed.ambition.status === 'failed' && !hasPendingSuccession) invalid();
    if (parsed.ambition.status === 'active' && parsed.ambition.completedDate !== null
      || parsed.ambition.status === 'completed' && !isValidDate(parsed.ambition.completedDate)
      || parsed.ambition.status === 'failed' && parsed.ambition.completedDate !== null) invalid();
  } else if (!hasPendingSuccession && (parsed.ambition.id !== 'earn-merit' || parsed.ambition.title !== '以功立名'
    || parsed.playerPersonId === parsed.rulerPersonId || !['active', 'completed'].includes(String(parsed.ambition.status)))) invalid();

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
    if (!['none', 'administrator', 'strategist', 'chief-of-staff', 'principal-clerk', 'regional-inspector', 'regional-clerk', 'staff-officer', 'general'].includes(String(entry.office))) invalid();
    if (!['male', 'female'].includes(String(entry.sex)) || !isIntegerInRange(entry.birthYear, 1, 9999)
      || entry.deathYear !== null && !isIntegerInRange(entry.deathYear, Number(entry.birthYear), 9999)
      || !['healthy', 'ill', 'severe'].includes(String(entry.health))) invalid();
    if (!isIntegerInRange(entry.reputation, 0, 1000) || entry.spouseId !== null && typeof entry.spouseId !== 'string'
      || !Array.isArray(entry.concubineIds) || entry.concubineIds.length > 3
      || entry.concubineIds.some((id) => typeof id !== 'string')
      || entry.fatherId !== null && typeof entry.fatherId !== 'string' || entry.motherId !== null && typeof entry.motherId !== 'string'
      || entry.birthOrder !== null && !isIntegerInRange(entry.birthOrder, 1, Number.MAX_SAFE_INTEGER)
      || entry.adoptiveParentId !== null && typeof entry.adoptiveParentId !== 'string'
      || entry.adoptionDate !== null && !isValidDate(entry.adoptionDate)
      || !['none', 'legitimate', 'concubine'].includes(String(entry.lineage))
      || ![null, 'civil', 'martial', 'strategy', 'administration', 'diplomacy'].includes(entry.educationFocus as string | null)
      || !isIntegerInRange(entry.nextMemorySequence, 1, Number.MAX_SAFE_INTEGER)) invalid();
    if (![entry.leadership, entry.might, entry.intellect, entry.politics, entry.charisma, entry.loyalty].every((value) => isIntegerInRange(value, 0, 100))) invalid();
    if (!['alive', 'deceased'].includes(String(entry.status)) || entry.deathDate !== null && !isValidDate(entry.deathDate)) invalid();
    if (entry.successorId !== null && typeof entry.successorId !== 'string') invalid();
    if (entry.politicalBlocId !== null && !['cai-aligned', 'liu-qi-aligned', 'jingzhou-officials'].includes(String(entry.politicalBlocId))) invalid();
    personIds.add(entry.id);
  }
  if (parsed.rulerPersonId !== null && (!personIds.has(parsed.rulerPersonId) || !savedPersons.some((entry) => isRecord(entry) && entry.id === parsed.rulerPersonId && entry.status === 'alive'))) invalid();
  if (!personIds.has(parsed.playerPersonId) || !hasPendingSuccession && !savedPersons.some((entry) => isRecord(entry) && entry.id === parsed.playerPersonId && entry.status === 'alive')) invalid();
  for (const entry of savedFactions) {
    if (!isRecord(entry) || entry.rulerPersonId === null) continue;
    const ruler = savedPersons.find((candidate) => isRecord(candidate) && candidate.id === entry.rulerPersonId);
    if (!isRecord(ruler) || ruler.factionId !== entry.id || ruler.status !== 'alive') invalid();
  }
  for (const entry of savedFactions) {
    if (!isRecord(entry) || entry.designatedHeirPersonId === null) continue;
    const heir = savedPersons.find((candidate) => isRecord(candidate) && candidate.id === entry.designatedHeirPersonId);
    if (!isRecord(heir) || heir.factionId !== entry.id || heir.status !== 'alive' || getLiubiao196PersonAge(heir as unknown as Liubiao196Person, parsed.date as Liubiao196Date) < 16) invalid();
  }
  const familyRelationIds = new Set<string>();
  for (const entry of savedFamilyHistory) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || familyRelationIds.has(entry.id)
      || typeof entry.personAId !== 'string' || !personIds.has(entry.personAId)
      || typeof entry.personBId !== 'string' || !personIds.has(entry.personBId)
      || !['spouse', 'concubine', 'adoption'].includes(String(entry.kind))
      || entry.formedDate !== null && !isValidDate(entry.formedDate)
      || entry.endedDate !== null && !isValidDate(entry.endedDate)) invalid();
    familyRelationIds.add(entry.id);
  }
  const cooldownKeys = new Set<string>();
  for (const entry of savedPersonActionCooldowns) {
    if (!isRecord(entry) || typeof entry.actorPersonId !== 'string' || !personIds.has(entry.actorPersonId)
      || typeof entry.targetPersonId !== 'string' || !personIds.has(entry.targetPersonId)
      || !['visit', 'recruit', 'gift'].includes(String(entry.action)) || !isValidDate(entry.lastUsedDate)
      || dateOrdinal(entry.lastUsedDate) > dateOrdinal(parsed.date as Liubiao196Date)) invalid();
    const key = `${entry.actorPersonId}:${entry.targetPersonId}:${entry.action}`;
    if (cooldownKeys.has(key)) invalid();
    cooldownKeys.add(key);
  }
  const memoryKeys = new Set<string>();
  const memoryCounts = new Map<string, number>();
  const memoryEventTypes = ['appointment', 'visit', 'gift', 'recruitment', 'aid', 'proposal', 'treaty', 'break-treaty',
    'attack', 'occupation', 'capture', 'release', 'execution', 'succession', 'marriage', 'adoption', 'birth', 'education', 'death'];
  for (const entry of savedPersonMemories) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.observerPersonId !== 'string'
      || !personIds.has(entry.observerPersonId) || !isIntegerInRange(entry.sequence, 1, Number.MAX_SAFE_INTEGER)
      || entry.id !== `memory-${entry.observerPersonId}-${entry.sequence}`
      || entry.actorPersonId !== null && (typeof entry.actorPersonId !== 'string' || !personIds.has(entry.actorPersonId))
      || entry.targetPersonId !== null && (typeof entry.targetPersonId !== 'string' || !personIds.has(entry.targetPersonId))
      || entry.cityId !== null && (typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId))
      || !memoryEventTypes.includes(String(entry.eventType)) || !isValidDate(entry.date)
      || dateOrdinal(entry.date) > dateOrdinal(parsed.date as Liubiao196Date)
      || !['witnessed', 'visible', 'public'].includes(String(entry.source))
      || !isIntegerInRange(entry.importance, 0, 2)) invalid();
    const key = `${entry.observerPersonId}:${entry.sequence}`;
    if (memoryKeys.has(key)) invalid();
    memoryKeys.add(key);
    memoryCounts.set(entry.observerPersonId, (memoryCounts.get(entry.observerPersonId) ?? 0) + 1);
    const observer = savedPersons.find((candidate) => isRecord(candidate) && candidate.id === entry.observerPersonId);
    if (!isRecord(observer) || !isIntegerInRange(observer.nextMemorySequence, 1, Number.MAX_SAFE_INTEGER)
      || Number(observer.nextMemorySequence) <= Number(entry.sequence)) invalid();
  }
  if ([...memoryCounts.values()].some((count) => count > 100)) invalid();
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
  const designatedHeir = parsed.designatedHeirPersonId === null ? null : savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.designatedHeirPersonId);
  if (parsed.designatedHeirPersonId !== null && (!isRecord(designatedHeir) || designatedHeir.status !== 'alive' || designatedHeir.factionId !== 'liu-biao')) invalid();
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
    if (typeof entry.commanderId !== 'string' || !personIds.has(entry.commanderId)
      || entry.deputyId !== null && (typeof entry.deputyId !== 'string' || !personIds.has(entry.deputyId))) invalid();
    if (![entry.infantry, entry.cavalry, entry.navy, entry.food].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER))
      || !isIntegerInRange(entry.trainingAtLaunch, liubiao196TrainingParams.min, liubiao196TrainingParams.max)) invalid();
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
    if (![entry.infantry, entry.cavalry, entry.navy, entry.food].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER))
      || (entry.infantry as number) + (entry.cavalry as number) + (entry.navy as number) < 1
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
    if (!['battle-complete', 'diplomacy', 'event', 'ambition-complete', 'succession-choice', 'person-event'].includes(String(entry.kind)) || typeof entry.pause !== 'boolean') invalid();
    if (entry.personId !== undefined && (typeof entry.personId !== 'string' || !personIds.has(entry.personId))) invalid();
    if (entry.candidatePersonIds !== undefined && (!Array.isArray(entry.candidatePersonIds)
      || entry.candidatePersonIds.some((personId) => typeof personId !== 'string' || !personIds.has(personId)))) invalid();
    if (entry.kind === 'succession-choice' && (!entry.pause || typeof entry.personId !== 'string' || !Array.isArray(entry.candidatePersonIds))) invalid();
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
      if (typeof report.commanderId !== 'string' || !personIds.has(report.commanderId)
        || report.deputyId !== null && (typeof report.deputyId !== 'string' || !personIds.has(report.deputyId))) invalid();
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

  if (saveVersion < 18) {
    const savedRulerAmbitions = Array.isArray(parsed.rulerAmbitions) ? parsed.rulerAmbitions : [];
    let migrated = {
      ...parsed,
      version: 22,
      rulerAmbitions: savedRulerAmbitions.filter((entry) => isRecord(entry) && typeof entry.holderPersonId === 'string'
        && savedPersons.some((person) => isRecord(person) && person.id === entry.holderPersonId && person.status === 'alive')
        && savedFactions.some((faction) => isRecord(faction) && faction.rulerPersonId === entry.holderPersonId)),
      ambitionHistory: Array.isArray(parsed.ambitionHistory) ? parsed.ambitionHistory : []
    } as unknown as Liubiao196State;
    const savedAmbition = parsed.ambition;
    if (isRecord(savedAmbition) && !('holderPersonId' in savedAmbition)
      && parsed.playerPersonId === parsed.rulerPersonId && parsed.rulerPersonId !== null) {
      const completedRecords: Liubiao196AmbitionRecord[] = [];
      const completedCount = migrated.ambitionHistory.filter((record) => record.ambition.holderPersonId === parsed.playerPersonId && record.status === 'completed').length;
      if (savedAmbition.id === 'unify-jingzhou' && savedAmbition.status === 'completed' && isValidDate(savedAmbition.completedDate)) {
        const completedAmbition: Liubiao196Ambition = {
          holderPersonId: String(parsed.playerPersonId), id: 'AMB-L-01', title: '据有一州', generatedIdentity: 'ruler',
          generatedDate: { year: 196, month: 1, day: 1 }, chain: completedCount + 1,
          targetRegion: 'Jingzhou', targetValue: null, status: 'completed', completedDate: savedAmbition.completedDate
        };
        completedRecords.push({
          ambition: completedAmbition, status: 'completed', resolvedDate: savedAmbition.completedDate,
          reward: { gold: 0, food: 0, reputation: 0, favor: 0 }
        });
      }
      migrated = {
        ...migrated,
        ambitionHistory: [...migrated.ambitionHistory, ...completedRecords]
      };
      const chain = migrated.ambitionHistory.filter((record) => record.ambition.holderPersonId === parsed.playerPersonId && record.status === 'completed').length + 1;
      const historical = dateOrdinal(migrated.date) === dateOrdinal({ year: 196, month: 1, day: 1 })
        ? getHistoricalRulerAmbition(migrated, String(parsed.playerPersonId)) : null;
      const savedGoalCompleted = savedAmbition.id === 'unify-jingzhou' && savedAmbition.status === 'completed';
      const generated = savedAmbition.id === 'unify-jingzhou' && !savedGoalCompleted
        ? null
        : savedGoalCompleted || !historical
        ? generateRulerAmbition(migrated, String(parsed.playerPersonId), chain, savedGoalCompleted ? 'AMB-L-01' : null, migrated.date)
        : null;
      migrated = {
        ...migrated,
        rngState: generated?.rngState ?? migrated.rngState,
        ambition: savedAmbition.id === 'unify-jingzhou' && !savedGoalCompleted ? {
          holderPersonId: String(parsed.playerPersonId), id: 'AMB-L-01', title: '据有一州', generatedIdentity: 'ruler',
          generatedDate: { year: 196, month: 1, day: 1 }, chain, targetRegion: 'Jingzhou', targetValue: null,
          status: 'active', completedDate: null
        } : historical && !savedGoalCompleted ? {
          holderPersonId: String(parsed.playerPersonId), id: historical.id, title: historical.title, generatedIdentity: 'ruler',
          generatedDate: { ...migrated.date }, chain, targetRegion: historical.targetRegion, targetValue: historical.targetValue,
          status: 'active', completedDate: null
        } : generated?.ambition ?? {
          holderPersonId: String(parsed.playerPersonId), id: 'AMB-L-01', title: '据有一州', generatedIdentity: 'ruler',
          generatedDate: { ...migrated.date }, chain, targetRegion: 'Jingzhou', targetValue: null,
          status: 'active', completedDate: null
        }
      };
    } else if (isRecord(savedAmbition) && 'holderPersonId' in savedAmbition && savedAmbition.holderPersonId !== parsed.playerPersonId) {
      if (parsed.playerPersonId === parsed.rulerPersonId && parsed.rulerPersonId !== null) {
        const chain = migrated.ambitionHistory.filter((record) => record.ambition.holderPersonId === parsed.playerPersonId && record.status === 'completed').length + 1;
        const historical = dateOrdinal(migrated.date) === dateOrdinal({ year: 196, month: 1, day: 1 })
          ? getHistoricalRulerAmbition(migrated, String(parsed.playerPersonId)) : null;
        const generated = historical ? null : generateRulerAmbition(migrated, String(parsed.playerPersonId), chain, null, migrated.date);
        migrated = {
          ...migrated,
          rngState: generated?.rngState ?? migrated.rngState,
          ambition: historical ? {
            holderPersonId: String(parsed.playerPersonId), id: historical.id, title: historical.title, generatedIdentity: 'ruler',
            generatedDate: { ...migrated.date }, chain, targetRegion: historical.targetRegion, targetValue: historical.targetValue,
            status: 'active', completedDate: null
          } : generated!.ambition
        };
      } else {
        migrated = {
          ...migrated,
          ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null }
        };
      }
    }
    migrated = ensureRulerAmbitions(migrated);
    Object.assign(parsed, migrated);
  }

  if (!Array.isArray(parsed.rulerAmbitions) || !Array.isArray(parsed.ambitionHistory)) invalid();
  const activeAmbitionHolders = new Set<string>();
  const currentAmbitions = [
    ...('holderPersonId' in (parsed.ambition as Record<string, unknown>) && parsed.ambition.status === 'active' ? [parsed.ambition] : []),
    ...parsed.rulerAmbitions
  ];
  for (const entry of currentAmbitions) {
    if (!isRecord(entry) || typeof entry.holderPersonId !== 'string' || activeAmbitionHolders.has(entry.holderPersonId)
      || !personIds.has(entry.holderPersonId) || entry.generatedIdentity !== 'ruler'
      || !['AMB-L-01', 'AMB-L-02', 'AMB-L-03', 'AMB-L-04', 'AMB-L-05'].includes(String(entry.id))
      || typeof entry.title !== 'string' || !isValidDate(entry.generatedDate)
      || dateOrdinal(entry.generatedDate) > dateOrdinal(parsed.date as Liubiao196Date)
      || !isIntegerInRange(entry.chain, 1, Number.MAX_SAFE_INTEGER)
      || entry.targetRegion !== null && !['Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'].includes(String(entry.targetRegion))
      || entry.targetValue !== null && !isIntegerInRange(entry.targetValue, 1, Number.MAX_SAFE_INTEGER)
      || entry.id === 'AMB-L-01' && (!entry.targetRegion || entry.targetValue !== null)
      || entry.id !== 'AMB-L-01' && (entry.targetRegion !== null || !isIntegerInRange(entry.targetValue, 1, Number.MAX_SAFE_INTEGER))
      || entry.status !== 'active' || entry.completedDate !== null) invalid();
    const holder = savedPersons.find((person) => isRecord(person) && person.id === entry.holderPersonId);
    if (!isRecord(holder) || holder.status !== 'alive') invalid();
    if (entry.holderPersonId !== parsed.playerPersonId) {
      const factionOwner = savedFactions.find((faction) => isRecord(faction) && faction.id === holder.factionId);
      if (!isRecord(factionOwner) || factionOwner.rulerPersonId !== entry.holderPersonId) invalid();
    } else if (parsed.rulerPersonId !== entry.holderPersonId) invalid();
    activeAmbitionHolders.add(entry.holderPersonId);
  }
  if ('holderPersonId' in (parsed.ambition as Record<string, unknown>) && parsed.ambition.status === 'failed') {
    const formerPlayer = savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.playerPersonId);
    if (!isRecord(formerPlayer) || formerPlayer.status !== 'deceased' || !hasPendingSuccession) invalid();
  }
  if (!('holderPersonId' in (parsed.ambition as Record<string, unknown>))) {
    const legacy = parsed.ambition as Record<string, unknown>;
    if (legacy.id !== 'earn-merit' || legacy.title !== '以功立名'
      || !['active', 'completed'].includes(String(legacy.status)) || parsed.rulerPersonId === parsed.playerPersonId
      || legacy.status === 'active' && legacy.completedDate !== null
      || legacy.status === 'completed' && (!isValidDate(legacy.completedDate)
        || dateOrdinal(legacy.completedDate) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
  }
  for (const savedFaction of savedFactions) {
    if (!isRecord(savedFaction) || typeof savedFaction.rulerPersonId !== 'string' || savedFaction.rulerPersonId === parsed.playerPersonId) continue;
    const ruler = savedPersons.find((entry) => isRecord(entry) && entry.id === savedFaction.rulerPersonId && entry.status === 'alive');
    if (isRecord(ruler) && !activeAmbitionHolders.has(savedFaction.rulerPersonId)) invalid();
  }
  let previousResolutionDate = 0;
  for (const entry of parsed.ambitionHistory) {
    if (!isRecord(entry) || !isRecord(entry.ambition) || typeof entry.ambition.holderPersonId !== 'string'
      || !personIds.has(entry.ambition.holderPersonId)
      || !['completed', 'failed'].includes(String(entry.status)) || !isValidDate(entry.resolvedDate)
      || dateOrdinal(entry.resolvedDate) > dateOrdinal(parsed.date as Liubiao196Date)
      || !['AMB-L-01', 'AMB-L-02', 'AMB-L-03', 'AMB-L-04', 'AMB-L-05'].includes(String(entry.ambition.id))
      || entry.ambition.generatedIdentity !== 'ruler' || !isValidDate(entry.ambition.generatedDate)
      || dateOrdinal(entry.ambition.generatedDate) > dateOrdinal(entry.resolvedDate)
      || !isIntegerInRange(entry.ambition.chain, 1, Number.MAX_SAFE_INTEGER)
      || entry.ambition.id === 'AMB-L-01' && (!entry.ambition.targetRegion || entry.ambition.targetValue !== null)
      || entry.ambition.id !== 'AMB-L-01' && (entry.ambition.targetRegion !== null || !isIntegerInRange(entry.ambition.targetValue, 1, Number.MAX_SAFE_INTEGER))
      || entry.ambition.status !== entry.status
      || entry.status === 'completed' && (!isValidDate(entry.ambition.completedDate)
        || dateOrdinal(entry.ambition.completedDate) !== dateOrdinal(entry.resolvedDate))
      || entry.status === 'failed' && entry.ambition.completedDate !== null
      || !isRecord(entry.reward)
      || !isIntegerInRange(entry.reward.gold, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.reward.food, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.reward.reputation, 0, 1000)
      || !isIntegerInRange(entry.reward.favor, 0, 100)) invalid();
    const resolved = dateOrdinal(entry.resolvedDate);
    if (resolved < previousResolutionDate) invalid();
    previousResolutionDate = resolved;
  }

  if (saveVersion < 19) {
    parsed.intelligenceReports = refreshLiubiao196Intelligence(parsed as unknown as Liubiao196State).intelligenceReports;
  }
  const intelligenceKeys = new Set<string>();
  const savedIntelligenceReports = parsed.intelligenceReports;
  if (!Array.isArray(savedIntelligenceReports)) invalid();
  for (const entry of savedIntelligenceReports) {
    if (!isRecord(entry) || (entry.observerFactionId === null) === (entry.observerPersonId === null)
      || entry.observerFactionId !== null && (typeof entry.observerFactionId !== 'string' || !factionIds.has(entry.observerFactionId))
      || entry.observerPersonId !== null && (typeof entry.observerPersonId !== 'string' || !personIds.has(entry.observerPersonId))
      || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId) || !isValidDate(entry.observedDate)
      || dateOrdinal(entry.observedDate) > dateOrdinal(parsed.date as Liubiao196Date)
      || !['own-city', 'adjacent-city', 'person-location'].includes(String(entry.source))
      || typeof entry.ownerFactionName !== 'string'
      || !isIntegerInRange(entry.population, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.fort, 0, 100)
      || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
    const key = `${entry.observerFactionId ?? ''}:${entry.observerPersonId ?? ''}:${entry.cityId}`;
    if (intelligenceKeys.has(key)) invalid();
    intelligenceKeys.add(key);
  }

  return parsed as unknown as Liubiao196State;
}