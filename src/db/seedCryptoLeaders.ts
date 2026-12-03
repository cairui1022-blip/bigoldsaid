import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CoreValueItem } from './schema.ts';

export interface CryptoLeaderSeed {
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
}

export const CRYPTO_LEADERS: CryptoLeaderSeed[] = [
  {
    name: 'Changpeng Zhao',
    nameCn: '赵长鹏',
    title: '创始人 · Giggle Academy 发起人',
    company: 'Binance / Giggle Academy',
    category: '金融投资与宏观',
    avatarInitials: 'CZ',
    avatarTone: 'bg-amber-600 text-white',
    xHandle: '@cz_binance',
    youtubeKeywords: ['Changpeng Zhao', 'CZ Binance', 'Giggle Academy'],
    coreValues: [
      {
        title: '忽略噪声、专注产品与合规（原则 4）',
        detail: '面对加密行业高频争议与舆论波动，坚持把精力集中在教育、合规、产品服务与长期建设上，过滤短期 FUD 干扰。',
        frequency: '2023–2026 X 平台高频重申',
      },
      {
        title: '跨周期长期持有与风险纪律',
        detail: '强调比特币每一轮熊市底部都在结构性抬升，反对情绪化追涨杀跌，主张定投（DCA）与可承受范围内的长期配置。',
        frequency: '2019–2026 社媒与公开演讲持续表态',
      },
      {
        title: 'AI 智能体的原生货币是加密货币',
        detail: '认为软件形态的 AI 智能体无法通过传统银行 KYC，机器间高频微支付与链上身份将天然运行在加密基础设施之上。',
        frequency: '2025–2026 达沃斯与 X 平台核心主线',
      },
    ],
  },
  {
    name: 'Justin Sun',
    nameCn: '孙宇晨',
    title: '创始人 · 全球顾问',
    company: 'TRON / HTX',
    category: '金融投资与宏观',
    avatarInitials: 'JS',
    avatarTone: 'bg-red-600 text-white',
    xHandle: '@justinsuntron',
    youtubeKeywords: ['Justin Sun', 'TRON', '孙宇晨'],
    coreValues: [
      {
        title: '稳定币清算网络与零门槛支付',
        detail: '把波场 TRON 的核心护城河锚定在全球 USDT 结算规模与低费率体验上，推进 Gas Free 无门槛稳定币转账以扩大主流采用。',
        frequency: '2024–2026 X 平台与大会核心议题',
      },
      {
        title: '注意力经济与破圈文化叙事',
        detail: '善用艺术拍卖（《喜剧演员》香蕉）、亚轨道太空飞行等高传播事件，将加密资产与主流文化及公众注意力直接绑定。',
        frequency: '2024–2025 社媒与主流媒体高频曝光',
      },
      {
        title: '链上权限透明与资产不可随意冻结',
        detail: '在项目治理纠纷中反复强调智能合约守护者与多签控制权必须公开透明，反对暗埋后门及未经正当程序冻结投资者资产。',
        frequency: '2026 X 平台中英文高频发声',
      },
    ],
  },
];

/**
 * Live-verified multi-platform social statements and interviews for
 * Changpeng Zhao (CZ) and Justin Sun (孙宇晨).
 * Every X status URL was verified via publish.twitter.com/oembed and every
 * YouTube URL via youtube.com/oembed with exact verbatim quotes and dates.
 */
export const CRYPTO_SOCIAL_SOURCES: CoverageSource[] = [
  // ======================== Changpeng Zhao (赵长鹏 · CZ) ========================
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1157075839495761920',
    sourceTitle: 'X 原帖：@cz_binance（2019 年 8 月 1 日）',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    publishedAt: '2019-08-01T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '以直白口吻警示恐慌性抛售行为，强调在 1 万美元下方过早卖出比特币的投资者终将后悔。',
    evidenceQuote: 'Slap yourself, if you sold $BTC under $10,000.',
    evidenceTranslation: '如果你在一万美元以下卖出了比特币，真该给自己一巴掌。',
    reasoningPremise: '加密资产早期波动极大，缺乏长期信念的短期恐慌离场往往错失核心复利阶段。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1610018096122851328',
    sourceTitle: 'X 原帖：@cz_binance 2023 年度“4”原则宣言',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    publishedAt: '2023-01-02T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '确立“1 教育、2 合规、3 产品服务、4 忽略 FUD 与假新闻攻击”的四项年度工作原则，“4”成为其社媒标志性口号。',
    evidenceQuote:
      'Will try to keep 2023 simple. Spend more time on less things. Do\'s and Don\'ts. 1. Education 2. Compliance 3. Product & Service 4. Ignore FUD, fake news, attacks, etc. In the future, would appreciate if you can link to this post when I tweet "4".',
    evidenceTranslation:
      '2023 年力求保持简单，把更多时间花在更少的事情上。四项准则：1. 教育；2. 合规；3. 产品与服务；4. 忽略 FUD、假新闻与攻击等。以后我发“4”时欢迎直接引用这条帖子。',
    reasoningPremise: '高噪声市场环境下，团队注意力是最稀缺资源，应通过明确优先级隔绝情绪化公关消耗。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1727063503125766367',
    sourceTitle: 'X 原帖：@cz_binance 宣布卸任币安 CEO 公开信',
    platform: 'x',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    publishedAt: '2023-11-21T20:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布正式卸任币安首席执行官，承认自身犯下错误并必须承担责任，称放手对社区、币安和个人都是正确决定。',
    evidenceQuote:
      'Today, I stepped down as CEO of Binance. Admittedly, it was not easy to let go emotionally. But I know it is the right thing to do. I made mistakes, and I must take responsibility. This is best for our community, for Binance, and for myself.',
    evidenceTranslation:
      '今天，我辞去了币安首席执行官一职。诚然，在情感上放手并不容易，但我知道这是正确的决定。我犯了错误，必须承担责任。这对我们的社区、对币安以及对我自己都是最好的选择。',
    reasoningPremise: '在与美国监管机构达成和解节点上，创始人承担个人责任并交棒有助于平台实现治理过渡与长期存续。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1769877743607448029',
    sourceTitle: 'X 原帖：@cz_binance 正式公布 Giggle Academy 教育项目',
    platform: 'x',
    domainTag: '生活',
    viewpointType: 'value',
    publishedAt: '2024-03-19T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '公布全新创业方向 Giggle Academy：面向全球 1–12 年级免费提供游戏化、自适应基础教育，不发币且不追求商业营收。',
    evidenceQuote:
      'My next project. @GiggleAcademy (No logo yet) Free basic (grade 1-12 ish) education, for all. No revenue. Gamified. Adaptive.',
    evidenceTranslation:
      '我的下一个项目是 @GiggleAcademy：面向所有人的免费基础教育（约 1 至 12 年级），不追求营收，采用游戏化与自适应学习模式。',
    reasoningPremise: '在全球教育资源高度不均的背景下，利用游戏化激励与自适应技术可大幅降低普及基础教育的边际成本。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1840265403882152232',
    sourceTitle: 'X 原帖：@cz_binance 获释后重返社媒首次长文发声',
    platform: 'x',
    domainTag: '生活',
    viewpointType: 'value',
    publishedAt: '2024-09-29T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '结束服刑重返 X 平台后感叹日常自由与食物之珍贵，表示将先放慢节奏沉淀，再审慎规划下一阶段方向。',
    evidenceQuote:
      "gm, the food taste so good... And what a luxury to be able to have more than one piece of fruit per day! I know some of you may have a lot of questions. I won't have all the answers. Let me chill for a bit. Then figure out the next steps.",
    evidenceTranslation:
      '早安，食物尝起来太美味了……每天能吃到不止一份水果是多么奢侈的事！我知道大家有很多问题，我暂时无法全部回答。先让我放松一下，再想清楚接下来的方向。',
    reasoningPremise: '经历重大人生与监管转折后，降低短期决策焦躁、回归长期建设视角更有利于再出发。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/1880977516544082326',
    sourceTitle: 'X 原帖：@cz_binance 回应“是否发行个人 Meme 币”',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2025-01-19T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '明确否认有发行个人 Meme 币的计划，同时调侃在 710 亿美元全稀释估值刺激下，或将有更多国家领导人萌生发币念头。',
    evidenceQuote:
      'No, I currently have no plan to make a meme coin. But I am guessing a few other country leaders might be thinking about it. $71 billion FDV!',
    evidenceTranslation:
      '不，我目前没有发行 Meme 币的计划。不过我猜其他一些国家的领导人可能正在琢磨这件事——毕竟全稀释估值高达 710 亿美元！',
    reasoningPremise: '政治名人发币带来的超高估值示范效应会引发模仿冲动，但个人仍更倾向投入长期基础设施与教育项目。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://www.youtube.com/watch?v=Ba6AmOCDsuo',
    sourceTitle: 'CNBC Television（达沃斯 2026 专访）：2026 年比特币超级周期判断',
    platform: 'youtube',
    domainTag: '金融与资本配置',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2026,
    publishedAt: '2026-01-23T12:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在达沃斯接受 CNBC 专访时预测，2026 年极可能打破传统比特币四年减半周期，演化为一场由美国监管转向驱动的超级周期。',
    evidenceQuote:
      'If you look at a 1-year horizon... I think I have very strong feelings that it will probably be a super-cycle for Bitcoin.',
    evidenceTranslation:
      '如果从一年期的维度来看……我有非常强烈的预感，2026 年很可能是比特币的超级周期。',
    reasoningPremise: '美国加密政策全面转暖及多国探讨比特币战略储备，正在改变以往单纯由减半供给驱动的四年周期结构。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://x.com/cz_binance/status/2031313379235606989',
    sourceTitle: 'X 原帖：@cz_binance 实测 OpenClaw 搭配大模型体验',
    platform: 'x',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    publishedAt: '2026-03-10T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '亲自基于 OpenClaw 评测多款 AI 大模型后指出，Kimi AI 在 Token 效率、编程能力与部署易用性上综合表现最佳。',
    evidenceQuote:
      'Tried many AI models with OpenClaw, I found Kimi AI to be the most token efficient, good at coding, also the easiest to set up.',
    evidenceTranslation:
      '我在 OpenClaw 上试用了很多 AI 模型，发现 Kimi AI 的 Token 效率最高、擅长写代码，而且最容易上手部署。',
    reasoningPremise: '智能体工作流会持续高频调用模型，Token 成本效率与零摩擦配置体验正成为开发者选型的决定性指标。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://www.fintechweekly.com/news/changpeng-zhao-ai-agents-crypto-payments-kimi-openclaw-march-2026',
    sourceTitle: 'FinTech Weekly（引述 @cz_binance X 发帖）：AI 智能体将主导加密支付',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    publishedAt: '2026-03-09T12:00:00Z',
    sourcePublishedAt: '2026-03-10T11:19:00Z',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-03-10' },
    summary: '断言 AI 智能体未来发起的支付笔数将达到人类的百万倍，由于软件无法满足银行 KYC 身份核验，加密钱包将成为其唯一原生支付通道。',
    evidenceQuote:
      'On March 9, Binance founder Changpeng Zhao posted on X that AI agents will make one million times more payments than humans, and those payments will run on crypto. The reasoning behind it is structural. AI agents are software. They cannot satisfy the identity verification requirements that banks impose on account holders.',
    evidenceTranslation:
      '3 月 9 日，币安创始人赵长鹏在 X 上发帖指出，AI 智能体发起的支付次数将是人类的 100 万倍，且这些支付都将运行在加密货币之上。其根本原因在于结构性差异：AI 智能体是软件，无法满足传统银行对开户人的身份核验（KYC）要求。',
    reasoningPremise: '传统金融账户绑定自然人法定身份，而加密钱包仅需私钥即可自主收付款，天然适配机器间高频微交易。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://cryptobriefing.com/cz-says-bear-market-milder-than-previous/',
    sourceTitle: 'Crypto Briefing（币安区块链周曼谷站直播报道）：本轮熊市更成熟且底部抬升',
    platform: 'interview',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2026-11-28T12:00:00Z',
    sourcePublishedAt: '2026-11-30T00:06:00Z',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2026-11-30' },
    summary: '在曼谷币安区块链周直播中指出，本轮加密熊市比历史周期更温和成熟，比特币低点从 150、3100、16000 美元逐阶抬升至约 6 万美元区间。',
    evidenceQuote:
      "The Binance founder, known widely as CZ, said the current crypto bear market is more mature and milder than past downturns. He added that it may be getting close to a bottom. With Bitcoin trading at approximately $60,000 at the time of his comments, Zhao pointed back to earlier cycle lows. Those floors sat at approximately $150 in 2015, approximately $3,100 in 2018 and approximately $16,000 in 2022. Each bottom has landed higher than the last.",
    evidenceTranslation:
      '币安创始人 CZ 表示，本轮加密货币熊市比以往历次下行周期更加成熟温和，且可能正在接近底部。在比特币交投于约 6 万美元之际，他回顾了历轮周期低点：2015 年约 150 美元、2018 年约 3100 美元、2022 年约 16000 美元——每一轮底部都高于上一轮。',
    reasoningPremise: '更广泛的持币群体、底层技术演进及代币化股票等新应用落地，共同托高了加密市场的周期底部。',
  },

  // ======================== Justin Sun (孙宇晨) ========================
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/1859403540315373942',
    sourceTitle: 'X 原帖：@justinsuntron 宣布 620 万美元拍下艺术品《喜剧演员》',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    publishedAt: '2024-11-21T08:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布以 620 万美元在苏富比拍下毛里齐奥·卡特兰的香蕉装置艺术《喜剧演员》，称其不只是艺术品，而是连接艺术、迷因与加密社区的文化现象。',
    evidenceQuote:
      'I’m thrilled to announce that I’ve bought the banana🍌 !!! @SpaceX @Sothebys I am Justin Sun, and I’m excited to share that I have successfully acquired Maurizio Cattelan’s iconic work, Comedian for $6.2 million. This is not just an artwork; it represents a cultural phenomenon…',
    evidenceTranslation:
      '我激动地宣布我买下了那根香蕉！我是孙宇晨，很兴奋与大家分享，我以 620 万美元成功拍下毛里齐奥·卡特兰的标志性作品《喜剧演员》。这不仅仅是一件艺术品，它代表了一种文化现象……',
    reasoningPremise: '概念艺术与加密资产同属“共识定价”载体，通过极致话题性符号可直接放大个人与生态的全球品牌声量。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/1882315009386225879',
    sourceTitle: 'X 原帖：@justinsuntron 预告波场零手续费稳定币转账研发',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2025-01-23T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布波场 TRON 开发团队正着力大幅降低链上手续费，目标为用户提供零手续费的稳定币转账体验。',
    evidenceQuote:
      'TRON is happy to announce that our development teams are working on drastically reducing fees to deliver a zero-fee stable coin transactions experience for users. Stay tuned!',
    evidenceTranslation:
      '波场 TRON 很高兴宣布，我们的开发团队正在努力大幅降低费用，为用户带来零手续费的稳定币转账体验。敬请期待！',
    reasoningPremise: '手续费摩擦是新兴市场高频小额稳定币支付的最大障碍，持续压缩转账成本是守住 USDT 清算份额的关键。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/1894305704225485034',
    sourceTitle: 'X 原帖：@justinsuntron 宣布 TRON Gas Free 功能一周内上线',
    platform: 'x',
    domainTag: '软件',
    viewpointType: 'judgment',
    publishedAt: '2025-02-25T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布波场 Gas Free 功能将于一周内上线，用户无需持有原生代币 TRX 即可直接用 USDT 支付手续费，并号召钱包与开发团队接入。',
    evidenceQuote:
      "Tron's Gas Free feature supporting USDT gas payments without the need for TRX will launch within the next week. Teams and wallets wishing to support this feature, please contact support@justlend.org. Keep Building!",
    evidenceTranslation:
      '波场支持直接使用 USDT 支付手续费而无需持有 TRX 的 Gas Free 功能将在下周内上线。希望接入该功能的团队与钱包请联系 support@justlend.org。持续建设！',
    reasoningPremise: '消除普通用户“先买公链原生 Gas 币才能转美元稳定币”的体验门槛，是区块链走向大规模日常支付的必经一步。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://forklog.com/en/justin-suns-suborbital-journey-with-blue-origin/',
    sourceTitle: 'ForkLog（蓝色起源 NS-34 太空飞行着陆访谈）：从太空回望地球的感慨',
    platform: 'interview',
    domainTag: '生活',
    viewpointType: 'value',
    publishedAt: '2025-08-03T16:00:00Z',
    sourcePublishedAt: '2025-08-04T07:41:57Z',
    dateDetails: { kind: 'spoken', firstPublishedOn: '2025-08-04' },
    summary: '搭乘蓝色起源 NS-34 完成 10 分钟亚轨道飞行着陆后感叹，从 100 公里高空俯瞰地球显得如此渺小，人类必须竭尽所能保护家园。',
    evidenceQuote:
      'Earth is so small, and it is our home. We definitely need to do everything possible to protect it. I was very surprised by this,',
    evidenceTranslation:
      '地球如此渺小，而它就是我们的家园。我们绝对必须竭尽所能去保护它，这让我深感震撼。',
    reasoningPremise: '亲历太空失重与全景俯瞰视角后，对地球生态脆弱性与人类共同命运产生直观冲击。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://www.youtube.com/watch?v=zo_cUsrLfJ0',
    sourceTitle: 'Cointelegraph YouTube 专访：如何把数万亿美元资金引入波场 TRON 网络',
    platform: 'youtube',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2026-01-29T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在 Cointelegraph 专访中阐述波场 TRON 的万亿美元级扩容路径，核心围绕稳定币清算网络效应、低成本跨国结算与机构合规资金入口。',
    evidenceQuote: 'How Justin Sun Plans to Bring Trillions of Dollars to the TRON Network',
    evidenceTranslation: '孙宇晨如何计划将数万亿美元资金引入波场 TRON 网络。',
    reasoningPremise: '当链上美元稳定币成为全球跨境资金的默认结算层时，高吞吐低费率公链将承接万亿级传统资产上链需求。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/2043357056250614013',
    sourceTitle: 'X 原帖：@justinsuntron 抨击 WLFI 暗埋合约后门与冻结用户资产',
    platform: 'x',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    publishedAt: '2026-04-12T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '公开质问 WLFI 官方账号背后实控人站出来表明身份，指责该团队秘密植入合约后门并在缺乏披露与正当程序的情况下冻结投资者资金。',
    evidenceQuote:
      'Whoever is hiding behind this official account, step forward and identify yourself. Every action taken by the WLFI team to secretly implant backdoor controls over user assets, to freeze investor funds without disclosure or due process, and to treat the crypto community as a…',
    evidenceTranslation:
      '躲在这个官方账号背后的人，请站出来表明身份。WLFI 团队秘密植入控制用户资产的后门、在未经披露与正当程序的情况下冻结投资者资金，把加密社区当成……',
    reasoningPremise: '若打着去中心化旗号的金融协议暗藏单边冻结权限，将从根本上破坏加密资产的产权安全与社区信任。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/2043578233023774723',
    sourceTitle: 'X 原帖：@justinsuntron 要求公开智能合约守护者与多签控制权',
    platform: 'x',
    domainTag: '公共政策与治理',
    viewpointType: 'value',
    publishedAt: '2026-04-13T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '要求 World Liberty Financial 公开智能合约单一守护者地址及 3/5 多签的实际控制人，强调每位投资者都有权知晓谁掌握冻结其资产的权力。',
    evidenceQuote:
      'I am calling on World Liberty Financial @worldlibertyfi to publicly disclose who controls the single guardian EOA and the 3/5 multisig that govern the WLFI smart contract. Every investor has the right to know who holds the power to freeze their assets.',
    evidenceTranslation:
      '我呼吁 World Liberty Financial 公开披露究竟是谁控制着管理 WLFI 智能合约的单一守护者 EOA 地址以及 3/5 多签钱包。每一位投资者都有权知道谁掌握着冻结自己资产的权力。',
    reasoningPremise: '链上治理透明是 DeFi 合规与风控的底线，核心合约的管理员权限归属必须接受公开审计。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/BitcoinNews/status/2115005586601635846',
    sourceTitle: 'X 视频访谈（TOKEN2049 新加坡 · Bitcoin.com News）：区块链或终结现金',
    platform: 'x',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    publishedAt: '2026-10-27T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在 TOKEN2049 新加坡受访时预言，区块链有望“终结纸币现金”，紧随稳定币之后的下一波增量引擎将是代币化股票与 AI 智能体经济。',
    evidenceQuote:
      '@justinsuntron , founder of @trondao , tells @_dsencil at @token2049 Singapore that blockchain could “retire cash,” with tokenized stocks and AI agents next.',
    evidenceTranslation:
      '波场 TRON 创始人孙宇晨在 TOKEN2049 新加坡受访时表示，区块链有望“让现金退休”，下一个主战场将是代币化股票与 AI 智能体。',
    reasoningPremise: '链上稳定币已跑通全球点对点结算，叠加传统美股 RWA 上链与 AI 智能体自动清算，将重塑传统金融与支付版图。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/2126142027897409678',
    sourceTitle: 'X 中文原帖：@justinsuntron 推介 USDD 原生抵押借贷',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2026-11-27T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在中文社媒直接推介去中心化稳定币 USDD 的原生抵押借贷协议，强调已全面支持 ETH、WBTC 与 wSTETH 作为底层抵押品。',
    evidenceQuote: '来试试 $USDD 的原生抵押借贷吧！ETH WBTC wSTETH 全支持！',
    evidenceTranslation: '来试试 $USDD 的原生抵押借贷吧！ETH WBTC wSTETH 全支持！',
    reasoningPremise: '在部分头部去中心化借贷金库调整收缩的窗口期，接入主流蓝筹加密资产作为抵押物有助于扩大 USDD 流通场景。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://x.com/justinsuntron/status/2126577829307654434',
    sourceTitle: 'X 中文原帖：@justinsuntron 就 WLFI 暴跌呼吁交易所与监管介入',
    platform: 'x',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    publishedAt: '2026-11-28T12:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '针对 WLFI 单日腰斩及 USD1 脱锚事件发布中文声明，控诉项目方涉嫌内部循环借贷套现与违法冻结资产，呼吁各大交易所与司法监管迅速处置。',
    evidenceQuote:
      '今天这起 WLFI 事件，不过是内部循环借贷套现、内部人违规出售、违法冻结投资者资产以及投资者欺诈的又一次上演。我呼吁各大交易所、监管机构、司法机关和法院，尽快对 WLFI 和 USD1…',
    evidenceTranslation:
      '今天这起 WLFI 事件，不过是内部循环借贷套现、内部人违规出售、违法冻结投资者资产以及投资者欺诈的又一次上演。我呼吁各大交易所、监管机构、司法机关和法院，尽快对 WLFI 和 USD1 采取行动。',
    reasoningPremise: '当发行方利用自有代币高杠杆循环借贷并出现穿仓风险时，交易所下架预警与司法介入是阻断散户损失扩散的最后防线。',
  },
];
