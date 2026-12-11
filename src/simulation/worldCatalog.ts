// M-03 / docs/content/01_world.md §2.2、§3.3–§3.6 的机械转写。
// 本文件只承载权威目录 ID 与种子数据，不在 UI 内重算或另造数值。

export const liubiao196WorldCityIds = [
  'ye', 'nanpi', 'pingyuan', 'linzi', 'beihai', 'donglai',
  'chenliu', 'puyang', 'dingtao', 'xuchang', 'runan', 'chen',
  'xiapi', 'pengcheng', 'guangling', 'shouchun', 'jianye', 'lujiang', 'kuaiji',
  'xiangyang', 'wancheng', 'jiangling', 'changsha', 'jiangxia', 'xinye', 'wuling',
  'chengdu', 'hanzhong', 'jiangzhou', 'wuwei', 'tianshui', 'jincheng',
  'changan', 'hongnong', 'luoyang', 'jinyang', 'shangdang', 'ji', 'beiping', 'xiangping',
  'jiaozhi', 'panyu', 'cangwu'
] as const;

export const liubiao196WorldRegionCityIds: Readonly<Record<string, readonly string[]>> = {
  Jizhou: ['ye', 'nanpi', 'pingyuan'],
  Qingzhou: ['linzi', 'beihai', 'donglai'],
  Yanzhou: ['chenliu', 'puyang', 'dingtao'],
  Yuzhou: ['xuchang', 'runan', 'chen'],
  Xuzhou: ['xiapi', 'pengcheng', 'guangling'],
  Yangzhou: ['shouchun', 'jianye', 'lujiang', 'kuaiji'],
  Jingzhou: ['xiangyang', 'wancheng', 'jiangling', 'changsha', 'jiangxia', 'xinye', 'wuling'],
  Yizhou: ['chengdu', 'hanzhong', 'jiangzhou'],
  Liangzhou: ['wuwei', 'tianshui', 'jincheng'],
  Sili: ['changan', 'hongnong', 'luoyang'],
  Bingzhou: ['jinyang', 'shangdang'],
  Youzhou: ['ji', 'beiping', 'xiangping'],
  Jiaozhou: ['jiaozhi', 'panyu', 'cangwu']
};

export const liubiao196WorldRoads: readonly (readonly [string, string, number])[] = [
  ['beihai', 'donglai', 2], ['beihai', 'linzi', 2], ['beiping', 'pingyuan', 3], ['beiping', 'xiangping', 4],
  ['cangwu', 'wuling', 3], ['changan', 'hongnong', 2], ['changan', 'tianshui', 3], ['changan', 'hanzhong', 4],
  ['chenliu', 'dingtao', 1], ['chenliu', 'puyang', 1], ['chengdu', 'hanzhong', 3], ['chengdu', 'jiangzhou', 1],
  ['dingtao', 'xuchang', 2], ['guangling', 'shouchun', 2], ['hongnong', 'luoyang', 2], ['hanzhong', 'tianshui', 3],
  ['hanzhong', 'wancheng', 4], ['ji', 'beiping', 2], ['ji', 'nanpi', 4], ['ji', 'jinyang', 4],
  ['jinyang', 'shangdang', 2], ['jianye', 'kuaiji', 3], ['jiaozhi', 'panyu', 3], ['panyu', 'cangwu', 2],
  ['jiangling', 'changsha', 2], ['jiangxia', 'lujiang', 2], ['jiangxia', 'shouchun', 3], ['jiangzhou', 'wuling', 3],
  ['jincheng', 'wuwei', 2], ['linzi', 'dingtao', 3], ['lujiang', 'jianye', 2], ['luoyang', 'wancheng', 3],
  ['luoyang', 'xuchang', 2], ['nanpi', 'pingyuan', 1], ['pengcheng', 'shouchun', 2], ['pingyuan', 'beihai', 2],
  ['puyang', 'xiapi', 2], ['shouchun', 'lujiang', 2], ['shangdang', 'luoyang', 3], ['shangdang', 'ye', 3],
  ['tianshui', 'jincheng', 2], ['wancheng', 'xinye', 1], ['xiapi', 'guangling', 2], ['xiapi', 'pengcheng', 1],
  ['xiangyang', 'jiangling', 2], ['xiangyang', 'jiangxia', 2], ['xiangyang', 'wancheng', 3], ['xiangyang', 'xinye', 1],
  ['xinye', 'xuchang', 2], ['xuchang', 'chen', 1], ['xuchang', 'runan', 2], ['ye', 'nanpi', 2], ['ye', 'pingyuan', 2],
  ['changsha', 'wuling', 2]
];

// §3.3 中尚未进入旧实现的 11 城；坐标只用于地图呈现，不参与规则判定。
export const liubiao196AdditionalCities = [
  ['changan', '长安', 'Sili', 'li-jue', 18, 35, 12000, 8, 70],
  ['hongnong', '弘农', 'Sili', 'li-jue', 28, 32, 7000, 5, 50],
  ['luoyang', '洛阳', 'Sili', 'zhang-yang', 35, 38, 9000, 7, 65],
  ['jinyang', '晋阳', 'Bingzhou', 'zhang-yan', 42, 14, 8000, 6, 60],
  ['shangdang', '上党', 'Bingzhou', 'zhang-yan', 50, 20, 7000, 6, 55],
  ['ji', '蓟', 'Youzhou', 'gong-sun-zan', 63, 8, 10000, 8, 65],
  ['beiping', '北平', 'Youzhou', 'gong-sun-zan', 72, 5, 8000, 6, 60],
  ['xiangping', '襄平', 'Youzhou', 'gong-sun-du', 89, 3, 7000, 5, 55],
  ['jiaozhi', '交趾', 'Jiaozhou', 'shi-xie', 62, 94, 9000, 7, 55],
  ['panyu', '番禺', 'Jiaozhou', 'shi-xie', 75, 86, 8000, 6, 50],
  ['cangwu', '苍梧', 'Jiaozhou', 'shi-xie', 68, 78, 7000, 5, 50]
] as const;

export const liubiao196AdditionalFactions = [
  ['li-jue', '李傕', 'badao', 1000, 1800],
  ['zhang-yang', '张杨', 'wangdao', 1000, 1500],
  ['zhang-yan', '张燕', 'badao', 1000, 1800],
  ['gong-sun-zan', '公孙瓒', 'badao', 1000, 1800],
  ['gong-sun-du', '公孙度', 'badao', 1000, 1500],
  ['shi-xie', '士燮', 'wangdao', 1000, 1500]
] as const;

export const liubiao196AdditionalPersons = [
  ['li-jue', '李傕', 'li-jue', 'changan', 76, 72, 42, 35, 40, 85, 155, 198],
  ['zhang-yang', '张杨', 'zhang-yang', 'luoyang', 70, 65, 55, 60, 70, 80, 155, 198],
  ['zhang-yan', '张燕', 'zhang-yan', 'jinyang', 72, 70, 60, 45, 55, 75, 160, null],
  ['gong-sun-zan', '公孙瓒', 'gong-sun-zan', 'ji', 85, 80, 68, 55, 62, 85, 155, 199],
  ['gong-sun-du', '公孙度', 'gong-sun-du', 'xiangping', 70, 58, 62, 68, 60, 82, 150, 204],
  ['shi-xie', '士燮', 'shi-xie', 'jiaozhi', 55, 40, 72, 85, 80, 85, 137, 226]
] as const;
