import { normalizeSeed, nextRandom, randomInt } from './rng';
import { additionalHistoricalEvents, randomEventCatalog, type EventEffect } from './eventCatalog';
import { domesticDevelopmentParams } from './generated/domesticDevelopmentParams';
import { diplomacyParams } from './generated/diplomacyParams';
import { campaignParameters } from './generated/campaignParameters';
import { foodScaleParams } from './generated/foodScaleParams';
import { factionStartingFood } from './generated/factionStartingFood';
import { liubiao196RoadTravel, roadTravelSpeedParams, type RoadTravelEntry } from './generated/roadTravel';
import {
  liubiao196ComputeBattleFactors, liubiao196EncounterTerrain, liubiao196SiegeTerrain,
  liubiao196DateOrdinal, liubiao196SpecialtyTroopMultiplier, type Liubiao196BattleFactor
} from './battleMechanics';
import {
  liubiao196AdditionalCities, liubiao196AdditionalFactions, liubiao196AdditionalPersons,
  liubiao196WorldCityIds, liubiao196WorldRegionCityIds
} from './worldCatalog';
import {
  liubiao196FacilityCatalog, liubiao196FacilitySlots, liubiao196FactionMeasureParams,
  liubiao196GrowthParams, liubiao196ResearchCatalog, liubiao196CitySpecialtyCandidates, liubiao196PersonTraitCandidates,
  type Liubiao196CitySpecialtyKind, type Liubiao196FacilityKind, type Liubiao196Personality,
  type Liubiao196ResearchLevel, type Liubiao196ResearchLine, type Liubiao196Specialty
} from './growthCatalog';

const liubiao196RegionIds = Object.keys(liubiao196WorldRegionCityIds);

// [状态: 推断] 用户 2026-12-13 授权：逐城特产取 content/01_world.md §3.13 候选原值。
function inferredCitySpecialty(cityId: string): Liubiao196City['specialty'] {
  const candidate = liubiao196CitySpecialtyCandidates[cityId];
  if (!candidate || candidate.kind === 'none') return null;
  return { kind: candidate.kind, bonusPercent: candidate.bonusPercent };
}

// [状态: 推断] 用户 2026-12-13 授权：逐人个性/特技取 content/01_world.md §3.11 候选原值。
function inferredPersonTraits(personId: string): Pick<Liubiao196Person, 'personality' | 'specialty' | 'traitSource'> {
  const candidate = liubiao196PersonTraitCandidates[personId];
  if (!candidate) return { personality: null, specialty: null, traitSource: null };
  return { personality: candidate.personality, specialty: candidate.specialty, traitSource: 'verified' };
}

export type Liubiao196Troops = Readonly<{ infantry: number; cavalry: number; navy: number }>;

// R5 D-14/D-21：缺粮影响按受影响士兵批次持久保存。q 为等价缺粮日，efficiency 为其派生的
// 效能乘数（max(下限, 1 - q/系数)），fractionalLoss 为尚未凑成整人的累计流失份额。
export type Liubiao196ShortageCohort = Readonly<{ q: number; efficiency: number; fractionalLoss: number }>;
export type Liubiao196TroopShortage = Readonly<{
  infantry: Liubiao196ShortageCohort; cavalry: Liubiao196ShortageCohort; navy: Liubiao196ShortageCohort;
}>;
export type Liubiao196GarrisonShortage = Readonly<{
  fixed: Liubiao196ShortageCohort;
  infantry: Liubiao196ShortageCohort; cavalry: Liubiao196ShortageCohort; navy: Liubiao196ShortageCohort;
}>;

export function liubiao196HealthyShortageCohort(): Liubiao196ShortageCohort {
  return { q: 0, efficiency: 1, fractionalLoss: 0 };
}

export function liubiao196HealthyTroopShortage(): Liubiao196TroopShortage {
  return {
    infantry: liubiao196HealthyShortageCohort(),
    cavalry: liubiao196HealthyShortageCohort(),
    navy: liubiao196HealthyShortageCohort()
  };
}

export function liubiao196HealthyGarrisonShortage(): Liubiao196GarrisonShortage {
  return { fixed: liubiao196HealthyShortageCohort(), ...liubiao196HealthyTroopShortage() };
}

export function liubiao196ShortageEfficiency(q: number): number {
  const { efficiencyDivisor, efficiencyFloorPercent } = foodScaleParams.shortage;
  return Math.max(efficiencyFloorPercent / 100, 1 - q / efficiencyDivisor);
}


export function liubiao196TroopsTotal(troops: Liubiao196Troops): number {
  return troops.infantry + troops.cavalry + troops.navy;
}

export type Liubiao196Date = Readonly<{ year: number; month: number; day: number }>;
export type Liubiao196Region = 'Jizhou' | 'Qingzhou' | 'Yanzhou' | 'Yuzhou' | 'Xuzhou' | 'Yangzhou' | 'Jingzhou' | 'Yizhou' | 'Liangzhou' | 'Sili' | 'Bingzhou' | 'Youzhou' | 'Jiaozhou';
export type Liubiao196Office = 'none' | 'administrator' | 'strategist' | 'chief-of-staff' | 'principal-clerk' | 'regional-inspector' | 'regional-clerk' | 'staff-officer' | 'general';
export type Liubiao196BlocId = 'cai-aligned' | 'liu-qi-aligned' | 'jingzhou-officials';
export type Liubiao196CivicWorks = Readonly<{
  lastPacifyDate?: Liubiao196Date;
  lastLevyDate?: Liubiao196Date; lastTrainDate?: Liubiao196Date;
}>;
// 安民固定结算；NPC 沿用 gold-only 分支，relieve-city 已移除。
export type Liubiao196CityWorks = Readonly<{ lastDevelopDate?: Liubiao196Date; lastAgricultureDate?: Liubiao196Date; lastFortifyDate?: Liubiao196Date }>;
export type Liubiao196City = Readonly<{
  id: string; name: string; region: Liubiao196Region; ownerFactionId: string;
  x: number; y: number; population: number; land: number; agriculture: number; welfare: number; fort: number;
  mobilizedPopulationPercent: number; movableGarrison: Liubiao196Troops; fixedGarrison: number;
  // R5 D-14：固定守军与三个可调兵种各自保留缺粮历史；新征士兵按健康批次合流。
  garrisonShortage: Liubiao196GarrisonShortage;
  training: number; campaignFatigue: number; campaignFatigueRecoveryProgress: number;
  civicWorks: Liubiao196CivicWorks; cityWorks: Liubiao196CityWorks;
  developmentFocus: 'commerce' | 'agriculture' | null;
  facilities: readonly Liubiao196Facility[];
  facilityProjects: readonly Liubiao196FacilityProject[];
  // [状态: 推断] 用户 2026-12-13 授权：逐城特产取 content/01_world.md §3.13 候选原值，允许消费。
  specialty: { kind: Liubiao196CitySpecialtyKind; bonusPercent: number } | null;
}>;
export type Liubiao196Faction = Readonly<{
  id: string; name: string; doctrine: 'wangdao' | 'badao' | 'wodao' | 'local';
  rulerPersonId: string | null; designatedHeirPersonId: string | null;
  resources: Readonly<{ gold: number; food: number }>;
}>;
// v23 最小俘虏表达：byFactionId 为捕获势力，cityId 为捕获城市（同时是俘虏驻地），sinceDate 为捕获日期。
// 仅承载数据契约 §2.8 登记的结构，不实现俘虏生命周期或身份权限（玩法仍待 21.06 / 21.13）。
export type Liubiao196Captive = Readonly<{ byFactionId: string; cityId: string; sinceDate: Liubiao196Date }>;
export type Liubiao196Person = Readonly<{
  id: string; name: string; factionId: string | null; cityId: string; office: Liubiao196Office;
  captive: Liubiao196Captive | null;
  sex: 'male' | 'female'; birthYear: number; deathYear: number | null; health: 'healthy' | 'ill' | 'severe';
  reputation: number; spouseId: string | null; concubineIds: readonly string[];
  fatherId: string | null; motherId: string | null; birthOrder: number | null;
  adoptiveParentId: string | null; adoptionDate: Liubiao196Date | null;
  lineage: 'none' | 'legitimate' | 'concubine'; educationFocus: 'civil' | 'martial' | 'strategy' | 'administration' | 'diplomacy' | null;
  nextMemorySequence: number;
  leadership: number; might: number; intellect: number; politics: number; charisma: number; loyalty: number;
  status: 'alive' | 'deceased'; deathDate: Liubiao196Date | null; successorId: string | null;
  politicalBlocId: Liubiao196BlocId | null;
  // [状态: 推断] 用户 2026-12-13 授权：归属取 content/01_world.md §3.11 候选原值并按推断消费；非史实核验。
  personality: Liubiao196Personality | null;
  specialty: Liubiao196Specialty | null;
  traitSource: 'verified' | null;
  experience: number;
}>;
export type Liubiao196PersonRelation = Readonly<{ fromPersonId: string; toPersonId: string; favor: number; trust: number }>;
export type Liubiao196FamilyRelation = Readonly<{ id: string; personAId: string; personBId: string; kind: 'spouse' | 'concubine' | 'adoption'; formedDate: Liubiao196Date | null; endedDate: Liubiao196Date | null }>;
export type Liubiao196PersonActionCooldown = Readonly<{ actorPersonId: string; targetPersonId: string; action: 'visit' | 'recruit' | 'gift'; lastUsedDate: Liubiao196Date }>;
export type Liubiao196PersonMemory = Readonly<{ id: string; observerPersonId: string; sequence: number; actorPersonId: string | null; targetPersonId: string | null; cityId: string | null; eventType: 'appointment' | 'visit' | 'gift' | 'recruitment' | 'aid' | 'proposal' | 'treaty' | 'break-treaty' | 'attack' | 'occupation' | 'capture' | 'release' | 'execution' | 'succession' | 'marriage' | 'adoption' | 'birth' | 'education' | 'death'; date: Liubiao196Date; source: 'witnessed' | 'visible' | 'public'; importance: 0 | 1 | 2 }>;
export type Liubiao196IntelligenceReport = Readonly<{
  observerFactionId: string | null; observerPersonId: string | null; cityId: string; observedDate: Liubiao196Date;
  source: 'own-city' | 'adjacent-city' | 'person-location' | 'scouted'; ownerFactionName: string;
  population: number; land: number; fort: number; fixedGarrison: number; movableGarrison: number;
}>;
// 主动谍报（R-MAP-005）：观察者对目标势力探听所得的道路记录，端点字典序有序；只保留每个观察者的最新一条。
export type Liubiao196ScoutedRoad = Readonly<{
  observerFactionId: string;
  scoutedFactionId: string;
  fromCityId: string; // 字典序较小者
  toCityId: string;   // 字典序较大者
  days: number;
  observedDate: Liubiao196Date;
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
export type Liubiao196SupplyStatus = 'carried' | 'resupplied' | 'interrupted' | 'starving';
export type Liubiao196SiegeKeyNodeReason = 'attacker-setback' | 'siege-day' | 'low-morale' | 'troop-loss';
export type Liubiao196ConsumedSiegeKeyNode = Readonly<{ siegeDay: number; reason: Liubiao196SiegeKeyNodeReason }>;
export type Liubiao196PendingSiegeDecision = Readonly<{
  siegeId: string; siegeDay: number; reasons: readonly Liubiao196SiegeKeyNodeReason[];
}>;
export type Liubiao196Campaign = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string | null;
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
  trainingAtLaunch: number;
  winterLaunch: boolean; withdrawalBaselineTroops: number;
  // M-02 / rules/04_military.md §2.5、rules/03_economy.md §6.1：出发士气 70、补给状态由每日结算派生。
  // 可选仅为兼容直接构造 campaign 的既有测试夹具；规范状态与存档由 launch-campaign / v31 迁移显式补齐，
  // 运行时缺省值统一经 campaignMoraleOf / campaignSupplyOf / campaignLaunchDateOf 取得，MUST NOT 静默改写存档。
  morale?: number; supplyStatus?: Liubiao196SupplyStatus;
  // R5 D-14：出征时按受影响士兵带走缺粮历史，返城/入城时按人数合流。
  shortage?: Liubiao196TroopShortage;
  // rules/02_map.md §4.1：交会先出发判定（发起日期 + 出发城 ID 字典序）。
  launchDate?: Liubiao196Date;
}>;
// M-02 / rules/04_military.md §1.4：到达敌城进入持续围城，从次日起每日结算第 3 步推进一轮。
export type Liubiao196Siege = Readonly<{
  id: string; campaignId: string; factionId: string; defenderFactionId: string;
  fromCityId: string; targetCityId: string; commanderId: string; deputyId: string | null;
  infantry: number; cavalry: number; navy: number; trainingAtLaunch: number;
  morale: number; supplyStatus: Liubiao196SupplyStatus;
  startDate: Liubiao196Date; day: number; winterLaunch: boolean; winterSiegeEntry: boolean;
  shortage?: Liubiao196TroopShortage;
  withdrawalBaselineTroops: number; consecutiveSetbacks: number;
  consumedKeyNodes: readonly Liubiao196ConsumedSiegeKeyNode[];
}>;
export type Liubiao196Transfer = Readonly<{
  id: string; factionId: string; fromCityId: string; targetCityId: string; route: readonly string[];
  infantry: number; cavalry: number; navy: number; food: number; remainingDays: number;
  shortage: Liubiao196TroopShortage;
}>;
export type Liubiao196PersonTransfer = Readonly<{
  id: string; factionId: string; personId: string; fromCityId: string; targetCityId: string;
  route: readonly string[]; remainingDays: number;
}>;
// 21.07 发起侧：提议 action 由三类扩为权威六类（rules/05 §1）。仅扩字符串值域，零 state schema / version 变化。
export const liubiao196DiplomacyActions = ['peace', 'alliance', 'marriage', 'truce', 'submission', 'aid'] as const;
export type Liubiao196DiplomacyAction = (typeof liubiao196DiplomacyActions)[number];
const liubiao196DiplomacyActionLabels: Readonly<Record<Liubiao196DiplomacyAction, string>> = {
  peace: '求和', alliance: '结盟', marriage: '联姻', truce: '停战', submission: '劝降', aid: '借兵'
};
export function liubiao196DiplomacyActionLabel(action: Liubiao196DiplomacyAction): string {
  return liubiao196DiplomacyActionLabels[action];
}
export type Liubiao196Proposal = Readonly<{
  id: string; fromFactionId: string; toFactionId: string; action: Liubiao196DiplomacyAction; daysRemaining: number;
  createdDate: Liubiao196Date; expiresDate: Liubiao196Date; status: 'pending' | 'withdrawn' | 'expired' | 'accepted' | 'rejected';
}>;
export type Liubiao196RecruitmentAllocation = Readonly<{ cityId: string; infantry: number; cavalry: number }>;
export type Liubiao196BattleReport = Readonly<{
  date: Liubiao196Date; fromCityId: string; targetCityId: string;
  attackerFactionId: string; defenderFactionId: string; commanderId: string; deputyId: string | null;
  // Report-time identity; absent in older reports or when no defending commander was known.
  defenderCommanderId?: string;
  infantry: number; cavalry: number; navy: number; attackPower: number; defensePower: number;
  defenderFixedGarrison: number; defenderMovableGarrison: number; fort: number; won: boolean;
  casualties?: Readonly<{
    attackerInfantry: number; attackerCavalry: number; attackerNavy: number;
    defenderFixedGarrison: number; defenderMovableGarrison: number;
  }>;
  // M-02：可选字段，旧存档战报保持缺省；新战斗逐项写入判定依据。
  kind?: 'assault' | 'encounter' | 'siege' | 'relief';
  terrain?: 'plain' | 'mountain' | 'water' | 'pass';
  factorDetails?: readonly Readonly<{ label: string; detail: string }>[];
  siegeDay?: number;
  supplyStatus?: Liubiao196SupplyStatus;
  attackingFactionId?: string;
  defendingFactionId?: string;
  // M-03：关联战争记录，供 30 日和约窗口与理由显示消费。
  warId?: string;
}>;
export type Liubiao196Notification = Readonly<{
  id: string; kind: 'battle-complete' | 'diplomacy' | 'event' | 'ambition-complete' | 'succession-choice' | 'person-event' | 'growth-complete'; title: string; pause: boolean;
  battleReport?: Liubiao196BattleReport; eventDescription?: string;
  siegeDecision?: Liubiao196PendingSiegeDecision;
  eventId?: string; eventCityId?: string;
  personId?: string; candidatePersonIds?: readonly string[];
  proposalId?: string; requestId?: string; warId?: string;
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
// 21.09：停战与永久条约分离的唯一持久化形状；双方 ID 按字典序规范为 (factionAId, factionBId)。
// 21.10 切片 B：数值改由权威规则表生成的 diplomacyParams 派生，不再维护独立手写数字源。
export const liubiao196TruceDurationDays: Readonly<{ initialRemainingDays: number }> = { initialRemainingDays: diplomacyParams.truceDays };
export type Liubiao196Truce = Readonly<{
  factionAId: string; factionBId: string;
  effectiveDate: Liubiao196Date; expiresDate: Liubiao196Date; remainingDays: number;
}>;
// 21.08/21.10 切片 A：外交冷却的唯一持久化形状（docs/implementation/03_data_contract.md §2.8 占位）。
// 双方字典序规范化；唯一键 (factionAId, factionBId, action)。本切片只写 submission/aid，
// gift/break-treaty 值域保留给切片 B，treatyKinds 对前两类恒为空数组（D2）。
export type Liubiao196DiplomacyCooldownAction = 'gift' | 'submission' | 'aid' | 'break-treaty';
export type Liubiao196DiplomacyCooldown = Readonly<{
  factionAId: string; factionBId: string;
  action: Liubiao196DiplomacyCooldownAction;
  treatyKinds: readonly ('peace' | 'alliance' | 'marriage')[];
  lastUsedDate: Liubiao196Date;
}>;
// 21.10 切片 B：全部数值由权威规则表生成的 diplomacyParams 派生（D4）；保留旧导出名仅为兼容既有测试与调用点，
// 不再作为独立数字源。四个动作的 30 日冷却由生成器校验一致后统一派生。
export const liubiao196DiplomacyParams: Readonly<{
  cooldownDays: number;
  aidFavorThreshold: number; submissionFavorThreshold: number;
  submissionRejectFavorDelta: number; aidRejectFavorDelta: number;
  aidGoldRatePercent: number; aidGoldCap: number;
  aidFoodRatePercent: number; aidFoodCap: number;
  mergedPersonLoyalty: number;
}> = {
  cooldownDays: diplomacyParams.submissionCooldownDays,
  aidFavorThreshold: diplomacyParams.aidFavorThreshold,
  submissionFavorThreshold: diplomacyParams.submissionFavorThreshold,
  submissionRejectFavorDelta: diplomacyParams.submissionRejectFavorDelta,
  aidRejectFavorDelta: diplomacyParams.aidRejectFavorDelta,
  aidGoldRatePercent: diplomacyParams.aidGoldRatePercent,
  aidGoldCap: diplomacyParams.aidGoldCap,
  aidFoodRatePercent: diplomacyParams.aidFoodRatePercent,
  aidFoodCap: diplomacyParams.aidFoodCap,
  mergedPersonLoyalty: diplomacyParams.mergedPersonLoyalty
};
// M-03 / rules/05_diplomacy.md §13–§17：终局、战争、阶段目标、和约与附庸的唯一持久化形状。
export type Liubiao196GameOutcome = Readonly<
  | { result: 'defeat'; reason: 'last-city-lost'; date: Liubiao196Date }
  | { result: 'victory'; reason: 'unification' | 'diplomatic'; date: Liubiao196Date }
>;
export type Liubiao196WarReason = 'take-city' | 'retaliation' | 'ally-defense' | 'independence';
export type Liubiao196War = Readonly<{
  id: string; attackerFactionId: string; defenderFactionId: string; targetCityId: string;
  reason: Liubiao196WarReason; startDate: Liubiao196Date;
  lastBattleDate: Liubiao196Date | null; lastWinnerFactionId: string | null;
  status: 'active' | 'ended'; endDate: Liubiao196Date | null;
}>;
export type Liubiao196PeaceTerm = Readonly<
  | { kind: 'cede-city'; cityId: string }
  | { kind: 'resources'; gold: number; food: number }
  | { kind: 'subjection' }
>;
export type Liubiao196PeaceProposal = Readonly<{
  id: string; warId: string; fromFactionId: string; toFactionId: string;
  term: Liubiao196PeaceTerm; daysRemaining: number; createdDate: Liubiao196Date;
  expiresDate: Liubiao196Date; status: 'pending' | 'accepted' | 'rejected' | 'expired';
}>;
export type Liubiao196VassalRelation = Readonly<{
  suzerainFactionId: string; vassalFactionId: string; establishedDate: Liubiao196Date;
}>;
export type Liubiao196IndependenceRequest = Readonly<{
  id: string; vassalFactionId: string; suzerainFactionId: string;
  daysRemaining: number; createdDate: Liubiao196Date; expiresDate: Liubiao196Date;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}>;
export type Liubiao196StageGoal = Readonly<{
  region: Liubiao196Region; title: string; progress: number; total: number;
  status: 'pending' | 'achieved'; achievedDate: Liubiao196Date | null;
}>;

// M-04 / CAP-15–CAP-18：成长与势力级系统实体。设施/科技数值来自已批准推断目录；
// 人物个性特技与城市特产的 [待确认] 候选只登记在 growthCatalog，不进入开局规范状态。
export type Liubiao196Facility = Readonly<{
  id: string; cityId: string; kind: Liubiao196FacilityKind; completedDate: Liubiao196Date;
}>;
export type Liubiao196FacilityProject = Readonly<{
  id: string; cityId: string; kind: Liubiao196FacilityKind; officerId: string;
  startDate: Liubiao196Date; completionDate: Liubiao196Date;
}>;
export type Liubiao196ResearchProject = Readonly<{
  factionId: string; line: Liubiao196ResearchLine; level: 1 | 2 | 3;
  startDate: Liubiao196Date; completionDate: Liubiao196Date;
}>;
export type Liubiao196FactionMeasure = Readonly<{
  factionId: string;
  reputation: number;
  stability: number;
  research: Liubiao196ResearchProject | null;
  completedResearch: Readonly<Record<Liubiao196ResearchLine, Liubiao196ResearchLevel>>;
}>;

export type Liubiao196HistoricalEvent = Readonly<{
  id: 'jingzhou-tension-196'; status: 'unseen' | 'active' | 'missed' | 'ended';
  checkedDate: Liubiao196Date | null; endsDate: Liubiao196Date | null;
}>;
export type Liubiao196State = Readonly<{
  version: 38; seed: number; rngState: number; date: Liubiao196Date; scenarioId: 's196' | 's200' | 's208';
  playerFactionId: string; gameOutcome: Liubiao196GameOutcome | null;
  /** Current NPC ruler used as the legacy action executor; never determines player control. */
  playerPersonId: string; rulerPersonId: string | null; designatedHeirPersonId: string | null; ambition: Liubiao196Ambition | Liubiao196LegacyAmbition;
  rulerAmbitions: readonly Liubiao196Ambition[]; ambitionHistory: readonly Liubiao196AmbitionRecord[];
  historicalEvent: Liubiao196HistoricalEvent;
  historicalEvents: readonly Liubiao196HistoricalEventRecord[]; randomEventHistory: readonly Liubiao196RandomEventRecord[];
  successionEvent: Liubiao196SuccessionEvent; politicalBlocs: readonly Liubiao196PoliticalBloc[];
  court: Readonly<{ capital: 'changan'; rank: number }>;
  factions: readonly Liubiao196Faction[];
  /** 已消亡势力的永久墓碑；仅用于阻止 ID 复用与校验，不参与任何玩法决策。 */
  retiredFactionIds: readonly string[];
  cities: readonly Liubiao196City[];
  persons: readonly Liubiao196Person[]; personRelations: readonly Liubiao196PersonRelation[]; familyHistory: readonly Liubiao196FamilyRelation[]; personActionCooldowns: readonly Liubiao196PersonActionCooldown[]; personMemories: readonly Liubiao196PersonMemory[]; armies: readonly Liubiao196Army[]; campaigns: readonly Liubiao196Campaign[]; sieges: readonly Liubiao196Siege[]; pendingSiegeDecisions: readonly Liubiao196PendingSiegeDecision[]; transfers: readonly Liubiao196Transfer[]; personTransfers: readonly Liubiao196PersonTransfer[];
  intelligenceReports: readonly Liubiao196IntelligenceReport[];
  scoutedRoads: readonly Liubiao196ScoutedRoad[];
  proposals: readonly Liubiao196Proposal[]; treaties: readonly Liubiao196Treaty[];
  truces: readonly Liubiao196Truce[]; diplomacyCooldowns: readonly Liubiao196DiplomacyCooldown[];
  wars: readonly Liubiao196War[]; peaceProposals: readonly Liubiao196PeaceProposal[];
  vassalRelations: readonly Liubiao196VassalRelation[]; independenceRequests: readonly Liubiao196IndependenceRequest[];
  stageGoals: readonly Liubiao196StageGoal[];
  factionMeasures: readonly Liubiao196FactionMeasure[];
  notifications: readonly Liubiao196Notification[];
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
// 撤军损失率与「至少保留 1 人」钳制来自权威规则 rules/04_military.md §1.2:41（§7 用例 16）。
// [状态: 推断] 该值在本代码库以手写常量提供，属 docs/tasks/18_document_numeric_sources.md 已登记的
// 「手写玩法数值副本 / 无文档读取生成入口」差异的延续；MUST NOT 宣称完成文档读取或生成。
const liubiao196RecallLossPercent = 10;
// M-02 / rules/04_military.md §1.4、§2.5、§4：围城每日伤亡比例、城防下降与上限；
// [状态: 推断] 10/2/30 见 spec/gameplay-rebaseline.product.md §10 D-22，非用户明确确认。
const liubiao196SiegeParams: Readonly<{
  dailyLossRate: number; fortDrop: number; maxDays: number; carriedSiegeDays: number;
  initialMorale: number; starvationMoralePenalty: number; siegeMoralePenalty: number;
}> = {
  dailyLossRate: 0.1, fortDrop: 2, maxDays: 30, carriedSiegeDays: campaignParameters.carriedSiegeDays,
  initialMorale: 70, starvationMoralePenalty: 5, siegeMoralePenalty: 1
};
// 民生参数唯一手写来源；数值依据 docs/rules/03_economy.md §3、§9 明文，
// 模拟与 UI 共用。数值读取/生成入口仍由 tasks/18 后续切片承接。
// 民生参数唯一手写来源；数值依据 docs/rules/03_economy.md §3、§9 明文，
// 模拟与 UI 共用。数值读取/生成入口仍由 tasks/18 后续切片承接。
export const liubiao196CivicParams: Readonly<{
  minWelfare: number; maxWelfare: number; pacifyCostGold: number; pacifyIncrement: number;
  pacifyFoodCost: number; levyBaseGold: number; levyPerLandGold: number;
  levyPopulationDivisor: number; levyDecrement: number; pacifyCooldownDays: number;
  levyCooldownDays: number;
}> = {
  minWelfare: -40, maxWelfare: 30, pacifyCostGold: 80, pacifyIncrement: 8,
  pacifyFoodCost: 250, levyBaseGold: 60, levyPerLandGold: 30,
  levyPopulationDivisor: 2000, levyDecrement: 12, pacifyCooldownDays: 30,
  levyCooldownDays: 60
};

// FR-1/FR-3/U3：战报相关性的单一判据，供通知门禁与战斗结算 pause 共用，避免两处判据漂移。
// 守方君主按判定当时的 state.factions 即时派生；势力不存在或君主为 null 时该候选为 false。
function isBattleReportRelatedToPlayer(state: Liubiao196State, report: Liubiao196BattleReport): boolean {
  const defenderRulerId = state.factions.find((item) => item.id === report.defenderFactionId)?.rulerPersonId ?? null;
  return getLiubiao196IsRelatedToPlayerFaction(state, report.attackerFactionId, report.commanderId)
    || (report.deputyId !== null && getLiubiao196IsRelatedToPlayerFaction(state, report.attackerFactionId, report.deputyId))
    || (defenderRulerId !== null && getLiubiao196IsRelatedToPlayerFaction(state, report.defenderFactionId, defenderRulerId));
}

export function isLiubiao196PlayerNotification(state: Liubiao196State, notification: Liubiao196Notification): boolean {
  if (notification.kind === 'succession-choice' || notification.kind === 'person-event') return false;
  if (notification.kind === 'ambition-complete') return false;
  if (notification.battleReport) return isBattleReportRelatedToPlayer(state, notification.battleReport);
  const historicalEvent = additionalHistoricalEvents.find((event) => notification.id === `event-${event.id}`);
  if (historicalEvent) return historicalEvent.factionIds.includes(state.playerFactionId);
  if (notification.id.startsWith('death-')) {
    const person = state.persons.find((item) => notification.id === `death-${item.id}`);
    return person ? getLiubiao196IsRelatedToPlayerFaction(state, person.factionId, person.id) : false;
  }
  // Other current notices concern the player; legacy battle notices may lack a report.
  return true;
}

export function isLiubiao196WorldNotification(state: Liubiao196State, notification: Liubiao196Notification): boolean {
  if (notification.kind === 'person-event' || notification.kind === 'succession-choice') return false;
  if (notification.kind === 'ambition-complete') {
    const holder = state.persons.find((person) => notification.id.startsWith(`ambition-${person.id}-`));
    return holder !== undefined && holder.factionId !== state.playerFactionId;
  }
  return !isLiubiao196BlockingNotification(state, notification);
}

// R-TIME-005 / rules/01_time.md §7.1：只有「与玩家相关」且要求暂停的通知才阻断时间。
// isLiubiao196PlayerNotification 仍只回答「与玩家相关」（pause:false 也可能为真），
// 供天下动态显示使用；阻断门禁统一改用它与此判据的合取。
export function isLiubiao196BlockingNotification(state: Liubiao196State, notification: Liubiao196Notification): boolean {
  return notification.pause === true && isLiubiao196PlayerNotification(state, notification);
}

export type Liubiao196Command =
  | Readonly<{ type: 'advance-day' }>
  | Readonly<{ type: 'select-player-character'; personId: string }>
  | Readonly<{ type: 'choose-successor'; personId: string }>
  | Readonly<{ type: 'marry-person'; targetPersonId: string }>
  | Readonly<{ type: 'visit-person' | 'recruit-person' | 'gift-person'; targetPersonId: string }>
  | Readonly<{ type: 'take-concubine'; targetPersonId: string }>
  | Readonly<{ type: 'adopt-child'; targetPersonId: string }>
  | Readonly<{ type: 'set-education-focus'; targetPersonId: string; focus: NonNullable<Liubiao196Person['educationFocus']> }>
  | Readonly<{ type: 'designate-heir'; personId: string }>
  | Readonly<{ type: 'appoint'; factionId: string; personId: string; cityId: string; office: Liubiao196Office }>
  | Readonly<{ type: 'move-person'; factionId: string; personId: string; targetCityId: string }>
  | Readonly<{ type: 'appease-bloc'; blocId: Liubiao196BlocId }>
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; infantry: number; cavalry: number; officerId: string }>
  | Readonly<{ type: 'train-troops'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'set-development-focus'; factionId: string; cityId: string; focus: Liubiao196City['developmentFocus'] }>
  | Readonly<{ type: 'develop-commerce' | 'develop-agriculture'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'fortify-city'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'pacify-city'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'levy-tax'; factionId: string; cityId: string; officerId: string }>
  | Readonly<{ type: 'recruit-muster'; factionId: string; allocations: readonly Liubiao196RecruitmentAllocation[] }>
  | Readonly<{ type: 'move-garrison'; factionId: string; fromCityId: string; targetCityId: string; officerId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'launch-campaign'; factionId: string; fromCityId: string; targetCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number }>
  | Readonly<{ type: 'recall-campaign'; factionId: string; campaignId: string }>
  | Readonly<{ type: 'withdraw-siege'; factionId: string; siegeId: string }>
  | Readonly<{ type: 'continue-siege'; factionId: string; siegeId: string }>
  | Readonly<{ type: 'release-captive'; factionId: string; personId: string }>
  // 21.06 §5.3:142 索赎单一命令：factionId = 俘获方，personId = 被俘者（U1，零 state schema 变化）。
  | Readonly<{ type: 'ransom-captive'; factionId: string; personId: string }>
  // 21.06 §5.3:140 登用单一命令：factionId = 俘获方，personId = 被俘者（U1，零 state schema 变化）。
  | Readonly<{ type: 'draft-captive'; factionId: string; personId: string }>
  // 21.06 §5.3:141 处斩单一命令：factionId = 俘获方，personId = 被俘者（U1，零 state schema 变化）。
  | Readonly<{ type: 'execute-captive'; factionId: string; personId: string }>
  // 21.06 §5.3:144 NPC 俘玩家缴纳赎金：无参（A-MIL-005 §6），personId/capturerFactionId 从状态派生（U1，零 state schema 变化）。
  | Readonly<{ type: 'pay-ransom' }>
  // 21.13/21.14 仕官 / 下野：均无参，执行者固定 state.playerPersonId，目标/原势力从状态派生（U1/U13，零 state schema 变化）。
  | Readonly<{ type: 'serve-faction' }>
  | Readonly<{ type: 'retire-from-faction' }>
  // 21.15 起兵（浪人）/ 自立（武将）：均无参，执行者固定 state.playerPersonId（U1/U2，零 state schema 变化）。
  | Readonly<{ type: 'rise-in-arms' }>
  | Readonly<{ type: 'declare-independence' }>
  | Readonly<{ type: 'propose-diplomacy'; fromFactionId: string; toFactionId: string; action: Liubiao196DiplomacyAction }>
  // 21.10 切片 B：赠礼 / 断交为即时外交动作，不是提议，不进入 Proposal.action 六类值域。
  | Readonly<{ type: 'gift-diplomacy'; fromFactionId: string; toFactionId: string }>
  | Readonly<{ type: 'break-treaty'; fromFactionId: string; toFactionId: string }>
  | Readonly<{ type: 'withdraw-diplomacy'; proposalId: string }>
  | Readonly<{ type: 'respond-diplomacy'; proposalId: string; response: 'accept' | 'reject' }>
  | Readonly<{ type: 'propose-peace'; warId: string; term: Liubiao196PeaceTerm }>
  | Readonly<{ type: 'respond-peace'; proposalId: string; response: 'accept' | 'reject' }>
  | Readonly<{ type: 'respond-independence'; requestId: string; response: 'accept' | 'reject' }>
  | Readonly<{ type: 'release-vassal'; suzerainFactionId: string; vassalFactionId: string }>
  // M-04 / CAP-15–CAP-18：科技与设施命令沿用 factionId 固定玩家势力守卫。
  | Readonly<{ type: 'start-research'; factionId: string; line: Liubiao196ResearchLine }>
  | Readonly<{ type: 'build-facility'; factionId: string; cityId: string; officerId: string; kind: Liubiao196FacilityKind }>
  | Readonly<{ type: 'acknowledge-notification'; notificationId: string }>
  | Readonly<{ type: 'resolve-random-event'; notificationId: string; choiceId: string }>
  // R-MAP-005 主动谍报：探听接壤势力的非可见城市与道路（factionId = 目标势力）。
  | Readonly<{ type: 'scout-faction'; factionId: string }>;

const cities: readonly Omit<Liubiao196City, 'agriculture' | 'welfare' | 'cityWorks' | 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison' | 'garrisonShortage' | 'training' | 'campaignFatigue' | 'campaignFatigueRecoveryProgress' | 'civicWorks' | 'developmentFocus' | 'facilities' | 'facilityProjects' | 'specialty'>[] = [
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
  ...liubiao196AdditionalCities
].map(([id, name, region, ownerFactionId, x, y, population, land, fort]) => ({ id: String(id), name: String(name), region: region as Liubiao196Region, ownerFactionId: String(ownerFactionId), x: Number(x), y: Number(y), population: Number(population), land: Number(land), fort: Number(fort) }));

const factions: readonly Omit<Liubiao196Faction, 'resources' | 'rulerPersonId' | 'designatedHeirPersonId'>[] = [
  ['liu-biao', '刘表', 'wangdao'], ['zhang-xiu', '张绣', 'badao'], ['huang-zu', '黄祖', 'local'], ['jingnan-gentry', '荆南豪强', 'local'], ['cao-cao', '曹操', 'badao'], ['yuan-shao', '袁绍', 'badao'], ['sun-quan', '孙权', 'wodao'],
  ['liu-bei', '刘备', 'wangdao'], ['yuan-shu', '袁术', 'badao'], ['kong-rong', '孔融', 'local'], ['qingzhou-turbans', '青州黄巾', 'badao'],
  ['lu-bu', '吕布', 'badao'], ['liu-yao', '刘繇', 'local'], ['ma-teng', '马腾', 'badao'], ['han-sui', '韩遂', 'badao'], ['liu-yan', '刘焉', 'local'], ['zhang-lu', '张鲁', 'local'],
  ['he-yi', '何仪', 'badao'], ['huang-shao', '黄邵', 'badao'], ['liu-pi', '刘辟', 'badao'], ['he-man', '何曼', 'badao'],
  ['local-xuchang', '许县地方势力', 'local'], ['local-ruyang', '汝阳地方势力', 'local'], ['local-chen', '陈县地方势力', 'local'],
  ...liubiao196AdditionalFactions.map(([id, name, doctrine]) => [id, name, doctrine] as const)
].map(([id, name, doctrine]) => ({ id, name, doctrine: doctrine as Liubiao196Faction['doctrine'] }));

const initialRulers: Readonly<Record<string, string>> = {
  'liu-biao': 'liu-biao', 'zhang-xiu': 'zhang-xiu', 'huang-zu': 'huang-zu', 'jingnan-gentry': 'jingnan-commander',
  'cao-cao': 'cao-cao', 'yuan-shao': 'yuan-shao', 'sun-quan': 'sun-quan', 'liu-bei': 'liu-bei', 'yuan-shu': 'yuan-shu',
  'kong-rong': 'kong-rong', 'qingzhou-turbans': 'qingzhou-commander', 'lu-bu': 'lu-bu', 'liu-yao': 'liu-yao',
  'ma-teng': 'ma-teng', 'han-sui': 'han-sui', 'liu-yan': 'liu-yan', 'zhang-lu': 'zhang-lu',
  'li-jue': 'li-jue', 'zhang-yang': 'zhang-yang', 'zhang-yan': 'zhang-yan',
  'gong-sun-zan': 'gong-sun-zan', 'gong-sun-du': 'gong-sun-du', 'shi-xie': 'shi-xie'
};
const initialHeirs: Readonly<Record<string, string>> = { 'liu-biao': 'liu-qi' };
const initialFamilyHistory: readonly Liubiao196FamilyRelation[] = [
  { id: 'family-spouse-cai-lady-liu-biao', personAId: 'cai-lady', personBId: 'liu-biao', kind: 'spouse', formedDate: null, endedDate: null }
];

// R5 D-20：兼容既有 [from,to,军队日] 形状；人物调动通过 getLiubiao196RoadDays(..., 'person') 取得人物日。
export const liubiao196Roads: readonly (readonly [string, string, number])[] = liubiao196RoadTravel
  .map((entry) => [entry.from, entry.to, entry.armyDays] as const);

export function getLiubiao196RoadTravel(fromCityId: string, targetCityId: string): RoadTravelEntry | null {
  return liubiao196RoadTravel.find((entry) => entry.from === fromCityId && entry.to === targetCityId
    || entry.from === targetCityId && entry.to === fromCityId) ?? null;
}

export function getLiubiao196RoadDays(fromCityId: string, targetCityId: string, mode: 'army' | 'person' = 'army'): number | null {
  const road = getLiubiao196RoadTravel(fromCityId, targetCityId);
  if (!road) return null;
  return mode === 'person' ? road.personDays : road.armyDays;
}

export function getLiubiao196FriendlyRoute(
  state: Liubiao196State, factionId: string, fromCityId: string, targetCityId: string, mode: 'army' | 'person' = 'army'
) {
  const cityById = new Map(state.cities.map((city) => [city.id, city]));
  if (fromCityId === targetCityId || cityById.get(fromCityId)?.ownerFactionId !== factionId || cityById.get(targetCityId)?.ownerFactionId !== factionId) return null;

  const remaining = new Set(state.cities.filter((city) => city.ownerFactionId === factionId).map((city) => city.id));
  const distances = new Map([...remaining].map((cityId) => [cityId, Number.POSITIVE_INFINITY]));
  const routes = new Map<string, readonly string[]>();
  distances.set(fromCityId, 0);
  routes.set(fromCityId, [fromCityId]);
  const compareRoutes = (first: readonly string[], second: readonly string[]) => {
    for (let index = 0; index < Math.min(first.length, second.length); index += 1) {
      const compared = first[index]!.localeCompare(second[index]!);
      if (compared !== 0) return compared;
    }
    return first.length - second.length;
  };

  while (remaining.size > 0) {
    const current = [...remaining].sort((first, second) =>
      distances.get(first)! - distances.get(second)!
      || compareRoutes(routes.get(first) ?? [first], routes.get(second) ?? [second]))[0]!;
    const currentDistance = distances.get(current)!;
    if (!Number.isFinite(currentDistance)) break;
    remaining.delete(current);
    if (current === targetCityId) break;
    for (const road of liubiao196RoadTravel) {
      const neighbor = road.from === current ? road.to : road.to === current ? road.from : null;
      if (!neighbor || !remaining.has(neighbor)) continue;
      const nextDistance = currentDistance + (mode === 'person' ? road.personDays : road.armyDays);
      const nextRoute = [...routes.get(current)!, neighbor];
      const knownRoute = routes.get(neighbor);
      if (nextDistance > distances.get(neighbor)!
        || nextDistance === distances.get(neighbor)! && knownRoute && compareRoutes(nextRoute, knownRoute) >= 0) continue;
      distances.set(neighbor, nextDistance);
      routes.set(neighbor, nextRoute);
    }
  }

  const days = distances.get(targetCityId)!;
  if (!Number.isFinite(days)) return null;
  const route = routes.get(targetCityId);
  if (!route) return null;
  return { cityIds: [...route], days } as const;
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
  'zhang-lu': { sex: 'male', birthYear: 155, deathYear: 216 }, 'qingzhou-commander': { sex: 'male', birthYear: 160, deathYear: null },
  'li-jue': { sex: 'male', birthYear: 155, deathYear: 198 }, 'zhang-yang': { sex: 'male', birthYear: 155, deathYear: 198 },
  'zhang-yan': { sex: 'male', birthYear: 160, deathYear: null }, 'gong-sun-zan': { sex: 'male', birthYear: 155, deathYear: 199 },
  'gong-sun-du': { sex: 'male', birthYear: 150, deathYear: 204 }, 'shi-xie': { sex: 'male', birthYear: 137, deathYear: 226 }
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
  ['qingzhou-commander', '黄巾渠帅', 'qingzhou-turbans', 'linzi', 70, 75, 45, 38, 52, 72],
  ...liubiao196AdditionalPersons.map(([id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty]) =>
    [id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty] as const)
].map(([id, name, factionId, cityId, leadership, might, intellect, politics, charisma, loyalty]) => ({
  id: String(id), name: String(name), factionId: String(factionId), cityId: String(cityId), office: 'none' as const,
  captive: null,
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
      : ['kuai-yue', 'wen-pin'].includes(String(id)) ? 'jingzhou-officials' as const : null,
  ...inferredPersonTraits(String(id)), experience: 0
}));
const successionHeirs: Readonly<Record<string, Liubiao196Person>> = {
  'liu-qi': persons.find((item) => item.id === 'liu-qi')!,
  'liu-cong': {
    id: 'liu-cong', name: '刘琮', factionId: 'liu-biao', cityId: 'xiangyang', office: 'none', captive: null,
    ...personLifeData['liu-cong'], health: 'healthy', reputation: 130, spouseId: null, concubineIds: [],
    fatherId: null, motherId: null, birthOrder: null, adoptiveParentId: null, adoptionDate: null,
    lineage: 'none', educationFocus: null, nextMemorySequence: 1,
    leadership: 45, might: 42, intellect: 65, politics: 62, charisma: 65, loyalty: 75,
    status: 'alive', deathDate: null, successorId: null, politicalBlocId: 'cai-aligned',
    ...inferredPersonTraits('liu-cong'), experience: 0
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
    .filter((item) => item.captive === null && ((item.office === 'administrator' && item.cityId === cityId) || item.id === owner?.rulerPersonId))
    .sort((first, second) => first.id.localeCompare(second.id));
}
// 同城训练冷却剩余（按 dateOrdinal 差）；恰好 30 日返回 0（允许），29 日返回 1（拒绝）。
export function getLiubiao196TrainingCooldownRemaining(state: Liubiao196State, city: Liubiao196City) {
  const last = city.civicWorks.lastTrainDate;
  if (!last) return 0;
  const cooldownDays = city.facilities.some((item) => item.kind === 'barracks') ? 20 : liubiao196TrainingParams.cooldownDays;
  return Math.max(0, cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
}

export function getLiubiao196DevelopmentOfficers(state: Liubiao196State, factionId: string, cityId: string) {
  const owner = state.factions.find((item) => item.id === factionId);
  return getLiubiao196CityActionPersons(state, factionId, cityId)
    .filter((item) => (item.office === 'administrator' && item.cityId === cityId) || item.id === owner?.rulerPersonId)
    .sort((first, second) => first.id.localeCompare(second.id));
}

// 任命关系不等同于当前行动资格：不合格的在任太守仍阻止玩家直接发展商业/农业。
export function getLiubiao196IncumbentGovernor(state: Liubiao196State, cityId: string): Liubiao196Person | null {
  const target = state.cities.find((item) => item.id === cityId);
  if (!target) return null;
  return state.persons
    .filter((item) => item.office === 'administrator' && item.cityId === target.id && item.factionId === target.ownerFactionId)
    .sort((first, second) => first.id.localeCompare(second.id))[0] ?? null;
}

function getEligibleIncumbentGovernor(state: Liubiao196State, cityId: string): Liubiao196Person | null {
  const governor = getLiubiao196IncumbentGovernor(state, cityId);
  if (!governor) return null;
  const target = city(state, cityId);
  return getLiubiao196DevelopmentOfficers(state, target.ownerFactionId, cityId).some((item) => item.id === governor.id)
    ? governor : null;
}

export function getLiubiao196DevelopmentCooldownRemaining(state: Liubiao196State, city: Liubiao196City, kind: 'commerce' | 'agriculture') {
  const last = kind === 'commerce' ? city.cityWorks.lastDevelopDate : city.cityWorks.lastAgricultureDate;
  if (!last) return 0;
  return Math.max(0, domesticDevelopmentParams[kind].cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
}
// 同城修筑城防冷却剩余（按 dateOrdinal 差）；恰好 30 日返回 0（允许），29 日返回 1（拒绝）。
// 只读写 cityWorks.lastFortifyDate，不占用商业/农业/训练/民生冷却。
export function getLiubiao196FortifyCooldownRemaining(state: Liubiao196State, city: Liubiao196City) {
  const last = city.cityWorks.lastFortifyDate;
  if (!last) return 0;
  return Math.max(0, domesticDevelopmentParams.fortification.cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
}
export function getLiubiao196CivicActionOfficers(state: Liubiao196State, factionId: string, cityId: string) {
  return getLiubiao196DevelopmentOfficers(state, factionId, cityId).filter((person) => person.captive === null);
}
function getCivicCooldownRemaining(state: Liubiao196State, city: Liubiao196City, key: 'lastPacifyDate' | 'lastLevyDate', days: number) {
  const last = city.civicWorks[key];
  if (!last) return 0;
  return Math.max(0, days - (dateOrdinal(state.date) - dateOrdinal(last)));
}
// gold 与 food 共用同一 30 日冷却，只有 lastPacifyDate 一个来源。
export function getLiubiao196PacifyCooldownRemaining(state: Liubiao196State, city: Liubiao196City) {
  return getCivicCooldownRemaining(state, city, 'lastPacifyDate', liubiao196CivicParams.pacifyCooldownDays);
}
export function getLiubiao196LevyCooldownRemaining(state: Liubiao196State, city: Liubiao196City) {
  return getCivicCooldownRemaining(state, city, 'lastLevyDate', liubiao196CivicParams.levyCooldownDays);
}
function hasNonAggressionAgreement(state: Liubiao196State, firstFactionId: string, secondFactionId: string) {
  return state.treaties.some((treaty) => treaty.kind !== 'marriage'
    && ((treaty.fromFactionId === firstFactionId && treaty.toFactionId === secondFactionId)
      || (treaty.fromFactionId === secondFactionId && treaty.toFactionId === firstFactionId)));
}
function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER) { return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min)); }
// rules/10_identity.md §4：NPC 人物名望变化 MUST 钳制在 0..1000，同一结算内按人物合并增量。
function adjustPersonReputations(
  state: Liubiao196State,
  changes: readonly Readonly<{ personId: string; delta: number }>[]
): Liubiao196State {
  const deltaById = new Map<string, number>();
  for (const change of changes) {
    if (change.delta === 0) continue;
    deltaById.set(change.personId, (deltaById.get(change.personId) ?? 0) + change.delta);
  }
  if (deltaById.size === 0) return state;
  return {
    ...state,
    persons: state.persons.map((person) => {
      const delta = deltaById.get(person.id);
      return delta === undefined ? person : { ...person, reputation: clamp(person.reputation + delta, 0, 1000) };
    })
  };
}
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

// 21.09 FR-1/U2：停战唯一键的规范化与独立判据。与永久条约判据（hasNonAggressionAgreement）严格分离。
function normalizeTruceFactionPair(firstFactionId: string, secondFactionId: string): readonly [string, string] {
  return firstFactionId.localeCompare(secondFactionId) <= 0
    ? [firstFactionId, secondFactionId] : [secondFactionId, firstFactionId];
}
function trucePairKey(firstFactionId: string, secondFactionId: string) {
  const [factionAId, factionBId] = normalizeTruceFactionPair(firstFactionId, secondFactionId);
  return `${factionAId}:${factionBId}`;
}
function hasActiveTruce(state: Liubiao196State, firstFactionId: string, secondFactionId: string) {
  const key = trucePairKey(firstFactionId, secondFactionId);
  return state.truces.some((truce) => trucePairKey(truce.factionAId, truce.factionBId) === key);
}
function createTruce(state: Liubiao196State, firstFactionId: string, secondFactionId: string): Liubiao196Truce {
  const [factionAId, factionBId] = normalizeTruceFactionPair(firstFactionId, secondFactionId);
  return {
    factionAId, factionBId, effectiveDate: state.date,
    expiresDate: addDays(state.date, liubiao196TruceDurationDays.initialRemainingDays),
    remainingDays: liubiao196TruceDurationDays.initialRemainingDays
  };
}
function truceFactionNames(state: Liubiao196State, truce: Liubiao196Truce) {
  const nameOf = (id: string) => state.factions.find((faction) => faction.id === id)?.name ?? id;
  return { first: nameOf(truce.factionAId), second: nameOf(truce.factionBId) };
}

// 21.08/21.10 切片 A + 切片 B：外交冷却规范化与单一派生判据。截止日由 lastUsedDate + 30 派生（D2），
// 剩余天数按 dateOrdinal 差计算；恰好 30 日返回 0 即恢复资格（D1），发起与只读预览共用此判据。
function normalizeDiplomacyCooldownPair(firstFactionId: string, secondFactionId: string): readonly [string, string] {
  return firstFactionId.localeCompare(secondFactionId) <= 0
    ? [firstFactionId, secondFactionId] : [secondFactionId, firstFactionId];
}
export function getLiubiao196DiplomacyCooldownDeadline(lastUsedDate: Liubiao196Date): Liubiao196Date {
  return addDays(lastUsedDate, liubiao196DiplomacyParams.cooldownDays);
}
function diplomacyCooldownRecord(
  state: Liubiao196State, firstFactionId: string, secondFactionId: string,
  action: Liubiao196DiplomacyAction | Liubiao196DiplomacyCooldownAction
): Liubiao196DiplomacyCooldown | undefined {
  const [factionAId, factionBId] = normalizeDiplomacyCooldownPair(firstFactionId, secondFactionId);
  return state.diplomacyCooldowns.find((entry) => entry.factionAId === factionAId
    && entry.factionBId === factionBId && entry.action === action);
}
export function getLiubiao196DiplomacyCooldownRemaining(
  state: Liubiao196State, firstFactionId: string, secondFactionId: string,
  action: Liubiao196DiplomacyAction | Liubiao196DiplomacyCooldownAction
): number {
  const record = diplomacyCooldownRecord(state, firstFactionId, secondFactionId, action);
  if (!record) return 0;
  return Math.max(0, dateOrdinal(getLiubiao196DiplomacyCooldownDeadline(record.lastUsedDate)) - dateOrdinal(state.date));
}
function cooldownBlockForAction(
  state: Liubiao196State, firstFactionId: string, secondFactionId: string,
  action: Liubiao196DiplomacyAction | Liubiao196DiplomacyCooldownAction
): { blocked: boolean; reason: string | null } {
  const remaining = getLiubiao196DiplomacyCooldownRemaining(state, firstFactionId, secondFactionId, action);
  if (remaining <= 0) return { blocked: false, reason: null };
  const record = diplomacyCooldownRecord(state, firstFactionId, secondFactionId, action)!;
  const deadline = getLiubiao196DiplomacyCooldownDeadline(record.lastUsedDate);
  return { blocked: true, reason: `30日内已发起，冷却至${deadline.year}-${deadline.month}-${deadline.day}（剩余${remaining}日）` };
}
const treatyKindOrder = ['peace', 'alliance', 'marriage'] as const;
function upsertDiplomacyCooldown(
  state: Liubiao196State, firstFactionId: string, secondFactionId: string, action: Liubiao196DiplomacyCooldownAction,
  treatyKinds: readonly ('peace' | 'alliance' | 'marriage')[] = []
): readonly Liubiao196DiplomacyCooldown[] {
  const [factionAId, factionBId] = normalizeDiplomacyCooldownPair(firstFactionId, secondFactionId);
  const entry: Liubiao196DiplomacyCooldown = {
    factionAId, factionBId, action,
    treatyKinds: [...new Set(treatyKinds)].sort((first, second) => treatyKindOrder.indexOf(first) - treatyKindOrder.indexOf(second)),
    lastUsedDate: state.date
  };
  return [...state.diplomacyCooldowns.filter((item) => item.factionAId !== factionAId
    || item.factionBId !== factionBId || item.action !== action), entry]
    .sort((first, second) => first.factionAId.localeCompare(second.factionAId)
      || first.factionBId.localeCompare(second.factionBId) || first.action.localeCompare(second.action));
}
function diplomacyCooldownBlock(
  state: Liubiao196State, firstFactionId: string, secondFactionId: string, action: Liubiao196DiplomacyAction
): { blocked: boolean; reason: string | null } {
  const direct = cooldownBlockForAction(state, firstFactionId, secondFactionId, action);
  if (direct.blocked) return direct;
  // 21.10 切片 B / D2：断交只冻结被解除的永久条约类型；其它提议与即时动作不受影响。
  if (treatyKindOrder.includes(action as typeof treatyKindOrder[number])) {
    const broken = diplomacyCooldownRecord(state, firstFactionId, secondFactionId, 'break-treaty');
    const remaining = getLiubiao196DiplomacyCooldownRemaining(state, firstFactionId, secondFactionId, 'break-treaty');
    if (broken && remaining > 0 && broken.treatyKinds.includes(action as typeof treatyKindOrder[number])) {
      const deadline = getLiubiao196DiplomacyCooldownDeadline(broken.lastUsedDate);
      return { blocked: true, reason: `断交后30日内不得再次提出${liubiao196DiplomacyActionLabel(action)}，冷却至${deadline.year}-${deadline.month}-${deadline.day}（剩余${remaining}日）` };
    }
  }
  return { blocked: false, reason: null };
}
// 21.10 切片 B / D1：赠礼保护期方向由玩家固定身份派生——NPC 攻击方在 30 日内不得把玩家城市选为出征目标。
export function getLiubiao196GiftProtectionRemaining(
  state: Liubiao196State, attackerFactionId: string, targetFactionId: string
): number {
  if (attackerFactionId === state.playerFactionId || targetFactionId !== state.playerFactionId) return 0;
  const record = diplomacyCooldownRecord(state, attackerFactionId, targetFactionId, 'gift');
  if (!record) return 0;
  const deadline = addDays(record.lastUsedDate, diplomacyParams.giftProtectionDays);
  return Math.max(0, dateOrdinal(deadline) - dateOrdinal(state.date));
}
function hasActiveGiftProtection(state: Liubiao196State, attackerFactionId: string, targetFactionId: string): boolean {
  return getLiubiao196GiftProtectionRemaining(state, attackerFactionId, targetFactionId) > 0;
}

function addYears(date: Liubiao196Date, amount: number): Liubiao196Date {
  const year = date.year + amount;
  return { year, month: date.month, day: Math.min(date.day, daysInMonth(year, date.month)) };
}

export function getLiubiao196GovernorYieldBonus(politics: number) {
  return Math.max(0, Math.floor((politics - 50) / 10));
}

export function getLiubiao196CityYields(
  city: Pick<Liubiao196City, 'population' | 'land'> & Partial<Pick<Liubiao196City, 'agriculture' | 'facilities' | 'specialty'>>,
  governorPolitics?: number,
  options: Readonly<{ domesticMultiplier?: number }> = {}
) {
  void governorPolitics;
  const baseGold = Math.floor(city.population / 1000) + city.land * domesticDevelopmentParams.commerce.monthlyYieldPerLevel;
  // R5 D-09/D-19：粮食基础产出使用 docs/rules/03_economy.md §2.1 的同一标定系数，商业/政治不改粮。
  const baseFood = (Math.floor(city.population / 1000) + (city.agriculture ?? 0)) * foodScaleParams.production.monthlyFoodPerBasePoint;
  const marketMultiplier = city.facilities?.some((item) => item.kind === 'market') ? 1.1 : 1;
  const farmMultiplier = city.facilities?.some((item) => item.kind === 'farm') ? 1.1 : 1;
  const domesticMultiplier = options.domesticMultiplier ?? 1;
  // [状态: 推断] 用户 2026-12-13 授权：逐城特产 +5% 加成，按 content/01_world.md §3.13 推断归属消费。
  const specialty = city.specialty ?? null;
  const specialtyBonus = specialty && specialty.bonusPercent > 0 ? 1 + specialty.bonusPercent / 100 : 1;
  const goldSpecialty = specialty?.kind === 'gold' ? specialtyBonus : 1;
  const foodSpecialty = specialty?.kind === 'food' ? specialtyBonus : 1;
  return {
    gold: Math.floor(baseGold * marketMultiplier * domesticMultiplier * goldSpecialty),
    food: Math.floor(baseFood * farmMultiplier * domesticMultiplier * foodSpecialty)
  };
}

// M-02 / design/02_ui.md §5.3：战前预判逐项列出权威因子，UI 不复制公式或数值常量。
export function getLiubiao196BattlePreview(
  state: Liubiao196State,
  sourceCityId: string,
  targetCityId: string,
  commanderId: string,
  troops: Liubiao196Troops
): {
  attack: number; defense: number; terrain: 'plain' | 'mountain' | 'water' | 'pass';
  factors: readonly Readonly<{ label: string; detail: string }>[]; expectedWin: boolean;
} {
  const source = state.cities.find((item) => item.id === sourceCityId);
  const target = state.cities.find((item) => item.id === targetCityId);
  const commander = state.persons.find((item) => item.id === commanderId) ?? null;
  if (!source || !target || !commander) {
    return { attack: 0, defense: 0, terrain: 'plain', factors: [], expectedWin: false };
  }
  const terrain = liubiao196SiegeTerrain(target.id);
  const defenderCommander = state.persons.find((person) => person.cityId === target.id
    && person.factionId === target.ownerFactionId && person.status === 'alive'
    && person.office === 'administrator') ?? null;
  const factors = computeBattleContext({
    attackerTroops: troops,
    defenderTroops: {
      infantry: target.fixedGarrison, cavalry: target.movableGarrison.infantry,
      navy: target.movableGarrison.cavalry + target.movableGarrison.navy
    },
    attackerCommander: commander.status === 'alive' ? commander : null,
    defenderCommander,
    attackerMorale: getLiubiao196CampaignDepartureMorale(source, commander),
    defenderMorale: null, terrain,
    defenderStarvation: false,
    defenderGarrisonEfficiency: getLiubiao196CityDefenseEfficiency(target),
    firstRound: true
  });
  const guardMultiplier = defenderCommander?.traitSource === 'verified' && defenderCommander.specialty === '守将' ? 1.1 : 1;
  const powers = effectivePowers(
    attackPowerFor(troops, commander.status === 'alive' ? commander : null, source.training,
      getLiubiao196ResearchMultiplier(state, source.ownerFactionId, 'military')),
    Math.floor(liubiao196CityDefense(target) * guardMultiplier), factors
  );
  return {
    attack: powers.attack, defense: powers.defense, terrain,
    factors: factorDetailsOf(factors.factors), expectedWin: powers.attack >= powers.defense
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
  const winterLaunch = campaignParameters.winterMonths.includes(state.date.month);
  const marchDays = winterLaunch
    ? Math.ceil(road[2] * campaignParameters.marchMultiplierNumerator / campaignParameters.marchMultiplierDenominator)
    : road[2];
  const coveredDays = marchDays + campaignParameters.carriedSiegeDays;
  const baseFood = Math.max(0, Math.ceil(troops * coveredDays));
  const tensionAdjustedFood = isJingzhouTensionActive(state) ? baseFood + Math.ceil(baseFood / 10) : baseFood;
  return winterLaunch
    ? Math.ceil(tensionAdjustedFood * campaignParameters.foodMultiplierNumerator / campaignParameters.foodMultiplierDenominator)
    : tensionAdjustedFood;
}

// Read-only UI eligibility, independent of troop count and food. Permanent
// treaties constrain NPC targeting only; the player campaign is limited by truces.
export function getLiubiao196CampaignDiplomacyBlockReason(state: Liubiao196State, factionId: string, targetFactionId: string): string | null {
  // 05_diplomacy.md §5：求和与结盟不阻止玩家主动出征；永久条约限制只约束非玩家势力。
  if (factionId !== state.playerFactionId && hasNonAggressionAgreement(state, factionId, targetFactionId)) return '现有求和或结盟条约阻止出征';
  if (hasActiveTruce(state, factionId, targetFactionId)) return '停战期间不能出征';
  if (isFactionVassalOf(state, factionId, targetFactionId)) return '附庸不能向宗主出征';
  return null;
}

export function getLiubiao196CampaignTravelDays(state: Liubiao196State, fromCityId: string, targetCityId: string): number {
  const road = liubiao196Roads.find(([from, to]) => from === fromCityId && to === targetCityId
    || from === targetCityId && to === fromCityId);
  if (!road) throw new Error('Campaign travel days require adjacent cities');
  return campaignParameters.winterMonths.includes(state.date.month)
    ? Math.ceil(road[2] * campaignParameters.marchMultiplierNumerator / campaignParameters.marchMultiplierDenominator)
    : road[2];
}

export function getLiubiao196CityAutumnHarvest(city: Pick<Liubiao196City, 'population'>) {
  // R5 D-09：秋收不受农业等级/月粮乘数影响，使用每千人口基础权重 × 统一粮食标定系数。
  return Math.floor(city.population / 1000) * foodScaleParams.production.autumnHarvestPointsPerThousand
    * foodScaleParams.production.monthlyFoodPerBasePoint;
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
      return owner?.rulerPersonId === ambition.holderPersonId;
    })
  };
  const rulers = next.factions.map((owner) => owner.rulerPersonId)
    .filter((personId): personId is string => personId !== null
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

// 21.05/21.06 §5.3:137 + 09_ambition.md §5:57：当日开始即被俘的持有者整日跳过判定，
// 即使当日结算中释放也从次日恢复。captiveAtStart 由 advanceDay 在释放/日期推进前快照。
function settleDailyAmbitions(state: Liubiao196State, captiveAtStart: ReadonlySet<string> = new Set()): Liubiao196State {
  const ordered = [...state.rulerAmbitions].sort((first, second) => first.holderPersonId.localeCompare(second.holderPersonId));
  let next = state;
  for (const ambition of ordered) {
    const holder = next.persons.find((person) => person.id === ambition.holderPersonId);
    if (!holder || holder.status !== 'alive') {
      next = { ...next, rulerAmbitions: next.rulerAmbitions.filter((item) => item.holderPersonId !== ambition.holderPersonId) };
      continue;
    }
    // §5:56 死亡终止仍照常处理；§5:57 只暂停达成/失效判定，不暂停死亡收尾。
    if (captiveAtStart.has(ambition.holderPersonId)) continue;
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
    if (generated) {
      next = {
        ...next,
        rulerAmbitions: [...next.rulerAmbitions.filter((item) => item.holderPersonId !== holder.id), generated.ambition]
      };
    } else {
      next = { ...next, rulerAmbitions: next.rulerAmbitions.filter((item) => item.holderPersonId !== holder.id) };
    }
    const rewardText = [
      reward.gold ? `金钱 +${reward.gold}` : '',
      reward.food ? `粮草 +${reward.food}` : '',
      reward.reputation ? `名望 +${reward.reputation}` : ''
    ].filter(Boolean).join('、');
    if (owner?.id !== next.playerFactionId) {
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
  city: Pick<Liubiao196City, 'mobilizedPopulationPercent'> & Partial<Pick<Liubiao196City, 'id' | 'welfare'>>,
  frontierTension = false
) {
  const penalty = frontierTension && ['xiangyang', 'xinye', 'wancheng'].includes(city.id ?? '') ? 10 : 0;
  return Math.max(0, Math.min(100, Math.round(100 + (city.welfare ?? 0) - city.mobilizedPopulationPercent * 2 - penalty)));
}

// 安民/征税预览的唯一权威派生：结算与 UI 共用。
export function getLiubiao196CivicActionPreview(
  city: Liubiao196City,
  action: 'pacify-city' | 'levy-tax',
  frontierTension = false
) {
  const isPacify = action === 'pacify-city';
  const welfare = isPacify
    ? Math.min(liubiao196CivicParams.maxWelfare, city.welfare + liubiao196CivicParams.pacifyIncrement)
    : Math.max(liubiao196CivicParams.minWelfare, city.welfare - liubiao196CivicParams.levyDecrement);
  const resourceAmount = isPacify
    ? liubiao196CivicParams.pacifyCostGold
    : liubiao196CivicParams.levyBaseGold + liubiao196CivicParams.levyPerLandGold * city.land
      + Math.floor(city.population / liubiao196CivicParams.levyPopulationDivisor);
  return {
    welfare,
    publicOrder: getLiubiao196CityPublicOrder({ ...city, welfare }, frontierTension),
    resourceAmount,
    resource: 'gold' as const,
    foodAmount: isPacify ? liubiao196CivicParams.pacifyFoodCost : 0
  };
}

export function getLiubiao196CityMonthlyPopulationGrowthRate(
  city: Pick<Liubiao196City, 'mobilizedPopulationPercent'> & Partial<Pick<Liubiao196City, 'id' | 'welfare'>>,
  frontierTension = false
) {
  return baseMonthlyPopulationGrowthPercent * getLiubiao196CityPublicOrder(city, frontierTension) / 100;
}

export function getLiubiao196NextMonthCityProjection(
  city: Liubiao196City,
  frontierTension = false,
  domesticMultiplier = 1
) {
  const population = city.population + Math.floor(
    city.population * getLiubiao196CityMonthlyPopulationGrowthRate(city, frontierTension) / 100
  );
  return { population, yields: getLiubiao196CityYields({ ...city, population }, undefined, { domesticMultiplier }) };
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

// R5 D-22：有城势力的期初粮 MUST 来自 docs/rules/03_economy.md 的权威表；缺行即失败，不回退到手写值。
export function liubiao196StartingFoodForFaction(factionName: string): number {
  const food = factionStartingFood[factionName];
  if (food === undefined) throw new Error(`Missing authorized starting food for faction: ${factionName}`);
  return food;
}

export function createLiubiao196State(seed: number): Liubiao196State {
  const normalized = normalizeSeed(seed);
  const cityOwningFactionIds = new Set(cities.map((city) => city.ownerFactionId));
  const initial: Liubiao196State = {
    version: 38, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, scenarioId: 's196',
    playerFactionId: 'liu-biao', gameOutcome: null, playerPersonId: 'liu-biao', rulerPersonId: 'liu-biao', designatedHeirPersonId: 'liu-qi',
    ambition: { id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: { year: 196, month: 1, day: 1 } },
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
      resources: {
        gold: item.id === 'liu-biao' ? 1200 : 1000,
        food: cityOwningFactionIds.has(item.id)
          ? liubiao196StartingFoodForFaction(item.name)
          : 1500
      }
    })), retiredFactionIds: [],
    cities: cities.map((item) => ({
      ...item, agriculture: domesticDevelopmentParams.agriculture.initialLevel, welfare: 0,
      mobilizedPopulationPercent: 0, movableGarrison: emptyTroops(), fixedGarrison: 300,
      garrisonShortage: liubiao196HealthyGarrisonShortage(),
      training: liubiao196TrainingParams.initial, campaignFatigue: 0, campaignFatigueRecoveryProgress: 0,
      civicWorks: {}, cityWorks: {}, developmentFocus: null,
      facilities: [], facilityProjects: [], specialty: inferredCitySpecialty(item.id)
    })),
    persons: persons.map((item) => ({ ...item, concubineIds: [...item.concubineIds] })), personRelations: [], familyHistory: initialFamilyHistory.map((item) => ({ ...item })),
    personActionCooldowns: [], personMemories: [], armies: [], campaigns: [], sieges: [], pendingSiegeDecisions: [],
    transfers: [], personTransfers: [], intelligenceReports: [], scoutedRoads: [], proposals: [], treaties: [], truces: [], diplomacyCooldowns: [],
    wars: [], peaceProposals: [], vassalRelations: [], independenceRequests: [],
    stageGoals: Object.entries(liubiao196WorldRegionCityIds).map(([region, cityIds]) => ({
      region: region as Liubiao196Region, title: `${region}全境`,
      progress: cityIds.filter((cityId) => cities.some((city) => city.id === cityId && city.ownerFactionId === 'liu-biao')).length,
      total: cityIds.length, status: 'pending' as const, achievedDate: null
    })),
    factionMeasures: factions.map((item) => ({
      factionId: item.id,
      reputation: liubiao196FactionMeasureParams.reputationInitial,
      stability: liubiao196FactionMeasureParams.stabilityInitial,
      research: null,
      completedResearch: { military: 0, domestic: 0 }
    })),
    notifications: [], log: ['196年1月1日：刘表势力开始经营。']
  };
  return refreshLiubiao196Intelligence(initializeRulerAmbitions(initial, true));
}

function emptyTroops(): Liubiao196Troops { return { infantry: 0, cavalry: 0, navy: 0 }; }

// ===== M-04：成长、势力数值、科技与设施的纯确定性辅助 =====
function clampMeasure(value: number): number {
  return Math.max(liubiao196FactionMeasureParams.min, Math.min(liubiao196FactionMeasureParams.max, value));
}

export function getLiubiao196FactionMeasure(state: Liubiao196State, factionId: string): Liubiao196FactionMeasure {
  return state.factionMeasures.find((item) => item.factionId === factionId) ?? {
    factionId,
    reputation: liubiao196FactionMeasureParams.reputationInitial,
    stability: liubiao196FactionMeasureParams.stabilityInitial,
    research: null,
    completedResearch: { military: 0, domestic: 0 }
  };
}

function mapFactionMeasures(state: Liubiao196State, factionId: string, update: (measure: Liubiao196FactionMeasure) => Liubiao196FactionMeasure): Liubiao196State {
  return {
    ...state,
    factionMeasures: state.factionMeasures.map((item) => item.factionId === factionId ? update(item) : item)
  };
}

function adjustFactionMeasures(state: Liubiao196State, changes: readonly Readonly<{ factionId: string; reputation?: number; stability?: number }>[]): Liubiao196State {
  let next = state;
  for (const change of changes) {
    next = mapFactionMeasures(next, change.factionId, (measure) => ({
      ...measure,
      reputation: clampMeasure(measure.reputation + (change.reputation ?? 0)),
      stability: clampMeasure(measure.stability + (change.stability ?? 0))
    }));
  }
  return next;
}

export function getLiubiao196ResearchMultiplier(state: Liubiao196State, factionId: string, line: Liubiao196ResearchLine): number {
  const level = getLiubiao196FactionMeasure(state, factionId).completedResearch[line];
  return level === 0 ? 1 : 1 + level * 0.05;
}

// 声望对 NPC 君主好感的临时修正；MUST NOT 写回关系原值。
export function getLiubiao196ReputationFavorBonus(state: Liubiao196State, factionId: string): number {
  const reputation = getLiubiao196FactionMeasure(state, factionId).reputation;
  return Math.min(liubiao196FactionMeasureParams.favorCap,
    Math.floor(reputation / liubiao196FactionMeasureParams.favorDivisor));
}

// M-04 UI 只消费该预览的下一级与禁用原因；资格顺序与 start-research 命令保持一致。
export function getLiubiao196ResearchPreview(state: Liubiao196State, factionId: string, line: Liubiao196ResearchLine) {
  const definition = liubiao196ResearchCatalog.find((item) => item.line === line)!;
  const measure = getLiubiao196FactionMeasure(state, factionId);
  const currentLevel = measure.completedResearch[line];
  const nextLevel = currentLevel + 1;
  const spec = definition.levels.find((item) => item.level === nextLevel) ?? null;
  const owner = faction(state, factionId);
  if (measure.research !== null) return {
    line, name: definition.name, currentLevel, nextLevel, spec, available: false,
    disabledReason: '已有研发项目在进行中。'
  };
  if (!spec) return {
    line, name: definition.name, currentLevel, nextLevel: null, spec: null, available: false,
    disabledReason: `${definition.name}研发已达三级上限。`
  };
  if (owner.resources.gold < spec.cost) return {
    line, name: definition.name, currentLevel, nextLevel, spec, available: false,
    disabledReason: `黄金不足：需 ${spec.cost} 金，现有 ${owner.resources.gold} 金。`
  };
  return { line, name: definition.name, currentLevel, nextLevel, spec, available: true, disabledReason: null };
}

function grantPersonExperience(state: Liubiao196State, personIds: readonly string[]): Liubiao196State {
  const eligible = new Set(personIds);
  if (eligible.size === 0) return state;
  let next = state;
  for (const personId of eligible) {
    const current = next.persons.find((item) => item.id === personId);
    if (!current || current.status !== 'alive' || getLiubiao196PersonAge(current, next.date) >= liubiao196GrowthParams.growthAgeCutoff) continue;
    const experience = current.experience + liubiao196GrowthParams.experiencePerEvent;
    if (experience < liubiao196GrowthParams.experienceThreshold) {
      next = { ...next, persons: next.persons.map((item) => item.id === personId ? { ...item, experience } : item) };
      continue;
    }
    const order = ['leadership', 'might', 'intellect'] as const;
    const best = Math.max(...order.map((attribute) => current[attribute]));
    const grownAttribute = order.find((attribute) => current[attribute] === best && current[attribute] < 100);
    next = {
      ...next,
      persons: next.persons.map((item) => item.id === personId ? {
        ...item,
        experience: 0,
        leadership: item.leadership + (grownAttribute === 'leadership' ? 1 : 0),
        might: item.might + (grownAttribute === 'might' ? 1 : 0),
        intellect: item.intellect + (grownAttribute === 'intellect' ? 1 : 0)
      } : item)
    };
    next = { ...next, log: [...next.log, `${current.name}经验积累触发成长${grownAttribute ? `：${grownAttribute === 'leadership' ? '统率' : grownAttribute === 'might' ? '武力' : '智力'} +1` : '，三项已达上限'}。`] };
  }
  return next;
}

function applyBattleMeasures(state: Liubiao196State, report: Liubiao196BattleReport, participantIds: readonly string[]): Liubiao196State {
  const winnerFactionId = report.won ? report.attackerFactionId : report.defenderFactionId;
  let next = adjustFactionMeasures(state, [
    { factionId: winnerFactionId, reputation: liubiao196FactionMeasureParams.reputationOnVictory, stability: liubiao196FactionMeasureParams.stabilityOnVictory }
  ]);
  next = {
    ...next,
    persons: next.persons.map((item) => participantIds.includes(item.id) ? {
      ...item,
      loyalty: clampMeasure(item.loyalty + (item.factionId === winnerFactionId
        ? liubiao196GrowthParams.battleWinLoyalty : liubiao196GrowthParams.battleLossLoyalty))
    } : item)
  };
  return grantPersonExperience(next, participantIds);
}

function destroyOneFacility(state: Liubiao196State, cityId: string): Liubiao196State {
  const facilities = state.cities.find((item) => item.id === cityId)?.facilities ?? [];
  if (facilities.length === 0) return state;
  const destroyed = [...facilities].sort((first, second) => {
    const dateCompared = liubiao196DateOrdinal(second.completedDate) - liubiao196DateOrdinal(first.completedDate);
    return dateCompared !== 0 ? dateCompared : second.id.localeCompare(first.id);
  })[0]!;
  return {
    ...state,
    cities: state.cities.map((item) => item.id === cityId
      ? { ...item, facilities: item.facilities.filter((facility) => facility.id !== destroyed.id) }
      : item),
    log: [...state.log, `${city(state, cityId).name}的${liubiao196FacilityCatalog.find((definition) => definition.kind === destroyed.kind)?.name ?? destroyed.kind}在破城时毁坏。`]
  };
}

function applyCityTransferMeasures(state: Liubiao196State, cityId: string, fromFactionId: string, toFactionId: string, destroyed: boolean): Liubiao196State {
  let next = adjustFactionMeasures(state, [
    { factionId: toFactionId, reputation: liubiao196FactionMeasureParams.reputationOnOccupation },
    { factionId: fromFactionId, reputation: liubiao196FactionMeasureParams.reputationOnCityLoss, stability: liubiao196FactionMeasureParams.stabilityOnCityLoss }
  ]);
  if (destroyed) next = destroyOneFacility(next, cityId);
  return next;
}

function facilityOf(city: Liubiao196City, kind: Liubiao196FacilityKind): boolean {
  return city.facilities.some((item) => item.kind === kind) || city.facilityProjects.some((item) => item.kind === kind);
}

// M-04 UI 通过它显示槽位、目录与逐项禁用原因；判定顺序与 build-facility 命令一致。
export function getLiubiao196FacilityBuildPreviews(state: Liubiao196State, factionId: string, cityId: string) {
  const owner = faction(state, factionId);
  const target = city(state, cityId);
  const officers = getLiubiao196CityActionPersons(state, factionId, cityId);
  const usedSlots = target.facilities.length + target.facilityProjects.length;
  const slotsFull = usedSlots >= liubiao196FacilitySlots;
  const busy = target.facilityProjects.length > 0;
  const cooldown = Math.max(
    getLiubiao196DevelopmentCooldownRemaining(state, target, 'commerce'),
    getLiubiao196DevelopmentCooldownRemaining(state, target, 'agriculture'),
    getLiubiao196FortifyCooldownRemaining(state, target)
  );
  return liubiao196FacilityCatalog.map((definition) => {
    if (target.ownerFactionId !== factionId) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: '只能在本势力城市建造设施。'
    };
    if (officers.length === 0) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: '无合格执行者：本城没有可调动的驻城人物。'
    };
    if (slotsFull) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: `设施槽已满：${usedSlots}/${liubiao196FacilitySlots}。`
    };
    if (facilityOf(target, definition.kind)) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: '该设施已建成或正在建造，同类不可重复。'
    };
    if (busy) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: '本城已有设施在施工，不能同时开工。'
    };
    if (cooldown > 0) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: `城市工程冷却未满：还需 ${cooldown} 日。`
    };
    if (owner.resources.gold < definition.gold || owner.resources.food < definition.food) return {
      ...definition, officers, usedSlots, available: false,
      disabledReason: `资源不足：需黄金 ${definition.gold}、粮草 ${definition.food}，现有黄金 ${owner.resources.gold}、粮草 ${owner.resources.food}。`
    };
    return { ...definition, officers, usedSlots, available: true, disabledReason: null };
  });
}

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
  const nextTroops = {
    infantry: city.movableGarrison.infantry - troops.infantry,
    cavalry: city.movableGarrison.cavalry - troops.cavalry,
    navy: city.movableGarrison.navy - troops.navy
  };
  return {
    ...city,
    movableGarrison: nextTroops,
    garrisonShortage: scaleLiubiao196GarrisonShortage(city, nextTroops)
  };
}

export function scaleLiubiao196GarrisonShortage(
  city: Pick<Liubiao196City, 'garrisonShortage' | 'fixedGarrison' | 'movableGarrison'>,
  nextMovableGarrison: Liubiao196Troops,
  nextFixedGarrison = city.fixedGarrison
): Liubiao196GarrisonShortage {
  const shortage = getLiubiao196CityGarrisonShortage(city);
  return {
    fixed: scaleShortageCohort(shortage.fixed, city.fixedGarrison, nextFixedGarrison),
    infantry: scaleShortageCohort(shortage.infantry, city.movableGarrison.infantry, nextMovableGarrison.infantry),
    cavalry: scaleShortageCohort(shortage.cavalry, city.movableGarrison.cavalry, nextMovableGarrison.cavalry),
    navy: scaleShortageCohort(shortage.navy, city.movableGarrison.navy, nextMovableGarrison.navy)
  };
}

function addTroops(garrison: Liubiao196Troops, troops: Liubiao196Troops): Liubiao196Troops {
  return {
    infantry: garrison.infantry + troops.infantry,
    cavalry: garrison.cavalry + troops.cavalry,
    navy: garrison.navy + troops.navy
  };
}

function addGarrison(city: Liubiao196City, troops: Liubiao196Troops, shortage: Liubiao196TroopShortage = liubiao196HealthyTroopShortage()): Liubiao196City {
  return {
    ...city,
    movableGarrison: addTroops(city.movableGarrison, troops),
    garrisonShortage: mergeCityTroopShortage(city, troops, shortage)
  };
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

// ===== Gap 21.05 §5.2 城中人物撤离（战斗占领切片，规格 spec/city-fall-evacuation-21-05.md）=====
// U1：专用目的地算法。以刚易主城为起点（唯一例外），中间节点限原势力当前控制城市；
// 只借用 rules/02_map.md §4 的道路天数与并列（城市 ID 字典序）口径，不实际行军，
// 不写路线/剩余天数/粮草/date；MUST NOT 调用要求起点属己方的 getLiubiao196FriendlyRoute。
function evacuationDestination(state: Liubiao196State, originalFactionId: string, fromCityId: string): string | null {
  const candidates = state.cities
    .filter((city) => city.ownerFactionId === originalFactionId && city.id !== fromCityId)
    .map((city) => city.id);
  if (candidates.length === 0) return null;
  const passable = new Set([...candidates, fromCityId]);
  const distances = new Map<string, number>([...passable].map((id) => [id, Number.POSITIVE_INFINITY]));
  distances.set(fromCityId, 0);
  const visited = new Set<string>();
  while (true) {
    const current = [...passable].sort((first, second) => distances.get(first)! - distances.get(second)! || first.localeCompare(second))
      .find((id) => !visited.has(id));
    if (current === undefined || !Number.isFinite(distances.get(current)!)) break;
    visited.add(current);
    for (const [first, second, days] of liubiao196Roads) {
      const neighbor = first === current ? second : second === current ? first : null;
      if (!neighbor || !passable.has(neighbor) || visited.has(neighbor)) continue;
      const nextDistance = distances.get(current)! + days;
      if (nextDistance < distances.get(neighbor)!) distances.set(neighbor, nextDistance);
    }
  }
  let destination: string | null = null;
  for (const id of candidates) {
    const days = distances.get(id)!;
    if (!Number.isFinite(days)) continue;
    if (destination === null || days < distances.get(destination)!
      || (days === distances.get(destination)! && id.localeCompare(destination) < 0)) destination = id;
  }
  return destination;
}

// U8：v23 引用闭包最小化清理。只清空指向浪人的君主/继承人引用、移除其在途人物记录；
// 同时移除以其为持有者的活动野望（03_data_contract 的野望持有者校验同属整档闭包，否则存档无法通过）。
// playerPersonId 与状态身份保持不变；不实现继承/接替、不放宽校验。
// 合法命令流出征主副将不应同时是易主城驻城人物；若构造到该状态，按 §5 停止并报告，不静默删改出征。
function clearFactionlessReferences(state: Liubiao196State, evacueeIds: ReadonlySet<string>): Liubiao196State {
  for (const campaign of state.campaigns) {
    if (evacueeIds.has(campaign.commanderId) || (campaign.deputyId !== null && evacueeIds.has(campaign.deputyId))) {
      throw new Error('§5 停止并报告：撤离人物仍被在途出征引用，MUST NOT 静默删改出征。');
    }
  }
  return {
    ...state,
    factions: state.factions.map((item) => ({
      ...item,
      rulerPersonId: item.rulerPersonId !== null && evacueeIds.has(item.rulerPersonId) ? null : item.rulerPersonId,
      designatedHeirPersonId: item.designatedHeirPersonId !== null && evacueeIds.has(item.designatedHeirPersonId) ? null : item.designatedHeirPersonId
    })),
    designatedHeirPersonId: state.designatedHeirPersonId !== null && evacueeIds.has(state.designatedHeirPersonId) ? null : state.designatedHeirPersonId,
    personTransfers: state.personTransfers.filter((transfer) => !evacueeIds.has(transfer.personId)),
    rulerAmbitions: state.rulerAmbitions.filter((ambition) => !evacueeIds.has(ambition.holderPersonId))
  };
}

// FR-1~FR-6：同一步撤离指定人物集合。有目的地只写 cityId；无可用目的地（含 U7 不可达）转浪人并清理引用。
// 不耗天/粮/兵/RNG；不改属性/健康/忠诚/好感/关系/守军/资源/归属；只追加 log。
function evacuatePersons(state: Liubiao196State, evacuees: readonly Liubiao196Person[], fromCityId: string, originalFactionId: string): Liubiao196State {
  const eligible = evacuees.filter((person) => person.status === 'alive' && person.captive === null
    && person.cityId === fromCityId && person.factionId === originalFactionId);
  if (eligible.length === 0) return state;
  const ids = new Set(eligible.map((person) => person.id));
  const destinationId = evacuationDestination(state, originalFactionId, fromCityId);
  if (destinationId === null) {
    const cleaned = clearFactionlessReferences(state, ids);
    const originName = city(state, fromCityId).name;
    return {
      ...cleaned,
      persons: cleaned.persons.map((person) => ids.has(person.id) ? { ...person, factionId: null, office: 'none' } : person),
      log: [...cleaned.log, ...eligible.map((person) => `无可达目的地，${person.name}转为浪人，留于${originName}。`)]
    };
  }
  const destination = city(state, destinationId);
  return {
    ...state,
    persons: state.persons.map((person) => ids.has(person.id) ? { ...person, cityId: destination.id } : person),
    log: [...state.log, ...eligible.map((person) => `原势力人物${person.name}撤离至${destination.name}。`)]
  };
}

// ===== Gap 21.06 §5.3 届满释放（spec/captive-detention-21-06.md，FR-5/FR-6/FR-7、U5/U6/U9）=====
// 以调用方给定状态日期为释放日；只对已到达/越过 addDays(sinceDate, 30) 的人物生效（日期序数，支持跨月跨年）。
// 释放口径与 §5.2 一致：有可达目的地迁回原势力城市、office 保持 'none'（U9）；无城/不可达转浪人并复用
// clearFactionlessReferences 满足 v23 闭包。NPC 俘玩家双重条件（U6）隔离为保持态，一般释放不生效。
// FR-5/U2 单一人物释放核心：清 captive、按 §5.2 目的地口径迁回原势力（有城可达）或转浪人留俘获城；
// 有城时 office 保持 'none'（U9）；无城/不可达复用 clearFactionlessReferences 满足 v23 闭包。
// 只写人物字段，不写 log/记忆——log 文案由届满释放与索赎各自生成，保证两种放人逐字段同构且不重复算法。
function releaseCaptiveCore(state: Liubiao196State, captivePerson: Liubiao196Person): { next: Liubiao196State; originName: string; destinationName: string | null } {
  const captive = captivePerson.captive!;
  const originName = city(state, captive.cityId).name;
  const destinationId = captivePerson.factionId === null ? null : evacuationDestination(state, captivePerson.factionId, captive.cityId);
  if (destinationId === null) {
    const cleaned = clearFactionlessReferences(state, new Set([captivePerson.id]));
    return {
      next: {
        ...cleaned,
        persons: cleaned.persons.map((item) => item.id === captivePerson.id
          ? { ...item, captive: null, factionId: null, office: 'none' as const, cityId: captive.cityId }
          : item)
      },
      originName,
      destinationName: null
    };
  }
  const destination = city(state, destinationId);
  return {
    next: {
      ...state,
      persons: state.persons.map((item) => item.id === captivePerson.id
        ? { ...item, captive: null, cityId: destination.id, office: 'none' as const }
        : item)
    },
    originName,
    destinationName: destination.name
  };
}

function releaseCaptive(state: Liubiao196State, command: { factionId: string; personId: string }): Liubiao196State {
  const owner = faction(state, command.factionId);
  if (owner.id !== state.playerFactionId) fail('only the player faction may release a captive');
  const target = person(state, command.personId);
  if (target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== owner.id) {
    fail('no such captive held by this faction');
  }
  if (dateOrdinal(state.date) >= dateOrdinal(addDays(target.captive.sinceDate, 30))) fail('captive decision deadline has expired');
  city(state, target.captive.cityId);
  if (!isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) fail('invalid captive reference');
  const released = releaseCaptiveCore(state, target);
  const actorPersonId = owner.rulerPersonId ?? state.playerPersonId;
  const label = released.destinationName === null
    ? `释放：${owner.name}释放${target.name}，其原势力无可达城市，转为浪人并留于${released.originName}。`
    : `释放：${owner.name}释放${target.name}，其迁往${released.destinationName}。`;
  const memory = recordPersonMemory(released.next, {
    actorPersonId, targetPersonId: target.id, cityId: null, eventType: 'release'
  });
  return { ...released.next, persons: memory.persons, personMemories: memory.personMemories, log: [...released.next.log, label] };
}

function releaseExpiredCaptives(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const original of state.persons) {
    const captive = original.captive;
    if (captive === null) continue;
    if (dateOrdinal(next.date) < dateOrdinal(addDays(captive.sinceDate, 30))) continue;
    const current = next.persons.find((item) => item.id === original.id);
    if (!current || current.captive === null) continue;
    const released = releaseCaptiveCore(next, current);
    next = {
      ...released.next,
      log: [...released.next.log, released.destinationName === null
        ? `30日届满，${current.name}自动释放但无可达目的地，转为浪人，留于${released.originName}。`
        : `30日届满，${current.name}自动释放，迁往${released.destinationName}。`]
    };
  }
  return next;
}

// FR-5/FR-6/U9：NPC 俘玩家的届满专门分叉。全部前置校验通过后才一次性产生新状态；
// 任一前置不满足保持被俘态（等价旧保持态）并写一条说明 log，不部分改资金/死亡/记忆，不使整日结算半途 throw。
// 门槛 = liubiao196RansomAmount(charisma)（G11 ×10）：gold ≥ 门槛复用索赎核心；gold < 门槛复用处斩核心。
// 两分支均为系统自动触发、actor = NPC 俘获方存活君主，目标可为玩家；复用 G11/G17 共享核心不复制第二套逻辑。
function resolveExpiredPlayerCaptive(state: Liubiao196State, original: Liubiao196Person, captive: Liubiao196Captive): Liubiao196State {
  const keep = (reason: string): Liubiao196State => ({
    ...state,
    log: [...state.log, `30日届满，玩家人物${original.name}专门分叉前置不满足（${reason}），保持被俘态。`]
  });
  const target = state.persons.find((item) => item.id === original.id);
  if (!target || target.status !== 'alive' || target.captive === null) return keep('被俘者状态已变化');
  const capturerFactionId = captive.byFactionId;
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === capturerFactionId) return keep('原势力与俘获方非法');
  const owner = state.factions.find((item) => item.id === capturerFactionId);
  const payer = state.factions.find((item) => item.id === originalFactionId);
  if (!owner || !payer) return keep('势力引用失效');
  const capturerLordId = owner.rulerPersonId;
  if (capturerLordId === null || capturerLordId === target.id
    || !state.persons.some((item) => item.id === capturerLordId && item.status === 'alive')) return keep('俘获方无存活君主');
  if (!state.cities.some((item) => item.id === captive.cityId)) return keep('俘虏城失效');
  if (!isValidDate(captive.sinceDate) || dateOrdinal(captive.sinceDate) > dateOrdinal(state.date)) return keep('俘获日期非法');
  if (state.campaigns.some((campaign) => campaign.commanderId === target.id
    || (campaign.deputyId !== null && campaign.deputyId === target.id))) return keep('在途出征引用被俘者');
  const threshold = liubiao196RansomAmount(target.charisma);
  return payer.resources.gold >= threshold
    ? ransomCaptiveCore(state, target, capturerFactionId, capturerLordId)
    : executeCaptiveCore(state, target, capturerFactionId, capturerLordId);
}

// ===== Gap 21.06 §5.3:142 索赎单一命令（spec/ransom-captive-21-06.md，U1–U9）=====
// 金额公式唯一来源：命令结算与 UI 金额预览共用，MUST NOT 在 UI 复制。
export function liubiao196RansomAmount(charisma: number): number { return charisma * 10; }

function liubiao196RansomExpired(state: Liubiao196State, captive: Liubiao196Captive): boolean {
  return dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30));
}

// FR-9/U6：最小 UI 入口的金额预览与禁用原因，全部从权威状态派生，与命令结算共用金额公式。
export function getLiubiao196RansomPreview(state: Liubiao196State, factionId: string, personId: string): {
  amount: number; payerFactionName: string | null; sufficient: boolean; disabledReason: string | null
} {
  const target = state.persons.find((item) => item.id === personId);
  const amount = target ? liubiao196RansomAmount(target.charisma) : 0;
  if (!target || target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== factionId) {
    return { amount, payerFactionName: null, sufficient: false, disabledReason: '无此俘虏' };
  }
  const owner = state.factions.find((item) => item.id === factionId);
  if (!owner || owner.id !== state.playerFactionId) {
    return { amount, payerFactionName: null, sufficient: false, disabledReason: '仅玩家势力可处置俘虏' };
  }
  if (liubiao196RansomExpired(state, target.captive)) {
    return { amount, payerFactionName: null, sufficient: false, disabledReason: '处置期限已满' };
  }
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === factionId) {
    return { amount, payerFactionName: null, sufficient: false, disabledReason: '无合法支付方' };
  }
  const payer = state.factions.find((item) => item.id === originalFactionId);
  if (!payer) return { amount, payerFactionName: null, sufficient: false, disabledReason: '原势力已不存在' };
  if (payer.resources.gold < amount) {
    return { amount, payerFactionName: payer.name, sufficient: false, disabledReason: `原势力金钱不足，需 ${amount} 金` };
  }
  return { amount, payerFactionName: payer.name, sufficient: true, disabledReason: null };
}

// U1/U3/FR-1~FR-8：单一索赎命令。任一前置条件不满足均以 fail 原子拒绝（状态深度不变）；
// 成功只改双方 resources.gold、被俘者释放字段、一条 log 与一条复用 'release' 的记忆，不碰通知/pause/战报/RNG/date。
function ransomCaptive(state: Liubiao196State, command: { factionId: string; personId: string }): Liubiao196State {
  const owner = faction(state, command.factionId);
  if (owner.id !== state.playerFactionId) fail('only the player faction may demand ransom');
  const target = person(state, command.personId);
  // FR-3/B2/B3/B19：被俘者存活、captive 非空且俘获方等于命令 factionId。
  if (target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== command.factionId) fail('no such captive held by this faction');
  // U4/FR-6：届满当日或之后拒绝；届满优先且不二次释放/得金（同一次 advance-day 已先自动释放则命中上一条 captive===null）。
  if (liubiao196RansomExpired(state, target.captive)) fail('ransom deadline has expired');
  // FR-3/B16：俘虏城/日期合法性按 v23 既有约束校验，不产出不通过整档校验的状态。
  city(state, target.captive.cityId);
  if (!isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) fail('invalid captive reference');
  // U8/FR-3：支付方为被俘者原势力，必须存在且不同于俘获方；不从第三势力或玩家自有库存垫付。
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === command.factionId) fail('no legitimate ransom payer');
  const payer = faction(state, originalFactionId);
  // U2/FR-4：金额从权威 charisma 派生（× 10，非 × 20）；原势力不足整笔拒绝，不造负资源、不部分转移。
  const ransom = liubiao196RansomAmount(target.charisma);
  if (payer.resources.gold < ransom) fail('the original faction cannot afford the ransom');
  return ransomCaptiveCore(state, target, command.factionId, owner.rulerPersonId ?? state.playerPersonId);
}

// U7/FR-6：索赎共享核心——原势力 −charisma×10、俘获方 +charisma×10、releaseCaptiveCore 放人、
// 恰一条索赎 log 与恰一条 'release' 记忆；不新增通知/kind、不改 pause、不耗天/RNG。
// 玩家命令 wrapper（ransomCaptive）与 NPC 俘玩家届满索赎分叉共用；权限校验留在 wrapper，
// actor = 俘获方君主（玩家命令时为玩家，届满分叉时为 NPC 俘获方君主）。
function ransomCaptiveCore(state: Liubiao196State, target: Liubiao196Person, capturerFactionId: string, capturerLordId: string): Liubiao196State {
  const owner = faction(state, capturerFactionId);
  const originalFactionId = target.factionId!;
  const payer = faction(state, originalFactionId);
  const ransom = liubiao196RansomAmount(target.charisma);
  // FR-5：放人复用 G10 释放核心，与届满释放逐字段同构；差异只在 log 与双方资源。
  const released = releaseCaptiveCore(state, target);
  const next: Liubiao196State = {
    ...released.next,
    factions: released.next.factions.map((item) => item.id === capturerFactionId
      ? { ...item, resources: { ...item.resources, gold: item.resources.gold + ransom } }
      : item.id === originalFactionId
        ? { ...item, resources: { ...item.resources, gold: item.resources.gold - ransom } }
        : item),
    log: [...released.next.log, released.destinationName === null
      ? `索赎：${owner.name}向${payer.name}索得${target.name}赎金${ransom}金，${target.name}按释放口径转浪人，留于${released.originName}。`
      : `索赎：${owner.name}向${payer.name}索得${target.name}赎金${ransom}金，${target.name}按释放口径迁往${released.destinationName}。`]
  };
  // U5/FR-8：复用既有 'release' 事件类型，不新增 eventType；不重复写第二条放人记忆、不新增通知/kind、不改 pause。
  // cityId=null：只让君主（执行者）与被释放者两名观察者记入，最小改动其它人物的 nextMemorySequence。
  const memoryState = recordPersonMemory(next, {
    actorPersonId: capturerLordId, targetPersonId: target.id, cityId: null, eventType: 'release'
  });
  return { ...next, persons: memoryState.persons, personMemories: memoryState.personMemories };
}

// ===== Gap 21.06 §5.3:140 登用单一命令（spec/draft-captive-21-06.md，U1–U8）=====
// 规则明文数值的单一来源：忠诚设为 60、原君主对俘获方君主好感减 40（MUST NOT 在 UI 复制）。
const DRAFT_LOYALTY = 60;
const DRAFT_FAVOR_DELTA = -40;

function liubiao196DraftExpired(state: Liubiao196State, captive: Liubiao196Captive): boolean {
  return dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30));
}

// U2/U3/U4：原君主取原势力君主且非被登用者本人；本人即原君主/原势力无君主时跳过 −40。
function draftOriginalLord(originalFaction: Liubiao196Faction, target: Liubiao196Person): { originalLordId: string | null; skipReason: string | null } {
  if (originalFaction.rulerPersonId === null) return { originalLordId: null, skipReason: '原势力无君主，跳过好感变更' };
  if (originalFaction.rulerPersonId === target.id) return { originalLordId: null, skipReason: '原君主即被登用者本人，跳过好感变更' };
  return { originalLordId: originalFaction.rulerPersonId, skipReason: null };
}

// FR-10/U7：最小 UI 入口的效果预览，全部从权威状态派生，与登用结算共用规则数值与原君主判断。
export function getLiubiao196DraftPreview(state: Liubiao196State, factionId: string, personId: string): {
  originalFactionName: string | null; capturingFactionName: string | null;
  loyalty: number; favorDelta: number; currentFavor: number | null; resultFavor: number | null;
  trustUnchanged: boolean; skipReason: string | null; available: boolean; disabledReason: string | null
} {
  const target = state.persons.find((item) => item.id === personId);
  const owner = state.factions.find((item) => item.id === factionId);
  const base = {
    originalFactionName: null, capturingFactionName: owner?.name ?? null,
    loyalty: DRAFT_LOYALTY, favorDelta: DRAFT_FAVOR_DELTA,
    currentFavor: null, resultFavor: null, trustUnchanged: true,
    skipReason: null, available: false, disabledReason: '无此俘虏' as string | null
  };
  if (!target || target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== factionId) return base;
  if (!owner || owner.id !== state.playerFactionId) {
    return { ...base, disabledReason: '仅玩家势力可处置俘虏' };
  }
  if (liubiao196DraftExpired(state, target.captive)) return { ...base, disabledReason: '处置期限已满' };
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === factionId) return { ...base, disabledReason: '无合法原势力' };
  const originalFaction = state.factions.find((item) => item.id === originalFactionId);
  if (!originalFaction) return { ...base, disabledReason: '原势力已不存在' };
  const { originalLordId, skipReason } = draftOriginalLord(originalFaction, target);
  const capturingLordId = owner.rulerPersonId;
  const currentFavor = originalLordId !== null && capturingLordId !== null
    ? getLiubiaoPersonRelation(state, originalLordId, capturingLordId).favor : null;
  const resultFavor = currentFavor === null ? null : clamp(currentFavor + DRAFT_FAVOR_DELTA, 0, 100);
  return {
    originalFactionName: originalFaction.name, capturingFactionName: owner.name,
    loyalty: DRAFT_LOYALTY, favorDelta: DRAFT_FAVOR_DELTA,
    currentFavor, resultFavor, trustUnchanged: true, skipReason,
    available: true, disabledReason: null
  };
}

// U1/FR-1~FR-8：单一登用命令。失败原子拒绝（深度不变）；成功只改被登用者字段、指定关系好感、
// 必要引用清理、一条 log 与一条既有 'recruitment' 记忆；不迁城、不耗天/RNG、不碰资源/通知/战报。
function draftCaptive(state: Liubiao196State, command: { factionId: string; personId: string }): Liubiao196State {
  const owner = faction(state, command.factionId);
  if (owner.id !== state.playerFactionId) fail('only the player faction may draft a captive');
  const target = person(state, command.personId);
  // FR-3：存活、captive 非空且俘获方等于命令 factionId。
  if (target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== command.factionId) fail('no such captive held by this faction');
  // FR-7：届满当日或之后拒绝（G10 自动释放先于玩家命令）。
  if (liubiao196DraftExpired(state, target.captive)) fail('draft deadline has expired');
  // FR-3：俘虏城/日期合法性按 v23 既有约束校验，不产出不通过整档校验的状态。
  city(state, target.captive.cityId);
  if (!isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) fail('invalid captive reference');
  // FR-3：原势力必须存在、非空且不同于俘获方。
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === command.factionId) fail('no legitimate original faction');
  const originalFaction = faction(state, originalFactionId);
  // U5/FR-6：在途出征主副将引用被登用者时按 §5 停止并报告，MUST NOT 静默删改出征；状态深度不变。
  if (state.campaigns.some((campaign) => campaign.commanderId === target.id || (campaign.deputyId !== null && campaign.deputyId === target.id))) {
    throw new Error('§5 停止并报告：被登用人物仍被在途出征引用，MUST NOT 静默删改出征。');
  }
  const targetId = target.id;
  const { originalLordId, skipReason } = draftOriginalLord(originalFaction, target);
  const capturingLordId = owner.rulerPersonId ?? state.playerPersonId;
  // U2：原君主 → 俘获方君主 favor −40、trust 不变、clamp 0–100；U3/U4 跳过时关系不变。
  const relations = originalLordId !== null && capturingLordId !== null
    ? adjustPersonRelation(state.personRelations, originalLordId, capturingLordId, DRAFT_FAVOR_DELTA, 0)
    : state.personRelations;
  const favorText = skipReason !== null ? skipReason : `原君主对${owner.name}君主好感减 40`;
  let next: Liubiao196State = {
    ...state,
    personRelations: relations,
    // FR-4：所属改俘获方、忠诚 60、官职为无、驻地保持俘获城（= captive.cityId，不迁城）、清 captive、status 不变。
    persons: state.persons.map((item) => item.id === targetId
      ? { ...item, factionId: command.factionId, loyalty: DRAFT_LOYALTY, office: 'none' as const,
          cityId: target.captive!.cityId, captive: null, status: 'alive' as const }
      : item),
    // U5/FR-6：仅清理旧势力中指向被登用者的君主/继承人引用，不触发继承、不改 playerPersonId。
    factions: state.factions.map((item) => item.id === originalFactionId
      ? { ...item,
          rulerPersonId: item.rulerPersonId === targetId ? null : item.rulerPersonId,
          designatedHeirPersonId: item.designatedHeirPersonId === targetId ? null : item.designatedHeirPersonId }
      : item),
    designatedHeirPersonId: state.designatedHeirPersonId === targetId ? null : state.designatedHeirPersonId,
    personTransfers: state.personTransfers.filter((transfer) => transfer.personId !== targetId),
    rulerAmbitions: state.rulerAmbitions.filter((ambition) => ambition.holderPersonId !== targetId),
    log: [...state.log, `登用：${owner.name}登用${target.name}（原属${originalFaction.name}），忠诚设为 ${DRAFT_LOYALTY}，${favorText}。`]
  };
  // U6：复用 'recruitment'，不新增 eventType；cityId=null 使观察者最小化为君主（执行者）与被登用者。
  const memoryState = recordPersonMemory(next, {
    actorPersonId: capturingLordId, targetPersonId: target.id, cityId: null, eventType: 'recruitment'
  });
  return { ...next, persons: memoryState.persons, personMemories: memoryState.personMemories };
}

// ===== Gap 21.06 §5.3:141 处斩单一命令（spec/execute-captive-21-06.md，U1–U11）=====
// 规则明文数值的唯一来源：原势力其余存活人物对俘获方君主好感减 10（MUST NOT 在 UI 复制）。
const EXECUTE_FAVOR_DELTA = -10;

function liubiao196ExecuteExpired(state: Liubiao196State, captive: Liubiao196Captive): boolean {
  return dateOrdinal(state.date) >= dateOrdinal(addDays(captive.sinceDate, 30));
}

// 处斩后仍属原势力且存活的人物（排除被处斩者本人；俘获方君主结构性不属原势力）；
// 命令结算与 UI 预览共用同一对象集合口径，不把 §6 继承的忠诚 −10 混入好感 −10。
function executeAffectedPersons(state: Liubiao196State, originalFactionId: string, targetId: string, capturingLordId: string) {
  return state.persons.filter((item) => item.factionId === originalFactionId && item.status === 'alive'
    && item.id !== targetId && item.id !== capturingLordId);
}

// FR-10/U9：最小 UI 入口的效果预览，死亡/好感对象数与继位提示全部从权威状态派生，与命令结算共用数值与对象集合。
export function getLiubiao196ExecutePreview(state: Liubiao196State, factionId: string, personId: string): {
  targetName: string | null; originalFactionName: string | null; capturingFactionName: string | null;
  favorDelta: number; affectedCount: number;
  favorChanges: { personId: string; personName: string; currentFavor: number; resultFavor: number }[];
  successionHint: string | null; available: boolean; disabledReason: string | null
} {
  const target = state.persons.find((item) => item.id === personId);
  const owner = state.factions.find((item) => item.id === factionId);
  const base = {
    targetName: target?.name ?? null, originalFactionName: null, capturingFactionName: owner?.name ?? null,
    favorDelta: EXECUTE_FAVOR_DELTA, affectedCount: 0, favorChanges: [] as { personId: string; personName: string; currentFavor: number; resultFavor: number }[],
    successionHint: null, available: false, disabledReason: '无此俘虏' as string | null
  };
  if (!target || target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== factionId) return base;
  if (!owner || owner.id !== state.playerFactionId) {
    return { ...base, disabledReason: '仅玩家势力可处置俘虏' };
  }
  if (target.id === state.playerPersonId) return { ...base, disabledReason: '不能处斩玩家人物' };
  if (liubiao196ExecuteExpired(state, target.captive)) return { ...base, disabledReason: '处置期限已满' };
  if (!state.cities.some((item) => item.id === target.captive!.cityId)
    || !isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) {
    return { ...base, disabledReason: '俘虏引用不合法' };
  }
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === factionId) return { ...base, disabledReason: '无合法原势力' };
  const originalFaction = state.factions.find((item) => item.id === originalFactionId);
  if (!originalFaction) return { ...base, disabledReason: '原势力已不存在' };
  if (state.campaigns.some((campaign) => campaign.commanderId === target.id || campaign.deputyId === target.id)) {
    return { ...base, disabledReason: '在途出征引用该人物，须先停止并报告' };
  }
  const capturingLordId = owner.rulerPersonId ?? state.playerPersonId;
  const affected = executeAffectedPersons(state, originalFactionId, target.id, capturingLordId);
  const favorChanges = affected.map((item) => {
    const currentFavor = getLiubiaoPersonRelation(state, item.id, capturingLordId).favor;
    return { personId: item.id, personName: item.name, currentFavor, resultFavor: clamp(currentFavor + EXECUTE_FAVOR_DELTA, 0, 100) };
  });
  return {
    targetName: target.name, originalFactionName: originalFaction.name, capturingFactionName: owner.name,
    favorDelta: EXECUTE_FAVOR_DELTA, affectedCount: affected.length, favorChanges,
    successionHint: originalFaction.rulerPersonId === target.id ? '目标为原势力君主，处斩后按 §6 立即确定新君主' : null,
    available: true, disabledReason: null
  };
}

// U1/FR-1~FR-9：单一处斩命令。失败原子拒绝；成功先标记 deathDate 再复用 resolvePersonDeaths 完成 §5/§6，
// 逐对象写原势力存活人物对俘获方君主好感 −10，显式清 rulerAmbitions，追加一条处斩 log 与恰一条 execution 记忆。
// 不新增字段/version/迁移/校验结构，不耗天/RNG，不碰资源/城市数值/通知/pause/战报。
function executeCaptive(state: Liubiao196State, command: { factionId: string; personId: string }): Liubiao196State {
  const owner = faction(state, command.factionId);
  if (owner.id !== state.playerFactionId) fail('only the player faction may execute a captive');
  const capturingLordId = owner.rulerPersonId ?? state.playerPersonId;
  const target = person(state, command.personId);
  // FR-3：存活、captive 非空且俘获方等于命令 factionId；已释放/已索赎/已登用/已故/二次处斩均在此拒绝。
  if (target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== command.factionId) {
    fail('no such captive held by this faction');
  }
  // FR-7/U11：玩家人物结构性不可能成为目标；异常夹具显式拒绝，不触发 §7 玩家接替。
  if (target.id === state.playerPersonId) fail('the current faction ruler cannot be executed by this command');
  // FR-3：届满当日或之后拒绝（G10 自动释放先于玩家命令）。
  if (liubiao196ExecuteExpired(state, target.captive)) fail('execute deadline has expired');
  // FR-3：俘虏城/日期合法性按现行整档校验既有约束校验，不产出不通过校验的状态。
  city(state, target.captive.cityId);
  if (!isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) fail('invalid captive reference');
  // FR-3：原势力必须存在、非空且不同于俘获方。
  const originalFactionId = target.factionId;
  if (originalFactionId === null || originalFactionId === command.factionId) fail('no legitimate original faction');
  faction(state, originalFactionId);
  // U6/FR-6：在途出征主副将引用被处斩者时按 §5 停止并报告，整笔原子拒绝且不进入死亡收尾。
  if (state.campaigns.some((campaign) => campaign.commanderId === target.id || (campaign.deputyId !== null && campaign.deputyId === target.id))) {
    throw new Error('§5 停止并报告：被处斩人物仍被在途出征引用，MUST NOT 静默删改出征。');
  }
  return executeCaptiveCore(state, target, command.factionId, capturingLordId);
}

// U7/FR-6：处斩共享核心——先标 deathDate 再复用 resolvePersonDeaths 完成 §5 原子死亡收尾与 §6 君主继承，
// 原势力其余存活人物对俘获方君主好感各 −10、显式清 rulerAmbitions、恰一条处斩 log 与恰一条 execution 记忆。
// 玩家命令 wrapper（executeCaptive）与 NPC 俘玩家届满处斩分叉共用；「玩家=俘获方君主 + 拒绝玩家目标」
// 的校验留在 wrapper，分叉以 NPC 俘获方君主为 actor、目标可为玩家、系统自动触发。
// 不新增字段/version/迁移/校验结构，不耗天/RNG，不碰资源/城市数值/通知/pause/战报。
function executeCaptiveCore(state: Liubiao196State, target: Liubiao196Person, capturerFactionId: string, capturerLordId: string): Liubiao196State {
  const owner = faction(state, capturerFactionId);
  const captiveCity = city(state, target.captive!.cityId);
  const originalFactionId = target.factionId!;
  const originalFaction = faction(state, originalFactionId);
  const targetId = target.id;
  const affected = executeAffectedPersons(state, originalFactionId, targetId, capturerLordId);
  // U5/FR-5：逐对象 favor −10、trust 不变、clamp 0–100；缺省关系从 {favor:50,trust:50} 起点。
  let personRelations = state.personRelations;
  for (const item of affected) {
    personRelations = adjustPersonRelation(personRelations, item.id, capturerLordId, EXECUTE_FAVOR_DELTA, 0);
  }
  // U4/FR-4：与战死先例同构——先标记 deathDate=当日（保持 alive 作触发标记），再复用既有死亡收尾。
  const marked: Liubiao196State = {
    ...state,
    personRelations,
    persons: state.persons.map((item) => item.id === targetId ? { ...item, deathDate: { ...state.date } } : item)
  };
  let next = resolvePersonDeaths(marked);
  // FR-9：死亡收尾自带的「去世/继位」文案合并进唯一一条处斩 log，保证追加且仅追加一条 log；
  // 若有既存其他待死者的 log 则原样保留，不误删。
  const deathLogs = next.log.slice(marked.log.length);
  const ownDeathTitle = deathLogs.find((entry) => entry.startsWith(`${target.name}去世`)) ?? '';
  const otherDeathLogs = deathLogs.filter((entry) => entry !== ownDeathTitle);
  next = { ...next, log: [...next.log.slice(0, marked.log.length), ...otherDeathLogs] };
  // U6/FR-6：resolvePersonDeaths 未处理野望持有者，本命令显式清理指向被处斩者的记录。
  // 原势力君主被处斩时新君主按 §6 继承势力属性，整档校验要求每名存活势力君主有且仅有一条活动野望：
  // 不新增字段/不耗 RNG，沿用原君主野望记录改挂新君主；非君主或势力无君主时直接移除该记录。
  const successorRulerId = next.factions.find((item) => item.id === originalFactionId)?.rulerPersonId ?? null;
  const successorAlreadyHasAmbition = successorRulerId !== null
    && next.rulerAmbitions.some((ambition) => ambition.holderPersonId === successorRulerId);
  next = { ...next, rulerAmbitions: next.rulerAmbitions.flatMap((ambition) => {
    if (ambition.holderPersonId !== targetId) return [ambition];
    if (successorRulerId === null || successorRulerId === targetId || successorAlreadyHasAmbition) return [];
    return [{ ...ambition, holderPersonId: successorRulerId }];
  }) };
  // FR-6/FR-7/U5：既有 §6 死亡收尾会把势力君主死亡写入顶层 rulerPersonId/继承人。玩家命令结构性不能以
  // state.rulerPersonId 为目标（U11），故保留顶层玩家君主引用；届满分叉中目标即顶层君主时必须跟随 §6 新君主，
  // 否则整档校验会因顶层 rulerPersonId 指向已故者而不通过。仅清理指向被处斩者的顶层继承人。
  next = { ...next,
    rulerPersonId: state.rulerPersonId === targetId ? next.rulerPersonId : state.rulerPersonId,
    designatedHeirPersonId: state.designatedHeirPersonId === targetId ? null : state.designatedHeirPersonId };
  const favorText = `原势力其余${affected.length}名存活人物对${owner.name}君主好感各减 ${-EXECUTE_FAVOR_DELTA}`;
  next = { ...next, log: [...next.log,
    `处斩：${owner.name}于${captiveCity.name}俘虏处斩${target.name}（原属${originalFaction.name}），${ownDeathTitle}${favorText}。`] };
  // U8/FR-9：恰一条 execution 记忆（importance 2）；cityId 取俘获城，不显式 source:'public'，序号/裁剪复用既有函数。
  const memoryState = recordPersonMemory(next, {
    actorPersonId: capturerLordId, targetPersonId: targetId, cityId: captiveCity.id, eventType: 'execution'
  });
  return { ...next, persons: memoryState.persons, personMemories: memoryState.personMemories };
}

// ===== M-02 / CAP-11–CAP-13：确定性战斗因子、遭遇战、围城与补给 =====
// 所有乘数与顺序来自 rules/04_military.md §2.2–§2.7；无随机数、无 UI 状态输入。
type BattleFactorContext = Readonly<{
  attackerTroops: Liubiao196Troops;
  defenderTroops: Liubiao196Troops;
  attackerCommander: Liubiao196Person | null;
  defenderCommander: Liubiao196Person | null;
  attackerMorale: number;
  defenderMorale: number | null;
  terrain: 'plain' | 'mountain' | 'water' | 'pass';
  defenderStarvation: boolean;
  defenderGarrisonEfficiency?: number;
  firstRound: boolean;
}>;

function computeBattleContext(context: BattleFactorContext) {
  return liubiao196ComputeBattleFactors({
    attackerTroops: context.attackerTroops,
    defenderTroops: context.defenderTroops,
    attackerCommander: context.attackerCommander,
    defenderCommander: context.defenderCommander,
    attackerMorale: context.attackerMorale,
    defenderMorale: context.defenderMorale,
    terrain: context.terrain,
    defenderStarvation: context.defenderStarvation,
    defenderGarrisonEfficiency: context.defenderGarrisonEfficiency,
    firstRound: context.firstRound
  });
}

function factorDetailsOf(factors: readonly Liubiao196BattleFactor[]) {
  return factors.map((factor) => ({ label: factor.label, detail: factor.detail }));
}

// §2.2：攻方战力 = floor(基础攻方战力 × 克制 × 地形 × 士气 × 计谋)；
// 遭遇战双方均为攻方口径，守方围城防御 = floor(基础防御 × 地形 × 粮尽)，无士气/克制/计谋。
function effectivePowers(
  baseAttack: number,
  baseDefense: number,
  factors: ReturnType<typeof computeBattleContext>
): { attack: number; defense: number } {
  return {
    attack: Math.floor(baseAttack * factors.counterMultiplier * factors.attackerTerrainMultiplier
      * factors.attackerMoraleMultiplier * factors.attackerTacticMultiplier),
    defense: Math.floor(baseDefense * factors.defenderTerrainMultiplier
      * factors.defenderMoraleMultiplier * factors.defenderTacticMultiplier
      * factors.defenderReadinessMultiplier)
  };
}

// rules/04_military.md §4：合计战力 = max(1, 攻方战力 + 守方防御)，按结果取伤亡率。
function casualtyRates(attack: number, defense: number, won: boolean) {
  const combined = Math.max(1, attack + defense);
  return won
    ? { attacker: defense === 0 ? 0 : 0.05 + 0.4 * defense / combined, defender: 0.3 + 0.6 * attack / combined }
    : { attacker: 0.3 + 0.6 * defense / combined, defender: 0.05 + 0.4 * attack / combined };
}

// 无存活主将时按 §2「攻方战力 = 总兵力」退化，避免把兵种对象误当人物。
function specialtyAttackMultiplier(troops: Liubiao196Troops, commander: Liubiao196Person | null): number {
  return liubiao196SpecialtyTroopMultiplier(troops, commander);
}

function attackPowerFor(
  troops: Liubiao196Troops,
  commander: Liubiao196Person | null,
  training: number,
  researchMultiplier = 1
): number {
  const base = commander
    ? liubiao196AttackPower(liubiao196TroopsTotal(troops), commander, training)
    : liubiao196TroopsTotal(troops);
  return Math.floor(base * specialtyAttackMultiplier(troops, commander) * researchMultiplier);
}

function campaignMoraleOf(campaign: Liubiao196Campaign): number {
  return campaign.morale ?? liubiao196SiegeParams.initialMorale;
}
export function getLiubiao196CampaignDepartureMorale(
  source: Pick<Liubiao196City, 'campaignFatigue'>,
  commander: Pick<Liubiao196Person, 'personality' | 'traitSource'>
): number {
  const personalityAdjustment = commander.traitSource === 'verified' && commander.personality === '仁厚' ? 5 : 0;
  const adjustedBase = Math.min(100, liubiao196SiegeParams.initialMorale + personalityAdjustment);
  return Math.max(campaignParameters.fatigueDepartureMoraleFloor, adjustedBase - source.campaignFatigue);
}
function campaignSupplyOf(campaign: Liubiao196Campaign): Liubiao196SupplyStatus {
  return campaign.supplyStatus ?? 'carried';
}
function campaignLaunchDateOf(campaign: Liubiao196Campaign, state: Liubiao196State): Liubiao196Date {
  return campaign.launchDate ?? state.date;
}
function currentMorale(state: Liubiao196State, personId: string, fallback: number): number {
  const campaign = state.campaigns.find((item) => item.commanderId === personId);
  if (campaign) return campaignMoraleOf(campaign);
  const siege = state.sieges.find((item) => item.commanderId === personId);
  return siege ? siege.morale : fallback;
}

function mapCampaignMorale(state: Liubiao196State, personId: string, morale: number, supplyStatus?: Liubiao196SupplyStatus): Liubiao196State {
  return {
    ...state,
    campaigns: state.campaigns.map((campaign) => campaign.commanderId === personId
      ? { ...campaign, morale, ...(supplyStatus ? { supplyStatus } : {}) } : campaign),
    sieges: state.sieges.map((siege) => siege.commanderId === personId
      ? { ...siege, morale, ...(supplyStatus ? { supplyStatus } : {}) } : siege)
  };
}

// rules/03_economy.md §6.1：敌军与本方补给线在锁定路线交会即切断当日补给。
// 复用 §4.1 的相向交会判据，避免另造一套路线/剩余天数口径。
function isSupplyLineIntercepted(state: Liubiao196State, force: Liubiao196Campaign): boolean {
  return state.campaigns.some((other) => other.factionId !== force.factionId
    && other.id !== force.id
    && isEnemyForceMeeting(state, force, other));
}

// M02-RESIDUAL-01 / rules/03_economy.md §6.1、D-28：按道路最短路找与补给锚点连通的最近己方城市。
// 补给线只经过己方城市（rules/02_map.md §4）；并列按城市 ID 字典序，判定由状态唯一确定、无随机数。
// 锚点自身属己方时即为最近补给源；锚点易主后改从道路连通的己方城市里取最近者，无可连通城市返回 null。
function nearestSupplyCity(state: Liubiao196State, factionId: string, anchorCityId: string): string | null {
  const cityById = new Map(state.cities.map((city) => [city.id, city]));
  const owned = new Set(state.cities.filter((city) => city.ownerFactionId === factionId).map((city) => city.id));
  if (owned.has(anchorCityId)) return anchorCityId;
  if (!cityById.has(anchorCityId)) return null;
  const distances = new Map<string, number>([[anchorCityId, 0]]);
  const settled = new Set<string>();
  for (;;) {
    let current: string | null = null;
    let currentDistance = Number.POSITIVE_INFINITY;
    for (const [id, distance] of distances) {
      if (settled.has(id)) continue;
      if (distance < currentDistance
        || (distance === currentDistance && current !== null && id.localeCompare(current) < 0)) {
        current = id;
        currentDistance = distance;
      }
    }
    if (current === null) break;
    settled.add(current);
    if (owned.has(current)) return current;
    for (const [first, second, days] of liubiao196Roads) {
      const neighbor = first === current ? second : second === current ? first : null;
      if (!neighbor || !owned.has(neighbor) || settled.has(neighbor)) continue;
      const nextDistance = currentDistance + days;
      if (nextDistance < (distances.get(neighbor) ?? Number.POSITIVE_INFINITY)) {
        distances.set(neighbor, nextDistance);
      }
    }
  }
  return null;
}

// rules/03_economy.md §6.1：携粮覆盖行军天数 + 10 日；耗尽后按最近连通己方城市由共同库存补给；
// 补给线被敌军交会切断或无法补给时每日士气 −5，恢复后停止。
// ===== R5 D-10–D-14/D-21：驻军日耗、缺粮曲线与可迁移的缺粮批次 =====

export function getLiubiao196CityGarrisonShortage(city: Pick<Liubiao196City, 'garrisonShortage'> | { garrisonShortage?: Liubiao196GarrisonShortage }): Liubiao196GarrisonShortage {
  return city.garrisonShortage ?? liubiao196HealthyGarrisonShortage();
}

export function liubiao196TroopShortageOf(record: { shortage?: Liubiao196TroopShortage }): Liubiao196TroopShortage {
  return record.shortage ?? liubiao196HealthyTroopShortage();
}

export function getLiubiao196CityGarrisonDemand(city: Pick<Liubiao196City, 'fixedGarrison' | 'movableGarrison'>): number {
  return (city.fixedGarrison + liubiao196TroopsTotal(city.movableGarrison)) * foodScaleParams.garrison.dailyFoodPerSoldier;
}

// 效能乘数：固定守军与三个可调兵种各自按批次 q 派生；用于城防与战前预判（而非二次叠加围城粮尽）。
export function getLiubiao196CityGarrisonEfficiency(city: Pick<Liubiao196City, 'garrisonShortage'> | { garrisonShortage?: Liubiao196GarrisonShortage }) {
  const shortage = getLiubiao196CityGarrisonShortage(city);
  return { fixed: shortage.fixed.efficiency, infantry: shortage.infantry.efficiency, cavalry: shortage.cavalry.efficiency, navy: shortage.navy.efficiency };
}

// 城防整体效能：按实际兵力加权固定守军与可调兵种，避免平均 q 洗掉历史。
export function getLiubiao196CityDefenseEfficiency(
  city: Pick<Liubiao196City, 'garrisonShortage' | 'fixedGarrison' | 'movableGarrison'>
    | { garrisonShortage?: Liubiao196GarrisonShortage; fixedGarrison: number; movableGarrison: Liubiao196Troops }
): number {
  const shortage = getLiubiao196CityGarrisonShortage(city);
  const troops = city.fixedGarrison + liubiao196TroopsTotal(city.movableGarrison);
  if (troops <= 0) return 1;
  const effective = city.fixedGarrison * shortage.fixed.efficiency
    + city.movableGarrison.infantry * shortage.infantry.efficiency
    + city.movableGarrison.cavalry * shortage.cavalry.efficiency
    + city.movableGarrison.navy * shortage.navy.efficiency;
  return effective / troops;
}

function shortageCohort(q: number, fractionalLoss: number): Liubiao196ShortageCohort {
  const boundedQ = Math.max(0, Math.min(foodScaleParams.shortage.qMaximum, q));
  return { q: boundedQ, efficiency: liubiao196ShortageEfficiency(boundedQ), fractionalLoss: Math.max(0, fractionalLoss) };
}

function evolveShortageCohort(cohort: Liubiao196ShortageCohort, troops: number, shortageRatio: number) {
  if (troops <= 0) return { cohort: liubiao196HealthyShortageCohort(), troops: 0 };
  if (shortageRatio <= 0) {
    // 足额日只恢复 q，不补回已流失士兵，也不清除未凑整份额。
    return { cohort: shortageCohort(cohort.q - foodScaleParams.shortage.dailyRecoveryStep, cohort.fractionalLoss), troops };
  }
  const q = Math.min(foodScaleParams.shortage.qMaximum,
    cohort.q + foodScaleParams.shortage.dailyShortageStep * shortageRatio);
  const efficiency = liubiao196ShortageEfficiency(q);
  const fractionalLoss = cohort.fractionalLoss + troops * shortageRatio * q / foodScaleParams.shortage.lossDivisor;
  const wholeLoss = Math.min(troops, Math.floor(fractionalLoss + 1e-9));
  return { cohort: shortageCohort(q, fractionalLoss - wholeLoss), troops: troops - wholeLoss };
}

function scaleShortageCohort(cohort: Liubiao196ShortageCohort, previousTroops: number, nextTroops: number): Liubiao196ShortageCohort {
  if (nextTroops <= 0 || previousTroops <= 0) return liubiao196HealthyShortageCohort();
  return shortageCohort(cohort.q, cohort.fractionalLoss * Math.min(1, nextTroops / previousTroops));
}

function mergeShortageCohort(
  current: Liubiao196ShortageCohort, currentTroops: number,
  incoming: Liubiao196ShortageCohort, incomingTroops: number
): Liubiao196ShortageCohort {
  if (currentTroops <= 0) return shortageCohort(incoming.q, incoming.fractionalLoss);
  if (incomingTroops <= 0) return shortageCohort(current.q, current.fractionalLoss);
  // D-21：合流按人数保留影响程度，健康援军按人数稀释 q，但历史累计份额原样保留。
  const total = currentTroops + incomingTroops;
  return shortageCohort(
    (current.q * currentTroops + incoming.q * incomingTroops) / total,
    current.fractionalLoss + incoming.fractionalLoss
  );
}

export function scaleLiubiao196TroopShortage(
  shortage: Liubiao196TroopShortage, previousTroops: Liubiao196Troops, nextTroops: Liubiao196Troops
): Liubiao196TroopShortage {
  return {
    infantry: scaleShortageCohort(shortage.infantry, previousTroops.infantry, nextTroops.infantry),
    cavalry: scaleShortageCohort(shortage.cavalry, previousTroops.cavalry, nextTroops.cavalry),
    navy: scaleShortageCohort(shortage.navy, previousTroops.navy, nextTroops.navy)
  };
}

function mergeTroopShortage(
  current: Liubiao196TroopShortage, currentTroops: Liubiao196Troops,
  incoming: Liubiao196TroopShortage, incomingTroops: Liubiao196Troops
): Liubiao196TroopShortage {
  return {
    infantry: mergeShortageCohort(current.infantry, currentTroops.infantry, incoming.infantry, incomingTroops.infantry),
    cavalry: mergeShortageCohort(current.cavalry, currentTroops.cavalry, incoming.cavalry, incomingTroops.cavalry),
    navy: mergeShortageCohort(current.navy, currentTroops.navy, incoming.navy, incomingTroops.navy)
  };
}

// 拆分：离开部分携带同一 q 与按人数比例切分的未整人份额，留守部分保留其余份额。
function splitShortageCohort(cohort: Liubiao196ShortageCohort, totalTroops: number, departingTroops: number) {
  if (departingTroops <= 0 || totalTroops <= 0) {
    return { departing: liubiao196HealthyShortageCohort(), remaining: shortageCohort(cohort.q, cohort.fractionalLoss) };
  }
  const departingLoss = cohort.fractionalLoss * Math.min(1, departingTroops / totalTroops);
  return {
    departing: shortageCohort(cohort.q, departingLoss),
    remaining: shortageCohort(cohort.q, cohort.fractionalLoss - departingLoss)
  };
}

export function splitLiubiao196TroopShortage(
  shortage: Liubiao196TroopShortage, totalTroops: Liubiao196Troops, departingTroops: Liubiao196Troops
) {
  const infantry = splitShortageCohort(shortage.infantry, totalTroops.infantry, departingTroops.infantry);
  const cavalry = splitShortageCohort(shortage.cavalry, totalTroops.cavalry, departingTroops.cavalry);
  const navy = splitShortageCohort(shortage.navy, totalTroops.navy, departingTroops.navy);
  return {
    departing: { infantry: infantry.departing, cavalry: cavalry.departing, navy: navy.departing },
    remaining: { infantry: infantry.remaining, cavalry: cavalry.remaining, navy: navy.remaining }
  };
}

function mergeCityTroopShortage(
  city: Liubiao196City, incoming: Liubiao196Troops, incomingShortage: Liubiao196TroopShortage
): Liubiao196GarrisonShortage {
  const shortage = getLiubiao196CityGarrisonShortage(city);
  return {
    fixed: shortage.fixed,
    infantry: mergeShortageCohort(shortage.infantry, city.movableGarrison.infantry, incomingShortage.infantry, incoming.infantry),
    cavalry: mergeShortageCohort(shortage.cavalry, city.movableGarrison.cavalry, incomingShortage.cavalry, incoming.cavalry),
    navy: mergeShortageCohort(shortage.navy, city.movableGarrison.navy, incomingShortage.navy, incoming.navy)
  };
}

// 整数分粮：先按需求比例取整，再按小数余量从大到小发放，并列按城市 ID 字典序。
function allocateShortageFood(available: number, entries: readonly Readonly<{ cityId: string; demand: number }>[]) {
  const totalDemand = entries.reduce((total, entry) => total + entry.demand, 0);
  const allocation = new Map<string, number>();
  if (totalDemand <= 0) return allocation;
  if (available >= totalDemand) {
    for (const entry of entries) allocation.set(entry.cityId, entry.demand);
    return allocation;
  }
  const quotas = entries.map((entry) => {
    const exact = available * entry.demand / totalDemand;
    return { ...entry, exact, base: Math.floor(exact) };
  });
  let remainder = available - quotas.reduce((total, entry) => total + entry.base, 0);
  const ordered = [...quotas].sort((first, second) =>
    (second.exact - second.base) - (first.exact - first.base)
    || first.cityId.localeCompare(second.cityId));
  for (const entry of ordered) {
    if (remainder <= 0) break;
    if (entry.base < entry.demand) {
      entry.base += 1;
      remainder -= 1;
    }
  }
  for (const entry of quotas) allocation.set(entry.cityId, entry.base);
  return allocation;
}

function dailyGarrisonSupply(state: Liubiao196State): Liubiao196State {
  if (state.cities.length === 0) return state;
  // D-13：被围守方城市冻结普通驻军供粮；既有围城粮尽判定保持唯一权威。
  const besiegedCityIds = new Set(state.sieges.map((siege) => siege.targetCityId));
  const entriesByFaction = new Map<string, { city: Liubiao196City; demand: number }[]>();
  for (const currentCity of state.cities) {
    if (besiegedCityIds.has(currentCity.id)) continue;
    const demand = getLiubiao196CityGarrisonDemand(currentCity);
    const entries = entriesByFaction.get(currentCity.ownerFactionId) ?? [];
    entries.push({ city: currentCity, demand });
    entriesByFaction.set(currentCity.ownerFactionId, entries);
  }
  if (entriesByFaction.size === 0) return state;
  const updatedCityById = new Map<string, Liubiao196City>();
  const foodSpentByFaction = new Map<string, number>();
  for (const [factionId, entries] of entriesByFaction) {
    const currentFaction = state.factions.find((item) => item.id === factionId);
    if (!currentFaction) continue;
    const allocation = allocateShortageFood(currentFaction.resources.food,
      entries.map((entry) => ({ cityId: entry.city.id, demand: entry.demand })));
    let spent = 0;
    for (const { city: currentCity, demand } of entries) {
      const allocated = allocation.get(currentCity.id) ?? 0;
      spent += allocated;
      if (demand <= 0) {
        const shortage = getLiubiao196CityGarrisonShortage(currentCity);
        updatedCityById.set(currentCity.id, {
          ...currentCity,
          garrisonShortage: {
            fixed: evolveShortageCohort(shortage.fixed, 0, 0).cohort,
            infantry: evolveShortageCohort(shortage.infantry, 0, 0).cohort,
            cavalry: evolveShortageCohort(shortage.cavalry, 0, 0).cohort,
            navy: evolveShortageCohort(shortage.navy, 0, 0).cohort
          }
        });
        continue;
      }
      const shortageRatio = Math.max(0, Math.min(1, 1 - allocated / demand));
      const shortage = getLiubiao196CityGarrisonShortage(currentCity);
      const fixed = evolveShortageCohort(shortage.fixed, currentCity.fixedGarrison, shortageRatio);
      const infantry = evolveShortageCohort(shortage.infantry, currentCity.movableGarrison.infantry, shortageRatio);
      const cavalry = evolveShortageCohort(shortage.cavalry, currentCity.movableGarrison.cavalry, shortageRatio);
      const navy = evolveShortageCohort(shortage.navy, currentCity.movableGarrison.navy, shortageRatio);
      updatedCityById.set(currentCity.id, {
        ...currentCity,
        fixedGarrison: fixed.troops,
        movableGarrison: { infantry: infantry.troops, cavalry: cavalry.troops, navy: navy.troops },
        garrisonShortage: {
          fixed: fixed.cohort, infantry: infantry.cohort, cavalry: cavalry.cohort, navy: navy.cohort
        }
      });
    }
    foodSpentByFaction.set(factionId, spent);
  }
  if (updatedCityById.size === 0) return state;
  const citiesNext = state.cities.map((currentCity) => updatedCityById.get(currentCity.id) ?? currentCity);
  const factionsNext = state.factions.map((currentFaction) => {
    const spent = foodSpentByFaction.get(currentFaction.id) ?? 0;
    return spent === 0 ? currentFaction
      : { ...currentFaction, resources: { ...currentFaction.resources, food: Math.max(0, currentFaction.resources.food - spent) } };
  });
  return { ...state, cities: citiesNext, factions: factionsNext };
}

function dailySupply(state: Liubiao196State): Liubiao196State {
  let next: Liubiao196State = state;
  for (const campaign of state.campaigns) {
    const troops = liubiao196TroopsTotal({
      infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy
    });
    if (troops <= 0) continue;
    const baseDailyFood = Math.max(1, Math.ceil(troops));
    const dailyFood = campaign.winterLaunch
      ? Math.ceil(baseDailyFood * campaignParameters.foodMultiplierNumerator / campaignParameters.foodMultiplierDenominator)
      : baseDailyFood;
    const intercepted = isSupplyLineIntercepted(next, campaign);
    let food = campaign.food - dailyFood;
    let status: Liubiao196SupplyStatus = 'carried';
    if (intercepted) {
      food = 0;
      status = 'interrupted';
    } else if (food >= 0) {
      status = 'carried';
    } else {
      const owner = next.factions.find((faction) => faction.id === campaign.factionId);
      // M02-RESIDUAL-01：补给源取与出发城锚点道路连通的最近己方城市；出发城仍属己方时即其自身，
      // 出发城易主后改由道路网上的最近己方城市供给，无可连通城市则断粮。
      const supplyCityId = nearestSupplyCity(next, campaign.factionId, campaign.fromCityId);
      if (owner && owner.resources.food >= dailyFood && supplyCityId !== null) {
        next = {
          ...next,
          factions: next.factions.map((faction) => faction.id === campaign.factionId
            ? { ...faction, resources: { ...faction.resources, food: faction.resources.food - dailyFood } } : faction)
        };
        food = 0;
        status = 'resupplied';
      } else {
        food = 0;
        status = 'starving';
      }
    }
    const moraleLoss = status === 'starving' || status === 'interrupted'
      ? liubiao196SiegeParams.starvationMoralePenalty : 0;
    const morale = Math.max(0, campaignMoraleOf(campaign) - moraleLoss);
    next = mapCampaignMorale(next, campaign.commanderId, morale, status);
    next = {
      ...next,
      campaigns: next.campaigns.map((item) => item.id === campaign.id ? { ...item, food } : item)
    };
  }
  // 围城出征时的携粮覆盖行军天数 + 10 日；抵达时携粮恰好剩余 10 日。
  // 前 10 轮围城按 carried，之后与在途部队同口径从最近连通己方城市/共同库存补给。
  for (const siege of state.sieges) {
    const troops = liubiao196TroopsTotal({
      infantry: siege.infantry, cavalry: siege.cavalry, navy: siege.navy
    });
    if (troops <= 0) continue;
    const baseDailyFood = Math.max(1, Math.ceil(troops));
    const dailyFood = siege.winterSiegeEntry
      ? Math.ceil(baseDailyFood * campaignParameters.foodMultiplierNumerator / campaignParameters.foodMultiplierDenominator)
      : baseDailyFood;
    const intercepted = isSupplyLineIntercepted(next, siegeAsEncounterCampaign(siege));
    let status: Liubiao196SupplyStatus = 'carried';
    if (siege.day >= liubiao196SiegeParams.carriedSiegeDays) {
      if (intercepted) {
        status = 'interrupted';
      } else {
        const owner = next.factions.find((faction) => faction.id === siege.factionId);
        // M02-RESIDUAL-01：围城补给源同样取道路连通的最近己方城市，目标城被敌方控制不阻断己方补给。
        const supplyCityId = nearestSupplyCity(next, siege.factionId, siege.fromCityId);
        if (owner && supplyCityId !== null && owner.resources.food >= dailyFood) {
          next = {
            ...next,
            factions: next.factions.map((faction) => faction.id === siege.factionId
              ? { ...faction, resources: { ...faction.resources, food: faction.resources.food - dailyFood } } : faction)
          };
          status = 'resupplied';
        } else {
          status = 'starving';
        }
      }
    }
    const moraleLoss = status === 'starving' || status === 'interrupted'
      ? liubiao196SiegeParams.starvationMoralePenalty : 0;
    const morale = Math.max(0, siege.morale - moraleLoss);
    next = {
      ...next,
      sieges: next.sieges.map((item) => item.id === siege.id ? { ...item, morale, supplyStatus: status } : item)
    };
  }
  return next;
}

function isEnemyForceMeeting(state: Liubiao196State, first: Liubiao196Campaign, second: Liubiao196Campaign): boolean {
  void state;
  if (first.factionId === second.factionId || first.remainingDays < 0 || second.remainingDays < 0) return false;
  // rules/02_map.md §4.1：同一锁定路线相向；同日同节点或交叉通过由第 1 步递减后的剩余天数唯一判定。
  const opposed = first.fromCityId === second.targetCityId && first.targetCityId === second.fromCityId;
  if (!opposed) return false;
  const road = liubiao196Roads.find(([left, right]) =>
    left === first.fromCityId && right === first.targetCityId || right === first.fromCityId && left === first.targetCityId);
  if (!road) return false;
  return first.remainingDays + second.remainingDays <= road[2];
}

// 同一锁定路线相向交会：在第 3 步结算一次；战力高者胜，相等时先出发方胜。
function resolveEncounters(state: Liubiao196State): Liubiao196State {
  let next = state;
  const processed = new Set<string>();
  for (const first of state.campaigns) {
    for (const second of state.campaigns) {
      if (first.id === second.id || processed.has(first.id) || processed.has(second.id)) continue;
      if (!isEnemyForceMeeting(state, first, second)) continue;
      processed.add(first.id);
      processed.add(second.id);
      const firstTroops: Liubiao196Troops = { infantry: first.infantry, cavalry: first.cavalry, navy: first.navy };
      const secondTroops: Liubiao196Troops = { infantry: second.infantry, cavalry: second.cavalry, navy: second.navy };
      const terrain = liubiao196EncounterTerrain(first.fromCityId, first.targetCityId);
      const firstCommander = next.persons.find((person) => person.id === first.commanderId) ?? null;
      const secondCommander = next.persons.find((person) => person.id === second.commanderId) ?? null;
      // 遭遇战双方均按 §2.2 攻方口径：各自以对方兵种构成计算克制、计谋与士气。
      const firstFactors = computeBattleContext({
        attackerTroops: firstTroops, defenderTroops: secondTroops,
        attackerCommander: firstCommander, defenderCommander: secondCommander,
        attackerMorale: campaignMoraleOf(first), defenderMorale: campaignMoraleOf(second),
        terrain, defenderStarvation: campaignSupplyOf(second) === 'starving', firstRound: true
      });
      const secondFactors = computeBattleContext({
        attackerTroops: secondTroops, defenderTroops: firstTroops,
        attackerCommander: secondCommander, defenderCommander: firstCommander,
        attackerMorale: campaignMoraleOf(second), defenderMorale: campaignMoraleOf(first),
        terrain, defenderStarvation: campaignSupplyOf(first) === 'starving', firstRound: true
      });
      const firstPower = Math.floor(attackPowerFor(firstTroops, firstCommander, first.trainingAtLaunch,
        getLiubiao196ResearchMultiplier(next, first.factionId, 'military'))
        * firstFactors.counterMultiplier * firstFactors.attackerTerrainMultiplier
        * firstFactors.attackerMoraleMultiplier * firstFactors.attackerTacticMultiplier);
      const secondPower = Math.floor(attackPowerFor(secondTroops, secondCommander, second.trainingAtLaunch,
        getLiubiao196ResearchMultiplier(next, second.factionId, 'military'))
        * secondFactors.counterMultiplier * secondFactors.attackerTerrainMultiplier
        * secondFactors.attackerMoraleMultiplier * secondFactors.attackerTacticMultiplier);
      const firstStartsFirst = liubiao196DateOrdinal(campaignLaunchDateOf(first, next)) < liubiao196DateOrdinal(campaignLaunchDateOf(second, next))
        || liubiao196DateOrdinal(campaignLaunchDateOf(first, next)) === liubiao196DateOrdinal(campaignLaunchDateOf(second, next))
        && first.fromCityId.localeCompare(second.fromCityId) < 0;
      const firstWon = firstPower === secondPower ? firstStartsFirst : firstPower > secondPower;
      const winner = firstWon ? first : second;
      const loser = firstWon ? second : first;
      const winnerFactors = firstWon ? firstFactors : secondFactors;
      const loserFactors = firstWon ? secondFactors : firstFactors;
      const winnerPower = firstWon ? firstPower : secondPower;
      const loserPower = firstWon ? secondPower : firstPower;
      const rates = casualtyRates(winnerPower, loserPower, true);
      const [winnerInfantry, winnerCavalry, winnerNavy] = allocateBattleLosses(
        [winner.infantry, winner.cavalry, winner.navy], rates.attacker, true);
      const [loserInfantry, loserCavalry, loserNavy] = allocateBattleLosses(
        [loser.infantry, loser.cavalry, loser.navy], rates.defender, false);
      const survivors: Liubiao196Troops = {
        infantry: winner.infantry - winnerInfantry,
        cavalry: winner.cavalry - winnerCavalry,
        navy: winner.navy - winnerNavy
      };
      const report: Liubiao196BattleReport = {
        date: { ...next.date }, fromCityId: winner.fromCityId, targetCityId: winner.targetCityId,
        attackerFactionId: winner.factionId, defenderFactionId: loser.factionId,
        commanderId: winner.commanderId, deputyId: winner.deputyId,
        infantry: winner.infantry, cavalry: winner.cavalry, navy: winner.navy,
        attackPower: winnerPower, defensePower: loserPower,
        defenderFixedGarrison: loser.infantry, defenderMovableGarrison: loser.cavalry + loser.navy,
        fort: 0, won: true,
        casualties: {
          attackerInfantry: winnerInfantry, attackerCavalry: winnerCavalry, attackerNavy: winnerNavy,
          defenderFixedGarrison: loserInfantry, defenderMovableGarrison: loserCavalry + loserNavy
        },
        kind: 'encounter', terrain, factorDetails: factorDetailsOf(
          [...winnerFactors.factors, ...loserFactors.factors.filter((factor) => factor.id !== 'counter')]
        ),
        attackingFactionId: winner.factionId, defendingFactionId: loser.factionId,
        ...warIdField(next, winner.factionId, loser.factionId)
      };
      const pause = isBattleReportRelatedToPlayer(next, report);
      const loserSurvivors: Liubiao196Troops = {
        infantry: loser.infantry - loserInfantry,
        cavalry: loser.cavalry - loserCavalry,
        navy: loser.navy - loserNavy
      };
      const winnerMorale = Math.min(100, campaignMoraleOf(winner) + 10);
      const loserMorale = Math.max(0, campaignMoraleOf(loser) - 10);
      const loserOrigin = next.cities.find((city) => city.id === loser.fromCityId);
      next = {
        ...next,
        cities: loserOrigin && loserOrigin.ownerFactionId === loser.factionId
          ? next.cities.map((city) => city.id === loserOrigin.id ? addGarrison(city, loserSurvivors,
            scaleLiubiao196TroopShortage(liubiao196TroopShortageOf(loser),
              { infantry: loser.infantry, cavalry: loser.cavalry, navy: loser.navy }, loserSurvivors)) : city)
          : next.cities,
        campaigns: next.campaigns
          .filter((campaign) => campaign.id !== loser.id)
          .map((campaign) => campaign.id === winner.id
            ? { ...campaign, ...survivors, morale: winnerMorale } : campaign),
        notifications: [...next.notifications, {
          id: `encounter-${winner.id}-${loser.id}-${liubiao196DateOrdinal(next.date)}`,
          kind: 'battle-complete', title: `${faction(next, winner.factionId).name}与${faction(next, loser.factionId).name}遭遇战：${faction(next, winner.factionId).name}胜`,
          pause, battleReport: report
        }],
        log: [...next.log, `遭遇战于${terrain}爆发：${faction(next, winner.factionId).name}胜，${faction(next, loser.factionId).name}残部撤回出发城。`]
      };
      next = noteBattleForWars(next, report);
      next = applyBattleMeasures(next, report, [
        winner.commanderId, ...(winner.deputyId ? [winner.deputyId] : []),
        loser.commanderId, ...(loser.deputyId ? [loser.deputyId] : [])
      ]);
      // rules/10_identity.md §4：遭遇战同样按主将胜负调整名望，不涉及攻城 +10。
      next = adjustPersonReputations(next, [
        { personId: winner.commanderId, delta: 10 },
        { personId: loser.commanderId, delta: -5 }
      ]);
      void loserMorale;
    }
  }
  return next;
}

function siegeAsEncounterCampaign(siege: Liubiao196Siege): Liubiao196Campaign {
  return {
    id: siege.campaignId, factionId: siege.factionId,
    fromCityId: siege.fromCityId, targetCityId: siege.targetCityId,
    commanderId: siege.commanderId, deputyId: siege.deputyId,
    infantry: siege.infantry, cavalry: siege.cavalry, navy: siege.navy,
    food: 0, remainingDays: 0, trainingAtLaunch: siege.trainingAtLaunch,
    winterLaunch: siege.winterLaunch, withdrawalBaselineTroops: siege.withdrawalBaselineTroops,
    morale: siege.morale, supplyStatus: siege.supplyStatus, launchDate: siege.startDate,
    shortage: liubiao196TroopShortageOf(siege)
  };
}

// rules/04_military.md §1.4：援军抵达被围城的当日，先与围城部队按遭遇战结算，再处理围城推进。
function resolveReliefEncounters(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const relief of state.campaigns) {
    if (relief.remainingDays > 0) continue;
    const arriving = next.campaigns.find((campaign) => campaign.id === relief.id);
    if (!arriving) continue;
    const target = city(next, arriving.targetCityId);
    if (target.ownerFactionId !== arriving.factionId) continue;
    const besieged = next.sieges.find((siege) => siege.targetCityId === target.id
      && siege.defenderFactionId === arriving.factionId);
    if (!besieged) continue;

    const besieger = siegeAsEncounterCampaign(besieged);
    const reliefTroops: Liubiao196Troops = { infantry: arriving.infantry, cavalry: arriving.cavalry, navy: arriving.navy };
    const besiegerTroops: Liubiao196Troops = { infantry: besieger.infantry, cavalry: besieger.cavalry, navy: besieger.navy };
    const reliefCommander = next.persons.find((person) => person.id === arriving.commanderId) ?? null;
    const besiegerCommander = next.persons.find((person) => person.id === besieger.commanderId) ?? null;
    const terrain = liubiao196SiegeTerrain(target.id);
    const reliefFactors = computeBattleContext({
      attackerTroops: reliefTroops, defenderTroops: besiegerTroops,
      attackerCommander: reliefCommander, defenderCommander: besiegerCommander,
      attackerMorale: campaignMoraleOf(arriving), defenderMorale: besieged.morale,
      terrain, defenderStarvation: besieged.supplyStatus === 'starving', firstRound: true
    });
    const besiegerFactors = computeBattleContext({
      attackerTroops: besiegerTroops, defenderTroops: reliefTroops,
      attackerCommander: besiegerCommander, defenderCommander: reliefCommander,
      attackerMorale: besieged.morale, defenderMorale: campaignMoraleOf(arriving),
      terrain, defenderStarvation: campaignSupplyOf(arriving) === 'starving', firstRound: true
    });
    const reliefPower = Math.floor(attackPowerFor(reliefTroops, reliefCommander, arriving.trainingAtLaunch,
      getLiubiao196ResearchMultiplier(next, arriving.factionId, 'military'))
      * reliefFactors.counterMultiplier * reliefFactors.attackerTerrainMultiplier
      * reliefFactors.attackerMoraleMultiplier * reliefFactors.attackerTacticMultiplier);
    const besiegerPower = Math.floor(attackPowerFor(besiegerTroops, besiegerCommander, besieger.trainingAtLaunch,
      getLiubiao196ResearchMultiplier(next, besieged.factionId, 'military'))
      * besiegerFactors.counterMultiplier * besiegerFactors.attackerTerrainMultiplier
      * besiegerFactors.attackerMoraleMultiplier * besiegerFactors.attackerTacticMultiplier);
    const reliefOrdinal = liubiao196DateOrdinal(campaignLaunchDateOf(arriving, next));
    const besiegerOrdinal = liubiao196DateOrdinal(besieged.startDate);
    const reliefStartsFirst = reliefOrdinal < besiegerOrdinal
      || reliefOrdinal === besiegerOrdinal && arriving.fromCityId.localeCompare(besieged.fromCityId) < 0;
    const reliefWon = reliefPower === besiegerPower ? reliefStartsFirst : reliefPower > besiegerPower;
    const winner = reliefWon ? arriving : besieger;
    const loser = reliefWon ? besieger : arriving;
    const winnerTroops = reliefWon ? reliefTroops : besiegerTroops;
    const loserTroops = reliefWon ? besiegerTroops : reliefTroops;
    const winnerPower = reliefWon ? reliefPower : besiegerPower;
    const loserPower = reliefWon ? besiegerPower : reliefPower;
    const rates = casualtyRates(winnerPower, loserPower, true);
    const [winnerInfantry, winnerCavalry, winnerNavy] = allocateBattleLosses(
      [winnerTroops.infantry, winnerTroops.cavalry, winnerTroops.navy], rates.attacker, true);
    const [loserInfantry, loserCavalry, loserNavy] = allocateBattleLosses(
      [loserTroops.infantry, loserTroops.cavalry, loserTroops.navy], rates.defender, false);
    const winnerSurvivors: Liubiao196Troops = {
      infantry: winnerTroops.infantry - winnerInfantry,
      cavalry: winnerTroops.cavalry - winnerCavalry,
      navy: winnerTroops.navy - winnerNavy
    };
    const loserSurvivors: Liubiao196Troops = {
      infantry: loserTroops.infantry - loserInfantry,
      cavalry: loserTroops.cavalry - loserCavalry,
      navy: loserTroops.navy - loserNavy
    };
    const winnerShortage = scaleLiubiao196TroopShortage(
      liubiao196TroopShortageOf(winner), winnerTroops, winnerSurvivors
    );
    const loserShortage = scaleLiubiao196TroopShortage(
      liubiao196TroopShortageOf(loser), loserTroops, loserSurvivors
    );
    const report: Liubiao196BattleReport = {
      date: { ...next.date }, fromCityId: winner.fromCityId, targetCityId: target.id,
      attackerFactionId: winner.factionId, defenderFactionId: loser.factionId,
      commanderId: winner.commanderId, deputyId: winner.deputyId,
      infantry: winnerTroops.infantry, cavalry: winnerTroops.cavalry, navy: winnerTroops.navy,
      attackPower: winnerPower, defensePower: loserPower,
      defenderFixedGarrison: loserTroops.infantry, defenderMovableGarrison: loserTroops.cavalry + loserTroops.navy,
      fort: target.fort, won: reliefWon,
      casualties: {
        attackerInfantry: winnerInfantry, attackerCavalry: winnerCavalry, attackerNavy: winnerNavy,
        defenderFixedGarrison: loserInfantry, defenderMovableGarrison: loserCavalry + loserNavy
      },
      kind: 'relief', terrain, factorDetails: factorDetailsOf(
        [...(reliefWon ? reliefFactors : besiegerFactors).factors,
          ...(reliefWon ? besiegerFactors : reliefFactors).factors.filter((factor) => factor.id !== 'counter')]
      ),
      attackingFactionId: winner.factionId, defendingFactionId: loser.factionId,
      ...warIdField(next, winner.factionId, loser.factionId)
    };
    const pause = isBattleReportRelatedToPlayer(next, report);
    const deadCommanderIds: string[] = [];
    if (liubiao196TroopsTotal(loserSurvivors) === 0) deadCommanderIds.push(loser.commanderId);
    if (liubiao196TroopsTotal(winnerSurvivors) === 0) deadCommanderIds.push(winner.commanderId);

    let cities = next.cities;
    let sieges = next.sieges;
    let persons = next.persons;
    if (reliefWon) {
      cities = cities.map((item) => item.id === target.id ? addGarrison(item, winnerSurvivors, winnerShortage) : item);
      if (liubiao196TroopsTotal(loserSurvivors) > 0) {
        cities = cities.map((item) => item.id === besieged.fromCityId && item.ownerFactionId === besieged.factionId
          ? addGarrison(item, loserSurvivors, loserShortage) : item);
      }
      persons = persons.map((person) => {
        if (person.status !== 'alive') return person;
        if (person.id === arriving.commanderId || person.id === arriving.deputyId) return { ...person, cityId: target.id };
        if (person.id === besieged.commanderId || person.id === besieged.deputyId) return { ...person, cityId: besieged.fromCityId };
        return person;
      });
      sieges = sieges.filter((item) => item.id !== besieged.id);
    } else {
      if (liubiao196TroopsTotal(loserSurvivors) > 0) {
        cities = cities.map((item) => item.id === arriving.fromCityId && item.ownerFactionId === arriving.factionId
          ? addGarrison(item, loserSurvivors, loserShortage) : item);
      }
      persons = persons.map((person) => person.status === 'alive'
        && (person.id === arriving.commanderId || person.id === arriving.deputyId)
        ? { ...person, cityId: arriving.fromCityId } : person);
      const morale = Math.min(100, besieged.morale + 10);
      sieges = morale > 0 && liubiao196TroopsTotal(winnerSurvivors) > 0
        ? sieges.map((item) => item.id === besieged.id
          ? { ...item, ...winnerSurvivors, morale, supplyStatus: besieged.supplyStatus } : item)
        : sieges.filter((item) => item.id !== besieged.id);
    }
    const title = reliefWon
      ? `${faction(next, arriving.factionId).name}援军抵达${target.name}，围城解除。`
      : `${faction(next, besieger.factionId).name}击退${faction(next, arriving.factionId).name}援军，围城继续。`;
    next = {
      ...next,
      cities,
      persons,
      sieges,
      campaigns: next.campaigns.filter((campaign) => campaign.id !== arriving.id),
      notifications: [...next.notifications, {
        id: `relief-${arriving.id}-${besieged.id}-${liubiao196DateOrdinal(next.date)}`,
        kind: 'battle-complete', title, pause, battleReport: report
      }],
      log: [...next.log, `${title} 攻方战损${winnerInfantry + winnerCavalry + winnerNavy}人，守方战损${loserInfantry + loserCavalry + loserNavy}人。`]
    };
    next = noteBattleForWars(next, report);
    if (deadCommanderIds.length > 0) {
      next = resolvePersonDeaths({
        ...next,
        persons: next.persons.map((person) => deadCommanderIds.includes(person.id) && person.status === 'alive'
          ? { ...person, deathDate: { ...next.date } } : person)
      });
    }
  }
  return next;
}

// 战斗结算可直接由测试/工具调用，跳过 advanceDay 末尾的 settleDailyAmbitions。
// 主将战死可能让活动野望持有者不再存活/不再执政；此处只清理悬挂引用，不生成新野望、不推进 RNG。
function pruneStaleBattleAmbitions(state: Liubiao196State): Liubiao196State {
  const hasLiveAuthority = (ambition: Liubiao196Ambition | Liubiao196LegacyAmbition): boolean => {
    if (!('holderPersonId' in ambition)) return true;
    const holder = state.persons.find((person) => person.id === ambition.holderPersonId);
    if (!holder || holder.status !== 'alive') return false;
    return holder.id === state.playerPersonId
      || state.factions.some((faction) => faction.rulerPersonId === holder.id);
  };
  const ambition: Liubiao196Ambition | Liubiao196LegacyAmbition = 'holderPersonId' in state.ambition && !hasLiveAuthority(state.ambition)
    ? { id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: { ...state.date } }
    : state.ambition;
  return { ...state, ambition, rulerAmbitions: state.rulerAmbitions.filter(hasLiveAuthority) };
}

// 围城破城时的占领后果：沿用 §5/§5.1/§5.2/§5.3 既有原子收尾（战死、撤离、俘虏、记忆、失败终局），
// 与旧到达日一次性攻城共用同一实现，避免两套占领口径漂移。
export function settleLiubiao196Assault(
  state: Liubiao196State,
  campaign: Liubiao196Campaign,
  target: Liubiao196City,
  attack: number,
  defense: number,
  won: boolean,
  factorDetails: readonly Readonly<{ label: string; detail: string }>[] | undefined,
  kind: 'assault' | 'siege',
  terrain: 'plain' | 'mountain' | 'water' | 'pass',
  fortOverride: number | undefined,
  remainingCampaigns: readonly Liubiao196Campaign[],
  resolvedSiegeReport?: Liubiao196BattleReport
): Liubiao196State {
  let next = state;
  const commander = person(next, campaign.commanderId);
  const defenderCommanderId = next.persons.find((item) => item.cityId === target.id
    && item.factionId === target.ownerFactionId && item.office === 'administrator' && item.status === 'alive')?.id;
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
  const attackerShortage = scaleLiubiao196TroopShortage(
    liubiao196TroopShortageOf(campaign),
    { infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy }, attackerSurvivors
  );
  const cities = next.cities.map((item) => {
    if (item.id === target.id) return won
      ? {
          ...item, ownerFactionId: campaign.factionId, fixedGarrison: 0, movableGarrison: attackerSurvivors,
          developmentFocus: null,
          // 易主只跟随存活攻方士兵的缺粮历史；原守军残余影响不感染新占领军。
          garrisonShortage: { ...liubiao196HealthyGarrisonShortage(), ...attackerShortage }
        }
      : {
          ...item, fixedGarrison: item.fixedGarrison - defenderFixedGarrison,
          movableGarrison: {
            infantry: item.movableGarrison.infantry - defenderMovableLosses[0]!,
            cavalry: item.movableGarrison.cavalry - defenderMovableLosses[1]!,
            navy: item.movableGarrison.navy - defenderMovableLosses[2]!
          },
          garrisonShortage: scaleLiubiao196GarrisonShortage(item, {
            infantry: item.movableGarrison.infantry - defenderMovableLosses[0]!,
            cavalry: item.movableGarrison.cavalry - defenderMovableLosses[1]!,
            navy: item.movableGarrison.navy - defenderMovableLosses[2]!
          }, item.fixedGarrison - defenderFixedGarrison)
        };
    if (!won && item.id === campaign.fromCityId) return addGarrison(item, attackerSurvivors, attackerShortage);
    return item;
  });
  const result = won ? `${target.name}已被${faction(next, campaign.factionId).name}攻占。` : `${target.name}守军击退了进攻。`;
  const title = result;
  // A breach arrives with daily losses already applied. Its report is historical
  // data only: never feed its pre-round troops/casualties into occupation losses.
  const battleReport: Liubiao196BattleReport = resolvedSiegeReport ? { ...resolvedSiegeReport, won } : {
    date: { ...next.date }, fromCityId: campaign.fromCityId, targetCityId: target.id,
    attackerFactionId: campaign.factionId, defenderFactionId: target.ownerFactionId,
    commanderId: commander.id, deputyId: campaign.deputyId,
    ...(defenderCommanderId ? { defenderCommanderId } : {}),
    infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy,
    attackPower: attack, defensePower: defense, defenderFixedGarrison: target.fixedGarrison,
    defenderMovableGarrison: defenderMovableTotal, fort: fortOverride ?? target.fort, won,
    casualties: { attackerInfantry, attackerCavalry, attackerNavy, defenderFixedGarrison, defenderMovableGarrison },
    kind, terrain, ...(factorDetails ? { factorDetails } : {}),
    attackingFactionId: campaign.factionId, defendingFactionId: target.ownerFactionId,
    ...warIdField(next, campaign.factionId, target.ownerFactionId)
  };
  const reportedAttackerLosses = battleReport.casualties
    ? battleReport.casualties.attackerInfantry + battleReport.casualties.attackerCavalry + battleReport.casualties.attackerNavy : attackerLosses;
  const reportedDefenderLosses = battleReport.casualties
    ? battleReport.casualties.defenderFixedGarrison + battleReport.casualties.defenderMovableGarrison : defenderLosses;
  const pause = isBattleReportRelatedToPlayer(next, battleReport);
  const battleState: Liubiao196State = {
    ...next, cities,
    persons: next.persons.map((item) => item.status === 'alive' && (item.id === campaign.commanderId || item.id === campaign.deputyId)
      ? { ...item, cityId: won ? target.id : campaign.fromCityId } : item),
    notifications: [...next.notifications, { id: `battle-${campaign.id}`, kind: 'battle-complete', title, pause, battleReport }],
    log: [...next.log, `${title} 进攻方战损${reportedAttackerLosses}人，守城方战损${reportedDefenderLosses}人。`]
  };
  const defenderRulerId = faction(next, target.ownerFactionId).rulerPersonId;
  next = noteBattleForWars(battleState, battleReport);
  next = applyBattleMeasures(next, battleReport, [
    campaign.commanderId, ...(campaign.deputyId ? [campaign.deputyId] : []),
    ...(defenderCommanderId ? [defenderCommanderId] : [])
  ]);
  // rules/10_identity.md §4：主将胜 +10、攻占城市另 +10、主将战败 −5；守方主将对称结算。
  next = adjustPersonReputations(next, [
    { personId: campaign.commanderId, delta: won ? 10 : -5 },
    ...(defenderCommanderId ? [{ personId: defenderCommanderId, delta: won ? -5 : 10 }] : []),
    ...(won ? [{ personId: campaign.commanderId, delta: 10 }] : [])
  ]);
  if (won) next = applyCityTransferMeasures(next, target.id, target.ownerFactionId, campaign.factionId, true);
  // §5.1 战死判定：仅以本次结算后攻方存活兵力合计为 0（全军覆没）触发，与战斗结算同一步原子完成。
  // 该出征已在 :964 从 campaigns 移除，故下方 resolvePersonDeaths 的「副将升任主将」分支不会命中本次战死。
  // U3：先写主将 deathDate=结算当日（保持 alive 以触发死亡收尾），再复用 resolvePersonDeaths 完成 §5 原子收尾。
  // U1：不扩 Liubiao196BattleReport，只在同一步追加明确战死日志，关联靠既有 commanderId/won:false/casualties 派生。
  if (!won && liubiao196TroopsTotal(attackerSurvivors) === 0) {
    const battleCommander = next.persons.find((item) => item.id === campaign.commanderId);
    if (battleCommander && battleCommander.status === 'alive') {
      const markedForDeath: Liubiao196State = {
        ...next,
        persons: next.persons.map((item) => item.id === campaign.commanderId
          ? { ...item, deathDate: { ...next.date } }
          : item)
      };
      next = resolvePersonDeaths(markedForDeath);
      next = { ...next, log: [...next.log, `主将${battleCommander.name}于全军覆没中战死。`] };
    }
  }
  // §5.2 战斗占领撤离（U3：仅此路径，事件归属变化不触发；U2：守军结算合计 = 0 的用例 15 整体隔离给 21.06）。
  // 原势力取自归属写入前的目标城归属（battleReport.defenderFactionId）；用同批累积后的 next 判定。
  if (won && defenderFixedGarrison + defenderMovableGarrison > 0) {
    next = evacuatePersons(
      next,
      next.persons.filter((person) => person.cityId === target.id && person.factionId === battleReport.defenderFactionId),
      target.id,
      battleReport.defenderFactionId
    );
  }
  // ===== Gap 21.06 §5.3 被俘判定（spec/captive-detention-21-06.md，FR-1/FR-2/FR-3、用例 15）=====
  // 与 G9 的 > 0 撤离分支互斥：守方结算合计 = 0 时恰好 1 名守方人物被俘（太守优先，否则 ID 字典序最小），
  // 其余守方人物复用同一 evacuatePersons 撤离；原势力取归属写入前的 battleReport.defenderFactionId。
  // 同一步原子写入 captive/office/none/cityId=俘获城；factionId 保持原势力，不改任何其它字段或城市/势力资源。
  let capturedPersonId: string | null = null;
  if (won && defenderFixedGarrison + defenderMovableGarrison === 0) {
    const originalFactionId = battleReport.defenderFactionId;
    const defenders = next.persons.filter((person) => person.status === 'alive' && person.captive === null
      && person.cityId === target.id && person.factionId === originalFactionId);
    if (defenders.length > 0) {
      const governors = defenders.filter((person) => person.office === 'administrator');
      const captivePerson = (governors.length > 0 ? governors : defenders)
        .slice().sort((first, second) => first.id.localeCompare(second.id))[0]!;
      capturedPersonId = captivePerson.id;
      next = {
        ...next,
        persons: next.persons.map((person) => person.id === captivePerson.id
          ? { ...person, captive: { byFactionId: campaign.factionId, cityId: target.id, sinceDate: { ...next.date } },
              office: 'none' as const, cityId: target.id }
          : person),
        log: [...next.log, `${captivePerson.name}被${faction(next, campaign.factionId).name}俘获于${target.name}。`]
      };
      // 其余守方人物按 §5.2 撤离；从写入 captive 后的 next.persons 取集合，
      // evacuatePersons 的 captive === null 过滤自然排除被俘者（避免同人既被俘又撤离）。
      next = evacuatePersons(
        next,
        next.persons.filter((person) => person.cityId === target.id && person.factionId === originalFactionId),
        target.id,
        originalFactionId
      );
    }
  }
  // 批量确定同一场战斗的记忆，按 observer/event/actor/target 稳定排序后一次分配序号。
  const battleMemoryEvents: Liubiao196MemoryEvent[] = [
    { actorPersonId: commander.id, targetPersonId: defenderRulerId, cityId: target.id, eventType: 'attack' },
    ...(capturedPersonId === null ? [] : [{
      actorPersonId: commander.id, targetPersonId: capturedPersonId, cityId: target.id, eventType: 'capture' as const
    }]),
    ...(won ? [{ actorPersonId: commander.id, targetPersonId: defenderRulerId, cityId: target.id, eventType: 'occupation' as const }] : [])
  ];
  const memoryState = recordPersonMemories(next, battleMemoryEvents);
  next = { ...next, persons: memoryState.persons, personMemories: memoryState.personMemories };
  // FR-7 / U4：攻方全军覆没时副将按 §5.1:113 返城；出发城已在同批结算中易主时按 §5.2 撤离该副将。
  // 使用同批累积后的 next；不改变主将战死判定、出征终止、战报结构或 pause；deputyId 为 null 时不适用。
  if (!won && liubiao196TroopsTotal(attackerSurvivors) === 0 && campaign.deputyId !== null) {
    const fromCity = city(next, campaign.fromCityId);
    if (fromCity.ownerFactionId !== campaign.factionId) {
      next = evacuatePersons(
        next,
        next.persons.filter((person) => person.id === campaign.deputyId),
        campaign.fromCityId,
        campaign.factionId
      );
    }
  }
  return pruneStaleBattleAmbitions(
    settleLiubiao196Outcome(state, next, next.notifications.filter((notice) => notice.id !== `battle-${campaign.id}`))
  );
}

function resolveCampaigns(state: Liubiao196State): Liubiao196State {
  const resolved = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  if (resolved.length === 0) return state;
  let next: Liubiao196State = { ...state, campaigns: state.campaigns.filter((campaign) => campaign.remainingDays > 0) };
  for (const campaign of resolved) {
    const target = city(next, campaign.targetCityId);
    const commander = person(next, campaign.commanderId);
    if (target.ownerFactionId === campaign.factionId) {
      next = {
        ...next,
        cities: next.cities.map((item) => item.id === target.id ? addGarrison(item, {
          infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy
        }, liubiao196TroopShortageOf(campaign)) : item),
        persons: next.persons.map((item) => item.status === 'alive' && (item.id === campaign.commanderId || item.id === campaign.deputyId)
          ? { ...item, cityId: target.id } : item),
        log: [...next.log, `${commander.name}率军抵达${target.name}，直接入城。`]
      };
      continue;
    }
    const siege: Liubiao196Siege = {
      id: `siege-${campaign.id}`, campaignId: campaign.id, factionId: campaign.factionId,
      defenderFactionId: target.ownerFactionId, fromCityId: campaign.fromCityId, targetCityId: target.id,
      commanderId: campaign.commanderId, deputyId: campaign.deputyId,
      infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy,
      trainingAtLaunch: campaign.trainingAtLaunch, morale: campaignMoraleOf(campaign),
      supplyStatus: campaignSupplyOf(campaign), startDate: { ...next.date }, day: 0,
      winterLaunch: campaign.winterLaunch,
      winterSiegeEntry: campaignParameters.winterMonths.includes(next.date.month),
      withdrawalBaselineTroops: campaign.withdrawalBaselineTroops,
      shortage: liubiao196TroopShortageOf(campaign),
      consecutiveSetbacks: 0, consumedKeyNodes: []
    };
    next = {
      ...next,
      sieges: [...next.sieges, siege],
      log: [...next.log, `${commander.name}率军抵达${target.name}，开始围城。`]
    };
  }
  return next;
}

// rules/04_military.md §1.4：围城从进入次日起每日第 3 步推进一轮；
// 攻方战力 >= 守方防御 → 守方按 §4 计算值 10% 损失、城防 −2；否则攻方按同一比例损失。
// 守方防御为 0 破城；第 30 日仍未破城自动解围；士气 0 视为战败解围。
function resolveSieges(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const siege of state.sieges) {
    if (next.gameOutcome) break;
    const current = next.sieges.find((item) => item.id === siege.id);
    if (!current || current.day >= liubiao196SiegeParams.maxDays) continue;
    // rules/04_military.md §1.4：围城从进入状态的次日起推进；到达日只建立围城状态。
    if (liubiao196DateOrdinal(current.startDate) >= liubiao196DateOrdinal(state.date)) continue;
    const day = current.day + 1;
    const target = city(next, current.targetCityId);
    if (target.ownerFactionId !== current.defenderFactionId) {
      next = { ...next, sieges: next.sieges.filter((item) => item.id !== current.id) };
      continue;
    }
    const commander = person(next, current.commanderId);
    const attackerTroops: Liubiao196Troops = {
      infantry: current.infantry, cavalry: current.cavalry, navy: current.navy
    };
    const defenderTroops: Liubiao196Troops = {
      infantry: target.fixedGarrison, cavalry: target.movableGarrison.infantry,
      navy: target.movableGarrison.cavalry + target.movableGarrison.navy
    };
    const defenderCommander = next.persons.find((person) => person.cityId === target.id
      && person.factionId === target.ownerFactionId && person.status === 'alive'
      && person.office === 'administrator') ?? null;
    const terrain = liubiao196SiegeTerrain(current.targetCityId);
    // M02-RESIDUAL-01 / rules/03_economy.md §6.1、D-28：守方不得接收外来粮运，
    // 携粮期（10 日）后视为粮尽，防御 ×0.5；判据仅由围城日数派生，不新增城市存粮字段。
    const defenderStarvation = day > liubiao196SiegeParams.carriedSiegeDays;
    const factors = computeBattleContext({
      attackerTroops, defenderTroops,
      attackerCommander: commander.status === 'alive' ? commander : null,
      defenderCommander,
      attackerMorale: current.morale, defenderMorale: null,
      terrain, defenderStarvation, firstRound: day === 1,
      defenderGarrisonEfficiency: getLiubiao196CityDefenseEfficiency(target)
    });
    const baseAttack = attackPowerFor(attackerTroops, commander.status === 'alive' ? commander : null, current.trainingAtLaunch,
      getLiubiao196ResearchMultiplier(next, current.factionId, 'military'));
    const guardMultiplier = defenderCommander?.traitSource === 'verified' && defenderCommander.specialty === '守将' ? 1.1 : 1;
    const baseDefense = Math.floor(liubiao196CityDefense(target) * guardMultiplier);
    const powers = effectivePowers(baseAttack, baseDefense, factors);
    const attack = powers.attack;
    const defense = powers.defense;
    const attackerWon = attack >= defense;
    const rates = casualtyRates(attack, defense, attackerWon);
    // §4：胜方至少保留 1 人，败方可以全军覆没；§1.4 只把 §4 计算值的 10% 作为当日损失。
    const [attackerInfantry, attackerCavalry, attackerNavy] = allocateBattleLosses(
      [current.infantry, current.cavalry, current.navy],
      rates.attacker * liubiao196SiegeParams.dailyLossRate,
      attackerWon
    );
    const defenderLossCount = Math.ceil((target.fixedGarrison + liubiao196TroopsTotal(target.movableGarrison))
      * rates.defender * liubiao196SiegeParams.dailyLossRate);
    const [defenderFixedGarrison, defenderMovableGarrison] = allocateBattleLosses(
      [target.fixedGarrison, liubiao196TroopsTotal(target.movableGarrison)],
      rates.defender * liubiao196SiegeParams.dailyLossRate, !attackerWon
    );
    void defenderLossCount;
    const attackerLosses = attackerInfantry + attackerCavalry + attackerNavy;
    const defenderLosses = defenderFixedGarrison + defenderMovableGarrison;
    const fortDrop = target.facilities.some((item) => item.kind === 'wall') ? 1 : liubiao196SiegeParams.fortDrop;
    const survivors: Liubiao196Troops = {
      infantry: current.infantry - attackerInfantry,
      cavalry: current.cavalry - attackerCavalry,
      navy: current.navy - attackerNavy
    };
    const nextMorale = Math.max(0, current.morale - liubiao196SiegeParams.siegeMoralePenalty
      - (current.supplyStatus === 'starving' ? liubiao196SiegeParams.starvationMoralePenalty : 0));
    const report: Liubiao196BattleReport = {
      date: { ...next.date }, fromCityId: current.fromCityId, targetCityId: current.targetCityId,
      attackerFactionId: current.factionId, defenderFactionId: current.defenderFactionId,
      commanderId: current.commanderId, deputyId: current.deputyId,
      ...(defenderCommander ? { defenderCommanderId: defenderCommander.id } : {}),
      infantry: current.infantry, cavalry: current.cavalry, navy: current.navy,
      attackPower: attack, defensePower: defense,
      defenderFixedGarrison: target.fixedGarrison,
      defenderMovableGarrison: liubiao196TroopsTotal(target.movableGarrison),
      fort: target.fort, won: false,
      casualties: {
        attackerInfantry, attackerCavalry, attackerNavy, defenderFixedGarrison, defenderMovableGarrison
      },
      kind: 'siege', terrain, factorDetails: factorDetailsOf(factors.factors),
      siegeDay: day, supplyStatus: current.supplyStatus,
      attackingFactionId: current.factionId, defendingFactionId: current.defenderFactionId,
      ...warIdField(next, current.factionId, current.defenderFactionId)
    };
    const pause = isBattleReportRelatedToPlayer(next, report);
    const dailyText = attackerWon
      ? `${faction(next, current.factionId).name}围攻${target.name}：守军损失${defenderLosses}人，城防降至${Math.max(0, target.fort - fortDrop)}。`
      : `${faction(next, current.factionId).name}围攻${target.name}受挫：攻方损失${attackerLosses}人。`;
    const survivorsShortage = scaleLiubiao196TroopShortage(
      liubiao196TroopShortageOf(current), attackerTroops, survivors
    );
    next = {
      ...next,
      sieges: next.sieges.filter((item) => item.id !== current.id).concat(
        nextMorale > 0 && liubiao196TroopsTotal(survivors) > 0 && day < liubiao196SiegeParams.maxDays
          ? [{ ...current, ...survivors, morale: nextMorale, day, shortage: survivorsShortage }] : []
      ),
      notifications: [...next.notifications, {
        id: `siege-${current.id}-${day}`, kind: 'battle-complete', title: dailyText, pause, battleReport: report
      }],
      log: [...next.log, dailyText]
    };
    const fortAfter = Math.max(0, target.fort - (attackerWon ? fortDrop : 0));
    const movableAfter = attackerWon
      ? subtractProportionalLosses(target.movableGarrison, defenderMovableGarrison)
      : target.movableGarrison;
    const fixedAfter = Math.max(0, target.fixedGarrison - defenderFixedGarrison);
    next = {
      ...next,
      cities: next.cities.map((item) => item.id === target.id
        ? {
            ...item, fort: fortAfter, fixedGarrison: fixedAfter, movableGarrison: movableAfter,
            garrisonShortage: scaleLiubiao196GarrisonShortage(item, movableAfter, fixedAfter)
          } : item)
    };
    const breached = liubiao196CityDefense(city(next, target.id)) === 0;
    // Capture settlement records the final winning report once, not this
    // provisional daily report as well.
    if (!breached) next = noteBattleForWars(next, report);
    const expired = day >= liubiao196SiegeParams.maxDays;
    const collapsed = nextMorale === 0 || liubiao196TroopsTotal(survivors) === 0;
    if (breached) {
      const breachCampaign: Liubiao196Campaign = {
        id: current.campaignId, factionId: current.factionId,
        fromCityId: current.fromCityId, targetCityId: current.targetCityId,
        commanderId: current.commanderId, deputyId: current.deputyId,
        infantry: survivors.infantry, cavalry: survivors.cavalry, navy: survivors.navy,
        food: 0, remainingDays: 0, trainingAtLaunch: current.trainingAtLaunch,
        winterLaunch: current.winterLaunch, withdrawalBaselineTroops: current.withdrawalBaselineTroops,
        morale: nextMorale, supplyStatus: current.supplyStatus, launchDate: current.startDate,
        shortage: survivorsShortage
      };
      next = {
        ...next,
        sieges: next.sieges.filter((item) => item.id !== current.id),
        notifications: next.notifications.filter((item) => item.id !== `siege-${current.id}-${day}`)
      };
      next = settleLiubiao196Assault(next, breachCampaign, city(next, target.id), attack, 0, true,
        factorDetailsOf(factors.factors), 'siege', terrain, 0, [], report);
    } else if (expired || collapsed) {
      next = {
        ...next,
        sieges: next.sieges.filter((item) => item.id !== current.id),
        cities: liubiao196TroopsTotal(survivors) > 0
          ? next.cities.map((item) => item.id === current.fromCityId && item.ownerFactionId === current.factionId
            ? addGarrison(item, survivors, survivorsShortage) : item)
          : next.cities,
        log: [...next.log, expired
          ? `${target.name}围城满${liubiao196SiegeParams.maxDays}日自动解围，攻方撤回出发城。`
          : `${target.name}围城攻方溃败解围。`]
      };
      // §5.1：围城每日损失也是战斗结算；攻方存活兵力为 0 时主将同一步战死，副将空手返城。
      if (liubiao196TroopsTotal(survivors) === 0) {
        const battleCommander = person(next, current.commanderId);
        if (battleCommander && battleCommander.status === 'alive') {
          next = resolvePersonDeaths({
            ...next,
            persons: next.persons.map((item) => item.id === current.commanderId
              ? { ...item, deathDate: { ...next.date } } : item)
          });
          next = { ...next, log: [...next.log, `主将${battleCommander.name}于全军覆没中战死。`] };
        }
        if (current.deputyId !== null) {
          const origin = city(next, current.fromCityId);
          const deputy = person(next, current.deputyId);
          if (deputy && deputy.status === 'alive') {
            next = origin.ownerFactionId === current.factionId
              ? {
                  ...next,
                  persons: next.persons.map((item) => item.id === current.deputyId
                    ? { ...item, cityId: current.fromCityId } : item)
                }
              : evacuatePersons(next, [deputy], current.fromCityId, current.factionId);
          }
        }
      }
    }
      // NPC setbacks are counted per resolved round; the rule-defined disposition
      // uses the same retreat loss and return path as other campaign withdrawals.
      let ongoing = next.sieges.find((item) => item.id === current.id);
      if (ongoing && current.factionId !== next.playerFactionId) {
        const consecutiveSetbacks = attackerWon ? 0 : current.consecutiveSetbacks + 1;
        next = {
          ...next,
          sieges: next.sieges.map((item) => item.id === current.id
            ? { ...item, consecutiveSetbacks } : item)
        };
        ongoing = next.sieges.find((item) => item.id === current.id);
        if (ongoing) {
          const troopsNow = liubiao196TroopsTotal(ongoing);
          const noConnectedSupply = ongoing.supplyStatus === 'starving'
            && nearestSupplyCity(next, ongoing.factionId, ongoing.fromCityId) === null;
          const withdrawalReason = troopsNow * 100
            < ongoing.withdrawalBaselineTroops * campaignParameters.npcStrengthWithdrawalPercent
            ? '兵力低于出发基准'
            : ongoing.morale < campaignParameters.npcMoraleWithdrawalThreshold
              ? '士气低于阈值'
              : noConnectedSupply
                ? '携粮耗尽且补给线中断'
                : ongoing.consecutiveSetbacks >= campaignParameters.npcConsecutiveSetbacks
                  ? '连续受挫' : null;
          if (withdrawalReason) {
            const [infantryLoss, cavalryLoss, navyLoss] = allocateBattleLosses(
              [ongoing.infantry, ongoing.cavalry, ongoing.navy], liubiao196RecallLossPercent / 100, true
            );
            const survivors: Liubiao196Troops = {
              infantry: ongoing.infantry - infantryLoss!,
              cavalry: ongoing.cavalry - cavalryLoss!,
              navy: ongoing.navy - navyLoss!
            };
            const origin = next.cities.find((item) => item.id === ongoing!.fromCityId);
            const troopCount = liubiao196TroopsTotal(survivors);
            const factionName = next.factions.find((item) => item.id === ongoing!.factionId)?.name ?? ongoing.factionId;
            const targetName = next.cities.find((item) => item.id === ongoing!.targetCityId)?.name ?? ongoing.targetCityId;
            const title = `${factionName}撤围${targetName}：${withdrawalReason}。`;
            next = {
              ...next,
              sieges: next.sieges.filter((item) => item.id !== ongoing!.id),
              cities: origin?.ownerFactionId === ongoing.factionId
                ? next.cities.map((item) => item.id === origin.id ? addGarrison(item, survivors) : item)
                : next.cities,
              notifications: [...next.notifications, {
                id: `npc-siege-withdraw-${ongoing.id}-${day}`, kind: 'event', title, pause: false
              }],
              log: [...next.log, `${title}${troopCount}人返回出发城。`]
            };
            ongoing = undefined;
          }
        }
      }
      // R2: key-node reasons are resolved once per siege/day. Different sieges
      // keep independent pending choices; a terminal or ended siege gets none.
      if (!next.gameOutcome && ongoing && current.factionId === next.playerFactionId) {
        const previousTroops = liubiao196TroopsTotal(attackerTroops);
        const remainingTroops = liubiao196TroopsTotal(survivors);
        const previousLossRatio = (current.withdrawalBaselineTroops - previousTroops)
          / current.withdrawalBaselineTroops;
        const currentLossRatio = (current.withdrawalBaselineTroops - remainingTroops)
          / current.withdrawalBaselineTroops;
        const candidates: Liubiao196SiegeKeyNodeReason[] = [
          ...(!attackerWon ? ['attacker-setback' as const] : []),
          ...(day === campaignParameters.decisionSiegeDay ? ['siege-day' as const] : []),
          ...(current.morale >= campaignParameters.playerLowMoraleThreshold
            && nextMorale < campaignParameters.playerLowMoraleThreshold ? ['low-morale' as const] : []),
          ...(previousLossRatio < campaignParameters.playerLossThresholdPercent / 100
            && currentLossRatio >= campaignParameters.playerLossThresholdPercent / 100 ? ['troop-loss' as const] : [])
        ];
        const reasons = candidates.filter((reason) => !current.consumedKeyNodes.some((node) =>
          node.siegeDay === day && node.reason === reason));
        if (reasons.length > 0) {
          const decision: Liubiao196PendingSiegeDecision = { siegeId: current.id, siegeDay: day, reasons };
          next = {
            ...next,
            sieges: next.sieges.map((item) => item.id === current.id
              ? { ...item, consumedKeyNodes: [...item.consumedKeyNodes, ...reasons.map((reason) => ({ siegeDay: day, reason }))] }
              : item),
            pendingSiegeDecisions: [...next.pendingSiegeDecisions, decision],
            notifications: next.notifications.map((notice) => notice.id === `siege-${current.id}-${day}`
              ? { ...notice, pause: true, siegeDecision: decision, title: `${notice.title} 请决定继续围城或撤军。` }
              : notice)
          };
        }
    }
  }
  return next;
}

function isFactionVassalOf(state: Liubiao196State, vassalFactionId: string, suzerainFactionId: string): boolean {
  return state.vassalRelations.some((relation) => relation.vassalFactionId === vassalFactionId
    && relation.suzerainFactionId === suzerainFactionId);
}

function areFactionsAllied(state: Liubiao196State, firstFactionId: string, secondFactionId: string): boolean {
  if (isFactionVassalOf(state, firstFactionId, secondFactionId) || isFactionVassalOf(state, secondFactionId, firstFactionId)) return true;
  return state.treaties.some((treaty) => treaty.kind === 'alliance'
    && ((treaty.fromFactionId === firstFactionId && treaty.toFactionId === secondFactionId)
      || (treaty.fromFactionId === secondFactionId && treaty.toFactionId === firstFactionId)));
}

function resolveVictoryReason(state: Liubiao196State): 'unification' | 'diplomatic' | null {
  const playerFactionId = state.playerFactionId;
  if (state.cities.filter((city) => city.ownerFactionId === playerFactionId).length === 0) return null;
  if (state.vassalRelations.some((relation) => relation.vassalFactionId === playerFactionId)) return null;
  const owned = new Set(state.cities.filter((city) => city.ownerFactionId === playerFactionId).map((city) => city.id));
  if (liubiao196WorldCityIds.every((cityId) => owned.has(cityId))) return 'unification';
  const surviving = state.factions.filter((faction) => faction.id !== playerFactionId
    && state.cities.some((city) => city.ownerFactionId === faction.id));
  if (surviving.length > 0 && surviving.every((faction) => areFactionsAllied(state, playerFactionId, faction.id))) return 'diplomatic';
  return null;
}

function refreshStageGoals(state: Liubiao196State): Liubiao196State {
  const owned = new Set(state.cities.filter((city) => city.ownerFactionId === state.playerFactionId).map((city) => city.id));
  const newLogs: string[] = [];
  const stageGoals = Object.entries(liubiao196WorldRegionCityIds).map(([region, cityIds]) => {
    const progress = cityIds.filter((cityId) => owned.has(cityId)).length;
    const previous = state.stageGoals.find((goal) => goal.region === region);
    const status: 'pending' | 'achieved' = progress === cityIds.length ? 'achieved' : 'pending';
    if (previous && previous.status !== status) {
      newLogs.push(status === 'achieved'
        ? `阶段目标达成：${previous.title}，据有${progress}/${cityIds.length}城。`
        : `阶段目标失效：${previous.title}，据有${progress}/${cityIds.length}城。`);
    }
    return {
      region: region as Liubiao196Region,
      title: `${region}全境`,
      progress,
      total: cityIds.length,
      status,
      achievedDate: status === 'achieved' ? previous?.achievedDate ?? { ...state.date } : null
    };
  });
  return { ...state, stageGoals, log: [...state.log, ...newLogs] };
}

function deriveWarReason(state: Liubiao196State, attackerFactionId: string, defenderFactionId: string): Liubiao196WarReason {
  const allyUnderAttack = [...state.campaigns, ...state.sieges.map((siege) => ({
    factionId: siege.factionId, targetCityId: siege.targetCityId
  }))].some((force) => force.factionId === defenderFactionId
    && state.cities.some((city) => city.id === force.targetCityId
      && city.ownerFactionId !== defenderFactionId
      && areFactionsAllied(state, attackerFactionId, city.ownerFactionId)));
  if (allyUnderAttack) return 'ally-defense';
  const retaliated = state.wars.some((war) => war.attackerFactionId === defenderFactionId
    && war.defenderFactionId === attackerFactionId
    && war.lastBattleDate !== null
    && dateOrdinal(state.date) - dateOrdinal(war.lastBattleDate) <= 30);
  return retaliated ? 'retaliation' : 'take-city';
}

function recordWarOnLaunch(
  state: Liubiao196State, attackerFactionId: string, defenderFactionId: string, targetCityId: string,
  reasonOverride?: Liubiao196WarReason
): Liubiao196State {
  const active = [...state.wars].reverse().find((war) => war.status === 'active'
    && ((war.attackerFactionId === attackerFactionId && war.defenderFactionId === defenderFactionId)
      || (war.attackerFactionId === defenderFactionId && war.defenderFactionId === attackerFactionId)));
  if (active) return state;
  const reason = reasonOverride ?? deriveWarReason(state, attackerFactionId, defenderFactionId);
  const war: Liubiao196War = {
    id: `war-${state.log.length}-${attackerFactionId}-${defenderFactionId}`,
    attackerFactionId, defenderFactionId, targetCityId, reason,
    startDate: { ...state.date }, lastBattleDate: null, lastWinnerFactionId: null,
    status: 'active', endDate: null
  };
  const reasonLabel: Record<Liubiao196WarReason, string> = {
    'take-city': '夺取目标城', retaliation: '报复', 'ally-defense': '援盟', independence: '独立'
  };
  return {
    ...state,
    wars: [...state.wars, war],
    log: [...state.log, `战争开始：${faction(state, attackerFactionId).name}对${faction(state, defenderFactionId).name}，理由“${reasonLabel[reason]}”。`]
  };
}

function warIdForFactions(state: Liubiao196State, firstFactionId: string, secondFactionId: string): string | undefined {
  return [...state.wars].reverse().find((war) => war.status === 'active'
    && ((war.attackerFactionId === firstFactionId && war.defenderFactionId === secondFactionId)
      || (war.attackerFactionId === secondFactionId && war.defenderFactionId === firstFactionId)))?.id;
}

function warIdField(state: Liubiao196State, firstFactionId: string, secondFactionId: string): Readonly<{ warId?: string }> {
  const warId = warIdForFactions(state, firstFactionId, secondFactionId);
  return warId === undefined ? {} : { warId };
}

function noteBattleForWars(state: Liubiao196State, report: Liubiao196BattleReport): Liubiao196State {
  const candidates = state.wars.filter((war) => war.status === 'active'
    && ((war.attackerFactionId === report.attackerFactionId && war.defenderFactionId === report.defenderFactionId)
      || (war.attackerFactionId === report.defenderFactionId && war.defenderFactionId === report.attackerFactionId)));
  if (candidates.length === 0) return state;
  const winnerFactionId = report.won ? report.attackerFactionId : report.defenderFactionId;
  return {
    ...state,
    wars: state.wars.map((war) => candidates.some((candidate) => candidate.id === war.id)
      ? { ...war, lastBattleDate: { ...report.date }, lastWinnerFactionId: winnerFactionId } : war)
  };
}

function setPlayerDefeatIfLastCityLost(
  before: Liubiao196State,
  after: Liubiao196State,
  notifications: readonly Liubiao196Notification[] = after.notifications
): Liubiao196State {
  const beforeCount = before.cities.filter((item) => item.ownerFactionId === before.playerFactionId).length;
  const afterCount = after.cities.filter((item) => item.ownerFactionId === after.playerFactionId).length;
  if (after.gameOutcome || beforeCount === 0 || afterCount !== 0) return after;
  return {
    ...after,
    gameOutcome: { result: 'defeat', reason: 'last-city-lost', date: { ...after.date } },
    notifications: [...notifications]
  };
}

function peaceTermLabel(state: Liubiao196State, term: Liubiao196PeaceTerm): string {
  if (term.kind === 'cede-city') return `割让${city(state, term.cityId).name}`;
  if (term.kind === 'resources') return `支付钱粮（金${term.gold}、粮${term.food}）`;
  return '臣服';
}

function fulfillPeaceTerm(state: Liubiao196State, proposal: Liubiao196PeaceProposal): Liubiao196State {
  const winnerFactionId = proposal.fromFactionId;
  const loserFactionId = proposal.toFactionId;
  const term = proposal.term;
  let next = state;
  if (term.kind === 'cede-city') {
    const target = next.cities.find((item) => item.id === term.cityId);
    if (!target || target.ownerFactionId !== loserFactionId) fail('the ceded city is no longer held by the losing faction');
    const defenders = next.persons.filter((person) => person.cityId === target.id && person.factionId === loserFactionId);
    next = {
      ...next,
      cities: next.cities.map((item) => item.id === target.id ? { ...item, ownerFactionId: winnerFactionId } : item)
    };
    next = applyCityTransferMeasures(next, target.id, loserFactionId, winnerFactionId, false);
    if (defenders.length > 0) next = evacuatePersons(next, defenders, target.id, loserFactionId);
    next = setPlayerDefeatIfLastCityLost(state, next, next.notifications);
  } else if (term.kind === 'resources') {
    next = {
      ...next,
      factions: next.factions.map((item) => item.id === winnerFactionId
        ? { ...item, resources: { gold: item.resources.gold + term.gold, food: item.resources.food + term.food } }
        : item.id === loserFactionId
          ? { ...item, resources: { gold: item.resources.gold - term.gold, food: item.resources.food - term.food } }
          : item)
    };
  } else {
    next = {
      ...next,
      vassalRelations: next.vassalRelations.some((relation) => relation.vassalFactionId === loserFactionId)
        ? next.vassalRelations
        : [...next.vassalRelations, { suzerainFactionId: winnerFactionId, vassalFactionId: loserFactionId, establishedDate: { ...next.date } }]
    };
  }
  next = {
    ...next,
    peaceProposals: next.peaceProposals.map((item) => item.id === proposal.id ? { ...item, status: 'accepted' } : item),
    truces: next.truces.some((truce) => trucePairKey(truce.factionAId, truce.factionBId) === trucePairKey(winnerFactionId, loserFactionId))
      ? next.truces : [...next.truces, createTruce(next, winnerFactionId, loserFactionId)],
    wars: next.wars.map((war) => war.id === proposal.warId ? { ...war, status: 'ended' as const, endDate: { ...next.date } } : war),
    log: [...next.log, `和约生效：${faction(state, loserFactionId).name}向${faction(state, winnerFactionId).name}${peaceTermLabel(next, proposal.term)}，双方停战。`]
  };
  return settleLiubiao196Outcome(state, next, next.notifications);
}

function settleLiubiao196Outcome(
  before: Liubiao196State,
  after: Liubiao196State,
  notifications: readonly Liubiao196Notification[] = after.notifications
): Liubiao196State {
  const extinctSuzerains = new Set(after.vassalRelations
    .filter((relation) => !after.cities.some((item) => item.ownerFactionId === relation.suzerainFactionId))
    .map((relation) => relation.suzerainFactionId));
  let normalized = after;
  if (extinctSuzerains.size > 0) normalized = {
    ...normalized,
    vassalRelations: normalized.vassalRelations.filter((relation) => !extinctSuzerains.has(relation.suzerainFactionId)),
    log: [...normalized.log, ...[...extinctSuzerains].sort().map((factionId) => `${faction(after, factionId).name}消亡，其附庸自动独立。`)]
  };
  const defeated = setPlayerDefeatIfLastCityLost(before, normalized, notifications);
  if (defeated.gameOutcome) return refreshStageGoals(defeated);
  const reason = resolveVictoryReason(defeated);
  if (!reason) return refreshStageGoals(defeated);
  const label = reason === 'unification' ? '统一胜利' : '外交胜利';
  return refreshStageGoals({
    ...defeated,
    gameOutcome: { result: 'victory', reason, date: { ...defeated.date } },
    log: [...defeated.log, `胜利终局：${label}。`]
  });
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
      cities: next.cities.map((item) => item.id === destination.id
        ? addGarrison(item, transferTroops, liubiao196TroopShortageOf(transfer)) : item),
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

// ===== Gap 21.13 / 21.14：身份即时推导 + 仕官 / 下野（spec/identity-derivation-service-retire-21-13-14.md）=====
// [状态: 推断] 规则全文 docs/rules/10_identity.md 为推断；下列数值均引用其 §4/§5.3/§5.4 明文，非用户逐项确认。
export type Liubiao196PersonIdentity = 'ruler' | 'officer' | 'ronin' | null;

// FR-1/U2：身份只由状态即时推导，不落库、不读 RNG、不改状态；非法所属不产生第四种身份。
export function getLiubiao196PersonIdentity(state: Liubiao196State, personId: string): Liubiao196PersonIdentity {
  const actor = state.persons.find((item) => item.id === personId);
  if (!actor || actor.status !== 'alive') return null;
  if (actor.factionId === null) return 'ronin';
  return state.factions.some((item) => item.rulerPersonId === personId) ? 'ruler' : 'officer';
}

// 玩家势力始终来自固定存档字段；不得从人物所属或存活状态推导。
export function getLiubiao196PlayerFactionId(state: Liubiao196State): string | null {
  return state.playerFactionId;
}

export function getLiubiao196IsRelatedToPlayerFaction(state: Liubiao196State, candidateFactionId: string | null, candidatePersonId: string): boolean {
  void state;
  void candidatePersonId;
  return candidateFactionId === state.playerFactionId;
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

function recordPersonMemories(
  state: Liubiao196State, events: readonly Liubiao196MemoryEvent[], visibilityState: Liubiao196State = state
) {
  const memoryEvents = events.flatMap((event) => {
    const importance = ['death', 'succession', 'capture', 'execution', 'occupation'].includes(event.eventType) ? 2
      : ['appointment', 'visit', 'gift', 'recruitment', 'aid', 'proposal', 'treaty', 'break-treaty', 'marriage', 'adoption'].includes(event.eventType) ? 1
        : 0;
    return state.persons.flatMap((observer) => {
      if (observer.status !== 'alive') return [];
      const canSeeEventCity = event.cityId !== null && (observer.cityId === event.cityId
        || getObserverVisibleCityIds(visibilityState, observer.factionId, observer.factionId === null ? observer.id : null).has(event.cityId));
      if (event.source !== 'public' && observer.id !== event.actorPersonId && observer.id !== event.targetPersonId
        && !canSeeEventCity) return [];
      const source: Liubiao196PersonMemory['source'] = event.source === 'public' ? 'public'
        : observer.id === event.actorPersonId || observer.id === event.targetPersonId || observer.cityId === event.cityId ? 'witnessed' : 'visible';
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
      factionId: partner.factionId, cityId: partner.cityId, office: 'none' as const, captive: null,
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
      status: 'alive' as const, deathDate: null, successorId: null, politicalBlocId: null,
      personality: null, specialty: null, traitSource: null, experience: 0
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

// 顾问建议时效归因（只读输出派生）：只按建议依赖观测的最旧日期派生 observedDate/risk，
// 不改候选、命令、资格或任何玩法结果。依赖城市按建议命令涉及的城市与执行人物驻地确定
// （docs/rules/06_npc.md §8:110、§8.1:120，规格 FR-4 / U1）。
type AdviserObservationAttribution = Readonly<{
  observedDate: Liubiao196Date;
  risk: 'low' | 'medium' | 'high';
  overdueNote: string;
  factMissing: boolean;
  traceable: boolean;
}>;

function getAdviserObservationAttribution(
  state: Liubiao196State,
  factionId: string,
  visibleCityIds: ReadonlySet<string>,
  selected: Readonly<{ command: Liubiao196Command }>
): AdviserObservationAttribution {
  const dependencyCityIds = new Set<string>();
  const command = selected.command;
  if (command.type === 'recruit' || command.type === 'appoint') {
    dependencyCityIds.add(command.cityId);
  } else if (command.type === 'launch-campaign' || command.type === 'move-garrison') {
    dependencyCityIds.add(command.fromCityId);
    dependencyCityIds.add(command.targetCityId);
    const officerId = command.type === 'launch-campaign' ? command.commanderId : command.officerId;
    const officer = state.persons.find((person) => person.id === officerId);
    if (officer) dependencyCityIds.add(officer.cityId);
  } else if (command.type === 'propose-diplomacy') {
    for (const city of state.cities) {
      if (city.ownerFactionId === command.toFactionId && visibleCityIds.has(city.id)) dependencyCityIds.add(city.id);
    }
  }
  const ownedCityIds = new Set(state.cities.filter((city) => city.ownerFactionId === factionId).map((city) => city.id));
  let oldest: Liubiao196IntelligenceReport | null = null;
  let factMissing = false;
  for (const cityId of dependencyCityIds) {
    if (!visibleCityIds.has(cityId)) continue;
    const report = state.intelligenceReports.find((item) =>
      item.observerFactionId === factionId && item.observerPersonId === null && item.cityId === cityId);
    if (!report) {
      // 等价当前信息：己方城市为自身数据（0 日）；非己方城市缺观测则关键事实未知。
      if (!ownedCityIds.has(cityId)) factMissing = true;
      continue;
    }
    if (oldest === null || dateOrdinal(report.observedDate) < dateOrdinal(oldest.observedDate)) oldest = report;
  }
  if (oldest === null) {
    // 无可追溯观测：自身数据视为当日 0 日；否则日期由调用方兜底并标示情报不足（U2/U3）。
    if (!factMissing) return { observedDate: state.date, risk: 'low', overdueNote: '', factMissing: false, traceable: true };
    return { observedDate: state.date, risk: 'high', overdueNote: '', factMissing: true, traceable: false };
  }
  const oldestReport: Liubiao196IntelligenceReport = oldest;
  const age = dateOrdinal(state.date) - dateOrdinal(oldestReport.observedDate);
  const risk = age <= 30 ? 'low' : age <= 90 ? 'medium' : 'high';
  const cityName = state.cities.find((city) => city.id === oldestReport.cityId)?.name ?? oldestReport.cityId;
  const observed = oldestReport.observedDate;
  const overdueNote = age > 30
    ? `（过期依据：${cityName}，观测于 ${observed.year}-${String(observed.month).padStart(2, '0')}-${String(observed.day).padStart(2, '0')}，距当日 ${age} 日）`
    : '';
  return { observedDate: observed, risk, overdueNote, factMissing, traceable: true };
}

export function getLiubiao196AdviserRecommendations(state: Liubiao196State, factionId: string): Liubiao196AdviserRecommendation[] {
  if (factionId !== state.playerFactionId || faction(state, factionId).rulerPersonId === null) return [];
  const domainByOffice: Partial<Record<Liubiao196Office, 'governance' | 'military' | 'diplomacy'>> = {
    administrator: 'governance', strategist: 'military', 'chief-of-staff': 'diplomacy',
    'principal-clerk': 'governance', 'regional-inspector': 'governance', 'regional-clerk': 'governance',
    'staff-officer': 'military', general: 'military'
  };
  // U3 最小 guard：被俘者不进入顾问候选（全面消费者改造 Out-of-Scope）。
  const eligibleAdvisers = state.persons.filter((item): item is Liubiao196Person & Readonly<{ office: Exclude<Liubiao196Office, 'none'> }> =>
    item.factionId === factionId && item.office !== 'none' && item.captive === null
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
    let candidateInformationMissing = false;
    // U3 最小 guard：太守/朝职任命候选中排除被俘者。
    const availablePersons = state.persons.filter((item) => item.factionId === factionId && item.status === 'alive'
      && item.captive === null
      && item.id !== faction(state, factionId).rulerPersonId && getLiubiao196PersonAge(item, state.date) >= 16
      && item.health !== 'severe' && item.office === 'none' && !isPersonInTransit(state, item.id));

    if (domain === 'governance') {
      const owner = faction(state, factionId);
      const ownedCities = state.cities.filter((item) => item.ownerFactionId === factionId && visibleCityIds.has(item.id))
        .sort((first, second) => first.id.localeCompare(second.id));
      for (const target of ownedCities) {
        const officer = getLiubiao196CityActionPersons(state, factionId, target.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => first.id.localeCompare(second.id))[0];
        const developmentOfficer = getLiubiao196DevelopmentOfficers(state, factionId, target.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => first.id.localeCompare(second.id))[0];
        if (!officer) continue;
        const capacity = Math.floor(target.population * (liubiao196MaxMobilizedPopulationPercent - target.mobilizedPopulationPercent) / 100 + 1e-8);
        const recruits = Math.min(100, capacity, owner.resources.gold, owner.resources.food);
        if (recruits > 0) candidates.push({
          actionId: 'A-ECO-001', targetId: target.id,
          command: { type: 'recruit', factionId, cityId: target.id, infantry: recruits, cavalry: 0, officerId: officer.id },
          rationale: `己方城市${target.name}仍有动员容量，且库存足以完成该征募。`
        });
        const commerce = domesticDevelopmentParams.commerce;
        if (developmentOfficer && target.land < commerce.maxLevel && getLiubiao196DevelopmentCooldownRemaining(state, target, 'commerce') === 0
          && owner.resources.gold >= commerce.baseCostGold + commerce.costPerLevelGold * target.land) {
          candidates.push({
            actionId: 'A-ECO-003', targetId: target.id,
            command: { type: 'develop-commerce', factionId, cityId: target.id, officerId: developmentOfficer.id },
            rationale: `${target.name}商业未达上限、冷却已结束且库存足以支付发展费用。`
          });
        }
        if (developmentOfficer && target.fort < domesticDevelopmentParams.fortification.maxFort
          && getLiubiao196FortifyCooldownRemaining(state, target) === 0
          && owner.resources.gold >= domesticDevelopmentParams.fortification.costGold && owner.resources.food >= domesticDevelopmentParams.fortification.costFood) {
          candidates.push({
            actionId: 'A-ECO-004', targetId: target.id,
            command: { type: 'fortify-city', factionId, cityId: target.id, officerId: developmentOfficer.id },
            rationale: `${target.name}城防未达上限、冷却已结束且库存足以支付筑城费用。`
          });
        }
        const civicOfficers = getLiubiao196CivicActionOfficers(state, factionId, target.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => first.id.localeCompare(second.id));
        const civicOfficer = civicOfficers[0];
        if (civicOfficer && getLiubiao196CityPublicOrder(target, isJingzhouTensionActive(state)) < 70
          && getLiubiao196PacifyCooldownRemaining(state, target) === 0
          && target.welfare < liubiao196CivicParams.maxWelfare) {
          const preview = getLiubiao196CivicActionPreview(target, 'pacify-city', isJingzhouTensionActive(state));
          if (owner.resources.gold >= preview.resourceAmount && owner.resources.food >= preview.foodAmount) {
            candidates.push({
              actionId: 'A-ECO-005', targetId: target.id,
              command: { type: 'pacify-city', factionId, cityId: target.id, officerId: civicOfficer.id },
              rationale: `${target.name}治安低于安民阈值、民生未达上限，且安民预览允许并可负担其费用。`
            });
          }
        }
        const levyOfficer = civicOfficers.find((item) => item.id === owner.rulerPersonId || item.office === 'administrator');
        if (levyOfficer && getLiubiao196LevyCooldownRemaining(state, target) === 0
          && target.welfare > liubiao196CivicParams.minWelfare) {
          candidates.push({
            actionId: 'A-ECO-007', targetId: target.id,
            command: { type: 'levy-tax', factionId, cityId: target.id, officerId: levyOfficer.id },
            rationale: `${target.name}民生高于征税下限、征税冷却已结束且执行者符合资格。`
          });
        }
      }
      for (const target of ownedCities.filter((item) =>
        !state.persons.some((official) => official.factionId === factionId && official.status === 'alive'
          && official.office === 'administrator' && official.cityId === item.id))) {
        const governor = availablePersons.filter((item) => item.cityId === target.id)
          .sort((first, second) => second.politics - first.politics || first.id.localeCompare(second.id))[0];
        if (governor) candidates.push({
          actionId: 'A-GOV-001', targetId: target.id,
          command: { type: 'appoint', factionId, personId: governor.id, cityId: target.id, office: 'administrator' },
          rationale: `${target.name}尚无在任太守；${governor.name}是该城符合任职条件的最高政治候选人。`
        });
      }
      const vacantOffices: readonly Exclude<Liubiao196Office, 'none' | 'administrator'>[] = [
        'strategist', 'chief-of-staff', 'principal-clerk', 'regional-inspector', 'regional-clerk', 'staff-officer', 'general'
      ];
      for (const office of vacantOffices) {
        if (state.persons.some((item) => item.factionId === factionId && item.status === 'alive' && item.office === office)) continue;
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
        && item.captive === null && getLiubiao196PersonAge(item, state.date) >= 16
        && item.health !== 'severe' && !isPersonInTransit(state, item.id))
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      for (const source of state.cities.filter((item) => item.ownerFactionId === factionId
        && visibleCityIds.has(item.id) && liubiao196TroopsTotal(item.movableGarrison) > 0)
        .sort((first, second) => first.id.localeCompare(second.id))) {
        const commander = getLiubiao196CityActionPersons(state, factionId, source.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id))[0];
        if (!commander) continue;
        const targets = liubiao196Roads.flatMap(([first, second]) => {
          const targetId = first === source.id ? second : second === source.id ? first : null;
          if (!targetId || !visibleCityIds.has(targetId) || ownedCityIds.has(targetId)) return [];
          const target = state.cities.find((item) => item.id === targetId)!;
          const targetReport = state.intelligenceReports.find((report) =>
            report.observerFactionId === factionId && report.observerPersonId === null && report.cityId === target.id);
          const targetFaction = targetReport && state.factions.find((item) => item.name === targetReport.ownerFactionName);
          if (!targetReport || !targetFaction) {
            candidateInformationMissing = true;
            return [];
          }
          if (targetFaction.id === factionId || hasNonAggressionAgreement(state, factionId, targetFaction.id)
            || hasActiveTruce(state, factionId, targetFaction.id)
            || hasActiveGiftProtection(state, factionId, targetFaction.id)
            || state.campaigns.some((campaign) => campaign.factionId === factionId && campaign.targetCityId === target.id)) return [];
          // 情报不含敌方训练度；按规则上限计算保守防御，不读取敌城当前隐藏训练状态。
          const knownDefense = targetReport.fixedGarrison
            + Math.floor(targetReport.movableGarrison
              * (1 + (liubiao196TrainingParams.max - liubiao196TrainingParams.base) / liubiao196TrainingParams.divisor))
            + Math.floor(targetReport.fixedGarrison * targetReport.fort / 100);
          const troops = minimumWinningTroops(knownDefense, commander, source.training);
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
      for (const source of state.cities.filter((item) => item.ownerFactionId === factionId
        && visibleCityIds.has(item.id) && liubiao196TroopsTotal(item.movableGarrison) > 0)
        .sort((first, second) => first.id.localeCompare(second.id))) {
        const officer = getLiubiao196CityActionPersons(state, factionId, source.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => first.id.localeCompare(second.id))[0];
        if (!officer) continue;
        for (const target of state.cities.filter((item) => item.ownerFactionId === factionId && visibleCityIds.has(item.id))
          .sort((first, second) => first.id.localeCompare(second.id))) {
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
      for (const campaign of state.campaigns.filter((item) => item.factionId === factionId)
        .sort((first, second) => first.id.localeCompare(second.id))) {
        const origin = state.cities.find((item) => item.id === campaign.fromCityId);
        const target = state.cities.find((item) => item.id === campaign.targetCityId);
        if (origin?.ownerFactionId === factionId && target) {
          candidates.push({
            actionId: 'A-MIL-003', targetId: campaign.targetCityId,
            command: { type: 'recall-campaign', factionId, campaignId: campaign.id },
            rationale: `出征${target.name}的军队仍在途，且${origin.name}仍属本势力，可召回该军。`
          });
        }
      }
      for (const target of state.cities.filter((item) => item.ownerFactionId === factionId && visibleCityIds.has(item.id))
        .sort((first, second) => first.id.localeCompare(second.id))) {
        const officer = getLiubiao196TrainTroopsOfficers(state, factionId, target.id)
          .filter((item) => item.captive === null)
          .sort((first, second) => first.id.localeCompare(second.id))[0];
        if (officer && target.fixedGarrison + liubiao196TroopsTotal(target.movableGarrison) > 0
          && target.training < liubiao196TrainingParams.max
          && getLiubiao196TrainingCooldownRemaining(state, target) === 0
          && faction(state, factionId).resources.gold >= liubiao196TrainingParams.costGold
          && faction(state, factionId).resources.food >= liubiao196TrainingParams.costFood) {
          candidates.push({
            actionId: 'A-MIL-006', targetId: target.id,
            command: { type: 'train-troops', factionId, cityId: target.id, officerId: officer.id },
            rationale: `${target.name}守军非空、训练未达上限且冷却结束，库存足以支付训练费用。`
          });
        }
      }
    }

    if (domain === 'diplomacy') {
      const visibleFactionIdSet = new Set<string>();
      const visibleReports = state.intelligenceReports.filter((report) =>
        report.observerFactionId === factionId && report.observerPersonId === null && visibleCityIds.has(report.cityId));
      for (const cityId of visibleCityIds) {
        if (ownedCityIds.has(cityId)) continue;
        const report = visibleReports.find((item) => item.cityId === cityId);
        const knownFaction = report && state.factions.find((item) => item.name === report.ownerFactionName);
        if (!knownFaction) {
          candidateInformationMissing = true;
          continue;
        }
        if (knownFaction.id !== factionId) visibleFactionIdSet.add(knownFaction.id);
      }
      const visibleFactionIds = [...visibleFactionIdSet].sort((a, b) => a.localeCompare(b));
      const ownFaction = faction(state, factionId);
      for (const proposal of state.proposals.filter((item) => item.status === 'pending' && item.fromFactionId === factionId)
        .sort((first, second) => first.id.localeCompare(second.id))) {
        candidates.push({
          actionId: 'A-DIP-002', targetId: proposal.id,
          command: { type: 'withdraw-diplomacy', proposalId: proposal.id },
          rationale: `己方提议仍待回应，可撤回提议 ${proposal.id}。`
        });
      }
      for (const targetFactionId of visibleFactionIds) {
        const targetFaction = faction(state, targetFactionId);
        if (ownFaction.rulerPersonId === null || targetFaction.rulerPersonId === null) continue;
        const proposalKind = (['alliance', 'marriage', 'peace'] as const).find((kind) => {
          const preview = getLiubiao196ProposalPreview(state, targetFactionId, kind);
          return preview.available;
        });
        if (proposalKind) candidates.push({
          actionId: 'A-DIP-001', targetId: targetFactionId,
          command: { type: 'propose-diplomacy', fromFactionId: factionId, toFactionId: targetFactionId, action: proposalKind },
          rationale: `${targetFactionId}通过当前可见城市确认；提议预览允许该动作。关系顺序 alliance → marriage → peace 为既有实现顺序，[状态: 推断]。`
        });
        const proposalActions = [
          ['A-DIP-004', 'truce'],
          ['A-DIP-005', 'submission'],
          ['A-DIP-006', 'aid']
        ] as const;
        for (const [actionId, action] of proposalActions) {
          if (action === 'submission') {
            const knownTargetCityCount = visibleReports.filter((item) => item.ownerFactionName === targetFaction.name).length;
            if (knownTargetCityCount > 1) continue;
            const allCitiesReported = visibleCityIds.size === state.cities.length
              && state.cities.every((item) => visibleReports.some((report) => report.cityId === item.id));
            if (!allCitiesReported) {
              candidateInformationMissing = true;
              continue;
            }
          }
          const preview = getLiubiao196ProposalPreview(state, targetFactionId, action);
          if (!preview.available) continue;
          candidates.push({
            actionId, targetId: targetFactionId,
            command: { type: 'propose-diplomacy', fromFactionId: factionId, toFactionId: targetFactionId, action },
            rationale: `${targetFactionId}通过当前可见城市确认；提议预览允许${action}，其冷却、冻结与停战限制已核对。`
          });
        }
        const giftPreview = getLiubiao196InstantDiplomacyPreview(state, 'gift', targetFactionId);
        if (giftPreview.available) candidates.push({
          actionId: 'A-DIP-003', targetId: targetFactionId,
          command: { type: 'gift-diplomacy', fromFactionId: factionId, toFactionId: targetFactionId },
          rationale: `${targetFactionId}通过当前可见城市确认；赠礼预览允许该动作，冷却及资源要求已核对。`
        });
        const breakPreview = getLiubiao196InstantDiplomacyPreview(state, 'break-treaty', targetFactionId);
        if (breakPreview.available) candidates.push({
          actionId: 'A-DIP-007', targetId: targetFactionId,
          command: { type: 'break-treaty', fromFactionId: factionId, toFactionId: targetFactionId },
          rationale: `${targetFactionId}通过当前可见城市确认；断交预览允许该动作，现存条约及冷却要求已核对。`
        });
      }
    }

    candidates.sort((first, second) => first.actionId.localeCompare(second.actionId) || first.targetId.localeCompare(second.targetId));
    const selected = candidates[0];
    const insufficientInformation = candidateInformationMissing
      || !selected && domain !== 'governance' && visibleCityIds.size < state.cities.length;
    const attribution = selected ? getAdviserObservationAttribution(state, factionId, visibleCityIds, selected) : null;
    const baseRationale = selected?.rationale ?? (insufficientInformation ? '情报不足：当前可见范围内没有已验证的合法行动，未观测城市可能改变判断。' : '无可执行建议。');
    let observedDate: Liubiao196Date;
    let risk: 'low' | 'medium' | 'high';
    let rationale: string;
    if (!selected || !attribution) {
      // 无建议：沿用 insufficientInformation 语义；无可追溯观测，日期为兜底（U2/U3）。
      observedDate = state.date;
      risk = insufficientInformation ? 'high' : 'low';
      rationale = `${baseRationale}（无可追溯观测，日期为兜底）`;
    } else if (!attribution.traceable) {
      // 关键事实未知且无任何可追溯观测：日期兜底并标示情报不足，不冒充观测来源（U2/U3）。
      observedDate = state.date;
      risk = 'high';
      rationale = `${baseRationale}（情报不足：无可追溯观测，日期为兜底）`;
    } else {
      // 有可追溯观测：observedDate 取最旧观测；过期/情报不足只增补依据文案，不改候选与命令（FR-4/FR-6）。
      observedDate = attribution.observedDate;
      risk = attribution.factMissing ? 'high' : attribution.risk;
      rationale = baseRationale + attribution.overdueNote
        + (attribution.factMissing ? '（情报不足：部分依赖城市无可追溯观测）' : '')
        + (candidateInformationMissing ? '（情报不足：目标城市数量未完全可见，未建议劝降）' : '');
    }
    return {
      adviserPersonId: adviser.id, office: adviser.office, actionId: selected?.actionId ?? null,
      command: selected?.command ?? null, rationale, observedDate, risk
    };
  });
}

function resolvePersonDeaths(state: Liubiao196State): Liubiao196State {
  const deaths = state.persons.filter((item) => item.status === 'alive' && item.deathDate && dateOrdinal(item.deathDate) <= dateOrdinal(state.date));
  if (deaths.length === 0) return state;
  let next = state;
  for (const deceased of deaths) {
    const formerFaction = next.factions.find((item) => item.id === deceased.factionId);
    // U3 最小 guard：被俘者不进入指定继承人/继承候选；U7：被俘君主本人保持引用、不触发继承。
    const eligibleHeir = (candidate: Liubiao196Person | undefined) => candidate !== undefined
      && candidate.id !== deceased.id && candidate.factionId === deceased.factionId && candidate.status === 'alive'
      && candidate.captive === null
      && getLiubiao196PersonAge(candidate, next.date) >= 16 && candidate.health !== 'severe';
    const designatedHeir = next.persons.find((item) => item.id === formerFaction?.designatedHeirPersonId);
    const biologicalChildren = next.persons.filter((item) => (item.fatherId === deceased.id || item.motherId === deceased.id) && eligibleHeir(item));
    const oldestChild = (lineage: Liubiao196Person['lineage']) => biologicalChildren.filter((item) => item.lineage === lineage)
      .sort((first, second) => first.birthYear - second.birthYear || first.id.localeCompare(second.id))[0];
    const oldestAdopted = next.persons.filter((item) => item.adoptiveParentId === deceased.id && eligibleHeir(item))
      .sort((first, second) => (first.adoptionDate ? dateOrdinal(first.adoptionDate) : 0) - (second.adoptionDate ? dateOrdinal(second.adoptionDate) : 0) || first.id.localeCompare(second.id))[0];
    const fallbackHeir = next.persons.filter((item) => item.id !== deceased.id && item.factionId === deceased.factionId
      && item.status === 'alive' && item.captive === null && getLiubiao196PersonAge(item, next.date) >= 16 && item.health !== 'severe')
      .sort((first, second) => (second.politics + second.charisma) - (first.politics + first.charisma) || first.id.localeCompare(second.id))[0];
    const successorPerson = eligibleHeir(designatedHeir) ? designatedHeir
      : oldestChild('legitimate') ?? oldestAdopted ?? oldestChild('concubine') ?? fallbackHeir;
    const succeedsToRuler = formerFaction?.rulerPersonId === deceased.id;
    const designatedSuccession = successorPerson?.id === formerFaction?.designatedHeirPersonId;
    const remainingPersons = next.persons.map((item) => {
      // FR-13 / U8：死亡时同时清除被俘状态，不留「已故仍被俘」的非法状态；不改继承/接替/家庭收尾。
      if (item.id === deceased.id) return { ...item, status: 'deceased' as const, deathDate: item.deathDate ?? next.date, office: 'none' as const, captive: null };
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
    // Use event-time visibility, not the temporary rulerless state during death cleanup.
    const memoryState = recordPersonMemories({ ...next, persons: remainingPersons }, memoryEvents, next);
    const campaigns = next.campaigns.map((campaign) => campaign.commanderId === deceased.id && campaign.deputyId
      ? { ...campaign, commanderId: campaign.deputyId, deputyId: null }
      : campaign.deputyId === deceased.id ? { ...campaign, deputyId: null } : campaign);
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
      playerPersonId: succeedsToRuler && deceased.factionId === next.playerFactionId && successorPerson
        ? successorPerson.id : next.playerPersonId,
      rulerPersonId: succeedsToRuler ? successorPerson?.id ?? null : next.rulerPersonId,
      designatedHeirPersonId: succeedsToRuler || next.designatedHeirPersonId === deceased.id ? null : next.designatedHeirPersonId,
      log: [...next.log, title]
    };
  }
  return next;
}

// 21.08/21.10 §9：劝降接受后的原子并入。列举字段逐字段不变；developmentFocus 按数据契约易主语义重置 null
// （D6），cityWorks/civicWorks 随城保留。目标 ID 不再出现在任何活动引用中（D7）：城市、资源、人物、条约、
// 在途、情报、道路谍报、提议及历史战报Notification 全在同一转换中清理。
// D10（Orchestrator 修订后裁定）：05:88「停战不解除、继续递减」以双方均存续为前提；目标势力消亡且 ID 不复用时，
// 涉及其 ID 的 truces 必须随永久条约一并移除，否则 v26 整档校验的 factionIds.has 会因悬挂引用整档拒绝；
// 仅涉及第三方、双方仍存续的停战不受影响，继续按 21.09 第 1 步递减。
function mergeSubmissionState(
  state: Liubiao196State, senderId: string, targetId: string
): Liubiao196State {
  const target = faction(state, targetId);
  const targetCities = new Set(state.cities.filter((item) => item.ownerFactionId === targetId).map((item) => item.id));
  const persons = state.persons.map((item) => {
    if (item.factionId !== targetId) return item;
    // 被俘人物不并入：按 04_military.md §5.3「原势力无城 → 转浪人留俘获城」，其余属性/健康/关系不变。
    if (item.captive !== null) return { ...item, captive: null, factionId: null, office: 'none' as const };
    // 原君主与全员一样成为发起方武将（官职无）；不动 rulerPersonId/designatedHeirPersonId，不触发继承。
    return { ...item, factionId: senderId, loyalty: liubiao196DiplomacyParams.mergedPersonLoyalty, office: 'none' as const };
  });
  const targetWars = state.wars.filter((item) => item.attackerFactionId === targetId || item.defenderFactionId === targetId);
  const targetWarIds = new Set(targetWars.map((item) => item.id));
  const targetSiegeIds = new Set(state.sieges
    .filter((item) => item.factionId === targetId || item.defenderFactionId === targetId)
    .map((item) => item.id));
  const merged: Liubiao196State = {
    ...state,
    retiredFactionIds: state.retiredFactionIds.includes(targetId)
      ? state.retiredFactionIds : [...state.retiredFactionIds, targetId],
    cities: state.cities.map((item) => targetCities.has(item.id)
      ? { ...item, ownerFactionId: senderId, developmentFocus: null } : item),
    factions: state.factions.filter((item) => item.id !== targetId).map((item) => item.id === senderId
      ? { ...item, resources: { gold: item.resources.gold + target.resources.gold, food: item.resources.food + target.resources.food } }
      : item),
    factionMeasures: state.factionMeasures.filter((item) => item.factionId !== targetId),
    persons,
    // 永久条约全解除；停战按 05_diplomacy.md §9 保留并继续递减，允许对端解析到墓碑。
    treaties: state.treaties.filter((item) => item.fromFactionId !== targetId && item.toFactionId !== targetId),
    campaigns: state.campaigns.filter((item) => item.factionId !== targetId),
    sieges: state.sieges.filter((item) => item.factionId !== targetId && item.defenderFactionId !== targetId),
    pendingSiegeDecisions: state.pendingSiegeDecisions.filter((item) => !targetSiegeIds.has(item.siegeId)),
    // 外交提议转终态只读保留；冷却保持不变（仅这两类与停战可引用退役 ID）。
    proposals: state.proposals.map((item) => item.fromFactionId === targetId || item.toFactionId === targetId
      ? item.status === 'pending' ? { ...item, status: 'withdrawn' as const } : item
      : item),
    armies: state.armies.filter((item) => item.factionId !== targetId),
    transfers: state.transfers.filter((item) => item.factionId !== targetId),
    personTransfers: state.personTransfers.filter((item) => item.factionId !== targetId),
    scoutedRoads: state.scoutedRoads.filter((item) => item.observerFactionId !== targetId && item.scoutedFactionId !== targetId),
    // 复用 refreshLiubiao196Intelligence 的清理语义（:4201-:4211）：观察者势力已消亡即删其报告；
    // 其他观察者的 ownerFactionName 是观测时字符串快照，不带活动 ID 引用，逐项保留。
    intelligenceReports: state.intelligenceReports.filter((item) => item.observerFactionId !== targetId),
    wars: state.wars.filter((item) => !targetWarIds.has(item.id)),
    peaceProposals: state.peaceProposals.filter((item) => !targetWarIds.has(item.warId)
      && item.fromFactionId !== targetId && item.toFactionId !== targetId),
    vassalRelations: state.vassalRelations.filter((item) => item.suzerainFactionId !== targetId && item.vassalFactionId !== targetId),
    independenceRequests: state.independenceRequests.filter((item) => item.vassalFactionId !== targetId && item.suzerainFactionId !== targetId),
    notifications: state.notifications.filter((item) => !item.battleReport
      || item.battleReport.attackerFactionId !== targetId && item.battleReport.defenderFactionId !== targetId)
  };
  // rules/10_identity.md §4：劝降成功时发起方势力君主名望 +30。
  const senderRulerId = faction(state, senderId).rulerPersonId;
  return adjustPersonReputations(merged, senderRulerId === null ? [] : [{ personId: senderRulerId, delta: 30 }]);
}

// 21.08/21.10 §10：借兵接受时的双向原子转账；比例/上限来自权威规则，不生成条约。
function settleAidTransfer(state: Liubiao196State, senderId: string, recipientId: string): Liubiao196State {
  const recipient = faction(state, recipientId);
  const params = liubiao196DiplomacyParams;
  const gold = Math.min(params.aidGoldCap, Math.floor(recipient.resources.gold * params.aidGoldRatePercent / 100));
  const food = Math.min(params.aidFoodCap, Math.floor(recipient.resources.food * params.aidFoodRatePercent / 100));
  return {
    ...state,
    factions: state.factions.map((item) => item.id === senderId
      ? { ...item, resources: { gold: item.resources.gold + gold, food: item.resources.food + food } }
      : item.id === recipientId
        ? { ...item, resources: { gold: item.resources.gold - gold, food: item.resources.food - food } }
        : item)
  };
}

// 21.08/21.10 FR-1：劝降条件 2（D8）共享的道路相邻判据与 launch-campaign 一致（liubiao196Roads 直接相连）。
function submissionForceCondition(state: Liubiao196State, senderId: string, targetCityId: string): boolean {
  const adjacentMovableTotal = state.cities
    .filter((item) => item.ownerFactionId === senderId
      && liubiao196Roads.some(([first, second]) => first === item.id && second === targetCityId
        || second === item.id && first === targetCityId))
    .reduce((total, item) => total + liubiao196TroopsTotal(item.movableGarrison), 0);
  return liubiao196CityDefense(city(state, targetCityId)) < Math.floor(adjacentMovableTotal / diplomacyParams.submissionForceDivisor);
}

function resolveNpcDiplomacy(state: Liubiao196State): Liubiao196State {
  let next = state;
  const pending = state.proposals.filter((proposal) => proposal.status === 'pending'
    && (proposal.fromFactionId === state.playerFactionId
      || proposal.fromFactionId !== state.playerFactionId && proposal.toFactionId !== state.playerFactionId)
    && proposal.daysRemaining <= diplomacyParams.proposalDays - diplomacyParams.responseDay);
  for (const proposal of pending) {
    // 前一条劝降并入可能已移除本提议的接受方；该提议跳过（随后按过期清理），不产生悬挂引用。
    const recipientRecord = next.factions.find((item) => item.id === proposal.toFactionId);
    if (!recipientRecord) continue;
    const recipient = recipientRecord;
    if (recipient.rulerPersonId === null || !next.persons.some((item) => item.id === recipient.rulerPersonId && item.status === 'alive')) continue;
    const sender = faction(next, proposal.fromFactionId);
    const campaignInvolvesBothFactions = next.campaigns.some((campaign) => {
      const defenderId = next.cities.find((item) => item.id === campaign.targetCityId)?.ownerFactionId;
      return campaign.factionId === proposal.fromFactionId && defenderId === recipient.id
        || campaign.factionId === recipient.id && defenderId === proposal.fromFactionId;
    });
    // D9：同类条约对 submission/aid 恒不成立（两类不生成条约），求和/结盟/联姻 MUST NOT 误判为同类。
    const isSubmission = proposal.action === 'submission';
    const isAid = proposal.action === 'aid';
    const hasEquivalentTreaty = !isSubmission && !isAid && next.treaties.some((treaty) => treaty.kind === proposal.action
      && ((treaty.fromFactionId === proposal.fromFactionId && treaty.toFactionId === recipient.id)
        || (treaty.fromFactionId === recipient.id && treaty.toFactionId === proposal.fromFactionId)));
    const noCommonRejection = !campaignInvolvesBothFactions && !hasEquivalentTreaty;
    // 21.09 FR-4/U7：停战无同类条约条件，接受方方针不影响判定；回应当步已有未到期停战时原子拒绝。
    const truceAlreadyActive = proposal.action === 'truce' && hasActiveTruce(next, proposal.fromFactionId, recipient.id);
    const senderRulerId = sender.rulerPersonId;
    const favorOfRecipientToSender = senderRulerId === null ? 0
      : getLiubiaoPersonRelation(next, recipient.rulerPersonId, senderRulerId).favor;
    // M-04 / rules/12_faction.md §2：声望只在接受判定中临时折算为 NPC 好感修正，不写回关系原值。
    const effectiveFavorOfRecipientToSender = favorOfRecipientToSender + getLiubiao196ReputationFavorBonus(next, sender.id);
    let accepted: boolean;
    if (isSubmission) {
      // 目标与任一第三方存在生效结盟 → 拒绝；与发起方的求和/联姻/停战不阻断。
      const alliedToThirdParty = next.treaties.some((treaty) => treaty.kind === 'alliance'
        && (treaty.fromFactionId === recipient.id && treaty.toFactionId !== sender.id
          || treaty.toFactionId === recipient.id && treaty.fromFactionId !== sender.id));
      const targetCities = next.cities.filter((item) => item.ownerFactionId === recipient.id);
      // 目标无城时条件 2 不适用（FR-1）；多城时保守只按好感，不凭单个城市误判。
      const forceCondition = targetCities.length === 1 && submissionForceCondition(next, sender.id, targetCities[0]!.id);
      accepted = noCommonRejection && !alliedToThirdParty
        && (effectiveFavorOfRecipientToSender >= liubiao196DiplomacyParams.submissionFavorThreshold || forceCondition);
    } else if (isAid) {
      accepted = noCommonRejection
        && effectiveFavorOfRecipientToSender >= liubiao196DiplomacyParams.aidFavorThreshold;
    } else {
      accepted = noCommonRejection && !truceAlreadyActive && (
        proposal.action === 'peace'
        || proposal.action === 'marriage'
        || proposal.action === 'truce'
        || (proposal.action === 'alliance' && recipient.doctrine !== 'badao')
      );
    }
    const status = accepted ? 'accepted' : 'rejected';
    const actionName = liubiao196DiplomacyActionLabel(proposal.action);
    const decision = accepted ? '接受' : '拒绝';
    // 永久条约仍仅三类；劝降/借兵与停战均不进入 treaties。
    const acceptedLegacyKind = accepted && (proposal.action === 'peace' || proposal.action === 'alliance' || proposal.action === 'marriage') ? proposal.action : null;
    let base = next;
    if (isSubmission && accepted) {
      base = mergeSubmissionState(next, sender.id, recipient.id);
    } else if (isAid && accepted) {
      base = settleAidTransfer(next, sender.id, recipient.id);
    } else if (isSubmission || isAid) {
      const delta = isSubmission ? liubiao196DiplomacyParams.submissionRejectFavorDelta : liubiao196DiplomacyParams.aidRejectFavorDelta;
      base = { ...next, personRelations: senderRulerId === null ? next.personRelations
        : adjustPersonRelation(next.personRelations, recipient.rulerPersonId, senderRulerId, delta, 0) };
    }
    const treaty: Liubiao196Treaty[] = acceptedLegacyKind !== null ? [{
      id: `treaty-${proposal.id}`, fromFactionId: proposal.fromFactionId, toFactionId: proposal.toFactionId,
      kind: acceptedLegacyKind, formedDate: next.date
    }] : [];
    const truce: Liubiao196Truce[] = accepted && proposal.action === 'truce' && !truceAlreadyActive
      ? [createTruce(next, proposal.fromFactionId, recipient.id)] : [];
    const truceLog = truce.length === 0 ? [] : [`${sender.name}与${recipient.name}停战生效，失效日为${truce[0]!.expiresDate.year}-${truce[0]!.expiresDate.month}-${truce[0]!.expiresDate.day}。`];
    // D2/D7：借兵与两类被拒均写冷却；劝降成功时目标势力已消亡，写入会留下悬挂引用且再发起无对象，
    // 故不写冷却（ID 不复用、目标不存在即 30 日限制空置）。成功/拒绝的其余后果在同一步完成。
    const cooldowns = isAid || isSubmission && !accepted
      ? upsertDiplomacyCooldown(base, sender.id, recipient.id, proposal.action)
      : base.diplomacyCooldowns;
    const resolved: Liubiao196State = {
      ...base,
      proposals: base.proposals.map((item) => item.id === proposal.id ? { ...item, status } : item),
      treaties: [...base.treaties, ...treaty],
      truces: [...base.truces, ...truce],
      diplomacyCooldowns: cooldowns,
      // 21.09 D1/U4/D4：一条回应通知承载判定与结果且 pause=true，并入/转账不追加第二条通知。
      notifications: [...base.notifications, {
        id: `diplomacy-response-${proposal.id}`, kind: 'diplomacy',
        title: `${recipient.name}${decision}了${sender.name}提出的${actionName}请求。`,
        pause: proposal.fromFactionId === state.playerFactionId || proposal.toFactionId === state.playerFactionId
      }],
      log: [...base.log, `${recipient.name}${decision}了${sender.name}提出的${actionName}请求。`, ...truceLog]
    };
    const memoryState = recordPersonMemory(resolved, {
      actorPersonId: sender.rulerPersonId,
      targetPersonId: recipient.rulerPersonId, cityId: null,
      eventType: accepted ? isAid ? 'aid' : 'treaty' : 'proposal'
    });
    const completed = { ...resolved, persons: memoryState.persons, personMemories: memoryState.personMemories };
    next = isSubmission && accepted
      ? settleLiubiao196Outcome(next, completed, completed.notifications)
      : completed;
    if (next.gameOutcome) break;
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
        // ① 先写城市归属与君主引用；persons 保持归属写入前状态，供 §5.2 撤离谓词使用。
        next = {
          ...next,
          cities: next.cities.map((item) => item.id === 'wancheng' ? { ...item, ownerFactionId: 'cao-cao', developmentFocus: null } : item),
          factions: next.factions.map((item) => item.id === 'zhang-xiu' ? { ...item, rulerPersonId: null } : item)
        };
        // ② U7：撤离对象与 G9 helper 同谓词，逐字段复用 §5.2 口径。
        const evacueeIds = new Set(next.persons
          .filter((person) => person.status === 'alive' && person.captive === null
            && person.cityId === 'wancheng' && person.factionId === 'zhang-xiu')
          .map((person) => person.id));
        next = evacuatePersons(next, next.persons, 'wancheng', 'zhang-xiu');
        // ③ 事件固定结果：其余张绣部众转入曹操；撤离者 MUST NOT 被改写（规则 §5.2 优先于内容固定结果）。
        next = {
          ...next,
          persons: next.persons.map((item) => item.factionId === 'zhang-xiu' && !evacueeIds.has(item.id)
            ? { ...item, factionId: 'cao-cao' }
            : item)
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
        // 事件固定结果：归属写入 + 黄祖死亡；黄祖本人由 helper 的 status==='alive' 过滤自然排除。
        next = {
          ...next,
          cities: next.cities.map((item) => item.id === 'jiangxia' ? { ...item, ownerFactionId: 'sun-quan', developmentFocus: null } : item),
          persons: next.persons.map((item) => item.id === 'huang-zu'
            ? { ...item, status: 'deceased', deathDate: eventDate, successorId: null, office: 'none' }
            : item),
          factions: next.factions.map((item) => item.id === 'huang-zu' ? { ...item, rulerPersonId: null } : item)
        };
        // §5.2 事件归属变化同一步撤离（黄祖余部），逐字段复用 G9 口径；不改战死/被俘、不新增通知。
        next = evacuatePersons(next, next.persons, 'jiangxia', 'huang-zu');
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
          && !hasNonAggressionAgreement(next, 'cao-cao', 'liu-biao')
          && !hasActiveTruce(next, 'cao-cao', 'liu-biao')
          && !hasActiveGiftProtection(next, 'cao-cao', 'liu-biao')) {
          next = applyLiubiao196CommandInternal(next, {
            type: 'launch-campaign', factionId: 'cao-cao', fromCityId: source.id, targetCityId: target.id,
            commanderId: commander.id, deputyId: officers[1]?.id ?? commander.id,
            ...composeWithinStock(source, troops), food
          }, { playerGuard: false });
          triggered = true;
        }
      }
      if (triggered) result = '曹操由宛城向襄阳发动南下攻势，战事按常规战斗规则推进。';
    }

    next = {
      ...next,
      historicalEvents: next.historicalEvents.map((item) => item.id === definition.id
        ? { ...item, status: triggered ? 'triggered' : 'missed', checkedDate: eventDate }
        : item),
      log: [...next.log, triggered ? `历史事件：${result}` : `历史事件错过：${definition.title}的必要前提未满足，史实不再强行推进。`]
    };
    next = settleLiubiao196Outcome(state, next, next.notifications);
    if (next.gameOutcome) return next;
    if (definition.id !== 'cai-intervention-207' && triggered) {
      next = {
        ...next,
        notifications: [...next.notifications, { id: `event-${definition.id}`, kind: 'event', title: result, pause: definition.factionIds.includes(state.playerFactionId) }]
      };
    }
  }
  return next;
}

function randomEventCityMatches(state: Liubiao196State, target: Liubiao196City, condition: string | undefined) {
  // FR-4/U7：玩家势力按身份即时派生；浪人时在 cityOptions 过滤阶段已得到空集，不会调用到此处。
  const playerFaction = faction(state, getLiubiao196PlayerFactionId(state)!);
  switch (condition) {
    case 'low-food': return playerFaction.resources.food < 900;
    case 'high-food': return playerFaction.resources.food >= 2200;
    case 'low-order': return getLiubiao196CityPublicOrder(target, isJingzhouTensionActive(state)) < 90;
    case 'at-war': return state.campaigns.some((campaign) => campaign.fromCityId === target.id || campaign.targetCityId === target.id);
    case 'no-war': return state.campaigns.length === 0;
    case 'low-fort': return target.fort < 30;
    case 'garrison': return liubiao196TroopsTotal(target.movableGarrison) > 0;
    case 'revolt': {
      const threshold = getLiubiao196FactionMeasure(state, playerFaction.id).stability < liubiao196FactionMeasureParams.lowStabilityThreshold ? 80 : 70;
      return getLiubiao196CityPublicOrder(target, isJingzhouTensionActive(state)) < threshold && target.welfare < 30;
    }
    default: return true;
  }
}

function rollMonthlyRandomEvent(state: Liubiao196State): Liubiao196State {
  if (state.notifications.some((notification) => isLiubiao196BlockingNotification(state, notification))) return state;
  const [chance, afterChance] = randomInt(state.rngState, 100);
  if (chance >= 30) return { ...state, rngState: afterChance.state };
  const eligible = randomEventCatalog.flatMap((definition) => {
    if (definition.months && !definition.months.includes(state.date.month)) return [];
    const cityOptions = state.cities.filter((item) => item.ownerFactionId === getLiubiao196PlayerFactionId(state)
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
    next = {
      ...next,
      persons: next.persons.map((item) => item.id === personId ? { ...item, health: outcome.health } : item),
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
    factions: state.factions.map((item) => item.id === state.playerFactionId ? {
      ...item,
      resources: {
        gold: clamp(item.resources.gold + (effect.gold ?? 0)),
        food: clamp(item.resources.food + (effect.food ?? 0))
      }
    } : item),
    cities: state.cities.map((item) => item.id === target.id ? (() => {
      const nextMovable = soldiers > 0
        ? addTroops(item.movableGarrison, { infantry: soldiers, cavalry: 0, navy: 0 })
        : soldiers < 0 ? subtractProportionalLosses(item.movableGarrison, -soldiers) : item.movableGarrison;
      const withTroops = soldiers > 0
        ? addGarrison(item, { infantry: soldiers, cavalry: 0, navy: 0 })
        : { ...item, movableGarrison: nextMovable, garrisonShortage: scaleLiubiao196GarrisonShortage(item, nextMovable) };
      return {
        ...withTroops,
        population: clamp(item.population + (effect.population ?? 0)),
        fort: clamp(item.fort + (effect.fort ?? 0), 0, 100)
      };
    })() : item)
  };
}

function reinforceNpcCampaignTargets(state: Liubiao196State): Liubiao196State {
  let next = state;
  const incomingCampaigns = state.campaigns.filter((campaign) => campaign.remainingDays <= 0);
  for (const campaign of incomingCampaigns) {
    const target = city(next, campaign.targetCityId);
    const defenderId = target.ownerFactionId;
    if (defenderId === state.playerFactionId || defenderId === campaign.factionId) continue;
    if (faction(next, defenderId).rulerPersonId === null) continue;
    const attacker = person(next, campaign.commanderId);
    const attack = Math.floor(liubiao196AttackPower(campaign.infantry + campaign.cavalry + campaign.navy, attacker, campaign.trainingAtLaunch)
      * getLiubiao196ResearchMultiplier(next, campaign.factionId, 'military'));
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
    next = applyLiubiao196CommandInternal(next, {
      type: 'recruit', factionId: defenderId, cityId: target.id,
      infantry: recruits, cavalry: 0, officerId: officer.id
    }, { playerGuard: false });
    next = {
      ...next,
      log: [...next.log.slice(0, previousLogLength), `【${defender.name}】${target.name}临战征募步军${recruits}应对来袭。`]
    };
  }
  return next;
}

function estimatedDefenseForNpc(state: Liubiao196State, observerFactionId: string, targetCityId: string): number | null {
  const report = state.intelligenceReports.find((item) => item.observerFactionId === observerFactionId
    && item.observerPersonId === null && item.cityId === targetCityId
    && dateOrdinal(state.date) - dateOrdinal(item.observedDate) <= 30);
  if (!report) return null;
  return report.fixedGarrison + report.movableGarrison + Math.floor(report.fixedGarrison * report.fort / 100);
}

function npcCanAttackFaction(state: Liubiao196State, attackerFactionId: string, defenderFactionId: string): boolean {
  const commander = state.persons
    .filter((person) => person.factionId === attackerFactionId && person.status === 'alive' && getLiubiao196PersonAge(person, state.date) >= 16)
    .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id))[0];
  if (!commander) return false;
  return state.cities.some((source) => source.ownerFactionId === attackerFactionId
    && liubiao196TroopsTotal(source.movableGarrison) > 0
    && liubiao196Roads.some(([first, second]) => first === source.id && state.cities.some((target) => target.id === second && target.ownerFactionId === defenderFactionId)
      || second === source.id && state.cities.some((target) => target.id === first && target.ownerFactionId === defenderFactionId))
    && (() => {
      const target = state.cities.find((item) => item.ownerFactionId === defenderFactionId
        && liubiao196Roads.some(([first, second]) => first === source.id && second === item.id || second === source.id && first === item.id));
      if (!target) return false;
      const defense = estimatedDefenseForNpc(state, attackerFactionId, target.id);
      return defense !== null && minimumWinningTroops(defense, commander, source.training) <= liubiao196TroopsTotal(source.movableGarrison);
    })());
}

function npcProposedThisMonth(state: Liubiao196State, factionId: string): boolean {
  const monthStart = dateOrdinal(state.date);
  return state.proposals.some((item) => item.fromFactionId === factionId
    && dateOrdinal(item.createdDate) === monthStart)
    || state.peaceProposals.some((item) => item.fromFactionId === factionId
      && dateOrdinal(item.createdDate) === monthStart);
}

function runNpcInitiatedDiplomacy(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const sender of [...state.factions].sort((first, second) => first.id.localeCompare(second.id))) {
    if (sender.id === state.playerFactionId || sender.rulerPersonId === null || !next.cities.some((city) => city.ownerFactionId === sender.id)) continue;
    if (npcProposedThisMonth(next, sender.id)) continue;
    const neighbors = new Set<string>();
    for (const city of next.cities.filter((item) => item.ownerFactionId === sender.id)) {
      for (const [first, second] of liubiao196Roads) {
        const neighborId = first === city.id ? second : second === city.id ? first : null;
        if (!neighborId) continue;
        const neighbor = next.cities.find((item) => item.id === neighborId);
        if (neighbor && neighbor.ownerFactionId !== sender.id) neighbors.add(neighbor.ownerFactionId);
      }
    }
    let created = false;
    for (const targetFactionId of [...neighbors].sort()) {
      const recipient = next.factions.find((item) => item.id === targetFactionId);
      if (!recipient || recipient.rulerPersonId === null || hasActiveTruce(next, sender.id, targetFactionId)
        || hasNonAggressionAgreement(next, sender.id, targetFactionId) || hasActiveGiftProtection(next, sender.id, targetFactionId)) continue;
      const recentBattle = next.wars.some((war) => war.status === 'active' && war.lastBattleDate !== null
        && dateOrdinal(next.date) - dateOrdinal(war.lastBattleDate) <= 30
        && ((war.attackerFactionId === sender.id && war.defenderFactionId === targetFactionId)
          || (war.attackerFactionId === targetFactionId && war.defenderFactionId === sender.id)));
      const favor = getLiubiaoPersonRelation(next, sender.rulerPersonId!, recipient.rulerPersonId!).favor;
      const action = recentBattle ? 'truce'
        : sender.doctrine !== 'badao' && favor >= diplomacyParams.aidFavorThreshold ? 'alliance'
          : npcCanAttackFaction(next, targetFactionId, sender.id) ? 'peace' : null;
      if (!action) continue;
      if (next.proposals.some((item) => item.status === 'pending' && item.fromFactionId === sender.id
        && item.toFactionId === targetFactionId && item.action === action)) continue;
      const proposal: Liubiao196Proposal = {
        id: `proposal-npc-${sender.id}-${targetFactionId}-${dateOrdinal(next.date)}`,
        fromFactionId: sender.id, toFactionId: targetFactionId, action,
        daysRemaining: diplomacyParams.proposalDays, createdDate: { ...next.date },
        expiresDate: addDays(next.date, diplomacyParams.proposalDays), status: 'pending'
      };
      const toPlayer = targetFactionId === state.playerFactionId;
      next = {
        ...next,
        proposals: [...next.proposals, proposal],
        notifications: [...next.notifications, {
          id: `diplomacy-${proposal.id}`, kind: 'diplomacy', proposalId: proposal.id,
          title: `${sender.name}向${recipient.name}提出${liubiao196DiplomacyActionLabel(action)}请求。`,
          pause: toPlayer
        }],
        log: [...next.log, `${sender.name}向${recipient.name}发起${liubiao196DiplomacyActionLabel(action)}提议。`]
      };
      created = true;
      break;
    }
    if (created) continue;
  }
  return next;
}

function runNpcIndependenceRequests(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const relation of [...state.vassalRelations].sort((first, second) =>
    first.vassalFactionId.localeCompare(second.vassalFactionId))) {
    if (relation.vassalFactionId === state.playerFactionId) continue;
    const vassal = next.factions.find((item) => item.id === relation.vassalFactionId);
    const suzerain = next.factions.find((item) => item.id === relation.suzerainFactionId);
    if (!vassal || !suzerain || vassal.rulerPersonId === null) continue;
    const vassalCities = next.cities.filter((item) => item.ownerFactionId === vassal.id).length;
    const suzerainCities = next.cities.filter((item) => item.ownerFactionId === suzerain.id).length;
    if (vassalCities === 0 || suzerainCities === 0 || vassalCities < suzerainCities) continue;
    if (next.independenceRequests.some((request) => request.status === 'pending'
      && request.vassalFactionId === vassal.id && request.suzerainFactionId === suzerain.id)) continue;
    const request: Liubiao196IndependenceRequest = {
      id: `independence-${vassal.id}-${suzerain.id}-${dateOrdinal(next.date)}`,
      vassalFactionId: vassal.id, suzerainFactionId: suzerain.id,
      daysRemaining: diplomacyParams.proposalDays, createdDate: { ...next.date },
      expiresDate: addDays(next.date, diplomacyParams.proposalDays), status: 'pending'
    };
    const toPlayer = suzerain.id === state.playerFactionId;
    next = {
      ...next,
      independenceRequests: [...next.independenceRequests, request],
      notifications: [...next.notifications, {
        id: `independence-${request.id}`, kind: 'diplomacy', requestId: request.id,
        title: `${vassal.name}向${suzerain.name}提出独立请求。`, pause: toPlayer
      }],
      log: [...next.log, `${vassal.name}向${suzerain.name}提出独立请求。`]
    };
  }
  return next;
}

function resolvePeaceProposals(state: Liubiao196State): Liubiao196State {
  let next = state;
  const pending = state.peaceProposals.filter((proposal) => proposal.status === 'pending'
    && proposal.toFactionId !== state.playerFactionId
    && proposal.daysRemaining <= diplomacyParams.proposalDays - diplomacyParams.responseDay);
  for (const proposal of pending) {
    const loser = next.factions.find((item) => item.id === proposal.toFactionId);
    if (!loser) continue;
    const accepted = proposal.term.kind !== 'resources'
      || loser.resources.gold >= proposal.term.gold && loser.resources.food >= proposal.term.food;
    if (accepted) {
      next = fulfillPeaceTerm(next, proposal);
      continue;
    }
    next = {
      ...next,
      peaceProposals: next.peaceProposals.map((item) => item.id === proposal.id ? { ...item, status: 'rejected' as const } : item),
      log: [...next.log, `${loser.name}拒绝了和约${proposal.id}，战争状态保持。`]
    };
  }
  return next;
}

function resolveIndependenceRequests(state: Liubiao196State): Liubiao196State {
  let next = state;
  const pending = state.independenceRequests.filter((request) => request.status === 'pending'
    && request.suzerainFactionId !== state.playerFactionId
    && request.daysRemaining <= diplomacyParams.proposalDays - diplomacyParams.responseDay);
  for (const request of pending) {
    const vassal = next.factions.find((item) => item.id === request.vassalFactionId);
    const suzerain = next.factions.find((item) => item.id === request.suzerainFactionId);
    if (!vassal || !suzerain || vassal.rulerPersonId === null || suzerain.rulerPersonId === null) continue;
    const favor = getLiubiaoPersonRelation(next, suzerain.rulerPersonId, vassal.rulerPersonId).favor;
    const accepted = suzerain.doctrine !== 'badao' || favor >= diplomacyParams.submissionFavorThreshold;
    let resolved: Liubiao196State = {
      ...next,
      independenceRequests: next.independenceRequests.map((item) => item.id === request.id
        ? { ...item, status: accepted ? 'accepted' as const : 'rejected' as const } : item),
      vassalRelations: next.vassalRelations.filter((item) => !(item.suzerainFactionId === suzerain.id && item.vassalFactionId === vassal.id)),
      notifications: [...next.notifications, {
        id: `independence-response-${request.id}`, kind: 'diplomacy', requestId: request.id,
        title: `${suzerain.name}${accepted ? '承认' : '拒绝'}了${vassal.name}的独立请求。`, pause: false
      }],
      log: [...next.log, `${suzerain.name}${accepted ? '承认' : '拒绝'}了${vassal.name}的独立请求。`]
    };
    if (!accepted) {
      const capital = [...next.cities].filter((item) => item.ownerFactionId === suzerain.id)
        .sort((first, second) => first.id.localeCompare(second.id))[0];
      if (capital) resolved = recordWarOnLaunch(resolved, vassal.id, suzerain.id, capital.id, 'independence');
    }
    next = settleLiubiao196Outcome(next, resolved, resolved.notifications);
  }
  const expired = next.independenceRequests.filter((request) => request.status === 'pending' && request.daysRemaining <= 0);
  if (expired.length > 0) next = {
    ...next,
    independenceRequests: next.independenceRequests.map((request) => request.status === 'pending' && request.daysRemaining <= 0
      ? { ...request, daysRemaining: 0, status: 'expired' as const } : request),
    log: [...next.log, ...expired.map((request) => `独立请求${request.id}已过期。`)]
  };
  return next;
}

function recoverCampaignFatigue(state: Liubiao196State, activeOriginsAtDayStart: ReadonlySet<string>): Liubiao196State {
  const activeOrigins = new Set([
    ...activeOriginsAtDayStart,
    ...state.campaigns.map((campaign) => campaign.fromCityId),
    ...state.sieges.map((siege) => siege.fromCityId)
  ]);
  return {
    ...state,
    cities: state.cities.map((item) => {
      if (item.campaignFatigue === 0) {
        return item.campaignFatigueRecoveryProgress === 0 ? item
          : { ...item, campaignFatigueRecoveryProgress: 0 };
      }
      if (activeOrigins.has(item.id)) return item;
      const progress = item.campaignFatigueRecoveryProgress + 1;
      if (progress < campaignParameters.fatigueRecoveryIntervalDays) {
        return { ...item, campaignFatigueRecoveryProgress: progress };
      }
      return {
        ...item,
        campaignFatigue: Math.max(0, item.campaignFatigue - campaignParameters.fatigueRecoveryAmount),
        campaignFatigueRecoveryProgress: 0
      };
    })
  };
}

function runNpcBorderStaging(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const owner of [...state.factions].sort((first, second) => first.id.localeCompare(second.id))) {
    if (owner.id === state.playerFactionId || owner.rulerPersonId === null) continue;
    const owned = next.cities.filter((city) => city.ownerFactionId === owner.id);
    const borderTargets = owned.flatMap((border) => {
      const commander = next.persons
        .filter((person) => person.factionId === owner.id && person.status === 'alive' && person.cityId === border.id && getLiubiao196PersonAge(person, next.date) >= 16)
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id))[0];
      if (!commander) return [];
      return liubiao196Roads.flatMap(([first, second]) => {
        const targetId = first === border.id ? second : second === border.id ? first : null;
        if (!targetId) return [];
        const target = next.cities.find((item) => item.id === targetId);
        if (!target || target.ownerFactionId === owner.id || hasActiveTruce(next, owner.id, target.ownerFactionId)
          || hasNonAggressionAgreement(next, owner.id, target.ownerFactionId) || hasActiveGiftProtection(next, owner.id, target.ownerFactionId)) return [];
        const defense = estimatedDefenseForNpc(next, owner.id, target.id);
        if (defense === null) return [];
        const required = minimumWinningTroops(defense, commander, border.training);
        const shortage = required - liubiao196TroopsTotal(border.movableGarrison);
        return shortage > 0 ? [{ border, required, shortage }] : [];
      });
    }).sort((first, second) => first.border.id.localeCompare(second.border.id));
    for (const targetBorder of borderTargets) {
      const border = next.cities.find((item) => item.id === targetBorder.border.id)!;
      for (const source of owned.filter((item) => item.id !== border.id).sort((first, second) => first.id.localeCompare(second.id))) {
        const hostileNeighbor = liubiao196Roads.some(([first, second]) => {
          const neighborId = first === source.id ? second : second === source.id ? first : null;
          if (!neighborId) return false;
          const neighbor = next.cities.find((item) => item.id === neighborId);
          return neighbor && neighbor.ownerFactionId !== owner.id
            && !hasNonAggressionAgreement(next, owner.id, neighbor.ownerFactionId) && !hasActiveTruce(next, owner.id, neighbor.ownerFactionId);
        });
        if (hostileNeighbor) continue;
        const troops = liubiao196TroopsTotal(source.movableGarrison);
        if (troops <= 0) continue;
        const route = getLiubiao196FriendlyRoute(next, owner.id, source.id, border.id);
        if (!route) continue;
        const officer = getLiubiao196CityActionPersons(next, owner.id, source.id)[0];
        if (!officer) continue;
        const amount = Math.min(troops, targetBorder.shortage);
        const food = getLiubiao196TransferFoodRequirement(next, amount, route.days);
        if (faction(next, owner.id).resources.food < food) continue;
        next = applyLiubiao196CommandInternal(next, {
          type: 'move-garrison', factionId: owner.id, fromCityId: source.id, targetCityId: border.id,
          officerId: officer.id, infantry: amount, cavalry: 0, navy: 0, food
        }, { playerGuard: false });
        break;
      }
    }
  }
  return next;
}

function factionLiveCampaignCount(state: Liubiao196State, factionId: string): number {
  return state.campaigns.filter((campaign) => campaign.factionId === factionId).length
    + state.sieges.filter((siege) => siege.factionId === factionId).length;
}

function factionCampaignLimit(state: Liubiao196State, factionId: string): number {
  const ownedCityCount = state.cities.filter((item) => item.ownerFactionId === factionId).length;
  return campaignParameters.simultaneousBase
    + Math.floor(ownedCityCount / campaignParameters.citiesPerAdditionalCampaign);
}

function runMonthlyNpcStrategy(state: Liubiao196State): Liubiao196State {
  let next = runNpcBorderStaging(state);
  for (const currentFaction of next.factions) {
    if (currentFaction.id === state.playerFactionId || currentFaction.rulerPersonId === null) continue;
    const ownedCities = next.cities.filter((item) => item.ownerFactionId === currentFaction.id);
    // rules/10_identity.md §4：月初 NPC 战略步骤中，君主名望 +己方城市数，太守名望 +1。
    next = adjustPersonReputations(next, [
      { personId: currentFaction.rulerPersonId, delta: ownedCities.length },
      ...ownedCities.flatMap((city) => {
        const governor = next.persons.find((person) => person.factionId === currentFaction.id
          && person.cityId === city.id && person.status === 'alive' && person.office === 'administrator');
        return governor ? [{ personId: governor.id, delta: 1 }] : [];
      })
    ]);
    const officers = next.persons
      .filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && getLiubiao196PersonAge(item, next.date) >= 16
        && item.health !== 'severe' && !isPersonInTransit(next, item.id))
      .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
    if (officers.length === 0) continue;
    const recruitmentPriority = (target: Liubiao196City) => {
      const incomingEnemyCampaigns = next.campaigns.filter((campaign) =>
        campaign.targetCityId === target.id && campaign.factionId !== currentFaction.id && campaign.remainingDays > 0).length;
      const hostileNeighbors = liubiao196Roads.reduce((total, [first, second]) => {
        const neighborId = first === target.id ? second : second === target.id ? first : null;
        if (!neighborId) return total;
        const observedOwnerName = next.intelligenceReports.find((report) =>
          report.observerFactionId === currentFaction.id && report.cityId === neighborId)?.ownerFactionName;
        const neighborOwner = next.factions.find((item) => item.name === observedOwnerName)?.id;
        return neighborOwner && neighborOwner !== currentFaction.id && !hasNonAggressionAgreement(next, currentFaction.id, neighborOwner)
          && !hasActiveTruce(next, currentFaction.id, neighborOwner)
          && !hasActiveGiftProtection(next, currentFaction.id, neighborOwner)
          ? total + 1
          : total;
      }, 0);
      return { incomingEnemyCampaigns, hostileNeighbors };
    };
    const recruitmentTargets = [...ownedCities].sort((first, second) => {
      const firstPriority = recruitmentPriority(first);
      const secondPriority = recruitmentPriority(second);
      return secondPriority.incomingEnemyCampaigns - firstPriority.incomingEnemyCampaigns
        || secondPriority.hostileNeighbors - firstPriority.hostileNeighbors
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
      next = applyLiubiao196CommandInternal(next, {
        type: 'recruit', factionId: currentFaction.id, cityId: target.id,
        infantry: recruits, cavalry: 0, officerId: officer.id
      }, { playerGuard: false });
      next = {
        ...next,
        log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】${target.name}征募步军${recruits}。`]
      };
    }
    // NPC 月度训练与民生：征募之后、任命之前，共享 §2 城市顺序。
    for (const target of recruitmentTargets) {
      const current = city(next, target.id);
      const owner = faction(next, currentFaction.id);
      const trainingOfficer = getLiubiao196TrainTroopsOfficers(next, currentFaction.id, current.id)[0];
      const trainingConditionsMet = current.training < liubiao196TrainingParams.npcThreshold
        && current.fixedGarrison + liubiao196TroopsTotal(current.movableGarrison) > 0
        && owner.resources.gold >= liubiao196TrainingParams.costGold
        && owner.resources.food >= liubiao196TrainingParams.costFood
        && getLiubiao196TrainingCooldownRemaining(next, current) === 0
        && trainingOfficer !== undefined;
      if (trainingConditionsMet) {
        try {
          next = applyLiubiao196CommandInternal(next, {
            type: 'train-troops', factionId: currentFaction.id, cityId: current.id, officerId: trainingOfficer.id
          }, { playerGuard: false });
        } catch {
          // 训练尝试失败不回退到民生分支。
        }
        continue;
      }
      const civicCity = city(next, target.id);
      if (getLiubiao196CityPublicOrder(civicCity, isJingzhouTensionActive(next)) >= 70
        || civicCity.welfare >= liubiao196CivicParams.maxWelfare) continue;
      const civicOfficer = getLiubiao196CivicActionOfficers(next, currentFaction.id, civicCity.id)[0];
      try {
        next = applyLiubiao196CommandInternal(next, {
          type: 'pacify-city', factionId: currentFaction.id, cityId: civicCity.id,
          officerId: civicOfficer?.id ?? owner.rulerPersonId ?? ''
        }, { playerGuard: false });
      } catch {
        // 无共享资格的执行者或资源不足时，共享命令原子拒绝。
      }
    }
    for (const target of ownedCities) {
      if (next.persons.some((item) => item.factionId === currentFaction.id && item.cityId === target.id && item.office === 'administrator')) continue;
      const governor = next.persons.filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && item.captive === null && getLiubiao196PersonAge(item, next.date) >= 16
        && item.cityId === target.id && item.id !== faction(next, currentFaction.id).rulerPersonId && item.health !== 'severe' && item.office === 'none' && !isPersonInTransit(next, item.id))
        .sort((first, second) => second.politics - first.politics || first.id.localeCompare(second.id))[0];
      if (!governor) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196CommandInternal(next, { type: 'appoint', factionId: currentFaction.id, personId: governor.id, cityId: target.id, office: 'administrator' }, { playerGuard: false });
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
      const official = next.persons.filter((item) => item.factionId === currentFaction.id && item.status === 'alive' && item.captive === null
        && item.id !== faction(next, currentFaction.id).rulerPersonId && getLiubiao196PersonAge(item, next.date) >= 16
        && item.health !== 'severe' && item.office === 'none'
        && next.cities.some((candidateCity) => candidateCity.id === item.cityId && candidateCity.ownerFactionId === currentFaction.id)
        && !isPersonInTransit(next, item.id))
        .sort((first, second) => second[assignment.attribute] - first[assignment.attribute] || first.id.localeCompare(second.id))[0];
      if (!official) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196CommandInternal(next, {
        type: 'appoint', factionId: currentFaction.id, personId: official.id, cityId: official.cityId, office: assignment.office
      }, { playerGuard: false });
      next = { ...next, log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】任命${official.name}为${assignment.office}。`] };
    }
    for (const source of next.cities.filter((item) => item.ownerFactionId === currentFaction.id)) {
      if (factionLiveCampaignCount(next, currentFaction.id) >= factionCampaignLimit(next, currentFaction.id)) break;
      const troops = liubiao196TroopsTotal(source.movableGarrison);
      if (troops <= 0 || next.campaigns.some((campaign) => campaign.fromCityId === source.id)) continue;
      const localOfficers = getLiubiao196CityActionPersons(next, currentFaction.id, source.id)
        .sort((first, second) => second.leadership - first.leadership || first.id.localeCompare(second.id));
      const commander = localOfficers[0];
      if (!commander) continue;
      if (getLiubiao196CampaignDepartureMorale(source, commander) < campaignParameters.npcMinimumDepartureMorale) continue;
      const deputy = localOfficers[1] ?? commander;
      const target = liubiao196Roads.flatMap(([first, second, distance]) => {
        const targetId = first === source.id ? second : second === source.id ? first : null;
        if (!targetId) return [];
        const candidate = next.cities.find((item) => item.id === targetId)!;
        if (candidate.ownerFactionId === currentFaction.id || hasNonAggressionAgreement(next, currentFaction.id, candidate.ownerFactionId)
          || hasActiveTruce(next, currentFaction.id, candidate.ownerFactionId)
          || hasActiveGiftProtection(next, currentFaction.id, candidate.ownerFactionId)
          || next.campaigns.some((campaign) => campaign.targetCityId === candidate.id)
          || next.sieges.some((siege) => siege.targetCityId === candidate.id)) return [];
        const estimatedDefense = estimatedDefenseForNpc(next, currentFaction.id, candidate.id);
        if (estimatedDefense === null) return [];
        const attackTroops = minimumWinningTroops(estimatedDefense, commander, source.training);
        const allyUnderAttack = [next.campaigns, next.sieges.map((siege) => ({
          id: siege.campaignId, factionId: siege.factionId, fromCityId: siege.fromCityId,
          targetCityId: siege.targetCityId, commanderId: siege.commanderId, deputyId: siege.deputyId,
          infantry: siege.infantry, cavalry: siege.cavalry, navy: siege.navy, food: 0,
          remainingDays: 0, trainingAtLaunch: siege.trainingAtLaunch, morale: siege.morale,
          supplyStatus: siege.supplyStatus, launchDate: siege.startDate
        }))].flat().some((force) => force.factionId === candidate.ownerFactionId
          && next.cities.some((defended) => defended.id === force.targetCityId
            && defended.ownerFactionId !== candidate.ownerFactionId
            && areFactionsAllied(next, currentFaction.id, defended.ownerFactionId)));
        const leavesRequiredReserve = attackTroops * 100
          <= troops * (100 - campaignParameters.minimumOriginReservePercent);
        return attackTroops <= troops && leavesRequiredReserve
          ? [{ city: candidate, defense: estimatedDefense, distance, troops: attackTroops, allyUnderAttack }] : [];
      }).sort((first, second) => Number(second.allyUnderAttack) - Number(first.allyUnderAttack)
        || first.defense - second.defense || first.distance - second.distance || first.city.id.localeCompare(second.city.id))[0];
      const foodRequirement = target ? getLiubiao196CampaignFoodRequirement(next, source.id, target.city.id, target.troops) : 0;
      const foodSafetyRequirement = Math.ceil(foodRequirement
        * campaignParameters.factionFoodSafetyNumerator / campaignParameters.factionFoodSafetyDenominator);
      if (!target || faction(next, currentFaction.id).resources.food < foodSafetyRequirement) continue;
      const previousLogLength = next.log.length;
      next = applyLiubiao196CommandInternal(next, {
        type: 'launch-campaign', factionId: currentFaction.id, fromCityId: source.id, targetCityId: target.city.id,
        commanderId: commander.id, deputyId: deputy.id, ...composeWithinStock(source, target.troops), food: foodRequirement
      }, { playerGuard: false });
      next = {
        ...next,
        log: [...next.log.slice(0, previousLogLength), `【${currentFaction.name}】${commander.name}率${target.troops}人出征${target.city.name}。`]
      };
    }
  }
  return next;
}

function applyCityDevelopment(state: Liubiao196State, factionId: string, cityId: string, officerId: string, kind: 'commerce' | 'agriculture'): Liubiao196State {
  const owner = faction(state, factionId);
  const target = city(state, cityId);
  const officer = person(state, officerId);
  const params = domesticDevelopmentParams[kind];
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('development requires a friendly city and faction officer');
  if (!getLiubiao196DevelopmentOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) {
    fail('development requires an eligible resident city governor or faction ruler as executor');
  }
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

function runMonthlyPlayerAutoDevelopment(state: Liubiao196State): Liubiao196State {
  const playerFactionId = getLiubiao196PlayerFactionId(state);
  if (!playerFactionId) return state;
  let next = state;
  const targets = state.cities
    .filter((item) => item.ownerFactionId === playerFactionId)
    .sort((first, second) => first.id.localeCompare(second.id));
  for (const target of targets) {
    const current = city(next, target.id);
    const kind = current.developmentFocus;
    if (kind === null) continue;
    const governor = getEligibleIncumbentGovernor(next, current.id);
    if (!governor) continue;
    try {
      // 系统结算直接复用投资校验与状态变化，不伪装成玩家提交的手动发展命令。
      next = applyCityDevelopment(next, playerFactionId, current.id, governor.id, kind);
    } catch {
      // 资源、冷却或等级条件不满足时原子跳过本城，继续其他城市与月初结算。
    }
  }
  return next;
}

// 21.09 FR-5：每日结算第 1 步递减；归 0 即移除并写一条失效日志，不产生通知/暂停。
function decrementTrucesForNewDay(state: Liubiao196State): Liubiao196State {
  const expired = state.truces.filter((truce) => truce.remainingDays <= 1);
  if (state.truces.length === 0) return state;
  const log = expired.map((truce) => {
    const names = truceFactionNames(state, truce);
    return `${names.first}与${names.second}的停战于${truce.expiresDate.year}-${truce.expiresDate.month}-${truce.expiresDate.day}失效。`;
  });
  return {
    ...state,
    truces: state.truces.filter((truce) => truce.remainingDays > 1)
      .map((truce) => ({ ...truce, remainingDays: truce.remainingDays - 1 })),
    log: [...state.log, ...log]
  };
}

// M-04：科技与设施完成只由日期派生；玩家研发完成生成暂停通知，NPC 完成仅写日志。
function completeGrowthProjects(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const measure of next.factionMeasures) {
    const project = measure.research;
    if (!project || liubiao196DateOrdinal(project.completionDate) > liubiao196DateOrdinal(next.date)) continue;
    const definition = liubiao196ResearchCatalog.find((item) => item.line === project.line)!;
    const spec = definition.levels.find((item) => item.level === project.level)!;
    next = {
      ...next,
      factionMeasures: next.factionMeasures.map((item) => item.factionId === project.factionId ? {
        ...item,
        research: null,
        completedResearch: { ...item.completedResearch, [project.line]: project.level }
      } : item),
      log: [...next.log, `${faction(next, project.factionId).name}完成${definition.name}${project.level}级研发：${spec.effect}。`],
      notifications: project.factionId === next.playerFactionId ? [...next.notifications, {
        id: `research-${project.factionId}-${project.line}-${project.level}`,
        kind: 'growth-complete',
        title: `${definition.name}${project.level}级研发完成：${spec.effect}。`,
        pause: true
      }] : next.notifications
    };
  }
  let cities = next.cities;
  for (const current of next.cities) {
    const completed = current.facilityProjects.filter((project) => liubiao196DateOrdinal(project.completionDate) <= liubiao196DateOrdinal(next.date));
    if (completed.length === 0) continue;
    cities = cities.map((item) => item.id === current.id ? {
      ...item,
      facilities: [...item.facilities, ...completed.map((project) => ({
        id: project.id, cityId: item.id, kind: project.kind, completedDate: { ...next.date }
      }))],
      facilityProjects: item.facilityProjects.filter((project) => !completed.includes(project))
    } : item);
  }
  if (cities !== next.cities) {
    next = { ...next, cities };
  }
  return next;
}

function runMonthlyFactionStability(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const currentFaction of [...next.factions].sort((first, second) => first.id.localeCompare(second.id))) {
    const owned = next.cities.filter((item) => item.ownerFactionId === currentFaction.id);
    if (owned.length === 0) continue;
    const averageOrder = owned.reduce((total, item) => total + getLiubiao196CityPublicOrder(item, isJingzhouTensionActive(next)), 0) / owned.length;
    const measure = getLiubiao196FactionMeasure(next, currentFaction.id);
    const delta = averageOrder > measure.stability ? liubiao196FactionMeasureParams.stabilityMonthlyConvergence
      : averageOrder < measure.stability ? -liubiao196FactionMeasureParams.stabilityMonthlyConvergence : 0;
    if (delta !== 0) next = adjustFactionMeasures(next, [{ factionId: currentFaction.id, stability: delta }]);
  }
  return next;
}

function runMonthlyNpcResearch(state: Liubiao196State): Liubiao196State {
  let next = state;
  for (const currentFaction of [...next.factions].sort((first, second) => first.id.localeCompare(second.id))) {
    if (currentFaction.id === next.playerFactionId || currentFaction.rulerPersonId === null) continue;
    const measure = getLiubiao196FactionMeasure(next, currentFaction.id);
    if (measure.research !== null) continue;
    if (next.campaigns.some((campaign) => campaign.factionId === currentFaction.id)) continue;
    const candidate = liubiao196ResearchCatalog.flatMap((definition) => {
      const level = measure.completedResearch[definition.line] + 1;
      if (level > 3) return [];
      const spec = definition.levels.find((item) => item.level === level)!;
      return faction(next, currentFaction.id).resources.gold >= spec.cost * 2
        ? [{ line: definition.line, level: level as 1 | 2 | 3 }] : [];
    })[0];
    if (!candidate) continue;
    next = applyLiubiao196CommandInternal(next, { type: 'start-research', factionId: currentFaction.id, line: candidate.line }, { playerGuard: false });
  }
  return next;
}

function runMonthlyDefections(state: Liubiao196State): Liubiao196State {
  let next = state;
  const defectors = next.persons
    .filter((item) => item.status === 'alive' && item.captive === null && item.factionId !== null
      && item.loyalty < liubiao196GrowthParams.defectionThreshold
      && item.id !== faction(next, item.factionId).rulerPersonId
      && item.id !== faction(next, item.factionId).designatedHeirPersonId)
    .sort((first, second) => first.id.localeCompare(second.id));
  for (const original of defectors) {
    const current = next.persons.find((item) => item.id === original.id)!;
    if (current.factionId === null || current.loyalty >= liubiao196GrowthParams.defectionThreshold) continue;
    const currentFactionId = current.factionId;
    const targets = next.factions
      .filter((target) => {
        if (target.id === currentFactionId || target.rulerPersonId === null) return false;
        const adjacent = next.cities.some((city) => city.ownerFactionId === target.id
          && liubiao196Roads.some(([first, second]) => first === current.cityId && second === city.id || second === current.cityId && first === city.id));
        return adjacent
          && getLiubiaoPersonRelation(next, target.rulerPersonId, current.id).favor >= liubiao196GrowthParams.targetRulerFavor
          && !hasNonAggressionAgreement(next, target.id, currentFactionId)
          && !hasActiveTruce(next, target.id, currentFactionId);
      })
      .sort((first, second) => first.id.localeCompare(second.id));
    const targetFactionId = targets[0]?.id ?? null;
    next = {
      ...next,
      persons: next.persons.map((item) => item.id === current.id ? {
        ...item, factionId: targetFactionId, office: 'none'
      } : item),
      log: [...next.log, targetFactionId
        ? `${current.name}忠诚过低，离开投奔${faction(next, targetFactionId).name}。`
        : `${current.name}忠诚过低，且无合格目标，转为在野。`]
    };
  }
  return next;
}

function advanceDay(state: Liubiao196State): Liubiao196State {
  if (state.gameOutcome) return state;
  if (state.pendingSiegeDecisions.length > 0) return state;
  if (state.notifications.some((notification) => isLiubiao196BlockingNotification(state, notification))) return state;
  const activeFatigueOriginsAtDayStart = new Set([
    ...state.campaigns.map((campaign) => campaign.fromCityId),
    ...state.sieges.map((siege) => siege.fromCityId)
  ]);
  const discardSameDayNoticesAfterTerminal = (terminal: Liubiao196State): Liubiao196State => {
    const priorNotificationIds = new Set(state.notifications.map((notice) => notice.id));
    return {
      ...terminal,
      notifications: terminal.notifications.filter((notice) => priorNotificationIds.has(notice.id)),
      pendingSiegeDecisions: []
    };
  };
  // U5：野望暂停以当日开始被俘态为准，必须在任何释放/日期推进前取快照。
  const captiveAtStart = new Set([state.ambition, ...state.rulerAmbitions]
    .filter((ambition): ambition is Liubiao196Ambition => 'holderPersonId' in ambition)
    .map((ambition) => ambition.holderPersonId)
    .filter((personId) => state.persons.some((person) => person.id === personId && person.captive !== null)));
  // U5：加载已越过届满日的存档时，在推进日期前按当前状态日期扫描补释放（不改加载校验、不回溯历史）。
  const overdue = decrementTrucesForNewDay(releaseExpiredCaptives(state));
  const lastDay = daysInMonth(overdue.date.year, overdue.date.month);
  const newMonth = overdue.date.day === lastDay ? overdue.date.month === 12 ? 1 : overdue.date.month + 1 : overdue.date.month;
  const date = {
    year: overdue.date.year + (overdue.date.day === lastDay && overdue.date.month === 12 ? 1 : 0),
    month: newMonth,
    day: overdue.date.day === lastDay ? 1 : overdue.date.day + 1
  };
  let next: Liubiao196State = {
    ...overdue,
    date,
    rngState: nextRandom(overdue.rngState).state,
    campaigns: overdue.campaigns.map((campaign) => ({ ...campaign, remainingDays: campaign.remainingDays - 1 })),
    transfers: overdue.transfers.map((transfer) => ({ ...transfer, remainingDays: transfer.remainingDays - 1 })),
    personTransfers: overdue.personTransfers.map((transfer) => ({ ...transfer, remainingDays: transfer.remainingDays - 1 })),
    proposals: overdue.proposals.map((proposal) => proposal.status === 'pending' ? { ...proposal, daysRemaining: proposal.daysRemaining - 1 } : proposal),
    peaceProposals: overdue.peaceProposals.map((proposal) => proposal.status === 'pending' ? { ...proposal, daysRemaining: proposal.daysRemaining - 1 } : proposal),
    independenceRequests: overdue.independenceRequests.map((request) => request.status === 'pending' ? { ...request, daysRemaining: request.daysRemaining - 1 } : request)
  };
  next = recoverCampaignFatigue(next, activeFatigueOriginsAtDayStart);
  next = completeGrowthProjects(next);
  next = advanceAnnualEducation(next);
  // R5 D-10/D-13：驻军日耗先于当日战斗、月入与秋收；被围城市由既有围城粮尽权威接管。
  next = dailyGarrisonSupply(next);
  next = dailySupply(next);
  next = reinforceNpcCampaignTargets(next);
  next = resolveEncounters(next);
  next = resolveReliefEncounters(next);
  next = resolveCampaigns(next);
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  next = resolveSieges(next);
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  next = releaseExpiredCaptives(next);
  next = resolveTransfers(next);
  next = resolvePersonTransfers(next);
  if (date.month === 9 && date.day === 1) {
    const harvestByFaction = next.cities.reduce<Record<string, number>>((totals, city) => {
      totals[city.ownerFactionId] = (totals[city.ownerFactionId] ?? 0) + getLiubiao196CityAutumnHarvest(city);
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
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  next = resolveNpcDiplomacy(next);
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  next = resolvePeaceProposals(next);
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  next = resolveIndependenceRequests(next);
  if (next.gameOutcome) return discardSameDayNoticesAfterTerminal(next);
  const expired = next.proposals.filter((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0);
  if (expired.length > 0) next = {
    ...next,
    proposals: next.proposals.map((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0 ? { ...proposal, daysRemaining: 0, status: 'expired' } : proposal),
    log: [...next.log, ...expired.map((proposal) => `外交提议${proposal.id}已过期。`)]
  };
  const expiredPeace = next.peaceProposals.filter((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0);
  if (expiredPeace.length > 0) next = {
    ...next,
    peaceProposals: next.peaceProposals.map((proposal) => proposal.status === 'pending' && proposal.daysRemaining <= 0
      ? { ...proposal, daysRemaining: 0, status: 'expired' as const } : proposal),
    log: [...next.log, ...expiredPeace.map((proposal) => `和约提议${proposal.id}已过期，战争状态保持。`)]
  };
  if (date.day !== 1) {
    return settleDailyAmbitions(refreshStageGoals(next), captiveAtStart);
  }
  const frontierTension = isJingzhouTensionActive(next);
  const monthlyCityProjections = next.cities.map((item) => {
    const projection = getLiubiao196NextMonthCityProjection(
      item, frontierTension, getLiubiao196ResearchMultiplier(next, item.ownerFactionId, 'domestic')
    );
    return { city: { ...item, population: projection.population }, yields: projection.yields };
  });
  const grownCities = monthlyCityProjections.map((projection) => projection.city);
  const updatedFactions = next.factions.map((current) => {
    const yields = monthlyCityProjections.filter(({ city: item }) => item.ownerFactionId === current.id).reduce((total, projection) => ({
      gold: total.gold + projection.yields.gold, food: total.food + projection.yields.food
    }), { gold: 0, food: 0 });
    return { ...current, resources: { gold: current.resources.gold + yields.gold, food: current.resources.food + yields.food } };
  });
  const incomeSettled = { ...next, cities: grownCities, factions: updatedFactions };
  const developed = runMonthlyPlayerAutoDevelopment(incomeSettled);
  const settled = { ...developed, log: [...developed.log, `${date.year}年${date.month}月：月度税收、人口增长已结算。`] };
  const stable = runMonthlyFactionStability(settled);
  const npcSettled = runMonthlyNpcResearch(runMonthlyNpcStrategy(refreshLiubiao196Intelligence(stable)));
  const eventSettled = rollMonthlyRandomEvent(refreshStageGoals(npcSettled));
  const defected = runMonthlyDefections(runNpcIndependenceRequests(runNpcInitiatedDiplomacy(eventSettled)));
  return settleDailyAmbitions(settleMonthlyPersonHealth(defected), captiveAtStart);
}

// 21.05/21.06 §5.3:137：被俘人物不得执行命令。玩家面向入口统一拦截；
// NPC/系统内部结算走 applyLiubiao196CommandInternal，不把玩家被俘态误加给 NPC 动作。
// advance-day 是系统日历、acknowledge-notification 是通知确认，二者不属人物行动；
// pay-ransom 是被俘玩家唯一例外；已有专用资格/原因码的命令保持原失败契约。
function assertNoCaptiveCommandActor(state: Liubiao196State, command: Liubiao196Command, includePlayer: boolean): void {
  void includePlayer;
  if (command.type === 'advance-day' || command.type === 'pay-ransom' || command.type === 'acknowledge-notification') return;
  if (command.type === 'marry-person' || command.type === 'take-concubine' || command.type === 'adopt-child'
    || command.type === 'set-education-focus' || command.type === 'select-player-character' || command.type === 'choose-successor'
    || command.type === 'designate-heir' || command.type === 'appoint' || command.type === 'serve-faction'
    || command.type === 'retire-from-faction' || command.type === 'rise-in-arms' || command.type === 'declare-independence'
    || command.type === 'release-captive' || command.type === 'ransom-captive'
    || command.type === 'draft-captive' || command.type === 'execute-captive') {
    // 这些命令已有 captive 守卫与稳定原因码，MUST NOT 用统一消息覆盖既有契约。
    return;
  }
  // Control belongs to the player faction, not its current ruler. Do not block
  // faction commands when that NPC is captive; explicit officer actors remain guarded.
  const personIds: string[] = [];
  switch (command.type) {
    case 'move-person':
      personIds.push(command.personId);
      break;
    case 'recruit':
    case 'train-troops':
    case 'develop-commerce':
    case 'develop-agriculture':
    case 'fortify-city':
    case 'pacify-city':
    case 'levy-tax':
    case 'move-garrison':
      personIds.push(command.officerId);
      break;
    case 'launch-campaign':
      personIds.push(command.commanderId);
      if (command.deputyId) personIds.push(command.deputyId);
      break;
    default:
      break;
  }
  for (const personId of personIds) {
    if (state.persons.some((person) => person.id === personId && person.captive !== null)) {
      fail('a captive person cannot execute commands');
    }
  }
}

function applyCivicAction(
  state: Liubiao196State,
  command: Extract<Liubiao196Command, { type: 'pacify-city' | 'levy-tax' }>,
  playerCommand: boolean
): Liubiao196State {
  const owner = faction(state, command.factionId);
  const target = city(state, command.cityId);
  const officer = person(state, command.officerId);
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('civic action requires a friendly city and faction officer');
  if (playerCommand && owner.id !== state.playerFactionId) fail('civic actions may only control the fixed player faction');
  if (!getLiubiao196CivicActionOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) {
    fail('civic action requires the city governor or the faction ruler as an eligible resident officer');
  }
  const isPacify = command.type === 'pacify-city';
  // NPC command path is intentionally gold-only; player commands always charge both resources.
  const npcPacification = isPacify && !playerCommand;
  const cooldown = isPacify ? getLiubiao196PacifyCooldownRemaining(state, target)
    : getLiubiao196LevyCooldownRemaining(state, target);
  if (isPacify) {
    if (target.welfare >= liubiao196CivicParams.maxWelfare) fail('civic action has reached the welfare cap');
  } else if (target.welfare <= liubiao196CivicParams.minWelfare) fail('levy has reached the welfare floor');
  if (cooldown > 0) fail('civic action cooldown has not elapsed');
  if (isPacify && (owner.resources.gold < liubiao196CivicParams.pacifyCostGold
    || !npcPacification && owner.resources.food < liubiao196CivicParams.pacifyFoodCost)) {
    fail(npcPacification ? 'insufficient gold for pacification' : 'insufficient gold or food for pacification');
  }
  const result = getLiubiao196CivicActionPreview(target, command.type, isJingzhouTensionActive(state));
  const nextWelfare = result.welfare;
  const levyIncome = isPacify ? 0 : result.resourceAmount;
  const resourceAmount = isPacify ? liubiao196CivicParams.pacifyCostGold : result.resourceAmount;
  const cooldownField = isPacify ? 'lastPacifyDate' : 'lastLevyDate';
  const resourceChange = isPacify
    ? npcPacification ? `耗费${resourceAmount}金` : `耗费${resourceAmount}金与${result.foodAmount}粮`
    : `收入${resourceAmount}金`;
  return {
    ...state,
    cities: state.cities.map((item) => item.id === target.id ? {
      ...item, welfare: nextWelfare, civicWorks: { ...item.civicWorks, [cooldownField]: { ...state.date } }
    } : item),
    factions: state.factions.map((item) => item.id !== owner.id ? item : {
      ...item, resources: {
        gold: item.resources.gold - (isPacify ? resourceAmount : 0) + levyIncome,
        food: item.resources.food - (isPacify && !npcPacification ? result.foodAmount : 0)
      }
    }),
    log: [...state.log, `${target.name}${isPacify ? npcPacification ? '安民（gold）' : '安民' : '临时征税'}，民生修正由${target.welfare}变为${nextWelfare}，${resourceChange}。`]
  };
}

function applyLiubiao196CommandCore(state: Liubiao196State, command: Liubiao196Command, playerCommand = true): Liubiao196State {
  if (state.gameOutcome) fail('the game has ended in defeat and cannot be continued');
  if (command.type === 'visit-person' || command.type === 'recruit-person'
    || command.type === 'gift-person' || command.type === 'serve-faction' || command.type === 'retire-from-faction'
    || command.type === 'rise-in-arms' || command.type === 'declare-independence' || command.type === 'pay-ransom') {
    fail('unsupported player-person action; control remains with the fixed player faction');
  }
  if (playerCommand && (command.type === 'select-player-character' || command.type === 'choose-successor')) {
    fail('unsupported player-person action; control remains with the fixed player faction');
  }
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
    // 21.17 FR-1：显式「同势力且非浪人 ∨ 双方浪人」；null 是浪人唯一表示，与既有 !== 真值表等价。
    const sameFaction = actor.factionId !== null && actor.factionId === target.factionId;
    const bothRonin = actor.factionId === null && target.factionId === null;
    if (actor.id === target.id || actor.status !== 'alive' || target.status !== 'alive'
      || getLiubiao196PersonAge(actor, state.date) < 18 || getLiubiao196PersonAge(target, state.date) < 18
      || actor.health === 'severe' || target.health === 'severe'
      || actor.sex === target.sex || (!sameFaction && !bothRonin) || actor.cityId !== target.cityId
      || actor.spouseId !== null || target.spouseId !== null
      || actor.captive !== null || target.captive !== null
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
      || actor.factionId === null // 21.17 FR-4：身份权限表「纳妾：浪人否」。
      || actor.factionId !== target.factionId || actor.cityId !== target.cityId || target.spouseId !== null
      || target.captive !== null // 21.17 FR-3：妾室候选未被俘；执行者自身被俘不在本切片范围。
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
    // 不变量：势力君主必属于其势力（加载校验要求君主 factionId 非空且等于势力 ID）。
    // v23 允许的 null 只用于无所属浪人，不可能成为此处 owner 的君主；拒绝不改变既有合法命令结果。
    if (actor.factionId === null) fail('ruler must belong to a faction');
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
    // 不变量：势力君主必属于其势力（加载校验要求君主 factionId 非空且等于势力 ID）。
    if (actor.factionId === null) fail('ruler must belong to a faction');
    const owner = faction(state, actor.factionId);
    const child = person(state, command.targetPersonId);
    if (actor.id !== owner.rulerPersonId || actor.status !== 'alive' || actor.health === 'severe' || isPersonInTransit(state, actor.id)
      || child.factionId !== owner.id || child.status !== 'alive' || getLiubiao196PersonAge(child, state.date) < 7
      || getLiubiao196PersonAge(child, state.date) > 15
      || !['civil', 'martial', 'strategy', 'administration', 'diplomacy'].includes(command.focus)) fail('education requirements are not met');
    const updated = {
      ...state,
      persons: state.persons.map((item) => item.id === child.id ? { ...item, educationFocus: command.focus } : item),
      log: [...state.log, `${actor.name}为${child.name}设定教育重点。`]
    };
    const memoryState = recordPersonMemory(updated, {
      actorPersonId: actor.id, targetPersonId: child.id, cityId: child.cityId, eventType: 'education'
    });
    return { ...updated, persons: memoryState.persons, personMemories: memoryState.personMemories };
  }
  if (command.type === 'designate-heir') {
    const owner = faction(state, state.playerFactionId);
    if (owner.rulerPersonId === null || owner.rulerPersonId !== state.playerPersonId) {
      fail('only the player-faction ruler may designate an heir');
    }
    const candidate = person(state, command.personId);
    if (candidate.status !== 'alive' || candidate.factionId !== owner.id
      || getLiubiao196PersonAge(candidate, state.date) < 16 || candidate.captive !== null) {
      fail('heir must be a living adult member of the player faction who is not captive');
    }
    return {
      ...state,
      designatedHeirPersonId: candidate.id,
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, designatedHeirPersonId: candidate.id }
        : item),
      log: [...state.log, `${owner.name}指定${candidate.name}为继承人。`]
    };
  }
  if (command.type === 'appease-bloc') {
    void command;
    fail('political bloc actions are not part of the MVP');
  }
  if (command.type === 'appoint') {
    const owner = faction(state, command.factionId); const official = person(state, command.personId);
    if (!['none', 'administrator', 'strategist', 'chief-of-staff', 'principal-clerk',
      'regional-inspector', 'regional-clerk', 'staff-officer', 'general'].includes(String(command.office))) {
      fail('invalid office');
    }
    // The player issues governance commands through the fixed faction even when
    // its NPC ruler is captive; the public faction-scope guard authorizes this command.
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
    if (official.captive !== null) fail('a captive person cannot be appointed');
    const target = command.office === 'administrator' ? city(state, command.cityId) : null;
    if (target && target.ownerFactionId !== owner.id) fail('appointment requires a friendly city');
    if (target && official.cityId !== target.id) fail('the appointed person must already be in the target city');
    if (command.office !== 'administrator' && !state.cities.some((item) =>
      item.id === official.cityId && item.ownerFactionId === owner.id)) {
      fail('the official must reside in a friendly city');
    }
    if (official.office !== 'none') fail('a person with another office cannot be appointed');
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
    const route = getLiubiao196FriendlyRoute(state, owner.id, source.id, target.id, 'person');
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
    // 05_diplomacy.md §5：求和/结盟条约只阻止 NPC 把对方城市选为目标，玩家主动出征只受停战限制。
    if (owner.id !== state.playerFactionId && hasNonAggressionAgreement(state, owner.id, target.ownerFactionId)) {
      fail('campaign blocked by an active non-aggression agreement');
    }
    // 21.09 FR-6：停战独立判据，不修改上方永久条约语义；拒绝发生在扣兵/扣粮/写入在途出征之前。
    if (hasActiveTruce(state, owner.id, target.ownerFactionId)) fail('campaign blocked by an active truce');
    if (isFactionVassalOf(state, owner.id, target.ownerFactionId)) fail('a vassal cannot campaign against its suzerain');
    if (commander.status !== 'alive' || deputy.status !== 'alive' || getLiubiao196PersonAge(commander, state.date) < 16
      || getLiubiao196PersonAge(deputy, state.date) < 16 || commander.health === 'severe' || deputy.health === 'severe'
      || isPersonInTransit(state, commander.id) || isPersonInTransit(state, deputy.id)) fail('campaign commanders must be eligible, alive, and present');
    if (commander.cityId !== source.id || deputy.cityId !== source.id) fail('campaign commanders must be stationed in the departure city');
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, troops);
    if (commander.factionId !== owner.id || deputy.factionId !== owner.id || !Number.isInteger(command.food) || command.food < 0
      || !hasSufficientGarrison(source, composition) || troops <= 0
      || command.food < minimumFood || owner.resources.food < command.food) fail('campaign composition is invalid');
    const shortageSplit = splitLiubiao196TroopShortage(
      getLiubiao196CityGarrisonShortage(source), source.movableGarrison, composition
    );
    const campaign: Liubiao196Campaign = {
      id: `campaign-${state.log.length}`, factionId: owner.id, fromCityId: source.id, targetCityId: target.id,
      commanderId: commander.id, deputyId: deputy.id, infantry: command.infantry, cavalry: command.cavalry,
      navy: command.navy, food: command.food, remainingDays: getLiubiao196CampaignTravelDays(state, source.id, target.id),
      trainingAtLaunch: source.training,
      winterLaunch: campaignParameters.winterMonths.includes(state.date.month),
      withdrawalBaselineTroops: troops,
      morale: getLiubiao196CampaignDepartureMorale(source, commander),
      supplyStatus: 'carried', launchDate: { ...state.date }, shortage: shortageSplit.departing
    };
    const launched: Liubiao196State = {
      ...state,
      cities: state.cities.map((item) => item.id === source.id ? {
        ...subtractGarrison(item, composition),
        campaignFatigue: Math.min(campaignParameters.fatigueMaximum,
          item.campaignFatigue + campaignParameters.fatiguePerCommittedLaunch)
      } : item),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { ...item.resources, food: item.resources.food - command.food } } : item),
      campaigns: [...state.campaigns, campaign],
      log: [...state.log, `${commander.name}自${source.name}出征${target.name}。`]
    };
    return recordWarOnLaunch(launched, owner.id, target.ownerFactionId, target.id);
  }
  if (command.type === 'recall-campaign') {
    const owner = faction(state, command.factionId);
    const campaign = state.campaigns.find((item) => item.id === command.campaignId);
    // FR-1：仅己方、remainingDays > 0 的在途出征可召回；到达当日实体已由 resolveCampaigns 移除。
    if (!campaign || campaign.factionId !== owner.id || campaign.remainingDays <= 0) fail('campaign is not eligible for recall');
    if (owner.id !== state.playerFactionId) fail('only the player faction can recall a campaign');
    // FR-7：出发城已易主则整笔拒绝，部队继续按到达日结算。
    const origin = city(state, campaign.fromCityId);
    if (origin.ownerFactionId !== campaign.factionId) fail('the departure city is no longer held by this faction');
    const target = city(state, campaign.targetCityId);
    const commander = person(state, campaign.commanderId);
    // FR-4 / FR-5：损失 = min(总兵力−1, ceil(总兵力×10/100))，按 §4 比例 + 余数步→骑→水军分摊。
    const [infantryLoss, cavalryLoss, navyLoss] = allocateBattleLosses(
      [campaign.infantry, campaign.cavalry, campaign.navy],
      liubiao196RecallLossPercent / 100,
      true
    );
    const losses = infantryLoss! + cavalryLoss! + navyLoss!;
    const survivors: Liubiao196Troops = {
      infantry: campaign.infantry - infantryLoss!,
      cavalry: campaign.cavalry - cavalryLoss!,
      navy: campaign.navy - navyLoss!
    };
    const returned = liubiao196TroopsTotal(survivors);
    const returnShortage = scaleLiubiao196TroopShortage(
      liubiao196TroopShortageOf(campaign),
      { infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy }, survivors
    );
    // U1：召回成功仅追加一条 log；不新增 notifications、不扩 battleReport、不暂停，沿用训练 §13 第 12 条口径。
    // FR-3/FR-6/FR-8：返兵进出发城 movableGarrison、出征实体移除；不写 resources.food（粮草不退）、
    // 不写 persons（在途状态由 campaigns 派生）、不改目标城/归属/动员/条约/提议/RNG。
    return {
      ...state,
      cities: state.cities.map((item) => item.id === origin.id ? addGarrison(item, survivors, returnShortage) : item),
      campaigns: state.campaigns.filter((item) => item.id !== campaign.id),
      log: [...state.log, `君主召回出征${campaign.id}：主将${commander.name}自${origin.name}撤军（原目标${target.name}），损失${losses}人，${returned}人返回${origin.name}。`]
    };
  }
  // M-02 / rules/04_military.md §1.4：围城期间玩家可撤军，损失沿用 §1.2 与 §4 口径。
  if (command.type === 'withdraw-siege') {
    const owner = faction(state, command.factionId);
    const siege = state.sieges.find((item) => item.id === command.siegeId);
    if (!siege || siege.factionId !== owner.id) fail('siege is not eligible for withdrawal');
    if (owner.id !== state.playerFactionId) fail('only the player faction can withdraw from a siege');
    const pending = state.pendingSiegeDecisions.find((item) => item.siegeId === siege.id && item.siegeDay === siege.day);
    if (!pending) fail('siege withdrawal requires a current key-node decision');
    const origin = city(state, siege.fromCityId);
    if (origin.ownerFactionId !== siege.factionId) fail('the departure city is no longer held by this faction');
    const commander = person(state, siege.commanderId);
    const [infantryLoss, cavalryLoss, navyLoss] = allocateBattleLosses(
      [siege.infantry, siege.cavalry, siege.navy], liubiao196RecallLossPercent / 100, true
    );
    const losses = infantryLoss! + cavalryLoss! + navyLoss!;
    const survivors: Liubiao196Troops = {
      infantry: siege.infantry - infantryLoss!,
      cavalry: siege.cavalry - cavalryLoss!,
      navy: siege.navy - navyLoss!
    };
    const returnShortage = scaleLiubiao196TroopShortage(
      liubiao196TroopShortageOf(siege),
      { infantry: siege.infantry, cavalry: siege.cavalry, navy: siege.navy }, survivors
    );
    return {
      ...state,
      cities: state.cities.map((item) => item.id === origin.id ? addGarrison(item, survivors, returnShortage) : item),
      sieges: state.sieges.filter((item) => item.id !== siege.id),
      pendingSiegeDecisions: state.pendingSiegeDecisions.filter((item) => item.siegeId !== siege.id),
      notifications: state.notifications.filter((item) => item.id !== `siege-${siege.id}-${pending.siegeDay}`),
      log: [...state.log,
        `围城撤军：主将${commander.name}自${city(state, siege.targetCityId).name}撤围，损失${losses}人，${liubiao196TroopsTotal(survivors)}人返回${origin.name}。`]
    };
  }
  if (command.type === 'continue-siege') {
    const owner = faction(state, command.factionId);
    const siege = state.sieges.find((item) => item.id === command.siegeId);
    if (!siege || siege.factionId !== owner.id || owner.id !== state.playerFactionId) {
      fail('siege is not eligible for a player continuation choice');
    }
    const pending = state.pendingSiegeDecisions.find((item) => item.siegeId === siege.id && item.siegeDay === siege.day);
    if (!pending) fail('siege continuation requires a current key-node decision');
    return {
      ...state,
      pendingSiegeDecisions: state.pendingSiegeDecisions.filter((item) => item.siegeId !== siege.id),
      notifications: state.notifications.filter((item) => item.id !== `siege-${siege.id}-${pending.siegeDay}`),
      log: [...state.log, `君主决定继续围攻${city(state, siege.targetCityId).name}。`]
    };
  }
  // 21.10 切片 B / FR-1：赠礼为即时动作，不是提议；任何失败均原子拒绝，序列化状态深度不变。
  if (command.type === 'gift-diplomacy') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== state.playerFactionId || command.toFactionId === sender.id) fail('only the player faction can send gifts to another faction');
    if (sender.rulerPersonId === null || recipient.rulerPersonId === null) fail('both factions must have rulers to send gifts');
    const cooldown = cooldownBlockForAction(state, sender.id, recipient.id, 'gift');
    if (cooldown.blocked) fail(cooldown.reason!);
    if (sender.resources.gold < diplomacyParams.giftCostGold) fail('insufficient gold for a diplomatic gift');
    const beforeFavor = getLiubiaoPersonRelation(state, recipient.rulerPersonId, sender.rulerPersonId).favor;
    const afterFavor = clamp(beforeFavor + diplomacyParams.giftFavorDelta, diplomacyParams.favorMin, diplomacyParams.favorMax);
    const updated: Liubiao196State = {
      ...state,
      factions: state.factions.map((item) => item.id === sender.id
        ? { ...item, resources: { ...item.resources, gold: item.resources.gold - diplomacyParams.giftCostGold } } : item),
      personRelations: adjustPersonRelation(state.personRelations, recipient.rulerPersonId, sender.rulerPersonId, afterFavor - beforeFavor, 0),
      diplomacyCooldowns: upsertDiplomacyCooldown(state, sender.id, recipient.id, 'gift'),
      notifications: [...state.notifications, {
        id: `diplomacy-gift-${state.log.length}`, kind: 'diplomacy',
        title: `已向${recipient.name}赠礼（${diplomacyParams.giftCostGold}金）。`, pause: true
      }],
      log: [...state.log, `赠礼：${sender.name}向${recipient.name}赠礼 ${diplomacyParams.giftCostGold} 金，${recipient.name}君主对${sender.name}君主好感 ${beforeFavor} → ${afterFavor}（上限 ${diplomacyParams.favorMax}）。`]
    };
    // [状态: 推断] 用户 2026-12-13 授权：赠礼成功后接受方势力全体存活、非被俘人物忠诚 +5（0..100）；
    // 发起方自己的人物不受影响。见 rules/08_character.md §14、rules/05_diplomacy.md §8 联动说明。
    const giftLoyaltyDelta = 5;
    const giftPersons = updated.persons.map((person) => person.factionId === recipient.id
      && person.status === 'alive' && person.captive === null
      ? { ...person, loyalty: Math.min(100, person.loyalty + giftLoyaltyDelta) } : person);
    const withLoyalty: Liubiao196State = {
      ...updated,
      persons: giftPersons,
      log: [...updated.log, `赠礼联动（推断）：${recipient.name}势力 ${giftPersons.filter((person) => person.factionId === recipient.id && person.status === 'alive' && person.captive === null).length} 名人物忠诚各 +${giftLoyaltyDelta}。`]
    };
    const memoryState = recordPersonMemory(withLoyalty, {
      actorPersonId: sender.rulerPersonId, targetPersonId: recipient.rulerPersonId, cityId: null, eventType: 'gift'
    });
    return { ...withLoyalty, persons: memoryState.persons, personMemories: memoryState.personMemories };
  }
  // 21.10 切片 B / FR-3：断交即时解除该对势力全部永久条约，冻结被解除类型 30 日；停战不受影响。
  if (command.type === 'break-treaty') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== state.playerFactionId || command.toFactionId === sender.id) fail('only the player faction can break treaties');
    if (sender.rulerPersonId === null || recipient.rulerPersonId === null) fail('both factions must have rulers to break treaties');
    const isPair = (treaty: Liubiao196Treaty) => treaty.fromFactionId === sender.id && treaty.toFactionId === recipient.id
      || treaty.fromFactionId === recipient.id && treaty.toFactionId === sender.id;
    const brokenKinds = [...new Set(state.treaties.filter((treaty) => isPair(treaty) && treatyKindOrder.includes(treaty.kind)).map((treaty) => treaty.kind))]
      .sort((first, second) => treatyKindOrder.indexOf(first) - treatyKindOrder.indexOf(second));
    if (brokenKinds.length === 0) fail('no permanent treaty to break with this faction');
    const cooldown = cooldownBlockForAction(state, sender.id, recipient.id, 'break-treaty');
    if (cooldown.blocked) fail(cooldown.reason!);
    const beforeFavor = getLiubiaoPersonRelation(state, recipient.rulerPersonId, sender.rulerPersonId).favor;
    const afterFavor = clamp(beforeFavor + diplomacyParams.breakFavorDelta, diplomacyParams.favorMin, diplomacyParams.favorMax);
    const beforeReputation = person(state, sender.rulerPersonId).reputation;
    const afterReputation = clamp(beforeReputation + diplomacyParams.breakReputationDelta, 0);
    const brokenLabel = brokenKinds.map((kind) => liubiao196DiplomacyActionLabel(kind)).join('、');
    const updated: Liubiao196State = {
      ...state,
      treaties: state.treaties.filter((treaty) => !isPair(treaty) || !treatyKindOrder.includes(treaty.kind)),
      personRelations: adjustPersonRelation(state.personRelations, recipient.rulerPersonId, sender.rulerPersonId, afterFavor - beforeFavor, 0),
      persons: state.persons.map((item) => item.id === sender.rulerPersonId ? { ...item, reputation: afterReputation } : item),
      diplomacyCooldowns: upsertDiplomacyCooldown(state, sender.id, recipient.id, 'break-treaty', brokenKinds),
      notifications: [...state.notifications, {
        id: `diplomacy-break-${state.log.length}`, kind: 'diplomacy',
        title: `已与${recipient.name}断交，解除${brokenLabel}条约。`, pause: true
      }],
      log: [...state.log, `断交：${sender.name}与${recipient.name}解除${brokenLabel}条约；${recipient.name}君主好感 ${beforeFavor} → ${afterFavor}，${sender.name}君主名望 ${beforeReputation} → ${afterReputation}。`]
    };
    const memoryState = recordPersonMemory(updated, {
      actorPersonId: sender.rulerPersonId, targetPersonId: recipient.rulerPersonId, cityId: null, eventType: 'break-treaty'
    });
    const withFactionReputation = adjustFactionMeasures(updated, [{
      factionId: sender.id, reputation: liubiao196FactionMeasureParams.reputationOnPlayerBreakTreaty
    }]);
    return { ...withFactionReputation, persons: memoryState.persons, personMemories: memoryState.personMemories };
  }
  if (command.type === 'propose-diplomacy') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== state.playerFactionId) fail('only the player faction can send diplomacy proposals');
    if (command.fromFactionId === command.toFactionId) fail('cannot propose diplomacy to self');
    if (state.treaties.some((treaty) => treaty.fromFactionId === sender.id && treaty.toFactionId === command.toFactionId && treaty.kind === command.action
      || treaty.fromFactionId === command.toFactionId && treaty.toFactionId === sender.id && treaty.kind === command.action)) fail('an equivalent diplomacy agreement is already active');
    if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === sender.id && proposal.toFactionId === command.toFactionId && proposal.action === command.action)) fail('an equivalent diplomacy proposal is already pending');
    // 21.09 FR-3：停战另加未到期停战去重，双向识别势力对；pending 去重复用上方既有语义。
    if (command.action === 'truce' && hasActiveTruce(state, sender.id, command.toFactionId)) fail('an active truce is already in effect');
    // 21.07 FR-2：劝降仅目标城池数 ≤ 1；借兵仅双方已有生效的结盟条约（待回应提议不算）。
    if (command.action === 'submission' && state.cities.filter((city) => city.ownerFactionId === command.toFactionId).length > 1) fail('submission requires the target faction to hold at most one city');
    if (command.action === 'aid' && !state.treaties.some((treaty) => treaty.kind === 'alliance'
      && ((treaty.fromFactionId === sender.id && treaty.toFactionId === command.toFactionId)
        || (treaty.fromFactionId === command.toFactionId && treaty.toFactionId === sender.id)))) fail('aid requires an active alliance treaty between both factions');
    // 21.08/21.10 FR-4：30 日冷却与只读预览共用 diplomacyCooldownBlock 判据（D1 边界日恢复）。
    const cooldown = diplomacyCooldownBlock(state, sender.id, command.toFactionId, command.action);
    if (cooldown.blocked) fail(cooldown.reason!);
    const proposal: Liubiao196Proposal = { id: `proposal-${state.log.length}`, fromFactionId: sender.id, toFactionId: command.toFactionId, action: command.action, daysRemaining: 31, createdDate: state.date, expiresDate: addDays(state.date, 31), status: 'pending' };
    const actionName = liubiao196DiplomacyActionLabel(command.action);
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
    if (!proposal || proposal.status !== 'pending' || proposal.fromFactionId !== state.playerFactionId) fail('only a pending player proposal can be withdrawn');
    const recipient = faction(state, proposal.toFactionId);
    // 21.07 撤回收口：劝降/借兵撤回按结果日（撤回当日）写 30 日冷却，起点与重发/预览共用派生判据；
    // 只终止本方 pending 提议，冷却写入本身不另产通知；撤回本身按规则补一条暂停通知。
    const cooldownAction = proposal.action === 'submission' || proposal.action === 'aid' ? proposal.action : null;
    return {
      ...state,
      proposals: state.proposals.map((item) => item.id === proposal.id ? { ...item, status: 'withdrawn' } : item),
      ...(cooldownAction ? { diplomacyCooldowns: upsertDiplomacyCooldown(state, proposal.fromFactionId, proposal.toFactionId, cooldownAction) } : {}),
      notifications: [...state.notifications, {
        id: `diplomacy-withdraw-${proposal.id}`, kind: 'diplomacy',
        title: `已撤回向${recipient.name}提出的${liubiao196DiplomacyActionLabel(proposal.action)}请求。`, pause: true
      }],
      log: [...state.log, `外交提议${proposal.id}已撤回。`]
    };
  }
  if (command.type === 'respond-diplomacy') {
    const proposal = state.proposals.find((item) => item.id === command.proposalId);
    if (!proposal || proposal.status !== 'pending' || proposal.daysRemaining <= 0) fail('the diplomacy proposal is not pending');
    if (proposal.toFactionId !== state.playerFactionId) fail('only the player faction can respond to this proposal');
    const accepted = command.response === 'accept';
    const sender = faction(state, proposal.fromFactionId);
    const recipient = faction(state, proposal.toFactionId);
    let next: Liubiao196State = {
      ...state,
      proposals: state.proposals.map((item) => item.id === proposal.id ? { ...item, status: accepted ? 'accepted' : 'rejected' } : item),
      log: [...state.log, `${recipient.name}${accepted ? '接受' : '拒绝'}了${sender.name}提出的${liubiao196DiplomacyActionLabel(proposal.action)}请求。`]
    };
    if (accepted && (proposal.action === 'peace' || proposal.action === 'alliance' || proposal.action === 'marriage')) {
      next = {
        ...next,
        treaties: [...next.treaties, {
          id: `treaty-${proposal.id}`, fromFactionId: proposal.fromFactionId, toFactionId: proposal.toFactionId,
          kind: proposal.action, formedDate: { ...state.date }
        }]
      };
    }
    if (accepted && proposal.action === 'truce' && !hasActiveTruce(next, proposal.fromFactionId, proposal.toFactionId)) {
      next = { ...next, truces: [...next.truces, createTruce(next, proposal.fromFactionId, proposal.toFactionId)] };
    }
    return settleLiubiao196Outcome(state, next, next.notifications);
  }
  if (command.type === 'acknowledge-notification') {
    const notification = state.notifications.find((item) => item.id === command.notificationId);
    if (!notification) fail('notification does not exist');
    if (notification.kind === 'succession-choice') fail('a successor must be selected before the notice can be dismissed');
    if (notification.eventChoices) fail('a random event requires a choice before it can be acknowledged');
    if (notification.siegeDecision) fail('a siege requires a continue or withdraw choice before it can be acknowledged');
    return { ...state, notifications: state.notifications.filter((notification) => notification.id !== command.notificationId) };
  }
  if (command.type === 'set-development-focus') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    if (command.focus !== null && command.focus !== 'commerce' && command.focus !== 'agriculture') fail('development focus is invalid');
    if (target.ownerFactionId !== owner.id) fail("development focus requires the player faction's friendly city");
    return {
      ...state,
      cities: state.cities.map((item) => item.id === target.id ? { ...item, developmentFocus: command.focus } : item)
    };
  }
  if (command.type === 'develop-commerce' || command.type === 'develop-agriculture') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const kind = command.type === 'develop-commerce' ? 'commerce' : 'agriculture';
    if (target.ownerFactionId !== owner.id) fail("development requires the player faction's friendly city");
    if (getLiubiao196IncumbentGovernor(state, target.id)) fail('manual development is unavailable for a city with an appointed governor');
    return applyCityDevelopment(state, owner.id, target.id, command.officerId, kind);
  }
  if (command.type === 'fortify-city') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const officer = person(state, command.officerId);
    if (target.ownerFactionId !== owner.id) fail('fortification requires the player faction\'s friendly city');
    // §1.1 资格口径与发展/训练共用同一 helper：太守或君主、驻城、存活、成年、非重病、非在途。
    if (!getLiubiao196DevelopmentOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) fail('fortification requires an eligible resident city governor or faction ruler as executor');
    if (target.fort >= domesticDevelopmentParams.fortification.maxFort) fail('fortification has reached the cap');
    if (getLiubiao196FortifyCooldownRemaining(state, target) > 0) fail('fortification cooldown has not elapsed');
    if (owner.resources.gold < domesticDevelopmentParams.fortification.costGold || owner.resources.food < domesticDevelopmentParams.fortification.costFood) fail('insufficient gold or food for fortification');
    const nextFort = Math.min(domesticDevelopmentParams.fortification.maxFort, target.fort + domesticDevelopmentParams.fortification.increment);
    // 成功只写城防、冷却与资源并追加一条 log：不耗天/RNG、不改通知/战报/暂停或其它城市工程。
    return {
      ...state,
      cities: state.cities.map((item) => item.id !== target.id ? item
        : { ...item, fort: nextFort, cityWorks: { ...item.cityWorks, lastFortifyDate: { ...state.date } } }),
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, resources: {
          gold: item.resources.gold - domesticDevelopmentParams.fortification.costGold,
          food: item.resources.food - domesticDevelopmentParams.fortification.costFood
        } } : item),
      log: [...state.log, `${target.name}修筑城防，城防由${target.fort}提升至${nextFort}，耗费${domesticDevelopmentParams.fortification.costGold}金与${domesticDevelopmentParams.fortification.costFood}粮。`]
    };
  }
  if (command.type === 'pacify-city' || command.type === 'levy-tax') {
    return applyCivicAction(state, command, playerCommand);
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
      infantry: command.infantry, cavalry: command.cavalry, navy: command.navy, food: command.food, remainingDays: route.days,
      shortage: splitLiubiao196TroopShortage(getLiubiao196CityGarrisonShortage(source), source.movableGarrison, composition).departing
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
        return { ...addGarrison(item, { infantry: allocation.infantry, cavalry: allocation.cavalry, navy: 0 }), mobilizedPopulationPercent: item.mobilizedPopulationPercent + recruits / item.population * 100 };
      }),
      factions: state.factions.map((item) => item.id === owner.id ? { ...item, resources: { gold: item.resources.gold - goldCost, food: item.resources.food - goldCost } } : item),
      log: [...state.log, `${owner.name}颁布征兵令：共征募步军${command.allocations.reduce((total, item) => total + item.infantry, 0)}、马军${command.allocations.reduce((total, item) => total + item.cavalry, 0)}。`]
    };
  }
  // U1：索赎/登用/处斩命令经既有分派与 applyLiubiao196Command 统一包装（日志裁剪 + 情报刷新）。
  if (command.type === 'release-captive') return releaseCaptive(state, command);
  if (command.type === 'ransom-captive') return ransomCaptive(state, command);
  if (command.type === 'draft-captive') return draftCaptive(state, command);
  if (command.type === 'execute-captive') return executeCaptive(state, command);
  // R-MAP-005 主动谍报同样经既有包装：失败原子拒绝，成功后刷新被动视野情报。
  if (command.type === 'scout-faction') return scoutFaction(state, command);
  if (command.type === 'propose-peace') {
    const war = state.wars.find((item) => item.id === command.warId);
    if (!war || war.status !== 'active' || war.lastWinnerFactionId !== state.playerFactionId
      || war.lastBattleDate === null || dateOrdinal(state.date) - dateOrdinal(war.lastBattleDate) > 30) fail('no eligible peace mandate');
    const loserFactionId = war.attackerFactionId === state.playerFactionId ? war.defenderFactionId : war.attackerFactionId;
    const loser = faction(state, loserFactionId);
    if (hasActiveTruce(state, state.playerFactionId, loserFactionId)) fail('an active truce is already in effect');
    if (state.peaceProposals.some((item) => item.warId === war.id && item.status === 'pending')) fail('an equivalent peace proposal is already pending');
    if (command.term.kind === 'cede-city') {
      const target = city(state, command.term.cityId);
      if (target.id !== war.targetCityId || target.ownerFactionId !== loserFactionId) fail('the ceded city is not this war target');
    } else if (command.term.kind === 'resources') {
      const expectedGold = Math.min(500, Math.floor(loser.resources.gold * 25 / 100));
      const expectedFood = Math.min(1000, Math.floor(loser.resources.food * 25 / 100));
      if (command.term.gold !== expectedGold || command.term.food !== expectedFood) fail('peace resources must use the authoritative aid formula');
    } else {
      const winnerCities = state.cities.filter((item) => item.ownerFactionId === state.playerFactionId).length;
      const loserCities = state.cities.filter((item) => item.ownerFactionId === loserFactionId).length;
      if (winnerCities < loserCities * 2) fail('subjection requires at least twice the loser city count');
    }
    const proposal: Liubiao196PeaceProposal = {
      id: `peace-${state.log.length}`, warId: war.id, fromFactionId: state.playerFactionId,
      toFactionId: loserFactionId, term: command.term, daysRemaining: diplomacyParams.proposalDays,
      createdDate: { ...state.date }, expiresDate: addDays(state.date, diplomacyParams.proposalDays), status: 'pending'
    };
    return {
      ...state,
      peaceProposals: [...state.peaceProposals, proposal],
      notifications: [...state.notifications, { id: `peace-${proposal.id}`, kind: 'diplomacy', proposalId: proposal.id, warId: war.id,
        title: `已向${loser.name}提出和约：${peaceTermLabel(state, command.term)}。`, pause: true }],
      log: [...state.log, `和约提议：${proposal.id}，条款为${peaceTermLabel(state, command.term)}。`]
    };
  }
  if (command.type === 'respond-peace') {
    const proposal = state.peaceProposals.find((item) => item.id === command.proposalId);
    if (!proposal || proposal.status !== 'pending' || proposal.daysRemaining <= 0) fail('the peace proposal is not pending');
    if (proposal.toFactionId !== state.playerFactionId) fail('only the receiving faction can respond to this peace proposal');
    if (command.response === 'accept') return fulfillPeaceTerm(state, proposal);
    return {
      ...state,
      peaceProposals: state.peaceProposals.map((item) => item.id === proposal.id ? { ...item, status: 'rejected' } : item),
      log: [...state.log, `和约${proposal.id}被拒绝，战争状态保持。`]
    };
  }
  if (command.type === 'respond-independence') {
    const request = state.independenceRequests.find((item) => item.id === command.requestId);
    if (!request || request.status !== 'pending' || request.daysRemaining <= 0) fail('the independence request is not pending');
    if (request.suzerainFactionId !== state.playerFactionId) fail('only the suzerain can respond to this independence request');
    const vassal = faction(state, request.vassalFactionId);
    let next: Liubiao196State = {
      ...state,
      independenceRequests: state.independenceRequests.map((item) => item.id === request.id
        ? { ...item, status: command.response === 'accept' ? 'accepted' : 'rejected' } : item),
      vassalRelations: state.vassalRelations.filter((item) => !(item.suzerainFactionId === request.suzerainFactionId && item.vassalFactionId === request.vassalFactionId)),
      log: [...state.log, command.response === 'accept'
        ? `${vassal.name}独立获得承认。`
        : `${vassal.name}独立被拒，双方开战。理由“独立”。`]
    };
    if (command.response === 'reject') {
      const capital = next.cities.find((item) => item.ownerFactionId === request.suzerainFactionId);
      if (!capital) fail('the suzerain has no city to declare war over');
      next = recordWarOnLaunch(next, request.vassalFactionId, request.suzerainFactionId, capital.id, 'independence');
    }
    return settleLiubiao196Outcome(state, next, next.notifications);
  }
  if (command.type === 'release-vassal') {
    if (command.suzerainFactionId !== state.playerFactionId) fail('only the player faction can release its vassals');
    if (!state.vassalRelations.some((item) => item.suzerainFactionId === command.suzerainFactionId && item.vassalFactionId === command.vassalFactionId)) fail('no such vassal relation');
    return {
      ...state,
      vassalRelations: state.vassalRelations.filter((item) => !(item.suzerainFactionId === command.suzerainFactionId && item.vassalFactionId === command.vassalFactionId)),
      log: [...state.log, `${faction(state, command.suzerainFactionId).name}解除对${faction(state, command.vassalFactionId).name}的附庸关系。`]
    };
  }
  if (command.type === 'start-research') {
    const owner = faction(state, command.factionId);
    if (playerCommand && owner.id !== state.playerFactionId) fail('only the player faction can start research');
    const measure = getLiubiao196FactionMeasure(state, owner.id);
    if (measure.research !== null) fail('another research project is already in progress');
    const definition = liubiao196ResearchCatalog.find((item) => item.line === command.line);
    if (!definition) fail('unknown research line');
    const level = measure.completedResearch[command.line] + 1;
    if (level > 3) fail('this research line is already complete');
    const spec = definition.levels.find((item) => item.level === level)!;
    if (owner.resources.gold < spec.cost) fail('insufficient gold for research');
    const project: Liubiao196ResearchProject = {
      factionId: owner.id, line: command.line, level: level as 1 | 2 | 3,
      startDate: { ...state.date }, completionDate: addDays(state.date, spec.days)
    };
    return {
      ...state,
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, resources: { ...item.resources, gold: item.resources.gold - spec.cost } } : item),
      factionMeasures: state.factionMeasures.map((item) => item.factionId === owner.id ? { ...item, research: project } : item),
      log: [...state.log, `${owner.name}开始研发${definition.name}${level}级，耗金${spec.cost}，预计${spec.days}日后完成。`]
    };
  }
  if (command.type === 'build-facility') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const officer = person(state, command.officerId);
    const definition = liubiao196FacilityCatalog.find((item) => item.kind === command.kind);
    if (!definition) fail('unknown facility kind');
    if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('facility construction requires a friendly city and officer');
    if (!getLiubiao196CityActionPersons(state, owner.id, target.id).some((item) => item.id === officer.id)) fail('facility executor is not eligible');
    if (target.facilities.length + target.facilityProjects.length >= liubiao196FacilitySlots) fail('facility slots are full');
    if (facilityOf(target, command.kind)) fail('this facility already exists or is under construction');
    if (target.facilityProjects.length > 0) fail('another facility is already under construction');
    if (getLiubiao196DevelopmentCooldownRemaining(state, target, 'commerce') > 0
      || getLiubiao196DevelopmentCooldownRemaining(state, target, 'agriculture') > 0
      || getLiubiao196FortifyCooldownRemaining(state, target) > 0) fail('city works cooldown has not elapsed');
    if (owner.resources.gold < definition.gold || owner.resources.food < definition.food) fail('insufficient resources for facility construction');
    const project: Liubiao196FacilityProject = {
      id: `facility-${target.id}-${definition.kind}-${state.log.length}`,
      cityId: target.id, kind: definition.kind, officerId: officer.id,
      startDate: { ...state.date }, completionDate: addDays(state.date, definition.days)
    };
    return {
      ...state,
      cities: state.cities.map((item) => item.id === target.id ? { ...item, facilityProjects: [...item.facilityProjects, project] } : item),
      factions: state.factions.map((item) => item.id === owner.id ? {
        ...item, resources: { gold: item.resources.gold - definition.gold, food: item.resources.food - definition.food }
      } : item),
      log: [...state.log, `${target.name}开始建造${definition.name}，耗金${definition.gold}、粮${definition.food}，预计${definition.days}日后完成。`]
    };
  }
  if (command.type !== 'recruit') fail('unsupported command');
  const owner = faction(state, command.factionId); const target = city(state, command.cityId); const officer = person(state, command.officerId);
  if (target.ownerFactionId !== owner.id || officer.factionId !== owner.id) fail('recruitment requires a friendly city and officer');
  if (officer.status !== 'alive' || getLiubiao196PersonAge(officer, state.date) < 16 || officer.health === 'severe') fail('the officer is not eligible to recruit');
  if (officer.cityId !== target.id) fail('recruitment requires an officer stationed in the target city');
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

// NPC 与系统内部结算复用同一命令实现，但不把玩家被俘态当作 NPC 执行资格。
function applyLiubiao196CommandInternal(
  state: Liubiao196State,
  command: Liubiao196Command,
  options: Readonly<{ playerGuard: boolean }> = { playerGuard: true }
): Liubiao196State {
  if (options.playerGuard && state.gameOutcome) fail('the game has ended in defeat and cannot be continued');
  if (options.playerGuard) {
    // scout-faction.factionId identifies the target, not the acting faction.
    const scopedFaction = command.type === 'scout-faction' ? null : 'factionId' in command ? command.factionId
      : 'fromFactionId' in command ? command.fromFactionId : null;
    if (scopedFaction !== null && scopedFaction !== state.playerFactionId) {
      fail('commands may only control the fixed player faction');
    }
  }
  assertNoCaptiveCommandActor(state, command, options.playerGuard);
  let next = applyLiubiao196CommandCore(state, command, options.playerGuard);
  const domesticExperienceCommands: readonly Liubiao196Command['type'][] = [
    'recruit', 'train-troops', 'develop-commerce', 'develop-agriculture',
    'fortify-city', 'pacify-city', 'levy-tax', 'build-facility'
  ];
  if (domesticExperienceCommands.includes(command.type) && next !== state && 'officerId' in command) {
    next = grantPersonExperience(next, [command.officerId]);
  }
  const logged = next.log.length > maxLogEntries ? { ...next, log: next.log.slice(-maxLogEntries) } : next;
  return refreshLiubiao196Intelligence(logged);
}

export function applyLiubiao196Command(state: Liubiao196State, command: Liubiao196Command): Liubiao196State {
  return applyLiubiao196CommandInternal(state, command);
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

function isValidShortageCohort(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const { q, efficiency, fractionalLoss } = value;
  if (typeof q !== 'number' || !Number.isFinite(q) || q < 0 || q > foodScaleParams.shortage.qMaximum) return false;
  if (typeof efficiency !== 'number' || !Number.isFinite(efficiency)
    || Math.abs(efficiency - liubiao196ShortageEfficiency(q)) > 1e-9) return false;
  return typeof fractionalLoss === 'number' && Number.isFinite(fractionalLoss)
    && fractionalLoss >= 0 && fractionalLoss < 1;
}

function isValidTroopShortage(value: unknown): boolean {
  if (!isRecord(value) || Object.keys(value).sort().join(',') !== 'cavalry,infantry,navy') return false;
  return ['infantry', 'cavalry', 'navy'].every((arm) => isValidShortageCohort(value[arm]));
}

function isValidGarrisonShortage(value: unknown): boolean {
  if (!isRecord(value) || Object.keys(value).sort().join(',') !== 'cavalry,fixed,infantry,navy') return false;
  return ['fixed', 'infantry', 'cavalry', 'navy'].every((cohort) => isValidShortageCohort(value[cohort]));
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

// R-MAP-005 主动谍报：接壤势力 = 目标势力至少一城与观察者势力任一城通过道路直连。
function isAdjacentFaction(state: Liubiao196State, observerFactionId: string, targetFactionId: string): boolean {
  const observerCityIds = new Set(state.cities.filter((city) => city.ownerFactionId === observerFactionId).map((city) => city.id));
  const targetCityIds = new Set(state.cities.filter((city) => city.ownerFactionId === targetFactionId).map((city) => city.id));
  return liubiao196Roads.some(([from, to]) =>
    observerCityIds.has(from) && targetCityIds.has(to) || observerCityIds.has(to) && targetCityIds.has(from));
}

function scoutRoadKey(observerFactionId: string, fromCityId: string, toCityId: string) {
  return `${observerFactionId}:${fromCityId}:${toCityId}`;
}

function sortScoutedRoads(roads: readonly Liubiao196ScoutedRoad[]) {
  return [...roads].sort((first, second) =>
    first.observerFactionId.localeCompare(second.observerFactionId)
    || first.fromCityId.localeCompare(second.fromCityId)
    || first.toCityId.localeCompare(second.toCityId));
}

export type Liubiao196ScoutPreview = Readonly<{
  factionId: string; factionName: string; available: boolean; disabledReason: string | null;
  cityIds: readonly string[];
  roads: readonly Readonly<{ fromCityId: string; toCityId: string; days: number }>[];
}>;

// 预览只从权威状态派生：玩家/接壤/可见/道路集合全部复用模拟侧既有判定，UI 不复制公式或数值。
export function getLiubiao196ScoutPreview(state: Liubiao196State, factionId: string): Liubiao196ScoutPreview {
  const target = state.factions.find((item) => item.id === factionId);
  const factionName = target?.name ?? factionId;
  const unavailable = (reason: string): Liubiao196ScoutPreview => ({ factionId, factionName, available: false, disabledReason: reason, cityIds: [], roads: [] });
  if (typeof factionId !== 'string' || !target) return unavailable('目标势力不存在');
  const observerFactionId = state.playerFactionId;
  if (!state.factions.some((item) => item.id === observerFactionId)) return unavailable('固定玩家势力不存在');
  if (factionId === observerFactionId) return unavailable('不能探听己方势力');
  if (!isAdjacentFaction(state, observerFactionId, factionId)) return unavailable('目标势力与己方不接壤');

  const visibleCityIds = getObserverVisibleCityIds(state, observerFactionId, null);
  const cityIds = state.cities
    .filter((city) => city.ownerFactionId === factionId && !visibleCityIds.has(city.id))
    .map((city) => city.id)
    .sort((first, second) => first.localeCompare(second));
  const relevantCityIds = new Set(state.cities
    .filter((city) => city.ownerFactionId === observerFactionId || city.ownerFactionId === factionId)
    .map((city) => city.id));
  const roads = liubiao196Roads
    .filter(([from, to]) => relevantCityIds.has(from) && relevantCityIds.has(to))
    .map(([from, to, days]) => ({
      fromCityId: from.localeCompare(to) <= 0 ? from : to,
      toCityId: from.localeCompare(to) <= 0 ? to : from,
      days
    }))
    .sort((first, second) => first.fromCityId.localeCompare(second.fromCityId) || first.toCityId.localeCompare(second.toCityId));
  return { factionId, factionName, available: true, disabledReason: null, cityIds, roads };
}

// 21.07 FR-4/U6：六类发起资格只读预览，与 getLiubiao196ScoutPreview 同构。
// 纯粹从权威状态派生资格与中文禁用原因；UI 仅渲染结果，不复制城数/盟约/去重等数值或规则副本。
export type Liubiao196ProposalPreview = Readonly<{
  action: Liubiao196DiplomacyAction; label: string; targetFactionId: string; targetFactionName: string;
  available: boolean; disabledReason: string | null;
}>;

export function getLiubiao196ProposalPreview(state: Liubiao196State, targetFactionId: string, action: Liubiao196DiplomacyAction): Liubiao196ProposalPreview {
  const playerFactionId = state.playerFactionId;
  const target = state.factions.find((item) => item.id === targetFactionId);
  const targetFactionName = target?.name ?? targetFactionId;
  const label = liubiao196DiplomacyActionLabel(action);
  const unavailable = (disabledReason: string): Liubiao196ProposalPreview => ({ action, label, targetFactionId, targetFactionName, available: false, disabledReason });
  if (!target) return unavailable('目标势力不存在');
  if (targetFactionId === playerFactionId) return unavailable('不能向己方势力发起外交提议');
  if (state.treaties.some((treaty) => treaty.fromFactionId === playerFactionId && treaty.toFactionId === targetFactionId && treaty.kind === action
    || treaty.fromFactionId === targetFactionId && treaty.toFactionId === playerFactionId && treaty.kind === action)) return unavailable('双方已有同类生效条约');
  if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === playerFactionId && proposal.toFactionId === targetFactionId && proposal.action === action)) return unavailable('已有同类待回应提议');
  if (action === 'truce' && hasActiveTruce(state, playerFactionId, targetFactionId)) return unavailable('已有未到期停战');
  if (action === 'submission' && state.cities.filter((city) => city.ownerFactionId === targetFactionId).length > 1) return unavailable('目标势力城池数超过 1，无法劝降');
  if (action === 'aid' && !state.treaties.some((treaty) => treaty.kind === 'alliance'
    && ((treaty.fromFactionId === playerFactionId && treaty.toFactionId === targetFactionId)
      || (treaty.fromFactionId === targetFactionId && treaty.toFactionId === playerFactionId)))) return unavailable('双方尚无结盟条约，无法借兵');
  // 21.08/21.10 FR-4/FR-5：与 propose-diplomacy 同判据的中文冷却禁用原因，剩余天数从持久化记录派生。
  const cooldown = diplomacyCooldownBlock(state, playerFactionId, targetFactionId, action);
  if (cooldown.blocked) return unavailable(cooldown.reason!);
  return { action, label, targetFactionId, targetFactionName, available: true, disabledReason: null };
}

// 21.10 切片 B / FR-5：即时外交动作的只读预览；提交命令复用同一冷却/资格判据，避免 UI 与 reducer 漂移。
export type Liubiao196InstantDiplomacyAction = 'gift' | 'break-treaty';
export type Liubiao196InstantDiplomacyPreview = Readonly<{
  action: Liubiao196InstantDiplomacyAction; label: string;
  targetFactionId: string; targetFactionName: string;
  available: boolean; disabledReason: string | null;
}>;
export function getLiubiao196InstantDiplomacyPreview(
  state: Liubiao196State, action: Liubiao196InstantDiplomacyAction, targetFactionId: string
): Liubiao196InstantDiplomacyPreview {
  const playerFactionId = state.playerFactionId;
  const target = state.factions.find((item) => item.id === targetFactionId);
  const targetFactionName = target?.name ?? targetFactionId;
  const label = action === 'gift' ? '赠礼' : '断交';
  const unavailable = (disabledReason: string): Liubiao196InstantDiplomacyPreview => ({
    action, label, targetFactionId, targetFactionName, available: false, disabledReason
  });
  if (!target) return unavailable('目标势力不存在');
  if (targetFactionId === playerFactionId) return unavailable('不能对己方势力办理即时外交');
  const cooldown = cooldownBlockForAction(state, playerFactionId, targetFactionId, action);
  if (cooldown.blocked) return unavailable(cooldown.reason!);
  if (action === 'gift') {
    if (faction(state, playerFactionId).resources.gold < diplomacyParams.giftCostGold) {
      return unavailable(`金钱不足 ${diplomacyParams.giftCostGold}`);
    }
  } else {
    const hasPermanentTreaty = state.treaties.some((treaty) => treatyKindOrder.includes(treaty.kind)
      && (treaty.fromFactionId === playerFactionId && treaty.toFactionId === targetFactionId
        || treaty.fromFactionId === targetFactionId && treaty.toFactionId === playerFactionId));
    if (!hasPermanentTreaty) return unavailable('双方没有可解除的永久条约');
  }
  return { action, label, targetFactionId, targetFactionName, available: true, disabledReason: null };
}

export type Liubiao196ScoutedRoadView = Readonly<{
  fromCityId: string; toCityId: string; scoutedFactionId: string; observedDate: Liubiao196Date;
  status: 'current' | 'recent' | 'expired';
  days: number | null; // 超过 90 日为 null：不返回天数
}>;

// 复用 R-MAP-004 的 30/90 时效：30 日内 current、31–90 日 recent、超过 90 日 expired 且不返回天数。
export function getLiubiao196ScoutedRoadsForObserver(state: Liubiao196State, observerFactionId: string): readonly Liubiao196ScoutedRoadView[] {
  return state.scoutedRoads
    .filter((road) => road.observerFactionId === observerFactionId)
    .map((road) => {
      const age = dateOrdinal(state.date) - dateOrdinal(road.observedDate);
      const status = age <= 30 ? 'current' as const : age <= 90 ? 'recent' as const : 'expired' as const;
      return {
        fromCityId: road.fromCityId, toCityId: road.toCityId, scoutedFactionId: road.scoutedFactionId,
        observedDate: road.observedDate, status, days: status === 'expired' ? null : road.days
      };
    })
    .sort((first, second) => first.fromCityId.localeCompare(second.fromCityId) || first.toCityId.localeCompare(second.toCityId));
}

function scoutFaction(state: Liubiao196State, command: Extract<Liubiao196Command, { type: 'scout-faction' }>): Liubiao196State {
  if (typeof command.factionId !== 'string' || command.factionId.length === 0) fail('scout-faction requires a faction id');
  const observerFactionId = state.playerFactionId;
  const observerFaction = state.factions.find((item) => item.id === observerFactionId);
  if (!observerFaction) fail('fixed player faction does not exist');
  const target = state.factions.find((item) => item.id === command.factionId);
  if (!target) fail('target faction does not exist');
  if (target.id === observerFactionId) fail('cannot scout own faction');
  if (!isAdjacentFaction(state, observerFactionId, target.id)) fail('target faction is not adjacent to the player faction');

  // 只对当前不可见城市写真实报告；可见城市由 refreshLiubiao196Intelligence 维持 own/adjacent 来源。
  const visibleCityIds = getObserverVisibleCityIds(state, observerFactionId, null);
  const reports = new Map(state.intelligenceReports
    .map((report) => [`${report.observerFactionId ?? ''}:${report.observerPersonId ?? ''}:${report.cityId}`, report] as const));
  let revealedCities = 0;
  for (const city of state.cities) {
    if (city.ownerFactionId !== target.id || visibleCityIds.has(city.id)) continue;
    reports.set(`${observerFactionId}::${city.id}`, {
      observerFactionId, observerPersonId: null, cityId: city.id, observedDate: state.date, source: 'scouted',
      ownerFactionName: target.name, population: city.population, land: city.land, fort: city.fort,
      fixedGarrison: city.fixedGarrison, movableGarrison: liubiao196TroopsTotal(city.movableGarrison)
    });
    revealedCities += 1;
  }

  // 玩家势力城市 ∪ 目标势力城市内的所有道路；同观察者同键只保留最新一条。
  const roads = new Map(state.scoutedRoads
    .map((road) => [scoutRoadKey(road.observerFactionId, road.fromCityId, road.toCityId), road] as const));
  const relevantCityIds = new Set(state.cities
    .filter((city) => city.ownerFactionId === observerFactionId || city.ownerFactionId === target.id)
    .map((city) => city.id));
  let revealedRoads = 0;
  for (const [first, second, days] of liubiao196Roads) {
    if (!relevantCityIds.has(first) || !relevantCityIds.has(second)) continue;
    const [fromCityId, toCityId] = first.localeCompare(second) <= 0 ? [first, second] : [second, first];
    roads.set(scoutRoadKey(observerFactionId, fromCityId, toCityId), {
      observerFactionId, scoutedFactionId: target.id, fromCityId, toCityId, days, observedDate: state.date
    });
    revealedRoads += 1;
  }
  return {
    ...state,
    intelligenceReports: [...reports.values()],
    scoutedRoads: sortScoutedRoads([...roads.values()]),
    log: [...state.log, `${observerFaction.name}势力对${target.name}施行谍报探听，揭示${revealedCities}座城市、${revealedRoads}条道路。`]
  };
}

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  // v4–v37 全部拒绝：旧尺度/无墓碑历史无法在不伪造历史的前提下安全迁移（用户裁决 B）。
  if (!isRecord(parsed) || parsed.version !== 38) throw new Error('Invalid Liubiao 196 save: unsupported version');
  const saveVersion = 38;
  parsed.version = 38;
  // v29 原生存档不得再含已移除的 lastRelieveDate；MUST 整档拒绝，不做静默忽略。
  if (saveVersion >= 29) {
    const nativeCities = parsed.cities;
    if (Array.isArray(nativeCities) && nativeCities.some((entry) => isRecord(entry)
      && isRecord(entry.civicWorks) && Object.prototype.hasOwnProperty.call(entry.civicWorks, 'lastRelieveDate'))) {
      throw new Error('Invalid Liubiao 196 save: v29 must not contain lastRelieveDate');
    }
  }
  // 26 -> 27：所有旧档显式注入空外交冷却列表，不推断历史冷却；v27 原生存档缺字段交由完整校验整档拒绝。
  if (saveVersion < 27) parsed.diplomacyCooldowns = [];
  // 30 -> 31：M-02 显式注入空围城列表与在途出征的士气/补给/发起日期缺省值；
  // MUST NOT 从历史存档推断未记录的战斗状态。v31 原生存档缺字段交由完整校验整档拒绝。
  if (saveVersion < 31) {
    parsed.sieges = [];
    if (Array.isArray(parsed.campaigns)) {
      for (const entry of parsed.campaigns) {
        if (!isRecord(entry)) invalid();
        if (entry.morale === undefined) entry.morale = liubiao196SiegeParams.initialMorale;
        if (entry.supplyStatus === undefined) entry.supplyStatus = 'carried';
        if (entry.launchDate === undefined) entry.launchDate = { ...(parsed.date as Liubiao196Date) };
      }
    }
  }
  // 31 -> 32：M-03 显式补齐权威 43 城/30 势力/32 人物目录，并注入空战争、和约、附庸与阶段目标状态。
  // 旧档的真实历史过程无法推断，只补新增目录种子与空关系；v32 原生存档缺字段或非法值整档拒绝。
  if (saveVersion < 32) {
    const defaults = createLiubiao196State(Number(parsed.seed));
    for (const key of ['cities', 'factions', 'persons'] as const) {
      const saved = parsed[key];
      if (!Array.isArray(saved)) invalid();
      const existing = new Set(saved.flatMap((entry) => isRecord(entry) && typeof entry.id === 'string' ? [entry.id] : []));
      for (const entry of defaults[key]) {
        if (!existing.has(entry.id)) saved.push(structuredClone(entry));
      }
      parsed[key] = saved;
    }
    parsed.wars = [];
    parsed.peaceProposals = [];
    parsed.vassalRelations = [];
    parsed.independenceRequests = [];
    parsed.stageGoals = structuredClone(defaults.stageGoals);
  }
  // 32 -> 33：M-04 显式补齐势力成长数值、城市设施与人物成长字段。
  // 旧档不推断历史研发/设施/经验，也不消费 [待确认] 的个性/特技归属；v33 原生存档缺字段或非法值整档拒绝。
  if (saveVersion < 33) {
    const defaults = createLiubiao196State(Number(parsed.seed));
    parsed.factionMeasures = structuredClone(defaults.factionMeasures);
    if (Array.isArray(parsed.cities)) {
      for (const entry of parsed.cities) {
        if (!isRecord(entry)) invalid();
        entry.facilities = [];
        entry.facilityProjects = [];
      }
    }
    if (Array.isArray(parsed.persons)) {
      for (const entry of parsed.persons) {
        if (!isRecord(entry)) invalid();
        entry.personality = null;
        entry.specialty = null;
        entry.traitSource = null;
        entry.experience = 0;
      }
    }
  }
  // 33 -> 34：Discovery 推断闭合。按 content/01_world.md §3.11 / §3.13 候选原值（用户 2026-12-13 授权）
  // 为缺字段或 null 的人物/城市注入推断归属；已存在非 null 值不改写，不猜测历史。
  // v34 原生存档缺字段或非法值交由完整校验整档拒绝。
  if (saveVersion < 34) {
    if (Array.isArray(parsed.cities)) {
      for (const entry of parsed.cities) {
        if (!isRecord(entry)) invalid();
        if (!('specialty' in entry) || entry.specialty === null || entry.specialty === undefined) {
          entry.specialty = inferredCitySpecialty(String(entry.id));
        }
      }
    }
    if (Array.isArray(parsed.persons)) {
      for (const entry of parsed.persons) {
        if (!isRecord(entry)) invalid();
        if (!('personality' in entry) || entry.personality === null || entry.personality === undefined) {
          const traits = inferredPersonTraits(String(entry.id));
          entry.personality = traits.personality;
          entry.specialty = traits.specialty;
          entry.traitSource = traits.traitSource;
        }
      }
    }
  }
  // 34 -> 35：迁移只记录当前可见的疲劳/兵力基线，不推测历史出发状态，也不补扣粮草或增加行军日。
  // 旧在途实体采用非冬季快照；关键节点既往原因无法恢复，因此消费集为空且没有待决选择。
  if (saveVersion < 35) {
    if (Array.isArray(parsed.cities)) {
      for (const entry of parsed.cities) {
        if (!isRecord(entry)) invalid();
        entry.campaignFatigue = 0;
        entry.campaignFatigueRecoveryProgress = 0;
      }
    }
    if (Array.isArray(parsed.campaigns)) {
      for (const entry of parsed.campaigns) {
        if (!isRecord(entry)
          || !isIntegerInRange(entry.infantry, 0, Number.MAX_SAFE_INTEGER)
          || !isIntegerInRange(entry.cavalry, 0, Number.MAX_SAFE_INTEGER)
          || !isIntegerInRange(entry.navy, 0, Number.MAX_SAFE_INTEGER)) invalid();
        const currentTroops = Number(entry.infantry) + Number(entry.cavalry) + Number(entry.navy);
        if (currentTroops < 1) invalid();
        entry.winterLaunch = false;
        entry.withdrawalBaselineTroops = currentTroops;
      }
    }
    if (Array.isArray(parsed.sieges)) {
      for (const entry of parsed.sieges) {
        if (!isRecord(entry)
          || !isIntegerInRange(entry.infantry, 0, Number.MAX_SAFE_INTEGER)
          || !isIntegerInRange(entry.cavalry, 0, Number.MAX_SAFE_INTEGER)
          || !isIntegerInRange(entry.navy, 0, Number.MAX_SAFE_INTEGER)) invalid();
        const currentTroops = Number(entry.infantry) + Number(entry.cavalry) + Number(entry.navy);
        if (currentTroops < 1) invalid();
        entry.winterLaunch = false;
        entry.winterSiegeEntry = false;
        entry.withdrawalBaselineTroops = currentTroops;
        entry.consecutiveSetbacks = 0;
        entry.consumedKeyNodes = [];
      }
    }
    parsed.pendingSiegeDecision = null;
  }
  // 35 -> 36: replace the legacy singleton with an independently keyed queue.
  // Existing choices and their blocking report are migrated without merging sieges.
  if (saveVersion < 36) {
    if (!Object.hasOwn(parsed, 'pendingSiegeDecision')) invalid();
    const previous = parsed.pendingSiegeDecision;
    parsed.pendingSiegeDecisions = previous === null ? [] : [previous];
    if (isRecord(previous) && Array.isArray(parsed.notifications)) {
      parsed.notifications = parsed.notifications.map((notice) => isRecord(notice)
        && notice.id === `siege-${String(previous.siegeId)}-${String(previous.siegeDay)}`
        && notice.siegeDecision === undefined
        ? { ...notice, siegeDecision: previous } : notice);
    }
    delete parsed.pendingSiegeDecision;
  }
  // 25 -> 26：所有旧档显式注入空停战列表，不推断历史停战；v26 原生存档缺字段交由完整校验整档拒绝。
  if (saveVersion < 26) parsed.truces = [];
  // 23 -> 24：旧档没有主动谍报记录，注入空数组；v24 原生存档的字段交由后面的完整校验。
  if (saveVersion < 24) parsed.scoutedRoads = [];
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
  const savedSieges = parsed.sieges;
  const savedTransfers = saveVersion < 15 ? [] : parsed.transfers;
  const savedPersonTransfers = saveVersion < 16 ? [] : parsed.personTransfers;
  const savedProposals = parsed.proposals;
  const savedTreaties = saveVersion < 7 ? [] : parsed.treaties;
  const savedNotifications = parsed.notifications;
  const savedLog = parsed.log;
  const savedFactionMeasures = parsed.factionMeasures;
  if (!Array.isArray(savedFactions) || !Array.isArray(savedCities) || !Array.isArray(savedPersons) || !Array.isArray(savedPersonRelations) || !Array.isArray(savedPoliticalBlocs) || !Array.isArray(savedArmies) || !Array.isArray(savedCampaigns) || !Array.isArray(savedSieges) || !Array.isArray(savedTransfers) || !Array.isArray(savedPersonTransfers) || !Array.isArray(savedProposals) || !Array.isArray(savedTreaties) || !Array.isArray(savedNotifications) || !Array.isArray(savedLog) || !Array.isArray(parsed.intelligenceReports)
    || !Array.isArray(savedFactions) || !Array.isArray(savedFactionMeasures)) invalid();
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
  if (saveVersion < 30) {
    if (typeof parsed.playerPersonId !== 'string') {
      throw new Error('Invalid Liubiao 196 save: legacy player person reference is missing or invalid');
    }
    const legacyPlayer = savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.playerPersonId);
    if (!isRecord(legacyPlayer)) {
      throw new Error('Invalid Liubiao 196 save: legacy player person reference does not exist');
    }
    if (legacyPlayer.status !== 'alive') {
      throw new Error('Invalid Liubiao 196 save: legacy player person is deceased');
    }
    if (typeof legacyPlayer.factionId !== 'string') {
      throw new Error('Invalid Liubiao 196 save: legacy player person has no faction');
    }
    const mappedFaction = savedFactions.find((entry) => isRecord(entry) && entry.id === legacyPlayer.factionId);
    if (!isRecord(mappedFaction)) {
      throw new Error('Invalid Liubiao 196 save: legacy player faction reference is invalid');
    }
    parsed.playerFactionId = legacyPlayer.factionId;
    const playerCityCount = savedCities.filter((entry) => isRecord(entry) && entry.ownerFactionId === legacyPlayer.factionId).length;
    parsed.gameOutcome = playerCityCount === 0
      ? { result: 'defeat', reason: 'last-city-lost', date: { ...(parsed.date as Liubiao196Date) } }
      : null;
    const legacyPlayerName = typeof legacyPlayer.name === 'string' ? legacyPlayer.name : '';
    parsed.notifications = savedNotifications.filter((entry) => {
      if (!isRecord(entry)) return false;
      const noticeId = typeof entry.id === 'string' ? entry.id : '';
      const title = typeof entry.title === 'string' ? entry.title : '';
      const referencesLegacyPlayer = entry.personId === parsed.playerPersonId
        || noticeId.includes(String(parsed.playerPersonId))
        || (legacyPlayerName.length > 0 && title.includes(legacyPlayerName));
      if (entry.kind === 'succession-choice') return false;
      if (entry.kind === 'person-event' && referencesLegacyPlayer) return false;
      if (entry.kind === 'ambition-complete' && referencesLegacyPlayer) return false;
      if (referencesLegacyPlayer && /ransom|赎金|death|死亡|succession|继承/i.test(`${noticeId} ${title}`)) return false;
      return true;
    });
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
  // 22 -> 23：对每名既存人物显式注入 captive:null，保留其余字段、顺序与状态。
  // MUST NOT 推断旧档的俘虏/浪人身份；v23 原生存档缺 captive 交由后面的完整校验整档拒绝。
  if (saveVersion < 23) {
    for (const entry of savedPersons) {
      if (!isRecord(entry)) invalid();
      entry.captive = null;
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
  if (saveVersion < 30 && typeof parsed.playerPersonId !== 'string') {
    throw new Error('Invalid Liubiao 196 save: legacy player person reference is missing or invalid');
  }
  if (saveVersion >= 30 && (typeof parsed.playerFactionId !== 'string' || typeof parsed.playerPersonId !== 'string'
    || !('gameOutcome' in parsed))) invalid();
  if (parsed.rulerPersonId !== null && typeof parsed.rulerPersonId !== 'string'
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
  const retiredFactionIds = new Set<string>();
  if (!Array.isArray(parsed.retiredFactionIds)) invalid();
  for (const entry of parsed.retiredFactionIds) {
    if (typeof entry !== 'string' || !entry || retiredFactionIds.has(entry) || factionIds.has(entry)) invalid();
    retiredFactionIds.add(entry);
  }
  const isKnownFactionReference = (value: unknown) => typeof value === 'string'
    && (factionIds.has(value) || retiredFactionIds.has(value));
  const isActiveFactionReference = (value: unknown) => typeof value === 'string' && factionIds.has(value);
  const factionMeasureIds = new Set<string>();
  for (const entry of savedFactionMeasures) {
    if (!isRecord(entry) || typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId)
      || factionMeasureIds.has(entry.factionId)) invalid();
    if (!isIntegerInRange(entry.reputation, 0, 100) || !isIntegerInRange(entry.stability, 0, 100)) invalid();
    if (!isRecord(entry.completedResearch)
      || ![entry.completedResearch.military, entry.completedResearch.domestic].every((value) => isIntegerInRange(value, 0, 3))) invalid();
    if (entry.research !== null) {
      const research = entry.research;
      if (!isRecord(research) || research.factionId !== entry.factionId
        || !['military', 'domestic'].includes(String(research.line))
        || !isIntegerInRange(research.level, 1, 3)
        || !isValidDate(research.startDate) || !isValidDate(research.completionDate)
        || dateOrdinal(research.completionDate) < dateOrdinal(research.startDate)
        || Number(research.level) <= Number(entry.completedResearch[String(research.line) as 'military' | 'domestic'])) invalid();
    }
    factionMeasureIds.add(entry.factionId);
  }
  if (factionMeasureIds.size !== factionIds.size) invalid();

  // 24 -> 25：旧档为每座城市注入空方向，不推断历史选择。
  if (saveVersion < 25) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      entry.developmentFocus = null;
    }
  }
  // 27 -> 28：旧档城市民生修正明确初始化为 0，不推断历史状态；v28 原生档缺字段不补齐。
  if (saveVersion < 28) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      entry.welfare = 0;
    }
  }
  // 28 -> 29：安民合并为单一冷却。旧档 lastPacifyDate/lastRelieveDate 取按日期序数较晚者，
  // 写入唯一 lastPacifyDate 并删除 lastRelieveDate；其余字段交由后续完整加载校验。
  // 这是显式声明的非零行为变化：旧档安民重新可用日不得早于任一旧动作的可用日。
  if (saveVersion < 29) {
    for (const entry of savedCities) {
      if (!isRecord(entry)) invalid();
      const works = entry.civicWorks;
      if (!isRecord(works)) continue;
      const oldPacify = works.lastPacifyDate;
      const oldRelieve = works.lastRelieveDate;
      if (oldPacify !== undefined && !isValidDate(oldPacify)) invalid();
      if (oldRelieve !== undefined && !isValidDate(oldRelieve)) invalid();
      if (oldRelieve !== undefined && (oldPacify === undefined || dateOrdinal(oldRelieve) > dateOrdinal(oldPacify))) {
        works.lastPacifyDate = { ...oldRelieve };
      }
      delete works.lastRelieveDate;
    }
  }
  const cityIds = new Set<string>();
  for (const entry of savedCities) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || cityIds.has(entry.id) || typeof entry.name !== 'string') invalid();
    if (entry.developmentFocus !== null && entry.developmentFocus !== 'commerce' && entry.developmentFocus !== 'agriculture') invalid();
    if (!liubiao196RegionIds.includes(String(entry.region)) || typeof entry.ownerFactionId !== 'string' || !factionIds.has(entry.ownerFactionId)) invalid();
    if (![entry.x, entry.y].every((value) => typeof value === 'number' && Number.isFinite(value))) invalid();
    if (!isIntegerInRange(entry.population, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.agriculture, domesticDevelopmentParams.agriculture.initialLevel, domesticDevelopmentParams.agriculture.maxLevel) || !isIntegerInRange(entry.welfare, liubiao196CivicParams.minWelfare, liubiao196CivicParams.maxWelfare) || !isIntegerInRange(entry.fort, 0, 100)) invalid();
    if (typeof entry.mobilizedPopulationPercent !== 'number' || !Number.isFinite(entry.mobilizedPopulationPercent) || entry.mobilizedPopulationPercent < 0 || entry.mobilizedPopulationPercent > liubiao196MaxMobilizedPopulationPercent) invalid();
    if (!isRecord(entry.movableGarrison)
      || !isIntegerInRange(entry.movableGarrison.infantry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.cavalry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.navy, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)
      || !isValidGarrisonShortage(entry.garrisonShortage)) invalid();
    const civicWorks = entry.civicWorks;
    if (!isIntegerInRange(entry.training, liubiao196TrainingParams.min, liubiao196TrainingParams.max)
      || !isIntegerInRange(entry.campaignFatigue, 0, campaignParameters.fatigueMaximum)
      || !isIntegerInRange(entry.campaignFatigueRecoveryProgress, 0, campaignParameters.fatigueRecoveryIntervalDays - 1)
      || entry.campaignFatigue === 0 && entry.campaignFatigueRecoveryProgress !== 0
      || !isRecord(civicWorks)) invalid();
    for (const key of ['lastPacifyDate', 'lastLevyDate', 'lastTrainDate'] as const) {
      const recorded = civicWorks[key];
      if (recorded !== undefined && (!isValidDate(recorded) || dateOrdinal(recorded) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
    }
    const cityWorks = entry.cityWorks;
    if (!isRecord(cityWorks)) invalid();
    for (const key of ['lastDevelopDate', 'lastAgricultureDate', 'lastFortifyDate'] as const) {
      const recorded = cityWorks[key];
      if (recorded !== undefined && (!isValidDate(recorded) || dateOrdinal(recorded) > dateOrdinal(parsed.date as Liubiao196Date))) invalid();
    }
    // [状态: 推断] v34：逐城特产结构合法即可；目录负责开局/迁移注入，校验不强制匹配目录
    // （测试夹具与后续合法切片可构造非目录归属）。null/缺省表示无特产。
    if (entry.specialty !== undefined && entry.specialty !== null) {
      if (!isRecord(entry.specialty) || !['gold', 'food'].includes(String(entry.specialty.kind))
        || !isIntegerInRange(entry.specialty.bonusPercent, 0, 100)) invalid();
    }
    if (!Array.isArray(entry.facilities) || !Array.isArray(entry.facilityProjects)) invalid();
    const facilityKinds = new Set<string>();
    const facilityIds = new Set<string>();
    for (const facility of entry.facilities) {
      if (!isRecord(facility) || typeof facility.id !== 'string' || facilityIds.has(facility.id)
        || facility.cityId !== entry.id || !liubiao196FacilityCatalog.some((definition) => definition.kind === facility.kind)
        || !isValidDate(facility.completedDate) || dateOrdinal(facility.completedDate) > dateOrdinal(parsed.date as Liubiao196Date)) invalid();
      facilityIds.add(facility.id);
      facilityKinds.add(String(facility.kind));
    }
    for (const project of entry.facilityProjects) {
      if (!isRecord(project) || typeof project.id !== 'string' || facilityIds.has(project.id)
        || project.cityId !== entry.id || typeof project.officerId !== 'string'
        || !liubiao196FacilityCatalog.some((definition) => definition.kind === project.kind)
        || !isValidDate(project.startDate) || !isValidDate(project.completionDate)
        || dateOrdinal(project.completionDate) < dateOrdinal(project.startDate)) invalid();
      facilityIds.add(project.id);
      if (facilityKinds.has(String(project.kind))) invalid();
      facilityKinds.add(String(project.kind));
    }
    if (facilityKinds.size > liubiao196FacilitySlots) invalid();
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
    // v23：factionId 为 null 仅表示无所属人物；非空必须引用现存势力。captive 必须显式存在（null 或合法对象）。
    if (entry.factionId !== null && (typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId))
      || typeof entry.cityId !== 'string' || !cityIds.has(entry.cityId)) invalid();
    if (!('captive' in entry) || (entry.captive !== null && !isRecord(entry.captive))) invalid();
    if (isRecord(entry.captive)) {
      const captive = entry.captive;
      if (typeof captive.byFactionId !== 'string' || !factionIds.has(captive.byFactionId)
        || typeof captive.cityId !== 'string' || !cityIds.has(captive.cityId)
        || !isValidDate(captive.sinceDate) || dateOrdinal(captive.sinceDate) > dateOrdinal(parsed.date as Liubiao196Date)
        || captive.cityId !== entry.cityId) invalid();
    }
    if (entry.factionId === null && entry.office !== 'none') invalid();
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
    if (![null, '勇猛', '多谋', '谨慎', '仁厚'].includes(entry.personality as string | null)
      || ![null, '骑将', '水将', '枪将', '守将', '无'].includes(entry.specialty as string | null)
      || ![null, 'verified'].includes(entry.traitSource as string | null)
      || !isIntegerInRange(entry.experience, 0, 9)) invalid();
    const hasVerifiedTrait = entry.personality !== null || entry.specialty !== null;
    if (hasVerifiedTrait !== (entry.traitSource === 'verified')) invalid();
    // 推断目录只负责开局与旧档迁移注入；存档校验只保证值域与 traitSource 一致性，
    // 不强制数值等于目录（人物可由测试夹具或后续合法切片构造非目录归属）。
    personIds.add(entry.id);
  }
  const officeSeats = new Set<string>();
  for (const entry of savedPersons) {
    if (!isRecord(entry) || entry.office === 'none') continue;
    const seat = entry.office === 'administrator'
      ? `${entry.factionId}:administrator:${entry.cityId}`
      : `${entry.factionId}:${String(entry.office)}`;
    if (officeSeats.has(seat)) invalid();
    officeSeats.add(seat);
  }
  // v23：合法的空 factionId 只用于无所属人物：不得作为势力君主、太守（office 校验已覆盖）、
  // 在途人物调动或出征主副将引用。引用闭包必须完整，否则整档拒绝。
  const factionlessForbiddenRefs = new Set<string>();
  for (const entry of savedFactions) {
    if (!isRecord(entry)) continue;
    if (typeof entry.rulerPersonId === 'string') factionlessForbiddenRefs.add(entry.rulerPersonId);
    if (typeof entry.designatedHeirPersonId === 'string') factionlessForbiddenRefs.add(entry.designatedHeirPersonId);
  }
  for (const entry of savedPersonTransfers) {
    if (isRecord(entry) && typeof entry.personId === 'string') factionlessForbiddenRefs.add(entry.personId);
  }
  for (const entry of savedCampaigns) {
    if (!isRecord(entry)) continue;
    if (typeof entry.commanderId === 'string') factionlessForbiddenRefs.add(entry.commanderId);
    if (typeof entry.deputyId === 'string') factionlessForbiddenRefs.add(entry.deputyId);
  }
  if (savedPersons.some((entry) => isRecord(entry) && entry.factionId === null && factionlessForbiddenRefs.has(String(entry.id)))) invalid();
  if (saveVersion < 30) {
    const legacyPlayer = savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.playerPersonId);
    if (!isRecord(legacyPlayer)) {
      throw new Error('Invalid Liubiao 196 save: legacy player person reference does not exist');
    }
    if (legacyPlayer.status !== 'alive') {
      throw new Error('Invalid Liubiao 196 save: legacy player person is deceased');
    }
    if (typeof legacyPlayer.factionId !== 'string') {
      throw new Error('Invalid Liubiao 196 save: legacy player person has no faction');
    }
    const mappedFaction = savedFactions.find((entry) => isRecord(entry) && entry.id === legacyPlayer.factionId);
    if (!isRecord(mappedFaction)) {
      throw new Error('Invalid Liubiao 196 save: legacy player faction reference is invalid');
    }
    parsed.playerFactionId = legacyPlayer.factionId;
    parsed.playerPersonId = typeof mappedFaction.rulerPersonId === 'string'
      && savedPersons.some((entry) => isRecord(entry) && entry.id === mappedFaction.rulerPersonId && entry.status === 'alive')
      ? mappedFaction.rulerPersonId : legacyPlayer.id;
    parsed.rulerPersonId = typeof mappedFaction.rulerPersonId === 'string' ? mappedFaction.rulerPersonId : null;
    parsed.designatedHeirPersonId = typeof mappedFaction.designatedHeirPersonId === 'string' ? mappedFaction.designatedHeirPersonId : null;
    parsed.ambition = {
      id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: { ...(parsed.date as Liubiao196Date) }
    };
  }
  const savedRulerPersonId = parsed.rulerPersonId;
  if (savedRulerPersonId !== null && (typeof savedRulerPersonId !== 'string' || !personIds.has(savedRulerPersonId)
    || !savedPersons.some((entry) => isRecord(entry) && entry.id === savedRulerPersonId && entry.status === 'alive'))) invalid();
  const savedPlayerPersonId = parsed.playerPersonId;
  if (typeof savedPlayerPersonId !== 'string' || !personIds.has(savedPlayerPersonId) || saveVersion < 30 && !hasPendingSuccession
    && !savedPersons.some((entry) => isRecord(entry) && entry.id === savedPlayerPersonId && entry.status === 'alive')) invalid();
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
  if (parsed.designatedHeirPersonId !== null && (!isRecord(designatedHeir) || designatedHeir.status !== 'alive' || designatedHeir.factionId !== parsed.playerFactionId)) invalid();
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
    if (!road) invalid();
    const maximumTravelDays = entry.winterLaunch === true
      ? Math.ceil(road[2] * campaignParameters.marchMultiplierNumerator / campaignParameters.marchMultiplierDenominator)
      : road[2];
    if (!isIntegerInRange(entry.remainingDays, 1, maximumTravelDays)) invalid();
    if (saveVersion >= 31) {
      if (!isIntegerInRange(entry.morale, 0, 100)
        || !['carried', 'resupplied', 'interrupted', 'starving'].includes(String(entry.supplyStatus))
        || !isValidDate(entry.launchDate)) invalid();
    }
    if (saveVersion >= 35) {
      const currentTroops = Number(entry.infantry) + Number(entry.cavalry) + Number(entry.navy);
      if (typeof entry.winterLaunch !== 'boolean'
        || !isIntegerInRange(entry.withdrawalBaselineTroops, currentTroops, Number.MAX_SAFE_INTEGER)) invalid();
    }
    if (!isValidTroopShortage(entry.shortage)) invalid();
    campaignIds.add(entry.id);
  }

  const siegeIds = new Set<string>();
  for (const entry of savedSieges) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || siegeIds.has(entry.id)) invalid();
    if (typeof entry.campaignId !== 'string' || typeof entry.factionId !== 'string' || !factionIds.has(entry.factionId)
      || typeof entry.defenderFactionId !== 'string' || !factionIds.has(entry.defenderFactionId)
      || entry.factionId === entry.defenderFactionId) invalid();
    if (typeof entry.fromCityId !== 'string' || !cityIds.has(entry.fromCityId)
      || typeof entry.targetCityId !== 'string' || !cityIds.has(entry.targetCityId)
      || typeof entry.commanderId !== 'string' || !personIds.has(entry.commanderId)
      || entry.deputyId !== null && (typeof entry.deputyId !== 'string' || !personIds.has(entry.deputyId))) invalid();
    if (![entry.infantry, entry.cavalry, entry.navy].every((value) => isIntegerInRange(value, 0, Number.MAX_SAFE_INTEGER))
      || liubiao196TroopsTotal({ infantry: entry.infantry as number, cavalry: entry.cavalry as number, navy: entry.navy as number }) <= 0
      || !isIntegerInRange(entry.trainingAtLaunch, liubiao196TrainingParams.min, liubiao196TrainingParams.max)
      || !isIntegerInRange(entry.morale, 0, 100)
      || !['carried', 'resupplied', 'interrupted', 'starving'].includes(String(entry.supplyStatus))
      || !isValidDate(entry.startDate) || !isIntegerInRange(entry.day, 0, liubiao196SiegeParams.maxDays - 1)) invalid();
    const currentTroops = Number(entry.infantry) + Number(entry.cavalry) + Number(entry.navy);
    if (typeof entry.winterLaunch !== 'boolean' || typeof entry.winterSiegeEntry !== 'boolean'
      || saveVersion >= 35
        && (!isIntegerInRange(entry.withdrawalBaselineTroops, currentTroops, Number.MAX_SAFE_INTEGER)
          || !isIntegerInRange(entry.consecutiveSetbacks, 0, Number.MAX_SAFE_INTEGER)
          || !Array.isArray(entry.consumedKeyNodes))) invalid();
    const consumedKeys = new Set<string>();
    for (const node of Array.isArray(entry.consumedKeyNodes) ? entry.consumedKeyNodes : []) {
      if (!isRecord(node) || !isIntegerInRange(node.siegeDay, 1, Number(entry.day))
        || typeof node.reason !== 'string'
        || !['attacker-setback', 'siege-day', 'low-morale', 'troop-loss'].includes(node.reason)) invalid();
      const key = `${node.siegeDay}:${node.reason}`;
      if (consumedKeys.has(key)) invalid();
      consumedKeys.add(key);
    }
    if (!isValidTroopShortage(entry.shortage)) invalid();
    siegeIds.add(entry.id);
  }

  const pendingDecisions = parsed.pendingSiegeDecisions;
  if (!Array.isArray(pendingDecisions)) invalid();
  const pendingKeys = new Set<string>();
  for (const pending of pendingDecisions) {
    if (!isRecord(pending) || Object.keys(pending).sort().join(',') !== 'reasons,siegeDay,siegeId'
      || typeof pending.siegeId !== 'string' || !isIntegerInRange(pending.siegeDay, 1, liubiao196SiegeParams.maxDays)
      || !Array.isArray(pending.reasons) || pending.reasons.length === 0
      || !pending.reasons.every((reason: unknown) =>
        typeof reason === 'string' && ['attacker-setback', 'siege-day', 'low-morale', 'troop-loss'].includes(reason))
      || new Set(pending.reasons as readonly string[]).size !== pending.reasons.length) invalid();
    const pendingKey = `${pending.siegeId}:${pending.siegeDay}`;
    if (pendingKeys.has(pendingKey)) invalid();
    pendingKeys.add(pendingKey);
    const pendingSiege = savedSieges.find((siege) => isRecord(siege) && siege.id === pending.siegeId);
    if (!isRecord(pendingSiege) || pendingSiege.factionId !== parsed.playerFactionId
      || pendingSiege.day !== pending.siegeDay) invalid();
    const sameRoundReasons = (pendingSiege.consumedKeyNodes as readonly Record<string, unknown>[])
      .filter((node) => node.siegeDay === pending.siegeDay).map((node) => node.reason).sort();
    if (sameRoundReasons.join(',') !== [...pending.reasons as readonly string[]].sort().join(',')) invalid();
    const notice = Array.isArray(parsed.notifications)
      ? parsed.notifications.find((item) => isRecord(item) && item.id === `siege-${pending.siegeId}-${pending.siegeDay}`)
      : undefined;
    if (!isRecord(notice) || !isRecord(notice.siegeDecision)
      || notice.siegeDecision.siegeId !== pending.siegeId
      || notice.siegeDecision.siegeDay !== pending.siegeDay
      || !Array.isArray(notice.siegeDecision.reasons)
      || !notice.siegeDecision.reasons.every((reason: unknown) =>
        typeof reason === 'string' && ['attacker-setback', 'siege-day', 'low-morale', 'troop-loss'].includes(reason))
      || [...notice.siegeDecision.reasons].sort().join(',') !== sameRoundReasons.join(',')
      || notice.pause !== true || notice.kind !== 'battle-complete'
      || !isRecord(notice.battleReport) || notice.battleReport.kind !== 'siege'
      || notice.battleReport.won !== false || notice.battleReport.siegeDay !== pending.siegeDay
      || notice.battleReport.attackerFactionId !== pendingSiege.factionId
      || notice.battleReport.defenderFactionId !== pendingSiege.defenderFactionId
      || notice.battleReport.fromCityId !== pendingSiege.fromCityId
      || notice.battleReport.targetCityId !== pendingSiege.targetCityId
      || notice.battleReport.commanderId !== pendingSiege.commanderId
      || notice.battleReport.deputyId !== pendingSiege.deputyId) invalid();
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
      || !isIntegerInRange(entry.remainingDays, 1, routeDays)
      || !isValidTroopShortage(entry.shortage)) invalid();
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
      routeDays += getLiubiao196RoadDays(previousCityId!, nextCityId!, 'person')!;
    }
    if (!isIntegerInRange(entry.remainingDays, 1, routeDays)) invalid();
    personTransferIds.add(entry.id);
    travelingPersonIds.add(entry.personId);
  }

  const proposalIds = new Set<string>();
  for (const entry of savedProposals) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || proposalIds.has(entry.id)) invalid();
    if (typeof entry.fromFactionId !== 'string' || !isKnownFactionReference(entry.fromFactionId)
      || typeof entry.toFactionId !== 'string' || !isKnownFactionReference(entry.toFactionId)) invalid();
    if (entry.status === 'pending' && (!isActiveFactionReference(entry.fromFactionId) || !isActiveFactionReference(entry.toFactionId))) invalid();
    if (!(liubiao196DiplomacyActions as readonly string[]).includes(String(entry.action)) || !['pending', 'withdrawn', 'expired', 'accepted', 'rejected'].includes(String(entry.status))) invalid();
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
    // 21.07 FR-3/FR-6：玩家发起的提议由 NPC 在第 7 日结算为 accepted/rejected（合法 v24 状态），必须能存读往返。
    // 仅拒绝「两端同为玩家势力或同为非玩家势力」的结算记录；原有对伪造外来结算的拒绝全部保留，零放松。
    const settledProposal = entry.status === 'accepted' || entry.status === 'rejected';
    if (settledProposal && (entry.fromFactionId === parsed.playerFactionId) === (entry.toFactionId === parsed.playerFactionId)) {
      const npcToNpcResult = entry.fromFactionId !== parsed.playerFactionId
        && entry.toFactionId !== parsed.playerFactionId && String(entry.id).startsWith('proposal-npc-');
      if (!npcToNpcResult) invalid();
    }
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

  // 21.09 FR-2：停战整档校验独立于条约，任一失败即整档拒绝；不与 treaties 的条约一致性混同。
  const savedTruces = parsed.truces;
  if (!Array.isArray(savedTruces)) invalid();
  const trucePairs = new Set<string>();
  const currentOrdinal = dateOrdinal(parsed.date as Liubiao196Date);
  for (const entry of savedTruces) {
    if (!isRecord(entry)) invalid();
    const keys = Object.keys(entry).sort().join(',');
    if (keys !== 'effectiveDate,expiresDate,factionAId,factionBId,remainingDays') invalid();
    if (typeof entry.factionAId !== 'string' || typeof entry.factionBId !== 'string'
      || !isKnownFactionReference(entry.factionAId) || !isKnownFactionReference(entry.factionBId)
      || entry.factionAId === entry.factionBId
      || entry.factionAId.localeCompare(entry.factionBId) >= 0) invalid();
    if (!isValidDate(entry.effectiveDate) || !isValidDate(entry.expiresDate)) invalid();
    const effectiveOrdinal = dateOrdinal(entry.effectiveDate);
    const expiresOrdinal = dateOrdinal(entry.expiresDate);
    if (effectiveOrdinal > currentOrdinal || expiresOrdinal - effectiveOrdinal !== liubiao196TruceDurationDays.initialRemainingDays
      || expiresOrdinal <= currentOrdinal) invalid();
    if (!isIntegerInRange(entry.remainingDays, 1, Number.MAX_SAFE_INTEGER)
      || entry.remainingDays !== expiresOrdinal - currentOrdinal) invalid();
    const pairKey = `${entry.factionAId}:${entry.factionBId}`;
    if (trucePairs.has(pairKey)) invalid();
    trucePairs.add(pairKey);
  }

  // 21.08/21.10 FR-4/§6：外交冷却整档校验独立于停战，形状/引用/字典序/动作/日期/重复键/排序任一失败即整档拒绝。
  const savedDiplomacyCooldowns = parsed.diplomacyCooldowns;
  if (!Array.isArray(savedDiplomacyCooldowns)) invalid();
  const diplomacyCooldownKeys = new Set<string>();
  let previousCooldown: Liubiao196DiplomacyCooldown | null = null;
  for (const entry of savedDiplomacyCooldowns) {
    if (!isRecord(entry)) invalid();
    if (Object.keys(entry).sort().join(',') !== 'action,factionAId,factionBId,lastUsedDate,treatyKinds') invalid();
    if (typeof entry.factionAId !== 'string' || typeof entry.factionBId !== 'string'
      || !isKnownFactionReference(entry.factionAId) || !isKnownFactionReference(entry.factionBId)
      || entry.factionAId === entry.factionBId
      || entry.factionAId.localeCompare(entry.factionBId) >= 0) invalid();
    if (!['gift', 'submission', 'aid', 'break-treaty'].includes(String(entry.action))) invalid();
    if (!Array.isArray(entry.treatyKinds)
      || !entry.treatyKinds.every((kind: unknown) => ['peace', 'alliance', 'marriage'].includes(String(kind)))) invalid();
    // 切片 A：submission/aid 与切片 B 的 gift 恒空；断交记录必须含至少一类实际解除的永久条约。
    if ((entry.action === 'submission' || entry.action === 'aid' || entry.action === 'gift') && entry.treatyKinds.length !== 0) invalid();
    if (entry.action === 'break-treaty') {
      if ((entry.treatyKinds as readonly string[]).length === 0) invalid();
      if (new Set(entry.treatyKinds as readonly string[]).size !== (entry.treatyKinds as readonly string[]).length) invalid();
    }
    if (!isValidDate(entry.lastUsedDate) || dateOrdinal(entry.lastUsedDate as Liubiao196Date) > currentOrdinal) invalid();
    const key = `${entry.factionAId}:${entry.factionBId}:${entry.action}`;
    if (diplomacyCooldownKeys.has(key)) invalid();
    diplomacyCooldownKeys.add(key);
    if (previousCooldown && (
      entry.factionAId.localeCompare(previousCooldown.factionAId) < 0
      || entry.factionAId === previousCooldown.factionAId && entry.factionBId.localeCompare(previousCooldown.factionBId) < 0
      || entry.factionAId === previousCooldown.factionAId && entry.factionBId === previousCooldown.factionBId
        && String(entry.action).localeCompare(previousCooldown.action) < 0
    )) invalid();
    previousCooldown = entry as unknown as Liubiao196DiplomacyCooldown;
  }

  const notificationIds = new Set<string>();
  for (const entry of savedNotifications) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || notificationIds.has(entry.id) || typeof entry.title !== 'string') invalid();
    if (!['battle-complete', 'diplomacy', 'event', 'ambition-complete', 'succession-choice', 'person-event', 'growth-complete'].includes(String(entry.kind)) || typeof entry.pause !== 'boolean') invalid();
    if (entry.siegeDecision !== undefined) {
      const decision = entry.siegeDecision;
      if (saveVersion < 35 || entry.kind !== 'battle-complete' || !isRecord(decision)
        || Object.keys(decision).sort().join(',') !== 'reasons,siegeDay,siegeId'
        || typeof decision.siegeId !== 'string'
        || !isIntegerInRange(decision.siegeDay, 1, liubiao196SiegeParams.maxDays)
        || !Array.isArray(decision.reasons) || decision.reasons.length === 0
        || !decision.reasons.every((reason: unknown) =>
          typeof reason === 'string' && ['attacker-setback', 'siege-day', 'low-morale', 'troop-loss'].includes(reason))) invalid();
      if (!pendingDecisions.some((pending) => isRecord(pending)
        && pending.siegeId === decision.siegeId && pending.siegeDay === decision.siegeDay
        && entry.id === `siege-${pending.siegeId}-${pending.siegeDay}`
        && [...decision.reasons as readonly string[]].sort().join(',')
          === [...pending.reasons as readonly string[]].sort().join(','))) invalid();
    }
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
      if (report.defenderCommanderId !== undefined
        && (typeof report.defenderCommanderId !== 'string' || !personIds.has(report.defenderCommanderId))) invalid();
      if (report.siegeDay !== undefined && !isIntegerInRange(report.siegeDay, 1, liubiao196SiegeParams.maxDays)) invalid();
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
      version: 31,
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
  if (saveVersion < 30) {
    parsed.version = 36;
    parsed.ambition = {
      id: 'earn-merit', title: '以功立名', status: 'completed', completedDate: { ...(parsed.date as Liubiao196Date) }
    };
    Object.assign(parsed, ensureRulerAmbitions(parsed as unknown as Liubiao196State, true));
  }
  const activeAmbitionHolders = new Set<string>();
  const savedPlayerAmbition = parsed.ambition as Record<string, unknown>;
  const currentAmbitions = [
    ...('holderPersonId' in savedPlayerAmbition && savedPlayerAmbition.status === 'active' ? [savedPlayerAmbition] : []),
    ...parsed.rulerAmbitions
  ];
  for (const entry of currentAmbitions) {
    if (!isRecord(entry) || typeof entry.holderPersonId !== 'string' || activeAmbitionHolders.has(entry.holderPersonId)
      || !personIds.has(entry.holderPersonId) || entry.generatedIdentity !== 'ruler'
      || !['AMB-L-01', 'AMB-L-02', 'AMB-L-03', 'AMB-L-04', 'AMB-L-05'].includes(String(entry.id))
      || typeof entry.title !== 'string' || !isValidDate(entry.generatedDate)
      || dateOrdinal(entry.generatedDate) > dateOrdinal(parsed.date as Liubiao196Date)
      || !isIntegerInRange(entry.chain, 1, Number.MAX_SAFE_INTEGER)
      || entry.targetRegion !== null && !liubiao196RegionIds.includes(String(entry.targetRegion))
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
  if ('holderPersonId' in savedPlayerAmbition && savedPlayerAmbition.status === 'failed') {
    const formerPlayer = savedPersons.find((entry) => isRecord(entry) && entry.id === parsed.playerPersonId);
    if (!isRecord(formerPlayer) || formerPlayer.status !== 'deceased' || !hasPendingSuccession) invalid();
  }
  if (!('holderPersonId' in (parsed.ambition as Record<string, unknown>))) {
    const legacy = parsed.ambition as Record<string, unknown>;
    if (legacy.id !== 'earn-merit' || legacy.title !== '以功立名'
      || !['active', 'completed'].includes(String(legacy.status))
      || parsed.rulerPersonId === parsed.playerPersonId && legacy.status !== 'completed'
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
      || !['own-city', 'adjacent-city', 'person-location', 'scouted'].includes(String(entry.source))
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

  // 主动谍报道路记录（R-MAP-005）：引用存在、端点有序、天数与权威道路表一致、日期合法、键唯一且按观察者/from/to 排序。
  const savedScoutedRoads = parsed.scoutedRoads;
  if (!Array.isArray(savedScoutedRoads)) invalid();
  const scoutedRoadKeys = new Set<string>();
  let previousScoutedRoad: { observerFactionId: string; fromCityId: string; toCityId: string } | null = null;
  for (const entry of savedScoutedRoads) {
    if (!isRecord(entry)
      || typeof entry.observerFactionId !== 'string' || !factionIds.has(entry.observerFactionId)
      || typeof entry.scoutedFactionId !== 'string' || !factionIds.has(entry.scoutedFactionId)
      || typeof entry.fromCityId !== 'string' || !cityIds.has(entry.fromCityId)
      || typeof entry.toCityId !== 'string' || !cityIds.has(entry.toCityId)
      || entry.fromCityId.localeCompare(entry.toCityId) >= 0
      || !isValidDate(entry.observedDate)
      || dateOrdinal(entry.observedDate) > dateOrdinal(parsed.date as Liubiao196Date)) invalid();
    const roadDays = liubiao196Roads.find(([from, to]) =>
      (from === entry.fromCityId && to === entry.toCityId) || (from === entry.toCityId && to === entry.fromCityId))?.[2];
    if (!isIntegerInRange(entry.days, 1, Number.MAX_SAFE_INTEGER) || entry.days !== roadDays) invalid();
    const key = `${entry.observerFactionId}:${entry.fromCityId}:${entry.toCityId}`;
    if (scoutedRoadKeys.has(key)) invalid();
    scoutedRoadKeys.add(key);
    if (previousScoutedRoad && (
      entry.observerFactionId.localeCompare(previousScoutedRoad.observerFactionId) < 0
      || entry.observerFactionId === previousScoutedRoad.observerFactionId && entry.fromCityId.localeCompare(previousScoutedRoad.fromCityId) < 0
      || entry.observerFactionId === previousScoutedRoad.observerFactionId && entry.fromCityId === previousScoutedRoad.fromCityId && entry.toCityId.localeCompare(previousScoutedRoad.toCityId) < 0
    )) invalid();
    previousScoutedRoad = { observerFactionId: entry.observerFactionId, fromCityId: entry.fromCityId, toCityId: entry.toCityId };
  }

  if (typeof parsed.playerFactionId !== 'string' || !factionIds.has(parsed.playerFactionId)) invalid();
  const playerCityCount = savedCities.filter((entry) => isRecord(entry) && entry.ownerFactionId === parsed.playerFactionId).length;
  if (parsed.gameOutcome === null) {
    if (playerCityCount === 0) invalid();
  } else if (!isRecord(parsed.gameOutcome) || !isValidDate(parsed.gameOutcome.date)
    || dateOrdinal(parsed.gameOutcome.date) !== dateOrdinal(parsed.date as Liubiao196Date)) invalid();
  else if (parsed.gameOutcome.result === 'defeat') {
    if (parsed.gameOutcome.reason !== 'last-city-lost' || playerCityCount !== 0) invalid();
  } else if (parsed.gameOutcome.result === 'victory') {
    if (!['unification', 'diplomatic'].includes(String(parsed.gameOutcome.reason)) || playerCityCount === 0) invalid();
  } else invalid();

  if (!Array.isArray(parsed.wars) || !Array.isArray(parsed.peaceProposals)
    || !Array.isArray(parsed.vassalRelations) || !Array.isArray(parsed.independenceRequests)
    || !Array.isArray(parsed.stageGoals)) invalid();
  const warIds = new Set<string>();
  for (const entry of parsed.wars) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || warIds.has(entry.id)
      || !factionIds.has(String(entry.attackerFactionId)) || !factionIds.has(String(entry.defenderFactionId))
      || entry.attackerFactionId === entry.defenderFactionId
      || !savedCities.some((city) => isRecord(city) && city.id === entry.targetCityId)
      || !['take-city', 'retaliation', 'ally-defense', 'independence'].includes(String(entry.reason))
      || !isValidDate(entry.startDate) || !['active', 'ended'].includes(String(entry.status))
      || !(entry.lastBattleDate === null || isValidDate(entry.lastBattleDate))
      || !(entry.endDate === null || isValidDate(entry.endDate))
      || !(entry.lastWinnerFactionId === null || factionIds.has(String(entry.lastWinnerFactionId)))) invalid();
    warIds.add(entry.id);
  }
  const peaceIds = new Set<string>();
  for (const entry of parsed.peaceProposals) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || peaceIds.has(entry.id)
      || !warIds.has(String(entry.warId)) || !factionIds.has(String(entry.fromFactionId))
      || !factionIds.has(String(entry.toFactionId))
      || !['pending', 'accepted', 'rejected', 'expired'].includes(String(entry.status))
      || !isValidDate(entry.createdDate) || !isValidDate(entry.expiresDate)
      || !isIntegerInRange(entry.daysRemaining, 0, diplomacyParams.proposalDays)
      || !isRecord(entry.term)) invalid();
    const term = entry.term;
    if (!['cede-city', 'resources', 'subjection'].includes(String(term.kind))) invalid();
    if (term.kind === 'cede-city'
      && !savedCities.some((city) => isRecord(city) && city.id === term.cityId)) invalid();
    if (term.kind === 'resources'
      && (!isIntegerInRange(term.gold, 0, Number.MAX_SAFE_INTEGER)
        || !isIntegerInRange(term.food, 0, Number.MAX_SAFE_INTEGER))) invalid();
    peaceIds.add(entry.id);
  }
  for (const entry of parsed.vassalRelations) {
    if (!isRecord(entry) || !factionIds.has(String(entry.suzerainFactionId))
      || !factionIds.has(String(entry.vassalFactionId))
      || entry.suzerainFactionId === entry.vassalFactionId || !isValidDate(entry.establishedDate)) invalid();
  }
  const independenceIds = new Set<string>();
  for (const entry of parsed.independenceRequests) {
    if (!isRecord(entry) || typeof entry.id !== 'string' || !entry.id || independenceIds.has(entry.id)
      || !factionIds.has(String(entry.vassalFactionId)) || !factionIds.has(String(entry.suzerainFactionId))
      || entry.vassalFactionId === entry.suzerainFactionId
      || !['pending', 'accepted', 'rejected', 'expired'].includes(String(entry.status))
      || !isValidDate(entry.createdDate) || !isValidDate(entry.expiresDate)
      || !isIntegerInRange(entry.daysRemaining, 0, diplomacyParams.proposalDays)) invalid();
    independenceIds.add(entry.id);
  }
  const stageRegionIds = Object.keys(liubiao196WorldRegionCityIds);
  if (parsed.stageGoals.length !== stageRegionIds.length) invalid();
  const seenStageRegions = new Set<string>();
  for (const entry of parsed.stageGoals) {
    if (!isRecord(entry) || !stageRegionIds.includes(String(entry.region)) || seenStageRegions.has(String(entry.region))
      || !isIntegerInRange(entry.progress, 0, Number(entry.total)) || !isIntegerInRange(entry.total, 1, Number.MAX_SAFE_INTEGER)
      || !['pending', 'achieved'].includes(String(entry.status))
      || !(entry.achievedDate === null || isValidDate(entry.achievedDate))) invalid();
    seenStageRegions.add(String(entry.region));
  }

  return parsed as unknown as Liubiao196State;
}