import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CoreValueItem } from './schema.ts';

export interface Wave6LeaderSeed {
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
 * Wave 6 扩充档案（2026-12-07）：
 * 1. 新增 10 位高影响力国内外核心人物（段永平、马克·安德森、亚历克斯·卡普、迈克尔·塞勒、
 *    斯坦利·德鲁肯米勒、布莱恩·阿姆斯特朗、彼得·蒂尔、杰夫·贝索斯、珍妮弗·杜德纳、拉里·卡尔普），
 *    覆盖金融宏观、AI/软件、电商与商业航天、医药生命科学（CRISPR）与高端工业制造，人物总数由 83 扩展至 93 位。
 * 2. 补充 2026 年 12 月 6–7 日最新 1 天原始发布的重磅言论（Sam Altman、Satya Nadella、
 *    Jamie Dimon、Cathie Wood、Ray Dalio、Michael Saylor、Brian Armstrong），
 *    以及 10 位新增人物的代表性核心言论与预测档案（共 35 条可溯源观点）。
 */
export const WAVE6_LEADERS: Wave6LeaderSeed[] = [
  {
    name: 'Duan Yongping',
    nameCn: '段永平',
    title: 'Founder & Value Investor',
    company: 'BBK / H&H International',
    category: '金融投资与宏观',
    avatarInitials: 'DY',
    avatarTone: 'bg-emerald-900 text-emerald-100',
    xHandle: null,
    youtubeKeywords: ['段永平 访谈 雪球', 'Duan Yongping value investing'],
    coreValues: [
      {
        title: '买股票就是买公司，安全边际是对生意的理解深度',
        detail: '坚持以所有者视角审视长期自由现金流与商业模式，认为安全边际不是账面便宜，而是对企业护城河的真正看懂。',
        frequency: '终身核心框架 · 2010–2026 反复重申',
      },
      {
        title: '本分文化与“不为清单”',
        detail: '强调“做对的事情、把事情做对”，通过不做空、不加杠杆、不碰看不懂的生意来规避致命错误。',
        frequency: '企业与投资底层原则 · 2025 雪球深度访谈',
      },
      {
        title: '高度集中持有极少数伟大企业',
        detail: '长期重仓苹果、腾讯、贵州茅台等拥有极强消费黏性与现金流的商业模式，并保持开放心态跟踪 AI 与算力基建演化。',
        frequency: '主力配置逻辑 · 2020–2026',
      },
    ],
  },
  {
    name: 'Marc Andreessen',
    nameCn: '马克·安德森',
    title: 'Co-Founder & General Partner',
    company: 'Andreessen Horowitz (a16z)',
    category: '金融投资与宏观',
    avatarInitials: 'MA',
    avatarTone: 'bg-orange-900 text-orange-100',
    xHandle: '@pmarca',
    youtubeKeywords: ['Marc Andreessen a16z AI', 'Marc Andreessen podcast'],
    coreValues: [
      {
        title: '技术乐观主义与智能成本坍塌',
        detail: '认为 AI 正在以超越摩尔定律的速度压低智能与推理边际成本，成为继软件吞噬世界之后的更大规模生产力引擎。',
        frequency: '核心投资纲领 · 2023–2026',
      },
      {
        title: '监管应用而非监管研发，坚决捍卫开源与 Little Tech',
        detail: '反对通过许可证制度锁定基础模型研发，警示过度前置监管会沦为大厂合谋构筑护城河、绞杀创业公司的监管俘获工具。',
        frequency: '政策主张 · 2024–2026',
      },
      {
        title: 'AI 扩张而非消灭应用软件',
        detail: '强调企业级软件的真正壁垒在于深度工作流、领域知识与客户信任，AI 会把软件可触达的市场边界成倍扩大。',
        frequency: 'SaaS 与 AI 演进判断 · 2025–2026',
      },
    ],
  },
  {
    name: 'Alex Karp',
    nameCn: '亚历克斯·卡普',
    title: 'Co-Founder & CEO',
    company: 'Palantir Technologies',
    category: 'AI与世界模型',
    avatarInitials: 'AK',
    avatarTone: 'bg-zinc-900 text-zinc-100',
    xHandle: null,
    youtubeKeywords: ['Alex Karp Palantir interview', 'Alex Karp AI Ontology'],
    coreValues: [
      {
        title: '本体论（Ontology）与现实世界落地优先于模型炒作',
        detail: '认为裸大语言模型只是概率预测引擎，必须通过面向复杂组织的本体论与软件工程架构才能把 AI 转化为可量化生产成果。',
        frequency: '高频信条 · 2024–2026 股东信',
      },
      {
        title: 'AI 主权与机构数据控制权',
        detail: '强调企业和国家必须牢牢掌控自有数据、提示词与业务 Alpha，避免把核心组织智能拱手让给底层模型供应商。',
        frequency: '核心战略 · 2025–2026',
      },
      {
        title: '坚决反对“AI 垃圾内容”与脱离实战的空谈',
        detail: '主张软件工程必须在高风险商业与国防实战中经受检验，用真实运营结果而非演示幻灯片衡量 AI 价值。',
        frequency: '管理风格 · 2026 股东信',
      },
    ],
  },
  {
    name: 'Michael Saylor',
    nameCn: '迈克尔·塞勒',
    title: 'Executive Chairman',
    company: 'Strategy (MicroStrategy)',
    category: '金融投资与宏观',
    avatarInitials: 'MS',
    avatarTone: 'bg-amber-900 text-amber-100',
    xHandle: '@saylor',
    youtubeKeywords: ['Michael Saylor Bitcoin prediction', 'Michael Saylor Strategy'],
    coreValues: [
      {
        title: '比特币作为全球数字资本与抗通胀主权储备',
        detail: '将比特币定位为 21 世纪最高纯度的数字资本资产，预测其长期市值将超越黄金并成为企业资产负债表核心储备。',
        frequency: '终身核心论点 · 2020–2026',
      },
      {
        title: '资本市场工具驱动的持续增持与数字信用架构',
        detail: '通过股票发行与可转债等结构化融资工具持续增持比特币，将公司打造为面向机构投资者的比特币信用与波动率载体。',
        frequency: '公司战略 · 2024–2026',
      },
      {
        title: '理性看待量子安全演进，拒绝恐慌式协议变更',
        detail: '认为比特币现有密码学机制依然稳健，支持有节奏、跨年度的后量子迁移路线图而非草率改动底层协议。',
        frequency: '安全立场 · 2026 年底最新表态',
      },
    ],
  },
  {
    name: 'Stanley Druckenmiller',
    nameCn: '斯坦利·德鲁肯米勒',
    title: 'Chairman & CEO',
    company: 'Duquesne Family Office',
    category: '金融投资与宏观',
    avatarInitials: 'SD',
    avatarTone: 'bg-slate-800 text-sky-100',
    xHandle: null,
    youtubeKeywords: ['Stanley Druckenmiller interview Fed AI', 'Stanley Druckenmiller macro'],
    coreValues: [
      {
        title: '紧盯流动性、利率周期与盈利拐点',
        detail: '坚持宏观流动性与政策预期决定资产大周期，强调“先投资再深入调研、错了立刻止损、对了重仓持有”的非对称风险收益原则。',
        frequency: '30 年宏观纪律 · 1990–2026',
      },
      {
        title: '警惕财政赤字扩张与过松货币政策诱发二次通胀',
        detail: '多次批评美联储在高财政赤字与强资本开支环境下误判利率“限制性”，警示长期债务轨迹对债市与美元的冲击。',
        frequency: '高频宏观点评 · 2024–2026',
      },
      {
        title: '区分长期技术革命与阶段性盈利泡沫',
        detail: '认可 AI 的长期变革力量，但高度警惕基础设施资本开支见顶回落引发的“盈利泡沫”与估值出清风险。',
        frequency: '市场周期判断 · 2025–2026',
      },
    ],
  },
  {
    name: 'Brian Armstrong',
    nameCn: '布莱恩·阿姆斯特朗',
    title: 'Co-Founder & CEO',
    company: 'Coinbase',
    category: '金融投资与宏观',
    avatarInitials: 'BA',
    avatarTone: 'bg-blue-900 text-blue-100',
    xHandle: '@brian_armstrong',
    youtubeKeywords: ['Brian Armstrong Coinbase interview', 'Brian Armstrong stablecoin quantum'],
    coreValues: [
      {
        title: '提升全球经济自由度与开放链上金融基础设施',
        detail: '致力于把稳定币支付、链上资产发行与合规托管打造为更低成本、全天候运转的全球金融底层轨道。',
        frequency: '公司使命 · 2012–2026',
      },
      {
        title: '推动明确、公平的加密监管与稳定币用户收益权',
        detail: '主张全额储备稳定币不属于传统部分准备金银行存贷业务，应当与银行公平竞争并允许普通用户分享合规收益。',
        frequency: '监管倡导 · 2025–2026',
      },
      {
        title: '以工程紧迫感提前完成抗量子密码学升级',
        detail: '在 NSA 发布后量子预警后迅速启动内部“红色警戒”升级计划，强调密码学韧性关乎整个互联网与数字资产长期安全。',
        frequency: '安全工程 · 2026 年 12 月',
      },
    ],
  },
  {
    name: 'Peter Thiel',
    nameCn: '彼得·蒂尔',
    title: 'Co-Founder & Partner',
    company: 'Founders Fund / Palantir',
    category: '金融投资与宏观',
    avatarInitials: 'PT',
    avatarTone: 'bg-indigo-950 text-indigo-100',
    xHandle: null,
    youtubeKeywords: ['Peter Thiel interview AI Bitcoin', 'Peter Thiel Zero to One'],
    coreValues: [
      {
        title: '从 0 到 1 的逆向思考与技术垄断壁垒',
        detail: '质疑盲目跟随市场共识，认为真正伟大的科技企业依赖独创性技术与结构性垄断，而非在红海中打价格战。',
        frequency: '经典思想体系 · 2014–2026',
      },
      {
        title: '对 AI 过度资本开支与能源通胀瓶颈保持逆向审慎',
        detail: '长期警惕硅谷“AI 炒作闭环”，关注数据中心巨额资本开支、电网约束与周期顶部风险，强调区分真实进步与估值泡沫。',
        frequency: '2025–2026 核心判断',
      },
      {
        title: '审视比特币机构化后的演进与波动特征',
        detail: '早期高度看好比特币的密码朋克价值，但在华尔街 ETF 全面接管后提醒其已部分失去反建制爆发弹性，走势将更趋颠簸。',
        frequency: '加密周期判断 · 2024–2026',
      },
    ],
  },
  {
    name: 'Jeff Bezos',
    nameCn: '杰夫·贝索斯',
    title: 'Founder & Executive Chair',
    company: 'Amazon / Blue Origin',
    category: '电商互联网与云',
    avatarInitials: 'JB',
    avatarTone: 'bg-sky-900 text-sky-100',
    xHandle: '@JeffBezos',
    youtubeKeywords: ['Jeff Bezos AI bubble data centers in space', 'Jeff Bezos Blue Origin interview'],
    coreValues: [
      {
        title: 'Day 1 长期主义与客户执念',
        detail: '聚焦“未来十年不会改变的事情”（更低价格、更快交付、更广选择），用长期自由现金流与高密度基础设施投资构建护城河。',
        frequency: '核心经营哲学 · 1997–2026',
      },
      {
        title: '区分“产业泡沫”与金融泡沫，押注真实基础设施沉淀',
        detail: '认为 AI 浪潮具有类似 90 年代生物科技与互联网时期的产业泡沫特征——短期投资鱼龙混杂，但泡沫出清后留下的技术红利将惠及全社会。',
        frequency: '高频判断 · 2025–2026',
      },
      {
        title: '以太空轨道太阳能突破地球能源与算力上限',
        detail: '主张通过可复用重型火箭把高耗能重工业与吉瓦级 AI 数据中心迁往近地轨道，利用全天候无遮挡太阳能解决地面电网瓶颈。',
        frequency: '远期愿景 · 2025–2026',
      },
    ],
  },
  {
    name: 'Jennifer Doudna',
    nameCn: '珍妮弗·杜德纳',
    title: 'Nobel Laureate & Founder',
    company: 'UC Berkeley / Innovative Genomics Institute',
    category: '医药与生命科学',
    avatarInitials: 'JD',
    avatarTone: 'bg-teal-900 text-teal-100',
    xHandle: '@doudna_lab',
    youtubeKeywords: ['Jennifer Doudna CRISPR AI gene editing', 'Jennifer Doudna IGI lecture'],
    coreValues: [
      {
        title: '可编程生物学与按需定制基因疗法',
        detail: '致力于将 CRISPR 从实验室基础研究转化为可快速定制、规模化可及的临床治疗工具，攻克罕见遗传病与重大慢病。',
        frequency: '科研使命 · 2012–2026',
      },
      {
        title: 'AI 蛋白质设计 × CRISPR 开启超越自然界的合成酶时代',
        detail: '推动将 AI 逆向折叠模型与基因编辑结合，从头设计自然界不存在的高效核酸酶，面向医疗与抗气候变化农业双赛道。',
        frequency: '前沿突破 · 2025–2026',
      },
      {
        title: '基因编辑普惠可及与全球伦理治理并重',
        detail: '长期倡导在严格生物伦理框架下降低基因疗法成本与交付周期，让全球更多家庭与儿童而非极少数人受益。',
        frequency: '核心原则 · 2015–2026',
      },
    ],
  },
  {
    name: 'Larry Culp',
    nameCn: '拉里·卡尔普',
    title: 'Chairman & CEO',
    company: 'GE Aerospace',
    category: '工业制造与物流',
    avatarInitials: 'LC',
    avatarTone: 'bg-cyan-950 text-cyan-100',
    xHandle: null,
    youtubeKeywords: ['Larry Culp GE Aerospace FLIGHT DECK', 'Larry Culp lean manufacturing interview'],
    coreValues: [
      {
        title: '安全、质量、交付、成本——永远按此顺序',
        detail: '将精益运营体系 FLIGHT DECK 深度植入航空发动机研发、制造与大修全链路，强调绝不以牺牲安全与质量换取短期交付速度。',
        frequency: '核心运营铁律 · 2018–2026',
      },
      {
        title: '深入一线与供应链垂直整合破解工业瓶颈',
        detail: '通过高频下沉工厂一线与关键供应商驻厂协同、并购核心精密铸造产能，系统性化解全球航空制造业交付约束。',
        frequency: '供应链策略 · 2024–2026',
      },
      {
        title: '以服务周期与在翼时长（Time on Wing）创造复利价值',
        detail: '聚焦提升在役商用航空发动机的可靠性与在翼时长，把庞大装机基数与长期服务积压订单转化为高质量现金流。',
        frequency: '商业模式核心 · 2024–2026',
      },
    ],
  },
];

export const WAVE6_SOURCES: CoverageSource[] = [
  // =========================================================================
  // 第一部分：2026 年 12 月 6–7 日最新 1 天公开发言（直接点亮今日 3 分钟早报）
  // =========================================================================
  {
    leaderName: 'Sam Altman',
    platform: 'interview',
    sourceTitle: 'Forbes — OpenAI CEO Sam Altman Backs Government Oversight of Encryption Research',
    sourceUrl: 'https://www.forbes.com/sites/siladityaray/2026/12/07/openai-ceo-sam-altman-backs-government-oversight-of-encryption-research-as-nsa-reportedly-eyes-restrictions/',
    publishedAt: '2026-12-07T08:00:00Z',
    sourcePublishedAt: '2026-12-07T08:00:00Z',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '在 OpenAI 与 Anthropic 联合披露互联网加密算法数学脆弱性、美国国安局酝酿限制措施的背景下，奥特曼于 2026 年 12 月 7 日公开表态支持美国政府对涉及加密破解的前沿 AI 密码学研究实施更强监管。',
    evidenceQuote:
      'OpenAI CEO Sam Altman backed increased U.S. government oversight over encryption and AI cryptography research following a joint disclosure by OpenAI and Anthropic regarding mathematical vulnerabilities found in internet encryption.',
    evidenceTranslation:
      '在 OpenAI 与 Anthropic 联合披露互联网加密体系中发现数学漏洞之后，OpenAI 首席执行官山姆·奥特曼公开支持美国政府加强对加密技术与 AI 密码学研究的监管。',
    reasoningPremise: '前沿大模型在数学与密码分析上的能力跃升已触及国家关键金融与通信基础设施安全边界，单纯依赖实验室自律不足以应对系统性风险。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-07',
    },
  },
  {
    leaderName: 'Sam Altman',
    platform: 'podcast',
    sourceTitle: 'The a16z Show — Sam Altman on Singularity & Frontier AI Capability Limits',
    sourceUrl: 'https://mlq.ai/news/altman-says-he-is-optimistic-ai-labs-can-agree-on-capability-limits/',
    publishedAt: '2026-12-06T16:00:00Z',
    sourcePublishedAt: '2026-12-06T16:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '奥特曼做客《The a16z Show》直言“旧金山科技圈关于人类正处于技术奇点前夜的判断是对的”，同时对前沿 AI 实验室在安全能力红线上达成共识持乐观态度。',
    evidenceQuote:
      'I think the SF crowd is right that we are on the eve of the singularity.',
    evidenceTranslation:
      '我认为旧金山科技圈的判断是对的——我们正站在技术奇点的前夜。',
    reasoningPremise: '前沿模型在自主推理、代码工程与科学研究中的复合加速效应正迫近临界点，AI 实验室必须在能力跃升前建立跨机构安全协同机制。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Satya Nadella',
    platform: 'news',
    sourceTitle: 'sn scratchpad — Satya Nadella: The Two Frontiers of Intelligence',
    sourceUrl: 'https://snscratchpad.com/posts/two-frontiers-of-intelligence/',
    publishedAt: '2026-12-06T15:00:00Z',
    sourcePublishedAt: '2026-12-06T15:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '纳德拉于 2026 年 12 月 6 日发表个人长文《智能的双重前沿》，提出除了追求模型极限能力，更关键的是“用智能创造经济效用的成本-产出前沿”，仅堆砌数据中心里的天才却不落地经济产出“就像修一条通往虚无的铁路”。',
    evidenceQuote:
      'There are two frontiers we need to pursue: the frontier of building intelligence, and the frontier of building with intelligence. After all, building a frontier economy requires more than a datacenter full of geniuses! If the first is about what intelligence is capable of at the limit, the second is about what we can achieve with it and at what cost. This is what I think of as the frontier of economic utility, or the cost-to-outcome frontier. Advancing the first without the second is like building a railroad to nowhere. Intelligence is an input to economic growth, not a measure of it.',
    evidenceTranslation:
      '我们需要同时推进两条前沿：构建智能的前沿，以及运用智能进行建设的前沿。毕竟，打造前沿经济绝不仅仅需要塞满天才的数据中心！如果说第一条前沿关乎智能的极限能力，那么第二条则关乎我们能以何种成本实现何种成果——即经济效用前沿，或称“成本-产出前沿”。只推进第一条而忽视第二条，就像修建一条通往虚无的铁路。智能只是经济增长的投入要素，而不是衡量经济增长的标尺。',
    reasoningPremise: 'AI 产业正从模型参数竞赛迈入企业 ROI 检验阶段，单位算力成本对应的真实业务产出将决定云厂商与企业软件的长期护城河。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Satya Nadella',
    platform: 'news',
    sourceTitle: 'sn scratchpad — Satya Nadella: The Two Frontiers of Intelligence',
    sourceUrl: 'https://snscratchpad.com/posts/two-frontiers-of-intelligence/',
    publishedAt: '2026-12-06T15:30:00Z',
    sourcePublishedAt: '2026-12-06T15:30:00Z',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '纳德拉援引经济学家斯蒂格勒的信息经济学框架指出，企业部署 AI 不应盲目默认调用最贵的前沿大模型，核心问题不是“能给任务投入多少智能”，而是“这项任务本身值得多少智能”。',
    evidenceQuote:
      'The question is not how much intelligence we can bring to a task, but how much intelligence the task is worth.',
    evidenceTranslation:
      '真正的问题不在于我们能为一项任务投入多少智能，而在于这项任务本身值得多少智能。',
    reasoningPremise: '多模型路由、蒸馏小模型与分级推理架构将在企业应用中取代“一刀切”调用旗舰模型，推动推理成本与业务价值精确匹配。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Jamie Dimon',
    platform: 'interview',
    sourceTitle: 'Reagan National Defense Forum 2026 — Jamie Dimon on Skilled Labor Shortage & Education Reform',
    sourceUrl: 'https://timesofindia.indiatimes.com/technology/tech-news/jpmorgan-chase-chairman-and-ceo-jamie-dimon-calls-for-new-ranking-for-schools-and-colleges-in-america-says-every-high-school-every-community-college-every-college-should-be-measured-on-/articleshow/136501948.cms',
    publishedAt: '2026-12-06T18:00:00Z',
    sourcePublishedAt: '2026-12-06T18:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '摩根大通 CEO 杰米·戴蒙在 2026 年里根国防论坛警告，制约美国高端制造与国防产能扩张的核心瓶颈并非资金，而是焊工、电工等熟练技术工人的严重短缺。',
    evidenceQuote:
      "They don't have enough welders and electricians.",
    evidenceTranslation:
      '他们（国防与制造承包商）根本没有足够多的焊工和电工。',
    reasoningPremise: '美国制造业回流、数据中心基建与国防扩产叠加，使得物理世界蓝领技术劳动力成为比资本更稀缺的硬约束。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Jamie Dimon',
    platform: 'interview',
    sourceTitle: 'Reagan National Defense Forum 2026 — Jamie Dimon on Skilled Labor Shortage & Education Reform',
    sourceUrl: 'https://timesofindia.indiatimes.com/technology/tech-news/jpmorgan-chase-chairman-and-ceo-jamie-dimon-calls-for-new-ranking-for-schools-and-colleges-in-america-says-every-high-school-every-community-college-every-college-should-be-measured-on-/articleshow/136501948.cms',
    publishedAt: '2026-12-06T18:30:00Z',
    sourcePublishedAt: '2026-12-06T18:30:00Z',
    domainTag: '就业',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '戴蒙在 2026 里根国防论坛呼吁重塑美国中学、社区学院与大学评价体系，提出所有学校都必须按“真实产出”来考核——即毕业生能否找到工作并赚取体面的生活工资。',
    evidenceQuote:
      'My own view is that every high school, every community college, every college should be measured on outputs, and the outputs being, did these kids get jobs, making a good living wage?',
    evidenceTranslation:
      '我个人的观点是，每一所高中、每一所社区学院、每一所大学都应该以产出作为衡量标准，而产出就是：这些孩子毕业后有没有找到工作、有没有赚到体面的生活工资？',
    reasoningPremise: '教育体系与现代产业技能需求脱节正在加剧结构性失业与制造业用工荒，必须以就业质量和薪资回报倒逼职业教育改革。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Cathie Wood',
    platform: 'news',
    sourceTitle: 'Decrypt & TipRanks — Cathie Wood Buys $37M in Crypto Stocks & Bitcoin ETF, Calls Moment "Cathartic"',
    sourceUrl: 'https://decrypt.co/384602/cathie-woods-ark-buys-37-million-crypto-stocks-bitcoin-etf',
    publishedAt: '2026-12-06T14:00:00Z',
    sourcePublishedAt: '2026-12-06T14:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '面对 AI 与量子计算威胁加密安全引发的币市恐慌抛售，凯茜·伍德称这是“比特币具有净化意义的重要时刻”，高度肯定开发者迅速推进 2027 年初抗量子升级提案，同时旗下 ARK 逆势斥资约 3,700 万美元大举抄底 Coinbase、Circle 与现货比特币 ETF。',
    evidenceQuote:
      'Cathartic and important moment for Bitcoin!',
    evidenceTranslation:
      '这对 Bitcoin 而言是一个具有净化意义且至关重要的时刻！',
    reasoningPremise: '外部安全危机倒逼比特币与以太坊生态提前完成抗量子密码学升级，历史上类似“Y2K 式”压力测试往往成为颠覆性资产长期估值重塑的买点。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Ray Dalio',
    platform: 'interview',
    sourceTitle: 'Benzinga — Ray Dalio Warns America Risks an "Economic Heart Attack" Without Halving Deficits',
    sourceUrl: 'https://www.benzinga.com/markets/macro-economic-events/26/12/63868095/is-america-headed-for-an-economic-heart-attack-ray-dalio-says-it-could-look-like-a-depression',
    publishedAt: '2026-12-06T12:00:00Z',
    sourcePublishedAt: '2026-12-06T12:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '临近美国国会临时拨款到期节点，达利欧于 2026 年 12 月初再度发出严厉债务警报：若华盛顿不能将财政赤字削减约一半，美国经济可能遭遇类似萧条的“经济心脏病发作”，重申投资组合应配置 10%–15% 黄金对冲主权债务与地缘风险。',
    evidenceQuote:
      'Ray Dalio warned that if Washington fails to cut the federal budget deficit roughly in half, the United States risks an "economic heart attack" that could look like a depression, reiterating a 10% to 15% portfolio allocation to gold as a hedge.',
    evidenceTranslation:
      '瑞·达利欧警告称，如果华盛顿无法将联邦预算赤字削减约一半，美国将面临类似经济萧条的“经济心脏病发作”风险，并重申建议在投资组合中配置 10% 至 15% 的黄金作为风险对冲。',
    reasoningPremise: '长期高赤字叠加利息支出占财政收入比重攀升，会在大债务周期末段挤压私人部门信用并削弱法币购买力。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Michael Saylor',
    platform: 'news',
    sourceTitle: 'The Block — Michael Saylor Outlines Strategy Bitcoin Purchase & Quantum Transition Roadmap',
    sourceUrl: 'https://www.theblock.co/news/business/2026-12-06-michael-saylor-strategy-bitcoin-purchase-quantum-transition-450824',
    publishedAt: '2026-12-06T17:00:00Z',
    sourcePublishedAt: '2026-12-06T17:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '针对 2026 年 12 月市场对量子算力威胁比特币安全的恐慌，Strategy 董事长迈克尔·塞勒公开安抚称“比特币现有密码学机制依然安全，今天无需改动协议”，同时推动稳健的跨年度后量子迁移路线图。',
    evidenceQuote:
      "Bitcoin's existing cryptography remains secure. No protocol change is needed today.",
    evidenceTranslation:
      '比特币现有的密码学机制依然安全，今天并不需要进行协议变更。',
    reasoningPremise: '比特币核心协议的安全演进应基于充分密码学验证与社区共识，避免因短期市场恐慌仓促引入新的协议漏洞。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },
  {
    leaderName: 'Brian Armstrong',
    platform: 'news',
    sourceTitle: 'Business Insider — Coinbase CEO Brian Armstrong Declares "Code Red" on Post-Quantum Cryptography After NSA Advisory',
    sourceUrl: 'https://www.businessinsider.com/coinbase-ceo-brian-armstrong-code-red-post-quantum-cryptography-nsa-2026-12',
    publishedAt: '2026-12-06T13:00:00Z',
    sourcePublishedAt: '2026-12-06T13:00:00Z',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '在美国国家安全局敦促加速抗量子准备后，Coinbase CEO 布莱恩·阿姆斯特朗于 2026 年 12 月启动内部“红色警戒”加速后量子密码学升级，同时安抚称目前无迫在眉睫威胁、平台与加密资产依然安全，强调抗量子升级影响远超币圈、关乎几乎所有大公司。',
    evidenceQuote:
      "We've been preparing for years at Coinbase for a world where we may need to upgrade to post-quantum cryptography... A sense of urgency is healthy, and I appreciate the NSA encouraging every organization to get ready. This has implications far beyond cryptocurrency. Nearly every major company depends on cryptography in critical ways. There is no immediate threat and Coinbase and cryptocurrency are safe.",
    evidenceTranslation:
      'Coinbase 多年来一直在为可能需要升级至后量子密码学的世界做准备……保持紧迫感是健康的，我很赞赏 NSA 推动所有机构提前做好准备。这件事的影响远不止加密货币领域，几乎每一家大公司都在关键环节依赖密码学。目前不存在迫在眉睫的威胁，Coinbase 和加密货币都是安全的。',
    reasoningPremise: '托管平台绝大多数比特币所在地址尚未在链上暴露公钥，具备充足时间窗按工程标准平稳完成抗量子迁移。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-12-06',
    },
  },

  // =========================================================================
  // 第二部分：新增 7 位人物核心历史观点与预测档案（2024–2026）
  // =========================================================================
  // --- 1. 段永平（Duan Yongping）---
  {
    leaderName: 'Duan Yongping',
    platform: 'interview',
    sourceTitle: '雪球《方略》独家深度访谈 — 方三文对话段永平（腾讯新闻整理）',
    sourceUrl: 'https://news.qq.com/rain/a/20251111A05SQ100',
    publishedAt: '2025-11-11T08:00:00Z',
    sourcePublishedAt: '2025-11-11T08:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '段永平在雪球《方略》访谈中直言“买股票就是买公司”，投资简单但不容易，核心是看懂商业模式与未来现金流，同时强调巴菲特所说的安全边际不是“便宜”，而是“你对公司有多懂”。',
    evidenceQuote:
      '买股票就是买公司。投资很简单，但是不容易。简单就是你一定要看公司，你一定要看懂生意，你也要看懂未来的现金流；难是大部分公司都不容易看懂。老巴的安全边际不是指便宜，安全边际指的是你对公司有多懂。',
    evidenceTranslation: null,
    reasoningPremise: '离开对生意的深度理解，所谓低估值往往是价值陷阱（“便宜的东西可以更便宜”），只有建立在护城河认知上的长期持有才具备真正安全边际。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-11',
    },
  },
  {
    leaderName: 'Duan Yongping',
    platform: 'interview',
    sourceTitle: '雪球《方略》独家深度访谈 — 方三文对话段永平（36氪）',
    sourceUrl: 'https://m.36kr.com/p/3549591336819078',
    publishedAt: '2025-11-11T09:00:00Z',
    sourcePublishedAt: '2025-11-11T09:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '段永平复盘自己高度集中的核心持仓（美股苹果、港股腾讯、A股茅台），并总结三十年经营与投资拉开差距的关键不是做了多少聪明事，而是坚持“有所不为”、不犯致命错误且绝不一错到底。',
    evidenceQuote:
      '人们关心的是我们做过什么，其实我们之所以成为我们，很大的原因是因为我们不做的那些事情。犯错误的概率大家其实都差不多，只是有的人不会一错到底。三十年下来，差别就在于少犯的那些错误。',
    evidenceTranslation: null,
    reasoningPremise: '复利曲线对单次重大本金损失极度敏感，“不为清单”和及时纠错机制是穿越多轮市场周期的根本保障。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-11',
    },
  },
  {
    leaderName: 'Duan Yongping',
    platform: 'interview',
    sourceTitle: '虎嗅 — 段永平谈 AI 浪潮与对英伟达认知的重估',
    sourceUrl: 'https://www.huxiu.com/article/4859867.html',
    publishedAt: '2025-11-12T08:00:00Z',
    sourcePublishedAt: '2025-11-12T08:00:00Z',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    summary: '段永平坦言 AI 带来的社会变革超乎想象，未来十年的变化可能超过过去几十年的总和；他因此重估了英伟达，认为其已不再是单纯强周期芯片股，而是依托 CUDA 软件生态构建高壁垒的 AI 时代底层基础设施。',
    evidenceQuote:
      'AI 带来的变化超乎想象，相当于让人类社会上了一万个台阶，10 年后的世界变化可能比过去几十年加起来还要大。英伟达已经不只是强周期的芯片股，而是 AI 时代的基础设施，其 CUDA 软件生态构成了极难复制的壁垒。',
    evidenceTranslation: null,
    reasoningPremise: '当硬件算力与开发者软件生态形成正反馈闭环，头部算力平台会从强周期制造生意跃迁为具备高切换成本的数字基础设施。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-12',
    },
  },

  // --- 2. 亚历克斯·卡普（Alex Karp / Palantir）---
  {
    leaderName: 'Alex Karp',
    platform: 'filing',
    sourceTitle: 'Palantir Q4 2025 Letter to Shareholders — Alex Karp',
    sourceUrl: 'https://www.palantir.com/q4-2025-letter/en/',
    publishedAt: '2026-02-02T21:00:00Z',
    sourcePublishedAt: '2026-02-02T21:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '卡普在 Palantir 2025 年四季报股东信中指出，全球 AI 应用正迅速分化为赢家与“裸泳者”；光靠大语言模型本身无法拯救企业，若缺乏能对接现代企业复杂现实的软件语法与架构，概率模型输出的文本几乎毫无价值。',
    evidenceQuote:
      'Indeed, the world of A.I. adoption is increasingly divided between haves and have-nots. Some institutions as well as nations are thriving; others have been left naked on the beach. The large language models alone will not lead us to salvation. They require a means of reliably and efficiently interacting with the byzantine complexity of the modern enterprise... The strings of text produced by the language models are little without a software architecture that can lend a grammar and structure to the output of these probabilistic prediction engines.',
    evidenceTranslation:
      '事实上，人工智能的应用世界正日益分化为拥有者与落伍者。一些机构和国家欣欣向荣，另一些则被留在海滩上裸泳。仅靠大语言模型本身无法带来救赎，它们必须拥有一套能够可靠、高效地与现代企业错综复杂的现实交互的机制……如果没有一套软件架构为这些概率预测引擎的输出赋予语法和结构，语言模型生成的字符串几乎毫无意义。',
    reasoningPremise: '底层模型商品化速度远快于企业内部数据治理与决策编排软件，真正能兑现生产率红利的是连接模型与核心业务流程的本体论层。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-02-02',
    },
  },
  {
    leaderName: 'Alex Karp',
    platform: 'filing',
    sourceTitle: 'Palantir Q1 2026 Letter to Shareholders — Alex Karp',
    sourceUrl: 'https://www.palantir.com/q1-2026-letter/en/',
    publishedAt: '2026-05-04T21:00:00Z',
    sourcePublishedAt: '2026-05-04T21:00:00Z',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '卡普在 2026 年一季报股东信中宣称 Palantir 是抵御“AI 垃圾内容（AI slop）”冲击的城墙守卫者，强调软件必须扎根真实业务事实与组织一线经验，真正揭示现实而非制造看似聪明的幻觉。',
    evidenceQuote:
      'We stand on the walls, sentinels of the inner sanctum, against the assault of AI slop. The Ontology is based firmly in reality—there is, here, a dialectic between ground truth, tribal knowledge, and enhancements... One must actually expose reality, not merely appear to do so.',
    evidenceTranslation:
      '我们驻守在城墙之上，作为核心圣殿的哨兵，抵御“AI 垃圾内容”的冲击。本体论牢牢扎根于现实——在这里，客观事实、组织一线经验与智能增强之间形成辩证统一……人们必须真正揭示现实，而不仅仅是看上去像在揭示现实。',
    reasoningPremise: '当低成本生成文本泛滥成灾时，与真实运营数据和确定性规则强绑定的企业级决策系统将获得更高溢价。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-05-04',
    },
  },
  {
    leaderName: 'Alex Karp',
    platform: 'filing',
    sourceTitle: 'Palantir Q2 2026 Letter to Shareholders — Alex Karp',
    sourceUrl: 'https://www.palantir.com/q2-2026-letter/en/',
    publishedAt: '2026-08-03T21:00:00Z',
    sourcePublishedAt: '2026-08-03T21:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '卡普在 2026 年二季报股东信中判断，一场席卷全球的“AI 独立与主权革命”已经打响——各类机构正警醒于把自家钥匙交给通用模型厂商的风险，强烈要求掌控自有数据、提示词及核心商业 Alpha。',
    evidenceQuote:
      'A global movement is emerging. The revolution for independence and AI sovereignty is now well underway. Every organization in the world is awakening to the risks of handing the creators of the language models the keys to their institutions, of letting the models loose within their homes. The demand from our partners is clear. It is for control over data, the prompts that the models ingest, and more fundamentally the organizational and business intelligence, their alpha.',
    evidenceTranslation:
      '一场全球性运动正在兴起，争取独立与 AI 主权的革命已全面展开。全球各类组织都正在警醒：把机构钥匙交给语言模型开发商、放任模型在自家内部肆意运行潜藏巨大风险。我们合作伙伴的诉求非常明确：掌控数据、掌控模型输入的提示词，更根本的是掌控自身的组织智能与商业 Alpha。',
    reasoningPremise: '企业核心竞争力体现在专有数据与业务判断中，隐私隔离、可审计的私有化 AI 部署将成为大机构采购硬门槛。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-08-03',
    },
  },

  // --- 3. 迈克尔·塞勒（Michael Saylor / Strategy）---
  {
    leaderName: 'Michael Saylor',
    platform: 'interview',
    sourceTitle: 'CNBC / Money 20/20 — Michael Saylor Bitcoin $150,000 Year-End 2025 & $1M–$20M Long-Term Forecast',
    sourceUrl: 'https://beincrypto.com/michael-saylor-microstrategy-bitcoin-price-prediction-end-of-2025/',
    publishedAt: '2025-10-30T14:00:00Z',
    sourcePublishedAt: '2025-10-30T14:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2025,
    summary: '迈克尔·塞勒在 2025 年 10 月 Money 20/20 与 CNBC 专访中公开预测，受益于美国监管转向与机构大举入场，比特币价格将在 2025 年底升至约 15 万美元。',
    evidenceQuote:
      "Our expectation right now is that by the end of the year, it should be about $150,000, and that's the consensus of the equity analysts who cover our company and the Bitcoin industry.",
    evidenceTranslation:
      '我们目前的预期是到今年年底，比特币价格应该在 15 万美元左右，这也是覆盖我们公司和比特币行业的股票分析师们的普遍共识。',
    reasoningPremise: '监管正常化、证券代币化推进与企业金库购币潮构成比特币历史上最强的 12 个月机构资金周期。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2025-10-30',
    },
  },
  {
    leaderName: 'Michael Saylor',
    platform: 'interview',
    sourceTitle: 'CNBC / Money 20/20 — Michael Saylor 4–8 Year $1M & 20-Year $20M Bitcoin Forecast',
    sourceUrl: 'https://beincrypto.com/michael-saylor-microstrategy-bitcoin-price-prediction-end-of-2025/',
    publishedAt: '2025-10-30T14:30:00Z',
    sourcePublishedAt: '2025-10-30T14:30:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2033,
    summary: '塞勒同时给出跨周期激进路线图：预计比特币在未来 4 至 8 年内将逐步攀升至单枚 100 万美元，并在未来 20 年维持约 30% 的年化复利增速，最终迈向单枚 2,000 万美元。',
    evidenceQuote:
      "I don't know why it won't grind up to a million dollars a coin over the next four to eight years. Of course, my long-term forecast is that it goes up about 30% a year for the next 20 years and we're headed toward $20 million per Bitcoin.",
    evidenceTranslation:
      '我看不出有什么理由它不会在未来四到八年内逐步涨到每枚 100 万美元。当然，我的长期预测是未来 20 年它每年上涨约 30%，最终迈向每枚比特币 2,000 万美元。',
    reasoningPremise: '在全球法币货币供给长期扩张背景下，绝对稀缺的数字资本将持续吸收主权债、地产与黄金的部分价值储藏份额。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2025-10-30',
    },
  },

  // --- 4. 布莱恩·阿姆斯特朗（Brian Armstrong / Coinbase）---
  {
    leaderName: 'Brian Armstrong',
    platform: 'interview',
    sourceTitle: 'Bitcoin.com News — Coinbase CEO Brian Armstrong Challenges Banks on Stablecoin Rewards',
    sourceUrl: 'https://news.bitcoin.com/regulation-and-legal/coinbase-ceo-brian-armstrong-challenges-banks-stablecoin-rewards/',
    publishedAt: '2026-09-15T14:00:00Z',
    sourcePublishedAt: '2026-09-15T14:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '阿姆斯特朗回击传统银行限制稳定币收益的游说，指出全额储备稳定币并非部分准备金放贷、无需银行牌照，消费者理应享受持有收益，并预计约 3,000 亿美元规模的稳定币市场到 2030 年有望扩大 10 倍。',
    evidenceQuote:
      "If you want to hold a stablecoin, you could actually earn reward. Why shouldn't consumers be able to benefit from that? We're not engaging in fractional reserve lending. That's what you need a bank license for.",
    evidenceTranslation:
      '如果你想持有稳定币，你本来就可以获得收益，为什么消费者不该从中受益？我们并没有从事部分准备金放贷，那才是需要银行牌照的业务。',
    reasoningPremise: '全额储备链上美元具备即时结算与低摩擦优势，正在成为跨境支付与数字商业结算的新一代清结算网络。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-09-15',
    },
  },
  {
    leaderName: 'Brian Armstrong',
    platform: 'news',
    sourceTitle: 'CoinGape — Coinbase CEO Says U.S. Crypto Gets Federal Regulatory Clarity Either Way',
    sourceUrl: 'https://coingape.com/coinbase-ceo-says-crypto-gets-regulatory-clarity-even-if-clarity-act-fails-senate-test/',
    publishedAt: '2026-07-20T15:00:00Z',
    sourcePublishedAt: '2026-07-20T15:00:00Z',
    domainTag: '公共政策与治理',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '阿姆斯特朗判断美国加密行业无论参议院市场结构法案表决成败都将迎来联邦级监管明晰：若法案过关则落地持久立法，若受阻 SEC 与 CFTC 也已准备好通过行政规则出台清晰框架。',
    evidenceQuote:
      'The U.S. crypto industry will get federal regulatory clarity whether or not the Senate advances... Durable legislation arrives if the cloture vote succeeds. If it fails, the SEC and CFTC are already prepared to publish rulemaking, meaning the outcome lands either way.',
    evidenceTranslation:
      '无论参议院是否推进相关法案，美国加密行业都将迎来联邦层面的监管明晰……如果程序性投票通过，就会形成持久立法；即便失败，SEC 和 CFTC 也已准备好发布监管规则，这意味着无论如何结果都会落地。',
    reasoningPremise: '美国两党与金融监管机构已从“以执法代监管”转向规则建构，合规平台将因此受益于机构资金大规模入场。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-07-20',
    },
  },

  // --- 5. 斯坦利·德鲁肯米勒（Stanley Druckenmiller / Duquesne）---
  {
    leaderName: 'Stanley Druckenmiller',
    platform: 'interview',
    sourceTitle: 'Piper Sandler Conference (Sept 2026) — Stanley Druckenmiller on Fed Rate Policy',
    sourceUrl: 'https://finance.biggo.com/news/7424a42e-2bc5-4ac4-b798-cde97117ea11',
    publishedAt: '2026-09-18T16:00:00Z',
    sourcePublishedAt: '2026-09-18T16:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '德鲁肯米勒在 2026 年 9 月纽约 Piper Sandler 闭门会议上猛批美联储利率判断，直言在强劲资本开支与经济环境下美国利率“至多偏低”，美联储官员反复声称联邦基金利率具有“限制性”十分荒谬、根本不再需要降息。',
    evidenceQuote:
      'It is absurd for Federal Reserve officials to repeatedly claim that the federal funds rate is restrictive.',
    evidenceTranslation:
      '美联储官员反复声称联邦基金利率具有“限制性”，这简直荒谬至极。',
    reasoningPremise: '在大规模财政赤字与 AI 资本开支浪潮同时推高名义增长的背景下，过早宽松会削弱通胀锚并扭曲长期债券定价。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-09-18',
    },
  },
  {
    leaderName: 'Stanley Druckenmiller',
    platform: 'interview',
    sourceTitle: 'Piper Sandler Conference (Sept 2026) — Stanley Druckenmiller Warns of AI "Earnings Bubble"',
    sourceUrl: 'https://www.bestanchorstocks.com/p/adobe-oracle-and-druckenmiller-notw107',
    publishedAt: '2026-09-18T16:30:00Z',
    sourcePublishedAt: '2026-09-18T16:30:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '德鲁肯米勒在同一场 2026 年 9 月会议上透露其家族办公室已大幅削减 AI 相关敞口，警告市场“很有可能正处于一场盈利泡沫之中，因为这轮 AI 基础设施建设热潮终将在某个节点结束”。',
    evidenceQuote:
      "There's a good chance we're in an earnings bubble because this [AI] build-out is going to end at some point.",
    evidenceTranslation:
      '我们很有可能正处于一场盈利泡沫之中，因为这轮 AI 基础设施建设热潮终究会在某个时点迎来尾声。',
    reasoningPremise: '当云巨头前置性资本开支转化为上游硬件商的超高利润时，一旦基建增速放缓，市场将面临盈利预期与估值倍数的戴维斯双杀。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-09-18',
    },
  },

  // --- 6. 马克·安德森（Marc Andreessen / a16z）---
  {
    leaderName: 'Marc Andreessen',
    platform: 'news',
    sourceTitle: 'a16z — Good News: AI Will Eat Application Software (and Expand Its Market)',
    sourceUrl: 'https://a16z.com/good-news-ai-will-eat-application-software/',
    publishedAt: '2026-03-10T15:00:00Z',
    sourcePublishedAt: '2026-03-10T15:00:00Z',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '针对市场热议的“AI 将终结 SaaS（SaaSpocalypse）”恐慌，安德森与 a16z 旗帜鲜明反驳称 AI 是应用软件的扩张力量而非掘墓人：企业价值不在代码本身，而在深度工作流、领域执行与客户信任，智能成本坍塌将成倍拓宽软件市场边界。',
    evidenceQuote:
      'AI is acting as an expansive force for application software rather than its executioner: enterprise value does not reside in raw code alone, but in workflows, domain-specific execution, defensibility, and user trust.',
    evidenceTranslation:
      'AI 对应用软件而言是扩张力量而非终结者：企业级价值并不只存在于代码本身，而是扎根于工作流、垂直领域执行力、护城河与用户信任之中。',
    reasoningPremise: '大模型把“软件工具”升级为“交付结果的数字劳动力”，使软件公司得以切入远大于传统 IT 预算的全球人力与服务支出池。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-03-10',
    },
  },
  {
    leaderName: 'Marc Andreessen',
    platform: 'news',
    sourceTitle: 'a16z Policy Framework — Regulate AI Use, Not AI Development',
    sourceUrl: 'https://a16z.com/regulate-ai-use-not-ai-development/',
    publishedAt: '2025-09-15T15:00:00Z',
    sourcePublishedAt: '2025-09-15T15:00:00Z',
    domainTag: '公共政策与治理',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '安德森与 a16z 提出 AI 治理核心原则——“监管 AI 的具体应用，而非限制 AI 的底层研发”，警告前置许可与严苛合规门槛会成为科技巨头锁死竞争、扼杀开源与创业公司（Little Tech）的监管俘获工具。',
    evidenceQuote:
      'Governments must regulate AI use, not AI development: heavy precautionary licensing regimes on foundational model development act as a Trojan horse for incumbents to create government-protected cartels that crush startups and open-source innovation.',
    evidenceTranslation:
      '政府必须监管 AI 的使用场景，而不是限制 AI 的底层研发：针对基础模型研发的严苛前置许可制度，实质上会沦为既得利益巨头构筑政府保护卡特尔、扼杀创业公司与开源创新的特洛伊木马。',
    reasoningPremise: '现有医疗、金融与反欺诈法律已足以约束具体危害行为，而限制算法数学研发只会削弱国家创新活力并加剧垄断。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-09-15',
    },
  },
  {
    leaderName: 'Marc Andreessen',
    platform: 'filing',
    sourceTitle: 'U.S. Senate AI Insight Forum — Marc Andreessen Prepared Statement on Open-Source AI',
    sourceUrl: 'https://www.schumer.senate.gov/imo/media/doc/Marc%20Andreessen.pdf',
    publishedAt: '2024-05-15T15:00:00Z',
    sourcePublishedAt: '2024-05-15T15:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '安德森在提交给美国参议院 AI 洞察论坛的书面陈述中力挺开源 AI，将其比作软件世界的“同行评审（peer review）”，认为全球透明审查比少数封闭商业垄断更能产生产出安全、普惠的技术。',
    evidenceQuote:
      'Open-source AI is the software world equivalent of scientific peer review: global, transparent scrutiny yields safer, more resilient, and more accessible technology than closed, heavily regulated proprietary monopolies.',
    evidenceTranslation:
      '开源 AI 是软件世界的科学“同行评审”：全球范围内的透明审查，比少数封闭且高度管制的专有垄断体系更能孕育出更安全、更具韧性且更普惠的技术。',
    reasoningPremise: '互联网基础软件与加密安全史证明，开放代码接受全球研究者检视能够最快发现并修补漏洞，防止单点权力滥用。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2024-05-15',
    },
  },

  // --- 7. 彼得·蒂尔（Peter Thiel / Founders Fund & Palantir）---
  {
    leaderName: 'Peter Thiel',
    platform: 'interview',
    sourceTitle: 'The Spectator — "I\'ve Been Allergic to AI for a Long Time": An Interview with Peter Thiel',
    sourceUrl: 'https://www.spectator.com.au/2025/12/ive-been-allergic-to-ai-for-a-long-time-an-interview-with-peter-thiel/',
    publishedAt: '2025-12-05T10:00:00Z',
    sourcePublishedAt: '2025-12-05T10:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '彼得·蒂尔在接受《旁观者》（The Spectator）专访时直言“我长期以来都对 AI 过敏”，警示硅谷对 AI 的集体狂热叠加巨额数据中心资本开支、电网瓶颈与潜在通胀压力，容易掩盖真实商业回报不足的脆弱性。',
    evidenceQuote:
      "I've been allergic to AI for a long time.",
    evidenceTranslation:
      '长期以来，我一直对 AI（的狂热炒作）感到过敏。',
    reasoningPremise: '当整个资本市场形成高度一致的叙事泡沫时，物理世界的能源约束与资本回报周期往往会率先刺破过高的远期估值。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-12-05',
    },
  },
  {
    leaderName: 'Peter Thiel',
    platform: 'filing',
    sourceTitle: 'The Economic Times — Peter Thiel Macro Fund Exits Entire Nvidia Stake Amid AI Bubble Caution',
    sourceUrl: 'https://m.economictimes.com/news/international/us/peter-thiel-michael-burry-and-softbank-bet-big-against-ai-is-the-bubble-finally-about-to-burst/articleshow/125386793.cms',
    publishedAt: '2025-11-18T12:00:00Z',
    sourcePublishedAt: '2025-11-18T12:00:00Z',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2026,
    summary: '13F 监管文件披露，彼得·蒂尔旗下宏观对冲基金在 2025 年第三季度清仓了所持全部约 1 亿美元英伟达股票（超 53.7 万股），以实际仓位印证其对 AI 硬件基础设施估值见顶与资本开支周期透支的审慎立场。',
    evidenceQuote:
      'Regulatory filings revealed that Peter Thiel’s macro hedge fund completely exited its roughly $100 million position in Nvidia, selling over 537,000 shares amid growing concern over an AI infrastructure bubble.',
    evidenceTranslation:
      '监管持仓文件披露，在对 AI 基础设施泡沫担忧加剧的背景下，彼得·蒂尔旗下宏观对冲基金已清仓其约 1 亿美元的英伟达头寸（卖出超 53.7 万股）。',
    reasoningPremise: '逆向投资者的真实判断不仅体现在言论上，更体现在高估值共识阶段果断兑现筹码、回避资本开支见顶风险。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-18',
    },
  },
  {
    leaderName: 'Peter Thiel',
    platform: 'interview',
    sourceTitle: 'Benzinga / CNBC — Peter Thiel on BlackRock ETFs & Bitcoin\'s "Volatile, Bumpy Ride"',
    sourceUrl: 'https://www.benzinga.com/crypto/cryptocurrency/25/11/48742415/peter-thiel-once-explained-why-bitcoin-wont-go-up-dramatically-and-how-its-set-for-a-volatile-bumpy-ride-thanks-to-blackrock',
    publishedAt: '2025-11-10T14:00:00Z',
    sourcePublishedAt: '2025-11-10T14:00:00Z',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '彼得·蒂尔剖析比特币在贝莱德等华尔街巨头推出现货 ETF 后的结构变化，认为比特币已部分失去早期密码朋克式的反建制爆发锋芒，尽管仍有上涨空间，但未来将是一段“剧烈波动、颠簸坎坷的旅程”。',
    evidenceQuote:
      'Peter Thiel remarked that as Bitcoin was co-opted by traditional financial giants like BlackRock through spot ETFs, it lost some of its early anti-establishment cypherpunk edge and was set for a "volatile, bumpy ride."',
    evidenceTranslation:
      '彼得·蒂尔评论称，随着比特币通过现货 ETF 被贝莱德等传统金融巨头收编，它失去了一部分早期反建制的密码朋克锋芒，未来注定是一段“剧烈波动、颠簸坎坷的旅程”。',
    reasoningPremise: '当另类资产被纳入主流华尔街 ETF 体系后，其定价逻辑将更深度绑定宏观流动性与机构风险偏好，而非单纯的早期网络效应爆发。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-11-10',
    },
  },

  // --- 8. 杰夫·贝索斯（Jeff Bezos / Amazon & Blue Origin）---
  {
    leaderName: 'Jeff Bezos',
    platform: 'interview',
    sourceTitle: 'Business Insider / Italian Tech Week 2025 — Jeff Bezos Calls AI Boom an "Industrial Bubble"',
    sourceUrl: 'https://www.businessinsider.com/jeff-bezos-ai-is-a-bubble-benefits-will-be-gigantic-2025-10',
    publishedAt: '2025-10-03T14:00:00Z',
    sourcePublishedAt: '2025-10-03T14:00:00Z',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '贝索斯在 2025 年意大利科技周指出当前 AI 投资热潮属于“产业泡沫而非金融泡沫”：狂热中投资人难以分辨好坏项目、不少公司会亏损，但就像 90 年代生物科技泡沫留下救命新药一样，尘埃落定后社会将收获巨大的长期生产力红利。',
    evidenceQuote:
      "This is a kind of industrial bubble, as opposed to financial bubbles. Investors have a hard time in the middle of this excitement, distinguishing between the good ideas and the bad ideas. And that's also probably happening today.",
    evidenceTranslation:
      '这是一种产业泡沫，而不是金融泡沫。在这种狂热之中，投资者很难分辨哪些是好点子、哪些是坏点子，而今天很可能正在发生同样的事情。',
    reasoningPremise: '资本过热会造成局部估值出清，但沉淀下来的算力基础设施、模型工程与行业应用将永久性提升全球经济效率。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2025-10-03',
    },
  },
  {
    leaderName: 'Jeff Bezos',
    platform: 'interview',
    sourceTitle: 'CNBC / Broadband Breakfast — Jeff Bezos on Orbital AI Data Centers in Space',
    sourceUrl: 'https://broadbandbreakfast.com/bezos-says-space-based-data-centers-two-to-three-years-off/',
    publishedAt: '2026-06-15T15:00:00Z',
    sourcePublishedAt: '2026-06-15T15:00:00Z',
    domainTag: '能源',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    summary: '贝索斯在蓝色起源工厂接受 CNBC 专访时确认“太空数据中心并非科幻，而是正在发生的现实”，提醒不要低估其落地速度；尽管两三年内实现过于激进，但依靠轨道全天候太阳能，吉瓦级太空算力集群将在未来 10 至 20 年内具备超越地面数据中心的成本与能源优势。',
    evidenceQuote:
      "The question, are data centers in space realistic? The answer is yes... I would caution people who think it's all science fiction to be a little cautious with their judgment, because it is real, it is happening. It's probably going to happen faster than most people think.",
    evidenceTranslation:
      '问题是，在太空建数据中心现实吗？答案是肯定的……我会提醒那些认为这纯属科幻的人谨慎下结论，因为它是真实的、正在发生，而且它的到来很可能比大多数人想象的更快。',
    reasoningPremise: '地面电网扩容与冷却水资源已成为 AI 算力爆发的物理硬约束，近地轨道无间断太阳能和自然散热条件为超大规模算力提供了长期出路。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-06-15',
    },
  },

  // --- 9. 珍妮弗·杜德纳（Jennifer Doudna / UC Berkeley & IGI）---
  {
    leaderName: 'Jennifer Doudna',
    platform: 'paper',
    sourceTitle: 'Fierce Biotech / Science — Nobel Laureate Jennifer Doudna Enters AI Protein Design Arena',
    sourceUrl: 'https://www.fiercebiotech.com/research/nobel-laureate-jennifer-doudna-enters-ai-protein-design-arena',
    publishedAt: '2026-07-16T14:00:00Z',
    sourcePublishedAt: '2026-07-16T14:00:00Z',
    domainTag: '医药与生命科学',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '杜德纳团队在《Science》发表利用 AI 蛋白质模型从头设计非天然基因编辑酶的突破，她在专访中指出这一范式打开了“针对特定问题按需设计酶工具”的大门，无论是治疗人类遗传病还是培育适应气候变化的农作物都将迎来加速。',
    evidenceQuote:
      "We were able to develop non-natural nucleases that were active in human, plant and bacterial cells. This approach opens the door to the possibility of designing an enzyme on-demand for a particular problem, whether it's for treating a genetic disease or helping crop plants adapt to a changing climate.",
    evidenceTranslation:
      '我们成功开发出在人类、植物和细菌细胞中都具有活性的非天然核酸酶。这种方法打开了一扇大门——让我们能够针对特定问题按需设计酶工具，无论是用于治疗遗传疾病，还是帮助农作物适应气候变化。',
    reasoningPremise: 'AI 逆向蛋白折叠模型与基因编辑实验闭环结合，使生命科学从“在自然界寻找工具”跃迁为“按临床与农业需求定制分子机器”。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-07-16',
    },
  },
  {
    leaderName: 'Jennifer Doudna',
    platform: 'news',
    sourceTitle: 'CRISPR Medicine News — First Patient Treated With Personalized On-Demand CRISPR Therapy in 6 Months',
    sourceUrl: 'https://crisprmedicinenews.com/press-release-service/card/first-patient-treated-with-personalized-crispr-therapy-developed-in-just-six-months/',
    publishedAt: '2025-05-15T15:00:00Z',
    sourcePublishedAt: '2025-05-15T15:00:00Z',
    domainTag: '医药与生命科学',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '在首个仅用 6 个月为罕见病婴儿定制研发的体内 CRISPR 疗法成功临床施治后，杜德纳评价称在如此短时间内开发出按需定制基因编辑疗法，标志着人类正式开启攻克以往“无药可治”遗传疾病的新纪元。',
    evidenceQuote:
      'This was a remarkable team effort. The ability to develop an on-demand CRISPR therapy in such a short time opens up a new era for treating previously untreatable genetic diseases.',
    evidenceTranslation:
      '这是一项了不起的团队成就。能够在如此短的时间内开发出按需定制的 CRISPR 疗法，开启了治疗以往无药可治遗传疾病的新时代。',
    reasoningPremise: '模块化碱基编辑与脂质纳米颗粒递送体系的成熟，使针对超罕见突变的个性化基因治疗首次在时间与工程上具备可行性。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2025-05-15',
    },
  },
  {
    leaderName: 'Jennifer Doudna',
    platform: 'news',
    sourceTitle: 'Danaher Life Sciences & IGI — Scaling On-Demand CRISPR Therapies for Rare Pediatric Diseases',
    sourceUrl: 'https://lifesciences.danaher.com/us/en/news/crispr-cures-rare-pediatric-diseases.html',
    publishedAt: '2026-07-30T14:00:00Z',
    sourcePublishedAt: '2026-07-30T14:00:00Z',
    domainTag: '医药与生命科学',
    viewpointType: 'value',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '杜德纳强调单个罕见病家庭的成功只是起点，基因编辑产业接下来的核心使命是通过标准化平台与工艺降本，将按需定制 CRISPR 疗法规模化推广给全球更多患病儿童。',
    evidenceQuote:
      "We've already seen the profound impact that an on-demand CRISPR therapy can have for one family, now we want to ensure that this approach can scale and be made available for more children around the world.",
    evidenceTranslation:
      '我们已经见证了按需定制 CRISPR 疗法能为一个家庭带来的深远改变，现在我们要确保这一方法能够规模化，并惠及全球更多儿童。',
    reasoningPremise: '只有建立跨机构可复用的临床前验证与 GMP 制造平台，个性化基因编辑才能跨越百万美元成本门槛实现普惠。',
    dateDetails: {
      kind: 'first_published',
      firstPublishedOn: '2026-07-30',
    },
  },

  // --- 10. 拉里·卡尔普（Larry Culp / GE Aerospace）---
  {
    leaderName: 'Larry Culp',
    platform: 'filing',
    sourceTitle: 'GE Aerospace Q2 2026 Earnings Call — Larry Culp on FLIGHT DECK Lean Operating Model',
    sourceUrl: 'https://fortune.com/company/general-electric/earnings/q2-2026/',
    publishedAt: '2026-07-21T13:00:00Z',
    sourcePublishedAt: '2026-07-21T13:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary: '拉里·卡尔普在 GE Aerospace 2026 年二季报电话会上重申公司精益运营铁律：FLIGHT DECK 体系持续强化运营能力，但优先级永远严格遵循“安全、质量、交付、成本”的先后顺序，绝不倒置。',
    evidenceQuote:
      'FLIGHT DECK continues to strengthen our operational capabilities in safety, quality, delivery, and cost, always in that order.',
    evidenceTranslation:
      'FLIGHT DECK 持续强化我们在安全、质量、交付和成本方面的运营能力——而且永远严格按照这一顺序。',
    reasoningPremise: '高复杂度航空动力制造业的长期信任与利润率均建立在零妥协的安全质量文化之上，精益改善是复利式提升产能与良率的根本路径。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-07-21',
    },
  },
  {
    leaderName: 'Larry Culp',
    platform: 'filing',
    sourceTitle: 'GE Aerospace Q1 2026 Earnings Call Transcript — Engine Deliveries & Time on Wing Investment',
    sourceUrl: 'https://www.investing.com/news/transcripts/earnings-call-transcript-ge-aerospace-q1-2026-beats-forecasts-but-stock-dips-93CH-4626252',
    publishedAt: '2026-04-21T13:00:00Z',
    sourcePublishedAt: '2026-04-21T13:00:00Z',
    domainTag: '工业制造与物流',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '卡尔普在 GE Aerospace 2026 年一季报电话会指出，精益生产体系已带动商用航空服务营收大增 39%、发动机总交付量跃升 43%，同时公司持续重投在翼时长（Time on Wing）与下一代动力技术，以降低航空公司全生命周期运营成本。',
    evidenceQuote:
      "FLIGHT DECK enabled us to improve output again with commercial services revenue up 39% and total engine deliveries up 43%. All the while, we're continuously investing to improve time on wing and lower cost of ownership for our customers across our current fleet and for next-generation technologies.",
    evidenceTranslation:
      'FLIGHT DECK 使我们的产出再度跃升，商用航空服务营收增长 39%，发动机总交付量增长 43%。与此同时，我们持续加大投入，为客户现役机队与下一代技术提升发动机在翼时长并降低全生命周期拥有成本。',
    reasoningPremise: '全球航空客运需求扩张叠加机队老龄化使航空发动机大修与交付处于多年高景气周期，供应链吞吐效率直接决定盈利兑现能力。',
    dateDetails: {
      kind: 'spoken',
      firstPublishedOn: '2026-04-21',
    },
  },
];
