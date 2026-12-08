import { normalizeSeed, nextRandom, randomInt } from './rng';
import { additionalHistoricalEvents, randomEventCatalog, type EventEffect } from './eventCatalog';
import { domesticDevelopmentParams } from './generated/domesticDevelopmentParams';
import { diplomacyParams } from './generated/diplomacyParams';
import { identityActionParams } from './generated/identityActionParams';

export type Liubiao196Troops = Readonly<{ infantry: number; cavalry: number; navy: number }>;

export function liubiao196TroopsTotal(troops: Liubiao196Troops): number {
  return troops.infantry + troops.cavalry + troops.navy;
}

export type Liubiao196Date = Readonly<{ year: number; month: number; day: number }>;
export type Liubiao196Region = 'Jizhou' | 'Qingzhou' | 'Yanzhou' | 'Yuzhou' | 'Xuzhou' | 'Yangzhou' | 'Jingzhou' | 'Yizhou' | 'Liangzhou';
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
  training: number; civicWorks: Liubiao196CivicWorks; cityWorks: Liubiao196CityWorks;
  developmentFocus: 'commerce' | 'agriculture' | null;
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
export type Liubiao196HistoricalEvent = Readonly<{
  id: 'jingzhou-tension-196'; status: 'unseen' | 'active' | 'missed' | 'ended';
  checkedDate: Liubiao196Date | null; endsDate: Liubiao196Date | null;
}>;
export type Liubiao196State = Readonly<{
  version: 29; seed: number; rngState: number; date: Liubiao196Date; scenarioId: 's196' | 's200' | 's208'; playerPersonId: string; rulerPersonId: string | null; designatedHeirPersonId: string | null; ambition: Liubiao196Ambition | Liubiao196LegacyAmbition;
  rulerAmbitions: readonly Liubiao196Ambition[]; ambitionHistory: readonly Liubiao196AmbitionRecord[];
  historicalEvent: Liubiao196HistoricalEvent;
  historicalEvents: readonly Liubiao196HistoricalEventRecord[]; randomEventHistory: readonly Liubiao196RandomEventRecord[];
  successionEvent: Liubiao196SuccessionEvent; politicalBlocs: readonly Liubiao196PoliticalBloc[];
  court: Readonly<{ capital: 'changan'; rank: number }>;
  factions: readonly Liubiao196Faction[]; cities: readonly Liubiao196City[];
  persons: readonly Liubiao196Person[]; personRelations: readonly Liubiao196PersonRelation[]; familyHistory: readonly Liubiao196FamilyRelation[]; personActionCooldowns: readonly Liubiao196PersonActionCooldown[]; personMemories: readonly Liubiao196PersonMemory[]; armies: readonly Liubiao196Army[]; campaigns: readonly Liubiao196Campaign[]; transfers: readonly Liubiao196Transfer[]; personTransfers: readonly Liubiao196PersonTransfer[];
  intelligenceReports: readonly Liubiao196IntelligenceReport[];
  scoutedRoads: readonly Liubiao196ScoutedRoad[];
  proposals: readonly Liubiao196Proposal[]; treaties: readonly Liubiao196Treaty[];
  truces: readonly Liubiao196Truce[]; diplomacyCooldowns: readonly Liubiao196DiplomacyCooldown[];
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
// 修筑城防参数：权威出处为 docs/rules/03_economy.md §8:92/:116 明文（150 金 / 100 粮 / +5 / 30 日），
// 但不在 domestic-development-parameters 生成表内；属 docs/tasks/18_document_numeric_sources.md
// [状态: 推断] 知悉项登记的「代码手写常量 / 无文档读取生成入口」落地差异，模拟与 UI 共用此单一常量。
// MUST NOT 宣称已完成文档读取/生成或差异已消除。
export const liubiao196FortifyParams: Readonly<{
  costGold: number; costFood: number; increment: number; maxFort: number; cooldownDays: number;
}> = { costGold: 150, costFood: 100, increment: 5, maxFort: 100, cooldownDays: 30 };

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
  if (notification.kind === 'succession-choice' || notification.kind === 'person-event') return notification.personId === state.playerPersonId;
  if (notification.kind === 'ambition-complete') return notification.id.startsWith(`ambition-${state.playerPersonId}-`);
  if (notification.battleReport) return isBattleReportRelatedToPlayer(state, notification.battleReport);
  const historicalEvent = additionalHistoricalEvents.find((event) => notification.id === `event-${event.id}`);
  if (historicalEvent) return historicalEvent.factionIds.includes('liu-biao');
  if (notification.id.startsWith('death-')) {
    const person = state.persons.find((item) => notification.id === `death-${item.id}`);
    return person ? getLiubiao196IsRelatedToPlayerFaction(state, person.factionId, person.id) : false;
  }
  // Other current notices concern the player; legacy battle notices may lack a report.
  return true;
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
  | Readonly<{ type: 'designate-heir'; personId: 'liu-qi' | 'liu-cong' }>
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
  | Readonly<{ type: 'acknowledge-notification'; notificationId: string }>
  | Readonly<{ type: 'resolve-random-event'; notificationId: string; choiceId: string }>
  // R-MAP-005 主动谍报：探听接壤势力的非可见城市与道路（factionId = 目标势力）。
  | Readonly<{ type: 'scout-faction'; factionId: string }>;

const cities: readonly Omit<Liubiao196City, 'agriculture' | 'welfare' | 'cityWorks' | 'mobilizedPopulationPercent' | 'movableGarrison' | 'fixedGarrison' | 'training' | 'civicWorks' | 'developmentFocus'>[] = [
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
      : ['kuai-yue', 'wen-pin'].includes(String(id)) ? 'jingzhou-officials' as const : null
}));
const successionHeirs: Readonly<Record<string, Liubiao196Person>> = {
  'liu-qi': persons.find((item) => item.id === 'liu-qi')!,
  'liu-cong': {
    id: 'liu-cong', name: '刘琮', factionId: 'liu-biao', cityId: 'xiangyang', office: 'none', captive: null,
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
    .filter((item) => item.captive === null && ((item.office === 'administrator' && item.cityId === cityId) || item.id === owner?.rulerPersonId))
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
  return Math.max(0, liubiao196FortifyParams.cooldownDays - (dateOrdinal(state.date) - dateOrdinal(last)));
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
  if (attackerFactionId === 'liu-biao' || targetFactionId !== 'liu-biao') return 0;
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

// 21.05/21.06 §5.3:137 + 09_ambition.md §5:57：当日开始即被俘的持有者整日跳过判定，
// 即使当日结算中释放也从次日恢复。captiveAtStart 由 advanceDay 在释放/日期推进前快照。
function settleDailyAmbitions(state: Liubiao196State, captiveAtStart: ReadonlySet<string> = new Set()): Liubiao196State {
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
    version: 29, seed: normalized, rngState: normalized, date: { year: 196, month: 1, day: 1 }, scenarioId: 's196', playerPersonId: 'liu-biao', rulerPersonId: 'liu-biao', designatedHeirPersonId: 'liu-qi',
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
    cities: cities.map((item) => ({ ...item, agriculture: domesticDevelopmentParams.agriculture.initialLevel, welfare: 0, mobilizedPopulationPercent: 0, movableGarrison: emptyTroops(), fixedGarrison: 300, training: liubiao196TrainingParams.initial, civicWorks: {}, cityWorks: {}, developmentFocus: null })),
    persons: persons.map((item) => ({ ...item, concubineIds: [...item.concubineIds] })), personRelations: [], familyHistory: initialFamilyHistory.map((item) => ({ ...item })),
    personActionCooldowns: [], personMemories: [], armies: [], campaigns: [], transfers: [], personTransfers: [], intelligenceReports: [], scoutedRoads: [], proposals: [], treaties: [], truces: [], diplomacyCooldowns: [], notifications: [], log: ['196年1月1日：刘表势力开始经营。']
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

function releaseExpiredCaptives(state: Liubiao196State): Liubiao196State {
  const playerFactionId = state.persons.find((item) => item.id === state.playerPersonId)?.factionId ?? null;
  let next = state;
  for (const original of state.persons) {
    const captive = original.captive;
    if (captive === null) continue;
    if (dateOrdinal(next.date) < dateOrdinal(addDays(captive.sinceDate, 30))) continue;
    // FR-5/FR-6：captive.byFactionId 为 NPC 且被俘者为玩家人物时，一般届满释放 MUST NOT 生效，
    // 改由专门分叉按原势力 gold 与 charisma×10 门槛走 G11 索赎核心或 G17 处斩核心（U7）。
    if (original.id === state.playerPersonId && captive.byFactionId !== playerFactionId) {
      next = resolveExpiredPlayerCaptive(next, original, captive);
      continue;
    }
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
  const actor = state.persons.find((item) => item.id === state.playerPersonId);
  const owner = state.factions.find((item) => item.id === factionId);
  if (!actor || !owner || actor.factionId !== factionId || owner.rulerPersonId !== actor.id) {
    return { amount, payerFactionName: null, sufficient: false, disabledReason: '仅俘获方势力君主可索赎' };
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
  const actor = person(state, state.playerPersonId);
  if (actor.factionId === null || actor.status !== 'alive') fail('ruler must belong to a faction');
  // 21.05/21.06 U4：personId 是目标（豁免），但被俘玩家本人不得反向处置他人。
  if (actor.captive !== null) fail('a captive person cannot execute commands');
  const owner = faction(state, command.factionId);
  // U3：玩家人物必须为命令势力（俘获方）君主；NPC 俘获方、非俘获方、非君主一律拒绝。
  if (actor.factionId !== command.factionId || owner.rulerPersonId !== actor.id) fail('only the capturing faction ruler may demand ransom');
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
  return ransomCaptiveCore(state, target, command.factionId, actor.id);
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
  const actor = state.persons.find((item) => item.id === state.playerPersonId);
  if (!actor || !owner || actor.factionId !== factionId || owner.rulerPersonId !== actor.id) {
    return { ...base, disabledReason: '仅俘获方势力君主可登用' };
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
  const actor = person(state, state.playerPersonId);
  if (actor.factionId === null || actor.status !== 'alive') fail('ruler must belong to a faction');
  // 21.05/21.06 U4：personId 是目标（豁免），但被俘玩家本人不得反向处置他人。
  if (actor.captive !== null) fail('a captive person cannot execute commands');
  const owner = faction(state, command.factionId);
  // U2/FR-2：玩家人物必须为命令势力（俘获方）君主；NPC 俘获方、非俘获方、非君主一律拒绝。
  if (actor.factionId !== command.factionId || owner.rulerPersonId !== actor.id) fail('only the capturing faction ruler may draft a captive');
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
  const capturingLordId = owner.rulerPersonId;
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
    actorPersonId: actor.id, targetPersonId: target.id, cityId: null, eventType: 'recruitment'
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
  const actor = state.persons.find((item) => item.id === state.playerPersonId);
  if (!actor || !owner || !owner.rulerPersonId || actor.factionId !== factionId || owner.rulerPersonId !== actor.id) {
    return { ...base, disabledReason: '仅俘获方势力君主可处斩' };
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
  const affected = executeAffectedPersons(state, originalFactionId, target.id, owner.rulerPersonId);
  const favorChanges = affected.map((item) => {
    const currentFavor = getLiubiaoPersonRelation(state, item.id, owner.rulerPersonId!).favor;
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
  const actor = person(state, state.playerPersonId);
  if (actor.factionId === null || actor.status !== 'alive') fail('ruler must belong to a faction');
  // 21.05/21.06 U4：personId 是目标（豁免），但被俘玩家本人不得反向处置他人。
  if (actor.captive !== null) fail('a captive person cannot execute commands');
  const owner = faction(state, command.factionId);
  const capturingLordId = owner.rulerPersonId;
  // U2/FR-2：玩家人物必须为命令势力（俘获方）君主；NPC 俘获方、非俘获方、非君主一律拒绝。
  if (capturingLordId === null || actor.factionId !== command.factionId || capturingLordId !== actor.id) {
    fail('only the capturing faction ruler may execute a captive');
  }
  const target = person(state, command.personId);
  // FR-3：存活、captive 非空且俘获方等于命令 factionId；已释放/已索赎/已登用/已故/二次处斩均在此拒绝。
  if (target.status !== 'alive' || target.captive === null || target.captive.byFactionId !== command.factionId) {
    fail('no such captive held by this faction');
  }
  // FR-7/U11：玩家人物结构性不可能成为目标；异常夹具显式拒绝，不触发 §7 玩家接替。
  if (target.id === state.playerPersonId) fail('the player person cannot be executed by this command');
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

// ===== Gap 21.06 §5.3:144 NPC 俘玩家专门分支（spec/player-captive-ransom-21-06.md，FR-1~FR-10、U1/U4/U6/U8）=====
// 赎金金额唯一来源（×20，与 G11 索赎 ×10 严格分离）；命令结算与 UI 预览共用，MUST NOT 在 UI 复制公式。
// 用例 18：魅力 70 → 1,400。
export function liubiao196PayRansomAmount(charisma: number): number { return charisma * 20; }

// FR-3/U4：定位「针对该被俘玩家的暂停通知」——优先 person-event（本切片生成的 captive-* 通知），
// 其次复用战斗结算已产出的同日同城同原势力的 battle-complete 暂停通知；不新增 kind/字段、不改 pause 判定。
// 其它暂停来源（手动暂停、其它玩家通知、人物健康通知）一律不在此匹配，缴纳后保持暂停。
function captivePauseNotificationIds(state: Liubiao196State, target: Liubiao196Person): readonly string[] {
  const captive = target.captive!;
  return state.notifications.filter((notice) => {
    if (!notice.pause || !isLiubiao196PlayerNotification(state, notice)) return false;
    if (notice.kind === 'person-event' && notice.personId === target.id && notice.id.startsWith(`captive-${target.id}-`)) return true;
    const report = notice.battleReport;
    return notice.kind === 'battle-complete' && !!report && report.targetCityId === captive.cityId
      && report.defenderFactionId === target.factionId && dateOrdinal(report.date) === dateOrdinal(captive.sinceDate);
  }).map((notice) => notice.id);
}

// FR-10/U11：最小 UI 入口的缴纳赎金预览，金额/库存/原因/届满日期全部从权威状态派生。
// 无参（U1）：personId = state.playerPersonId、capturerFactionId = captive.byFactionId。
export function getLiubiao196PayRansomPreview(state: Liubiao196State): {
  amount: number; personId: string | null; personName: string | null;
  payerFactionName: string | null; payerGold: number | null;
  capturerFactionName: string | null; destinationName: string | null;
  expiryDate: Liubiao196Date | null; sufficient: boolean; available: boolean; disabledReason: string | null
} {
  const target = state.persons.find((item) => item.id === state.playerPersonId);
  const amount = target ? liubiao196PayRansomAmount(target.charisma) : 0;
  const base = {
    amount, personId: target?.id ?? null, personName: target?.name ?? null,
    payerFactionName: null, payerGold: null, capturerFactionName: null,
    destinationName: null, expiryDate: null, sufficient: false, available: false,
    disabledReason: '无此被俘玩家' as string | null
  };
  if (!target || target.status !== 'alive' || target.captive === null) return base;
  const capturerFactionId = target.captive.byFactionId;
  const owner = state.factions.find((item) => item.id === capturerFactionId);
  const playerFactionId = target.factionId;
  if (playerFactionId === null || playerFactionId === capturerFactionId) {
    return { ...base, disabledReason: '俘获方不是 NPC' };
  }
  if (!owner) return { ...base, disabledReason: '俘获方势力不存在' };
  if (liubiao196RansomExpired(state, target.captive)) return { ...base, disabledReason: '处置期限已满' };
  if (!state.cities.some((item) => item.id === target.captive!.cityId)
    || !isValidDate(target.captive.sinceDate) || dateOrdinal(target.captive.sinceDate) > dateOrdinal(state.date)) {
    return { ...base, disabledReason: '俘虏引用不合法' };
  }
  const payer = state.factions.find((item) => item.id === playerFactionId);
  if (!payer) return { ...base, disabledReason: '原势力已不存在' };
  const destinationId = evacuationDestination(state, playerFactionId, target.captive.cityId);
  const expiry = addDays(target.captive.sinceDate, 30);
  const sufficient = payer.resources.gold >= amount;
  return {
    amount, personId: target.id, personName: target.name,
    payerFactionName: payer.name, payerGold: payer.resources.gold,
    capturerFactionName: owner.name,
    destinationName: destinationId === null ? null : city(state, destinationId).name,
    expiryDate: expiry, sufficient, available: sufficient,
    disabledReason: sufficient ? null : `需 ${amount.toLocaleString()} 金，现有 ${payer.resources.gold.toLocaleString()}`
  };
}

// FR-1~FR-4/U1/U6：无参缴纳赎金命令。执行者 = 被俘玩家本人（state.playerPersonId），
// capturerFactionId 从 captive.byFactionId 派生；不要求任何君主/在城/官职资格，不经 captive!==null 过滤。
// 任一前置不满足均 fail 原子拒绝（状态深度不变）；成功只扣原势力 charisma×20、复用 releaseCaptiveCore 放人、
// 移除该被俘暂停通知、恰一条 log 与一条 'release' 记忆；俘获方 NPC 库存不入账，不耗天/RNG、不碰城市数值。
function payRansom(state: Liubiao196State): Liubiao196State {
  // FR-2/B5：被俘玩家本人必须存在、存活且仍被俘（playerPersonId 缺失/已故/captive===null 一律拒绝）。
  const target = person(state, state.playerPersonId);
  if (target.status !== 'alive' || target.captive === null) fail('the player person is not a captive');
  const captive = target.captive;
  const capturerFactionId = captive.byFactionId;
  const originalFactionId = target.factionId;
  // FR-2/B3：俘获方必须为 NPC（不等于被俘者原势力），原势力必须存在且非俘获方。
  if (originalFactionId === null || originalFactionId === capturerFactionId) fail('captive was not taken by an NPC faction');
  const owner = faction(state, capturerFactionId);
  const payer = faction(state, originalFactionId);
  // FR-2/FR-8：玩家不能同时是俘获方君主（夹具越权）；本命令无参，调用者非被俘玩家时上面 captive 检查已拒绝。
  if (owner.rulerPersonId === target.id) fail('the captured player cannot be the capturing lord');
  // FR-8/B4：届满当日或之后拒绝；日期序数支持跨月跨年，不耗天/RNG。
  if (liubiao196RansomExpired(state, captive)) fail('ransom deadline has expired');
  // FR-8/B5：俘虏城/日期合法性校验，不产出不通过现行整档校验的状态。
  city(state, captive.cityId);
  if (!isValidDate(captive.sinceDate) || dateOrdinal(captive.sinceDate) > dateOrdinal(state.date)) fail('invalid captive reference');
  // FR-4/B2：金额 charisma×20 由原势力库存整笔支付；不足原子拒绝、不造负资源、不部分支付。
  const amount = liubiao196PayRansomAmount(target.charisma);
  if (payer.resources.gold < amount) fail('the original faction cannot afford the ransom');
  // FR-4/U6：放人复用 G10 释放核心；俘获方 NPC 库存不入账。
  const released = releaseCaptiveCore(state, target);
  const pauseNoticeIds = captivePauseNotificationIds(state, target);
  let next: Liubiao196State = {
    ...released.next,
    factions: released.next.factions.map((item) => item.id === originalFactionId
      ? { ...item, resources: { ...item.resources, gold: item.resources.gold - amount } }
      : item),
    notifications: pauseNoticeIds.length > 0
      ? released.next.notifications.filter((notice) => !pauseNoticeIds.includes(notice.id))
      : released.next.notifications,
    log: [...released.next.log, released.destinationName === null
      ? `缴纳赎金：${owner.name}俘获的${target.name}由原势力${payer.name}支付${amount.toLocaleString()}金赎身，按释放口径转浪人，留于${released.originName}。`
      : `缴纳赎金：${owner.name}俘获的${target.name}由原势力${payer.name}支付${amount.toLocaleString()}金赎身，按释放口径迁往${released.destinationName}。`]
  };
  // FR-9/U8：恰一条 release 记忆（cityId:null，最小化观察者），actor = 被俘玩家本人。
  const memoryState = recordPersonMemory(next, {
    actorPersonId: target.id, targetPersonId: target.id, cityId: null, eventType: 'release'
  });
  next = { ...next, persons: memoryState.persons, personMemories: memoryState.personMemories };
  return next;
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
        ? { ...item, ownerFactionId: campaign.factionId, fixedGarrison: 0, movableGarrison: attackerSurvivors, developmentFocus: null }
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
    const pause = isBattleReportRelatedToPlayer(next, battleReport);
    const battleState: Liubiao196State = {
      ...next, cities,
      persons: next.persons.map((item) => item.status === 'alive' && (item.id === campaign.commanderId || item.id === campaign.deputyId)
        ? { ...item, cityId: won ? target.id : campaign.fromCityId } : item),
      notifications: [...next.notifications, { id: `battle-${campaign.id}`, kind: 'battle-complete', title, pause, battleReport }],
      log: [...next.log, `${title} 进攻方战损${attackerLosses}人，守城方战损${defenderLosses}人。`]
    };
    const defenderRulerId = faction(next, target.ownerFactionId).rulerPersonId;
    next = battleState;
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
        // FR-3/U4：玩家人物被俘当日 MUST 暂停——复用既有 person-event 通知（pause:true），不新增 kind/字段、
        // 不改 isLiubiao196PlayerNotification；缴纳赎金成功后由 payRansom 移除该条通知恢复时间。
        // NPC 俘 NPC 不产生此通知，G10 既有路径不变。
        if (captivePerson.id === next.playerPersonId) {
          next = {
            ...next,
            notifications: [...next.notifications, {
              id: `captive-${captivePerson.id}-${next.date.year}-${next.date.month}-${next.date.day}`,
              kind: 'person-event' as const,
              title: `${captivePerson.name}被${faction(next, campaign.factionId).name}俘获，需要缴纳赎金或等待处置。`,
              pause: true, personId: captivePerson.id
            }]
          };
        }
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

// ===== Gap 21.13 / 21.14：身份即时推导 + 仕官 / 下野（spec/identity-derivation-service-retire-21-13-14.md）=====
// [状态: 推断] 规则全文 docs/rules/10_identity.md 为推断；下列数值均引用其 §4/§5.3/§5.4 明文，非用户逐项确认。
export type Liubiao196PersonIdentity = 'ruler' | 'officer' | 'ronin' | null;
// [状态: 推断] 21.15 起兵/自立分层原因码：资格拒绝类与合法条件不满足类均可区分，均为类型层联合、不落库。
export type Liubiao196PersonalActionReason =
  | 'person-missing' | 'not-alive' | 'in-transit' | 'severe-health' | 'captive'
  | 'not-ronin' | 'no-home-city' | 'no-owner-faction' | 'no-living-ruler' | 'threshold-not-met'
  | 'not-officer' | 'campaign-reference'
  // 资格拒绝类（起兵/自立）。
  | 'rebel-id-exists'
  // 合法条件不满足类（起兵/自立）：与资格拒绝类严格区分。
  | 'reputation-below-threshold' | 'public-order-too-high' | 'city-targeted-by-campaign'
  | 'not-governor' | 'fewer-than-two-cities' | 'city-not-owned-by-faction'
  // U12 合法性前提：写顶层 rulerPersonId 会与 legacy earn-merit 野望的 v24 校验冲突。
  | 'ambition-mirror-conflict';

export const liubiao196ServeFavorThreshold = 50;
export const liubiao196ServeReputationThreshold = 200;
export const liubiao196ServeLoyalty = 70;
export const liubiao196RetireFavorDelta = -30;
export const liubiao196RetireReputationDelta = -20;
// [状态: 推断] 21.15 起兵/自立数值均引用 docs/rules/10_identity.md §6.1/§6.2、§7 用例 7/8 明文。
export const liubiao196RiseReputationThreshold = 300;
export const liubiao196RisePublicOrderThreshold = 50;
export const liubiao196IndependenceReputationThreshold = 250;
export const liubiao196IndependenceCityCountThreshold = 2;
export const liubiao196PoliticalActionFavorDelta = -50;
export const liubiao196IndependenceGold = 500;
export const liubiao196IndependenceFood = 1000;

// FR-1/U2：身份只由状态即时推导，不落库、不读 RNG、不改状态；非法所属不产生第四种身份。
export function getLiubiao196PersonIdentity(state: Liubiao196State, personId: string): Liubiao196PersonIdentity {
  const actor = state.persons.find((item) => item.id === personId);
  if (!actor || actor.status !== 'alive') return null;
  if (actor.factionId === null) return 'ronin';
  return state.factions.some((item) => item.rulerPersonId === personId) ? 'ruler' : 'officer';
}

// FR-2/U3：玩家势力从 playerPersonId 派生；浪人/已故时为 null。
export function getLiubiao196PlayerFactionId(state: Liubiao196State): string | null {
  const player = state.persons.find((item) => item.id === state.playerPersonId);
  return player && player.status === 'alive' ? player.factionId : null;
}

// FR-2/U3：无玩家势力时回退为「玩家人物本人参与」，不把「无玩家势力」当作额外门槛。
export function getLiubiao196IsRelatedToPlayerFaction(state: Liubiao196State, candidateFactionId: string | null, candidatePersonId: string): boolean {
  const playerFactionId = getLiubiao196PlayerFactionId(state);
  return playerFactionId !== null ? candidateFactionId === playerFactionId : candidatePersonId === state.playerPersonId;
}

function getLiubiao196CommonPersonalEligibility(state: Liubiao196State, personId: string): Readonly<{
  ok: boolean; reason: Liubiao196PersonalActionReason | null;
  actor: Liubiao196Person | null; identity: Liubiao196PersonIdentity;
}> {
  const actor = state.persons.find((item) => item.id === personId) ?? null;
  const identity = getLiubiao196PersonIdentity(state, personId);
  if (!actor) return { ok: false, reason: 'person-missing', actor: null, identity };
  if (actor.status !== 'alive') return { ok: false, reason: 'not-alive', actor, identity };
  if (isPersonInTransit(state, personId)) return { ok: false, reason: 'in-transit', actor, identity };
  if (actor.health === 'severe') return { ok: false, reason: 'severe-health', actor, identity };
  if (actor.captive !== null) return { ok: false, reason: 'captive', actor, identity };
  return { ok: true, reason: null, actor, identity };
}

// FR-2/FR-4：玩家与未来 NPC 共用的仕官资格；稳定原因码与派生数据供命令拒绝与 UI 禁用共用。
export function getLiubiao196ServeEligibility(state: Liubiao196State, personId: string): Readonly<{
  ok: boolean; reason: Liubiao196PersonalActionReason | null; identity: Liubiao196PersonIdentity;
  actor: Liubiao196Person | null; city: Liubiao196City | null; ownerFaction: Liubiao196Faction | null; lord: Liubiao196Person | null;
  currentFavor: number; reputation: number; favorThreshold: number; reputationThreshold: number; loyalty: number;
  meetsFavor: boolean; meetsReputation: boolean; meetsThreshold: boolean; relatedToPlayer: boolean;
}> {
  const common = getLiubiao196CommonPersonalEligibility(state, personId);
  const actor = common.actor;
  const base = {
    ok: false, reason: common.reason, identity: common.identity, actor,
    city: null as Liubiao196City | null, ownerFaction: null as Liubiao196Faction | null, lord: null as Liubiao196Person | null,
    currentFavor: 50, reputation: actor?.reputation ?? 0,
    favorThreshold: liubiao196ServeFavorThreshold, reputationThreshold: liubiao196ServeReputationThreshold, loyalty: liubiao196ServeLoyalty,
    meetsFavor: false, meetsReputation: false, meetsThreshold: false, relatedToPlayer: false
  };
  if (!common.ok || !actor) return base;
  if (common.identity !== 'ronin') return { ...base, reason: 'not-ronin' };
  const homeCity = state.cities.find((item) => item.id === actor.cityId);
  if (!homeCity) return { ...base, reason: 'no-home-city' };
  const owner = state.factions.find((item) => item.id === homeCity.ownerFactionId);
  if (!owner) return { ...base, city: homeCity, reason: 'no-owner-faction' };
  const lord = owner.rulerPersonId === null
    ? null : state.persons.find((item) => item.id === owner.rulerPersonId && item.status === 'alive') ?? null;
  if (!lord) return { ...base, city: homeCity, ownerFaction: owner, reason: 'no-living-ruler' };
  const currentFavor = getLiubiaoPersonRelation(state, lord.id, actor.id).favor;
  const meetsFavor = currentFavor >= liubiao196ServeFavorThreshold;
  const meetsReputation = actor.reputation >= liubiao196ServeReputationThreshold;
  const meetsThreshold = meetsFavor || meetsReputation;
  // FR-4：与玩家势力相关的判定纳入同一次资格检查；浪人玩家经回退仍因「玩家本人参与」而相关。
  const relatedToPlayer = getLiubiao196IsRelatedToPlayerFaction(state, actor.factionId, actor.id);
  return {
    ok: meetsThreshold, reason: meetsThreshold ? null : 'threshold-not-met', identity: common.identity, actor,
    city: homeCity, ownerFaction: owner, lord, currentFavor, reputation: actor.reputation,
    favorThreshold: liubiao196ServeFavorThreshold, reputationThreshold: liubiao196ServeReputationThreshold, loyalty: liubiao196ServeLoyalty,
    meetsFavor, meetsReputation, meetsThreshold, relatedToPlayer
  };
}

// FR-2/FR-8：玩家与未来 NPC 共用的下野资格；在途出征主副将单列 campaign-reference 与阈值类失败区分。
export function getLiubiao196RetireEligibility(state: Liubiao196State, personId: string): Readonly<{
  ok: boolean; reason: Liubiao196PersonalActionReason | null; identity: Liubiao196PersonIdentity;
  actor: Liubiao196Person | null; ownerFaction: Liubiao196Faction | null; lordId: string | null; lordName: string | null;
  currentFavor: number | null; resultFavor: number | null; favorDelta: number; skipFavorChange: boolean;
  currentReputation: number; resultReputation: number; reputationDelta: number; loyaltyUnchanged: boolean;
  clearsHeir: boolean; clearsTransfer: boolean; clearsAmbition: boolean;
}> {
  const common = getLiubiao196CommonPersonalEligibility(state, personId);
  const actor = common.actor;
  const inCampaign = state.campaigns.some((campaign) => campaign.commanderId === personId || campaign.deputyId === personId);
  const commonReason: Liubiao196PersonalActionReason | null = inCampaign ? 'campaign-reference' : common.reason;
  const base = {
    ok: false, reason: commonReason, identity: common.identity, actor,
    ownerFaction: null as Liubiao196Faction | null, lordId: null as string | null, lordName: null as string | null,
    currentFavor: null as number | null, resultFavor: null as number | null, favorDelta: liubiao196RetireFavorDelta, skipFavorChange: true,
    currentReputation: actor?.reputation ?? 0, resultReputation: clamp((actor?.reputation ?? 0) + liubiao196RetireReputationDelta, 0, 1000),
    reputationDelta: liubiao196RetireReputationDelta, loyaltyUnchanged: true,
    clearsHeir: false, clearsTransfer: false, clearsAmbition: false
  };
  if (!common.ok || !actor || inCampaign) return base;
  if (common.identity !== 'officer') return { ...base, reason: 'not-officer' };
  if (actor.factionId === null) return { ...base, reason: 'no-owner-faction' };
  const owner = state.factions.find((item) => item.id === actor.factionId);
  if (!owner) return { ...base, reason: 'no-owner-faction' };
  const lord = owner.rulerPersonId === null
    ? null : state.persons.find((item) => item.id === owner.rulerPersonId && item.status === 'alive') ?? null;
  const skipFavorChange = lord === null || lord.id === actor.id;
  const currentFavor = lord ? getLiubiaoPersonRelation(state, lord.id, actor.id).favor : null;
  const resultFavor = skipFavorChange || currentFavor === null
    ? currentFavor : clamp(currentFavor + liubiao196RetireFavorDelta, 0, 100);
  return {
    ok: true, reason: null, identity: common.identity, actor, ownerFaction: owner,
    lordId: lord?.id ?? null, lordName: lord?.name ?? null, currentFavor, resultFavor,
    favorDelta: liubiao196RetireFavorDelta, skipFavorChange,
    currentReputation: actor.reputation, resultReputation: clamp(actor.reputation + liubiao196RetireReputationDelta, 0, 1000),
    reputationDelta: liubiao196RetireReputationDelta, loyaltyUnchanged: true,
    clearsHeir: state.factions.some((item) => item.designatedHeirPersonId === actor.id) || state.designatedHeirPersonId === actor.id,
    clearsTransfer: state.personTransfers.some((item) => item.personId === actor.id),
    clearsAmbition: state.rulerAmbitions.some((item) => item.holderPersonId === actor.id)
  };
}

function personalActionReasonLabel(reason: Liubiao196PersonalActionReason | null): string | null {
  if (reason === null) return null;
  const labels: Record<Liubiao196PersonalActionReason, string> = {
    'person-missing': '人物不存在', 'not-alive': '人物已故', 'in-transit': '人物在途',
    'severe-health': '人物重病', 'captive': '人物被俘', 'not-ronin': '仅浪人可仕官',
    'not-officer': '仅武将可下野', 'no-home-city': '无所在城市', 'no-owner-faction': '所在城无所属势力',
    'no-living-ruler': '目标势力无存活君主', 'threshold-not-met': '君主好感不足 50 且名望不足 200',
    'campaign-reference': '人物为在途出征主将或副将',
    // 资格拒绝类（21.15）：身份/在途/健康/被俘/城与势力/新势力 id 冲突。
    'rebel-id-exists': '新势力 id 已存在，无法起兵或自立',
    // 合法条件不满足类（21.15）：名望/治安/在途目标/太守/城数/城归属。
    'reputation-below-threshold': '名望未达门槛',
    'public-order-too-high': '所在城治安高于 50，无法起兵',
    'city-targeted-by-campaign': '所在城为在途出征目标',
    'not-governor': '仅太守可自立',
    'fewer-than-two-cities': '原势力不足两座城，无法自立',
    'city-not-owned-by-faction': '太守城不属原势力',
    'ambition-mirror-conflict': '当前野望与起兵/自立后的君主镜像冲突，无法执行'
  };
  return labels[reason];
}

// FR-3：只读预览；UI 直接消费，不复制阈值、好感或名望公式。
export function getLiubiao196ServePreview(state: Liubiao196State): Readonly<{
  available: boolean; disabledReason: Liubiao196PersonalActionReason | null; disabledMessage: string | null;
  identity: Liubiao196PersonIdentity; personId: string; targetFactionName: string | null; lordName: string | null;
  currentFavor: number; favorThreshold: number; meetsFavor: boolean;
  reputation: number; reputationThreshold: number; meetsReputation: boolean; meetsThreshold: boolean; loyalty: number;
}> {
  const eligibility = getLiubiao196ServeEligibility(state, state.playerPersonId);
  return {
    available: eligibility.ok, disabledReason: eligibility.reason, disabledMessage: personalActionReasonLabel(eligibility.reason),
    identity: eligibility.identity, personId: state.playerPersonId,
    targetFactionName: eligibility.ownerFaction?.name ?? null, lordName: eligibility.lord?.name ?? null,
    currentFavor: eligibility.currentFavor, favorThreshold: eligibility.favorThreshold, meetsFavor: eligibility.meetsFavor,
    reputation: eligibility.reputation, reputationThreshold: eligibility.reputationThreshold, meetsReputation: eligibility.meetsReputation,
    meetsThreshold: eligibility.meetsThreshold, loyalty: eligibility.loyalty
  };
}

// FR-7：只读预览；好感/名望变化与引用清理提示全部从权威字段派生。
export function getLiubiao196RetirePreview(state: Liubiao196State): Readonly<{
  available: boolean; disabledReason: Liubiao196PersonalActionReason | null; disabledMessage: string | null;
  identity: Liubiao196PersonIdentity; personId: string; originalFactionName: string | null; originalLordName: string | null;
  currentFavor: number | null; favorDelta: number; resultFavor: number | null; skipFavorChange: boolean;
  currentReputation: number; reputationDelta: number; resultReputation: number; loyaltyUnchanged: boolean;
  clearsHeir: boolean; clearsTransfer: boolean; clearsAmbition: boolean;
}> {
  const eligibility = getLiubiao196RetireEligibility(state, state.playerPersonId);
  return {
    available: eligibility.ok, disabledReason: eligibility.reason, disabledMessage: personalActionReasonLabel(eligibility.reason),
    identity: eligibility.identity, personId: state.playerPersonId,
    originalFactionName: eligibility.ownerFaction?.name ?? null, originalLordName: eligibility.lordName,
    currentFavor: eligibility.currentFavor, favorDelta: eligibility.favorDelta, resultFavor: eligibility.resultFavor,
    skipFavorChange: eligibility.skipFavorChange,
    currentReputation: eligibility.currentReputation, reputationDelta: eligibility.reputationDelta, resultReputation: eligibility.resultReputation,
    loyaltyUnchanged: eligibility.loyaltyUnchanged,
    clearsHeir: eligibility.clearsHeir, clearsTransfer: eligibility.clearsTransfer, clearsAmbition: eligibility.clearsAmbition
  };
}

// ===== Gap 21.15：起兵（浪人）/ 自立（武将）（spec/rise-in-arms-21-15.md，FR-1–FR-13，U1–U16）=====
// [状态: 推断] 下列数值均引用 docs/rules/10_identity.md §6.1/§6.2、§7 用例 7/8 明文，非用户逐项确认。
// FR-9/U12 合法性前提：v24 整档校验（:4499-4500、:4963-4969）对无 holderPersonId 的 legacy 野望
// 恒要求 playerPersonId !== rulerPersonId；起兵/自立会把顶层 rulerPersonId 写成执行者。
// 执行者即玩家时二者不可调和，必须原子拒绝，既不产出非法档也不私自改写野望（野望转型属 21.16/21.18）。
function ambitionBlocksRulerMirror(state: Liubiao196State, personId: string): boolean {
  return personId === state.playerPersonId && !('holderPersonId' in state.ambition);
}

// FR-2/U3：起兵资格；通用部分复用身份推导与通用个人资格，原因码分资格拒绝类/合法条件不满足类。
export function getLiubiao196RiseEligibility(state: Liubiao196State, personId: string): Readonly<{
  ok: boolean; reason: Liubiao196PersonalActionReason | null; identity: Liubiao196PersonIdentity;
  actor: Liubiao196Person | null; homeCity: Liubiao196City | null; originalFaction: Liubiao196Faction | null;
  lord: Liubiao196Person | null; newFactionId: string;
  reputation: number; reputationThreshold: number;
  publicOrder: number | null; publicOrderThreshold: number; campaignTargeting: boolean;
  currentFavor: number | null; favorDelta: number; resultFavor: number | null; skipFavorChange: boolean;
  rebelIdExists: boolean;
}> {
  const common = getLiubiao196CommonPersonalEligibility(state, personId);
  const actor = common.actor;
  const newFactionId = `rebel-${personId}`;
  const base = {
    ok: false, reason: common.reason, identity: common.identity, actor,
    homeCity: null as Liubiao196City | null, originalFaction: null as Liubiao196Faction | null,
    lord: null as Liubiao196Person | null, newFactionId,
    reputation: actor?.reputation ?? 0, reputationThreshold: liubiao196RiseReputationThreshold,
    publicOrder: null as number | null, publicOrderThreshold: liubiao196RisePublicOrderThreshold,
    campaignTargeting: false,
    currentFavor: null as number | null, favorDelta: liubiao196PoliticalActionFavorDelta,
    resultFavor: null as number | null, skipFavorChange: true, rebelIdExists: false
  };
  if (!common.ok || !actor) return base;
  if (common.identity !== 'ronin') return { ...base, reason: 'not-ronin' };
  const homeCity = state.cities.find((item) => item.id === actor.cityId);
  if (!homeCity) return { ...base, reason: 'no-home-city' };
  const originalFaction = state.factions.find((item) => item.id === homeCity.ownerFactionId);
  if (!originalFaction) return { ...base, homeCity, reason: 'no-owner-faction' };
  const lord = originalFaction.rulerPersonId === null
    ? null : state.persons.find((item) => item.id === originalFaction.rulerPersonId && item.status === 'alive') ?? null;
  const campaignTargeting = state.campaigns.some((item) => item.targetCityId === homeCity.id);
  const publicOrder = getLiubiao196CityPublicOrder(homeCity, isJingzhouTensionActive(state));
  const currentFavor = lord !== null && lord.id !== actor.id ? getLiubiaoPersonRelation(state, lord.id, actor.id).favor : null;
  const skipFavorChange = currentFavor === null;
  const resultFavor = skipFavorChange ? null : clamp(currentFavor + liubiao196PoliticalActionFavorDelta, 0, 100);
  const rebelIdExists = state.factions.some((item) => item.id === newFactionId);
  const derived = { ...base, homeCity, originalFaction, lord, publicOrder, campaignTargeting,
    currentFavor, resultFavor, skipFavorChange, rebelIdExists };
  if (actor.reputation < liubiao196RiseReputationThreshold) return { ...derived, reason: 'reputation-below-threshold' };
  if (publicOrder > liubiao196RisePublicOrderThreshold) return { ...derived, reason: 'public-order-too-high' };
  if (campaignTargeting) return { ...derived, reason: 'city-targeted-by-campaign' };
  if (rebelIdExists) return { ...derived, reason: 'rebel-id-exists' };
  if (ambitionBlocksRulerMirror(state, personId)) return { ...derived, reason: 'ambition-mirror-conflict' };
  return { ...derived, ok: true, reason: null };
}

// FR-2/U3：自立资格；太守/城归属/城数为合法条件不满足类，身份与通用资格为资格拒绝类。
export function getLiubiao196IndependenceEligibility(state: Liubiao196State, personId: string): Readonly<{
  ok: boolean; reason: Liubiao196PersonalActionReason | null; identity: Liubiao196PersonIdentity;
  actor: Liubiao196Person | null; homeCity: Liubiao196City | null; originalFaction: Liubiao196Faction | null;
  lord: Liubiao196Person | null; newFactionId: string;
  reputation: number; reputationThreshold: number;
  cityCount: number; cityCountThreshold: number; campaignTargeting: boolean; governor: boolean;
  doctrine: Liubiao196Faction['doctrine'] | null;
  currentFavor: number | null; favorDelta: number; resultFavor: number | null; skipFavorChange: boolean;
  rebelIdExists: boolean;
}> {
  const common = getLiubiao196CommonPersonalEligibility(state, personId);
  const actor = common.actor;
  const newFactionId = `rebel-${personId}`;
  const base = {
    ok: false, reason: common.reason, identity: common.identity, actor,
    homeCity: null as Liubiao196City | null, originalFaction: null as Liubiao196Faction | null,
    lord: null as Liubiao196Person | null, newFactionId,
    reputation: actor?.reputation ?? 0, reputationThreshold: liubiao196IndependenceReputationThreshold,
    cityCount: 0, cityCountThreshold: liubiao196IndependenceCityCountThreshold,
    campaignTargeting: false, governor: false, doctrine: null as Liubiao196Faction['doctrine'] | null,
    currentFavor: null as number | null, favorDelta: liubiao196PoliticalActionFavorDelta,
    resultFavor: null as number | null, skipFavorChange: true, rebelIdExists: false
  };
  if (!common.ok || !actor) return base;
  if (common.identity !== 'officer') return { ...base, reason: 'not-officer' };
  if (actor.factionId === null) return { ...base, reason: 'no-owner-faction' };
  const originalFaction = state.factions.find((item) => item.id === actor.factionId);
  if (!originalFaction) return { ...base, reason: 'no-owner-faction' };
  const homeCity = state.cities.find((item) => item.id === actor.cityId);
  if (!homeCity) return { ...base, originalFaction, doctrine: originalFaction.doctrine, reason: 'no-home-city' };
  if (homeCity.ownerFactionId !== actor.factionId) {
    return { ...base, homeCity, originalFaction, doctrine: originalFaction.doctrine, reason: 'city-not-owned-by-faction' };
  }
  const governor = actor.office === 'administrator';
  const lord = originalFaction.rulerPersonId === null
    ? null : state.persons.find((item) => item.id === originalFaction.rulerPersonId && item.status === 'alive') ?? null;
  const campaignTargeting = state.campaigns.some((item) => item.targetCityId === homeCity.id);
  const cityCount = state.cities.filter((item) => item.ownerFactionId === actor.factionId).length;
  const currentFavor = lord !== null && lord.id !== actor.id ? getLiubiaoPersonRelation(state, lord.id, actor.id).favor : null;
  const skipFavorChange = currentFavor === null;
  const resultFavor = skipFavorChange ? null : clamp(currentFavor + liubiao196PoliticalActionFavorDelta, 0, 100);
  const rebelIdExists = state.factions.some((item) => item.id === newFactionId);
  const derived = { ...base, homeCity, originalFaction, lord, doctrine: originalFaction.doctrine,
    governor, campaignTargeting, cityCount, currentFavor, resultFavor, skipFavorChange, rebelIdExists };
  if (!governor) return { ...derived, reason: 'not-governor' };
  if (actor.reputation < liubiao196IndependenceReputationThreshold) return { ...derived, reason: 'reputation-below-threshold' };
  if (cityCount < liubiao196IndependenceCityCountThreshold) return { ...derived, reason: 'fewer-than-two-cities' };
  if (campaignTargeting) return { ...derived, reason: 'city-targeted-by-campaign' };
  if (rebelIdExists) return { ...derived, reason: 'rebel-id-exists' };
  if (ambitionBlocksRulerMirror(state, personId)) return { ...derived, reason: 'ambition-mirror-conflict' };
  return { ...derived, ok: true, reason: null };
}

// FR-3/U14：只读权威预览；UI 直接消费，不复制阈值、治安、城数、守军、资源或好感公式。
export function getLiubiao196RiseInArmsPreview(state: Liubiao196State): Readonly<{
  available: boolean; disabledReason: Liubiao196PersonalActionReason | null; disabledMessage: string | null;
  identity: Liubiao196PersonIdentity; personId: string; factionName: string; doctrine: Liubiao196Faction['doctrine'];
  homeCityName: string | null; reputation: number; reputationThreshold: number;
  publicOrder: number | null; publicOrderThreshold: number; campaignTargeting: boolean;
  garrisonBefore: Readonly<{ fixedGarrison: number; movableGarrison: Liubiao196Troops; total: number }> | null;
  garrisonAfter: Readonly<{ fixedGarrison: number; movableGarrison: Liubiao196Troops; total: number }>;
  resourcesBefore: Readonly<{ gold: number; food: number }>;
  resourcesAfter: Readonly<{ gold: number; food: number }>;
  currentFavor: number | null; favorDelta: number; resultFavor: number | null; skipFavorChange: boolean;
  playerPersonIdUnchanged: true;
}> {
  const eligibility = getLiubiao196RiseEligibility(state, state.playerPersonId);
  const homeCity = eligibility.homeCity;
  const afterMovable: Liubiao196Troops = { infantry: eligibility.reputation * 2, cavalry: 0, navy: 0 };
  return {
    available: eligibility.ok, disabledReason: eligibility.reason, disabledMessage: personalActionReasonLabel(eligibility.reason),
    identity: eligibility.identity, personId: state.playerPersonId, factionName: eligibility.newFactionId, doctrine: 'wodao',
    homeCityName: homeCity?.name ?? null,
    reputation: eligibility.reputation, reputationThreshold: eligibility.reputationThreshold,
    publicOrder: eligibility.publicOrder, publicOrderThreshold: eligibility.publicOrderThreshold,
    campaignTargeting: eligibility.campaignTargeting,
    garrisonBefore: homeCity ? { fixedGarrison: homeCity.fixedGarrison, movableGarrison: { ...homeCity.movableGarrison }, total: liubiao196TroopsTotal(homeCity.movableGarrison) } : null,
    garrisonAfter: { fixedGarrison: 0, movableGarrison: afterMovable, total: liubiao196TroopsTotal(afterMovable) },
    resourcesBefore: { gold: 0, food: 0 },
    resourcesAfter: { gold: eligibility.reputation, food: eligibility.reputation * 2 },
    currentFavor: eligibility.currentFavor, favorDelta: eligibility.favorDelta,
    resultFavor: eligibility.resultFavor, skipFavorChange: eligibility.skipFavorChange,
    playerPersonIdUnchanged: true
  };
}

export function getLiubiao196DeclareIndependencePreview(state: Liubiao196State): Readonly<{
  available: boolean; disabledReason: Liubiao196PersonalActionReason | null; disabledMessage: string | null;
  identity: Liubiao196PersonIdentity; personId: string; factionName: string;
  doctrine: Liubiao196Faction['doctrine'] | null; homeCityName: string | null;
  reputation: number; reputationThreshold: number; cityCount: number; cityCountThreshold: number;
  campaignTargeting: boolean; governor: boolean;
  garrisonBefore: Readonly<{ fixedGarrison: number; movableGarrison: Liubiao196Troops; total: number }> | null;
  garrisonAfter: Readonly<{ fixedGarrison: number; movableGarrison: Liubiao196Troops; total: number }> | null;
  resourcesBefore: Readonly<{ gold: number; food: number }>;
  resourcesAfter: Readonly<{ gold: number; food: number }>;
  currentFavor: number | null; favorDelta: number; resultFavor: number | null; skipFavorChange: boolean;
  playerPersonIdUnchanged: true;
}> {
  const eligibility = getLiubiao196IndependenceEligibility(state, state.playerPersonId);
  const homeCity = eligibility.homeCity;
  const garrisonBefore = homeCity ? { fixedGarrison: homeCity.fixedGarrison, movableGarrison: { ...homeCity.movableGarrison }, total: liubiao196TroopsTotal(homeCity.movableGarrison) } : null;
  return {
    available: eligibility.ok, disabledReason: eligibility.reason, disabledMessage: personalActionReasonLabel(eligibility.reason),
    identity: eligibility.identity, personId: state.playerPersonId, factionName: eligibility.newFactionId,
    doctrine: eligibility.doctrine, homeCityName: homeCity?.name ?? null,
    reputation: eligibility.reputation, reputationThreshold: eligibility.reputationThreshold,
    cityCount: eligibility.cityCount, cityCountThreshold: eligibility.cityCountThreshold,
    campaignTargeting: eligibility.campaignTargeting, governor: eligibility.governor,
    garrisonBefore, garrisonAfter: garrisonBefore,
    resourcesBefore: { gold: 0, food: 0 },
    resourcesAfter: { gold: liubiao196IndependenceGold, food: liubiao196IndependenceFood },
    currentFavor: eligibility.currentFavor, favorDelta: eligibility.favorDelta,
    resultFavor: eligibility.resultFavor, skipFavorChange: eligibility.skipFavorChange,
    playerPersonIdUnchanged: true
  };
}

// FR-2/U3：资格拒绝类走 fail 原子拒绝；合法条件不满足类为合法执行失败（软失败，整份状态深度不变）。
function isPoliticalQualificationRejection(reason: Liubiao196PersonalActionReason | null): boolean {
  if (reason === null) return false;
  const qualificationReasons: readonly Liubiao196PersonalActionReason[] = [
    'person-missing', 'not-alive', 'in-transit', 'severe-health', 'captive',
    'not-ronin', 'not-officer', 'no-home-city', 'no-owner-faction', 'rebel-id-exists'
  ];
  return qualificationReasons.includes(reason);
}

// FR-5/FR-8/FR-9/FR-10/U7/U8/U9/U12/U15：起兵原子转换。资格拒绝原子不变；成功按
// 「建势力/写城与人物/好感 → G9 撤离（逐人 log）→ 一条主 log → 一条 occupation 记忆」固定顺序。
function riseInArms(state: Liubiao196State): Liubiao196State {
  const eligibility = getLiubiao196RiseEligibility(state, state.playerPersonId);
  if (isPoliticalQualificationRejection(eligibility.reason)) fail(`rise-in-arms rejected: ${eligibility.reason}`);
  if (!eligibility.ok) return state;
  if (!eligibility.actor || !eligibility.homeCity || !eligibility.originalFaction) {
    fail(`rise-in-arms rejected: ${eligibility.reason ?? 'person-missing'}`);
  }
  const actor = eligibility.actor;
  const homeCity = eligibility.homeCity;
  const originalFaction = eligibility.originalFaction;
  const newFactionId = eligibility.newFactionId;
  const garrisonAfter: Liubiao196Troops = { infantry: actor.reputation * 2, cavalry: 0, navy: 0 };
  let next: Liubiao196State = {
    ...state,
    factions: [...state.factions, {
      id: newFactionId, name: actor.name, doctrine: 'wodao', rulerPersonId: actor.id, designatedHeirPersonId: null,
      resources: { gold: actor.reputation, food: actor.reputation * 2 }
    }],
    cities: state.cities.map((item) => item.id === homeCity.id ? {
      ...item, ownerFactionId: newFactionId, fixedGarrison: 0, movableGarrison: garrisonAfter, developmentFocus: null
    } : item),
    persons: state.persons.map((item) => item.id === actor.id ? { ...item, factionId: newFactionId } : item),
    rulerPersonId: actor.id
  };
  if (!eligibility.skipFavorChange && eligibility.lord !== null) {
    next = { ...next, personRelations: adjustPersonRelation(next.personRelations, eligibility.lord.id, actor.id, liubiao196PoliticalActionFavorDelta, 0) };
  }
  const evacuees = next.persons.filter((item) => item.id !== actor.id && item.status === 'alive' && item.captive === null
    && item.cityId === homeCity.id && item.factionId === originalFaction.id);
  next = evacuatePersons(next, evacuees, homeCity.id, originalFaction.id);
  const favorText = eligibility.skipFavorChange
    ? '原势力无存活君主或君主即本人，跳过好感变更'
    : `原君主${eligibility.lord?.name ?? ''}好感 ${eligibility.currentFavor} → ${eligibility.resultFavor}（${eligibility.favorDelta}）`;
  next = { ...next, log: [...next.log, `起兵：${actor.name}于${homeCity.name}起兵，建立${actor.name}（我道）；城池归新势力，固定守军 0、可调守军 ${liubiao196TroopsTotal(garrisonAfter)}（步 ${garrisonAfter.infantry}/骑 ${garrisonAfter.cavalry}/水 ${garrisonAfter.navy}），新势力金 ${actor.reputation}/粮 ${actor.reputation * 2}，${favorText}。`] };
  const memory = recordPersonMemory(next, { actorPersonId: actor.id, targetPersonId: null, cityId: homeCity.id, eventType: 'occupation' });
  return { ...next, persons: memory.persons, personMemories: memory.personMemories };
}

// FR-6/FR-7/FR-8/FR-9/FR-10/U7/U8/U9/U12/U15：自立原子转换；守军逐字段保留，方针沿用原势力，官职解除。
function declareIndependence(state: Liubiao196State): Liubiao196State {
  const eligibility = getLiubiao196IndependenceEligibility(state, state.playerPersonId);
  if (isPoliticalQualificationRejection(eligibility.reason)) fail(`declare-independence rejected: ${eligibility.reason}`);
  if (!eligibility.ok) return state;
  if (!eligibility.actor || !eligibility.homeCity || !eligibility.originalFaction) {
    fail(`declare-independence rejected: ${eligibility.reason ?? 'person-missing'}`);
  }
  const actor = eligibility.actor;
  const homeCity = eligibility.homeCity;
  const originalFaction = eligibility.originalFaction;
  const newFactionId = eligibility.newFactionId;
  let next: Liubiao196State = {
    ...state,
    factions: [...state.factions, {
      id: newFactionId, name: actor.name, doctrine: originalFaction.doctrine, rulerPersonId: actor.id, designatedHeirPersonId: null,
      resources: { gold: liubiao196IndependenceGold, food: liubiao196IndependenceFood }
    }],
    cities: state.cities.map((item) => item.id === homeCity.id ? { ...item, ownerFactionId: newFactionId, developmentFocus: null } : item),
    // 必须先把执行者 factionId 改为新势力 id，使 §5.2 撤离谓词自然排除新君主（U8）。
    persons: state.persons.map((item) => item.id === actor.id ? { ...item, factionId: newFactionId, office: 'none' as const } : item),
    rulerPersonId: actor.id
  };
  if (!eligibility.skipFavorChange && eligibility.lord !== null) {
    next = { ...next, personRelations: adjustPersonRelation(next.personRelations, eligibility.lord.id, actor.id, liubiao196PoliticalActionFavorDelta, 0) };
  }
  const evacuees = next.persons.filter((item) => item.id !== actor.id && item.status === 'alive' && item.captive === null
    && item.cityId === homeCity.id && item.factionId === originalFaction.id);
  next = evacuatePersons(next, evacuees, homeCity.id, originalFaction.id);
  const favorText = eligibility.skipFavorChange
    ? '原势力无存活君主或君主即本人，跳过好感变更'
    : `原君主${eligibility.lord?.name ?? ''}好感 ${eligibility.currentFavor} → ${eligibility.resultFavor}（${eligibility.favorDelta}）`;
  next = { ...next, log: [...next.log, `自立：${actor.name}于${homeCity.name}自立，建立${actor.name}（方针沿用${originalFaction.name}）；城池归新势力且守军保留（固定 ${homeCity.fixedGarrison}/可调 ${liubiao196TroopsTotal(homeCity.movableGarrison)}），新势力金 ${liubiao196IndependenceGold}/粮 ${liubiao196IndependenceFood}，官职解除，${favorText}，无条约。`] };
  const memory = recordPersonMemory(next, { actorPersonId: actor.id, targetPersonId: null, cityId: homeCity.id, eventType: 'occupation' });
  return { ...next, persons: memory.persons, personMemories: memory.personMemories };
}

// FR-4~FR-6/U5/U6：浪人仕官。阈值不足是合法执行失败（状态深度不变、无 log/记忆/通知），
// 其余前置不足一律 fail 原子拒绝；成功仅写所属/忠诚/官职，身份由 helper 即时变化。
function serveFaction(state: Liubiao196State): Liubiao196State {
  const eligibility = getLiubiao196ServeEligibility(state, state.playerPersonId);
  if (eligibility.reason !== null && eligibility.reason !== 'threshold-not-met') {
    fail(`serve-faction rejected: ${eligibility.reason}`);
  }
  if (!eligibility.actor || !eligibility.city || !eligibility.ownerFaction || !eligibility.lord) {
    fail(`serve-faction rejected: ${eligibility.reason ?? 'person-missing'}`);
  }
  if (!eligibility.meetsThreshold) return state;
  const actor = eligibility.actor;
  const owner = eligibility.ownerFaction;
  const served: Liubiao196State = {
    ...state,
    persons: state.persons.map((item) => item.id === actor.id
      ? { ...item, factionId: owner.id, loyalty: liubiao196ServeLoyalty, office: 'none' as const }
      : item),
    log: [...state.log, `仕官：${actor.name}仕官于${owner.name}，忠诚设为 ${liubiao196ServeLoyalty}。`]
  };
  // FR-11/U11：复用 'recruitment'（importance 1 由既有 helper 推导），不新增 eventType。
  const memoryState = recordPersonMemory(served, {
    actorPersonId: actor.id, targetPersonId: actor.id, cityId: actor.cityId, eventType: 'recruitment'
  });
  return { ...served, persons: memoryState.persons, personMemories: memoryState.personMemories };
}

// FR-8~FR-10/U8/U9/U10：武将下野。资格拒绝原子不变；成功仅写所属/官职/名望/原君主好感并清理引用闭包，
// log-only 不写记忆（eventType 联合无「下野」类），不触发继承、不改顶层玩家/君主引用。
function retireFromFaction(state: Liubiao196State): Liubiao196State {
  const eligibility = getLiubiao196RetireEligibility(state, state.playerPersonId);
  if (!eligibility.ok || !eligibility.actor || !eligibility.ownerFaction) {
    fail(`retire-from-faction rejected: ${eligibility.reason ?? 'person-missing'}`);
  }
  const actor = eligibility.actor;
  const cleaned = clearFactionlessReferences(state, new Set([actor.id]));
  const persons = cleaned.persons.map((item) => item.id === actor.id
    ? { ...item, factionId: null, office: 'none' as const, reputation: eligibility.resultReputation }
    : item);
  const relations = eligibility.skipFavorChange || eligibility.currentFavor === null || eligibility.lordId === null
    ? cleaned.personRelations
    : adjustPersonRelation(cleaned.personRelations, eligibility.lordId, actor.id, liubiao196RetireFavorDelta, 0);
  const favorText = eligibility.skipFavorChange
    ? '原君主已故或不存在，跳过好感变更'
    : `原君主好感 ${eligibility.currentFavor} → ${eligibility.resultFavor}（${liubiao196RetireFavorDelta}）`;
  return {
    ...cleaned,
    persons,
    personRelations: relations,
    log: [...cleaned.log, `下野：${actor.name}离开${eligibility.ownerFaction.name}，驻地${actor.cityId}不变，${favorText}，名望 ${eligibility.currentReputation} → ${eligibility.resultReputation}（${liubiao196RetireReputationDelta}）。`]
  };
}

export function getLiubiao196CityActionPersons(state: Liubiao196State, factionId: string, cityId: string) {
  return state.persons.filter((item) => item.factionId === factionId && item.cityId === cityId
    && item.status === 'alive' && getLiubiao196PersonAge(item, state.date) >= 16
    && item.health !== 'severe' && !isPersonInTransit(state, item.id));
}

export type Liubiao196PersonAction = 'visit' | 'recruit' | 'gift';
export type Liubiao196PersonActionPreview = Readonly<{
  action: Liubiao196PersonAction; actorPersonId: string; targetPersonId: string;
  available: boolean; disabledReason: string | null; cooldownRemaining: number;
  favor: number; trust: number; resultFavor: number; resultTrust: number;
  costGold: number; reputationThreshold: number | null; result: 'success' | 'failure' | null;
}>;

function personActionCooldownDays(action: Liubiao196PersonAction) {
  return identityActionParams[action].cooldownDays;
}

function identityActionRelation(
  relations: readonly Liubiao196PersonRelation[], fromPersonId: string, toPersonId: string,
  favorDelta: number, trustDelta: number
) {
  const { relationInitial, relationFloor, relationCap } = identityActionParams.visit;
  const current = relations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId)
    ?? { fromPersonId, toPersonId, favor: relationInitial, trust: relationInitial };
  const updated = {
    ...current,
    favor: clamp(current.favor + favorDelta, relationFloor, relationCap),
    trust: clamp(current.trust + trustDelta, relationFloor, relationCap)
  };
  return relations.some((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId)
    ? relations.map((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId ? updated : item)
    : [...relations, updated];
}

function getIdentityActionRelation(state: Liubiao196State, fromPersonId: string, toPersonId: string) {
  const { relationInitial } = identityActionParams.visit;
  if (fromPersonId === toPersonId) return { favor: identityActionParams.visit.relationCap, trust: identityActionParams.visit.relationCap };
  const relation = state.personRelations.find((item) => item.fromPersonId === fromPersonId && item.toPersonId === toPersonId);
  return relation ? { favor: relation.favor, trust: relation.trust } : { favor: relationInitial, trust: relationInitial };
}

function personActionCooldownRemaining(
  state: Liubiao196State, actorPersonId: string, targetPersonId: string, action: Liubiao196PersonAction
) {
  const record = state.personActionCooldowns.find((item) => item.actorPersonId === actorPersonId
    && item.targetPersonId === targetPersonId && item.action === action);
  if (!record) return 0;
  return Math.max(0, dateOrdinal(addDays(record.lastUsedDate, personActionCooldownDays(action))) - dateOrdinal(state.date));
}

export function getLiubiao196PersonActionPreview(
  state: Liubiao196State, action: Liubiao196PersonAction, targetPersonId: string
): Liubiao196PersonActionPreview {
  const actor = state.persons.find((item) => item.id === state.playerPersonId);
  const target = state.persons.find((item) => item.id === targetPersonId);
  const actorPersonId = actor?.id ?? state.playerPersonId;
  const cooldownRemaining = actor && target
    ? personActionCooldownRemaining(state, actor.id, target.id, action) : 0;
  const relation = actor && target ? getIdentityActionRelation(state, target.id, actor.id)
    : { favor: identityActionParams.visit.relationInitial, trust: identityActionParams.visit.relationInitial };
  const favor = relation.favor;
  const trust = relation.trust;
  const reputationThreshold = action === 'recruit' && target
    ? target.reputation + identityActionParams.recruit.reputationMargin : null;
  const unavailable = (disabledReason: string): Liubiao196PersonActionPreview => ({
    action, actorPersonId, targetPersonId, available: false, disabledReason, cooldownRemaining,
    favor, trust, resultFavor: favor, resultTrust: trust,
    costGold: action === 'gift' ? identityActionParams.gift.costGold : 0, reputationThreshold, result: null
  });
  if (!actor || actor.status !== 'alive') return unavailable('玩家人物不存在或已故');
  if (actor.health === 'severe' || isPersonInTransit(state, actor.id)) return unavailable('执行者处于重病或在途状态');
  if (!target) return unavailable('目标人物不存在');
  if (target.id === actor.id) return unavailable('不能对自己执行人物行动');
  if (target.status !== 'alive') return unavailable('目标人物已故');
  if (isPersonInTransit(state, target.id)) return unavailable('目标人物处于在途状态');
  if (target.cityId !== actor.cityId) return unavailable('目标人物不在同一城市');
  if (action === 'recruit') {
    if (actor.factionId === null) return unavailable('浪人不能执行登用');
    const owner = state.factions.find((item) => item.id === actor.factionId);
    const targetFaction = target.factionId === null ? null : state.factions.find((item) => item.id === target.factionId);
    if (!owner || !(owner.rulerPersonId === actor.id
      || actor.office === 'administrator' && actor.cityId === target.cityId)) return unavailable('仅君主或目标城市太守可执行登用');
    if (target.captive !== null) return unavailable('被俘人物不能被登用');
    if (target.factionId === actor.factionId) return unavailable('目标已属于本方');
    if (targetFaction?.rulerPersonId === target.id) return unavailable('不能登用其他势力君主');
  }
  if (action === 'gift') {
    if (actor.factionId === null) return unavailable('浪人没有势力共同库存，不能赠礼');
    const owner = state.factions.find((item) => item.id === actor.factionId);
    if (!owner || owner.resources.gold < identityActionParams.gift.costGold) return unavailable('势力共同库存不足');
  }
  if (cooldownRemaining > 0) return unavailable(`行动冷却未届满：还需 ${cooldownRemaining} 日`);
  const result = action === 'recruit'
    ? favor >= identityActionParams.recruit.favorThreshold
      || actor.reputation >= target.reputation + identityActionParams.recruit.reputationMargin ? 'success' : 'failure'
    : null;
  const resultFavor = action === 'visit'
    ? Math.min(identityActionParams.visit.relationCap, favor + identityActionParams.visit.favorBase
      + Math.floor(actor.charisma / identityActionParams.visit.charismaDivisor))
    : action === 'gift' ? Math.min(identityActionParams.gift.relationCap, favor + identityActionParams.gift.favorDelta)
      : result === 'failure' ? Math.max(identityActionParams.visit.relationFloor,
        favor + identityActionParams.recruit.failureFavorDelta) : favor;
  const resultTrust = action === 'visit'
    ? Math.min(identityActionParams.visit.relationCap, trust + identityActionParams.visit.trustDelta) : trust;
  return {
    action, actorPersonId, targetPersonId, available: true, disabledReason: null, cooldownRemaining,
    favor, trust, resultFavor, resultTrust,
    costGold: action === 'gift' ? identityActionParams.gift.costGold : 0, reputationThreshold, result
  };
}

function withPersonActionCooldown(
  state: Liubiao196State, actorPersonId: string, targetPersonId: string, action: Liubiao196PersonAction
) {
  const cooldown = { actorPersonId, targetPersonId, action, lastUsedDate: { ...state.date } } as const;
  return [
    ...state.personActionCooldowns.filter((item) =>
      item.actorPersonId !== actorPersonId || item.targetPersonId !== targetPersonId || item.action !== action),
    cooldown
  ];
}

function executePersonAction(
  state: Liubiao196State, action: Liubiao196PersonAction, targetPersonId: string
): Liubiao196State {
  const preview = getLiubiao196PersonActionPreview(state, action, targetPersonId);
  if (!preview.available) fail(preview.disabledReason ?? 'person action is not available');
  const actor = person(state, preview.actorPersonId);
  const target = person(state, targetPersonId);
  const params = identityActionParams;
  let persons = state.persons;
  let personRelations = state.personRelations;
  let factions = state.factions;
  if (action === 'visit') {
    personRelations = identityActionRelation(
      personRelations, target.id, actor.id,
      params.visit.favorBase + Math.floor(actor.charisma / params.visit.charismaDivisor),
      params.visit.trustDelta
    );
  } else if (action === 'gift') {
    const owner = faction(state, actor.factionId!);
    factions = factions.map((item) => item.id === owner.id ? {
      ...item, resources: { ...item.resources, gold: item.resources.gold - params.gift.costGold }
    } : item);
    personRelations = identityActionRelation(personRelations, target.id, actor.id, params.gift.favorDelta, 0);
  } else if (preview.result === 'success') {
    persons = persons.map((item) => item.id === actor.id
      ? { ...item, reputation: clamp(item.reputation + params.recruit.successReputationDelta, 0, 1000) }
      : item.id === target.id
        ? { ...item, factionId: actor.factionId, loyalty: params.recruit.successLoyalty, office: 'none' as const }
        : item);
  } else {
    personRelations = identityActionRelation(personRelations, target.id, actor.id, params.recruit.failureFavorDelta, 0);
  }
  const interim: Liubiao196State = {
    ...state, persons, personRelations, factions,
    personActionCooldowns: withPersonActionCooldown(state, actor.id, target.id, action),
    log: [...state.log, action === 'visit'
      ? `${actor.name}拜访${target.name}，好感 ${preview.favor}→${preview.resultFavor}，信任 ${preview.trust}→${preview.resultTrust}。`
      : action === 'gift'
        ? `${actor.name}向${target.name}赠礼，耗费${params.gift.costGold}金，好感 ${preview.favor}→${preview.resultFavor}。`
        : preview.result === 'success'
          ? `${actor.name}登用${target.name}，对方加入本方，忠诚设为${params.recruit.successLoyalty}。`
          : `${actor.name}登用${target.name}失败，好感 ${preview.favor}→${preview.resultFavor}。`]
  };
  const memoryState = recordPersonMemory(interim, {
    actorPersonId: actor.id, targetPersonId: target.id, cityId: actor.cityId,
    eventType: action === 'visit' ? 'visit' : action === 'gift' ? 'gift' : 'recruitment'
  });
  return { ...interim, persons: memoryState.persons, personMemories: memoryState.personMemories };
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
  if (state.playerPersonId !== state.rulerPersonId || state.rulerPersonId !== faction(state, factionId).rulerPersonId) return [];
  const player = person(state, state.playerPersonId);
  if (player.status !== 'alive' || getLiubiao196PersonAge(player, state.date) < 16 || player.health === 'severe' || isPersonInTransit(state, player.id)) return [];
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
        if (developmentOfficer && target.fort < liubiao196FortifyParams.maxFort
          && getLiubiao196FortifyCooldownRemaining(state, target) === 0
          && owner.resources.gold >= liubiao196FortifyParams.costGold && owner.resources.food >= liubiao196FortifyParams.costFood) {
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
      const ransomPreview = getLiubiao196PayRansomPreview(state);
      if (ransomPreview.available) candidates.push({
        actionId: 'A-MIL-005', targetId: state.playerPersonId,
        command: { type: 'pay-ransom' },
        rationale: `玩家人物被 NPC ${ransomPreview.capturerFactionName}俘获，原势力库存足以支付赎金；此建议不会自动付款。`
      });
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
    // U3 最小 guard：玩家接替候选中排除被俘者。
    const candidatePeople = remainingPersons.filter((item) => item.status === 'alive' && item.captive === null && getLiubiao196PersonAge(item, next.date) >= 16 && item.health !== 'severe');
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
    // Use event-time visibility, not the temporary rulerless state during death cleanup.
    const memoryState = recordPersonMemories({ ...next, persons: remainingPersons }, memoryEvents, next);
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
  return {
    ...state,
    cities: state.cities.map((item) => targetCities.has(item.id)
      ? { ...item, ownerFactionId: senderId, developmentFocus: null } : item),
    factions: state.factions.filter((item) => item.id !== targetId).map((item) => item.id === senderId
      ? { ...item, resources: { gold: item.resources.gold + target.resources.gold, food: item.resources.food + target.resources.food } }
      : item),
    persons,
    // 求和/结盟/联姻永久条约全解除；D10：仅移除指向消亡势力的停战，第三方存续双方的停战继续递减。
    treaties: state.treaties.filter((item) => item.fromFactionId !== targetId && item.toFactionId !== targetId),
    truces: state.truces.filter((item) => item.factionAId !== targetId && item.factionBId !== targetId),
    campaigns: state.campaigns.filter((item) => item.factionId !== targetId),
    // 已消亡势力的提议（含本次已接受记录）不能留作活动引用；结果由回应通知与日志承载（D4）。
    proposals: state.proposals.filter((item) => item.fromFactionId !== targetId && item.toFactionId !== targetId),
    armies: state.armies.filter((item) => item.factionId !== targetId),
    transfers: state.transfers.filter((item) => item.factionId !== targetId),
    personTransfers: state.personTransfers.filter((item) => item.factionId !== targetId),
    scoutedRoads: state.scoutedRoads.filter((item) => item.observerFactionId !== targetId && item.scoutedFactionId !== targetId),
    // 复用 refreshLiubiao196Intelligence 的清理语义（:4201-:4211）：观察者势力已消亡即删其报告；
    // 其他观察者的 ownerFactionName 是观测时字符串快照，不带活动 ID 引用，逐项保留。
    intelligenceReports: state.intelligenceReports.filter((item) => item.observerFactionId !== targetId),
    notifications: state.notifications.filter((item) => !item.battleReport
      || item.battleReport.attackerFactionId !== targetId && item.battleReport.defenderFactionId !== targetId)
  };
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
    && proposal.fromFactionId === 'liu-biao'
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
        && (favorOfRecipientToSender >= liubiao196DiplomacyParams.submissionFavorThreshold || forceCondition);
    } else if (isAid) {
      accepted = noCommonRejection
        && favorOfRecipientToSender >= liubiao196DiplomacyParams.aidFavorThreshold;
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
        title: `${recipient.name}${decision}了刘表提出的${actionName}请求。`, pause: true
      }],
      log: [...base.log, `${recipient.name}${decision}了刘表提出的${actionName}请求。`, ...truceLog]
    };
    const memoryState = recordPersonMemory(resolved, {
      actorPersonId: sender.rulerPersonId,
      targetPersonId: recipient.rulerPersonId, cityId: null,
      eventType: accepted ? isAid ? 'aid' : 'treaty' : 'proposal'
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
          || hasActiveTruce(next, currentFaction.id, candidate.ownerFactionId)
          || hasActiveGiftProtection(next, currentFaction.id, candidate.ownerFactionId)
          || next.campaigns.some((campaign) => campaign.targetCityId === candidate.id)) return [];
        const defense = liubiao196CityDefense(candidate);
        const attackTroops = minimumWinningTroops(defense, commander, source.training);
        return attackTroops <= troops ? [{ city: candidate, defense, distance, troops: attackTroops }] : [];
      }).sort((first, second) => first.defense - second.defense || first.distance - second.distance || first.city.id.localeCompare(second.city.id))[0];
      const foodRequirement = target ? getLiubiao196CampaignFoodRequirement(next, source.id, target.city.id, target.troops) : 0;
      if (!target || faction(next, currentFaction.id).resources.food < foodRequirement) continue;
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

function advanceDay(state: Liubiao196State): Liubiao196State {
  if (state.notifications.some((notification) => isLiubiao196BlockingNotification(state, notification))) return state;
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
    proposals: overdue.proposals.map((proposal) => proposal.status === 'pending' ? { ...proposal, daysRemaining: proposal.daysRemaining - 1 } : proposal)
  };
  next = advanceAnnualEducation(next);
  next = reinforceNpcCampaignTargets(next);
  next = resolveCampaigns(next);
  next = releaseExpiredCaptives(next);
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
  if (date.day !== 1) return settleDailyAmbitions(next, captiveAtStart);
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
  const incomeSettled = { ...next, cities: grownCities, factions: updatedFactions };
  const developed = runMonthlyPlayerAutoDevelopment(incomeSettled);
  const settled = { ...developed, log: [...developed.log, `${date.year}年${date.month}月：月度税收、人口增长已结算。`] };
  const npcSettled = runMonthlyNpcStrategy(refreshLiubiao196Intelligence(settled));
  return settleDailyAmbitions(settleMonthlyPersonHealth(rollMonthlyRandomEvent(npcSettled)), captiveAtStart);
}

// 21.05/21.06 §5.3:137：被俘人物不得执行命令。玩家面向入口统一拦截；
// NPC/系统内部结算走 applyLiubiao196CommandInternal，不把玩家被俘态误加给 NPC 动作。
// advance-day 是系统日历、acknowledge-notification 是通知确认，二者不属人物行动；
// pay-ransom 是被俘玩家唯一例外；已有专用资格/原因码的命令保持原失败契约。
function assertNoCaptiveCommandActor(state: Liubiao196State, command: Liubiao196Command, includePlayer: boolean): void {
  if (command.type === 'advance-day' || command.type === 'pay-ransom' || command.type === 'acknowledge-notification') return;
  if (command.type === 'marry-person' || command.type === 'take-concubine' || command.type === 'adopt-child'
    || command.type === 'set-education-focus' || command.type === 'select-player-character' || command.type === 'choose-successor'
    || command.type === 'designate-heir' || command.type === 'appoint' || command.type === 'serve-faction'
    || command.type === 'retire-from-faction' || command.type === 'rise-in-arms' || command.type === 'declare-independence'
    || command.type === 'ransom-captive' || command.type === 'draft-captive' || command.type === 'execute-captive') {
    // 这些命令已有 captive 守卫与稳定原因码，MUST NOT 用统一消息覆盖既有契约。
    return;
  }
  const personIds: string[] = includePlayer ? [state.playerPersonId] : [];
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
  if (playerCommand) {
    const playerCharacter = person(state, state.playerPersonId);
    const playerIsRuler = owner.rulerPersonId === playerCharacter.id;
    const playerIsGovernor = playerCharacter.office === 'administrator' && playerCharacter.cityId === target.id;
    if (playerCharacter.status !== 'alive' || playerCharacter.factionId !== owner.id || (!playerIsRuler && !playerIsGovernor)) {
      fail('civic action requires the player to be the city governor or faction ruler');
    }
  }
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
  if (command.type === 'advance-day') return advanceDay(state);
  if (command.type === 'visit-person') return executePersonAction(state, 'visit', command.targetPersonId);
  if (command.type === 'recruit-person') return executePersonAction(state, 'recruit', command.targetPersonId);
  if (command.type === 'gift-person') return executePersonAction(state, 'gift', command.targetPersonId);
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
    void command;
    fail('heir designation is not part of the MVP');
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
    // 21.05/21.06 §5.3:137：统一守卫对 appoint 保留专用原因码，故在此显式检查执行方。
    // 玩家执行者，以及命令语义中的任命方（势力君主，可能与玩家执行者不同）被俘时整笔拒绝。
    if (playerCommand) {
      const actor = person(state, state.playerPersonId);
      if (actor.factionId !== owner.id || owner.rulerPersonId !== actor.id) {
        fail('only the faction ruler may manage offices');
      }
      if (actor.captive !== null) fail('a captive person cannot be appointed');
      const appointingRuler = owner.rulerPersonId === null ? null : state.persons.find((item) => item.id === owner.rulerPersonId);
      if (appointingRuler && appointingRuler.id !== actor.id && appointingRuler.captive !== null) fail('a captive person cannot be appointed');
    }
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
    // 21.09 FR-6：停战独立判据，不修改上方永久条约语义；拒绝发生在扣兵/扣粮/写入在途出征之前。
    if (hasActiveTruce(state, owner.id, target.ownerFactionId)) fail('campaign blocked by an active truce');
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
  if (command.type === 'recall-campaign') {
    const owner = faction(state, command.factionId);
    const campaign = state.campaigns.find((item) => item.id === command.campaignId);
    // FR-1：仅己方、remainingDays > 0 的在途出征可召回；到达当日实体已由 resolveCampaigns 移除。
    if (!campaign || campaign.factionId !== owner.id || campaign.remainingDays <= 0) fail('campaign is not eligible for recall');
    // FR-2 / U2：授权来自君主身份（该势力 rulerPersonId === 当前玩家人物），与 launch-campaign 的权限口径一致。
    if (owner.rulerPersonId !== state.playerPersonId) fail('only the faction ruler can recall a campaign');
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
    // U1：召回成功仅追加一条 log；不新增 notifications、不扩 battleReport、不暂停，沿用训练 §13 第 12 条口径。
    // FR-3/FR-6/FR-8：返兵进出发城 movableGarrison、出征实体移除；不写 resources.food（粮草不退）、
    // 不写 persons（在途状态由 campaigns 派生）、不改目标城/归属/动员/条约/提议/RNG。
    return {
      ...state,
      cities: state.cities.map((item) => item.id === origin.id ? addGarrison(item, survivors) : item),
      campaigns: state.campaigns.filter((item) => item.id !== campaign.id),
      log: [...state.log, `君主召回出征${campaign.id}：主将${commander.name}自${origin.name}撤军（原目标${target.name}），损失${losses}人，${returned}人返回${origin.name}。`]
    };
  }
  // 21.10 切片 B / FR-1：赠礼为即时动作，不是提议；任何失败均原子拒绝，序列化状态深度不变。
  if (command.type === 'gift-diplomacy') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== 'liu-biao' || command.toFactionId === sender.id) fail('only the player faction can send gifts to another faction');
    if (state.playerPersonId !== state.rulerPersonId || sender.rulerPersonId === null || recipient.rulerPersonId === null) {
      fail('only the player ruler can send gifts');
    }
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
    const memoryState = recordPersonMemory(updated, {
      actorPersonId: sender.rulerPersonId, targetPersonId: recipient.rulerPersonId, cityId: null, eventType: 'gift'
    });
    return { ...updated, persons: memoryState.persons, personMemories: memoryState.personMemories };
  }
  // 21.10 切片 B / FR-3：断交即时解除该对势力全部永久条约，冻结被解除类型 30 日；停战不受影响。
  if (command.type === 'break-treaty') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== 'liu-biao' || command.toFactionId === sender.id) fail('only the player faction can break treaties');
    if (state.playerPersonId !== state.rulerPersonId || sender.rulerPersonId === null || recipient.rulerPersonId === null) {
      fail('only the player ruler can break treaties');
    }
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
    return { ...updated, persons: memoryState.persons, personMemories: memoryState.personMemories };
  }
  if (command.type === 'propose-diplomacy') {
    const sender = faction(state, command.fromFactionId); const recipient = faction(state, command.toFactionId);
    if (sender.id !== 'liu-biao') fail('only the player faction can send diplomacy proposals');
    if (state.playerPersonId !== state.rulerPersonId) fail('only the ruler can send diplomacy proposals');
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
    if (state.playerPersonId !== state.rulerPersonId) fail('only the ruler can manage diplomacy proposals');
    if (!proposal || proposal.status !== 'pending' || proposal.fromFactionId !== 'liu-biao') fail('only a pending player proposal can be withdrawn');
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
  if (command.type === 'set-development-focus') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const playerCharacter = person(state, state.playerPersonId);
    if (command.focus !== null && command.focus !== 'commerce' && command.focus !== 'agriculture') fail('development focus is invalid');
    if (target.ownerFactionId !== owner.id || playerCharacter.factionId !== owner.id) fail("development focus requires the player faction's friendly city");
    const playerIsRuler = owner.rulerPersonId === playerCharacter.id;
    const playerIsGovernor = playerCharacter.office === 'administrator' && playerCharacter.cityId === target.id;
    if (playerCharacter.status !== 'alive' || (!playerIsRuler && !playerIsGovernor)) {
      fail('development focus requires the player to be the city governor or faction ruler');
    }
    return {
      ...state,
      cities: state.cities.map((item) => item.id === target.id ? { ...item, developmentFocus: command.focus } : item)
    };
  }
  if (command.type === 'develop-commerce' || command.type === 'develop-agriculture') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const playerCharacter = person(state, state.playerPersonId);
    const kind = command.type === 'develop-commerce' ? 'commerce' : 'agriculture';
    if (target.ownerFactionId !== owner.id || playerCharacter.factionId !== owner.id) fail("development requires the player faction's friendly city");
    if (getLiubiao196IncumbentGovernor(state, target.id)) fail('manual development is unavailable for a city with an appointed governor');
    const playerIsRuler = owner.rulerPersonId === playerCharacter.id;
    const playerIsGovernor = playerCharacter.office === 'administrator' && playerCharacter.cityId === target.id;
    if (!playerIsRuler && !playerIsGovernor) fail('development requires the player to be the city governor or faction ruler');
    return applyCityDevelopment(state, owner.id, target.id, command.officerId, kind);
  }
  if (command.type === 'fortify-city') {
    const owner = faction(state, command.factionId);
    const target = city(state, command.cityId);
    const officer = person(state, command.officerId);
    const playerCharacter = person(state, state.playerPersonId);
    if (target.ownerFactionId !== owner.id || playerCharacter.factionId !== owner.id) fail('fortification requires the player faction\'s friendly city');
    const playerIsRuler = owner.rulerPersonId === playerCharacter.id;
    const playerIsGovernor = playerCharacter.office === 'administrator' && playerCharacter.cityId === target.id;
    if (!playerIsRuler && !playerIsGovernor) fail('fortification requires the player to be the city governor or faction ruler');
    // §1.1 资格口径与发展/训练共用同一 helper：太守或君主、驻城、存活、成年、非重病、非在途。
    if (!getLiubiao196DevelopmentOfficers(state, owner.id, target.id).some((item) => item.id === officer.id)) fail('fortification requires an eligible resident city governor or faction ruler as executor');
    if (target.fort >= liubiao196FortifyParams.maxFort) fail('fortification has reached the cap');
    if (getLiubiao196FortifyCooldownRemaining(state, target) > 0) fail('fortification cooldown has not elapsed');
    if (owner.resources.gold < liubiao196FortifyParams.costGold || owner.resources.food < liubiao196FortifyParams.costFood) fail('insufficient gold or food for fortification');
    const nextFort = Math.min(liubiao196FortifyParams.maxFort, target.fort + liubiao196FortifyParams.increment);
    // 成功只写城防、冷却与资源并追加一条 log：不耗天/RNG、不改通知/战报/暂停或其它城市工程。
    return {
      ...state,
      cities: state.cities.map((item) => item.id !== target.id ? item
        : { ...item, fort: nextFort, cityWorks: { ...item.cityWorks, lastFortifyDate: { ...state.date } } }),
      factions: state.factions.map((item) => item.id === owner.id
        ? { ...item, resources: {
          gold: item.resources.gold - liubiao196FortifyParams.costGold,
          food: item.resources.food - liubiao196FortifyParams.costFood
        } } : item),
      log: [...state.log, `${target.name}修筑城防，城防由${target.fort}提升至${nextFort}，耗费${liubiao196FortifyParams.costGold}金与${liubiao196FortifyParams.costFood}粮。`]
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
  // U1：索赎/登用/处斩/缴纳赎金单一命令经既有分派与 applyLiubiao196Command 统一包装（日志裁剪 + 情报刷新）。
  if (command.type === 'ransom-captive') return ransomCaptive(state, command);
  if (command.type === 'draft-captive') return draftCaptive(state, command);
  if (command.type === 'execute-captive') return executeCaptive(state, command);
  if (command.type === 'pay-ransom') return payRansom(state);
  // 21.13/21.14 仕官 / 下野经既有分派与 applyLiubiao196Command 统一包装（日志裁剪 + 情报刷新）。
  if (command.type === 'serve-faction') return serveFaction(state);
  if (command.type === 'retire-from-faction') return retireFromFaction(state);
  // 21.15 起兵 / 自立经既有分派与 applyLiubiao196Command 统一包装（日志裁剪 + 情报刷新）。
  if (command.type === 'rise-in-arms') return riseInArms(state);
  if (command.type === 'declare-independence') return declareIndependence(state);
  // R-MAP-005 主动谍报同样经既有包装：失败原子拒绝，成功后刷新被动视野情报。
  if (command.type === 'scout-faction') return scoutFaction(state, command);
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

// NPC 与系统内部结算复用同一命令实现，但不把玩家被俘态当作 NPC 执行资格。
function applyLiubiao196CommandInternal(
  state: Liubiao196State,
  command: Liubiao196Command,
  options: Readonly<{ playerGuard: boolean }> = { playerGuard: true }
): Liubiao196State {
  assertNoCaptiveCommandActor(state, command, options.playerGuard);
  const next = applyLiubiao196CommandCore(state, command, options.playerGuard);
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
  const player = state.persons.find((item) => item.id === state.playerPersonId);
  const unavailable = (reason: string): Liubiao196ScoutPreview => ({ factionId, factionName, available: false, disabledReason: reason, cityIds: [], roads: [] });
  if (typeof factionId !== 'string' || !target) return unavailable('目标势力不存在');
  if (!player || player.status !== 'alive') return unavailable('玩家人物已故');
  if (player.factionId === null) return unavailable('玩家为浪人，无所属势力');
  const observerFactionId: string = player.factionId;
  if (!state.factions.some((item) => item.id === observerFactionId)) return unavailable('玩家所属势力不存在');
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
  const target = state.factions.find((item) => item.id === targetFactionId);
  const targetFactionName = target?.name ?? targetFactionId;
  const label = liubiao196DiplomacyActionLabel(action);
  const unavailable = (disabledReason: string): Liubiao196ProposalPreview => ({ action, label, targetFactionId, targetFactionName, available: false, disabledReason });
  if (state.playerPersonId !== state.rulerPersonId) return unavailable('仅势力君主可发起外交提议');
  if (!target) return unavailable('目标势力不存在');
  if (targetFactionId === 'liu-biao') return unavailable('不能向己方势力发起外交提议');
  if (state.treaties.some((treaty) => treaty.fromFactionId === 'liu-biao' && treaty.toFactionId === targetFactionId && treaty.kind === action
    || treaty.fromFactionId === targetFactionId && treaty.toFactionId === 'liu-biao' && treaty.kind === action)) return unavailable('双方已有同类生效条约');
  if (state.proposals.some((proposal) => proposal.status === 'pending' && proposal.fromFactionId === 'liu-biao' && proposal.toFactionId === targetFactionId && proposal.action === action)) return unavailable('已有同类待回应提议');
  if (action === 'truce' && hasActiveTruce(state, 'liu-biao', targetFactionId)) return unavailable('已有未到期停战');
  if (action === 'submission' && state.cities.filter((city) => city.ownerFactionId === targetFactionId).length > 1) return unavailable('目标势力城池数超过 1，无法劝降');
  if (action === 'aid' && !state.treaties.some((treaty) => treaty.kind === 'alliance'
    && ((treaty.fromFactionId === 'liu-biao' && treaty.toFactionId === targetFactionId)
      || (treaty.fromFactionId === targetFactionId && treaty.toFactionId === 'liu-biao')))) return unavailable('双方尚无结盟条约，无法借兵');
  // 21.08/21.10 FR-4/FR-5：与 propose-diplomacy 同判据的中文冷却禁用原因，剩余天数从持久化记录派生。
  const cooldown = diplomacyCooldownBlock(state, 'liu-biao', targetFactionId, action);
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
  const target = state.factions.find((item) => item.id === targetFactionId);
  const targetFactionName = target?.name ?? targetFactionId;
  const label = action === 'gift' ? '赠礼' : '断交';
  const unavailable = (disabledReason: string): Liubiao196InstantDiplomacyPreview => ({
    action, label, targetFactionId, targetFactionName, available: false, disabledReason
  });
  if (state.playerPersonId !== state.rulerPersonId) return unavailable('仅势力君主可办理即时外交');
  if (!target) return unavailable('目标势力不存在');
  if (targetFactionId === 'liu-biao') return unavailable('不能对己方势力办理即时外交');
  const cooldown = cooldownBlockForAction(state, 'liu-biao', targetFactionId, action);
  if (cooldown.blocked) return unavailable(cooldown.reason!);
  if (action === 'gift') {
    if (faction(state, 'liu-biao').resources.gold < diplomacyParams.giftCostGold) {
      return unavailable(`金钱不足 ${diplomacyParams.giftCostGold}`);
    }
  } else {
    const hasPermanentTreaty = state.treaties.some((treaty) => treatyKindOrder.includes(treaty.kind)
      && (treaty.fromFactionId === 'liu-biao' && treaty.toFactionId === targetFactionId
        || treaty.fromFactionId === targetFactionId && treaty.toFactionId === 'liu-biao'));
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
  const player = state.persons.find((item) => item.id === state.playerPersonId);
  if (!player || player.status !== 'alive' || player.factionId === null) fail('scout-faction requires a living player character belonging to a faction');
  const observerFactionId: string = player.factionId;
  if (!state.factions.some((item) => item.id === observerFactionId)) fail('player faction does not exist');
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
    log: [...state.log, `${player.name}对${target.name}施行谍报探听，揭示${revealedCities}座城市、${revealedRoads}条道路。`]
  };
}

export function deserializeLiubiao196State(serialized: string): Liubiao196State {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { throw new Error('Invalid Liubiao 196 save: invalid JSON'); }
  if (!isRecord(parsed) || typeof parsed.version !== 'number' || ![4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].includes(parsed.version)) throw new Error('Invalid Liubiao 196 save: unsupported version');
  const saveVersion = Number(parsed.version);
  parsed.version = 29;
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
    if (!['Jizhou', 'Qingzhou', 'Yanzhou', 'Yuzhou', 'Xuzhou', 'Yangzhou', 'Jingzhou', 'Yizhou', 'Liangzhou'].includes(String(entry.region)) || typeof entry.ownerFactionId !== 'string' || !factionIds.has(entry.ownerFactionId)) invalid();
    if (![entry.x, entry.y].every((value) => typeof value === 'number' && Number.isFinite(value))) invalid();
    if (!isIntegerInRange(entry.population, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.land, 0, Number.MAX_SAFE_INTEGER) || !isIntegerInRange(entry.agriculture, domesticDevelopmentParams.agriculture.initialLevel, domesticDevelopmentParams.agriculture.maxLevel) || !isIntegerInRange(entry.welfare, liubiao196CivicParams.minWelfare, liubiao196CivicParams.maxWelfare) || !isIntegerInRange(entry.fort, 0, 100)) invalid();
    if (typeof entry.mobilizedPopulationPercent !== 'number' || !Number.isFinite(entry.mobilizedPopulationPercent) || entry.mobilizedPopulationPercent < 0 || entry.mobilizedPopulationPercent > liubiao196MaxMobilizedPopulationPercent) invalid();
    if (!isRecord(entry.movableGarrison)
      || !isIntegerInRange(entry.movableGarrison.infantry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.cavalry, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.movableGarrison.navy, 0, Number.MAX_SAFE_INTEGER)
      || !isIntegerInRange(entry.fixedGarrison, 0, Number.MAX_SAFE_INTEGER)) invalid();
    const civicWorks = entry.civicWorks;
    if (!isIntegerInRange(entry.training, liubiao196TrainingParams.min, liubiao196TrainingParams.max) || !isRecord(civicWorks)) invalid();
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
    if (settledProposal && (entry.fromFactionId === 'liu-biao') === (entry.toFactionId === 'liu-biao')) invalid();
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
      || !factionIds.has(entry.factionAId) || !factionIds.has(entry.factionBId)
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
      || !factionIds.has(entry.factionAId) || !factionIds.has(entry.factionBId)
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
      version: 29,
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

  return parsed as unknown as Liubiao196State;
}