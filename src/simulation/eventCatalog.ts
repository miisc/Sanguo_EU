export type EventEffect = Readonly<{
  gold?: number;
  food?: number;
  population?: number;
  fort?: number;
  soldiers?: number;
}>;

export type RandomEventChoice = Readonly<{
  id: string;
  label: string;
  description: string;
  effect: EventEffect;
}>;

export type RandomEventDefinition = Readonly<{
  id: string;
  title: string;
  description: string;
  months?: readonly number[];
  condition?: 'low-food' | 'high-food' | 'low-order' | 'at-war' | 'no-war' | 'low-fort' | 'garrison' | 'revolt';
  weight: number;
  choices: readonly [RandomEventChoice, RandomEventChoice];
}>;

const choice = (id: string, label: string, description: string, effect: EventEffect): RandomEventChoice => ({
  id, label, description, effect
});

export const randomEventCatalog: readonly RandomEventDefinition[] = [
  {
    id: 'spring-drought', title: '春旱', description: '春雨迟至，田地墒情转差。如何调度仓粮与钱款？',
    months: [2, 3, 4], condition: 'low-food', weight: 5,
    choices: [
      choice('open-granary', '开仓赈济', '支出粮草安抚受灾百姓。', { food: -80, population: 20 }),
      choice('repair-irrigation', '修整水渠', '投入黄金修渠，减轻粮食损失。', { gold: -45, food: -25 })
    ]
  },
  {
    id: 'locust-swarm', title: '蝗虫过境', description: '蝗群掠过城郊，收成面临损失。',
    months: [4, 5, 6, 7], weight: 4,
    choices: [
      choice('organize-clearance', '组织捕蝗', '投入粮草组织乡民捕蝗。', { food: -55, population: 10 }),
      choice('buy-grain', '外购粮食', '花费黄金从商旅处补入粮食。', { gold: -60, food: 35 })
    ]
  },
  {
    id: 'autumn-bumper-crop', title: '秋收顺遂', description: '秋季收成较好，地方仓储有所增加。',
    months: [8, 9, 10], condition: 'no-war', weight: 5,
    choices: [
      choice('store-grain', '入仓储备', '将余粮储入官仓。', { food: 100 }),
      choice('sell-surplus', '出售余粮', '出售一部分粮食充实府库。', { food: 45, gold: 35 })
    ]
  },
  {
    id: 'merchants-return', title: '商旅复至', description: '道路暂时安宁，商旅重新往来。',
    condition: 'no-war', weight: 4,
    choices: [
      choice('protect-market', '派员护市', '支出少量粮草维持集市秩序。', { gold: 40, food: -10 }),
      choice('levy-market', '征收市税', '趁商旅聚集时收取市税。', { gold: 65 })
    ]
  },
  {
    id: 'spoiled-grain', title: '仓粮受潮', description: '一处粮仓通风不善，部分粮食霉坏。',
    condition: 'high-food', weight: 3,
    choices: [
      choice('discard-spoiled', '清理霉粮', '丢弃霉坏粮食，避免继续损耗。', { food: -45 }),
      choice('repair-granary', '修缮仓廪', '花费黄金修补屋顶并整理存粮。', { gold: -35, food: -15 })
    ]
  },
  {
    id: 'river-flood', title: '江水泛涨', description: '连日降雨使沿河田地和道路受到影响。',
    months: [4, 5, 6, 7, 8], weight: 3,
    choices: [
      choice('relieve-flood', '赈济受灾户', '调拨粮食帮助受灾居民。', { food: -70, population: 15 }),
      choice('shore-up-fort', '加固城防', '投入钱粮修复受损城垣。', { gold: -30, food: -20, fort: 2 })
    ]
  },
  {
    id: 'grain-price-rise', title: '粮价上涨', description: '周边粮食交易趋紧，购粮成本上升。',
    condition: 'low-food', weight: 4,
    choices: [
      choice('buy-grain-high', '高价购粮', '花费黄金补充府庫储粮。', { gold: -55, food: 80 }),
      choice('ration-grain', '节用官粮', '压低支出，暂不补仓。', { food: -20, gold: 20 })
    ]
  },
  {
    id: 'refugees-arrive', title: '流民来归', description: '战乱中的百姓来到城外寻求安置。',
    condition: 'at-war', weight: 4,
    choices: [
      choice('settle-refugees', '拨粮安置', '接纳流民，支出粮食并增加人口。', { food: -70, population: 80 }),
      choice('turn-away-refugees', '暂缓安置', '保留仓粮，但部分流民离去。', { gold: 15 })
    ]
  },
  {
    id: 'field-cultivation', title: '屯田建言', description: '地方官建议拨出资源整治荒地、储备军粮。',
    months: [2, 3, 4, 9, 10], condition: 'no-war', weight: 3,
    choices: [
      choice('fund-fields', '资助屯田', '投入黄金换取后续粮食储备。', { gold: -45, food: 90 }),
      choice('keep-treasury', '暂缓支出', '保留府库钱财。', { gold: 20 })
    ]
  },
  {
    id: 'charity-granary', title: '义仓开仓', description: '地方义仓提出在青黄不接时平价出粮。',
    months: [1, 2, 3], condition: 'low-food', weight: 3,
    choices: [
      choice('support-charity', '出资支持', '花费黄金保障义仓周转。', { gold: -30, food: 45, population: 10 }),
      choice('buy-charity-grain', '收购余粮', '以粮换取义仓存粮。', { food: -35, gold: 40 })
    ]
  },
  {
    id: 'gentry-donation', title: '士族输粮', description: '当地士族愿意向官府提供一批粮食。',
    condition: 'no-war', weight: 3,
    choices: [
      choice('accept-donation', '收下捐粮', '接收粮食并承诺用于赈济。', { food: 60 }),
      choice('pay-for-grain', '按价收购', '支付黄金，避免形成额外人情。', { gold: -25, food: 100 })
    ]
  },
  {
    id: 'scholar-visit', title: '名士过境', description: '一位有声望的读书人途经城中，愿为地方事务出谋划策。',
    condition: 'no-war', weight: 2,
    choices: [
      choice('host-scholar', '设宴延请', '花费钱粮款待来客，改善地方治理。', { gold: -25, food: -20, fort: 1 }),
      choice('offer-travel-aid', '赠以路费', '支付路费，名士继续北上。', { gold: -10 })
    ]
  },
  {
    id: 'road-repairs', title: '道路修治', description: '官吏提议修补通往集市的道路。',
    condition: 'no-war', weight: 3,
    choices: [
      choice('fund-repairs', '拨款修路', '投入黄金改善交通与城防准备。', { gold: -40, fort: 2 }),
      choice('defer-repairs', '暂缓工程', '保留钱款，待农闲时再议。', { gold: 15 })
    ]
  },
  {
    id: 'warehouse-audit', title: '清点官仓', description: '官吏复核仓储，发现账面与实存略有出入。',
    weight: 3,
    choices: [
      choice('strict-audit', '严查账目', '支出钱款复核仓储，追回部分粮食。', { gold: -20, food: 35 }),
      choice('settle-accounts', '就地核销', '以现存账目结案。', { food: -15, gold: 20 })
    ]
  },
  {
    id: 'grain-relief', title: '平价粜粮', description: '商贾请求官府平价出售粮食以稳定市面。',
    condition: 'high-food', weight: 3,
    choices: [
      choice('sell-grain', '平价出粮', '出售粮食并补充府库黄金。', { food: -55, gold: 40 }),
      choice('hold-grain', '暂缓粜粮', '保留粮食，等待市价回稳。', { food: 10 })
    ]
  },
  {
    id: 'night-grain-raid', title: '夜袭粮车', description: '运粮队在夜间遭到袭扰，护卫请求增援。',
    condition: 'at-war', weight: 3,
    choices: [
      choice('reinforce-convoy', '派兵护送', '抽调城中守军护送粮车。', { soldiers: -12, food: 35 }),
      choice('abandon-cargo', '放弃部分粮车', '避免扩大伤亡，损失部分粮草。', { food: -35 })
    ]
  },
  {
    id: 'desertion', title: '军士逃亡', description: '军中数名士卒因家中困顿擅自离营。',
    condition: 'low-order', weight: 3,
    choices: [
      choice('pay-arrears', '补发军饷', '支付黄金稳住军心。', { gold: -40 }),
      choice('tighten-patrols', '加强巡查', '抽调士兵维持军纪。', { soldiers: -10 })
    ]
  },
  {
    id: 'road-bandits', title: '盗匪截路', description: '盗匪在城外道路劫掠商旅与运粮队。',
    condition: 'low-order', weight: 4,
    choices: [
      choice('send-patrol', '派兵清剿', '派出守军恢复道路安全。', { soldiers: -15, gold: 20 }),
      choice('pay-protection', '雇佣向导', '花费黄金绕开盗匪活动区域。', { gold: -30, food: -10 })
    ]
  },
  {
    id: 'border-beacon', title: '边境烽火', description: '边境传来警报，守军请求修补防线。',
    condition: 'at-war', weight: 3,
    choices: [
      choice('repair-defenses', '加固防线', '拨粮修整城垣。', { food: -35, fort: 3 }),
      choice('keep-reserves', '保留储备', '暂不抽调资源，接受城防损耗。', { fort: -1 })
    ]
  },
  {
    id: 'soldiers-request-pay', title: '守军请赏', description: '守城士卒请求补发赏钱以维持士气。',
    condition: 'garrison', weight: 3,
    choices: [
      choice('grant-reward', '发放赏钱', '支出黄金安抚守军。', { gold: -35 }),
      choice('deny-reward', '暂缓赏赐', '保留府库钱财，军中少量人员离营。', { soldiers: -8 })
    ]
  },
  {
    id: 'refugee-dispute', title: '流民安置争议', description: '新到流民与当地居民因住处和口粮发生争执。',
    condition: 'low-order', weight: 3,
    choices: [
      choice('mediate-dispute', '拨粮调停', '支出粮食，妥善安置两方。', { food: -45, population: 20 }),
      choice('separate-groups', '分区安置', '花费黄金安排临时住处。', { gold: -30, population: 10 })
    ]
  },
  {
    id: 'market-unrest', title: '市集争执', description: '市集因货价争执而暂时停市。',
    condition: 'low-order', weight: 3,
    choices: [
      choice('open-grain-market', '平价售粮', '以粮平抑物价，恢复交易。', { food: -30, gold: 25 }),
      choice('pay-merchants', '补偿商户', '支付黄金促使商户恢复营业。', { gold: -25 })
    ]
  },
  {
    id: 'seasonal-illness', title: '时疫流行', description: '城中出现时疫，医者请求药材和粮食。',
    condition: 'low-food', weight: 2,
    choices: [
      choice('provide-medicine', '购置药材', '花费黄金采购药材，减少人口损失。', { gold: -45, population: 5 }),
      choice('organize-relief', '施粥救济', '开仓施粥，仍有少数居民离散。', { food: -55, population: -10 })
    ]
  },
  {
    id: 'city-fire', title: '坊市失火', description: '坊市发生火情，城中请求调派人手扑救。',
    weight: 2,
    choices: [
      choice('fight-fire', '全力救火', '投入粮草和人力，减少城防损失。', { food: -20, soldiers: -5, fort: 1 }),
      choice('rebuild-market', '事后修缮', '支付黄金重建受损坊市。', { gold: -45, fort: -1 })
    ]
  },
  // M-03 / docs/content/02_events.md §2 民变三条；数值逐字段按内容表转写，历史归因保持 [待确认]。
  {
    id: 'village-uprising', title: '乡里民变', description: '乡里因长期失修而聚众闹事，官府需要决定抚辑或弹压。',
    condition: 'revolt', weight: 5,
    choices: [
      choice('open-relief', '开仓抚辑', '支出钱粮安抚乡里。', { gold: -200, food: -280, population: 120 }),
      choice('suppress', '发兵弹压', '抽调守军平乱并修补城垣。', { soldiers: -160, fort: 4, population: -80 })
    ]
  },
  {
    id: 'refugee-bandits', title: '流民啸聚', description: '失去生计的流民在城外聚拢，须决定赈济或闭境。',
    condition: 'revolt', weight: 6,
    choices: [
      choice('register-refugees', '赈济编户', '支出粮食安置流民。', { food: -320, population: 220 }),
      choice('close-gates', '闭境自守', '收取市税并加固守备。', { gold: 240, population: -140, soldiers: -80 })
    ]
  },
  {
    id: 'local-bandits', title: '土寇作乱', description: '本地盗匪作乱，官府须决定招安或固守。',
    condition: 'revolt', weight: 4,
    choices: [
      choice('recruit-bandits', '招安收编', '以粮招募流寇为兵。', { food: -180, soldiers: 120, population: 100 }),
      choice('hold-city', '据城固守', '加强城防但抽调守军。', { fort: 6, soldiers: -120, population: -60 })
    ]
  },
  {
    id: 'road-collapse', title: '山道塌方', description: '暴雨冲毁一段山道，商旅与军需运输受阻。',
    months: [3, 4, 5, 6, 7, 8], weight: 2,
    choices: [
      choice('clear-road', '组织清障', '投入粮食组织民夫清理道路。', { food: -35 }),
      choice('pay-carriers', '改走水路', '支出黄金雇用沿江船只转运。', { gold: -30, food: 20 })
    ]
  },
];

export type HistoricalEventDefinition = Readonly<{
  id: string;
  title: string;
  factionIds: readonly string[];
  year: number;
  month: number;
  day: number;
}>;

export const additionalHistoricalEvents: readonly HistoricalEventDefinition[] = [
  { id: 'zhang-xiu-submits-199', title: '张绣归附曹操', factionIds: ['zhang-xiu', 'cao-cao'], year: 199, month: 1, day: 1 },
  { id: 'liu-bei-arrives-201', title: '刘备入荆州', factionIds: ['liu-bei', 'liu-biao'], year: 201, month: 1, day: 1 },
  { id: 'cai-intervention-207', title: '荆州继承之争', factionIds: ['liu-biao'], year: 207, month: 1, day: 1 },
  { id: 'sun-quan-takes-jiangxia-208', title: '孙权攻取江夏', factionIds: ['sun-quan', 'huang-zu'], year: 208, month: 3, day: 1 },
  { id: 'cao-cao-south-208', title: '曹操南下', factionIds: ['cao-cao', 'liu-biao'], year: 208, month: 9, day: 1 }
];
