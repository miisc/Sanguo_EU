import { randomEventContent } from './generated/randomEvents';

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

// 事件名、id、选项 id 与文案属于稳定存档/界面约定（旧档待回应通知按 label/description 整档校验），
// 数值、月份与权重一律消费 docs/content/02_events.md §2 的生成数据。
type RandomEventMetadata = Readonly<{
  id: string;
  title: string;
  description: string;
  condition?: RandomEventDefinition['condition'];
  choices: readonly [
    Readonly<{ id: string; label: string; description: string }>,
    Readonly<{ id: string; label: string; description: string }>
  ];
}>;

const randomEventMetadata: readonly RandomEventMetadata[] = [
  {
    id: 'spring-drought', title: '春旱', description: '春雨迟至，田地墒情转差。如何调度仓粮与钱款？',
    condition: 'low-food',
    choices: [
      { id: 'open-granary', label: '开仓赈济', description: '支出粮草安抚受灾百姓。' },
      { id: 'repair-irrigation', label: '修整水渠', description: '投入黄金修渠，减轻粮食损失。' }
    ]
  },
  {
    id: 'locust-swarm', title: '蝗虫过境', description: '蝗群掠过城郊，收成面临损失。',
    choices: [
      { id: 'organize-clearance', label: '组织捕蝗', description: '投入粮草组织乡民捕蝗。' },
      { id: 'buy-grain', label: '外购粮食', description: '花费黄金从商旅处补入粮食。' }
    ]
  },
  {
    id: 'autumn-bumper-crop', title: '秋收顺遂', description: '秋季收成较好，地方仓储有所增加。',
    condition: 'no-war',
    choices: [
      { id: 'store-grain', label: '入仓储备', description: '将余粮储入官仓。' },
      { id: 'sell-surplus', label: '出售余粮', description: '出售一部分粮食充实府库。' }
    ]
  },
  {
    id: 'merchants-return', title: '商旅复至', description: '道路暂时安宁，商旅重新往来。',
    condition: 'no-war',
    choices: [
      { id: 'protect-market', label: '派员护市', description: '支出少量粮草维持集市秩序。' },
      { id: 'levy-market', label: '征收市税', description: '趁商旅聚集时收取市税。' }
    ]
  },
  {
    id: 'spoiled-grain', title: '仓粮受潮', description: '一处粮仓通风不善，部分粮食霉坏。',
    condition: 'high-food',
    choices: [
      { id: 'discard-spoiled', label: '清理霉粮', description: '丢弃霉坏粮食，避免继续损耗。' },
      { id: 'repair-granary', label: '修缮仓廪', description: '花费黄金修补屋顶并整理存粮。' }
    ]
  },
  {
    id: 'river-flood', title: '江水泛涨', description: '连日降雨使沿河田地和道路受到影响。',
    choices: [
      { id: 'relieve-flood', label: '赈济受灾户', description: '调拨粮食帮助受灾居民。' },
      { id: 'shore-up-fort', label: '加固城防', description: '投入钱粮修复受损城垣。' }
    ]
  },
  {
    id: 'grain-price-rise', title: '粮价上涨', description: '周边粮食交易趋紧，购粮成本上升。',
    condition: 'low-food',
    choices: [
      { id: 'buy-grain-high', label: '高价购粮', description: '花费黄金补充府庫储粮。' },
      { id: 'ration-grain', label: '节用官粮', description: '压低支出，暂不补仓。' }
    ]
  },
  {
    id: 'refugees-arrive', title: '流民来归', description: '战乱中的百姓来到城外寻求安置。',
    condition: 'at-war',
    choices: [
      { id: 'settle-refugees', label: '拨粮安置', description: '接纳流民，支出粮食并增加人口。' },
      { id: 'turn-away-refugees', label: '暂缓安置', description: '保留仓粮，但部分流民离去。' }
    ]
  },
  {
    id: 'field-cultivation', title: '屯田建言', description: '地方官建议拨出资源整治荒地、储备军粮。',
    condition: 'no-war',
    choices: [
      { id: 'fund-fields', label: '资助屯田', description: '投入黄金换取后续粮食储备。' },
      { id: 'keep-treasury', label: '暂缓支出', description: '保留府库钱财。' }
    ]
  },
  {
    id: 'charity-granary', title: '义仓开仓', description: '地方义仓提出在青黄不接时平价出粮。',
    condition: 'low-food',
    choices: [
      { id: 'support-charity', label: '出资支持', description: '花费黄金保障义仓周转。' },
      { id: 'buy-charity-grain', label: '收购余粮', description: '以粮换取义仓存粮。' }
    ]
  },
  {
    id: 'gentry-donation', title: '士族输粮', description: '当地士族愿意向官府提供一批粮食。',
    condition: 'no-war',
    choices: [
      { id: 'accept-donation', label: '收下捐粮', description: '接收粮食并承诺用于赈济。' },
      { id: 'pay-for-grain', label: '按价收购', description: '支付黄金，避免形成额外人情。' }
    ]
  },
  {
    id: 'scholar-visit', title: '名士过境', description: '一位有声望的读书人途经城中，愿为地方事务出谋划策。',
    condition: 'no-war',
    choices: [
      { id: 'host-scholar', label: '设宴延请', description: '花费钱粮款待来客，改善地方治理。' },
      { id: 'offer-travel-aid', label: '赠以路费', description: '支付路费，名士继续北上。' }
    ]
  },
  {
    id: 'road-repairs', title: '道路修治', description: '官吏提议修补通往集市的道路。',
    condition: 'no-war',
    choices: [
      { id: 'fund-repairs', label: '拨款修路', description: '投入黄金改善交通与城防准备。' },
      { id: 'defer-repairs', label: '暂缓工程', description: '保留钱款，待农闲时再议。' }
    ]
  },
  {
    id: 'warehouse-audit', title: '清点官仓', description: '官吏复核仓储，发现账面与实存略有出入。',
    choices: [
      { id: 'strict-audit', label: '严查账目', description: '支出钱款复核仓储，追回部分粮食。' },
      { id: 'settle-accounts', label: '就地核销', description: '以现存账目结案。' }
    ]
  },
  {
    id: 'grain-relief', title: '平价粜粮', description: '商贾请求官府平价出售粮食以稳定市面。',
    condition: 'high-food',
    choices: [
      { id: 'sell-grain', label: '平价出粮', description: '出售粮食并补充府库黄金。' },
      { id: 'hold-grain', label: '暂缓粜粮', description: '保留粮食，等待市价回稳。' }
    ]
  },
  {
    id: 'night-grain-raid', title: '夜袭粮车', description: '运粮队在夜间遭到袭扰，护卫请求增援。',
    condition: 'at-war',
    choices: [
      { id: 'reinforce-convoy', label: '派兵护送', description: '抽调城中守军护送粮车。' },
      { id: 'abandon-cargo', label: '放弃部分粮车', description: '避免扩大伤亡，损失部分粮草。' }
    ]
  },
  {
    id: 'desertion', title: '军士逃亡', description: '军中数名士卒因家中困顿擅自离营。',
    condition: 'low-order',
    choices: [
      { id: 'pay-arrears', label: '补发军饷', description: '支付黄金稳住军心。' },
      { id: 'tighten-patrols', label: '加强巡查', description: '抽调士兵维持军纪。' }
    ]
  },
  {
    id: 'road-bandits', title: '盗匪截路', description: '盗匪在城外道路劫掠商旅与运粮队。',
    condition: 'low-order',
    choices: [
      { id: 'send-patrol', label: '派兵清剿', description: '派出守军恢复道路安全。' },
      { id: 'pay-protection', label: '雇佣向导', description: '花费黄金绕开盗匪活动区域。' }
    ]
  },
  {
    id: 'border-beacon', title: '边境烽火', description: '边境传来警报，守军请求修补防线。',
    condition: 'at-war',
    choices: [
      { id: 'repair-defenses', label: '加固防线', description: '拨粮修整城垣。' },
      { id: 'keep-reserves', label: '保留储备', description: '暂不抽调资源，接受城防损耗。' }
    ]
  },
  {
    id: 'soldiers-request-pay', title: '守军请赏', description: '守城士卒请求补发赏钱以维持士气。',
    condition: 'garrison',
    choices: [
      { id: 'grant-reward', label: '发放赏钱', description: '支出黄金安抚守军。' },
      { id: 'deny-reward', label: '暂缓赏赐', description: '保留府库钱财，军中少量人员离营。' }
    ]
  },
  {
    id: 'refugee-dispute', title: '流民安置争议', description: '新到流民与当地居民因住处和口粮发生争执。',
    condition: 'low-order',
    choices: [
      { id: 'mediate-dispute', label: '拨粮调停', description: '支出粮食，妥善安置两方。' },
      { id: 'separate-groups', label: '分区安置', description: '花费黄金安排临时住处。' }
    ]
  },
  {
    id: 'market-unrest', title: '市集争执', description: '市集因货价争执而暂时停市。',
    condition: 'low-order',
    choices: [
      { id: 'open-grain-market', label: '平价售粮', description: '以粮平抑物价，恢复交易。' },
      { id: 'pay-merchants', label: '补偿商户', description: '支付黄金促使商户恢复营业。' }
    ]
  },
  {
    id: 'seasonal-illness', title: '时疫流行', description: '城中出现时疫，医者请求药材和粮食。',
    condition: 'low-food',
    choices: [
      { id: 'provide-medicine', label: '购置药材', description: '花费黄金采购药材，减少人口损失。' },
      { id: 'organize-relief', label: '施粥救济', description: '开仓施粥，仍有少数居民离散。' }
    ]
  },
  {
    id: 'city-fire', title: '坊市失火', description: '坊市发生火情，城中请求调派人手扑救。',
    choices: [
      { id: 'fight-fire', label: '全力救火', description: '投入粮草和人力，减少城防损失。' },
      { id: 'rebuild-market', label: '事后修缮', description: '支付黄金重建受损坊市。' }
    ]
  },
  {
    id: 'road-collapse', title: '山道塌方', description: '暴雨冲毁一段山道，商旅与军需运输受阻。',
    choices: [
      { id: 'clear-road', label: '组织清障', description: '投入粮食组织民夫清理道路。' },
      { id: 'pay-carriers', label: '改走水路', description: '支出黄金雇用沿江船只转运。' }
    ]
  },
  // M-03 / docs/content/02_events.md §2 民变三条；数值逐字段按内容表生成，历史归因保持 [待确认]。
  {
    id: 'village-uprising', title: '乡里民变', description: '乡里因长期失修而聚众闹事，官府需要决定抚辑或弹压。',
    condition: 'revolt',
    choices: [
      { id: 'open-relief', label: '开仓抚辑', description: '支出钱粮安抚乡里。' },
      { id: 'suppress', label: '发兵弹压', description: '抽调守军平乱并修补城垣。' }
    ]
  },
  {
    id: 'refugee-bandits', title: '流民啸聚', description: '失去生计的流民在城外聚拢，须决定赈济或闭境。',
    condition: 'revolt',
    choices: [
      { id: 'register-refugees', label: '赈济编户', description: '支出粮食安置流民。' },
      { id: 'close-gates', label: '闭境自守', description: '收取市税并加固守备。' }
    ]
  },
  {
    id: 'local-bandits', title: '土寇作乱', description: '本地盗匪作乱，官府须决定招安或固守。',
    condition: 'revolt',
    choices: [
      { id: 'recruit-bandits', label: '招安收编', description: '以粮招募流寇为兵。' },
      { id: 'hold-city', label: '据城固守', description: '加强城防但抽调守军。' }
    ]
  }
];

const contentByTitle = new Map<string, (typeof randomEventContent)[number]>(
  randomEventContent.map((item) => [item.title, item])
);
if (contentByTitle.size !== randomEventContent.length) throw new Error('duplicate random event content title');

export const randomEventCatalog: readonly RandomEventDefinition[] = randomEventMetadata.map((metadata) => {
  const content = contentByTitle.get(metadata.title);
  if (!content) throw new Error(`random event content is missing: ${metadata.title}`);
  const choices = metadata.choices.map((choice, index) => ({
    ...choice, effect: content.choices[index]!.effect
  })) as unknown as readonly [RandomEventChoice, RandomEventChoice];
  return {
    id: metadata.id,
    title: metadata.title,
    description: metadata.description,
    ...(content.months ? { months: content.months } : {}),
    ...(metadata.condition ? { condition: metadata.condition } : {}),
    weight: content.weight,
    choices
  };
});
if (randomEventCatalog.length !== randomEventContent.length) {
  throw new Error('random event catalog does not cover the generated content table');
}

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
