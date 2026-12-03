import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CryptoLeaderSeed } from './seedCryptoLeaders.ts';

/**
 * Wave 4 frontier forecast expansion:
 * - 2 iconic home-robotics & robotics-realist leaders (Bernt Børnich of 1X Technologies,
 *   Rodney Brooks of MIT / Robust.AI) bringing total leaders from 80 -> 82.
 * - 34 web-verified, canonical-URL dated records covering:
 *   1) Home & consumer humanoid robots (from 0 -> 9 forecasts, bullish + cautious)
 *   2) Embodied AI & humanoid commercialization (filling 3m / 6m / 9m / 12m / 5y)
 *   3) AGI & superintelligence timelines (bullish + skeptical counter-voices)
 *   4) Semiconductors & AI compute infrastructure (NVIDIA / AMD / Broadcom / Intel / Micron / ASML / AWS / OpenAI)
 *   5) Physical AI & agentic monetization milestones
 */
export const FORECAST_WAVE4_LEADERS: CryptoLeaderSeed[] = [
  {
    name: 'Bernt Børnich',
    nameCn: '伯恩特·博尼奇',
    title: '创始人兼 CEO',
    company: '1X Technologies',
    category: '具身智能与硬件',
    avatarInitials: 'BB',
    avatarTone: 'bg-zinc-800 text-white',
    xHandle: '1x_tech',
    youtubeKeywords: ['Bernt Bornich 1X NEO', '1X Technologies NEO home robot'],
    coreValues: [
      {
        title: '家用人形机器人以「物理安全与柔性驱动」为第一性原理',
        detail: '放弃高刚性工业液压/齿轮路线，通过肌腱驱动与轻量化柔性机身（30公斤级）解决家庭人机近距离协作的安全底线。',
        frequency: '2024–2026 NEO 发布会与工程访谈核心理念',
      },
      {
        title: '消费级家用落地必须靠真实家庭数据飞轮与大规模制造',
        detail: '认为人形机器人真正的瓶颈不是实验室演示，而是大规模量产制造能力以及让机器人走进真实家庭持续积累长尾家务数据。',
        frequency: '2025–2026 NEO 工厂与交付公开信高频重申',
      },
      {
        title: '世界模型与人机协同演进替代纯脚本控制',
        detail: '结合 Redwood 端到端世界模型与早期专家远程协助模式，推动家用机器人从单一任务向通用家务自主执行演进。',
        frequency: '2025–2026 产品技术路线图主线',
      },
    ],
  },
  {
    name: 'Rodney Brooks',
    nameCn: '罗德尼·布鲁克斯',
    title: '联合创始人兼 CTO / MIT 荣休教授',
    company: 'Robust.AI / MIT',
    category: '具身智能与硬件',
    avatarInitials: 'RB',
    avatarTone: 'bg-stone-700 text-white',
    xHandle: 'rodneyabrooks',
    youtubeKeywords: ['Rodney Brooks humanoid robots', 'Rodney Brooks robotics dexterity'],
    coreValues: [
      {
        title: '反对将「演示表现」混同于「真实环境通用能力」',
        detail: '长期批评审视 AI 与机器人泡沫的经典误区，指出实验室剪辑演示与真实家庭、工厂中的高可靠泛化之间存在数个数量级鸿沟。',
        frequency: '2018–2026 个人技术博客与年度预测复盘核心主题',
      },
      {
        title: '灵巧操作取决于触觉传感与物理交互，而非单纯看视频学习',
        detail: '强调人类双手的灵巧性高度依赖高密度触觉、力反馈与本体感知，仅靠海量人类视频数据训练大模型无法教会机器人真正的物理灵巧性。',
        frequency: '2025–2026 机器人灵巧性专题长文核心论点',
      },
      {
        title: '形态服从功能：实用机器人终将超越双足人形执念',
        detail: '认为在家庭与商业场景中，轮式底盘、多臂协同与专用传感组合在安全性、成本和载荷效率上远优于勉强模仿人类的双足构造。',
        frequency: '数十年 MIT CSAIL、iRobot 与 Robust.AI 工程实践一贯立场',
      },
    ],
  },
];

export const FRONTIER_FORECAST_WAVE4_SOURCES: CoverageSource[] = [
  // =========================================================================
  // 1. 家庭机器人 / 消费级家用机器人（从 0 -> 9 条，含乐观派与冷静/质疑派）
  // =========================================================================
  {
    leaderName: 'Bernt Børnich',
    publishedAt: '2025-10-28',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '1X 官方发布公告 · NEO 家用人形机器人开放预订与 2026 交付计划',
    sourceUrl: 'https://www.1x.tech/discover/neo-home-robot',
    domainTag: '具身智能',
    summary: '1X 创始人博尼奇宣布面向消费者的家用人形机器人 NEO 开放预订，2 万美元早鸟版优先计划于 2026 年率先向美国消费者家庭交付。',
    evidenceQuote:
      'NEO is now available for pre-order, with first orders shipping to consumer homes in 2026. Customers interested in being among the first can purchase Early Access for $20,000, which includes priority delivery in 2026.',
    evidenceTranslation:
      'NEO 现已开放预订，首批订单将于 2026 年发往消费者家庭。希望首批体验的用户可以 20,000 美元购买早鸟版，享有 2026 年优先交付权益。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '通过 30 公斤轻量化肌腱驱动机身、2 万美元早鸟直购及 499 美元/月订阅双轨定价，率先撬动消费级家用人形机器人商业闭环。',
  },
  {
    leaderName: 'Bernt Børnich',
    publishedAt: '2026-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '1X 官方博客 · NEO 工厂投产进展与首批一万台家用交付冲刺',
    sourceUrl: 'https://www.1x.tech/discover/neo-factory',
    domainTag: '具身智能',
    summary: '博尼奇披露 NEO 发布仅 5 天即订满未来一年全部 10,000 台产能，团队正依托加州自有工厂全力兑现一年内向首批家用客户门前交付的承诺。',
    evidenceQuote:
      'On October 28th, we launched NEO to the world and booked out our entire production capacity for the next year in just 5 days (10,000 NEOs). It created a community of early customers that trust us to deliver the world\'s first home humanoid to their doorstep.',
    evidenceTranslation:
      '10 月 28 日我们向全球发布 NEO，仅用 5 天就订满了未来一年的全部产能（10,000 台）。这建立了一批信任我们能将全球首款家用人形机器人送到家门口的早期客户群体。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '家用人形机器人的核心门槛正从实验室原型转向垂直整合工厂的良率、装配节拍与规模化交付能力。',
  },
  {
    leaderName: 'Brett Adcock',
    publishedAt: '2026-11-16',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'BigGo 财经报道 · Figure CEO 谈内存瓶颈与 2027 年 5 月陌生家庭家务路线图',
    sourceUrl: 'https://finance.biggo.com/news/529cef7b6b5c6050',
    domainTag: '具身智能',
    summary: 'Figure 创始人阿德科克提出，预计到 2027 年 5 月前后，Figure 人形机器人将能够在从未见过的陌生家庭环境中持续执行数小时的家务工作。',
    evidenceQuote:
      'Figure outlines a timeline in which Figure robots perform hours-long household work in homes they have never seen by around May 2027.',
    evidenceTranslation:
      'Figure 给出的时间表预计，到 2027 年 5 月前后，Figure 机器人将能够在它们从未见过的陌生家庭中持续执行长达数小时的家务工作。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '依托 BotQ 量产线与 Helix 视觉-语言-动作端到端大模型迭代，推动家庭机器人跨过零样本陌生环境泛化门槛。',
  },
  {
    leaderName: 'Elon Musk',
    publishedAt: '2026-01-22',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Fox Business 报道 · 马斯克达沃斯论坛称 2027 年底前向公众开售 Optimus 家用机器人',
    sourceUrl: 'https://www.foxbusiness.com/economy/elon-musk-says-tesla-likely-sell-humanoid-robots-end-next-year',
    domainTag: '具身智能',
    summary: '马斯克在达沃斯世界经济论坛预测，特斯拉预计到 2027 年底将面向公众开售 Optimus 人形机器人，可承担家务、看护儿童与陪伴老人等家用需求。',
    evidenceQuote:
      'By the end of next year, I think we\'ll be selling humanoid robots to the public. That\'s when we\'re confident that it\'s very high reliability, very high safety, and the range of functionality is also very high.',
    evidenceTranslation:
      '我认为到明年年底（2027 年底），我们就会面向公众销售人形机器人。届时我们将确信它具备极高的可靠性、极高的安全性以及极广的功能覆盖范围。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '先在特斯拉工厂内部完成高强度可靠性与安全验证，待通用操作范围和成本曲线成熟后再向个人消费与家庭场景开放。',
  },
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-11-30',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '每日经济新闻 / 网易报道 · 王兴兴第九届中国企业论坛谈家庭机器人临界点',
    sourceUrl: 'https://www.163.com/dy/article/LD1B5LKM0512B07B.html',
    domainTag: '具身智能',
    summary: '王兴兴在第九届中国企业论坛预测，未来 2 至 3 年机器人在家庭场景的落地空间与发展速度可能超过其他行业，核心泛化技术已非常接近临界点。',
    evidenceQuote:
      '未来几年，机器人在家庭场景的落地空间和发展速度，可能会超过其他行业。泛化能力不足，是当前真正困扰机器人大规模推广的问题，但技术已经非常接近临界点。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '家庭场景对标准化硬件和通用操作模型的需求基数最大，一旦跨过陌生环境泛化与末端精度误差临界点，渗透速度将超越工业细分赛道。',
  },
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-07-25',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '世界新闻网转引《时代》周刊封面专访 · 王兴兴估 10 年内人形机器人走入千家万户',
    sourceUrl: 'https://www.worldjournal.com/wj/story/121339/9650378',
    domainTag: '具身智能',
    summary: '宇树科技创始人王兴兴登上《时代》周刊封面并预测，未来 10 年内每个家庭都可能拥有一台小型人形机器人，能够帮忙洗衣、备餐并提供基础家庭护理。',
    evidenceQuote:
      '王兴兴登TIME封面：估10年内走入家庭，每个家庭都可能拥有一台小型机器人，帮忙洗衣、做简单餐饮并提供基本护理。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '消费级硬件成本持续下探叠加大模型语音交互普及，将在十年周期内把家用机器人从极客尝鲜品变为大众家庭常备家电。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '南方都市报 / 搜狐报道 · 第八届小鹏科技日何小鹏谈机器人进家庭时间表',
    sourceUrl: 'https://www.sohu.com/a/1106679485_161795',
    domainTag: '具身智能',
    summary: '何小鹏给出冷静判断：受限于极高的家庭安全下限与复杂手部精细操作门槛，人形机器人更大范围进入家庭场景预计要在 2029 年以后，前期须先从商业导购与工业切入。',
    evidenceQuote:
      '造机器人比造汽车难至少20倍。IRON现阶段更适合让人放心地反复执行稳定、重复的工作，人形机器人更大范围进入家庭预计要在2029年以后。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '家庭环境存在老人、儿童与非结构化易碎物品，对灵巧手控制和安全冗余的要求远高于封闭商业与展厅导览场景。',
  },
  {
    leaderName: 'Rodney Brooks',
    publishedAt: '2025-09-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Rodney Brooks 个人博客长文 · Why Today\'s Humanoids Won\'t Learn Dexterity',
    sourceUrl: 'https://rodneybrooks.com/why-todays-humanoids-wont-learn-dexterity/',
    domainTag: '具身智能',
    summary: '机器人学权威布鲁克斯泼冷水：仅靠海量人类视频训练无法让当前双足人形机器人学会家庭级灵巧操作，15 年后实用机器人虽会普及，但形态既不像今天的双足人形机器人也不像人类。',
    evidenceQuote:
      'We will have plenty of humanoid robots fifteen years from now, but they will look like neither today\'s humanoid robots nor humans.',
    evidenceTranslation:
      '十五年后我们确实会拥有大量所谓「类人/实用」机器人，但它们的外形既不会像今天这些双足人形机器人，也不会像人类自己。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2040,
    reasoningPremise: '人类手指拥有极高密度的触觉与力反馈神经，而当前双足人形机器人既缺乏成熟触觉硬件又存在跌倒碰撞物理安全隐患，轮式多臂架构更具工程现实性。',
  },
  {
    leaderName: 'Zhou Jian',
    publishedAt: '2026-06-30',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '澎湃新闻报道 · 优必选全球发布会周剑公布 U1 系列破万订单与年内交付目标',
    sourceUrl: 'https://www.thepaper.cn/newsDetail_forward_33489679',
    domainTag: '具身智能',
    summary: '优必选董事长周剑发布覆盖家庭、工业、商业「三箭齐发」的全尺寸超仿生人形机器人 U1 系列，首发订单突破 13,361 台并力争 2026 年底前完成首批交付。',
    evidenceQuote:
      '优必选人形机器人产品今年将会三箭齐发，覆盖家庭、工业、商业三层场景；超仿生人形机器人U1系列首发订单突破13,361台，力争年内完成首批交付。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '借助大湾区成熟的核心关节模组与轻量化舵机供应链，以多模态情感交互切入家庭陪伴与商业服务双赛道。',
  },

  // =========================================================================
  // 2. 具身智能与人形机器人商业量产（精准补齐 3m / 6m / 9m / 12m / 5y）
  // =========================================================================
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '南方都市报 / 搜狐报道 · 小鹏科技日公布 IRON 2027 年 1 月启动硬件量产',
    sourceUrl: 'https://www.sohu.com/a/1106679485_161795',
    domainTag: '具身智能',
    summary: '何小鹏在小鹏科技日宣布，自研人形机器人 IRON（小铁）正进入上市准备最后阶段，预计将于 2027 年 1 月正式启动硬件量产。',
    evidenceQuote:
      '目前IRON正在进入上市准备的最后阶段，按照规划，预计2027年1月将进入硬件量产阶段。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '小鹏已建成核心制程自动化率超 80% 的通用人形机器人产线，意在通过率先量产建立真实场景 OTA 迭代飞轮。',
  },
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-11-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'The Middle East Observer 报道 · 三星 RX 机器人事业部定档 2027 年 1 月 CES 首发双足人形机器人',
    sourceUrl: 'https://meobserver.news/technology/2026/11/30/samsung-targets-humanoid-robotics-market-with-first-robot-debut-in-january-2027/',
    domainTag: '具身智能',
    summary: '在三星联席 CEO 卢泰文直接统筹的 RX 机器人事业部推动下，三星已完成内部闭门演示，计划于 2027 年 1 月 CES 正式公开首款双足人形机器人原型。',
    evidenceQuote:
      'Samsung formed the Robotics eXperience (RX) division under co-CEO TM Roh and slated its first bipedal humanoid robot prototype public debut for CES in January 2027.',
    evidenceTranslation:
      '三星在联席 CEO 卢泰文直接领导下组建了 RX 机器人体验事业部，并计划于 2027 年 1 月 CES 展会上首次公开发布其双足人形机器人原型。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '三星将折叠屏精密铰链工程能力与 Rainbow Robotics 控股协同整合，战略重心从消费滚球机器人转向工业与通用双足人形赛道。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '南方都市报 / 搜狐报道 · IRON 人形机器人 2027 Q1 进驻门店实习规划',
    sourceUrl: 'https://www.sohu.com/a/1106679485_161795',
    domainTag: '具身智能',
    summary: '何小鹏明确 IRON 量产后的首个商业化落地节点：2027 年第一季度将率先进入小鹏线下门店担任导购、迎宾与展区导览实习。',
    evidenceQuote:
      '预计2027年1月将进入硬件量产阶段，一季度作为导购进入小鹏门店实习。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '自有汽车零售展厅具备可控空间与高频真实客流交互，是商业服务机器人低风险积累多模态对话与移动数据的理想沙盒。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '南方都市报 / 搜狐报道 · 小鹏 IRON 目标 2027 年 Q2 正式对外发布与商业交付',
    sourceUrl: 'https://www.sohu.com/a/1106679485_161795',
    domainTag: '具身智能',
    summary: '何小鹏宣布小鹏 IRON 人形机器人目标于 2027 年第二季度正式面向外部商业合作伙伴公开发布并开启交付，定价超 30 万元人民币。',
    evidenceQuote:
      '一季度作为导购进入小鹏门店实习，目标于第二季度正式对外发布。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '首批产能约 98% 将面向外部商业合作伙伴销售，验证人形机器人单机毛利与商业服务场景 ROI。',
  },
  {
    leaderName: 'Brett Adcock',
    publishedAt: '2026-11-16',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'BigGo 财经报道 · Figure 计划 2027 年夏季启动 Helix 十亿美元级具身训练',
    sourceUrl: 'https://finance.biggo.com/news/529cef7b6b5c6050',
    domainTag: '具身智能',
    summary: '阿德科克透露，Figure 已签下十万卡级 GPU 算力合作，计划于 2027 年夏季在 Helix 具身大模型上启动十亿美元级超大规模训练。',
    evidenceQuote:
      'Billion-dollar training runs on the Helix model arrive by summer 2027, backed by a 100,000-GPU compute deal.',
    evidenceTranslation:
      '在十万张 GPU 算力协议的支撑下，Helix 具身模型的十亿美元级训练任务将于 2027 年夏季到来。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '具身智能正复刻大语言模型的 Scaling Law 路径，当千台级真实机器人采集数据汇入十万卡集群后，通用操作能力有望跃升。',
  },
  {
    leaderName: 'Elon Musk',
    publishedAt: '2026-10-21',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Benzinga 报道 · 特斯拉 Q3 2026 财报会马斯克谈 Optimus 弗里蒙特产线爬坡节奏',
    sourceUrl: 'https://www.benzinga.com/news/26/11/63702507/elon-musk-says-tesla-will-probably-rent-optimus-robots-5x-more-productive-than-humans-since-they-never-take-vacations-bathroom-breaks-or-eat',
    domainTag: '具身智能',
    summary: '马斯克在特斯拉 2026 Q3 财报电话会披露，弗里蒙特工厂已启动 Optimus 高产量产线早期生产，但爬坡至周产 2 万台规模至少需要一年或更长时间（2027 年 10 月后）。',
    evidenceQuote:
      'We have started what I\'d call early production on our high-volume line in Fremont, though scaling up to a rate of roughly 20,000 units a week will take at least a year, maybe a little longer.',
    evidenceTranslation:
      '我们已经在弗里蒙特的高产量产线上启动了早期生产，但要爬坡至每周约 2 万台的产出节拍，至少还需要一年、甚至更长一点时间。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '将原 Model S/X 产线改造为 Optimus 专用产线后，核心制约在于全新自研灵巧手与执行器供应链的极速爬坡。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-12-01',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '凤凰网转引彭博专访 · 何小鹏预测 3 到 5 年内人形机器人利润将超越汽车主业',
    sourceUrl: 'https://original.ifeng.com/c/8yX3r71zIMW',
    domainTag: '具身智能',
    summary: '何小鹏在接受彭博社采访时作出大胆商业预测：未来 3 到 5 年内，小鹏人形机器人业务所创造的利润有望超越小鹏的汽车主业。',
    evidenceQuote:
      '何小鹏表示，未来3到5年小鹏人形机器人赚的钱将超过汽车主业，人形机器人业务的利润将在三至五年内超越汽车业务。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '人形机器人面向全球商业与工业劳动力替代市场，定价与软件订阅毛利率空间远高于激烈价格战中的整车制造。',
  },

  // =========================================================================
  // 3. AGI / 超级智能与 AI 演进时间表（激进派 vs 冷静科研派全面对照）
  // =========================================================================
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-01-21',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'MedPath Trial 报道 · 哈萨比斯达沃斯论坛称 Isomorphic Labs 首批 AI 新药力争 2026 年底进临床',
    sourceUrl: 'https://trial.medpath.com/news/isomorphic-labs-pushes-back-ai-designed-drug-clinical-trials-to-2026',
    domainTag: '医药与生命科学',
    summary: 'DeepMind CEO 哈萨比斯在达沃斯世界经济论坛更新进度，预计旗下 Isomorphic Labs 由 AI 设计的首批新药有望在 2026 年底前正式进入人体临床试验。',
    evidenceQuote:
      'With our spin-out company Isomorphic, I think we will hopefully have some AI-designed drugs in the clinic trials by the end of the year — that\'s the plan.',
    evidenceTranslation:
      '依托我们分拆成立的 Isomorphic 公司，我认为我们有望在年底前（2026 年底）让部分由 AI 设计的药物进入临床试验——这就是我们的计划。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: 'AlphaFold 3 级别生物分子相互作用预测模型正从靶点结构解析走向成药性优化与临床前毒理验证闭环。',
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2026-01-26',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Dario Amodei 署名长文 · The Adolescence of Technology',
    sourceUrl: 'https://darioamodei.com/essay/the-adolescence-of-technology',
    domainTag: 'AI与世界模型',
    summary: 'Anthropic CEO 阿莫代伊在 2026 年长文中预警，约在 2027 年前后，某处数据中心就可能涌现相当于 5,000 万名远超诺奖得主与顶尖专家的强 AI「天才国家」。',
    evidenceQuote:
      'Suppose a literal "country of geniuses" were to materialize somewhere in the world in ~2027. Imagine, say, 50 million people, all of whom are much more capable than any Nobel Prize winner, statesman, or technologist.',
    evidenceTranslation:
      '设想大约在 2027 年，世界某处真正出现一个字面意义上的「天才国家」：想象一下 5,000 万人，其中每一个人的能力都远超任何诺贝尔奖得主、政治家或技术专家。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '强化学习推理扩展与百万卡算力集群叠加，将使超越人类顶尖专家的认知劳动力在极短时间窗口内成千万倍复制。',
  },
  {
    leaderName: 'Sam Altman',
    publishedAt: '2025-10-28',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'TechCrunch 报道 · 奥尔特曼直播公布 OpenAI 2028 年 3 月打造全自主 AI 科研员路线图',
    sourceUrl: 'https://techcrunch.com/2025/10/28/sam-altman-says-openai-will-have-a-legitimate-ai-researcher-by-2028/',
    domainTag: 'AI与世界模型',
    summary: 'OpenAI CEO 奥尔特曼在官方直播中给出明确内部研发里程碑：预计 2026 年 9 月实现实习生级 AI 科研助手，到 2028 年 3 月有望拥有真正意义上的全自主 AI 科研员。',
    evidenceQuote:
      'We think it is plausible that by September of next year, we have an intern-level AI research assistant and that by March 2028, we have a legitimate AI researcher.',
    evidenceTranslation:
      '我们认为这是可行的：到明年 9 月（2026 年 9 月）我们拥有实习生级别的 AI 科研助手，而到 2028 年 3 月，我们拥有真正意义上的 AI 科研员。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '当 AI 能够独立提出科学假说、设计实验并加速 AI 自身算法迭代时，将触发科研生产力的指数级自我强化。',
  },
  {
    leaderName: 'Yann LeCun',
    publishedAt: '2023-12-04',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'THE DECODER 报道 · 杨立昆反击短期 AGI 论调称未来五年显然不会出现 AGI',
    sourceUrl: 'https://the-decoder.com/metas-yann-lecun-says-he-expects-agi-clearly-not-in-the-next-5-years/',
    domainTag: 'AI与世界模型',
    summary: '图灵奖得主杨立昆对硅谷激进 AGI 时间表泼冷水，断言基于现有自回归文本大模型的路线存在根本缺陷，人类级 AGI「显然不会在未来 5 年内（2028 年底前）实现」。',
    evidenceQuote:
      'Yann LeCun says he expects human-level AI or AGI is clearly not in the next 5 years, arguing that pure text LLMs lack physical understanding and planning.',
    evidenceTranslation:
      '杨立昆表示，他预计人类级 AI 或 AGI 显然不会在未来 5 年内到来，认为纯文本大语言模型缺乏物理世界理解与规划能力。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '纯语言预测缺乏持续记忆、物理因果建模与分层规划能力，必须等待新架构范式成熟才能接近人类级智能。',
  },
  {
    leaderName: 'Yann LeCun',
    publishedAt: '2024-10-16',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'TechCrunch 报道 · 杨立昆称世界模型是通往人类级 AI 的关键但可能仍需十年',
    sourceUrl: 'https://techcrunch.com/2024/10/16/metas-ai-chief-says-world-models-are-key-to-human-level-ai-but-it-might-be-10-years-out/',
    domainTag: 'AI与世界模型',
    summary: '杨立昆进一步给出中长期冷静基线：能够理解物理现实并执行复杂规划的世界模型（World Models）才是人类级 AI 的核心，但真正达成该目标可能需要大约 10 年时间（至 2034 年）。',
    evidenceQuote:
      'World models are key to human-level AI, but achieving true human-level intelligence through them might still be 10 years out.',
    evidenceTranslation:
      '世界模型是通往人类级 AI 的关键所在，但通过世界模型真正实现人类级智能可能仍然需要 10 年左右时间。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2034,
    reasoningPremise: '从高维连续视频与感官信号中学会抽象表征预测（JEPA）与目标驱动规划，仍需跨越若干基础科学与架构难关。',
  },
  {
    leaderName: 'Masayoshi Son',
    publishedAt: '2025-09-10',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'CoinGeek 报道 · 孙正义重申比人类聪明一万倍的超级智能（ASI）将在 2035 年实现',
    sourceUrl: 'https://coingeek.com/ai-will-be-10000-times-smarter-than-humans-in-10-years-softbank-ceo/',
    domainTag: 'AI与世界模型',
    summary: '软银集团创始人孙正义给出全球最激进的长期押注之一：定义比人类大脑聪明 10,000 倍的指标为人工超级智能（ASI），并预测其将在 10 年内、即 2035 年前实现。',
    evidenceQuote:
      'In my case, I define ASI as being 10,000 times smarter than the human brain. And I predict it will be realized in 2035, which is 10 years from now.',
    evidenceTranslation:
      '就我个人而言，我将 ASI（人工超级智能）定义为比人类大脑聪明 10,000 倍，并且我预测它将在 2035 年——也就是从现在起的 10 年内——得以实现。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '基于芯片算力、能源基础设施（Stargate 级数据中心）与模型智能协同指数复利的极端乐观外推。',
  },
  {
    leaderName: 'Ilya Sutskever',
    publishedAt: '2025-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Dwarkesh Podcast 深度访谈 · 苏茨克维宣告纯扩展时代终结、回归科研时代',
    sourceUrl: 'https://www.youtube.com/watch?v=aR20FWCCjAs',
    domainTag: 'AI与世界模型',
    summary: 'SSI 联合创始人苏茨克维罕见发声：2020–2025 年靠堆算力与数据即可跃升的「扩展时代」已近尾声，行业重新回到「科研时代」，实现具备持续学习能力的超级智能约需 5 至 20 年。',
    evidenceQuote:
      'We are moving back from the age of scaling to the age of research; achieving a genuinely superintelligent continuous-learning system will likely take 5 to 20 years.',
    evidenceTranslation:
      '我们正从纯扩展时代重新回到科研时代；要打造出真正具备持续学习能力的超级智能系统，可能需要 5 到 20 年时间。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2045,
    reasoningPremise: '当前大模型在基准测试分数很高但真实泛化能力仍远逊于人类，必须通过底层范式创新而非简单堆砌预训练算力来突破。',
  },

  // =========================================================================
  // 4. 芯片与算力硬件（NVIDIA / OpenAI / Micron / Broadcom / AWS / AMD / Intel / ASML）
  // =========================================================================
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2025-03-18',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Tom\'s Hardware 报道 · 黄仁勋 GTC 公布 Vera Rubin 2026 年下半年出货路线图',
    sourceUrl: 'https://www.tomshardware.com/pc-components/gpus/nvidia-announces-rubin-gpus-in-2026-rubin-ultra-in-2027-feynam-after',
    domainTag: '半导体与算力基础设施',
    summary: '黄仁勋在 GTC 主题演讲中锁定英伟达「一年一代」架构节奏，确认继 Blackwell 之后的下一代 Vera Rubin 平台定档 2026 年下半年启动出货。',
    evidenceQuote:
      'Nvidia announced that its next-generation Vera Rubin GPU and Vera CPU platform is scheduled to ship in the second half of 2026.',
    evidenceTranslation:
      '英伟达宣布其下一代 Vera Rubin GPU 与 Vera CPU 平台计划于 2026 年下半年启动出货。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '推理思考链（Reasoning）与 Agentic AI 让单次请求算力消耗暴增百倍，迫使英伟达保持年度整机柜架构换代以压低 Token 成本。',
  },
  {
    leaderName: 'Sam Altman',
    publishedAt: '2026-10-06',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'YouTube 现场实录 · 奥尔特曼确认 OpenAI 首代自研定制 AI 芯片 2027 年上半年上线',
    sourceUrl: 'https://www.youtube.com/shorts/7U9dLTLNPIE',
    domainTag: '半导体与算力基础设施',
    summary: '奥尔特曼透露 OpenAI 硬件供应链去单一依赖迎来关键节点，其首代自研定制 AI 芯片预计将于 2027 年上半年正式上线投入算力部署。',
    evidenceQuote:
      'OpenAI\'s custom AI chips come online in the first half of 2027.',
    evidenceTranslation:
      'OpenAI 的自研定制 AI 芯片将于 2027 年上半年上线运行。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '超大体量模型推理开销居高不下，自研专用 ASIC 芯片成为头部前沿实验室对冲通用 GPU 供给与电耗成本的核心抓手。',
  },
  {
    leaderName: 'Sanjay Mehrotra',
    publishedAt: '2026-09-30',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '美光科技 Q4 FY2026 财报高管发言稿 · 梅赫罗特拉谈 HBM4 爬坡与定制 HBM4E',
    sourceUrl: 'https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf',
    domainTag: '半导体与算力基础设施',
    summary: '美光 CEO 梅赫罗特拉在 2026 财年 Q4 财报会上表示，HBM4 产能爬坡进展顺利且正与英伟达联合研发行业首个定制 HBM4E（NVHBM），2027 财年（至 2027 年 8 月）高带宽内存供需将高度紧俏。',
    evidenceQuote:
      'We continue to execute well on our ramp of HBM4. We have a strong roadmap for future HBM products and are proud to be working with NVIDIA on the industry\'s first custom-HBM4E implementation, NVHBM, to be adopted on next generation of GPUs.',
    evidenceTranslation:
      '我们在 HBM4 产能爬坡上继续保持良好执行。我们拥有强劲的后续 HBM 产品路线图，并自豪于正与英伟达合作研发业界首个定制 HBM4E 方案 NVHBM，用于下一代 GPU 平台。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: 'HBM4/HBM4E 相比传统 DRAM 消耗数倍晶圆面积（高 Trade Ratio），在下一代 GPU 机柜放量期直接锁定上游高附加值产能。',
  },
  {
    leaderName: 'Hock Tan',
    publishedAt: '2026-03-04',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'CRN 报道 · 博通 Q1 FY2026 财报会陈福阳给出 2027 年超千亿美元 AI 芯片营收路径',
    sourceUrl: 'https://www.crn.com/news/ai/2026/broadcom-ceo-explains-100b-chip-vision-nvidia-vmware-and-supply-chain-success',
    domainTag: '半导体与算力基础设施',
    summary: '博通 CEO 陈福阳在 2026 财年 Q1 财报电话会给出震撼指引：博通已锁定上游供应链，拥有清晰路径在 2027 财年（截至 2027 年 10 月）仅凭 AI 芯片本身即实现超 1,000 亿美元营收。',
    evidenceQuote:
      'We have a line of sight to achieve AI revenue from chips, just chips, in excess of $100 billion in 2027. We have also secured the supply chain required to achieve this.',
    evidenceTranslation:
      '我们已经有清晰的路径在 2027 年仅靠芯片——仅仅是 AI 芯片业务——实现超过 1,000 亿美元的营收，并且我们已经锁定了实现这一目标所需的供应链。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '谷歌、Meta、OpenAI、Anthropic 等头部云与模型巨头竞相推进百万卡级定制 XPU 集群，引爆定制 ASIC 与以太网交换芯片双轮需求。',
  },
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-10-29',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Network World 报道 · 亚马逊 Q3 2026 财报会贾西宣布 2027 年底前对外开放 Trainium 芯片',
    sourceUrl: 'https://www.networkworld.com/article/4254485/amazon-starts-testing-trainium-outside-aws-as-it-targets-customer-data-centers-in-2027.html',
    domainTag: '半导体与算力基础设施',
    summary: '亚马逊 CEO 贾西在 Q3 2026 财报电话会宣布战略突破：鉴于 Trainium 自研 AI 芯片需求异常强劲，亚马逊计划于 2027 年下半年/底前首次向 AWS 之外的客户私有数据中心提供 Trainium 芯片。',
    evidenceQuote:
      'With Trainium demand so strong, customers continue encouraging us to make it available outside of AWS. We intend to do so late in 2027.',
    evidenceTranslation:
      '由于 Trainium 芯片需求如此强劲，客户持续敦促我们将其开放到 AWS 云之外的环境。我们打算在 2027 年晚些时候实现这一目标。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '云巨头自研芯片从「仅供自有云」走向「跨出公有云直供客户数据中心」，标志 AI 芯片商业竞争全面破壁。',
  },
  {
    leaderName: 'Lisa Su',
    publishedAt: '2026-08-11',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'The Motley Fool 实录 · AMD Q2 2026 财报电话会苏姿丰谈 Helios 与 MI450 2027 加速放量',
    sourceUrl: 'https://www.fool.com/earnings/call-transcripts/2026/08/11/amd-amd-q2-2026-earnings-call-transcript/',
    domainTag: '半导体与算力基础设施',
    summary: 'AMD CEO 苏姿丰在 Q2 2026 财报会表示，随着 Helios 整机柜与 Instinct MI450 系列在大型客户中的部署数量与规模扩大，数据中心 AI 业务将在 2026 年下半年显著增长并在 2027 年进一步加速。',
    evidenceQuote:
      'In data center AI, the growing number and scale of Helios and MI450 Series Instinct deployments position the business for significant growth in the second half of the year with growth accelerating in 2027.',
    evidenceTranslation:
      '在数据中心 AI 领域，Helios 整机柜与 Instinct MI450 系列不断扩大的部署数量和规模，将推动该业务在今年下半年实现显著增长，并在 2027 年进一步加速。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '从单卡 GPU 升级为集成 CPU、GPU、网卡与开放 ROCm 软件栈的整机柜级交付，补齐了 AMD 承接超大规模吉瓦级算力订单的关键拼图。',
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2025-03-18',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Tom\'s Hardware 报道 · 黄仁勋 GTC 公布 Rubin Ultra 2027 下半年及 Feynman 2028 架构路线',
    sourceUrl: 'https://www.tomshardware.com/pc-components/gpus/nvidia-announces-rubin-gpus-in-2026-rubin-ultra-in-2027-feynam-after',
    domainTag: '半导体与算力基础设施',
    summary: '黄仁勋提前揭晓英伟达三年架构演进蓝图：在 2026 年 Rubin 之后，Rubin Ultra（NVL576 机柜）定档 2027 年下半年，而采用 3D 堆叠与定制 HBM 的 Feynman 架构定档 2028 年。',
    evidenceQuote:
      'Rubin Ultra is planned for the second half of 2027, followed by Nvidia\'s next-generation Feynman architecture slated for 2028.',
    evidenceTranslation:
      'Rubin Ultra 计划于 2027 年下半年推出，随后英伟达下一代 Feynman 架构定档 2028 年。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '通过提前三年锁定架构、封装、光互联（CPO）与散热规格，引导全球云厂商与晶圆代工生态提前协同扩产。',
  },
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2026-11-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'DIGITIMES 报道 · 陈立武披露英特尔 18A 良率达 70% 与 14A 2027–2029 代工量产路线',
    sourceUrl: 'https://www.digitimes.com/news/a20261124PD228/intel-amd-production-ceo-2027.html',
    domainTag: '半导体与算力基础设施',
    summary: '英特尔 CEO 陈立武披露 18A 良率已攀升至约 70% 并签下首个外部客户，下一代 14A 节点预计 2027 年下半年启动风险试产、2028 年内部量产并于 2028–2029 年面向外部代工客户量产。',
    evidenceQuote:
      'Intel expects 14A risk production starting in the second half of 2027, internal volume production in 2028, and external foundry customer volume production in 2028 to 2029.',
    evidenceTranslation:
      '英特尔预计 14A 工艺将于 2027 年下半年启动风险试产，2028 年实现内部产品量产，并在 2028 至 2029 年面向外部代工客户实现规模量产。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '依托 18A 良率爬坡重建代工信任，力图在 14A 时代与台积电在先进逻辑制程节奏上基本对齐。',
  },
  {
    leaderName: 'Christophe Fouquet',
    publishedAt: '2026-05-21',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'BigGo 财经报道 · ASML CEO 富凯上调 2030 芯片生态展望至 1.5 万亿美元',
    sourceUrl: 'https://finance.biggo.com/news/xUEtSZ4BDXrLZJaAFz7N',
    domainTag: '半导体与算力基础设施',
    summary: 'ASML CEO 富凯指出，除 AI 算力外，先进机器人与低轨卫星互联网需求正在爆发，芯片短缺将持续多年，全球半导体市场规模到 2030 年有望冲刺 1.5 万亿美元。',
    evidenceQuote:
      'ASML CEO Christophe Fouquet cited AI, robotics, and satellite internet demand as key drivers accelerating chip demand, forecasting the semiconductor market to reach $1.5 trillion by 2030.',
    evidenceTranslation:
      'ASML 首席执行官富凯将 AI、机器人与卫星互联网列为进一步加速芯片需求的核心驱动力，预测到 2030 年全球半导体市场规模将达到 1.5 万亿美元。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '算力需求正从云端训练中心向人形机器人端侧与太空算力/卫星通信外溢，拉长先进光刻设备与晶圆厂资本开支超级周期。',
  },

  // =========================================================================
  // 5. AI 发展、物理 AI 商业化与空间智能前沿
  // =========================================================================
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-25',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '南方都市报 / 搜狐报道 · 小鹏科技日宣布 2027 年 Q2 后全球开启智驾与物理 AI 订阅制',
    sourceUrl: 'https://www.sohu.com/a/1106679485_161795',
    domainTag: '汽车与自动驾驶',
    summary: '何小鹏宣布物理 AI 与高阶智驾将迈向「硬件入口 + Token / 软件订阅」的商业闭环，明确小鹏智驾订阅制将于 2027 年第二季度后面向全球正式开启收费。',
    evidenceQuote:
      '未来会逐步探索智驾、Token（词元）订阅制。其中，智驾订阅已经有了清晰的收费节点——2027年第二季度后会面向全球开启订阅。',
    evidenceTranslation: null,
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '高阶端到端智驾与物理 AI 大模型持续消耗云端训练与推理算力，软件/Token 订阅成为车企与机器人厂商实现长期可持续盈利的必经之路。',
  },
  {
    leaderName: 'Fei-Fei Li',
    publishedAt: '2025-12-11',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'TIME 署名长文 · 李飞飞论「空间智能是 AI 的下一个前沿」',
    sourceUrl: 'https://time.com/7339693/fei-fei-li-ai/',
    domainTag: 'AI与世界模型',
    summary: '「AI 教母」李飞飞指出，当前纯语言大模型只是「黑暗中的文字匠」，唯有赋予机器理解三维物理空间、运动与交互的「空间智能」，才能真正引爆具身机器人与科学发现革命。',
    evidenceQuote:
      'Today, leading AI technology such as large language models (LLMs) have begun to transform how we access and work with abstract knowledge. Yet they remain wordsmiths in the dark, eloquent but inexperienced, knowledgeable but ungrounded. When machines are endowed with spatial intelligence, it will revolutionize storytelling, robotics, scientific discovery, and beyond.',
    evidenceTranslation:
      '如今以大语言模型为代表的前沿 AI 已经开始改变我们获取和运用抽象知识的方式，但它们依然是「黑暗中的文字匠」——口才出众却缺乏真实体验，知识渊博却悬空无根。当机器被赋予空间智能时，它将彻底重塑叙事创作、机器人、科学发现及更广阔的领域。',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '生物进化中空间感知与运动交互远早于语言诞生，三维世界模型是打通虚拟推理与物理具身行动的核心脚手架。',
  },
];
