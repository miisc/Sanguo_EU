// M-02 / CAP-11–CAP-13：战斗因子纯函数层。
// 所有公式与数值均来自 docs/rules/04_military.md §2.2–§2.7、§3–§4 与 docs/rules/03_economy.md §6.1；
// 不引入随机数、不读取 UI 状态，输入完全由规范状态派生。
// [状态: 推断] 全部修正参数见 spec/gameplay-rebaseline.product.md §10 D-23–D-27，非用户明确确认。
import type { Liubiao196Date, Liubiao196Person, Liubiao196Troops } from './liubiao196';
import {
  liubiao196CityTerrain, liubiao196GetRoadTerrain, type Liubiao196Terrain
} from './terrainCatalog';

export type Liubiao196BattleFactorId = 'counter' | 'terrain' | 'morale' | 'tactic' | 'duel' | 'starvation' | 'shortage' | 'personality' | 'specialty';
export type Liubiao196BattleSide = 'attacker' | 'defender';

export type Liubiao196BattleFactor = Readonly<{
  id: Liubiao196BattleFactorId;
  side: Liubiao196BattleSide | 'both';
  label: string;
  value: number;
  detail: string;
}>;

export type Liubiao196DuelOutcome = Readonly<{
  triggered: boolean;
  winnerId: string | null;
  loserId: string | null;
  winnerMight: number;
  loserMight: number;
}>;

export type Liubiao196TacticOutcome = Readonly<{
  triggered: boolean;
  actorId: string | null;
  targetId: string | null;
}>;

export type Liubiao196BattleFactors = Readonly<{
  terrain: Liubiao196Terrain;
  factors: readonly Liubiao196BattleFactor[];
  duel: Liubiao196DuelOutcome;
  tactic: Liubiao196TacticOutcome;
  attackerMorale: number;
  defenderMorale: number;
  counterMultiplier: number;
  attackerTerrainMultiplier: number;
  defenderTerrainMultiplier: number;
  attackerMoraleMultiplier: number;
  defenderMoraleMultiplier: number;
  attackerTacticMultiplier: number;
  defenderTacticMultiplier: number;
  defenderStarvationMultiplier: number;
  defenderReadinessMultiplier: number;
}>;

export type Liubiao196BattleForecastInput = Readonly<{
  attackerTroops: Liubiao196Troops;
  defenderTroops: Liubiao196Troops;
  attackerCommander: Liubiao196Person | null;
  defenderCommander: Liubiao196Person | null;
  attackerMorale: number;
  defenderMorale: number | null;
  terrain: Liubiao196Terrain;
  defenderStarvation: boolean;
  // R5 D-13/D-14：驻军缺粮效能。与围城粮尽同时存在时取较不利者，不相乘。
  defenderGarrisonEfficiency?: number;
  firstRound: boolean;
}>;

const COUNTER_ADVANTAGE = 1.2;
const COUNTER_DISADVANTAGE = 0.8;
const DEFENSIVE_TERRAIN = 1.2;
const CAVALRY_PENALTY = 0.8;
const NAVY_BONUS = 1.2;
const NAVY_PENALTY = 0.8;
const MORALE_DIVISOR = 200;
const MORALE_BASE = 50;
const TACTIC_INTEL_THRESHOLD = 80;
const TACTIC_INTEL_GAP = 15;
const TACTIC_MULTIPLIER = 0.9;
const DUEL_MIGHT_THRESHOLD = 85;
const STARVATION_DEFENSE_MULTIPLIER = 0.5;

// 循环克制：步兵克骑兵，骑兵克水军，水军克步兵（rules/04_military.md §2.3）。
const counters: Readonly<Record<keyof Liubiao196Troops, keyof Liubiao196Troops>> = {
  infantry: 'cavalry', cavalry: 'navy', navy: 'infantry'
};
const troopsOrder: readonly (keyof Liubiao196Troops)[] = ['infantry', 'cavalry', 'navy'];

function totalTroops(troops: Liubiao196Troops): number {
  return troops.infantry + troops.cavalry + troops.navy;
}

// 按对方兵种占比加权：克制对方的本方兵力 ×1.2、被对方克制的 ×0.8、其余 ×1.0。
// 中间值保留浮点，最终战力由调用方 floor（rules/00_scale.md §3）。
export function liubiao196TroopCounterMultiplier(
  ownTroops: Liubiao196Troops,
  enemyTroops: Liubiao196Troops
): { multiplier: number; weighted: Readonly<Record<'strong' | 'weak' | 'neutral', number>> } {
  const ownTotal = totalTroops(ownTroops);
  const enemyTotal = totalTroops(enemyTroops);
  if (ownTotal === 0 || enemyTotal === 0) {
    return { multiplier: 1, weighted: { strong: 0, weak: 0, neutral: 0 } };
  }
  let strong = 0;
  let weak = 0;
  for (const ownType of troopsOrder) {
    // 本方该兵种克制对方的兵种：counters[ownType]。
    const strongEnemyType = counters[ownType];
    // 克制本方该兵种的对方兵种：其 counters[...] === ownType。
    const weakEnemyType = troopsOrder.find((type) => counters[type] === ownType)!;
    strong += ownTroops[ownType] * (enemyTroops[strongEnemyType] / enemyTotal);
    weak += ownTroops[ownType] * (enemyTroops[weakEnemyType] / enemyTotal);
  }
  const cappedStrong = Math.min(strong, ownTotal);
  const cappedWeak = Math.min(weak, ownTotal - cappedStrong);
  const neutral = ownTotal - cappedStrong - cappedWeak;
  const multiplier = (cappedStrong * COUNTER_ADVANTAGE + cappedWeak * COUNTER_DISADVANTAGE + neutral) / ownTotal;
  return { multiplier, weighted: { strong: cappedStrong, weak: cappedWeak, neutral } };
}

// 地形修正：守方山地/关隘 ×1.2；攻方骑兵山地/水域 ×0.8，水军水域 ×1.2、非水域 ×0.8，步兵不受地形影响。
// 攻方按兵种构成加权（rules/04_military.md §2.4）。
export function liubiao196TerrainMultipliers(
  troops: Liubiao196Troops,
  terrain: Liubiao196Terrain
): { attacker: number; defender: number } {
  const total = totalTroops(troops);
  const defender = terrain === 'mountain' || terrain === 'pass' ? DEFENSIVE_TERRAIN : 1;
  if (total === 0) return { attacker: 1, defender };
  const cavalryModifier = terrain === 'mountain' || terrain === 'water' ? CAVALRY_PENALTY : 1;
  const navyModifier = terrain === 'water' ? NAVY_BONUS : NAVY_PENALTY;
  const attacker = (
    troops.infantry + troops.cavalry * cavalryModifier + troops.navy * navyModifier
  ) / total;
  return { attacker, defender };
}

export function liubiao196MoraleMultiplier(morale: number): number {
  return 1 + (morale - MORALE_BASE) / MORALE_DIVISOR;
}

// M-04 / rules/08_character.md §13：只有来源已核验的个性/特技才允许消费。
// content/01_world.md §3.11 的逐人候选仍是 [待确认]，因此开局状态不会出现已核验修正。
function hasVerifiedPersonality(person: Liubiao196Person | null, personality: '勇猛' | '多谋' | '谨慎' | '仁厚'): boolean {
  return person !== null && person.traitSource === 'verified' && person.personality === personality;
}

function duelMight(person: Liubiao196Person): number {
  return person.might + (hasVerifiedPersonality(person, '勇猛') ? 5 : 0);
}

function tacticIntellect(person: Liubiao196Person): number {
  return person.intellect + (hasVerifiedPersonality(person, '多谋') ? 5 : 0);
}

function moraleLoss(person: Liubiao196Person | null, base: number): number {
  return hasVerifiedPersonality(person, '谨慎') ? Math.floor(base * 0.8) : base;
}

export function liubiao196SpecialtyTroopMultiplier(troops: Liubiao196Troops, commander: Liubiao196Person | null): number {
  if (!commander || commander.traitSource !== 'verified' || commander.specialty === null
    || commander.specialty === '无') return 1;
  const total = totalTroops(troops);
  if (total === 0) return 1;
  // [状态: 推断] 水将：水军部分战力 ×1.1，与骑将/枪将同类模板对齐；
  // 用户 2026-12-13 授权自主推断，非来源核验，见 rules/08_character.md §13.2。
  const affected = commander.specialty === '骑将' ? troops.cavalry
    : commander.specialty === '枪将' ? troops.infantry
      : commander.specialty === '水将' ? troops.navy : 0;
  return (total + affected * 0.1) / total;
}

// 单挑：遭遇战或围城第一日，双方主将武力均 ≥85 且不等时自动触发；不直接战死（§2.7）。
function resolveDuel(
  attacker: Liubiao196Person | null,
  defender: Liubiao196Person | null,
  firstRound: boolean
): Liubiao196DuelOutcome {
  if (!firstRound || !attacker || !defender) {
    return { triggered: false, winnerId: null, loserId: null, winnerMight: 0, loserMight: 0 };
  }
  const attackerMight = duelMight(attacker);
  const defenderMight = duelMight(defender);
  if (attackerMight < DUEL_MIGHT_THRESHOLD || defenderMight < DUEL_MIGHT_THRESHOLD
    || attackerMight === defenderMight) {
    return { triggered: false, winnerId: null, loserId: null, winnerMight: 0, loserMight: 0 };
  }
  const attackerWins = attackerMight > defenderMight;
  return {
    triggered: true,
    winnerId: attackerWins ? attacker.id : defender.id,
    loserId: attackerWins ? defender.id : attacker.id,
    winnerMight: attackerWins ? attackerMight : defenderMight,
    loserMight: attackerWins ? defenderMight : attackerMight
  };
}

// 计谋：本方主将智力 ≥80 且高于对方 ≥15 时，对方战力 ×0.9；每场每方至多一次（§2.6）。
function resolveTactic(
  attacker: Liubiao196Person | null,
  defender: Liubiao196Person | null
): { attacker: Liubiao196TacticOutcome; defender: Liubiao196TacticOutcome } {
  const attackerIntellect = attacker ? tacticIntellect(attacker) : 0;
  const defenderIntellect = defender ? tacticIntellect(defender) : 0;
  const attackerTriggers = attacker !== null && defender !== null
    && attackerIntellect >= TACTIC_INTEL_THRESHOLD
    && attackerIntellect - defenderIntellect >= TACTIC_INTEL_GAP;
  const defenderTriggers = defender !== null && attacker !== null
    && defenderIntellect >= TACTIC_INTEL_THRESHOLD
    && defenderIntellect - attackerIntellect >= TACTIC_INTEL_GAP;
  return {
    attacker: attackerTriggers
      ? { triggered: true, actorId: attacker.id, targetId: defender.id }
      : { triggered: false, actorId: null, targetId: null },
    defender: defenderTriggers
      ? { triggered: true, actorId: defender.id, targetId: attacker.id }
      : { triggered: false, actorId: null, targetId: null }
  };
}

export function liubiao196ComputeBattleFactors(input: Liubiao196BattleForecastInput): Liubiao196BattleFactors {
  const duel = resolveDuel(input.attackerCommander, input.defenderCommander, input.firstRound);
  const tactic = resolveTactic(input.attackerCommander, input.defenderCommander);
  const attackerMorale = Math.max(0, Math.min(100,
    input.attackerMorale + (duel.triggered && duel.winnerId === input.attackerCommander?.id ? 10 : 0)
    - (duel.triggered && duel.loserId === input.attackerCommander?.id ? moraleLoss(input.attackerCommander, 20) : 0)));
  const defenderMorale = input.defenderMorale === null ? null : Math.max(0, Math.min(100,
    input.defenderMorale + (duel.triggered && duel.winnerId === input.defenderCommander?.id ? 10 : 0)
    - (duel.triggered && duel.loserId === input.defenderCommander?.id ? moraleLoss(input.defenderCommander, 20) : 0)));

  const counter = liubiao196TroopCounterMultiplier(input.attackerTroops, input.defenderTroops);
  const terrain = liubiao196TerrainMultipliers(input.attackerTroops, input.terrain);
  const attackerMoraleMultiplier = liubiao196MoraleMultiplier(attackerMorale);
  const defenderMoraleMultiplier = defenderMorale === null ? 1 : liubiao196MoraleMultiplier(defenderMorale);
  const attackerTacticMultiplier = tactic.defender.triggered ? TACTIC_MULTIPLIER : 1;
  const defenderTacticMultiplier = tactic.attacker.triggered ? TACTIC_MULTIPLIER : 1;
  const defenderStarvationMultiplier = input.defenderStarvation ? STARVATION_DEFENSE_MULTIPLIER : 1;
  const defenderShortageMultiplier = Math.max(0, Math.min(1, input.defenderGarrisonEfficiency ?? 1));
  // D-13：普通驻军缺粮与围城粮尽同时存在的，按较不利者生效，避免双重惩罚。
  const defenderReadinessMultiplier = Math.min(defenderStarvationMultiplier, defenderShortageMultiplier);

  const factors: Liubiao196BattleFactor[] = [];
  if (counter.multiplier !== 1) {
    factors.push({
      id: 'counter', side: 'attacker', label: '兵种克制', value: counter.multiplier,
      detail: `克制兵力 ${counter.weighted.strong} / 被克制 ${counter.weighted.weak} / 其余 ${counter.weighted.neutral}`
    });
  }
  if (terrain.attacker !== 1 || terrain.defender !== 1) {
    const terrainName: Readonly<Record<Liubiao196Terrain, string>> = {
      plain: '平原', mountain: '山地', water: '水域', pass: '关隘'
    };
    factors.push({
      id: 'terrain', side: terrain.defender !== 1 && terrain.attacker === 1 ? 'defender' : 'attacker',
      label: `地形·${terrainName[input.terrain]}`,
      value: terrain.attacker !== 1 ? terrain.attacker : terrain.defender,
      detail: terrain.attacker !== 1 && terrain.defender !== 1
        ? `攻方 ×${terrain.attacker.toFixed(2)}，守方 ×${terrain.defender.toFixed(2)}`
        : terrain.attacker !== 1 ? `攻方 ×${terrain.attacker.toFixed(2)}` : `守方 ×${terrain.defender.toFixed(2)}`
    });
  }
  factors.push({
    id: 'morale', side: 'both', label: '士气', value: attackerMoraleMultiplier,
    detail: `攻方士气 ${attackerMorale} ×${attackerMoraleMultiplier.toFixed(3)}`
      + (defenderMorale === null ? '，守方无独立士气' : `，守方士气 ${defenderMorale} ×${defenderMoraleMultiplier.toFixed(3)}`)
  });
  if (tactic.attacker.triggered || tactic.defender.triggered) {
    const actor = tactic.attacker.triggered ? input.attackerCommander : input.defenderCommander;
    factors.push({
      id: 'tactic', side: tactic.attacker.triggered ? 'defender' : 'attacker', label: '计谋',
      value: tactic.attacker.triggered ? attackerTacticMultiplier : defenderTacticMultiplier,
      detail: `${actor?.name ?? '主将'}触发，对方战力 ×0.9`
    });
  }
  if (duel.triggered) {
    const winner = input.attackerCommander?.id === duel.winnerId ? input.attackerCommander : input.defenderCommander;
    factors.push({
      id: 'duel', side: 'both', label: '单挑', value: 1,
      detail: `${winner?.name ?? '主将'}胜（武力 ${duel.winnerMight} : ${duel.loserMight}），双方士气 ±20 / +10`
    });
  }
  const personalityLabels: string[] = [];
  for (const [person, side] of [[input.attackerCommander, '攻方'], [input.defenderCommander, '守方']] as const) {
    if (!person || person.traitSource !== 'verified' || person.personality === null) continue;
    const effect = person.personality === '勇猛' ? '单挑武力 +5'
      : person.personality === '多谋' ? '计谋智力 +5'
        : person.personality === '谨慎' ? '士气损失 ×0.8 向下取整' : '出发士气 +5';
    personalityLabels.push(`${side}${person.name}·${person.personality}（${effect}）`);
  }
  if (personalityLabels.length > 0) {
    factors.push({ id: 'personality', side: 'both', label: '个性', value: 1, detail: personalityLabels.join('；') });
  }
  const attackerSpecialtyMultiplier = liubiao196SpecialtyTroopMultiplier(input.attackerTroops, input.attackerCommander);
  const defenderSpecialtyMultiplier = liubiao196SpecialtyTroopMultiplier(input.defenderTroops, input.defenderCommander);
  const specialtyDetail = [
    attackerSpecialtyMultiplier !== 1 ? `攻方 ×${attackerSpecialtyMultiplier.toFixed(3)}` : null,
    defenderSpecialtyMultiplier !== 1 ? `守方 ×${defenderSpecialtyMultiplier.toFixed(3)}` : null
  ].filter((item): item is string => item !== null);
  if (specialtyDetail.length > 0) {
    factors.push({ id: 'specialty', side: 'attacker', label: '特技', value: attackerSpecialtyMultiplier, detail: specialtyDetail.join('；') });
  }
  if (input.defenderStarvation) {
    factors.push({
      id: 'starvation', side: 'defender', label: '守方粮尽', value: STARVATION_DEFENSE_MULTIPLIER,
      detail: '围城守方不得接收外来粮运，防御 ×0.5'
    });
  }
  if (defenderShortageMultiplier < 1) {
    factors.push({
      id: 'shortage', side: 'defender', label: '驻军缺粮', value: defenderShortageMultiplier,
      detail: `受缺粮影响的守军效能 ×${defenderShortageMultiplier.toFixed(3)}`
    });
  }

  return {
    terrain: input.terrain,
    factors,
    duel,
    tactic: tactic.attacker.triggered ? tactic.attacker : tactic.defender,
    attackerMorale,
    defenderMorale: defenderMorale ?? 70,
    counterMultiplier: counter.multiplier,
    attackerTerrainMultiplier: terrain.attacker,
    defenderTerrainMultiplier: terrain.defender,
    attackerMoraleMultiplier,
    defenderMoraleMultiplier: defenderMorale === null ? 1 : defenderMoraleMultiplier,
    attackerTacticMultiplier,
    defenderTacticMultiplier,
    defenderStarvationMultiplier,
    defenderReadinessMultiplier
  };
}

// 遭遇位置地形：同一道路段取道路地形（rules/02_map.md §4.1）；围城取目标城地形（§2.4）。
export function liubiao196EncounterTerrain(fromCityId: string, targetCityId: string): Liubiao196Terrain {
  return liubiao196GetRoadTerrain(fromCityId, targetCityId);
}

export function liubiao196SiegeTerrain(targetCityId: string): Liubiao196Terrain {
  return liubiao196CityTerrain[targetCityId] ?? 'plain';
}

export function liubiao196DateOrdinal(date: Liubiao196Date): number {
  const previousYear = date.year - 1;
  let ordinal = previousYear * 365 + Math.floor(previousYear / 4) - Math.floor(previousYear / 100) + Math.floor(previousYear / 400);
  const daysInMonth = (year: number, month: number) => month === 2
    ? (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28)
    : [4, 6, 9, 11].includes(month) ? 30 : 31;
  for (let month = 1; month < date.month; month += 1) ordinal += daysInMonth(date.year, month);
  return ordinal + date.day;
}
