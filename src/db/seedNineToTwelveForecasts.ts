import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CryptoLeaderSeed } from './seedCryptoLeaders.ts';

/**
 * 12 prominent global & Chinese industry, macro, AI, space, and market forecasters
 * added alongside existing leaders to cover the 9–12 month (2027-09..2027-12) and
 * broader 2027–2030 future prediction horizon.
 */
export const FORECAST_EXPANSION_LEADERS: CryptoLeaderSeed[] = [
  {
    name: 'Hock Tan',
    nameCn: '陈福阳',
    title: '总裁兼 CEO',
    company: 'Broadcom',
    category: '算力与科技巨头',
    avatarInitials: 'HT',
    avatarTone: 'bg-rose-700 text-white',
    xHandle: '',
    youtubeKeywords: ['Hock Tan', 'Broadcom AI', 'Broadcom earnings'],
    coreValues: [
      {
        title: '定制芯片（XPU）与高速以太网双核押注',
        detail: '认为超大规模云厂商的算力集群必须由定制 ASIC 加速器与开放以太网交换芯片协同扩展，而非单一通用架构垄断。',
        frequency: '2024–2026 财报电话会核心主线',
      },
      {
        title: '极端严格的资本回报与现金流纪律',
        detail: '坚持聚焦具备高切换成本与技术壁垒的半导体及基础设施软件赛道，坚决剥离低毛利非核心业务。',
        frequency: '2016–2026 长期经营原则',
      },
      {
        title: '提前锁定供应链产能的多年期能见度',
        detail: '强调只依据超大规模客户真实多年期采购承诺扩充晶圆与封装供给，避免盲目库存周期风险。',
        frequency: '2025–2026 AI 算力周期高频重申',
      },
    ],
  },
  {
    name: 'Tobi Lütke',
    nameCn: '托比·吕特克',
    title: '创始人兼 CEO',
    company: 'Shopify',
    category: '电商互联网与云',
    avatarInitials: 'TL',
    avatarTone: 'bg-emerald-700 text-white',
    xHandle: '@tobi',
    youtubeKeywords: ['Tobi Lutke', 'Shopify AI', 'Founders podcast Tobi'],
    coreValues: [
      {
        title: '默认以 AI 智能体重构全链路工程',
        detail: '将反身式 AI 工具使用视为现代工程师的基础素养，推动以智能体工厂重写老旧代码库并成倍提升软件质量与速度。',
        frequency: '2025–2026 内部信与公开访谈核心信条',
      },
      {
        title: '站在创业者一边，武装独立商户',
        detail: '拒绝与平台商户竞争，持续打造低门槛、可扩展的全球商业基础设施，让小团队拥有大企业级技术杠杆。',
        frequency: '2006–2026 创业底层原则',
      },
      {
        title: '第一性原理与软件工艺美学',
        detail: '推崇直接深入代码与产品细节的创始人文化，反对冗长官僚会议与形式主义流程。',
        frequency: '长期公开演讲与播客重申',
      },
    ],
  },
  {
    name: 'Scott Wu',
    nameCn: '斯科特·吴',
    title: '联合创始人兼 CEO',
    company: 'Cognition AI',
    category: 'AI与世界模型',
    avatarInitials: 'SW',
    avatarTone: 'bg-indigo-700 text-white',
    xHandle: '@ScottWu46',
    youtubeKeywords: ['Scott Wu Cognition', 'Devin AI', 'Invest Like the Best Scott Wu'],
    coreValues: [
      {
        title: '从辅助补全走向端到端自主软件工程师',
        detail: '坚信 AI 编程的终局不是逐行代码补全，而是能自主规划、调试、验证并交付完整工程任务的长期推理智能体。',
        frequency: '2024–2026 产品发布与访谈核心',
      },
      {
        title: '攻防失衡期的网络安全前置预警',
        detail: '指出多智能体集群正在极大压缩漏洞挖掘与攻击成本，大型企业与政府必须用自动化 AI 防御体系升级陈旧安全栈。',
        frequency: '2026 下半年高频安全警示',
      },
      {
        title: '深度强化学习与长视野推理验证',
        detail: '将算法竞赛式的严密验证闭环引入工程智能体训练，通过真实编译与测试反馈持续抬升可靠性。',
        frequency: '2024–2026 技术路线主线',
      },
    ],
  },
  {
    name: 'Mike Wilson',
    nameCn: '迈克·威尔逊',
    title: '首席美股策略师兼首席投资官',
    company: 'Morgan Stanley',
    category: '金融投资与宏观',
    avatarInitials: 'MW',
    avatarTone: 'bg-blue-800 text-white',
    xHandle: '',
    youtubeKeywords: ['Mike Wilson Morgan Stanley', 'Morgan Stanley equity outlook'],
    coreValues: [
      {
        title: '盈利修正广度决定美股周期方向',
        detail: '坚持以企业盈利预期修正广度与经营杠杆为核心锚点，识别市场调整尾声与新一轮牛市切换。',
        frequency: '2018–2026 摩根士丹利研报主线',
      },
      {
        title: '滚动衰退与滚动复苏周期框架',
        detail: '认为高利率与通胀环境下不同行业会错峰经历出清与复苏，而非同步全面衰退。',
        frequency: '2023–2026 宏观策略核心框架',
      },
      {
        title: 'AI 资本开支向企业利润率扩散',
        detail: '看重 AI 基础设施投入向软件、金融与工业等广泛板块盈利能力外溢的乘数效应。',
        frequency: '2025–2026 市场展望重点',
      },
    ],
  },
  {
    name: 'Savita Subramanian',
    nameCn: '萨维塔·苏布拉马尼安',
    title: '美股与量化策略主管',
    company: 'Bank of America',
    category: '金融投资与宏观',
    avatarInitials: 'SS',
    avatarTone: 'bg-sky-800 text-white',
    xHandle: '',
    youtubeKeywords: ['Savita Subramanian Bank of America', 'BofA equity outlook'],
    coreValues: [
      {
        title: '量化估值纪律与自由现金流质量',
        detail: '强调在高估值区间必须严格审视资本开支回报、股票回购节奏与企业真实自由现金流转化率。',
        frequency: '2016–2026 美银研报核心原则',
      },
      {
        title: '警惕拥挤交易与股票供给上升风险',
        detail: '提醒投资者关注超大规模资本开支周期中发债与股权融资扩大对指数估值倍数的压制效应。',
        frequency: '2025–2026 策略报告重点',
      },
      {
        title: '从单一成长主题向盈利广度均衡配置',
        detail: '主张在指数集中度极高时期通过质量因子、红利与传统产业效率提升标的平衡组合波动。',
        frequency: '长期量化配置方法论',
      },
    ],
  },
  {
    name: 'Kevin Warsh',
    nameCn: '凯文·沃什',
    title: '主席',
    company: 'Federal Reserve',
    category: '公共政策与治理',
    avatarInitials: 'KW',
    avatarTone: 'bg-slate-800 text-white',
    xHandle: '',
    youtubeKeywords: ['Kevin Warsh Federal Reserve', 'Kevin Warsh AI productivity'],
    coreValues: [
      {
        title: 'AI 生产率跃升构成长期正向供给冲击',
        detail: '认为超级智能与算法扩散将显著加快创意产出与全要素生产率，在中长期有助于支撑更高潜在增速并缓和通胀压力。',
        frequency: '2025–2026 公开演讲与美联储会议核心立场',
      },
      {
        title: '摒弃过度前瞻指引，保留政策弹性',
        detail: '主张缩短政策声明并强调预测“是用带大橡皮擦的铅笔写的”，避免央行被僵化的多年度利率路径承诺绑架。',
        frequency: '2026 履新美联储主席后反复强调',
      },
      {
        title: '严守 2% 通胀锚定与资产负债表纪律',
        detail: '反对将宽松货币长期常态化，强调在通胀粘性与财政扩张背景下维护央行信誉与金融稳定。',
        frequency: '2011–2026 货币政策一贯原则',
      },
    ],
  },
  {
    name: 'Kristalina Georgieva',
    nameCn: '克里斯塔利娜·格奥尔基耶娃',
    title: '总裁',
    company: 'IMF',
    category: '公共政策与治理',
    avatarInitials: 'KG',
    avatarTone: 'bg-cyan-800 text-white',
    xHandle: '@KGeorgieva',
    youtubeKeywords: ['Kristalina Georgieva IMF', 'IMF World Economic Outlook'],
    coreValues: [
      {
        title: '审慎应对能源与 AI 需求双重通胀冲击',
        detail: '指出短期 AI 算力基建狂潮叠加能源供给波动正推升需求侧价格与利率压力，各国央行需保持警惕。',
        frequency: '2026 世界经济展望核心研判',
      },
      {
        title: '重建财政缓冲以防范公共债务风险',
        detail: '在多边峰会上反复敦促主要经济体在增长韧性尚存时推进财政整顿，防范高债务与资产重估引发跨国传导。',
        frequency: '2023–2026 IMF 年度会议主线',
      },
      {
        title: '弥合全球 AI 算力与生产率鸿沟',
        detail: '推动新兴市场加强数字基建、电网与劳动力再培训，避免 AI 红利过度集中于少数科技强国。',
        frequency: '2024–2026 达沃斯与 IMF 报告重点',
      },
    ],
  },
  {
    name: 'He Xiaopeng',
    nameCn: '何小鹏',
    title: '董事长兼 CEO',
    company: 'XPeng',
    category: '智能汽车与消费制造',
    avatarInitials: 'HX',
    avatarTone: 'bg-blue-700 text-white',
    xHandle: '',
    youtubeKeywords: ['何小鹏', '小鹏AI科技日', 'He Xiaopeng XPeng'],
    coreValues: [
      {
        title: '物理 AI 统一底座驱动车、机器人与飞行汽车',
        detail: '坚持用一套图灵具身智能芯片与 VLA 世界模型架构同时赋能智能汽车、Robotaxi、人形机器人与低空飞行器。',
        frequency: '2025–2026 小鹏 AI 科技日核心战略',
      },
      {
        title: '长期极度乐观、短期敬畏工程与法规',
        detail: '坦言物理世界软硬件与合规难度常被低估，强调先在标准化商业场景跑通量产闭环再大规模外溢。',
        frequency: '2026 复盘与公开访谈高频表态',
      },
      {
        title: '以全栈自研降本推动高阶智驾全球普及',
        detail: '押注端到端大模型与自研算力芯片压低智驾硬件门槛，通过软件订阅与出海打开长期毛利空间。',
        frequency: '2023–2026 产品战略主线',
      },
    ],
  },
  {
    name: 'Yu Chengdong',
    nameCn: '余承东',
    title: '常务董事、终端 BG 董事长',
    company: 'Huawei',
    category: '智能汽车与消费制造',
    avatarInitials: 'YC',
    avatarTone: 'bg-red-700 text-white',
    xHandle: '',
    youtubeKeywords: ['余承东', '鸿蒙智行', '华为智驾'],
    coreValues: [
      {
        title: '全链路冗余安全先行，分阶段迈向 L3/L4',
        detail: '强调通过多传感器融合激光雷达与八大冗余硬件架构提前预埋能力，同时严格遵循国家强制性安全标准推进 L3 规模商用。',
        frequency: '2024–2026 鸿蒙智行发布会核心主线',
      },
      {
        title: '软硬芯云协同打造全场景鸿蒙生态',
        detail: '推动鸿蒙操作系统打通手机、折叠屏、智能座舱与 IoT 设备，以极致体验构筑跨终端生态护城河。',
        frequency: '2019–2026 终端战略核心',
      },
      {
        title: '以硬核技术创新向上突破超高端品牌天花板',
        detail: '主张拒绝低质价格内卷，通过“五界”矩阵与旗舰硬件创新在豪华车与旗舰终端市场建立定价权。',
        frequency: '2023–2026 公开演讲高频表态',
      },
    ],
  },
  {
    name: 'Vitalik Buterin',
    nameCn: '维塔利克·布特林',
    title: '联合创始人',
    company: 'Ethereum',
    category: '金融投资与宏观',
    avatarInitials: 'VB',
    avatarTone: 'bg-violet-700 text-white',
    xHandle: '@VitalikButerin',
    youtubeKeywords: ['Vitalik Buterin', 'Lean Ethereum', 'Ethereum roadmap'],
    coreValues: [
      {
        title: '协议极简化与密码学抗量子演进（Lean Ethereum）',
        detail: '推动以太坊在常规升级后转向递归 STARK、形式化验证与抗量子密码学，确保百年尺度的协议稳健性。',
        frequency: '2025–2026 个人博客核心路线图',
      },
      {
        title: '计算自主权与防审查公共基础设施',
        detail: '坚持开放协议与零知识隐私技术，使个人与开发者在大型中心化 AI 与云巨头之外保留可验证的计算主权。',
        frequency: '2015–2026 一贯底层哲学',
      },
      {
        title: '审慎平衡基础层扩容与状态可持续性',
        detail: '反对以牺牲节点去中心化或合约不可篡改性为代价换取短期 TPS 虚高，主张分层存储与模块化扩展。',
        frequency: '2022–2026 核心研究辩论主线',
      },
    ],
  },
  {
    name: 'Cathie Wood',
    nameCn: '凯茜·伍德',
    title: '创始人、CEO 兼首席投资官',
    company: 'ARK Invest',
    category: '金融投资与宏观',
    avatarInitials: 'CW',
    avatarTone: 'bg-fuchsia-700 text-white',
    xHandle: '@CathieDWood',
    youtubeKeywords: ['Cathie Wood', 'ARK Invest Big Ideas', 'Cathie Wood AI deflation'],
    coreValues: [
      {
        title: '颠覆性技术驱动“良性通缩”与指数级采纳',
        detail: '依据赖特定律追踪 AI 推理、机器人、自动驾驶与基因测序成本断崖式下滑，认为供给侧创新将重塑宏观物价与增长曲线。',
        frequency: '2017–2026 ARK Big Ideas 核心投资哲学',
      },
      {
        title: '开放区块链是 AI 时代的反脆弱金融底座',
        detail: '认为开源透明的比特币网络在高强度攻防中持续自我加固，相比封闭拼接的传统银行系统具备结构性安全与货币稀缺优势。',
        frequency: '2021–2026 公开演讲与 X 平台高频表态',
      },
      {
        title: '聚焦 5 年以上跨技术融合复利曲线',
        detail: '甘愿承受短期估值剧烈波动，押注 AI、储能、机器人与公链五大创新平台交叉融合释放的万亿美元级新市场。',
        frequency: '长期致投资者信核心原则',
      },
    ],
  },
  {
    name: 'Jared Isaacman',
    nameCn: '贾里德·艾萨克曼',
    title: '局长',
    company: 'NASA',
    category: '前沿科研与学术',
    avatarInitials: 'JI',
    avatarTone: 'bg-slate-900 text-white',
    xHandle: '@rookisaacman',
    youtubeKeywords: ['Jared Isaacman NASA', 'Artemis III 2027'],
    coreValues: [
      {
        title: '以工程交付与高频飞行检验航天进度',
        detail: '强调用可验证的硬件总装、交会对接实测与清晰里程碑替代冗长纸面论证，确保阿尔忒弥斯载人登月架构稳步推进。',
        frequency: '2025–2026 航天署公开讲话核心原则',
      },
      {
        title: '公私协同加速商业近地轨道与深空经济',
        detail: '主张充分借助 SpaceX、Blue Origin 等商业载人着陆系统与可复用运载火箭，压缩深空探索单位成本。',
        frequency: '2024–2026 航天政策主线',
      },
      {
        title: '在可控风险测试中实现阶梯式深空突破',
        detail: '通过近地轨道载人交会对接演练提前验证着陆器接口安全，为 2028 年重返月球表面筑牢可靠性基础。',
        frequency: '2026 阿尔忒弥斯架构调整核心逻辑',
      },
    ],
  },
];

/**
 * Verified 2026–2027 public predictions & roadmaps specifically filling the
 * 9–12 month window (2027-09-02..2027-12-01 as of 2026-12-01) and enriching
 * adjacent 2027–2030 horizons across both existing leaders and 12 new forecasters.
 */
export const NINE_TO_TWELVE_FORECAST_SOURCES: CoverageSource[] = [
  // ── 9–12 个月窗口（目标期末端落在 2027-09-02 ~ 2027-12-01） ──
  {
    leaderName: 'Dario Amodei',
    sourceUrl: 'https://darioamodei.com/post/we-must-pace-the-frontier',
    sourceTitle: 'Dario Amodei 个人官网长文《We Must Pace the Frontier》（2026 年 9 月）',
    platform: 'social',
    domainTag: '公共政策与治理',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-09-12T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '警告按当前前沿模型能力加速节奏，未来 6 至 12 个月（至 2027 年 9 月）AI 攻击集群就可能具备用持久化僵尸网络接管整个互联网并造成数千亿美元损失的能力。',
    evidenceQuote:
      "Given the accelerating rate of AI capability development, it's my worry that in 6–12 months such a swarm could be capable of taking over the entire internet with a persistent botnet (potentially causing hundreds of billions of dollars in damage).",
    evidenceTranslation:
      '鉴于人工智能能力不断加速发展，我担忧在未来 6 至 12 个月内，这类 AI 智能体集群就可能具备利用持久化僵尸网络接管整个互联网的能力（并可能造成数千亿美元的经济损失）。',
    reasoningPremise: '多智能体自主渗透、漏洞利用与协同传播能力的跃升速度正在大幅甩开传统软件安全修补周期。',
  },
  {
    leaderName: 'Savita Subramanian',
    sourceUrl: 'https://cryptobriefing.com/bank-of-america-sp-500-7800-forecast/',
    sourceTitle: 'CryptoBriefing 报道美国银行 Savita Subramanian 发布标普 500 未来 12 个月目标 7,800 点（2026 年 9 月）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-09-25T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '美国银行美股策略主管萨维塔·苏布拉马尼安给出谨慎基准预测：标普 500 指数未来 12 个月（至 2027 年 9 月）目标为 7,800 点，提示回购放缓与 AI 资本开支回报波动将限制指数上行空间。',
    evidenceQuote:
      'The call comes from strategist Savita Subramanian, whose September 2026 note frames 7,800 as a 12-month target implying roughly 2% upside from current levels.',
    evidenceTranslation:
      '该判断出自策略师萨维塔·苏布拉马尼安，她在 2026 年 9 月的研报中将 7,800 点设定为未来 12 个月目标位，意味着较当时点位仅约 2% 的温和上行空间。',
    reasoningPremise: '尽管企业盈利仍具韧性，但高估值基数、股票供给增加与科技巨头巨额资本开支回报期拉长将压制倍数扩张。',
  },
  {
    leaderName: 'C.C. Wei',
    sourceUrl: 'https://azbigmedia.com/business/tsmc-arizona-accelerates-production-timeline-as-earnings-soar/',
    sourceTitle: 'AZ Big Media：台积电董事长魏哲家 Q3 2026 业绩会宣布亚利桑那二厂提前至 2027Q3 量产',
    platform: 'filing',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-10-15T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在台积电 2026 年第三季度业绩电话会上披露，美国亚利桑那州第二座晶圆厂已完成厂房建设并正推进机台装机，预计于 2027 年第三季度（2027 年 7–9 月）正式投入量产，略早于原定计划。',
    evidenceQuote:
      "In Arizona, we have completed the construction of our second fab, and are in the process of tool move-in and installation. Volume production will begin in 3Q'27, slightly ahead of our previous schedule.",
    evidenceTranslation:
      '在亚利桑那州，我们已完成第二座晶圆厂的建设，目前正处于设备移入与安装阶段。量产将于 2027 年第三季度启动，略微提前于我们此前的计划。',
    reasoningPremise: '北美超大规模 AI 客户对本土先进制程产能需求极为强劲，加速了台积电海外先进节点爬坡节奏。',
  },
  {
    leaderName: 'Hock Tan',
    sourceUrl:
      'https://247wallst.com/investing/2026/11/27/broadcoms-2027-bull-case-ai-revenue-doubles-to-115b-and-230b-heres-what-finally-unlocks-the-stock/',
    sourceTitle: '24/7 Wall St.：博通 CEO 陈福阳（Hock Tan）财报会指引 2027 财年 AI 芯片营收翻倍至约 1150 亿美元',
    platform: 'filing',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-09-02T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '博通 CEO 陈福阳在 2026 财年第三季度业绩电话会上给出强力指引：已锁定完整供应链产能，预计 2027 财年（截至 2027 年 10 月）AI 半导体营收将再度翻倍至约 1150 亿美元，且客户实际需求高于该预期。',
    evidenceQuote:
      'In 2027, we have secured the supply to again double AI revenue to approximately $115 billion. Our demand actually exceeds this outlook.',
    evidenceTranslation:
      '到 2027 财年，我们已锁定供应链产能，使 AI 芯片营收再度翻倍至约 1150 亿美元。而我们的实际客户需求甚至超出了这一预期。',
    reasoningPremise: '谷歌 TPU、Meta MTIA 等超大规模定制 AI 加速器与高速以太网交换机集群进入多年期放量交付周期。',
  },
  {
    leaderName: 'Scott Wu',
    sourceUrl: 'https://www.businessinsider.com/cognition-ceo-scott-wu-ai-data-breaches-2026-11',
    sourceTitle: 'Business Insider：Cognition AI CEO Scott Wu 播客预警未来 6–12 个月大型网安攻破潮（2026 年 11 月）',
    platform: 'podcast',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-11-18T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在《Invest Like the Best》播客中警告，按当前轨迹发展，未来 6 至 12 个月（至 2027 年 11 月）全球将爆发大量重大数据泄露与网络攻破事件，世界百强企业与政府机构首当其冲。',
    evidenceQuote:
      "I do think it's worth it for the world to come to terms with the fact that on the current course that we are on over the next 6 to 12 months, there will be a lot of major breaches.",
    evidenceTranslation:
      '我认为全世界有必要正视一个现实：按照我们目前所处的轨迹，在未来 6 至 12 个月内，将会爆发大量重大的网络安全攻破事件。',
    reasoningPremise: '多智能体协同自动化漏洞挖掘的速度已远超人工安全运营团队的响应和补丁发布周期。',
  },
  {
    leaderName: 'Tobi Lütke',
    sourceUrl:
      'https://en.oninvest.com/article/legacy-code-to-be-replaced-why-shopify-s-ceo-expects-it-to-be-rewritten-in-6-12-months',
    sourceTitle: 'OnInvest：Shopify CEO Tobi Lütke 播客预言未来 6–12 个月全球线上手写遗留代码将被 AI 重写（2026 年 11 月）',
    platform: 'podcast',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-11-19T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在《Founders》播客中指出全球企业正经历前所未有的网络安全警醒，预言未来 6 至 12 个月（至 2027 年 11 月）企业将被迫用 AI 智能体工厂重写并替换当前全球线上系统中的人类手写遗留代码。',
    evidenceQuote:
      "We are currently in the midst of an unbelievable awakening to cybersecurity... Over the next 6 to 12 months, we'll have to replace all the human-written code currently used in live systems around the world.",
    evidenceTranslation:
      '我们正处于一场令人难以置信的网络安全警醒之中……在未来 6 至 12 个月内，我们将不得不替换当前全球线上系统中运行的所有人类手写代码。',
    reasoningPremise: 'AI 攻防把传统 Web 2.0 遗留代码漏洞暴露无遗，而 AI 编程智能体已能以极低 Token 成本在数日内完成安全重写与性能优化。',
  },
  {
    leaderName: 'Ray Dalio',
    sourceUrl: 'https://www.businessinsider.com/billionaire-ray-dalio-midterms-bond-market-yields-us-debt-2026-11',
    sourceTitle: 'Business Insider：桥水创始人达利欧预警美国财政部资金选项将于 2027 年秋季耗尽（2026 年 11 月）',
    platform: 'social',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-11-06T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '列出美国联邦债务与财政博弈的三重时间节点：2026 年 12 月 11 日临时拨款到期、2027 年 3 月触及债务上限，以及 2027 年秋季财政部耗尽非常规资金手段，警告激烈政治博弈将推升美债短端收益率。',
    evidenceQuote:
      "That issue will resurface on December 11 when President Trump's temporary funding expires, then again in March 2027 when the Federal debt is projected to hit its limit, and again in the fall of 2027 when the Treasury is projected to run out of funds options.",
    evidenceTranslation:
      '这一财政僵局将在 12 月 11 日临时拨款到期时再度浮现，随后在 2027 年 3 月联邦债务预计触及上限时重演，并在 2027 年秋季财政部预计耗尽资金选项时再次爆发。',
    reasoningPremise: '美国主权债务规模与赤字率处于高位，叠加党派极化导致的拨款与债务上限反复拉锯，将持续抬高国债风险溢价。',
  },
  {
    leaderName: 'Mike Wilson',
    sourceUrl:
      'https://fortune.com/2026/11/30/stock-market-outlook-correction-bottom-next-phase-bull-market-fed-rate-hikes-ai-shares/',
    sourceTitle: 'Fortune：摩根士丹利 Mike Wilson 上调标普 500 未来 12 个月目标至 8,700 点（2026 年 11 月 30 日）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    publishedAt: '2026-11-30T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '摩根士丹利首席美股策略师迈克·威尔逊在 2026 年 11 月底将标普 500 未来 12 个月（至 2027 年 11 月）目标点位大幅上调至 8,700 点，宣称始于 6 月的调整已结束、新一轮牛市主升浪正在开启。',
    evidenceQuote:
      'Morgan Stanley chief U.S. equity strategist Mike Wilson raised his 12-month S&P 500 target to 8,700, declaring that the correction that began in June is over and the next leg of the bull market is beginning.',
    evidenceTranslation:
      '摩根士丹利首席美股策略师迈克·威尔逊将标普 500 未来 12 个月目标位上调至 8,700 点，并宣称始于 6 月的回调已经结束，牛市的下一阶段正拉开帷幕。',
    reasoningPremise: '企业盈利修正广度改善与 AI 资本开支向更广泛行业业绩传导，足以对冲美联储紧缩政策带来的短期估值扰动。',
  },

  // ── 1–9 个月窗口补强（来自新录入人物的 2027 上半年至年中精确节点） ──
  {
    leaderName: 'He Xiaopeng',
    sourceUrl: 'https://www.guancha.cn/qiche/2026_11_26_910005.shtml',
    sourceTitle: '观察者网：2026 小鹏 AI 科技日何小鹏公布 IRON 人形机器人 2027 年 1 月硬件量产与 Q2 发布计划',
    platform: 'news',
    domainTag: '具身智能',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2027,
    publishedAt: '2026-11-26T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '何小鹏在 2026 小鹏 AI 科技日披露人形机器人 IRON 的清晰量产节奏：计划 2027 年 1 月实现硬件量产，并于 2027 年一季度率先进入小鹏国内零售门店承担导购导览等标准化岗位实习。',
    evidenceQuote:
      '小鹏人形机器人 IRON 计划于 2027 年 1 月实现硬件量产，2027 年第一季度率先进入小鹏国内零售门店实习，2027 年第二季度正式对外发布。',
    evidenceTranslation:
      '小鹏人形机器人 IRON 计划于 2027 年 1 月实现硬件量产，2027 年第一季度率先进入小鹏国内零售门店实习，2027 年第二季度正式对外发布。',
    reasoningPremise: '依托自研图灵 AI 芯片与固态电池复用汽车供应链，先在自有门店闭环积累具身交互数据再推向外部市场。',
  },
  {
    leaderName: 'He Xiaopeng',
    sourceUrl: 'https://timeline.sohu.com/news/NH54DbzLp4',
    sourceTitle: '搜狐汽车：何小鹏宣布第二代 VLA 图灵 AI 智驾 2027Q2 面向全球开启订阅服务',
    platform: 'news',
    domainTag: '汽车与自动驾驶',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    publishedAt: '2026-11-26T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '宣布基于第二代视觉-语言-动作（VLA）大模型的图灵 AI 智驾系统，计划自 2027 年第二季度起面向全球新购车用户开启软件订阅服务。',
    evidenceQuote:
      '基于第二代 VLA 模型的图灵 AI 智驾计划于 2027 年第二季度起面向全球新购车用户开启订阅服务。',
    evidenceTranslation:
      '基于第二代 VLA 模型的图灵 AI 智驾计划于 2027 年第二季度起面向全球新购车用户开启订阅服务。',
    reasoningPremise: '端到端 VLA 大模型具备跨区域泛化能力，有望打破高精地图束缚并加速中国智驾方案海外商业化变现。',
  },
  {
    leaderName: 'Yu Chengdong',
    sourceUrl: 'https://auto.ifeng.com/c/8yKvI52QoyD',
    sourceTitle: '凤凰网汽车：余承东披露鸿蒙智行超豪华品牌尊界重磅车型将于 2027Q1 大规模交付',
    platform: 'news',
    domainTag: '汽车与自动驾驶',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    publishedAt: '2026-11-20T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '鸿蒙智行超高端品牌尊界（MAEXTRO）大型超豪华车型已在 2026 年底开启私密品鉴，规划明确于 2027 年第一季度正式启动大规模交付。',
    evidenceQuote:
      '鸿蒙智行超高端品牌尊界系列大型超豪华车型已于 2026 年底展开私密品鉴，明确将在 2027 年一季度正式开启大规模交付。',
    evidenceTranslation:
      '鸿蒙智行超高端品牌尊界系列大型超豪华车型已于 2026 年底展开私密品鉴，明确将在 2027 年一季度正式开启大规模交付。',
    reasoningPremise: '华为全栈智能驾驶与鸿蒙座舱技术溢价正在中国百万级豪华车市场持续替代传统海外豪车品牌。',
  },
  {
    leaderName: 'Yu Chengdong',
    sourceUrl: 'https://www.sina.cn/news/detail/5368371969269399.html',
    sourceTitle: '新浪新闻：余承东回应 L3 智驾法规节奏，瞄准 2027 年 7 月国标落地后实现规模商用',
    platform: 'news',
    domainTag: '汽车与自动驾驶',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    publishedAt: '2026-11-18T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '余承东强调现阶段交付车型仍严格遵循 L2 辅助驾驶法规要求，随着 2027 年 7 月《智能网联汽车自动驾驶系统安全要求》强制性国标正式实施，华为智驾将迎来 L3 全面放量与规模商用。',
    evidenceQuote:
      '真正的 L3 功能全面放开需紧跟国家法律法规与将于 2027 年 7 月实施的《智能网联汽车自动驾驶系统安全要求》强制性国标，2027 年将迎来 L3 全面放量与规模商用。',
    evidenceTranslation:
      '真正的 L3 功能全面放开需紧跟国家法律法规与将于 2027 年 7 月实施的《智能网联汽车自动驾驶系统安全要求》强制性国标，2027 年将迎来 L3 全面放量与规模商用。',
    reasoningPremise: '华为已提前在鸿蒙智行主力车型预埋多激光雷达与八大安全冗余架构，只待 2027 年 7 月强制国标落地即可释放 L3 商用能力。',
  },

  // ── 其他新录入人物及已有大佬的 2027–2030 关键未来预测（覆盖宏观、AI、加密、航天、电池） ──
  {
    leaderName: 'Kristalina Georgieva',
    sourceUrl: 'https://www.imf.org/en/publications/weo/issues/2026/10/13/world-economic-outlook-october-2026',
    sourceTitle: 'IMF 2026 年 10 月《世界经济展望》：格奥尔基耶娃预测 2027 年全球增速回升至 3.4%、通胀降至 4.1%',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2026-10-13T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: 'IMF 总裁格奥尔基耶娃在 2026 年 10 月《世界经济展望》中预测，全球经济增速将从 2026 年的 3.1% 小幅回升至 2027 年的 3.4%，全球总体通胀则由 4.7% 缓和至 4.1%，但警示 AI 算力投资热潮与能源冲击正共同制造粘性通胀。',
    evidenceQuote:
      'Global growth is projected to slow to 3.1 percent in 2026 and rebound to 3.4 percent in 2027, while global headline inflation is expected to ease from 4.7 percent in 2026 to 4.1 percent in 2027.',
    evidenceTranslation:
      '全球经济增速预计将在 2026 年放缓至 3.1%，并于 2027 年回升至 3.4%；与此同时，全球总体通胀率预计将从 2026 年的 4.7% 回落至 2027 年的 4.1%。',
    reasoningPremise: '中东地缘冲突引发的能源供给约束与全球数据中心 AI 资本开支需求冲击叠加，迫使主要央行维持相对偏紧的政策利率。',
  },
  {
    leaderName: 'Kevin Warsh',
    sourceUrl:
      'https://www.courthousenews.com/fed-chairman-warsh-grapples-with-ais-potential-economic-impact-steers-clear-of-its-inflation-risk/',
    sourceTitle: 'Courthouse News：美联储主席凯文·沃什在旧金山联储大会论“超级智能（SI）”对潜在增速的提振（2026 年 11 月）',
    platform: 'news',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    publishedAt: '2026-11-19T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '美联储主席凯文·沃什在旧金山联储 AI 与生产率大会上将前沿 AI 称为“超级智能（SI）”，认为其作为正向供给冲击有望加速创意产出、维持高于长期均值的经济增长，并最终助力压低通胀，但同时警示就业替代与资本市场回调风险。',
    evidenceQuote:
      'Artificial intelligence—or super intelligence—can accelerate idea generation, lift productivity, and sustain economic growth above long-run averages, while also posing risks of job displacement or market corrections if investment returns disappoint.',
    evidenceTranslation:
      '人工智能（或称超级智能）能够加速创意产出、提升生产率，并使经济增长持续高于长期均值；但若投资回报不及预期，也同样带来就业替代或股市回调的风险。',
    reasoningPremise: '美联储内部正就 AI 基建的短期通胀效应与长期生产率通缩效应展开激烈博弈，沃什更看重中长期供给侧红利。',
  },
  {
    leaderName: 'Vitalik Buterin',
    sourceUrl: 'https://vitalik.eth.limo/general/2026/09/27/the_cryptographic_world_computer.html',
    sourceTitle: 'Vitalik Buterin 个人博客《The cryptographic world computer》（2026 年 9 月 27 日）',
    platform: 'social',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2026-09-27T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '以太坊联合创始人 Vitalik Buterin 预言，计划于 2027 年实施的 Hegota 硬分叉极可能是以太坊最后一次“传统形态”升级，此后协议将全面迈向递归 STARK、自动化形式化验证与抗量子安全架构。',
    evidenceQuote:
      "If you look at the Strawmap, Hegota – the fork planned for next year – is likely to be Ethereum's last 'normal' fork, with features and technology that would be recognizable to someone in 2015. Everything after that involves recursive STARKs, automated formal verification, highly optimized consensus algorithms, and making it all quantum-safe.",
    evidenceTranslation:
      '从路线图来看，计划于明年（2027 年）实施的 Hegota 升级很可能是以太坊最后一次“常规”硬分叉，其特性和技术对 2015 年的开发者而言仍不陌生。此后的所有演进都将围绕递归 STARK、自动化形式化验证、高度优化的共识算法以及全面抗量子安全展开。',
    reasoningPremise: 'AI 加速密码学攻防与零知识证明工程成熟，倒逼以太坊提前完成“Lean Ethereum”底层重塑与抗量子迁移。',
  },
  {
    leaderName: 'Cathie Wood',
    sourceUrl: 'https://news.bitcoin.com/security/cathie-wood-says-bitcoin-could-resist-ai-hacks-better-than-banks/',
    sourceTitle: 'Bitcoin.com：ARK Invest CEO 凯茜·伍德（木头姐）断言比特币是抵御 AI 黑客的“反脆弱资产”（2026 年 11 月）',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    publishedAt: '2026-11-30T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '针对 AI 赋能黑客威胁金融系统的担忧，凯茜·伍德公开力挺比特币在开源透明生态中具备“反脆弱”属性，认为其比并购拼凑而成的封闭传统银行软件体系更能抵御 AI 网络攻击。',
    evidenceQuote:
      'Bitcoin is an anti-fragile asset in an open-source ecosystem that now is on to and defending against AI-enabled hackers.',
    evidenceTranslation:
      '比特币是一种身处开源生态系统中的反脆弱资产，目前已经察觉并正在积极抵御 AI 赋能的黑客攻击。',
    reasoningPremise: '公开账本与全球开源开发者持续高悬赏实战检验，使核心协议漏洞比封闭银行遗留系统更快暴露并得到加固。',
  },
  {
    leaderName: 'Cathie Wood',
    sourceUrl: 'https://cryptobriefing.com/cathie-wood-fed-ai-driven-deflation/',
    sourceTitle: 'CryptoBriefing：凯茜·伍德呼吁美联储正视 AI 推理成本年降 99.99% 带来的“良性通缩”（2026 年 11 月）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    publishedAt: '2026-11-02T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '指出传统 CPI 与 PPI 指标严重漏计了 AI 引发的指数级降本效应（同等性能 AI 推理成本年降幅高达 99.99%），认为这种供给侧生产率跃升正释放强大的“良性通缩”力量。',
    evidenceQuote:
      'Traditional inflation gauges like CPI and PPI are failing to capture massive good deflation driven by supply-side AI productivity gains and exponential declines in AI inference costs.',
    evidenceTranslation:
      'CPI 和 PPI 等传统通胀指标未能捕捉到由供给侧 AI 生产率跃升以及推理成本指数级下降所驱动的大规模“良性通缩”。',
    reasoningPremise: '算法优化与专用硬件迭代持续把知识工作与软件服务的边际成本压低几个数量级，最终将传导至全社会物价。',
  },
  {
    leaderName: 'Jared Isaacman',
    sourceUrl: 'https://spacepolicyonline.com/news/isaacman-extremely-confident-artemis-iii-will-launch-in-2027/',
    sourceTitle: 'SpacePolicyOnline：NASA 局长 Jared Isaacman 表态对阿尔忒弥斯 3 号 2027 年发射“极其有信心”',
    platform: 'news',
    domainTag: '工业制造与物流',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2026-08-25T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: 'NASA 局长贾里德·艾萨克曼在肯尼迪航天中心表示，对调整为近地轨道载人交会对接演示任务的阿尔忒弥斯 3 号（Artemis III）在 2027 年发射“极其有信心”，将为 2028 年载人登月奠定基础。',
    evidenceQuote:
      'NASA Administrator Jared Isaacman said he is extremely confident that the redesigned Artemis III crewed demonstration mission will launch in 2027 to test orbital rendezvous and docking with lunar landers ahead of a 2028 Moon landing.',
    evidenceTranslation:
      'NASA 局长贾里德·艾萨克曼表示，他对调整后的阿尔忒弥斯 3 号载人演示任务在 2027 年发射“极其有信心”，该任务将在 2028 年登月前于近地轨道演练与月球着陆器的交会对接。',
    reasoningPremise: 'SLS 火箭与猎户座飞船总装已进入实质堆叠阶段，先在近地轨道验证商业着陆器对接可大幅降低载人登月工程风险。',
  },
  {
    leaderName: 'Hock Tan',
    sourceUrl: 'https://qz.com/broadcom-ceo-ai-chip-revenue-target-slowdown-091526',
    sourceTitle: 'Quartz：博通 CEO 陈福阳给出 2028 财年 AI 芯片营收再翻倍至 2300 亿美元能见度（2026 年 9 月）',
    platform: 'filing',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    publishedAt: '2026-09-15T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在给出 2027 财年 1150 亿美元 AI 营收指引的同时，陈福阳透露博通已看到 2028 财年（截至 2028 年 10 月）AI 半导体营收再度翻倍至约 2300 亿美元的清晰路线。',
    evidenceQuote:
      'Following the $115 billion AI semiconductor outlook for fiscal 2027, Broadcom has line of sight for AI chip revenue to roughly double again to $230 billion in fiscal 2028.',
    evidenceTranslation:
      '继 2027 财年约 1150 亿美元的 AI 半导体营收预期之后，博通已经看到 2028 财年 AI 芯片营收再度大致翻倍至 2300 亿美元的清晰路径。',
    reasoningPremise: '超大规模云厂商单集群卡数正向百万卡级迈进，定制 XPU 与高速光/电互连交换架构成为多年度刚性投入。',
  },
  {
    leaderName: 'Robin Zeng',
    sourceUrl:
      'https://autonews.gasgoo.com/articles/news/catl-small-scale-production-of-all-solid-state-batteries-in-2027-2115417224197840897',
    sourceTitle: '盖世汽车：宁德时代确认硫化物全固态电池目标于 2027 年实现小批量量产',
    platform: 'news',
    domainTag: '能源',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2026-09-18T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宁德时代明确硫化物全固态电池研发与中试推进节奏，目标于 2027 年实现小批量量产与装车验证，而面向大众市场的大规模商业化预计落在 2030 年前后。',
    evidenceQuote:
      'CATL has confirmed plans to initiate small-scale trial and pilot production of its sulfide-based all-solid-state batteries in 2027, ahead of mass-market commercialization closer to 2030.',
    evidenceTranslation:
      '宁德时代已确认计划在 2027 年启动硫化物全固态电池的小批量试产与量产验证，随后在 2030 年前后推进面向大众市场的大规模商业化。',
    reasoningPremise: '全固态电池在固-固界面阻抗与良率控制上仍处于成熟爬坡期，需先通过 2027 年小批量装车完成耐久性与成本闭环验证。',
  },
  {
    leaderName: 'Ray Dalio',
    sourceUrl: 'https://www.businessinsider.com/ray-dalio-bond-market-ai-tech-treasury-yields-2026-10',
    sourceTitle: 'Business Insider：达利欧预测 2027 年美国年度净发债规模将升至 4.4 万亿美元（2026 年 10 月）',
    platform: 'social',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2026-10-20T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '达利欧测算美国联邦年度净发债供给将由 2025 年的约 3.5 万亿美元攀升至 2027 年的约 4.4 万亿美元（尚未计入存量债务滚续），警告若全球需求不足将迫使债券价格走低、收益率走高。',
    evidenceQuote:
      'The way I would think about the 2027 challenge is that the supply of debt will likely rise from about $3.5 trillion annual net debt supply in 2025 to about $4.4 trillion in 2027, which is an incremental ~$0.5 trillion per year, not including debt rollovers.',
    evidenceTranslation:
      '我对 2027 年挑战的判断是，美国年度净债务供给很可能从 2025 年的约 3.5 万亿美元攀升至 2027 年的约 4.4 万亿美元——即每年净增约 5000 亿美元，且这还不包括存量债务的到期滚续。',
    reasoningPremise: '财政赤字刚性与高利率利息支出形成复利雪球，令美债供需失衡成为 2027 年全球大类资产的核心宏观约束。',
  },
];
