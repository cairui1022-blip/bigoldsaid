import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CoreValueItem } from './schema.ts';

export interface Wave7LeaderSeed {
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
}

/**
 * Wave 7 扩充档案（2026-12-07）：
 * 覆盖 4 大核心方向：
 * 1. 国内重磅领袖 2026 年 11–12 月最新公开讲话与路线披露（马化腾、雷军、王传福、张一鸣/字节大模型）
 * 2. 薄弱赛道深度补齐：医药与生命科学（辉瑞 CEO Albert Bourla）、核电与电网基建（Constellation CEO Joe Dominguez）、
 *    工业 AI 与制造（西门子 CEO 博乐仁 Roland Busch）
 * 3. 重点人物档案补厚与 2026–2027 短期可验证催化预测（1m / 6m / 9m / 12m）
 * 4. 补齐高关注度缺口领袖：李录、杨植麟、肯·格里芬、比尔·阿克曼、帕尔默·拉奇、阿维德·斯里尼瓦斯、亚历山大·王
 * 人物总数由 93 位扩展至 103 位，新增 32 条可溯源实证观点与预测。
 */
export const WAVE7_LEADERS: Wave7LeaderSeed[] = [
  {
    name: 'Albert Bourla',
    nameCn: '阿尔伯特·布尔拉',
    title: 'Chairman & CEO',
    company: 'Pfizer',
    category: '医药与生命科学',
    avatarInitials: 'AB',
    avatarTone: 'bg-blue-950 text-blue-100',
    xHandle: '@AlbertBourla',
    youtubeKeywords: ['Albert Bourla Pfizer AI drug discovery', 'Albert Bourla oncology GLP-1'],
    coreValues: [
      {
        title: '以肿瘤 ADC 与新一代减重管线跨越后疫情专利悬崖',
        detail: '将逾 40% 研发预算聚焦肿瘤学与 Seagen ADC 平台，并通过百亿美元级并购重返超长效 GLP-1/代谢赛道，重塑长期增长曲线。',
        frequency: '核心管线战略 · 2024–2026',
      },
      {
        title: '消费级创新药的直面患者爆发力',
        detail: '类比当年伟哥引爆自费市场，判断新一代高效减重药将打破传统医保覆盖限制，形成面向全球消费者的现象级医疗需求。',
        frequency: '商业化判断 · 2025–2026',
      },
      {
        title: '用 AI 全面重构新药发现、临床试验与运营效率',
        detail: '将 AI 工具深度嵌入分子筛选、临床试验入组与全球制造降本流程，在激烈生物医药竞争中放大研发回报率。',
        frequency: '研发与运营主线 · 2024–2026',
      },
    ],
  },
  {
    name: 'Joe Dominguez',
    nameCn: '乔·多明格斯',
    title: 'President & CEO',
    company: 'Constellation Energy',
    category: '能源与基础设施',
    avatarInitials: 'JD',
    avatarTone: 'bg-emerald-950 text-emerald-100',
    xHandle: null,
    youtubeKeywords: ['Joe Dominguez Constellation Energy nuclear AI', 'Joe Dominguez data center grid'],
    coreValues: [
      {
        title: '核电是支撑 AI 数据中心最可靠的零碳基荷电源',
        detail: '强调只有全天候 24/7 稳定出力的核能才能在不增加碳排放的前提下，同时满足超大规模算力集群与电网可靠性需求。',
        frequency: '核心能源主张 · 2023–2026',
      },
      {
        title: '存量核电增容与延寿优先于漫长新建周期',
        detail: '通过现有核电机组技术增容（Uprates）与重启退役机组，在无需十年新建周期和转嫁居民电价的情况下快速释放吉瓦级清洁电力。',
        frequency: '工程与资本策略 · 2024–2026',
      },
      {
        title: '理性甄别电网负载泡沫，挖掘存量闲置容量',
        detail: '指出电网运营商存在重复统计数据中心并网申请的问题，主张通过综合能源方案与需求响应盘活现有电网 6–7 年的潜在闲置容量。',
        frequency: '电网周期判断 · 2026 Q3',
      },
    ],
  },
  {
    name: 'Roland Busch',
    nameCn: '博乐仁',
    title: 'President & CEO',
    company: 'Siemens',
    category: '工业制造与物流',
    avatarInitials: 'RB',
    avatarTone: 'bg-teal-950 text-teal-100',
    xHandle: '@BuschRo',
    youtubeKeywords: ['Roland Busch Siemens Industrial AI NVIDIA', 'Roland Busch CES Siemens'],
    coreValues: [
      {
        title: '工业 AI 是制造业百年一遇的范式跃迁',
        detail: '将加速计算、生成式 AI 与深厚工业数据、自动化硬件融合，打造面向真实物理世界的工业 AI 操作系统。',
        frequency: '核心战略 · 2024–2026',
      },
      {
        title: '数字孪生打通物理世界与数字世界闭环',
        detail: '通过在虚拟空间进行高保真仿真、排产优化与预测性维护，大幅压缩新产品研发周期并提升工厂单位能耗产出。',
        frequency: '技术支柱 · 2021–2026',
      },
      {
        title: '工业级安全、可靠与确定性高于演示炫技',
        detail: '强调制造业与能源基础设施容错率极低，AI 在实体产业大规模落地的前提是可验证的安全性、稳定性与合规保障。',
        frequency: '工程原则 · 2024–2026',
      },
    ],
  },
  {
    name: 'Li Lu',
    nameCn: '李录',
    title: 'Founder & Chairman',
    company: 'Himalaya Capital',
    category: '金融投资与宏观',
    avatarInitials: 'LL',
    avatarTone: 'bg-stone-900 text-amber-100',
    xHandle: null,
    youtubeKeywords: ['李录 哥伦比亚大学 演讲 2026', 'Li Lu Himalaya Capital value investing'],
    coreValues: [
      {
        title: '价值投资底层公理与“三大复利”',
        detail: '恪守股权所有权、安全边际、市场先生与能力圈原则，强调长期致胜依赖知识复利、信任复利与智慧复利的叠加。',
        frequency: '终身投资哲学 · 1997–2026',
      },
      {
        title: '理性审视 AI 边界，坚守“人不能离开回路”红线',
        detail: '指出 AI 是在人类已有数据上建立相关性的强大工具，改变不了物理世界的能源、交通与制造规律，必须警惕高估值泡沫并划定安全红线。',
        frequency: '2026 哥大论坛核心判断',
      },
      {
        title: '在宏观承压周期中自下而上发掘全球竞争力龙头',
        detail: '认为中国经济当前核心压力在需求侧，但拥有全球工程制造优势与本土替代红利的优质企业仍会在周期底部呈现显著低估。',
        frequency: '跨市场配置逻辑 · 2024–2026',
      },
    ],
  },
  {
    name: 'Yang Zhilin',
    nameCn: '杨植麟',
    title: 'Founder & CEO',
    company: 'Moonshot AI (月之暗面)',
    category: 'AI与世界模型',
    avatarInitials: 'YZ',
    avatarTone: 'bg-violet-950 text-violet-100',
    xHandle: null,
    youtubeKeywords: ['杨植麟 月之暗面 Kimi K2 K3', 'Yang Zhilin Moonshot AI interview'],
    coreValues: [
      {
        title: '模型底层上限优先于短期流量投流',
        detail: '在激烈的大模型商业竞争中果断收缩盲目获客投入，将资源重新聚焦于基座模型架构、强化学习推理与原生 Agent 工具调用。',
        frequency: '战略主线 · 2025–2026',
      },
      {
        title: '以极致危机感与“攀登雪山”心态做长期技术攻坚',
        detail: '把探索通用人工智能视为不断解锁新海拔视野的攀登过程，保持对技术范式迭代的持续敬畏与紧迫感。',
        frequency: '创业底层心态 · 2024–2026',
      },
      {
        title: '用开源架构创新与极致稀疏效率打破算力约束',
        detail: '通过超稀疏 MoE、原生低比特量化与思考型开源模型路线（K2 Thinking / K3），在全球前沿基准上持续缩小与中国顶级实验室的代差。',
        frequency: '技术路线 · 2025–2026',
      },
    ],
  },
  {
    name: 'Ken Griffin',
    nameCn: '肯·格里芬',
    title: 'Founder & CEO',
    company: 'Citadel',
    category: '金融投资与宏观',
    avatarInitials: 'KG',
    avatarTone: 'bg-slate-900 text-slate-100',
    xHandle: null,
    youtubeKeywords: ['Ken Griffin Citadel AI bubble inflation Fed', 'Ken Griffin interview 2026'],
    coreValues: [
      {
        title: '以量化纪律与风险定价穿透资本市场狂热',
        detail: '区分长期技术革命与资本市场过度前置定价，敏锐捕捉 AI 资本开支与企业真实生产率兑现之间的阶段性剪刀差。',
        frequency: '核心投研纪律 · 2024–2026',
      },
      {
        title: '对通胀粘性与财政扩张保持高度警惕',
        detail: '认为能源地缘冲击与高财政赤字使通胀更难回落至央行目标，美联储随时面临政策冻结甚至重新收紧的风险。',
        frequency: '宏观政策判断 · 2025–2026',
      },
      {
        title: '精英人才密度与全球做市流动性效率',
        detail: '坚持以顶级数理工程人才、低延迟基础设施和严格止损风控在多资产周期中保持稳定超额收益。',
        frequency: '组织基因 · 1990–2026',
      },
    ],
  },
  {
    name: 'Bill Ackman',
    nameCn: '比尔·阿克曼',
    title: 'Founder & CEO',
    company: 'Pershing Square Capital Management',
    category: '金融投资与宏观',
    avatarInitials: 'BA',
    avatarTone: 'bg-neutral-900 text-amber-200',
    xHandle: '@BillAckman',
    youtubeKeywords: ['Bill Ackman macro Fed AI 2026', 'Bill Ackman Pershing Square interview'],
    coreValues: [
      {
        title: '高集中度押注高质量复利现金流企业',
        detail: '偏好商业模式简单可预测、具备强大护城河与定价权的少数优质上市公司，并辅以非对称宏观对冲工具保护组合下行。',
        frequency: '长期投资框架 · 2004–2026',
      },
      {
        title: 'AI 资本开支周期正在改写传统央行利率传导机制',
        detail: '认为算力与超智能投资具备极高长期预期回报，对利率上升不敏感，机械加息未必能压制 AI 投资反而可能抬升全社会融资成本。',
        frequency: '宏观新论点 · 2026',
      },
      {
        title: '紧盯市场微观结构、指数化与量化杠杆出清节点',
        detail: '指出被动指数基金持续吸收流通筹码后，高杠杆量化基金的去杠杆与回补行为正成为美股短期剧烈波动的核心边际定价力量。',
        frequency: '交易结构观察 · 2026',
      },
    ],
  },
  {
    name: 'Palmer Luckey',
    nameCn: '帕尔默·拉奇',
    title: 'Co-Founder',
    company: 'Anduril Industries',
    category: '具身智能与硬件',
    avatarInitials: 'PL',
    avatarTone: 'bg-zinc-800 text-emerald-200',
    xHandle: '@PalmerLuckey',
    youtubeKeywords: ['Palmer Luckey Anduril autonomous AI defense', 'Palmer Luckey interview 2026'],
    coreValues: [
      {
        title: '用软件定义的低成本自主硬件重塑国防与安全工业',
        detail: '打破传统军工“按成本加成、耗时十年”的低效模式，以商业科技迭代速度和自主智能系统批量交付边缘无人装备。',
        frequency: '创业核心纲领 · 2017–2026',
      },
      {
        title: '使用落后技术没有任何道德制高点',
        detail: '主张在关乎生死的高风险场景下，高精度自主识别与 AI 决策系统比无法区分目标的传统武器更具人道与威慑价值。',
        frequency: '技术伦理立场 · 2025–2026',
      },
      {
        title: '硬件量产能力是自主智能真正发挥威力的前提',
        detail: '强调软件算法必须与规模化制造工厂（Arsenal）结合，才能在大规模现实对抗与极端环境下维持持续供给。',
        frequency: '工业战略 · 2024–2026',
      },
    ],
  },
  {
    name: 'Aravind Srinivas',
    nameCn: '阿维德·斯里尼瓦斯',
    title: 'Co-Founder & CEO',
    company: 'Perplexity AI',
    category: 'AI与世界模型',
    avatarInitials: 'AS',
    avatarTone: 'bg-cyan-900 text-cyan-100',
    xHandle: '@AravSrinivas',
    youtubeKeywords: ['Aravind Srinivas Perplexity Comet browser', 'Aravind Srinivas Time Machine AI'],
    coreValues: [
      {
        title: '编排才是产品，底层模型只是工具',
        detail: '认为企业与消费者不需要绑定单一基础模型，而是需要能按任务动态路由、融合实时检索与多模型优势的智能编排层。',
        frequency: '核心产品哲学 · 2025–2026',
      },
      {
        title: '从“链接搜索”跃迁到“可溯源答案引擎与智能体浏览器”',
        detail: '通过实时引用检索与 Comet 等 AI 原生浏览器，把人类在网页上繁琐的调研、比价与跨站操作交给自主智能体端到端完成。',
        frequency: '产品演进主线 · 2024–2026',
      },
      {
        title: '用“互联网时光机”训练具备真实预测能力的未来智能体',
        detail: '通过按历史任意时间切片还原全网信息环境，让 AI 智能体在零未来数据泄漏的条件下反复训练趋势推演与前瞻判断力。',
        frequency: '2026 年底新战略',
      },
    ],
  },
  {
    name: 'Alexandr Wang',
    nameCn: '亚历山大·王',
    title: 'Chief AI Officer & Co-Founder',
    company: 'Meta Superintelligence Labs / Scale AI',
    category: 'AI与世界模型',
    avatarInitials: 'AW',
    avatarTone: 'bg-indigo-900 text-indigo-100',
    xHandle: '@alexandr_wang',
    youtubeKeywords: ['Alexandr Wang superintelligence Meta Scale AI', 'Alexandr Wang interview 2026'],
    coreValues: [
      {
        title: '高质量数据、后训练与评估体系是通向超智能的燃料',
        detail: '强调前沿模型的能力突破不仅依赖算力堆叠，更取决于高难度数理推理数据、精细强化学习后训练与真实能力评测基准。',
        frequency: '技术核心信念 · 2022–2026',
      },
      {
        title: '警惕完全无约束的递归自我改进，拒绝文明拱手让人',
        detail: '在 2026 年底公开警示超智能临近之际，反对“人类必然失控”的懒惰宿命论，主张在关键窗口期建立可掌控的对齐与安全护栏。',
        frequency: '2026 年 11 月重磅表态',
      },
      {
        title: '以顶级科学和数学难题突破作为 AI 智力跃迁的硬标尺',
        detail: '关注 AI 攻克猜想证明与前沿科学发现的实质进展，将其视为衡量人工智能是否跨越人类智力巅峰的决定性分水岭。',
        frequency: '前沿评估观 · 2025–2026',
      },
    ],
  },
];

export const WAVE7_SOURCES: CoverageSource[] = [
  // =========================================================================
  // 方向一：国内重磅人物 2026 年 11–12 月最新重磅表态（6 条）
  // =========================================================================
  {
    leaderName: 'Pony Ma',
    platform: 'news',
    sourceTitle: '经济观察报 — 腾讯 28 周年内部交流：马化腾谈轻资产转重资产与 AI 时代生死变革',
    sourceUrl: 'http://www.eeo.com.cn/2026/1112/1091268.shtml',
    publishedAt: '2026-11-12T08:00:00Z',
    sourcePublishedAt: '2026-11-12T08:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '马化腾在 2026 年 11 月腾讯 28 周年内部交流中罕见发出严厉警示：AI 时代正倒逼腾讯从传统轻资产互联网模式转向高密度算力与数据中心的重资产投入，这是一场主动适应 AI 新战场的“生死攸关”变革，绝非几年前被动式的降本增效。',
    evidenceQuote:
      '马化腾在腾讯 28 周年内部交流中指出，AI 时代倒逼腾讯从轻资产转向算力与数据中心重资产投入，这不是几年前被动的“降本增效”，而是主动适应 AI 新战场的生死攸关变革。',
    evidenceTranslation: null,
    reasoningPremise: '大模型基础设施与算力集群的资本开支门槛正在重塑大型科技平台的资产结构与盈利逻辑，唯有提前重构投入模式才能保住下个十年船票。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-12',
    },
  },
  {
    leaderName: 'Pony Ma',
    platform: 'news',
    sourceTitle: '经济观察报 — 马化腾提出腾讯“陆军守土 + 海军打 AI 原生新战役”与组织扁平化',
    sourceUrl: 'http://www.eeo.com.cn/2026/1112/1091268.shtml',
    publishedAt: '2026-11-12T08:30:00Z',
    sourcePublishedAt: '2026-11-12T08:30:00Z',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '马化腾在腾讯 28 周年内部讲话中明确组织资源重构方案：一半人力作为“陆军”守土有责，用 AI 为游戏与社交等核心现金牛业务提效；另一半人力作为“海军”开辟 AI Native 原生应用新战场，并要求打破山头主义、削减中间管理层，让小团队快节奏干大事。',
    evidenceQuote:
      '腾讯内部要重新分配资源：一半人像“陆军”守土有责，用 AI 为传统核心业务提效；另一半人像“海军”去打新战役，全面探索 AI Native 原生应用，并彻底打破山头主义、减少中间管理层。',
    evidenceTranslation: null,
    reasoningPremise: '大厂在技术代际切换期最大的风险是既有业务惯性与层级冗余，必须通过“双轨编队 + 扁平化小团队”同时守住基本盘并跑出原生爆品。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-12',
    },
  },
  {
    leaderName: 'Lei Jun',
    platform: 'interview',
    sourceTitle: '北京日报客户端 / 2026 APEC 工商领导人峰会 — 雷军：具身智能想象力将超越汽车产业',
    sourceUrl: 'https://xinwen.bjd.com.cn/content/s69ae15dfe4b0687a28924253.html',
    publishedAt: '2026-11-17T08:00:00Z',
    sourcePublishedAt: '2026-11-17T08:00:00Z',
    domainTag: '具身智能',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '雷军在 2026 年 APEC 工商领导人峰会及公开演讲中预判，具身智能机器人行业的产业规模与想象力将超越汽车产业，强调 2026 年是 L3/L4 自动驾驶与具身智能大模型元年，并透露小米自研具身智能机器人已进入工厂产线实习验证。',
    evidenceQuote:
      '雷军在 2026 年 APEC 工商领导人峰会上强调，具身智能机器人行业的想象力将超越汽车产业，并透露小米的具身智能机器人已在工厂内部实习。',
    evidenceTranslation: null,
    reasoningPremise: '智能汽车在多模态感知、车端算力、关节执行器与高精度制造上的技术复利，正成为具身智能机器人率先在工厂场景商业化的最佳跳板。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-17',
    },
  },
  {
    leaderName: 'Lei Jun',
    platform: 'interview',
    sourceTitle: '财新网 — 2026 APEC 工商领导人峰会：雷军坦言大模型行业普遍面临商业闭环焦虑',
    sourceUrl: 'https://companies.caixin.com/2026-11-17/102505868.html',
    publishedAt: '2026-11-17T09:00:00Z',
    sourcePublishedAt: '2026-11-17T09:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '雷军在 2026 年 11 月 APEC 峰会上直言，尽管 AI 大模型技术进步极快，但当前全行业从业者普遍感到焦虑——在巨额算力与研发投入背后，真正跑通可持续商业闭环、稳定赚到钱的公司依然寥寥无几。',
    evidenceQuote:
      '雷军在 2026 APEC 峰会上坦言，尽管 AI 大模型技术突飞猛进，但从业者普遍感到焦虑，因为高额投入下真正能实现商业闭环、挣到钱的公司依然很少。',
    evidenceTranslation: null,
    reasoningPremise: '当底层模型能力日趋同质化且推理算力高昂时，能否将大模型与高频硬件入口及垂直付费场景深度绑定，将决定 AI 企业的生死存亡。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-17',
    },
  },
  {
    leaderName: 'Wang Chuanfu',
    platform: 'news',
    sourceTitle: '中国经济网 — 王传福谈中国新能源汽车出海：反对“我赢你输”，坚持属地化建厂共赢',
    sourceUrl: 'http://www.ce.cn/xwzx/xwzx/yw/202612/t20261202_3317000.shtml',
    publishedAt: '2026-12-02T08:00:00Z',
    sourcePublishedAt: '2026-12-02T08:00:00Z',
    domainTag: '汽车与自动驾驶',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '王传福在 2026 年底欧洲行程与 APEC 峰会期间强调，中国新能源汽车全球化绝不能走“把车装船卖完就走、我赢你输”的老路，而应通过泰国、巴西、匈牙利塞格德等本地化工厂带动当地就业与供应链融合，实现长期可持续共赢。',
    evidenceQuote:
      '王传福表示，中国新能源汽车出海绝不是去“抢当地人的饭碗”，“我赢你输”走不远，必须通过海外本地化建厂与运营带动当地就业和中小供应商融入产业链，实现互利共赢。',
    evidenceTranslation: null,
    reasoningPremise: '在全球贸易保护与区域碳法规趋严的背景下，深度属地化产能和本地供应链嵌入是车企跨越关税壁垒、建立长期品牌信任的唯一路径。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-02',
    },
  },
  {
    leaderName: 'Zhang Yiming',
    platform: 'news',
    sourceTitle: '钛媒体 — 字节大模型核心路线披露：高层明确坚持“不蒸馏”，锚定 2029–2030 追平全球最前沿',
    sourceUrl: 'https://www.tmtpost.com/8231608.html',
    publishedAt: '2026-12-04T08:00:00Z',
    sourcePublishedAt: '2026-12-04T08:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '2026 年 12 月初媒体披露，包括张一鸣在内的字节跳动最高层在大模型路线内部会议上明确拍板：坚决禁止通过“蒸馏”抄近路快速刷高评测分数，宁愿牺牲短期跑分与收益也要打牢自主底层方法论，并将真正追平全球最前沿水平的目标锚定在 2029–2030 年。',
    evidenceQuote:
      '字节高层（包括张一鸣在内）在内部会议明确要求坚决不通过“蒸馏”快速刷高模型评分，认为蒸馏会切断团队对底层方法论的完整理解与原创能力，愿意为 2029–2030 年追平全球最前沿的长期目标牺牲短期收益。',
    evidenceTranslation: null,
    reasoningPremise: '依赖外部教师模型蒸馏虽能快速拉升榜单分数，但会锁死天花板；只有坚持第一性原理自主探索预训练与后训练范式，才可能实现真正的代际超越。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-04',
    },
  },

  // =========================================================================
  // 方向二：薄弱赛道深度补齐（医药生命科学、核电电网、工业 AI 与制造，7 条）
  // =========================================================================
  {
    leaderName: 'Albert Bourla',
    platform: 'interview',
    sourceTitle: 'Fox Business & FirstWord Pharma — Pfizer CEO Albert Bourla Vows to Compete Big in Obesity / GLP-1 Like Viagra',
    sourceUrl: 'https://www.foxbusiness.com/media/pfizer-ceo-vows-company-formidable-competitor-booming-weight-loss-market-after-10b-buy',
    publishedAt: '2026-11-03T15:00:00Z',
    sourcePublishedAt: '2026-11-03T15:00:00Z',
    domainTag: '医药与生命科学',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '在豪掷约 100 亿美元收购 Metsera 重返减重赛道后，辉瑞 CEO 阿尔伯特·布尔拉放出豪言“辉瑞一旦入场就会做大”，将 GLP-1 减重药的消费级自费爆发潜力类比当年的伟哥（Viagra），剑指 2028 年前后商业化里程碑。',
    evidenceQuote:
      'Pfizer, when it plays, plays big, and we will, as we did in COVID, as with Lipitor, as with Viagra, with all the medicines that we have invented and brought to the market, we will do the same with obesity.',
    evidenceTranslation:
      '辉瑞一旦入场就会全力做大；正如我们在新冠疫苗、立普妥和伟哥等所有我们发明并推向市场的药物上所做的那样，我们在肥胖治疗领域也将做到同样的高度。',
    reasoningPremise: '超长效 GLP-1 与口服/联合代谢管线正从单纯医保报销市场演变为庞大的全球消费者自费医疗市场，规模化制造与商业渠道优势将重新成为巨头核心壁垒。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-03',
    },
  },
  {
    leaderName: 'Albert Bourla',
    platform: 'filing',
    sourceTitle: 'Fortune — Pfizer Q3 2026 Earnings: Over 40% R&D Committed to Oncology ADCs & AI Clinical Acceleration',
    sourceUrl: 'https://fortune.com/company/pfizer/earnings/q3-2026/',
    publishedAt: '2026-11-03T14:00:00Z',
    sourcePublishedAt: '2026-11-03T14:00:00Z',
    domainTag: '医药与生命科学',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '布尔拉在辉瑞 2026 年三季报更新中重申，公司已将逾 40% 年度研发支出集中投入肿瘤学与 ADC 抗体偶联药物管线以对冲专利悬崖，同时通过 AI 重塑药物发现、临床开发效率与数十亿美元级成本优化。',
    evidenceQuote:
      'Pfizer has committed more than 40% of its annual R&D spending to oncology and antibody-drug conjugates while leveraging AI-driven drug discovery and operational efficiencies to offset patent expirations.',
    evidenceTranslation:
      '辉瑞已将超过 40% 的年度研发支出投入肿瘤学和抗体偶联药物（ADC），同时借助 AI 驱动的新药研发与运营提效来对冲专利到期压力。',
    reasoningPremise: '跨国药企在后疫情与专利悬崖叠加期，必须以精准肿瘤 ADC 平台和 AI 研发提效同步提升管线成功率与资本回报。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-03',
    },
  },
  {
    leaderName: 'Joe Dominguez',
    platform: 'filing',
    sourceTitle: 'Benzinga / Constellation Energy Q3 2026 Earnings — Joe Dominguez on Grid Overestimation & Stranded Power Capacity',
    sourceUrl: 'https://www.benzinga.com/trading-ideas/long-ideas/26/11/63105259/ai-data-center-untapped-power',
    publishedAt: '2026-11-06T15:00:00Z',
    sourcePublishedAt: '2026-11-06T15:00:00Z',
    domainTag: '电力与电网',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2032,
    summary: 'Constellation Energy CEO 乔·多明格斯在 2026 年三季报电话会上打破“美国电网立刻耗尽”的恐慌叙事，指出公用事业与电网运营商严重高估了真实落地的数据中心数量，美国现有电网仍潜藏约 6 至 7 年体量的闲置与待盘活容量。',
    evidenceQuote:
      "Utilities and grid operators did not do a good job estimating the real number of data centers, and that resulted in a massive overestimation. We could have probably another six or seven years' worth of stranded capacity.",
    evidenceTranslation:
      '公用事业公司和电网运营商未能准确估算真实落地的数据中心数量，导致了严重的高估。我们现有的电网中可能还有相当于六到七年体量的存量闲置容量可以挖掘。',
    reasoningPremise: '开发商在多个区域重复提交并网排队申请造成表观电力需求虚高，灵活调度与需求响应可为新建发电与输电工程赢得数年缓冲窗口。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-06',
    },
  },
  {
    leaderName: 'Joe Dominguez',
    platform: 'filing',
    sourceTitle: '24/7 Wall St. — Joe Dominguez on Nuclear Uprates Delivering a Full Plant of Clean AI Power Without a 10-Year Build',
    sourceUrl: 'https://247wallst.com/cards/dominguez-is-putting-contracted-megawatts-behind-the-ai-powe-ceg-quote-01m702r6egr1t1w7t9dt66m3e7',
    publishedAt: '2026-11-06T15:30:00Z',
    sourcePublishedAt: '2026-11-06T15:30:00Z',
    domainTag: '电力与电网',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '多明格斯强调，通过对存量核电机组进行技术增容（Uprates），Constellation 能够在不耗费十年新建工期、且不向普通居民转嫁一分钱电费成本的情况下，向超大规模云巨头交付相当于一整座大型核电站的新增零碳基荷电力。',
    evidenceQuote:
      "The new megawatts, which are the equivalent of a new large-scale nuclear plant, are coming online with no costs being borne by existing customers.",
    evidenceTranslation:
      '这些新增的兆瓦级电力相当于一整座全新的大型核电站，而且它们并网投运的过程不会让现有电力用户承担任何额外成本。',
    reasoningPremise: '存量核电站增容具备审批快、单位投资低、零碳稳定等综合优势，是 2027–2030 年间 AI 超大算力集群最现实的清洁基荷电力增量来源。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-06',
    },
  },
  {
    leaderName: 'Joe Dominguez',
    platform: 'filing',
    sourceTitle: 'MLQ.ai — Constellation Energy CEO on Pairing Nuclear Baseload With Batteries & Demand Response for AI',
    sourceUrl: 'https://mlq.ai/earnings/highlight/CEG-constellations-focus-on-clean-energy-an-9ab6fa/',
    publishedAt: '2026-09-18T14:00:00Z',
    sourcePublishedAt: '2026-09-18T14:00:00Z',
    domainTag: '能源',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '多明格斯表示，将稳定清洁的核电基荷与储能电池、需求响应、机组升级及燃气调峰打包组合，正是科技巨头当下即可签约落地的 AI 算力能源方案，证明私人资本能够同步驱动数字经济增长与电网加固。',
    evidenceQuote:
      "Constellation can structure deals now to power America's growth in AI with our firm and clean nuclear power... pairing our nuclear power with Constellation's ability to bring incremental capacity through batteries, demand response, upgrades and gas-fired generation gives customers the clean firm power they want.",
    evidenceTranslation:
      'Constellation 现在就可以用稳定清洁的核电构建合作方案，为美国 AI 增长供电……将核电与我们通过电池储能、需求响应、设备升级和燃气发电提供的增量容量相结合，能够为客户提供他们真正需要的清洁稳定电力。',
    reasoningPremise: '单一可再生能源的间歇性难以满足 AI 训练集群 99.99% 可用性要求，“核电基荷 + 灵活调节资源”成为数据中心能源签约标准范式。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-09-18',
    },
  },
  {
    leaderName: 'Roland Busch',
    platform: 'news',
    sourceTitle: 'Siemens Official Press Release — Siemens and NVIDIA Are Advancing Industrial AI',
    sourceUrl: 'https://press.siemens.com/global/en/pressrelease/siemens-and-nvidia-are-advancing-industrial-ai',
    publishedAt: '2026-01-06T16:00:00Z',
    sourcePublishedAt: '2026-01-06T16:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '西门子 CEO 博乐仁在 CES 携手英伟达发布工业 AI 深化合作时断言，“工业 AI 给制造业客户带来了百年一遇的机遇”，双方正联合构建融合加速计算、工业硬件软件与领域数据的“工业 AI 操作系统”。',
    evidenceQuote:
      'Industrial AI gives our customers a once-in-a-century opportunity to do what was never possible before. Together with NVIDIA, we are building the Industrial AI Operating System, combining their accelerated computing and AI platforms with our leading hardware, software, industrial AI and data. This will help customers make products smarter, factories more productive and infrastructure more efficient – with the safety, security and reliability industry demands.',
    evidenceTranslation:
      '工业 AI 为我们的客户带来了百年一遇的机遇，使过去从未可能的事情成为现实。我们正与英伟达携手打造“工业 AI 操作系统”，将他们的加速计算与 AI 平台同我们领先的硬件、软件、工业 AI 和数据结合起来，在满足工业级安全、防护与可靠性要求的前提下，让产品更智能、工厂更高效、基础设施更节能。',
    reasoningPremise: '生成式 AI 与物理仿真计算下沉到工业自动化与 PLC 控制层后，将把制造业从局部数字化推进到端到端自主优化的新阶段。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-01-06',
    },
  },
  {
    leaderName: 'Roland Busch',
    platform: 'interview',
    sourceTitle: 'Engineering.com — Siemens CEO Roland Busch on Redefining How the Physical World Is Designed, Built & Operated',
    sourceUrl: 'https://www.engineering.com/is-manufacturing-ready-for-nvidia-and-siemens-ai-operating-system/',
    publishedAt: '2026-01-09T14:00:00Z',
    sourcePublishedAt: '2026-01-09T14:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '博乐仁强调，工业 AI 操作系统的真正价值不在于云端聊天对话，而在于从根本上重新定义物理世界的设计、建造与运行方式，让 AI 在实体工厂与关键基础设施中产生规模化的真实生产力影响。',
    evidenceQuote:
      'Together, we are building the Industrial AI operating system—redefining how the physical world is designed, built, and operated—to scale AI and make a real-world impact.',
    evidenceTranslation:
      '我们正携手打造工业 AI 操作系统——重新定义物理世界的设计、建造与运行方式——从而规模化落地 AI，并在现实世界中产生真正的影响。',
    reasoningPremise: '物理世界数字孪生与实时传感器闭环使 AI 得以直接介入研发仿真、工艺参数调优与电网调度，释放远超消费互联网的经济产值。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-01-09',
    },
  },

  // =========================================================================
  // 方向三：档案补厚与 2026–2027 短期可验证催化预测（6 条）
  // =========================================================================
  {
    leaderName: 'Alex Karp',
    platform: 'filing',
    sourceTitle: 'Palantir Q3 2026 Letter to Shareholders — Alex Karp on 96% Revenue Surge & Condensed AI Sales Cycles',
    sourceUrl: 'https://www.palantir.com/q3-2026-letter/en/',
    publishedAt: '2026-11-02T21:00:00Z',
    sourcePublishedAt: '2026-11-02T21:00:00Z',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    summary: '卡普在 Palantir 2026 年三季报股东信中披露单季营收同比暴增 96% 至 23 亿美元、美国商业业务环比大涨 29%，指出美国企业对主权 AI 软件的需求极度饥渴，过去需要数月甚至数年的企业软件采购周期已压缩至数天或数周。',
    evidenceQuote:
      'Our company generated $2.3 billion in revenue in the third quarter of the year, representing an absolutely striking 96% growth rate over the same period the year before... The demand for our sovereign AI solutions that we began building long before the language models arrived has been absolutely ravenous and remains far from sated in the United States. What may have taken months and years—a slow, coy, and theatrical dance towards a contract—can now take days and weeks.',
    evidenceTranslation:
      '我们公司在今年第三季度实现了 23 亿美元营收，同比增速高达惊人的 96%……市场对我们早在语言模型问世之前就开始构建的主权 AI 解决方案需求极度饥渴，在美国远未饱和。过去可能需要数月乃至数年漫长试探才能签下的合同，如今只需数天或数周即可达成。',
    reasoningPremise: '当企业 AI 部署从概念验证转入生死攸关的竞争力军备竞赛，能直接交付生产率指标的现成软件平台正打破传统 B2B 漫长决策周期。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-02',
    },
  },
  {
    leaderName: 'Bill Ackman',
    platform: 'x',
    sourceTitle: 'TIKR — Bill Ackman Sees a Year-End 2026 "Bull Run" Even After a Fed Rate Hike',
    sourceUrl: 'https://www.tikr.com/blog/bill-ackman-sees-a-bull-run-to-end-2026-even-after-a-fed-hike-heres-what-has-to-go-right',
    publishedAt: '2026-11-24T15:00:00Z',
    sourcePublishedAt: '2026-11-24T15:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    summary: '比尔·阿克曼于 2026 年 11 月下旬在 X 公开预测美股将在 2026 年底迎来一波“牛市冲刺（bull run）”：即便美联储小幅加息 25 个基点，只要释放紧缩尾声信号，基本面稳健叠加前期大幅去杠杆的对冲基金回补仓位将推动市场反弹。',
    evidenceQuote:
      'I think we are positioned for a bull run as we finish 2026.',
    evidenceTranslation:
      '我认为随着 2026 年步入尾声，市场已经具备迎来一波牛市上涨的条件。',
    reasoningPremise: '企业盈利强劲、估值回调以及量化与多策略对冲基金仓位降至低位，在政策不确定性落地后极易触发资金回补行情。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-24',
    },
  },
  {
    leaderName: 'Bill Ackman',
    platform: 'x',
    sourceTitle: 'Business Insider — Bill Ackman Argues AI Era Breaks Traditional Fed Rate-Hike Playbooks',
    sourceUrl: 'https://www.businessinsider.com/bill-ackman-ai-fed-rate-hikes-inflation-economy-kevin-warsh-2026-9',
    publishedAt: '2026-09-28T15:00:00Z',
    sourcePublishedAt: '2026-09-28T15:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    summary: '阿克曼在 2026 年 9 月底警告美联储继续加息可能酿成重大政策失误：AI 时代打破了传统央行剧本——算力、能源与超智能投资具备极高预期回报，不会因利率抬升而降温，机械加息反而会把更高利息成本嵌入实体经济、适得其反地推升通胀。',
    evidenceQuote:
      'Bill Ackman argued that the AI era breaks traditional central bank playbooks because demand for compute, energy, and superintelligence carries extraordinary expected ROI, meaning higher interest rates fail to cool corporate AI investment while paradoxically embedding higher debt costs into inflation.',
    evidenceTranslation:
      '比尔·阿克曼认为，AI 时代打破了传统的央行操作剧本：对算力、能源和超智能的需求拥有极高的预期投资回报率，这意味着提高利率无法给企业 AI 投资降温，反而会适得其反地把更高的债务利息成本嵌入通胀之中。',
    reasoningPremise: '传统货币紧缩依赖压低资本敏感型周期行业需求，但战略性 AI 基础设施投资由巨头充沛现金流和生存竞争驱动，利率弹性极低。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-09-28',
    },
  },
  {
    leaderName: 'Ken Griffin',
    platform: 'interview',
    sourceTitle: 'Citadel Securities Future of Global Markets Conference — Ken Griffin: "Almost Certainly in the Middle of an AI Bubble"',
    sourceUrl: 'https://finance.biggo.com/news/85e8a519-f236-4d4e-95a8-566e7e861c2c',
    publishedAt: '2026-10-15T16:00:00Z',
    sourcePublishedAt: '2026-10-15T16:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '城堡投资创始人肯·格里芬在 2026 年 10 月 Citadel Securities 全球市场未来大会上直言，投资者“几乎肯定正身处一场 AI 泡沫之中”，指出企业巨额 AI 基建开支与真实营收、生产率兑现之间存在显著落差，但泡沫出清后仍会留下改变世界的创新。',
    evidenceQuote:
      'Investors are almost certainly in the middle of an AI bubble.',
    evidenceTranslation:
      '投资者几乎肯定正身处一场 AI 泡沫之中。',
    reasoningPremise: '历史上重大通用技术浪潮往往伴随资本过度拥挤和远期盈利透支，市场最终会通过估值再定价甄别出少数真正能将算力转化为现金流的赢家。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-10-15',
    },
  },
  {
    leaderName: 'Ken Griffin',
    platform: 'interview',
    sourceTitle: 'Motley Fool / Milken Institute Global Conference 2026 — Ken Griffin Warns of Sticky Inflation & Fed Rate-Hike Risk',
    sourceUrl: 'https://www.fool.com/investing/2026/05/07/citadel-ken-griffin-quiet-part-out-loud-inflation/',
    publishedAt: '2026-05-07T15:00:00Z',
    sourcePublishedAt: '2026-05-07T15:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    summary: '格里芬在 2026 年 5 月米尔肯研究院全球大会警告，面对高于目标的粘性通胀以及能源与地缘价格冲击，美联储可能被迫按兵不动甚至重新评估降息预期，直言“只要通胀高于目标，加息风险就始终存在”。',
    evidenceQuote:
      "There's always a risk of rate hikes when inflation has gone above target.",
    evidenceTranslation:
      '当通胀持续高于政策目标时，重新加息的风险就始终存在。',
    reasoningPremise: '财政赤字扩张叠加地缘供应链扰动使通胀中枢上移，市场对央行无条件转向宽松的定价过于乐观。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-05-07',
    },
  },
  {
    leaderName: 'Larry Culp',
    platform: 'interview',
    sourceTitle: 'The Air Current — GE Aerospace CEO Larry Culp on Acquiring Consolidated Precision Products for Long-Term Supply Chain',
    sourceUrl: 'https://theaircurrent.com/industry-strategy/ge-larry-culp-cpp-castings-interview/',
    publishedAt: '2026-09-22T14:00:00Z',
    sourcePublishedAt: '2026-09-22T14:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '在 GE Aerospace 斥巨资收购核心精密铸造供应商 Consolidated Precision Products（CPP）后，拉里·卡尔普接受《The Air Current》专访强调，这笔垂直整合交易“毫无疑问远不止是为了解决短期供应瓶颈”，而是锁定未来多年航空发动机核心产能的关键布局。',
    evidenceQuote:
      "There's no question, this is more than just addressing a bottleneck in the near-term.",
    evidenceTranslation:
      '毫无疑问，这远不只是为了解决眼前的短期瓶颈。',
    reasoningPremise: '航空发动机高温合金精密铸件属于高度稀缺的上游瓶颈环节，通过股权并购与精益改造实现垂直掌控能从根源上提升交付确定性。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-09-22',
    },
  },

  // =========================================================================
  // 方向四：新增高关注度人物核心观点与预测（13 条）
  // =========================================================================
  {
    leaderName: 'Li Lu',
    platform: 'interview',
    sourceTitle: '虎嗅 / 第 36 届哥伦比亚大学商学院格雷厄姆与多德年度论坛 — 李录谈 AI 边界与“人不能离开回路”红线',
    sourceUrl: 'https://www.huxiu.com/article/4898037.html',
    publishedAt: '2026-10-05T16:00:00Z',
    sourcePublishedAt: '2026-10-05T16:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '李录于 2026 年 10 月重返哥伦比亚大学商学院发表主题演讲指出，AI 本质上是在人类已有数据上建立相关性的机器，短期内改变不了能源、交通与制造等物理世界根基，它既极其有用又极其危险，人类社会必须划定“人不能离开回路”的安全红线。',
    evidenceQuote:
      'AI 是在人类生成数据上建立相关性的机器，仍在人类数据范围之内，改变不了能源、交通和制造。它极其有用也极其危险，必须划红线：人不能离开回路。',
    evidenceTranslation: null,
    reasoningPremise: '历史上颠覆性技术革命的成功并不等同于二级市场投资人普遍赚到超额利润，物理世界电力与供应链约束以及安全伦理红线将决定 AI 商业化的真实边界。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-10-05',
    },
  },
  {
    leaderName: 'Li Lu',
    platform: 'interview',
    sourceTitle: '观察者网 / 第 36 届哥大格雷厄姆与多德论坛 — 李录谈中国经济需求侧压力与全球竞争力制造龙头',
    sourceUrl: 'https://user.guancha.cn/main/content?id=1756773',
    publishedAt: '2026-10-05T16:30:00Z',
    sourcePublishedAt: '2026-10-05T16:30:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '李录在 2026 年哥大论坛剖析中国宏观与资本市场：当前主要承压点在于需求侧与居民资产负债表修复，单纯扩大供给无法自动触发复苏；但外部限制与本土替代反而为具备全球竞争力的中国制造与出口产业链龙头创造了被显著低估的长期机会。',
    evidenceQuote:
      '李录在哥伦比亚大学商学院演讲中指出，中国经济当前主要压力在需求侧，单纯依靠扩大供给无法自动复苏；但宏观承压不代表所有企业失去价值，具备全球竞争力的中国制造与本土替代龙头在特定阶段存在明显低估。',
    evidenceTranslation: null,
    reasoningPremise: '宏观周期低谷往往产生“市场先生”的过度悲观定价，真正拥有成本、工程与全球市场份额优势的企业会在出清后进一步扩大护城河。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-10-05',
    },
  },
  {
    leaderName: 'Li Lu',
    platform: 'interview',
    sourceTitle: '观察者网 / 第 36 届哥大格雷厄姆与多德论坛 — 李录重申价值投资底色与“三大复利”',
    sourceUrl: 'https://user.guancha.cn/main/content?id=1756773',
    publishedAt: '2026-10-05T17:00:00Z',
    sourcePublishedAt: '2026-10-05T17:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '李录在哥大演讲中系统重申价值投资核心框架——股票是企业部分所有权、财富本质是全球购买力份额，并强调人生与长期投资制胜的关键在于持续积累“知识复利、信任复利与智慧复利”。',
    evidenceQuote:
      '李录重申股票是企业所有权、安全边际与能力圈等价值投资底层原则，并强调人生与商业中最核心的力量来自“三大复利”：知识复利、信任复利与智慧复利。',
    evidenceTranslation: null,
    reasoningPremise: '跨越数十年经济周期的财富增长不仅取决于资本收益率，更取决于认知迭代、长期可信赖的合作网络和从错误中修正决策的智慧沉淀。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-10-05',
    },
  },
  {
    leaderName: 'Yang Zhilin',
    platform: 'interview',
    sourceTitle: '36氪 — 杨植麟谈大模型生存危机感与月之暗面回归底层技术路线',
    sourceUrl: 'https://m.36kr.com/p/3935046052052096',
    publishedAt: '2026-07-20T08:00:00Z',
    sourcePublishedAt: '2026-07-20T08:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '面对大模型行业白热化竞争与高额投流消耗战，月之暗面创始人杨植麟坦言“有时每天起床都感觉公司好像要挂了”，正是这种强烈的生存危机感促使团队果断收缩盲目投放、回归基座模型架构与原生 Agent 能力攻坚。',
    evidenceQuote:
      '有时每天起床都感觉公司好像要挂了。',
    evidenceTranslation: null,
    reasoningPremise: '在底层技术范式每半年剧变一次的 AI 赛道，唯有保持高度危机感、及时止损非核心消耗并死磕模型智能上限，创业公司才能在大厂围剿中存活。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-07-20',
    },
  },
  {
    leaderName: 'Yang Zhilin',
    platform: 'news',
    sourceTitle: '观察者网 — Kimi K2 Thinking 发布：杨植麟坚持 Scaling Law 与强化学习驱动深度智能体',
    sourceUrl: 'https://www.guancha.cn/economy/2025_11_11_796622.shtml',
    publishedAt: '2025-11-11T08:00:00Z',
    sourcePublishedAt: '2025-11-11T08:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '伴随月之暗面推出开源思考模型 Kimi K2 Thinking（并在 2026 年继续推进 K3 开源迭代），杨植麟明确技术路径：将 Scaling Law 与大规模强化学习深度结合，重点突破复杂工具调用与自主智能体（Agent）能力，以高效率开源架构对标全球顶尖模型。',
    evidenceQuote:
      '月之暗面坚持 Scaling Law 与强化学习结合，重点发力思考型智能体（Agent）与工具调用能力，通过开源与高效量化架构推动国产大模型逼近全球前沿。',
    evidenceTranslation: null,
    reasoningPremise: '推理时计算扩展（Test-time Scaling）与强化学习工具使用正成为预训练之后的第二条核心能力增长曲线。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-11',
    },
  },
  {
    leaderName: 'Palmer Luckey',
    platform: 'interview',
    sourceTitle: 'Business Insider / Fox News Sunday — Anduril Co-Founder Palmer Luckey on AI Ethics in Defense',
    sourceUrl: 'https://www.businessinsider.com/anduril-palmer-luckey-ai-war-conflict-defense-tech-startups-military-2025-12',
    publishedAt: '2025-12-14T16:00:00Z',
    sourcePublishedAt: '2025-12-14T16:00:00Z',
    domainTag: '具身智能',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: 'Anduril 联合创始人帕尔默·拉奇在 Fox News 专访中强硬回应国防 AI 争议：在关乎生死的决策领域，不应用最先进技术是极不负责的，“使用落后技术没有任何道德制高点，即便这能让你宣称从未让机器人参与决策”。',
    evidenceQuote:
      "When it comes to life and death decision-making, I think that it is too morally fraught an area, it is too critical of an area, to not apply the best technology available to you, regardless of what it is... So, to me, there's no moral high ground in using inferior technology, even if it allows you to say things like, 'We never let a robot decide who lives and who dies.'",
    evidenceTranslation:
      '在涉及生死的决策领域，我认为这件事在道德上太过重大、太过关键，绝不能不应用手头最好的技术，无论那是什么技术……因此在我看来，使用落后技术没有任何道德制高点，即便它能让你说“我们从不让机器人决定谁生谁死”。',
    reasoningPremise: '更高精度的传感器融合与边缘自主识别能够减少人为误判和平民附带伤亡，技术代差在现代高强度冲突中直接决定威慑力与生存率。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2025-12-14',
    },
  },
  {
    leaderName: 'Palmer Luckey',
    platform: 'interview',
    sourceTitle: 'Walter Isaacson Interview (Nov 2026) — Palmer Luckey on Precision Autonomous Systems vs. Indiscriminate Weapons',
    sourceUrl: 'https://finance.biggo.com/news/d83ce168fd3b4be7',
    publishedAt: '2026-11-12T15:00:00Z',
    sourcePublishedAt: '2026-11-12T15:00:00Z',
    domainTag: '具身智能',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '拉奇在 2026 年 11 月与传记作家沃尔特·艾萨克森的对谈中进一步论证，具备高精度视觉识别的自主系统能够准确区分装甲目标与校车；一刀切禁止自主武器反而会迫使各国军队倒退回完全无法精准识别目标的传统无差别武器。',
    evidenceQuote:
      'Palmer Luckey argued that autonomous weapons can distinguish a military tank from a school bus, and banning them would push militaries back toward traditional weapons that cannot discriminate at all.',
    evidenceTranslation:
      '帕尔默·拉奇论证称，自主武器系统能够分辨军用坦克与校车，而禁止它们反而会把军队推回到完全无法精准甄别目标的传统武器上。',
    reasoningPremise: '边缘视觉计算与低成本自主硬件的普及已不可逆转，各国国防体系正在向“软件定义 + 精准识别”的无人化架构全面迁移。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-11-12',
    },
  },
  {
    leaderName: 'Aravind Srinivas',
    platform: 'x',
    sourceTitle: 'Times of India — Perplexity CEO Aravind Srinivas Launches "Time Machine" API to Train Forecasting AI Agents',
    sourceUrl: 'https://timesofindia.indiatimes.com/technology/tech-news/perplexity-ceo-aravind-srinivas-says-ai-can-predict-the-future-with-its-new-time-machine/articleshow/136183079.cms',
    publishedAt: '2026-11-18T14:00:00Z',
    sourcePublishedAt: '2026-11-18T14:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Perplexity CEO 阿维德·斯里尼瓦斯于 2026 年 11 月发布“互联网时光机（Perplexity Time Machine）”API，称该系统可按任意指定历史日期精确还原当时的全网网页，用于后训练真正擅长预测未来的 AI 智能体。',
    evidenceQuote:
      "We're building a time machine for the internet. Perplexity Time Machine shows a model the web exactly as it was on any date you pick. This allows you to post-train agents that can be good at predicting the future.",
    evidenceTranslation:
      '我们正在为互联网打造一台时光机。Perplexity Time Machine 可以向模型完整呈现你指定的任意日期当天的真实互联网，这让你能够后训练出真正擅长预测未来的智能体。',
    reasoningPremise: '消除“未来信息泄漏”的历史时间切片检索环境，使强化学习智能体得以在真实金融、科技与地缘历史事件上批量训练前瞻推演能力。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-18',
    },
  },
  {
    leaderName: 'Aravind Srinivas',
    platform: 'interview',
    sourceTitle: 'AI Magazine / Fortune — Perplexity Hits $750M Run Rate: "The Orchestration Is the Product. The Model Is a Tool."',
    sourceUrl: 'https://aimagazine.com/news/perplexity-ai-answer-engine-tops-us-750m-run-rate',
    publishedAt: '2026-06-10T14:00:00Z',
    sourcePublishedAt: '2026-06-10T14:00:00Z',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '在 Perplexity 年化营收突破 7.5 亿美元之际，斯里尼瓦斯阐述其多模型企业架构核心哲学：就像组建团队不会找技能完全同质化的人一样，AI 工作流应当融合不同模型的专长——“编排才是产品，模型只是工具”。',
    evidenceQuote:
      "When you build a team, you don't build a homogenous group where everyone has the same skills. You build a team with diverse strengths. We're applying that same logic to AI workflows. The orchestration is the product. The model is a tool.",
    evidenceTranslation:
      '组建团队时，你不会打造一群技能完全相同的人，而是会组建一支各有所长的团队。我们正在把同样的逻辑应用到 AI 工作流中：编排才是产品，模型只是工具。',
    reasoningPremise: '随着多家前沿大模型在不同细分任务上各具性价比优势，掌握实时检索上下文与多模型动态路由的应用层将沉淀更持久的用户黏性。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-06-10',
    },
  },
  {
    leaderName: 'Alexandr Wang',
    platform: 'x',
    sourceTitle: 'Anadolu Agency — Meta AI Chief Alexandr Wang: "Superintelligence Is Arriving" & Next Year Will Be Critical',
    sourceUrl: 'https://www.aa.com.tr/en/science-technology/meta-ai-chief-says-superintelligence-is-coming-warns-next-year-will-be-critical/4134281',
    publishedAt: '2026-11-26T14:00:00Z',
    sourcePublishedAt: '2026-11-26T14:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: 'Scale AI 创始人、现任 Meta 首席 AI 官亚历山大·王于 2026 年 11 月底发表重磅长文《超智能正在到来》，直言“超智能正在到来，未来一年人类的选择与行动将对我们最终生活在怎样的未来世界产生深远影响”。',
    evidenceQuote:
      'Superintelligence is arriving. How humanity acts over the next year will have great consequence on what future world we live in.',
    evidenceTranslation:
      '超智能正在到来。人类在未来一年如何行动，将对我们未来生活在怎样的世界产生深远影响。',
    reasoningPremise: '前沿 AI 系统在自主科研、代码工程与高难数学推理上的指数级突破，使原本被视为数十年后的治理与安全议题提前压缩至未来 12 个月窗口期。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-26',
    },
  },
  {
    leaderName: 'Alexandr Wang',
    platform: 'x',
    sourceTitle: 'Anadolu Agency — Alexandr Wang Warns Against Unconstrained Recursive Self-Improvement',
    sourceUrl: 'https://www.aa.com.tr/en/science-technology/meta-ai-chief-says-superintelligence-is-coming-warns-next-year-will-be-critical/4134281',
    publishedAt: '2026-11-26T14:30:00Z',
    sourcePublishedAt: '2026-11-26T14:30:00Z',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '亚历山大·王在同篇长文中猛烈批评 AI 圈内“超智能失控不可避免”的懒惰宿命论，明确警告“很难想象人类能够对完全不受约束的递归自我改进保持控制”，呼吁社会拒绝将人类文明拱手移交给机器。',
    evidenceQuote:
      'It is hard to imagine a world where humanity can maintain control over fully unconstrained recursive self-improvement.',
    evidenceTranslation:
      '很难想象在怎样的世界里，人类能够对完全不受约束的递归自我改进保持控制。',
    reasoningPremise: '当 AI 具备自主设计下一代更强架构与训练算法的能力时，必须在递归加速失控前建立可审计的边界控制与人类主权约束。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-26',
    },
  },
  {
    leaderName: 'Alexandr Wang',
    platform: 'x',
    sourceTitle: 'Hindustan Times — Meta AI Chief Alexandr Wang on AI Mathematical Proofs Marking a Historic Inflection Point',
    sourceUrl: 'https://www.hindustantimes.com/world-news/metas-ai-chief-talks-about-superintelligence-even-as-muse-models-trail-rivals-101795414336808.html',
    publishedAt: '2026-11-26T15:00:00Z',
    sourcePublishedAt: '2026-11-26T15:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '亚历山大·王以黎曼猜想等人类数学巅峰难题为例指出，AI 在顶级形式化数学证明上的突破清晰标志着一场历史性巨变的开端，代表着人工智能在纯粹智力强度上迈向人类前所未有的高度。',
    evidenceQuote:
      'As someone who has spent much of my life in math and science, I see the proof of the Riemann Hypothesis as clearly marking the beginning of a significant change. For most who have studied math, this represents the absolute pinnacle of intellectual accomplishment.',
    evidenceTranslation:
      '作为一个大半生投身数学与科学的人，我认为黎曼猜想的证明清晰地标志着一场重大变革的开端。对于绝大多数学习过数学的人而言，这代表着人类智力成就的绝对巅峰。',
    reasoningPremise: '高难度数学与科学定理证明具有严格可验证性，一旦 AI 在此类任务上突破人类天花板，将直接引发物理、材料与生物医药基础科研的范式级加速。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-11-26',
    },
  },
];
