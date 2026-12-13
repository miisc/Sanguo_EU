// M-04 / CAP-14–CAP-18：成长系统的唯一权威转写目录。
// 数值来自 docs/rules/11_technology.md、docs/rules/12_faction.md、docs/rules/03_economy.md §8.1；
// 逐人/逐城归属来自 docs/content/01_world.md §3.11 / §3.13 既有候选原值，
// 已依用户 2026-12-13 授权转为 [状态: 推断] 并允许运行时消费；非来源核验通过，MUST NOT 呈现为史实。
// 推断闭合见 spec/discovery-pending-authority-closure.md。

export type Liubiao196Personality = '勇猛' | '多谋' | '谨慎' | '仁厚';
export type Liubiao196Specialty = '骑将' | '水将' | '枪将' | '守将' | '无';
export type Liubiao196FacilityKind = 'market' | 'farm' | 'barracks' | 'wall';
export type Liubiao196ResearchLine = 'military' | 'domestic';
export type Liubiao196ResearchLevel = 0 | 1 | 2 | 3;

export type Liubiao196FacilityDefinition = Readonly<{
  kind: Liubiao196FacilityKind;
  name: string;
  effect: string;
  gold: number;
  food: number;
  days: number;
}>;

export const liubiao196FacilityCatalog: readonly Liubiao196FacilityDefinition[] = [
  { kind: 'market', name: '市集', effect: '月金 ×1.10', gold: 800, food: 400, days: 60 },
  { kind: 'farm', name: '农庄', effect: '月粮 ×1.10', gold: 800, food: 400, days: 60 },
  { kind: 'barracks', name: '兵营', effect: '该城训练冷却 30→20 日', gold: 800, food: 400, days: 60 },
  { kind: 'wall', name: '城墙', effect: '围城每轮城防下降 2→1', gold: 800, food: 400, days: 60 }
];

export const liubiao196FacilitySlots = 3;

export type Liubiao196ResearchDefinition = Readonly<{
  line: Liubiao196ResearchLine;
  name: string;
  levels: readonly Readonly<{ level: 1 | 2 | 3; cost: number; days: number; effect: string }>[];
}>;

// [状态: 推断][来源: 产品 D-30][依据: 两条线、三级、成本 1500×级数、90 日、单一当前乘数；非用户明确确认。]
export const liubiao196ResearchCatalog: readonly Liubiao196ResearchDefinition[] = [
  {
    line: 'military', name: '军事',
    levels: [
      { level: 1, cost: 1500, days: 90, effect: '全部兵种战力 ×1.05' },
      { level: 2, cost: 3000, days: 90, effect: '全部兵种战力 ×1.10' },
      { level: 3, cost: 4500, days: 90, effect: '全部兵种战力 ×1.15' }
    ]
  },
  {
    line: 'domestic', name: '内政',
    levels: [
      { level: 1, cost: 1500, days: 90, effect: '月金与月粮 ×1.05' },
      { level: 2, cost: 3000, days: 90, effect: '月金与月粮 ×1.10' },
      { level: 3, cost: 4500, days: 90, effect: '月金与月粮 ×1.15' }
    ]
  }
];

// [状态: 推断][来源: 产品 D-31][依据: 声望/稳定度四类来源与钳制、NPC 好感映射、民变阈值分支；非用户明确确认。]
export const liubiao196FactionMeasureParams = {
  reputationInitial: 0,
  stabilityInitial: 60,
  min: 0,
  max: 100,
  reputationOnOccupation: 10,
  reputationOnVictory: 5,
  reputationOnCityLoss: -10,
  reputationOnPlayerBreakTreaty: -20,
  stabilityMonthlyConvergence: 5,
  stabilityOnVictory: 2,
  stabilityOnCityLoss: -5,
  lowStabilityThreshold: 30,
  favorDivisor: 20,
  favorCap: 5
} as const;

// [状态: 推断][来源: 产品 D-29 / D-33][依据: 成长经验、忠诚阈值与战斗增减；非用户明确确认。]
export const liubiao196GrowthParams = {
  experiencePerEvent: 1,
  experienceThreshold: 10,
  growthAgeCutoff: 50,
  loyaltyWarning: 40,
  defectionThreshold: 30,
  targetRulerFavor: 50,
  battleLossLoyalty: -5,
  battleWinLoyalty: 2
} as const;

export type Liubiao196TraitCandidate = Readonly<{
  personality: Liubiao196Personality;
  specialty: Liubiao196Specialty;
  status: 'inferred';
}>;

// [状态: 推断] 逐人归属取 docs/content/01_world.md §3.11 候选原值，用户 2026-12-13 授权消费；非来源核验。
export const liubiao196PersonTraitCandidates: Readonly<Record<string, Liubiao196TraitCandidate>> = {
  'cao-cao': { personality: '多谋', specialty: '无', status: 'inferred' },
  'han-sui': { personality: '谨慎', specialty: '骑将', status: 'inferred' },
  'huang-zu': { personality: '勇猛', specialty: '水将', status: 'inferred' },
  'jingnan-officer': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'jingnan-commander': { personality: '勇猛', specialty: '无', status: 'inferred' },
  'kong-rong': { personality: '仁厚', specialty: '无', status: 'inferred' },
  'liu-bei': { personality: '仁厚', specialty: '无', status: 'inferred' },
  'cai-lady': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'cai-mao': { personality: '谨慎', specialty: '水将', status: 'inferred' },
  'kuai-yue': { personality: '多谋', specialty: '无', status: 'inferred' },
  'liu-biao': { personality: '仁厚', specialty: '无', status: 'inferred' },
  'liu-cong': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'liu-qi': { personality: '仁厚', specialty: '水将', status: 'inferred' },
  'wen-pin': { personality: '勇猛', specialty: '守将', status: 'inferred' },
  'liu-yan': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'liu-yao': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'lu-bu': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'ma-teng': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'qingzhou-commander': { personality: '勇猛', specialty: '无', status: 'inferred' },
  'sun-quan': { personality: '多谋', specialty: '水将', status: 'inferred' },
  'yuan-shao': { personality: '多谋', specialty: '无', status: 'inferred' },
  'yuan-shu': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'zhang-lu': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'hu-che-er': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'jia-xu': { personality: '多谋', specialty: '无', status: 'inferred' },
  'zhang-xiu': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'li-jue': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'zhang-yang': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'zhang-yan': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'gong-sun-zan': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'gong-sun-du': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'shi-xie': { personality: '仁厚', specialty: '水将', status: 'inferred' },
  'sun-ce': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'zhou-yu': { personality: '多谋', specialty: '水将', status: 'inferred' },
  'guan-yu': { personality: '勇猛', specialty: '枪将', status: 'inferred' },
  'zhang-fei': { personality: '勇猛', specialty: '枪将', status: 'inferred' },
  'liu-zhang': { personality: '谨慎', specialty: '无', status: 'inferred' },
  'ma-chao': { personality: '勇猛', specialty: '骑将', status: 'inferred' },
  'gong-sun-kang': { personality: '谨慎', specialty: '无', status: 'inferred' }
};

export type Liubiao196CitySpecialtyKind = 'gold' | 'food' | 'none';

export type Liubiao196CitySpecialtyCandidate = Readonly<{
  kind: Liubiao196CitySpecialtyKind;
  bonusPercent: number;
  status: 'inferred';
}>;

function citySpecialty(kind: Liubiao196CitySpecialtyKind): Liubiao196CitySpecialtyCandidate {
  return { kind, bonusPercent: kind === 'none' ? 0 : 5, status: 'inferred' };
}

// [状态: 推断] 逐城归属取 docs/content/01_world.md §3.13 候选原值，用户 2026-12-13 授权消费；非来源核验。
export const liubiao196CitySpecialtyCandidates: Readonly<Record<string, Liubiao196CitySpecialtyCandidate>> = {
  ye: citySpecialty('food'), nanpi: citySpecialty('none'), pingyuan: citySpecialty('food'), linzi: citySpecialty('gold'),
  beihai: citySpecialty('none'), donglai: citySpecialty('none'), chenliu: citySpecialty('gold'), puyang: citySpecialty('none'),
  dingtao: citySpecialty('none'), xuchang: citySpecialty('food'), runan: citySpecialty('food'), chen: citySpecialty('none'),
  xiapi: citySpecialty('food'), pengcheng: citySpecialty('none'), guangling: citySpecialty('none'), shouchun: citySpecialty('food'),
  jianye: citySpecialty('gold'), lujiang: citySpecialty('none'), kuaiji: citySpecialty('none'), xiangyang: citySpecialty('gold'),
  wancheng: citySpecialty('none'), jiangling: citySpecialty('food'), changsha: citySpecialty('none'), jiangxia: citySpecialty('none'),
  xinye: citySpecialty('none'), wuling: citySpecialty('none'), chengdu: citySpecialty('food'), hanzhong: citySpecialty('food'),
  jiangzhou: citySpecialty('none'), wuwei: citySpecialty('food'), tianshui: citySpecialty('none'), jincheng: citySpecialty('none'),
  changan: citySpecialty('gold'), hongnong: citySpecialty('none'), luoyang: citySpecialty('gold'), jinyang: citySpecialty('none'),
  shangdang: citySpecialty('none'), ji: citySpecialty('none'), beiping: citySpecialty('none'), xiangping: citySpecialty('none'),
  jiaozhi: citySpecialty('food'), panyu: citySpecialty('gold'), cangwu: citySpecialty('none')
};
