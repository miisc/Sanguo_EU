// M-04 / CAP-14–CAP-18：成长系统的唯一权威转写目录。
// 数值来自 docs/rules/11_technology.md、docs/rules/12_faction.md、docs/rules/03_economy.md §8.1；
// 历史归属逐条来自 docs/content/01_world.md §3.11 / §3.13，但均标 [待确认]，
// 因此本模块只登记候选，MUST NOT 让运行时消费未核验归属。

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
  status: 'pending';
}>;

// 逐人候选归属转写自 docs/content/01_world.md §3.11。整表 [待确认]，运行时 MUST NOT 消费。
export const liubiao196PersonTraitCandidates: Readonly<Record<string, Liubiao196TraitCandidate>> = {
  'cao-cao': { personality: '多谋', specialty: '无', status: 'pending' },
  'han-sui': { personality: '谨慎', specialty: '骑将', status: 'pending' },
  'huang-zu': { personality: '勇猛', specialty: '水将', status: 'pending' },
  'jingnan-officer': { personality: '谨慎', specialty: '无', status: 'pending' },
  'jingnan-commander': { personality: '勇猛', specialty: '无', status: 'pending' },
  'kong-rong': { personality: '仁厚', specialty: '无', status: 'pending' },
  'liu-bei': { personality: '仁厚', specialty: '无', status: 'pending' },
  'cai-lady': { personality: '谨慎', specialty: '无', status: 'pending' },
  'cai-mao': { personality: '谨慎', specialty: '水将', status: 'pending' },
  'kuai-yue': { personality: '多谋', specialty: '无', status: 'pending' },
  'liu-biao': { personality: '仁厚', specialty: '无', status: 'pending' },
  'liu-cong': { personality: '谨慎', specialty: '无', status: 'pending' },
  'liu-qi': { personality: '仁厚', specialty: '水将', status: 'pending' },
  'wen-pin': { personality: '勇猛', specialty: '守将', status: 'pending' },
  'liu-yan': { personality: '谨慎', specialty: '无', status: 'pending' },
  'liu-yao': { personality: '谨慎', specialty: '无', status: 'pending' },
  'lu-bu': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'ma-teng': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'qingzhou-commander': { personality: '勇猛', specialty: '无', status: 'pending' },
  'sun-quan': { personality: '多谋', specialty: '水将', status: 'pending' },
  'yuan-shao': { personality: '多谋', specialty: '无', status: 'pending' },
  'yuan-shu': { personality: '谨慎', specialty: '无', status: 'pending' },
  'zhang-lu': { personality: '谨慎', specialty: '无', status: 'pending' },
  'hu-che-er': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'jia-xu': { personality: '多谋', specialty: '无', status: 'pending' },
  'zhang-xiu': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'li-jue': { personality: '谨慎', specialty: '无', status: 'pending' },
  'zhang-yang': { personality: '谨慎', specialty: '无', status: 'pending' },
  'zhang-yan': { personality: '谨慎', specialty: '无', status: 'pending' },
  'gong-sun-zan': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'gong-sun-du': { personality: '谨慎', specialty: '无', status: 'pending' },
  'shi-xie': { personality: '仁厚', specialty: '水将', status: 'pending' },
  'sun-ce': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'zhou-yu': { personality: '多谋', specialty: '水将', status: 'pending' },
  'guan-yu': { personality: '勇猛', specialty: '枪将', status: 'pending' },
  'zhang-fei': { personality: '勇猛', specialty: '枪将', status: 'pending' },
  'liu-zhang': { personality: '谨慎', specialty: '无', status: 'pending' },
  'ma-chao': { personality: '勇猛', specialty: '骑将', status: 'pending' },
  'gong-sun-kang': { personality: '谨慎', specialty: '无', status: 'pending' }
};

export type Liubiao196CitySpecialtyKind = 'gold' | 'food' | 'none';

export type Liubiao196CitySpecialtyCandidate = Readonly<{
  kind: Liubiao196CitySpecialtyKind;
  bonusPercent: number;
  status: 'pending';
}>;

function citySpecialty(kind: Liubiao196CitySpecialtyKind): Liubiao196CitySpecialtyCandidate {
  return { kind, bonusPercent: kind === 'none' ? 0 : 5, status: 'pending' };
}

// 逐城候选归属转写自 docs/content/01_world.md §3.13。整表 [待确认]，运行时 MUST NOT 消费。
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
