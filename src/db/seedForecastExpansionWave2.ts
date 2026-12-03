import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CryptoLeaderSeed } from './seedCryptoLeaders.ts';

/**
 * Second wave of forecast expansion:
 * - 6 additional global & domestic macro, semiconductor, robotics, and EV leaders
 *   (bringing total leaders from 74 -> 80, each with bespoke portrait + 3 core values)
 * - 26 web-verified, canonical-URL dated predictions enriching the thin 1–3m, 3–6m,
 *   6–9m, 9–12m, 1–3y, and 5–10y timeline windows as of 2026-12-01.
 */
export const FORECAST_WAVE2_LEADERS: CryptoLeaderSeed[] = [
  {
    name: 'Ben Snider',
    nameCn: '本·斯奈德',
    title: '首席美股策略师',
    company: 'Goldman Sachs',
    category: '金融投资与宏观',
    avatarInitials: 'BS',
    avatarTone: 'bg-sky-800 text-white',
    xHandle: '',
    youtubeKeywords: ['Ben Snider Goldman Sachs', 'Goldman Sachs S&P 500 outlook'],
    coreValues: [
      {
        title: '以企业盈利增速而非估值扩张锚定美股回报',
        detail: '强调在牛市步入中后段与高估值区间后，标普 500 指数的上行空间必须由真实的每股盈利（EPS）兑现而非估值倍数继续拉升来驱动。',
        frequency: '2024–2026 高盛美股策略周报核心主线',
      },
      {
        title: '追踪 AI 周期从基建卖水人向应用受益者扩散',
        detail: '密切监测超大规模云厂商资本开支增速见顶放缓后的资金轮动，认为中长期超额收益将向通过 AI 提升经营利润率的广泛应用企业迁移。',
        frequency: '2025–2026 华尔街策略展望高频重申',
      },
      {
        title: '资产负债表质量与股票回购纪律',
        detail: '在宏观利率与关税政策波动期，偏好现金流稳健、具备持续股票回购能力与低波动特征的高质量龙头资产。',
        frequency: '2023–2026 组合配置核心框架',
      },
    ],
  },
  {
    name: 'Dubravko Lakos-Bujas',
    nameCn: '杜布拉夫科·拉科斯-布哈斯',
    title: '全球市场策略主管',
    company: 'JPMorgan',
    category: '金融投资与宏观',
    avatarInitials: 'DL',
    avatarTone: 'bg-slate-800 text-white',
    xHandle: '',
    youtubeKeywords: ['Dubravko Lakos-Bujas JPMorgan', 'JPMorgan equity strategy'],
    coreValues: [
      {
        title: 'AI 超级周期与宏观流动性约束的双轨权衡',
        detail: '承认 AI 资本开支与生产率提升具备长期结构性超级周期特征，但始终警示美联储利率路径与金融条件收紧可能带来的估值回撤风险。',
        frequency: '2025–2026 摩根大通全球市场策略核心观点',
      },
      {
        title: '警惕拥挤交易与因子轮动反转',
        detail: '善用量化拥挤度、仓位结构与风格动量指标监测市场脆弱性，反对在极端一致性预期下无视赔率追高。',
        frequency: '2021–2026 量化与策略报告主线',
      },
      {
        title: '利润率韧性与龙头集中度重估',
        detail: '认为在科技平台规模效应与资本成本分化背景下，优质超大盘龙头在盈利确定性与融资优势上仍显著领先中小盘。',
        frequency: '2024–2026 机构投资交流高频原则',
      },
    ],
  },
  {
    name: 'Ed Yardeni',
    nameCn: '埃德·亚德尼',
    title: '总裁兼首席投资策略师',
    company: 'Yardeni Research',
    category: '金融投资与宏观',
    avatarInitials: 'EY',
    avatarTone: 'bg-amber-800 text-white',
    xHandle: '@yardeni',
    youtubeKeywords: ['Ed Yardeni', 'Yardeni Research Roaring 2020s'],
    coreValues: [
      {
        title: '“咆哮的 2020 年代”生产率繁荣论',
        detail: '坚定看多由数字技术、自动化与人工智能驱动的十年期生产率跃升周期，认为美国经济将在高效率增长中消化通胀与高利率压力。',
        frequency: '2020–2026 长期标志性宏观论断',
      },
      {
        title: '债券义警（Bond Vigilantes）财政约束机制',
        detail: '早在 1980 年代提出“债券义警”概念，持续以长端美债收益率走势检验政府财政赤字与央行货币政策的公信力边界。',
        frequency: '1983–2026 终身宏观研究核心概念',
      },
      {
        title: '区分健康回调与衰退型熊市',
        detail: '强调只要企业盈利与就业保持韧性、经济未陷入衰退，科技板块估值回撤反而有助于挤出泡沫并延长结构性牛市寿命。',
        frequency: '2023–2026 市场波动期高频重申',
      },
    ],
  },
  {
    name: 'Lip-Bu Tan',
    nameCn: '陈立武',
    title: '首席执行官（CEO）',
    company: 'Intel',
    category: '算力与科技巨头',
    avatarInitials: 'LT',
    avatarTone: 'bg-blue-700 text-white',
    xHandle: '',
    youtubeKeywords: ['Lip-Bu Tan Intel', 'Intel earnings Lip-Bu Tan', 'Intel 18A 14A'],
    coreValues: [
      {
        title: '工程执行力优先与客户信任重建',
        detail: '主张扁平化管理、回归一线芯片工程文化，以良率、准时交付与真实客户生态口碑取代空洞路线图承诺。',
        frequency: '2025–2026 执掌英特尔核心改革信条',
      },
      {
        title: '智能体 AI 时代重构服务器 CPU 战略地位',
        detail: '指出随着 AI 从单纯预训练转向大规模智能体推理与任务编排，高性能服务器 CPU 正成为与 GPU 并驾齐驱的关键算力底座。',
        frequency: '2026 财报电话会与行业演讲主线',
      },
      {
        title: '以生态与 EDA/IP 协同打通先进代工闭环',
        detail: '依托深耕 Cadence 与半导体创投数十年的产业视角，强调先进制程（18A/14A）必须与设计工具、封装及外部客户需求深度绑定。',
        frequency: '2025–2026 英特尔代工转型核心原则',
      },
    ],
  },
  {
    name: 'Li Xiang',
    nameCn: '李想',
    title: '创始人、董事长兼 CEO',
    company: 'Li Auto',
    category: '智能汽车与消费制造',
    avatarInitials: 'LX',
    avatarTone: 'bg-teal-700 text-white',
    xHandle: '',
    youtubeKeywords: ['李想 理想汽车', 'Li Xiang Li Auto', '理想汽车财报'],
    coreValues: [
      {
        title: '以家庭用户核心痛点定义爆款产品',
        detail: '拒绝参数堆砌与盲目机海战术，坚持精准切分家庭出行场景并把每一款车型打造成细分市场标杆。',
        frequency: '2019–2026 产品方法论基石',
      },
      {
        title: '严苛节奏控制与“两冬一夏”品质验证',
        detail: '主动将车型更新周期由一年一改款调整为两年左右一迭代，以保障整车验证质量、用户保值率与自研芯片/三电供应链稳定。',
        frequency: '2026 财报会明确确立的长期经营原则',
      },
      {
        title: '从智能电动车迈向具身智能与工业机器人落地',
        detail: '坚持自研基座模型与马赫芯片底座，务实推进 To-B 制造场景机器人率先进入整车工厂，再向中长期双足人形演进。',
        frequency: '2025–2026 AI 战略主线',
      },
    ],
  },
  {
    name: 'TM Roh',
    nameCn: '卢泰文',
    title: '联席 CEO 兼设备体验（DX）部门负责人',
    company: 'Samsung Electronics',
    category: '具身智能与硬件',
    avatarInitials: 'TR',
    avatarTone: 'bg-indigo-800 text-white',
    xHandle: '',
    youtubeKeywords: ['TM Roh Samsung', 'Samsung humanoid robot CES 2027', 'Samsung AI'],
    coreValues: [
      {
        title: '端侧 AI 与跨终端生态无缝协同',
        detail: '推动 Galaxy AI 覆盖手机、家电、电视与可穿戴设备全线产品，打造以硬件入口为基础的个人及家庭智能体生态。',
        frequency: '2024–2026 三星 Unpacked 与公开演讲主线',
      },
      {
        title: '精密消费电子工艺赋能具身智能灵巧手',
        detail: '将三星在折叠屏铰链与微型精密执行器上的量产经验直接迁移至人形机器人五指灵巧手与触觉传感研发。',
        frequency: '2026 三星机器人体验（RX）部门战略核心',
      },
      {
        title: '自有超大规模工厂先行验证自治制造',
        detail: '坚持人形机器人先进入三星自有手机、电视及家电产线完成真实工位闭环验证，再向 2030 全面自治工厂与商业化扩展。',
        frequency: '2026 制造升级与机器人路线图原则',
      },
    ],
  },
];

export const FORECAST_WAVE2_SOURCES: CoverageSource[] = [
  // ── 1–3 个月（2027-01-02 ~ 2027-03-01） ──
  {
    leaderName: 'TM Roh',
    platform: 'news',
    sourceUrl: 'https://www.pcmag.com/news/samsung-expected-to-unveil-its-first-humanoid-robot-at-ces-2027',
    sourceTitle: 'Samsung Expected to Unveil Its First Humanoid Robot at CES 2027',
    publishedAt: '2026-11-30T10:00:00Z',
    summary: '三星电子在联席 CEO 卢泰文统领的机器人体验（RX）部门主导下，计划于 2027 年 1 月 CES 2027 正式公开其首款完全自研的人形机器人原型机，聚焦高精度灵巧手操作能力。',
    evidenceQuote:
      'Samsung is preparing to officially unveil its first in-house humanoid robot at CES 2027 in Las Vegas in January 2027, spearheaded by the Robotics eXperience division overseen by Co-CEO TM Roh.',
    evidenceTranslation:
      '三星正准备在 2027 年 1 月拉斯维加斯 CES 2027 上正式发布其首款自主研发的人形机器人，该项目由联席 CEO 卢泰文直接督导的机器人体验（RX）部门牵头推进。',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '借助折叠屏精密铰链制造工艺与 NVIDIA Jetson Thor 算力平台，三星正加速打通从消费硬件巨头向工业具身智能的跨越。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-30' },
  },
  {
    leaderName: 'Christine Lagarde',
    platform: 'news',
    sourceUrl: 'https://www.ledgerinsights.com/ecb-opens-second-wave-of-digital-euro-innovation-platform-adds-ai-agents-and-public-services/',
    sourceTitle: 'ECB opens second wave of digital euro innovation platform, adds AI agents and public services',
    publishedAt: '2026-09-29T12:00:00Z',
    summary: '欧洲央行宣布启动第二阶段数字欧元创新平台，吸引逾 130 家银行、金融科技与高校机构参与，将于 2027 年 1 月正式启动聚焦“AI 智能体自主支付与条件支付”的实测工作流。',
    evidenceQuote:
      'The second wave of the ECB digital euro innovation platform will run experimentation workstreams starting in January 2027, focusing heavily on artificial intelligence agents transacting, micropayments, and conditional payments.',
    evidenceTranslation:
      '欧洲央行数字欧元创新平台第二阶段将于 2027 年 1 月启动实验工作流，重点探索 AI 智能体自主交易、微支付及条件触发支付场景。',
    viewpointType: 'prediction',
    domainTag: '公共政策与治理',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '央行数字货币正从单纯零售支付替代转向兼容机器经济与 AI Agent 微支付的新一代金融基础设施验证。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-09-29' },
  },
  {
    leaderName: 'John Ternus',
    platform: 'news',
    sourceUrl: 'https://www.channelnews.com.au/apple-prepares-major-2027-product-launches-as-oled-imac-faces-uncertain-future/',
    sourceTitle: 'Apple Prepares Major 2027 Product Launches',
    publishedAt: '2026-12-01T02:00:00Z',
    summary: '在约翰·特纳斯执掌苹果产品与运营节奏后，苹果正式切换至分批发布策略：计划于 2027 年 2 月配合 iOS 27.4 周期发布标准版 iPhone 18、iPhone 18e 及新款 MacBook 硬件阵容。',
    evidenceQuote:
      'Apple is preparing a major wave of early 2027 hardware releases around February 2027 tied to the iOS 27.4 cycle, including the standard iPhone 18, iPhone 18e, and refreshed MacBook models.',
    evidenceTranslation:
      '苹果正筹备围绕 2027 年 2 月及 iOS 27.4 周期推出一波重磅春季硬件新品，涵盖标准版 iPhone 18、iPhone 18e 以及更新款 MacBook 机型。',
    viewpointType: 'prediction',
    domainTag: '生活',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '随着折叠屏 iPhone 与高端机型拉长产品矩阵，苹果将 iPhone 产品线拆分为春季与秋季双节点以平衡供应链与全年营收曲线。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-12-01' },
  },

  // ── 3–6 个月（2027-03-02 ~ 2027-06-01） ──
  {
    leaderName: 'Li Xiang',
    platform: 'news',
    sourceUrl: 'https://news.ifeng.com/c/8yMXb7yXL1h',
    sourceTitle: '理想汽车三季度营收同比增长5.4%，李想：明年将补充1至2款独立车型并推进欧洲交付',
    publishedAt: '2026-11-26T13:00:00Z',
    summary: '李想在理想汽车 2026 年三季度财报电话会上确认，理想首款面向全球的纯电车型 i6（海外定名 Li 6）将按计划于 2027 年第一季度在荷兰和挪威率先上市并启动正式交付，同时公司改款周期调整为两年一次。',
    evidenceQuote:
      '理想汽车首款纯电全球车型理想 i6（海外命名为 Li 6）确认将按计划于 2027 年第一季度在荷兰和挪威率先启动上市与正式交付，2027 年公司车型更新节奏调整为两年一次并仅补充 1 至 2 款独立车型。',
    evidenceTranslation:
      '理想汽车 2026 年三季报业绩会明确 2027 年一季度在荷兰、挪威交付纯电车型 i6，同时将全系车型迭代周期拉长至两年左右以保障质量与保值率。',
    viewpointType: 'prediction',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '高寒与高纯电渗透率的北欧与西欧市场是理想验证海外品牌溢价与纯电体系力的首选桥头堡。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-11-26' },
  },
  {
    leaderName: 'Ray Dalio',
    platform: 'news',
    sourceUrl: 'https://247wallst.com/investing/2026/11/12/ray-dalio-just-warned-the-coming-debt-fight-could-make-americas-40-trillion-problem-worse/',
    sourceTitle: 'Ray Dalio Just Warned the Coming Debt Fight Could Make America’s $40 Trillion Problem Worse',
    publishedAt: '2026-11-12T15:00:00Z',
    summary: '达利欧警告美国国债突破 40 万亿美元叠加政治极化正将美国推向财政冲突节点，明确提示联邦债务将在 2027 年 3 月撞上法定债务上限并引爆新一轮激烈博弈。',
    evidenceQuote:
      'Ray Dalio warned that surging U.S. national debt crossing $40 trillion faces a critical flashpoint when the federal debt reaches its borrowing limit in March 2027.',
    evidenceTranslation:
      '达利欧警告，随着美国联邦债务突破 40 万亿美元，当联邦政府债务于 2027 年 3 月触及法定借贷上限时，将迎来极具破坏性的财政博弈关口。',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '高利率环境下的利息支出飙升与两党财政妥协空间收窄，使债务上限撞线从常规政治戏码演变为实质性美债波动催化剂。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-12' },
  },
  {
    leaderName: 'C.C. Wei',
    platform: 'news',
    sourceUrl: 'https://www.trendforce.com/news/2026/07/30/news-tsmcs-1-4nm-fab-ahead-of-schedule-first-building-expected-before-apr-2027-mass-production-seen-by-mid-2028/',
    sourceTitle: "TSMC's 1.4nm Fab Ahead of Schedule: First Building Expected Before Apr 2027, Mass Production Seen by Mid-2028",
    publishedAt: '2026-07-30T09:00:00Z',
    summary: '台积电下一代 1.4nm（A14）先进制程晶圆厂建设进度超前，首座主体厂房预计于 2027 年 4 月前完工，随后推进设备进驻并剑指 2028 年中大规模量产。',
    evidenceQuote:
      "TSMC's 1.4nm fab construction is ahead of schedule, with the first building expected to be completed before April 2027 and mass production targeted by mid-2028.",
    evidenceTranslation:
      '台积电 1.4nm 晶圆厂建设进度超前，首座厂房预计于 2027 年 4 月前完工，并瞄准 2028 年中进入大规模量产。',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '超大规模 AI 芯片客户对能效比与晶体管密度的迫切需求，倒逼台积电加快 A14 厂房建设与埃米级节点导入。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-07-30' },
  },

  // ── 6–9 个月（2027-06-02 ~ 2027-09-01） ──
  {
    leaderName: 'Lisa Su',
    platform: 'filing',
    sourceUrl: 'https://r40.io/stocks/amd/earnings/2026-q2/transcript/',
    sourceTitle: 'AMD Q2 2026 Earnings Call — Helios & MI450 First-Half 2027 Multi-Gigawatt Deployment',
    publishedAt: '2026-08-04T21:00:00Z',
    summary: '苏姿丰在 AMD 2026 年二季度业绩电话会上确认，搭载 Instinct MI450 系列加速器的 Helios 机架级 AI 系统面向 Anthropic 等头部客户的首个 1GW 级大规模集群将于 2027 年上半年启动部署，成为驱动 2027 年数据中心高速增长的核心引擎。',
    evidenceQuote:
      'High-volume multi-gigawatt deployments of AMD Instinct MI450-series GPUs in Helios rack-scale systems are scheduled to begin deploying the first gigawatt in the first half of 2027.',
    evidenceTranslation:
      '采用 Helios 机架级架构的 AMD Instinct MI450 系列 GPU 多吉瓦级大规模集群，定于 2027 年上半年正式启动首个 1 吉瓦（GW）部署。',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '头部前沿模型实验室对多供应商算力底座与高显存带宽机架方案的刚性需求，推动 AMD 切入吉瓦级超算主战场。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-08-04' },
  },
  {
    leaderName: 'Jared Isaacman',
    platform: 'news',
    sourceUrl: 'https://www.basenor.com/blogs/news/spacex-starship-hls-leo-demo-officially-scheduled-for-june-2027',
    sourceTitle: 'SpaceX Starship HLS LEO Demo Officially Scheduled for June 2027',
    publishedAt: '2026-11-24T12:00:00Z',
    summary: 'NASA 与 SpaceX 联合登月架构排期清单正式将星舰月球着陆器（Starship HLS）近地轨道演示验证任务锁定在 2027 年 6 月，为后续载人重返月球扫清关键轨道加注与对接障碍。',
    evidenceQuote:
      "NASA and SpaceX's joint lunar architecture tracking manifest officially schedules the Starship Human Landing System (HLS) Low Earth Orbit demonstration mission for June 2027.",
    evidenceTranslation:
      'NASA 与 SpaceX 联合登月架构进度清单已正式将星舰载人着陆系统（Starship HLS）近地轨道演示任务排期在 2027 年 6 月。',
    viewpointType: 'prediction',
    domainTag: '工业制造与物流',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '在轨低温推进剂转移与着陆器近地轨道全流程演练是载人登月前不可跳过的硬工程验证关口。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-24' },
  },
  {
    leaderName: 'Wang Chuanfu',
    platform: 'news',
    sourceUrl: 'https://m.cls.cn/detail/2395116',
    sourceTitle: '王传福：2027年将有“惊艳”技术爆发｜比亚迪股东大会',
    publishedAt: '2026-06-09T14:00:00Z',
    summary: '王传福在比亚迪股东大会上表示，随着二代刀片电池产能爬坡完成，2027 年比亚迪将迎来一批“惊艳”的颠覆性技术集中爆发；同时配合国家 L3 自动驾驶配套法规与强标预计于 2027 年 7 月 1 日全面落地，全栈自研高阶智驾将进入规模化上路阶段。',
    evidenceQuote:
      '王传福透露 2027 年比亚迪将迎来一批“惊艳”的新技术集中爆发，同时伴随国家 L3 自动驾驶相关配套法规预计于 2027 年 7 月 1 日全面落地，比亚迪高阶智驾方案将迎来规模化上路的关键节点。',
    evidenceTranslation:
      '比亚迪董事长王传福在股东大会上确认 2027 年将集中发布一批颠覆性新技术，并紧扣 2027 年 7 月 1 日国家 L3 自动驾驶强标与法规落地窗口推进高阶智驾放量。',
    viewpointType: 'prediction',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '传感器、芯片与算法全栈自主可控叠加国家强制性法规明晰责任边界，将彻底打开中国 L3 级自动驾驶的商业化闸门。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-06-09' },
  },
  {
    leaderName: 'Elon Musk',
    platform: 'news',
    sourceUrl: 'https://www.thetruthaboutcars.com/cars/news-blog/cybertruck-gets-a-reprieve-production-runs-to-end-of-summer-2027-45137047',
    sourceTitle: 'Cybertruck Gets a Reprieve: Production Runs to End of Summer 2027',
    publishedAt: '2026-11-11T16:00:00Z',
    summary: '特斯拉调整得克萨斯超级工厂产线切换节奏，将 Cybertruck 生产延长至 2027 年夏末（8 月底）以消化现有积压订单，随后把核心厂房产能全面切换至 Cybercab 无人驾驶出租车大规模量产。',
    evidenceQuote:
      'Tesla extended Cybertruck production at Giga Texas through the end of summer 2027 to manage its order backlog before aggressively pivoting the facility capacity toward high-volume Cybercab autonomous vehicle production.',
    evidenceTranslation:
      '特斯拉将得州超级工厂的 Cybertruck 生产延长至 2027 年夏末以消化订单积压，随后将把该工厂的核心产能大举转向 Cybercab 无人驾驶出租车规模化量产。',
    viewpointType: 'prediction',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '得州工厂从传统纯电皮卡向专用无人出租车产线的切换节点，直接决定了特斯拉 2027 下半年 Robotaxi 车队放量斜率。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-11' },
  },

  // ── 9–12 个月（2027-09-02 ~ 2027-12-01） ──
  {
    leaderName: 'Ben Snider',
    platform: 'news',
    sourceUrl: 'https://www.goldmansachs.com/insights/articles/us-stocks-predicted-to-extend-historic-rally-as-gains-moderate',
    sourceTitle: 'US Stocks Are Predicted to Extend Their Historic Rally as Gains Moderate',
    publishedAt: '2026-11-19T14:00:00Z',
    summary: '高盛首席美股策略师 Ben Snider 发布 2027 展望，给出标普 500 指数未来 12 个月目标点位 8,700 点（预计总回报约 17%–18%），判断美股牛市将步入第五年，但回报将主要由企业盈利增长而非估值扩张驱动。',
    evidenceQuote:
      'Goldman Sachs Research, led by Chief U.S. Equity Strategist Ben Snider, set a 12-month S&P 500 target of 8,700, expecting the bull market to extend into a fifth consecutive year driven primarily by corporate earnings growth.',
    evidenceTranslation:
      '由首席美股策略师 Ben Snider 领衔的高盛研究团队将标普 500 指数未来 12 个月目标定为 8,700 点，预计牛市将延续至第五年，且主要依靠企业盈利增长而非估值扩张驱动。',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '高盛预计随着 AI 资本开支增速趋于温和，标普 500 EPS 增速将从 2026 年的高位回落至 2027 年的稳健区间，市场主线由算力基建向广泛应用企业与回购龙头扩散。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-19' },
  },
  {
    leaderName: 'Dubravko Lakos-Bujas',
    platform: 'news',
    sourceUrl: 'https://investinglive.com/stock-market-update/jpmorgan-s-8-200-s-p-500-target-for-2027-sits-below-peers-as-fed-risk-tempers-ai-upside/',
    sourceTitle: "JPMorgan's 8,200 S&P 500 target for 2027 sits below peers as Fed risk tempers AI upside",
    publishedAt: '2026-11-24T13:30:00Z',
    summary: '摩根大通全球市场策略主管 Dubravko Lakos-Bujas 给出未来 12 个月标普 500 目标点位 8,200 点（显著低于高盛与摩根士丹利的 8,700 点），认为 AI 超级周期依然完好且 EPS 可增约 15% 至 430 美元，但美联储政策风险压制估值上限。',
    evidenceQuote:
      "JPMorgan's global markets strategy team led by Dubravko Lakos-Bujas set a 12-month S&P 500 target of 8,200 on roughly 15% EPS growth to $430, arguing the AI supercycle remains intact while Fed policy risk tempers upside.",
    evidenceTranslation:
      '由 Dubravko Lakos-Bujas 领衔的摩根大通全球市场策略团队将标普 500 未来 12 个月目标定为 8,200 点（基于每股收益增长约 15% 至 430 美元），认为 AI 超级周期依然完好，但美联储政策风险限制了估值上行空间。',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '高通胀粘性与利率路径不确定性令 19 倍前瞻市盈率成为合理中枢，使摩根大通在华尔街大行中维持相对审慎的 2027 基准定位。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-24' },
  },

  // ── 1–3 年（2027-12-02 ~ 2029-12-01） ──
  {
    leaderName: 'Ed Yardeni',
    platform: 'news',
    sourceUrl: 'https://www.tradingview.com/news/seekingalpha:b9880cb97094b:0-the-s-p-500-is-still-in-a-bull-market-despite-recent-volatility-ed-yardeni/',
    sourceTitle: 'The S&P 500 Is Still in a Bull Market Despite Recent Volatility — Ed Yardeni',
    publishedAt: '2026-11-30T15:00:00Z',
    summary: '华尔街资深策略师埃德·亚德尼坚持“咆哮的 2020 年代”牛市框架，直言美国经济“完全看不到衰退迹象”，预计标普 500 指数到 2027 年底将攀升至 8,500 至 9,000 点，位居华尔街最乐观阵营。',
    evidenceQuote:
      'Ed Yardeni maintained his Roaring 2020s thesis with no recession in sight, projecting the S&P 500 will reach 8,500 to 9,000 by the end of 2027.',
    evidenceTranslation:
      '埃德·亚德尼重申“咆哮的 2020 年代”论断并强调眼前并无衰退迹象，预计标普 500 指数将在 2027 年底前升至 8,500 至 9,000 点。',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '科技板块阶段性回调反而出清了过度拥挤的投机仓位，而由 AI 与自动化支撑的企业生产率扩张将延续牛市主升浪。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-11-30' },
  },
  {
    leaderName: 'Lip-Bu Tan',
    platform: 'filing',
    sourceUrl: 'https://d1io3yog0oux5.cloudfront.net/_ae41de1e3c92a2d70014908a6d92f612/intel/db/887/9273/prepared_remarks/Q3%2726_Prepared_Remarks.pdf',
    sourceTitle: 'Intel Q3 2026 Earnings Prepared Remarks — CEO Lip-Bu Tan Server CPU & 14A Roadmap',
    publishedAt: '2026-10-29T20:00:00Z',
    summary: '英特尔 CEO 陈立武在 2026 年第三季度业绩说明会上预测，受智能体 AI 与推理编排需求爆发拉动，全行业服务器 CPU 出货量将在 2026 年和 2027 年连续保持 30% 以上高速增长，AI 集群中 CPU 与 GPU 配比正趋近 1:1，同时 14A 制程将于 2027 年进入风险试产。',
    evidenceQuote:
      'Driven by agentic AI and inference orchestration, Intel expects industry server CPU units to grow by more than 30% in both 2026 and 2027, while Intel 14A prepares for risk production in 2027 ahead of high-volume manufacturing in 2028.',
    evidenceTranslation:
      '受智能体 AI 与推理编排浪潮推动，英特尔预计全行业服务器 CPU 出货量将在 2026 年与 2027 年均实现超 30% 增长；与此同时，Intel 14A 制程正推进于 2027 年启动风险试产、2028 年迈向大规模量产。',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '多智能体工具调用、沙盒执行与海量数据预处理使传统以纯 GPU 为中心的训练架构重新转向 CPU+GPU 均衡配比。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-10-29' },
  },
  {
    leaderName: 'TM Roh',
    platform: 'news',
    sourceUrl: 'https://english.hani.co.kr/arti/english_edition/e_business/1289770.html',
    sourceTitle: 'Samsung to deploy humanoid robots in production lines by latter half of 2027',
    publishedAt: '2026-11-30T08:00:00Z',
    summary: '三星电子披露其自研人形机器人落地路径：先于 2027 年下半年导入家电、电视与智能手机等自有制造及物流产线开展概念验证，并计划在 2027 年底建成试产线，朝 2030 年全面自治工厂迈进。',
    evidenceQuote:
      'Samsung plans to deploy its humanoid robots directly into its own manufacturing and logistics lines in the second half of 2027 and establish a pilot mass-production line by the end of 2027.',
    evidenceTranslation:
      '三星计划于 2027 年下半年将自研人形机器人直接部署至自有制造与物流产线进行验证，并力争在 2027 年底前建成试点量产线。',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '利用内部庞大的消费电子产线作为高密度训练场，能加速人形机器人运动控制与灵巧手良率迭代并降低早期商业化风险。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-30' },
  },
  {
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl: 'https://timeline.sohu.com/news/UrwHBv1X7f',
    sourceTitle: '雷军官宣，2027年小米汽车将登陆欧洲',
    publishedAt: '2026-11-30T09:00:00Z',
    summary: '雷军及小米高管团队确认，小米汽车将于 2027 年下半年正式开启全球化出海，首批登陆以德国为核心的欧洲、东南亚及中东 14 个左舵国家，并已提前与多家欧洲百年汽车经销商集团签约铺设渠道。',
    evidenceQuote:
      '小米汽车按照既定规划将于 2027 年下半年正式登陆海外市场，首批重点布局欧洲、东南亚等区域的 14 个左舵国家，并以德国作为欧洲首站正面迎战国际传统巨头。',
    evidenceTranslation:
      '小米汽车已明确将于 2027 年下半年正式进入海外市场，首批覆盖含德国在内的欧洲及东南亚 14 个左舵国家，直接以高标准在汽车工业腹地建立品牌认知。',
    viewpointType: 'prediction',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '国内产能与交付体系跑通后，借助小米既有海外品牌势能与欧洲头部经销商网络切入中高端电动车增量市场。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-11-30' },
  },
  {
    leaderName: 'Jensen Huang',
    platform: 'news',
    sourceUrl: 'https://www.hindustantimes.com/world-news/us-news/nvidia-plans-2027-spacex-launch-for-kyber-galaxy-ai-system-with-72-rubin-gpus-for-space-data-centres-101796130499521.html',
    sourceTitle: 'Nvidia plans 2027 SpaceX launch for Kyber Galaxy AI system with 72 Rubin GPUs for space data centres',
    publishedAt: '2026-12-01T04:00:00Z',
    summary: '英伟达联合 SpaceX 推出面向轨道数据中心的紧凑型太空级超算平台 Kyber Galaxy（集成 72 颗 Rubin GPU 与 36 颗 Vera CPU、重约半吨、抗辐射且采用太阳能供电与液冷散热），瞄准 2027 年搭乘 SpaceX 可复用火箭发射入轨。',
    evidenceQuote:
      'Nvidia unveiled Kyber Galaxy, a compact space-optimized Vera Rubin NVL72 supercomputer co-designed with SpaceX featuring 72 Rubin GPUs and 36 Vera CPUs, with an official orbital launch target set for 2027.',
    evidenceTranslation:
      '英伟达发布与 SpaceX 联合设计的紧凑型太空优化版 Vera Rubin NVL72 超算平台 Kyber Galaxy（配备 72 颗 Rubin GPU 与 36 颗 Vera CPU），官方设定于 2027 年发射入轨。',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '地面电网与土地瓶颈正倒逼算力巨头探索近地轨道太阳能与辐射散热算力集群，SpaceX 可复用发射成本下降令太空算力首次具备工程试水可行性。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-12-01' },
  },
  {
    leaderName: 'Sam Altman',
    platform: 'news',
    sourceUrl: 'https://fortune.com/2026/09/15/sam-altman-says-openai-ipo-window-pushed-2027-but-markets-arent-the-culprit/',
    sourceTitle: 'Sam Altman says OpenAI’s IPO window has been pushed to 2027—but markets aren’t the culprit',
    publishedAt: '2026-09-15T14:00:00Z',
    summary: '山姆·奥特曼公开确认 OpenAI 的潜在首次公开募股（IPO）时间窗口已顺延至 2027 年，并强调推迟原因并非资本市场情绪，而是公司自身组织架构与上市筹备节奏安排。',
    evidenceQuote:
      "Sam Altman signaled that OpenAI's potential IPO window has been pushed to 2027, emphasizing that internal readiness rather than capital market conditions drove the timeline shift.",
    evidenceTranslation:
      '山姆·奥特曼释放信号称 OpenAI 的潜在 IPO 窗口已推迟至 2027 年，并强调驱动时间表调整的是内部筹备进度而非资本市场环境。',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '万亿级算力资本开支需求叠加公司治理与营利实体重组收尾，使 OpenAI 需要在 2027 年对接全球公开资本市场。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-09-15' },
  },
  {
    leaderName: 'Sundar Pichai',
    platform: 'news',
    sourceUrl: 'https://cryptobriefing.com/sundar-pichai-google-compute-2027-challenge/',
    sourceTitle: 'Google CEO Sundar Pichai says securing compute for 2027 is incredibly difficult',
    publishedAt: '2026-10-21T16:00:00Z',
    summary: '谷歌 CEO 桑达尔·皮查伊直言，由于数据中心电力、芯片与基建均需提前数年规划，2027 年谷歌云将“极难”承接计划外的新增大规模算力需求，印证前沿 AI 基础设施仍处于长期硬紧缺周期。',
    evidenceQuote:
      'Google CEO Sundar Pichai noted that infrastructure is planned years in advance, making it incredibly difficult for Google Cloud to accommodate new, unpredicted customer requests for major compute allocations in 2027.',
    evidenceTranslation:
      '谷歌 CEO 桑达尔·皮查伊指出，云基础设施需要提前数年规划，这使得谷歌云在 2027 年极难承接客户新增的、计划外的大规模算力分配请求。',
    viewpointType: 'judgment',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '从变电站审批、TPU 封装产能到数据中心土建的长交付周期，使 2027 年全球顶级云算力供给几乎已被提前锁定。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-10-21' },
  },
  {
    leaderName: 'Andy Jassy',
    platform: 'news',
    sourceUrl: 'https://fortune.com/2026/07/30/andy-jassy-amazon-capex-demand-aws-pga-tour/',
    sourceTitle: 'Andy Jassy on Amazon Capex and Doubling AWS Power & Compute Capacity by End of 2027',
    publishedAt: '2026-07-30T18:00:00Z',
    summary: '亚马逊 CEO 安迪·贾西表示 AWS 云与 AI 算力需求持续爆棚，公司正按计划大力加码资本开支，确保在 2027 年底前将 AWS 数据中心电力与计算总容量较 2025 年基准翻倍。',
    evidenceQuote:
      'Amazon CEO Andy Jassy confirmed that AWS remains on track to double its overall power and compute capacity by the end of 2027 compared to 2025 levels to keep pace with surging AI and cloud demand.',
    evidenceTranslation:
      '亚马逊 CEO 安迪·贾西确认，为跟上激增的 AI 与云计算需求，AWS 正按既定节奏推进在 2027 年底前将电力与计算总容量较 2025 年水平翻倍。',
    viewpointType: 'prediction',
    domainTag: '电力与电网',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '电力接入与数据中心吞吐量已成为决定云巨头未来三年 AI 市场份额的核心物理约束。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-07-30' },
  },
  {
    leaderName: 'Tekedra Mawakana',
    platform: 'news',
    sourceUrl: 'https://www.just-auto.com/news/waymo-to-launch-robotaxi-service-in-japan-in-2027/',
    sourceTitle: 'Waymo to launch robotaxi service in Japan in 2027',
    publishedAt: '2026-09-16T11:00:00Z',
    summary: 'Waymo 联席 CEO 特凯德拉·马瓦卡纳推动海外扩张提速，携手日本打车平台 GO 与日本交通株式会社宣布将于 2027 年在东京核心区域推出全无人 L4 级商业自动驾驶出租车服务。',
    evidenceQuote:
      'Waymo, in partnership with Japanese ride-hailing app GO and taxi operator Nihon Kotsu, announced plans to launch a fully unmanned Level 4 commercial robotaxi service in Tokyo in 2027.',
    evidenceTranslation:
      'Waymo 宣布与日本网约车平台 GO 及出租车运营商日本交通合作，计划于 2027 年在东京推出全无人 L4 级商业自动驾驶出租车服务。',
    viewpointType: 'prediction',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '日本老龄化导致的严重司机短缺与高客单价城市出行环境，使东京成为 Waymo 验证左舵向国际右舵市场复制的标杆样本。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2026-09-16' },
  },
  {
    leaderName: 'Fatih Birol',
    platform: 'news',
    sourceUrl: 'https://www.aa.com.tr/en/energy/general/iea-chief-expects-energy-crisis-to-persist-into-2027/60445',
    sourceTitle: 'IEA chief expects energy crisis to persist into 2027',
    publishedAt: '2026-11-25T12:00:00Z',
    summary: '国际能源署（IEA）署长法提赫·比罗尔警告，受地缘冲突与霍尔木兹海峡等关键航道扰动影响，他目前看不到全球能源市场在 2027 年恢复正常的现实路径，能源安全冲击将持续外溢至整个 2027 年。',
    evidenceQuote:
      'IEA Executive Director Fatih Birol stated that he sees no credible pathway for global energy markets to normalize in 2027, warning that the impacts of the ongoing energy crisis will persist into 2027.',
    evidenceTranslation:
      '国际能源署署长法提赫·比罗尔表示，他看不到全球能源市场在 2027 年恢复正常的可信路径，并警告当前能源危机的冲击将延续至 2027 年。',
    viewpointType: 'prediction',
    domainTag: '能源',
    timeHorizon: '1y',
    targetYear: 2027,
    reasoningPremise: '关键产油与液化天然气运输咽喉通道风险叠加能源资本开支周期滞后，使全球油气与电力价格弹性居高不下。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-11-25' },
  },
  {
    leaderName: 'Sanjay Mehrotra',
    platform: 'news',
    sourceUrl: 'https://finance.biggo.com/news/1210d313-352f-4f73-8fe3-3c1581a00280',
    sourceTitle: 'Micron CEO Says Memory Supply Will Be Much Tighter in 2027 and 2028 Than in 2026',
    publishedAt: '2026-11-19T11:00:00Z',
    summary: '美光科技 CEO 桑杰·梅赫罗特拉警告，在 AI 集群对高带宽内存（HBM）与先进 DRAM 的吞噬效应下，2027 年与 2028 年的内存供需将比 2026 年显著更趋紧张，美光 2027 年产能已有 75% 提前售罄。',
    evidenceQuote:
      'Micron CEO Sanjay Mehrotra stated that memory supply-demand conditions in 2027 and 2028 will be much tighter than in 2026, noting that 75% of Micron’s 2027 production capacity is already sold out.',
    evidenceTranslation:
      '美光 CEO 桑杰·梅赫罗特拉表示，2027 年与 2028 年的内存供需状况将比 2026 年更加紧张，并透露美光 2027 年的产能中已有 75% 售罄。',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: 'HBM 高堆叠工艺消耗数倍于常规 DRAM 的晶圆面积，而新建洁净室产能释放存在多年滞后期，令存储周期从强周期转向长景气紧缺。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-11-19' },
  },

  // ── 5–10 年（2031-12-02 ~ 2036-12-01） ──
  {
    leaderName: 'Demis Hassabis',
    platform: 'interview',
    sourceUrl: 'https://www.gsb.stanford.edu/insights/demis-hassabis-thinks-were-foothills-singularity',
    sourceTitle: "Demis Hassabis Thinks We're in the 'Foothills of the Singularity'",
    publishedAt: '2026-04-30T16:00:00Z',
    summary: 'Google DeepMind CEO 戴密斯·哈萨比斯在斯坦福商学院访谈中指出，人类正身处“奇点的山麓”，重申通用人工智能（AGI）有望在未来 5 至 10 年（2031–2036）内实现，并将新药研发等科学发现周期从 10 年压缩至数周或数月。',
    evidenceQuote:
      'Demis Hassabis maintained that humanity is standing in the foothills of the singularity and expects AGI to arrive within the next 5 to 10 years, shrinking drug discovery timelines from a decade down to weeks or months.',
    evidenceTranslation:
      '戴密斯·哈萨比斯指出人类正站在“奇点的山麓”，预计通用人工智能（AGI）将在未来 5 至 10 年内到来，并把药物研发周期从十年压缩至数周或数月。',
    viewpointType: 'prediction',
    domainTag: '医药与生命科学',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '沿袭 AlphaFold 范式，把强化学习、世界模型与生物物理仿真深度融合，能够把试错密集型的分子与材料发现转化为可计算搜索问题。',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-04-30' },
  },
  {
    leaderName: 'Sam Altman',
    platform: 'interview',
    sourceUrl: 'https://fortune.com/article/openai-sam-altman-gen-alpha-working-in-space-well-paid-jobs/',
    sourceTitle: 'OpenAI CEO Sam Altman Predicts New Space Exploration Careers by 2035',
    publishedAt: '2025-12-23T15:00:00Z',
    summary: '山姆·奥特曼展望未来十年就业形态，预测到 2035 年人工智能对传统脑力与体力工作的深度重构将催生全新高薪职业疆域，届时毕业的年轻一代有望投身太阳系探索与太空经济等前沿岗位。',
    evidenceQuote:
      'Sam Altman predicted that by 2035, radical AI-driven transformation of work will create entirely new, well-paid career frontiers for graduates, including jobs in solar system exploration and space industries.',
    evidenceTranslation:
      '山姆·奥特曼预测，到 2035 年由 AI 引发的深刻工作变革将为届时的毕业生开辟全新高薪职业前沿，甚至包括太阳系探索与太空产业相关岗位。',
    viewpointType: 'prediction',
    domainTag: '就业',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '历次技术革命在淘汰旧岗位的同时也以指数级扩大人类经济活动半径，AI 与低成本航天结合将打开地外探索的新型劳动力需求。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2025-12-23' },
  },
  {
    leaderName: 'Jensen Huang',
    platform: 'interview',
    sourceUrl: 'https://www.entrepreneur.com/business-news/nvidia-ceo-jensen-huang-on-his-vision-for-the-next-decade/486370',
    sourceTitle: 'Nvidia CEO Jensen Huang on His Vision for the Next Decade',
    publishedAt: '2025-01-30T14:00:00Z',
    summary: '黄仁勋提出 AI 发展的“两个十年”分野：过去十年是攻克深度学习与大模型的“AI 基础科学十年”，而未来 10 年（至 2035 年）将全面进入“应用科学十年”，AI 将彻底渗透数字生物学、气候科技、农业、物流与实体制造。',
    evidenceQuote:
      'While the previous decade focused on advancing the science of AI, Jensen Huang asserted that over the next 10 years AI will shift decisively into applied science across digital biology, climate tech, agriculture, logistics, and manufacturing.',
    evidenceTranslation:
      '黄仁勋断言，过去十年聚焦于推进 AI 本身的科学，而未来 10 年 AI 将决定性地转向应用科学，全面渗透数字生物学、气候科技、农业、物流与制造业。',
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '基础模型能力跨过工业可用门槛后，真正的万亿级价值增量将来自于把 AI 工厂嵌入实体产业核心生产流程。',
    dateDetails: { kind: 'first_published', firstPublishedOn: '2025-01-30' },
  },
];
