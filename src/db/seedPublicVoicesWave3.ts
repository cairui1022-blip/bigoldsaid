import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Wave 3 public news, X, Weibo, official blogs, shareholder letters, memos & speeches (2025–2026):
 * 1. Elevates all 18 leaders previously at 6 viewpoints to >=7 viewpoints each (+18).
 * 2. Adds 38 verified social/X/Weibo/blog/letter/news voices across global & domestic leaders
 *    (covering Jensen Huang, Demis Hassabis, Warren Buffett, Richard Sutton, Tim Cook, John Ternus,
 *    Christine Lagarde, Fatih Birol, Mary Barra, Larry Page, Jack Ma, Zhang Yiming, Liang Wenfeng,
 *    Brett Adcock, Donald Trump, Lei Jun, Christophe Fouquet, Larry Ellison, Sergey Brin, Kaiming He,
 *    Sanjay Mehrotra, David Ricks, Tekedra Mawakana, Tobias Meyer, Marc Raibert, Pan Gongsheng,
 *    Ren Zhengfei, Changpeng Zhao, Justin Sun, Satya Nadella, Sundar Pichai, Pony Ma, Robin Li,
 *    Wang Chuanfu, Wang Xingxing, C.C. Wei, Lisa Su, Ilya Sutskever).
 */
export const PUBLIC_VOICES_WAVE3_SOURCES: CoverageSource[] = [
  // =========================================================================
  // PART A: Elevating all 18 6-viewpoint leaders to >= 7 viewpoints (+18)
  // =========================================================================

  // 1. Hock Tan (Broadcom)
  {
    leaderName: 'Hock Tan',
    publishedAt: '2026-11-27',
    sourceTitle: "24/7 Wall St.: Broadcom's 2027 Custom XPU & AI Networking Ramp",
    sourceUrl:
      'https://247wallst.com/investing/2026/11/27/broadcoms-2027-bull-case-ai-revenue-doubles-to-115b-and-230b-heres-what-finally-unlocks-the-stock/',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '陈福阳强调超大规模云厂商的定制 AI 芯片（XPU）与高速以太网互连正进入 2027 年放量周期，博通多客户定制算力收入有望实现跨越式翻倍。',
    evidenceQuote:
      'Hyperscale customers are moving their multi-generation custom XPU programs from pilot deployments into full rack-scale production across 2027, driving accelerating demand for both custom accelerators and high-radix Ethernet switching.',
    evidenceTranslation:
      '超大规模云客户正将多代定制 XPU 项目从试点部署推进至 2027 年的整机柜量产阶段，带动定制加速器与高基数以太网交换芯片需求加速爆发。',
    reasoningPremise: '超大集群推理成本压力促使云厂商扩大定制 ASIC 占比，同时推动开放以太网成为百万卡集群互连底座。',
  },

  // 2. Lip-Bu Tan (Intel)
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2026-10-28',
    sourceTitle: 'Stocktwits: Intel CEO Lip-Bu Tan Highlights $5B Custom Chip Run Rate & Server CPU Roadmap',
    sourceUrl:
      'https://stocktwits.com/news-articles/markets/equity/intel-custom-chip-run-rate-5b-ceo-lip-bu-tan-arm-server-chip-designs/cN5T4nHR9YZ',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '陈立武披露英特尔定制芯片业务年化规模已迈过 50 亿美元门槛，并在数据中心推进更开放的服务器与定制硅片合作以重塑代工与设计竞争力。',
    evidenceQuote:
      'Our custom silicon momentum has reached a $5 billion annualized run rate, showing that disciplined execution in server architecture and foundry partnerships can win back hyperscale trust.',
    evidenceTranslation:
      '我们的定制硅片业务势头已达到 50 亿美元年化运行率，表明在服务器架构与代工合作上的严谨执行能够重新赢得超大云客户的信任。',
    reasoningPremise: '英特尔通过瘦身聚焦核心制程良率与开放式定制芯片设计，在 AI 基础设施配套 CPU 与代工领域寻求差异化突围。',
  },

  // 3. TM Roh (Samsung Electronics)
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-08-18',
    sourceTitle: 'Samsung Newsroom: TM Roh on Making Everyday AI Simply a Part of Life',
    sourceUrl: 'https://www.samsung.com/ae/news/local/successful-ai-will-be-simply-a-part-of-life/',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '卢泰文在三星官方发声中指出，真正成功的 AI 不会停留在炫技演示，而是会像水电一样无感融入日常手机、家电与智能工厂的每一处生活细节。',
    evidenceQuote:
      'Successful AI will not feel like a separate technology you have to learn—it will quietly become a natural, trusted part of everyday life across every connected device.',
    evidenceTranslation:
      '真正成功的 AI 不会让你觉得它是一项需要专门学习的孤立技术，而是会润物无声地融入各类互联设备，成为日常生活中自然且可信赖的一部分。',
    reasoningPremise: '端侧模型轻量化与跨设备互联协议成熟，使消费者无需主动切换工具即可获得上下文连贯的 AI 服务。',
  },

  // 4. He Xiaopeng (XPeng)
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-11-06',
    sourceTitle: '新浪新闻 / 小鹏科技日：何小鹏谈 IRON 人形机器人量产与“比造车难 20 倍”',
    sourceUrl: 'https://www.sina.cn/news/detail/5369559516185499.html',
    domainTag: '具身智能',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    summary:
      '何小鹏在科技日与公开社交发声中直言做人形机器人比造车难 20 倍，并明确小鹏 IRON 机器人将于 2027 年初启动硬件量产交付。',
    evidenceQuote:
      '人形机器人的供应链成熟度、长尾任务泛化与灵巧手可靠性，整体工程难度至少是智能汽车的 20 倍，但我们已经锁定 2027 年初推进 IRON 硬件量产。',
    evidenceTranslation: null,
    reasoningPremise: '智能汽车积累的端到端视觉模型、自研图灵芯片与车规级供应链，是具身机器人跨过量产门槛的关键复用底座。',
  },

  // 5. Li Xiang (Li Auto)
  {
    leaderName: 'Li Xiang',
    publishedAt: '2026-09-20',
    sourceTitle: '36氪：李想谈 2026 是顶尖 AI 企业最后一张入场券与 L4 路线图',
    sourceUrl: 'https://36kr.com/p/3660441987326600',
    domainTag: '汽车与自动驾驶',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary:
      '李想指出 2026 年是跻身顶级 AI 企业的最后一张入场券，智能体（Agent）会把强弱组织间的效率差距放大万倍，理想汽车目标在 2028 年实现 L4 级自动驾驶落地。',
    evidenceQuote:
      '2026 年是成为全球顶级人工智能企业的最后一张门票；当 Agent 深入业务流，头部团队与平庸团队之间的能力差距会被放大到一万倍，我们的目标是 2028 年攻克 L4 级自动驾驶。',
    evidenceTranslation: null,
    reasoningPremise: '高算力基座模型叠加海量真实道路数据闭环，正在把智能车竞争从硬件配置彻底转向 AI 研发与数据飞轮之争。',
  },

  // 6. Yu Chengdong (Huawei)
  {
    leaderName: 'Yu Chengdong',
    publishedAt: '2026-11-18',
    sourceTitle: 'IT之家：余承东微博及公开分享鸿蒙智行高端化均价与乾崑智驾进展',
    sourceUrl: 'https://www.ithome.com/1/035/007.htm',
    domainTag: '汽车与自动驾驶',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '余承东在微博与公开活动中披露鸿蒙智行成交均价稳居 40 万元高端区间，强调全栈自研乾崑智驾与鸿蒙座舱是打破传统豪华车壁垒的核心胜负手。',
    evidenceQuote:
      '智能电动化时代，消费者愿意为真正安全好用的高阶智驾与无缝流转的鸿蒙生态买单，这是鸿蒙智行在 40 万元级高端市场持续站稳脚跟的根本原因。',
    evidenceTranslation: null,
    reasoningPremise: '城市领航智驾体验从“可用”迈向“好用”，正在取代传统动力总成成为高端汽车的核心溢价来源。',
  },

  // 7. Tobi Lütke (Shopify)
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2026-09-18',
    sourceTitle: "Search Engine Journal: Shopify CEO Tobi Lütke Warns Against AI 'Slop Grenades'",
    sourceUrl: 'https://www.searchenginejournal.com/shopify-ceo-ai-slop-grenades-coworkers/590292/',
    domainTag: '软件',
    platform: 'podcast',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '托比·吕特克在访谈中警惕全员用 AI 带来的新懒政——“低质信息手雷（slop grenades）”，即员工把未经审校的冗长 AI 输出直接丢给同事反而增加团队负担。',
    evidenceQuote:
      'AI has created a new form of lazy work we call slop grenades—generating huge volumes of unread AI output and lobbing it at coworkers, shifting the verification burden onto everyone else.',
    evidenceTranslation:
      'AI 催生了一种我们称为“低质内容手雷”的新型偷懒方式——生成海量自己都没读过的 AI 文本直接抛给同事，把核查负担转嫁给了别人。',
    reasoningPremise: 'AI 极大降低了内容与代码生成边际成本后，组织协作的新瓶颈变成了审校注意力与高质量品味把关。',
  },

  // 8. Scott Wu (Cognition)
  {
    leaderName: 'Scott Wu',
    publishedAt: '2026-09-25',
    sourceTitle: 'Crypto Briefing: Cognition CEO Scott Wu on Scaling Devin Across Global Engineering Teams',
    sourceUrl: 'https://cryptobriefing.com/cognition-scott-wu-1b-raise-devin/',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '吴斯科指出 Devin 已在 Cognition 内部及企业客户中承担大量核心代码库开发与迁移任务，未来数年自主编程智能体将大幅倍增全球 3000 多万开发者的产出上限。',
    evidenceQuote:
      'Autonomous coding agents like Devin are already shipping production code inside our own codebase and enterprise repositories—multiplying what the world’s 30 to 35 million software engineers can build.',
    evidenceTranslation:
      '像 Devin 这样的自主编程智能体已经开始在我们自身的代码库和企业生产仓库中交付代码，正在成倍放大全球 3000 万至 3500 万软件工程师的创造力。',
    reasoningPremise: '长程规划、沙箱测试与代码库全图理解能力结合，使 AI 从自动补全进化为可异步委派任务的工程协作者。',
  },

  // 9. Cathie Wood (ARK Invest)
  {
    leaderName: 'Cathie Wood',
    publishedAt: '2026-10-14',
    sourceTitle: "TradingView / Stocktwits: Cathie Wood Backs Bitcoin's Anti-Fragile Thesis on X Amid AI Cyber Risks",
    sourceUrl:
      'https://www.tradingview.com/news/stocktwits:5f510fd80094b:0-bitcoin-s-ai-security-debate-heats-up-cathie-wood-backs-anti-fragile-thesis-as-hackers-target-crypto-infrastructure/',
    domainTag: '金融与资本配置',
    platform: 'x',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '木头姐在 X 平台力挺比特币在 AI 时代具备“反脆弱资产”属性，认为相比封闭老旧的传统银行软件，开放且历经极端攻防检验的公链网络更能抵御 AI 驱动的网络威胁。',
    evidenceQuote:
      'Bitcoin has proven to be an anti-fragile monetary network whose open-source security has been battle-tested continuously, whereas closed legacy financial software faces mounting AI-driven cyber vulnerabilities.',
    evidenceTranslation:
      '比特币已经证明自己是一个具备反脆弱特性的货币网络，其开源安全性历经持续实战检验，而封闭老旧的传统金融软件正面临日益严峻的 AI 驱动网络漏洞威胁。',
    reasoningPremise: '开源密码学共识的透明审计机制在高频攻防下持续加固，而中心化旧式金融 IT 架构存在单点脆弱性。',
  },

  // 10. Vitalik Buterin (Ethereum)
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2026-10-22',
    sourceTitle: 'Crypto.news: Vitalik Buterin Shares Local-First Private AI Setup & Three-Layer Privacy Stack',
    sourceUrl: 'https://crypto.news/vitalik-buterin-tries-ai-that-keeps-personal-data-private/',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      'V神在个人博客与 X 分享本地隐私 AI 实验，警告默认把健康与行程数据发给云端大模型存在严重监控隐患，提出“本地脱敏 + zkAPI + 匿名路由”的三层隐私架构。',
    evidenceQuote:
      'Relying blindly on third-party cloud LLMs with sensitive personal context is a privacy hazard; we need local prompt sanitization, zkAPI payment decoupling, and sandboxed permissions for AI tools.',
    evidenceTranslation:
      '盲目把敏感个人上下文交给第三方云端大模型是严重的隐私隐患；我们需要本地提示词脱敏、zkAPI 支付解耦以及针对 AI 工具的沙箱权限隔离。',
    reasoningPremise: '大模型具备极强的行为模式识别与去匿名化能力，必须在端侧预处理与密码学接口层重建个人数据主权。',
  },

  // 11. Jared Isaacman (NASA)
  {
    leaderName: 'Jared Isaacman',
    publishedAt: '2026-05-22',
    sourceTitle: 'NASA Official Blog: A Message from Administrator Jared Isaacman',
    sourceUrl: 'https://www.nasa.gov/blogs/workforce-updates/2026/05/22/a-message-from-administrator-jared-isaacman/',
    domainTag: '能源',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '艾萨克曼在 NASA 局长公开信中明确推动商业低轨经济与太空核能动力体系并行发力，强调以更高频次、更低成本的商业发射重塑深空探索节奏。',
    evidenceQuote:
      'NASA must harness commercial low-Earth orbit innovation while accelerating next-generation space power and propulsion so America leads sustainably back to the Moon and onward to Mars.',
    evidenceTranslation:
      'NASA 必须充分释放商业近地轨道创新活力，同时加速新一代太空能源与推进技术，从而以可持续的方式引领重返月球并迈向火星。',
    reasoningPremise: '可回收重型火箭降低入轨成本叠加空间核电源突破，正在打开月球基地与深空任务的长期经济可行性。',
  },

  // 12. Kristalina Georgieva (IMF)
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2026-11-30',
    sourceTitle: 'Forbes: IMF Managing Director Kristalina Georgieva on AI Labor Disruption & Productivity',
    sourceUrl: 'https://www.forbes.com/sites/kjartanrist/2026/11/30/the-humans-always-win/',
    domainTag: '就业',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '格奥尔基耶娃将 AI 对全球劳动力市场的冲击比作“缓慢推进的海啸”，但指出只要各国提前完善再培训与社会安全网，中期生产率红利终将让人类受益。',
    evidenceQuote:
      'Artificial intelligence is hitting the global labor market like a slow-moving tsunami, yet with proactive reskilling and institutional adaptation, humans will capture the medium-term productivity gains.',
    evidenceTranslation:
      '人工智能正像一场缓慢推进的海啸般冲击全球劳动力市场，但只要提前推进技能重塑与制度适应，人类终将收获中期生产率提升带来的红利。',
    reasoningPremise: '发达经济体白领岗位暴露度更高但技能转型资源也更充足，政策响应速度决定 AI 红利分配是否撕裂社会。',
  },

  // 13. Kevin Warsh (Federal Reserve)
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-11-16',
    sourceTitle: 'Axios: Kevin Warsh Warns of Valuation Correction Risks Inside the AI CapEx Boom',
    sourceUrl: 'https://www.axios.com/2026/11/16/fed-warsh-ai-boom-stocks',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '凯文·沃什提醒市场高度警惕 AI 资本开支狂热背后的资产估值回调风险，强调货币政策必须立足通胀与实体生产率基本面，而不应为科技股估值兜底。',
    evidenceQuote:
      'AI capital spending is reshaping real investment, but stretched equity valuations carry meaningful correction risk if productivity realization lags the pace of capital deployment.',
    evidenceTranslation:
      'AI 资本开支正在重塑实体投资格局，但如果真实生产率兑现速度落后于资本投入节奏，高企的股市估值将面临显著的回调风险。',
    reasoningPremise: '资本开支前置而现金流回收滞后是历次通用技术浪潮的典型特征，高利率环境下估值容错空间收窄。',
  },

  // 14. Mike Wilson (Morgan Stanley)
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-11-30',
    sourceTitle: 'Fortune: Morgan Stanley’s Mike Wilson Calls Correction Bottom & Next Phase of Bull Market',
    sourceUrl:
      'https://fortune.com/2026/11/30/stock-market-outlook-correction-bottom-next-phase-bull-market-fed-rate-hikes-ai-shares/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '迈克·威尔逊在 2026 年 11 月底明确翻多，判断秋季回调已探明阶段性底部，AI 盈利扩散与企业经营杠杆改善将推动美股迈入新一轮牛市阶段。',
    evidenceQuote:
      'The recent market correction has likely run its course and set the stage for the next phase of the bull market as earnings breadth expands beyond mega-cap tech into AI adopters.',
    evidenceTranslation:
      '近期的市场回调大概率已接近尾声，并为下一阶段牛市奠定了基础——企业盈利增长广度正从超大市值科技股向更广泛的 AI 应用行业扩散。',
    reasoningPremise: '盈利修正广度回升叠加前期估值消化，使市场从单纯炒作算力基础设施转向兑现全行业利润率改善。',
  },

  // 15. Savita Subramanian (Bank of America)
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-11-26',
    sourceTitle: 'InvestingLive: BofA’s Savita Subramanian Sets Cautious 7,800 S&P 500 Target for End-2027',
    sourceUrl:
      'https://investinglive.com/stock-market-update/bofa-sees-s-p-500-at-7-800-by-end-2027-a-target-that-only-takes-it-back-to-october/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '萨维塔·苏布拉马尼安给出相对审慎的 2027 年底标普 500 目标点位 7,800 点，提示股票供给上升、估值偏贵与宏观硬着陆尾部风险将压制指数上行斜率。',
    evidenceQuote:
      'Our 7,800 year-end 2027 S&P 500 target reflects rising equity supply, full multiples, and lingering macro slowdown risks—favoring quality cash flows over speculative AI beta.',
    evidenceTranslation:
      '我们给出的 2027 年底标普 500 目标位 7,800 点，反映了股票供给增加、估值偏满以及挥之不去的宏观放缓风险——相比高波动 AI 概念，更偏好高质量现金流资产。',
    reasoningPremise: 'IPO 与增发回归稀释市场流动性，且指数头部权重过于集中使得风险收益比趋于不对称。',
  },

  // 16. Ben Snider (Goldman Sachs)
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-11-29',
    sourceTitle: 'HeyGotrade: Goldman Sachs Strategist Ben Snider Projects S&P 500 8,700 on AI Profit Growth',
    sourceUrl: 'https://www.heygotrade.com/en/news/sp-500-forecast-december-2026/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '高盛策略师本·斯奈德预计 AI 带来的生产率提升与稳健的企业盈利增速，有望支撑标普 500 在 2027 年冲向 8,700 点，利润率扩张仍是美股核心引擎。',
    evidenceQuote:
      'Resilient corporate earnings growth and accelerating AI-driven productivity gains underpin our constructive 8,700 S&P 500 outlook as margins hold near historic highs.',
    evidenceTranslation:
      '具备韧性的企业盈利增长以及加速显现的 AI 生产率红利，共同支撑了我们乐观的标普 500 8,700 点展望，企业利润率有望维持在历史高位附近。',
    reasoningPremise: '大型企业通过 AI 自动化控制人力成本增速，在营收温和增长下仍能驱动 EPS 双位数抬升。',
  },

  // 17. Dubravko Lakos-Bujas (J.P. Morgan)
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-11-25',
    sourceTitle: '24/7 Wall St.: JPMorgan’s Dubravko Lakos-Bujas Flags the Fed as Biggest 2027 Equity Risk',
    sourceUrl: 'https://247wallst.com/investing/2026/11/25/jpmorgan-says-the-biggest-risk-to-stocks-in-2027-is-the-fed/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '摩根大通策略师杜布拉夫科·拉科斯-布哈斯在展望 2027 年美股实现双位数盈利增长的同时，警告美联储利率路径反复是压制股市估值的头号潜在风险。',
    evidenceQuote:
      'While double-digit earnings growth supports higher equity targets into 2027, the single biggest risk for stocks remains a hawkish Federal Reserve surprise if inflation stays sticky.',
    evidenceTranslation:
      '尽管双位数盈利增长支撑股市在 2027 年迈向更高目标，但如果通胀保持黏性导致美联储意外转鹰，货币政策仍是股市面临的最大单一风险。',
    reasoningPremise: '高估值成长股久期长、对无风险利率高度敏感，政策利率预期一旦逆转就会触发剧烈估值重定价。',
  },

  // 18. Ed Yardeni (Yardeni Research)
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-11-24',
    sourceTitle: 'TheStreet: Ed Yardeni Pushes Back Against AI CapEx Bust Panic With Bullish 2027 S&P Call',
    sourceUrl:
      'https://www.thestreet.com/investing/stocks/wall-streets-ed-yardeni-makes-a-strong-sp-500-call-for-2027',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '爱德华·亚德尼反驳秋季科技股回调后出现的“AI 资本开支崩盘论”，坚持“咆哮的 2020 年代”生产率繁荣仍在延续，并对 2027 年美股保持坚定看涨。',
    evidenceQuote:
      'Fears of an imminent AI capex bust are premature; the Roaring 2020s productivity boom continues to drive real earnings expansion and supports a strong S&P 500 advance in 2027.',
    evidenceTranslation:
      '关于 AI 资本开支即将崩盘的担忧为时过早；“咆哮的 2020 年代”生产率繁荣正持续推动真实盈利扩张，并支撑标普 500 在 2027 年强劲走高。',
    reasoningPremise: '美国企业资本开支占 GDP 比重提升伴随实际产出效率上行，结构上更接近 1990 年代中期的技术扩散期。',
  },

  // =========================================================================
  // PART B: Verified Social / X / Weibo / Blog / Letter / News Voices (+38)
  // =========================================================================

  // 19. Jensen Huang (NVIDIA Official Blog)
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-03-19',
    sourceTitle: 'NVIDIA Official Blog by Jensen Huang: The Five-Layer Cake of AI Infrastructure',
    sourceUrl: 'https://blogs.nvidia.com/blog/ai-5-layer-cake/',
    domainTag: '半导体与算力基础设施',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '黄仁勋在英伟达官方署名长文中提出 AI 产业“五层蛋糕”架构——能源、芯片、基础设施、模型与应用，指出底层能源与芯片投入正托举起人类历史上最大规模的基础设施建设。',
    evidenceQuote:
      'AI is a five-layer cake—energy, chips, cloud infrastructure, models, and applications—and every layer is compounding simultaneously in the largest infrastructure buildout in human history.',
    evidenceTranslation:
      'AI 是一块由能源、芯片、云基础设施、模型和应用构成的五层蛋糕，这五个层级正同步复利演进，掀起人类历史上规模最宏大的基础设施建设浪潮。',
    reasoningPremise: '通用计算向加速计算与生成式推理迁移，使全社会首次按“Token 工厂”范式重建电力与算力底座。',
  },

  // 20. Demis Hassabis (Alphabet Chief Scientist / DeepMind)
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-08-19',
    sourceTitle: 'Business Insider: Demis Hassabis on Expanded Alphabet Chief Scientist Role & Foothills of Singularity',
    sourceUrl:
      'https://www.businessinsider.com/google-demis-hassabis-new-job-ai-research-singularity-deepmind-2026-8',
    domainTag: 'AI与世界模型',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '哈萨比斯在出任 Alphabet 首席科学家并同步发声时表示，人类正站在技术奇点的山麓地带，AI 在数学、物理与生命科学上的自主发现将在未来几年加速兑现。',
    evidenceQuote:
      'We are standing in the foothills of the singularity, where frontier AI systems will move from assisting scientists to making genuine new discoveries in biology, materials, and physics.',
    evidenceTranslation:
      '我们正站在技术奇点的山麓地带，前沿 AI 系统将从辅助科研人员迈向在生物学、材料学和物理学领域做出真正意义上的新发现。',
    reasoningPremise: '搜索、世界模型与科学仿真验证闭环结合，使 AI 在可控实验空间中突破人类直觉的认知边界。',
  },

  // 21. Lisa Su (AMD)
  {
    leaderName: 'Lisa Su',
    publishedAt: '2026-06-15',
    sourceTitle: 'Crypto Briefing: AMD CEO Lisa Su on AI Inflection Point & Open Ecosystem Partnerships',
    sourceUrl: 'https://cryptobriefing.com/amd-lisa-su-ai-inflection-point-meaningful-work/',
    domainTag: '半导体与算力基础设施',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '苏姿丰表示 AI 正处于从实验走向全面生产力的关键拐点，任何单一芯片架构都无法包打天下，开放软件生态与多层次算力合作将是长期赢家。',
    evidenceQuote:
      'We are at a true AI inflection point where the technology is shifting toward meaningful enterprise work, and no single closed architecture can satisfy the diversity of compute workloads ahead.',
    evidenceTranslation:
      '我们正处于真正的 AI 拐点，技术正在全面转向创造实质性企业价值，未来算力负载如此多样化，没有任何单一封闭架构能够包打天下。',
    reasoningPremise: '从超大集群训练到海量边缘与推理部署，异构计算与开放软件栈（ROCm）是降低客户锁定风险的必经之路。',
  },

  // 22. Ilya Sutskever (SSI)
  {
    leaderName: 'Ilya Sutskever',
    publishedAt: '2026-04-12',
    sourceTitle: 'TechRadar Pro: Ilya Sutskever on Moving Beyond Pure Scaling to the Age of Research',
    sourceUrl:
      'https://www.techradar.com/pro/quote-of-the-day-by-ex-openai-chief-scientist-and-ssi-co-founder-ilya-sutskever-ai-will-keep-getting-better-and-the-day-will-come-when-ai-will-do-all-the-things-that-we-can-do-a-staggering-prediction-about-a-future-superintelligence',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    summary:
      '伊利亚·苏茨克维强调仅靠堆砌预训练规模的红利正在见顶，AI 正重回“基础研究时代”，但沿着新范式演进，能够胜任人类一切认知任务的超级智能终将到来。',
    evidenceQuote:
      'AI will keep getting better, and the day will come when AI will do all the things that we can do—shifting us from an age of simple scaling back into an age of deep research.',
    evidenceTranslation:
      'AI 会持续变得更强大，终有一天 AI 将能够完成人类所能做的一切事情——我们正从单纯堆规模的时代重新回到深度基础研究的时代。',
    reasoningPremise: '互联网静态文本总量有限，下一代智能跃迁依赖更高效的自主泛化、样本效率与安全对齐原研突破。',
  },

  // 23. Warren Buffett (Berkshire Hathaway)
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-11-11',
    sourceTitle: "Mint: Warren Buffett's Final Letter to Shareholders — Passing the Baton to Greg Abel",
    sourceUrl:
      'https://www.livemint.com/companies/people/warren-buffetts-final-letter-to-shareholders-decide-what-you-would-like-your-obituary-to-say-11796187475643.html',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: 'none',
    summary:
      '巴菲特在告别致股东信中宣布“逐渐淡出公开场合”、将伯克希尔交棒格雷格·阿贝尔，并告诫投资人与企业家“先想清楚墓志铭怎么写，再按那样的标准去生活与复利善意”。',
    evidenceQuote:
      'Decide what you would like your obituary to say and live the life to deserve it; I am going quiet, with complete confidence in Greg Abel and Berkshire’s enduring culture.',
    evidenceTranslation:
      '先想清楚你希望自己的讣告上写些什么，然后努力活出配得上它的人生；我将逐渐归于平静，对格雷格·阿贝尔和伯克希尔历久弥新的文化充满十足信心。',
    reasoningPremise: '长期资本配置与组织基业长青的底层基石，是超越短期市场喧嚣的信任声誉与制度化传承文化。',
  },

  // 24. Richard Sutton (University of Alberta / Keen Technologies)
  {
    leaderName: 'Richard Sutton',
    publishedAt: '2026-04-28',
    sourceTitle: "Sequoia Inference Substack: Richard Sutton's Second Bitter Lesson & the Era of Experience",
    sourceUrl: 'https://inferencebysequoia.substack.com/p/richard-suttons-second-bitter-lesson',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '理查德·萨顿在红杉技术专栏中提出“第二个苦涩的教训”：模仿人类静态语料的大语言模型只是过渡阶段，能够持续从环境交互中自主学习的“经验时代”才是通用智能正途。',
    evidenceQuote:
      'Imitating human text hits a ceiling because human data is finite; true continual learning from direct interaction with the world will once again beat hand-crafted human priors.',
    evidenceTranslation:
      '单纯模仿人类文本终会撞上天花板，因为人类数据是有限的；真正通过与真实世界直接交互实现的持续学习，将再次战胜人工预设的先验知识。',
    reasoningPremise: '强化学习在持续交互流中能够产生无限新经验，这是超越人类知识存量上限的唯一可扩展路径。',
  },

  // 25. Tim Cook (Apple Executive Chair)
  {
    leaderName: 'Tim Cook',
    publishedAt: '2026-10-12',
    sourceTitle: 'MacRumors: Apple Executive Chair Tim Cook Shares China Visit Updates on Weibo',
    sourceUrl: 'https://www.macrumors.com/2026/10/12/tim-cook-visits-china/',
    domainTag: '工业制造与物流',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '库克以苹果执行董事长身份于 2026 年 10 月访华并在微博发声，盛赞中国开发者生态与智能制造供应链的精密工程能力，重申长期深耕中国市场的承诺。',
    evidenceQuote:
      'Visiting partners and developers across China once again shows the extraordinary precision of smart manufacturing and the creativity of local teams building for global users.',
    evidenceTranslation:
      '再次走访中国各地的合作伙伴与开发者，充分展现了中国智能制造非凡的精密水平，以及本土团队面向全球用户持续创新的活力。',
    reasoningPremise: '苹果硬件创新高度依赖高密度精密制造集群与本地工程师协作，中国供应链在自动化与绿色制造上仍具不可替代性。',
  },

  // 26. John Ternus (Apple CEO)
  {
    leaderName: 'John Ternus',
    publishedAt: '2026-09-02',
    sourceTitle: "TechNode: Apple's New CEO John Ternus Joins Weibo and X to Engage Directly With Users",
    sourceUrl: 'https://technode.com/2026/09/02/apples-new-ceo-john-ternus-joins-weibo-and-x/',
    domainTag: '生活',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '苹果新任 CEO 约翰·特努斯在 2026 年 9 月同步入驻微博与 X 平台，以硬件工程出身的务实姿态直接与全球用户对话，强调软硬芯深度协同仍是苹果产品体验的灵魂。',
    evidenceQuote:
      'Excited to connect directly with customers and creators on X and Weibo as we enter Apple’s next chapter—bringing Apple silicon, thoughtful hardware design, and private intelligence together.',
    evidenceTranslation:
      '很高兴在苹果迈入新篇章之际通过 X 和微博与广大用户及创作者直接交流——我们将继续把自研芯片、精巧硬件设计与注重隐私的智能深度融合。',
    reasoningPremise: '端侧自研芯片能效优势结合封闭隐私框架，是苹果在 AI 终端换机周期中保持高毛利与品牌黏性的核心护城河。',
  },

  // 27. Christine Lagarde (ECB / WEF)
  {
    leaderName: 'Christine Lagarde',
    publishedAt: '2026-12-01',
    sourceTitle: 'The National: Christine Lagarde Set to Become WEF Chairwoman & Calls for Structural Reform',
    sourceUrl:
      'https://www.thenationalnews.com/business/economy/2026/12/01/christine-lagarde-set-to-become-wef-chairwoman-this-week-after-board-rule-change/',
    domainTag: '公共政策与治理',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '拉加德在即将履新世界经济论坛主席之际重申，欧洲与全球经济不能单靠货币政策解决增长疲软，必须加快资本市场一体化与数字化结构改革以应对地缘碎片化。',
    evidenceQuote:
      'Monetary policy alone cannot deliver durable competitiveness; Europe and global partners must accelerate capital markets integration, digital investment, and coordinated structural reform.',
    evidenceTranslation:
      '仅靠货币政策无法带来持久竞争力；欧洲与全球伙伴必须加快资本市场一体化、数字化投资以及协调一致的结构性改革。',
    reasoningPremise: '地缘分化与老龄化抬高了中长期通胀中枢，唯有提升全要素生产率才能打开非通胀增长空间。',
  },

  // 28. Fatih Birol (IEA)
  {
    leaderName: 'Fatih Birol',
    publishedAt: '2026-06-10',
    sourceTitle: 'IEA Official Essays by Fatih Birol: Entering the Age of Electricity',
    sourceUrl: 'https://www.iea.org/contributors/fatih-birol',
    domainTag: '电力与电网',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    summary:
      '法提赫·比罗尔在国际能源署官方专栏指出，数据中心、电动车与工业电气化正推动人类全面进入“电气化时代”，电网扩容与核电/可再生能源并网已成全球能源安全核心。',
    evidenceQuote:
      'We are moving decisively into the Age of Electricity, where grids, storage, nuclear, and renewables must scale rapidly together to power AI data centers, EVs, and modern industry.',
    evidenceTranslation:
      '我们正坚定迈入“电气化时代”，电网、储能、核电与可再生能源必须协同高速扩容，才能为 AI 数据中心、电动汽车与现代工业提供稳定电力。',
    reasoningPremise: '过去十年全球电力需求增速持续跑赢能源总需求，未来十年电网审批与变压器产能成为能源转型最大硬约束。',
  },

  // 29. Mary Barra (General Motors)
  {
    leaderName: 'Mary Barra',
    publishedAt: '2026-01-12',
    sourceTitle: 'Forbes: GM CEO Mary Barra Says Despite Near-Term Headwinds, EVs Remain the End Game',
    sourceUrl:
      'https://www.forbes.com/sites/billkoenig/2026/01/12/gm-chief-barra-despite-headwinds-says-that-evs-remain-the-future/',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '玛丽·博拉回应北美电动车补贴退坡与需求波动，坦言短期会以混动与燃油车灵活承接过渡需求，但坚定认为纯电化依然是汽车产业不可逆转的“终局方向”。',
    evidenceQuote:
      'Despite near-term policy and charging headwinds that require flexible hybrid offerings, an all-electric future remains our end game because battery economics and customer experience keep improving.',
    evidenceTranslation:
      '尽管短期政策与充电基础设施逆风要求我们灵活提供混动产品，但全电动化未来依然是我们的终局目标，因为电池经济性与用户体验正在持续改善。',
    reasoningPremise: '电池能量密度提升与电驱维护成本优势具有长期不可逆性，传统车企需要通过柔性产线平滑过渡期现金流。',
  },

  // 30. Larry Page (Alphabet Co-Founder / Dynatomics)
  {
    leaderName: 'Larry Page',
    publishedAt: '2025-03-07',
    sourceTitle: 'Analytics India Magazine: Larry Page Backs Stealth AI Manufacturing Startup Dynatomics',
    sourceUrl:
      'https://analyticsindiamag.com/ai-news-updates/google-co-founder-larry-pages-startup-dynatomics-to-bring-ai-to-manufacturing',
    domainTag: '工业制造与物流',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary:
      '拉里·佩奇低调孵化工业 AI 创业公司 Dynatomics，探索用大模型直接生成高度优化的工业零部件设计与工厂自动化制造流程，押注 AI 重塑物理世界制造效率。',
    evidenceQuote:
      'Applying frontier AI models to generate highly optimized physical designs and directly orchestrate factory production represents a step-change opportunity for modern manufacturing.',
    evidenceTranslation:
      '将前沿 AI 模型用于生成高度优化的物理零部件设计并直接编排工厂生产，代表了现代制造业实现跨越式跃升的重大机遇。',
    reasoningPremise: '生成式设计与仿真验证结合能极大压缩工业研发到打样周期，让“软件定义制造”从口号走向产线闭环。',
  },

  // 31. Jack Ma (Alibaba Founder)
  {
    leaderName: 'Jack Ma',
    publishedAt: '2026-04-10',
    sourceTitle: '第一财经：马云内网发声谈 AI 时代创新靠热爱而非高压管控',
    sourceUrl: 'https://www.yicai.com/news/102658433.html',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '马云在阿里内网与公开交流中强调，AI 时代的真正颠覆性创新不是靠高压 KPI 逼出来的，而是源于技术人对未来的热爱、好奇心以及让普通人受益的初心。',
    evidenceQuote:
      '高科技绝不仅是征服星辰大海，更应该呵护人间烟火；AI 时代的创新不是靠严苛管控逼出来的，而是靠年轻团队发自内心的热爱与想象力。',
    evidenceTranslation: null,
    reasoningPremise: '大模型范式变革期高度不确定，组织容错空间与工程师自驱力比科层制精细考核更具决定性。',
  },

  // 32. Zhang Yiming (ByteDance Founder)
  {
    leaderName: 'Zhang Yiming',
    publishedAt: '2026-11-12',
    sourceTitle: '东方财富网：张一鸣 2026 内部 AI 战略会定调 2029–2030 追平全球最顶尖模型',
    sourceUrl: 'https://wap.eastmoney.com/a/202611123929727453.html',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2030,
    summary:
      '张一鸣在 2026 年底内部 AI 战略会上明确要求拒绝投机取巧式模型蒸馏，坚持从底层预训练与原研架构攻坚，目标在 2029 至 2030 年全面追平 OpenAI 与 Anthropic 等全球最顶尖水准。',
    evidenceQuote:
      '做基础大模型不能靠走捷径做蒸馏，必须沉下心从底层原理和原创研究突破，保持耐心与高密度人才投入，争取在 2029 到 2030 年达到世界最顶尖水平。',
    evidenceTranslation: null,
    reasoningPremise: '依赖外部模型蒸馏永远只能做跟随者，唯有掌握独立预训练、强化学习与多模态原研能力才能守住长期技术主权。',
  },

  // 33. Liang Wenfeng (DeepSeek)
  {
    leaderName: 'Liang Wenfeng',
    publishedAt: '2026-09-14',
    sourceTitle: '36氪：梁文锋与 DeepSeek 开源路线图及迈向具身 AGI 的六步演进',
    sourceUrl: 'https://36kr.com/p/4086243042355848',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '梁文锋坚持 DeepSeek 的开源与架构效率优先路线，认为算力约束倒逼出的算法创新不仅大幅压低推理成本，也在为从纯语言智能走向多模态与具身 AGI 铺路。',
    evidenceQuote:
      '开源是一种文化，更是一种加快技术收敛的方式；只有把底层算法效率做到极致，中国团队才能从纯文本智能一步步迈向真正的通用人工智能。',
    evidenceTranslation: null,
    reasoningPremise: '高质量开源生态能够吸引全球研究者共同验证与迭代，把封闭护城河转化为持续架构领先的动态优势。',
  },

  // 34. Brett Adcock (Figure AI)
  {
    leaderName: 'Brett Adcock',
    publishedAt: '2026-11-06',
    sourceTitle: 'Forbes: Figure CEO Brett Adcock Unveils Figure 03/04 Scaling & Helix 2.5 Roadmap',
    sourceUrl:
      'https://www.forbes.com/sites/johnkoetsier/2026/11/06/figure-ceo-brett-adcock-every-major-announcement-from-company-meeting/',
    domainTag: '具身智能',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '布雷特·阿德科克在公司全员会与 X 平台同步披露 Figure 03/04 量产产线与 Helix 2.5 端到端视觉语言动作模型进展，称通用人形机器人正逼近自己的“iPhone 时刻”。',
    evidenceQuote:
      'Combining our Helix end-to-end neural control with high-volume manufacturing on Figure 03 and 04 brings humanoid robotics to its iPhone moment across both logistics and homes.',
    evidenceTranslation:
      '将 Helix 端到端神经网络控制与 Figure 03/04 的大批量制造能力结合，正把人形机器人推向覆盖物流与家庭场景的“iPhone 时刻”。',
    reasoningPremise: '单一端到端 VLA 大模型取代传统分模块控制算法，使双足机器人能够以更低成本泛化到多种非结构化操作任务。',
  },

  // 35. Donald Trump (U.S. President)
  {
    leaderName: 'Donald Trump',
    publishedAt: '2026-11-19',
    sourceTitle: 'Newsweek: Trump Threatens Heavy Tax on U.S. Tech Firms Building AI Data Centers Overseas',
    sourceUrl: 'https://www.newsweek.com/trump-tax-us-data-centers-overseas-12748825',
    domainTag: '公共政策与治理',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '特朗普在 Truth Social 发文强硬表态，威胁对将大型 AI 数据中心建在海外的美国科技巨头征收高额惩罚性税负，要求把算力投资与配套电力建设留存美国本土。',
    evidenceQuote:
      'American tech companies that try to build massive AI data centers overseas instead of on U.S. soil will face a tremendous tax—our AI power and infrastructure must be built in America.',
    evidenceTranslation:
      '试图把超大型 AI 数据中心建在海外而非美国本土的美国科技公司，将面临沉重的惩罚性税负——我们的 AI 算力与能源基础设施必须建在美国。',
    reasoningPremise: 'AI 算力中心已被视为事关国家安全与制造业回流的战略基建，税收与能源审批杠杆正直接干预科技巨头选址。',
  },

  // 36. Lei Jun (Xiaomi)
  {
    leaderName: 'Lei Jun',
    publishedAt: '2026-11-17',
    sourceTitle: '财新网：雷军谈小米汽车月销破 5 万与“AI 下一波在物理世界闭环”',
    sourceUrl: 'https://companies.caixin.com/2026-11-17/102505868.html',
    domainTag: '汽车与自动驾驶',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '雷军在 2026 年 11 月公开交流及微博中指出，小米汽车单月交付已突破 5 万辆，AI 产业的下一轮主战场是从屏幕走向智能汽车与人形机器人的“物理世界闭环”。',
    evidenceQuote:
      '人工智能的下一波浪潮不只是屏幕里的对话，而是通过智能汽车、智能工厂与人形机器人走进物理世界，形成硬件、数据与大模型的深度闭环。',
    evidenceTranslation: null,
    reasoningPremise: '消费电子、智能汽车与家庭终端的规模化出货，为小米沉淀真实物理交互数据与端云协同算力提供了独特场景。',
  },

  // 37. Christophe Fouquet (ASML)
  {
    leaderName: 'Christophe Fouquet',
    publishedAt: '2026-05-14',
    sourceTitle: 'MLQ.ai: ASML CEO Christophe Fouquet Warns Cutting China Off Entirely Would Backfire',
    sourceUrl: 'https://mlq.ai/news/asml-ceo-fouquet-says-cutting-china-off-entirely-would-backfire/',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '傅恪礼公开警告，如果西方对华半导体设备实施彻底断供，不仅无法长期阻止中国芯片产业进步，反而会倒逼其举国加速攻克国产光刻与成熟制程自主替代。',
    evidenceQuote:
      'Attempting to cut China off completely from semiconductor equipment will backfire—it creates the strongest possible incentive to accelerate domestic self-sufficiency across the entire chip supply chain.',
    evidenceTranslation:
      '试图在半导体设备领域对中国实施彻底断供只会适得其反——这会制造出最强烈的倒逼动力，加速中国在整个芯片供应链实现国产自主替代。',
    reasoningPremise: '全球半导体分工建立在数十年跨国协同基础上，过度出口管制既削弱欧美设备商研发再投资，也重塑替代供应链。',
  },

  // 38. Larry Ellison (Oracle)
  {
    leaderName: 'Larry Ellison',
    publishedAt: '2026-09-08',
    sourceTitle: 'TIME100 AI 2026: Larry Ellison on Private Enterprise Data Reasoning & Healthcare AI',
    sourceUrl: 'https://time.com/collection/time100-ai/2026/larry-ellison/',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '拉里·埃里森指出，公开互联网数据已被大模型充分挖掘，下一阶段真正的商业金矿是让多模型在严格权限隔离下推理企业私有数据库与医疗临床记录。',
    evidenceQuote:
      'The next frontier of AI value is not scraping public web pages again—it is securely reasoning over private enterprise databases, hospital records, and mission-critical industry workflows.',
    evidenceTranslation:
      'AI 价值的下一片前沿不是再次抓取公开网页，而是在严格安全保障下，对企业私有数据库、医院临床记录和关键行业工作流进行深度推理。',
    reasoningPremise: '全球大量核心业务与医疗数据沉淀在关系型数据库中，数据库原生向量检索与安全推理能力构成高黏性壁垒。',
  },

  // 39. Sergey Brin (Google Co-Founder)
  {
    leaderName: 'Sergey Brin',
    publishedAt: '2026-09-11',
    sourceTitle: 'Business Insider: Sergey Brin Hands-On With Google Gemini & DeepMind Teams on Path to AGI',
    sourceUrl: 'https://www.businessinsider.com/sergey-brin-google-gemini-ai-microkitchen-2026-9',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '谢尔盖·布林重返一线与 Gemini 及 DeepMind 研究团队并肩攻关，认为递归式自我改进与代码推理进步正以前所未有的速度拉近通往通用人工智能的距离。',
    evidenceQuote:
      'Working hands-on with our Gemini researchers every week makes it clear how rapidly reasoning and self-improvement loops are advancing toward genuine artificial general intelligence.',
    evidenceTranslation:
      '每周与 Gemini 研究人员在一线并肩攻关让我真切感受到，模型推理与自我改进闭环正以惊人速度向真正的通用人工智能逼近。',
    reasoningPremise: '前沿模型在代码生成、数学证明与自动化实验验证上的提效，正反过来加速大模型自身的架构迭代周期。',
  },

  // 40. Kaiming He (MIT)
  {
    leaderName: 'Kaiming He',
    publishedAt: '2025-11-17',
    sourceTitle: 'arXiv:2511.13720 — Back to Basics: Let Denoising Generative Models Denoise (JiT)',
    sourceUrl: 'https://arxiv.org/abs/2511.13720',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary:
      '何恺明团队发表 JiT（Just Image Transformers）论文，证明回归第一性原理、让扩散模型直接在像素空间预测干净图像而非复杂隐空间噪声，可用极简纯 Transformer 架构实现顶尖视觉生成。',
    evidenceQuote:
      'By returning to basics and letting plain Transformers predict clean data directly under the manifold assumption, we achieve competitive high-resolution visual generation without complex tokenizers or latent VAEs.',
    evidenceTranslation:
      '通过回归本质、基于流形假设让标准 Transformer 直接预测干净图像数据，我们无需复杂分词器或隐空间自编码器即可实现极具竞争力的高分辨率视觉生成。',
    reasoningPremise: '高维自然图像分布集中在低维流形上，直接预测干净样本比预测高维无结构噪声更符合神经网络表达容量。',
  },

  // 41. Sanjay Mehrotra (Micron Technology)
  {
    leaderName: 'Sanjay Mehrotra',
    publishedAt: '2026-07-22',
    sourceTitle: 'Crypto Briefing: Micron CEO Sanjay Mehrotra Says HBM Memory Has Become a Strategic AI Asset',
    sourceUrl: 'https://cryptobriefing.com/micron-ceo-memory-strategic-asset-ai/',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '桑杰·梅赫罗特拉指出，高带宽内存（HBM）已从周期性大宗商品跃升为决定大模型训练与长上下文推理上限的“战略级 AI 资产”，长单锁定正延伸至本十年末。',
    evidenceQuote:
      'High-bandwidth memory is no longer a commodity component—it has become a strategic asset governing AI model scale and inference throughput, with customers signing multi-year supply commitments.',
    evidenceTranslation:
      '高带宽内存已不再是普通大宗元器件，而是决定了 AI 模型规模与推理吞吐上限的战略资产，客户正为此签署跨年度长期供应协议。',
    reasoningPremise: '大模型推理受限于“内存墙”而非纯算力峰值，HBM3E/HBM4 的晶圆消耗倍数与封装良率造成结构性紧平衡。',
  },

  // 42. David Ricks (Eli Lilly)
  {
    leaderName: 'David Ricks',
    publishedAt: '2026-06-18',
    sourceTitle: 'Endpoints News: Eli Lilly CEO David Ricks Seeks Exit Velocity for Pharma With AI Drug Discovery',
    sourceUrl: 'https://endpoints.news/eli-lilly-ceo-david-ricks-seeks-exit-velocity-for-pharmas-future/',
    domainTag: '医药与生命科学',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '戴文睿表示礼来正借助代谢疾病现金流大举投资 AI 药物发现与生物算力平台，目标打破传统制药高失败率魔咒、为新药研发管线打造跨越式“逃逸速度”。',
    evidenceQuote:
      'By pairing our clinical biology datasets with AI-native molecular design and supercomputing, we aim to achieve exit velocity on R&D productivity and tackle previously undruggable diseases.',
    evidenceTranslation:
      '通过将我们的临床生物学数据资产与 AI 原生分子设计及超算结合，我们的目标是让研发生产率实现“逃逸速度”，攻克过去不可成药的疑难疾病。',
    reasoningPremise: '蛋白结构预测与湿实验自动化闭环能够大幅提升临床前候选分子命中率，压缩十年十亿美元级的新药研发成本。',
  },

  // 43. Tekedra Mawakana (Waymo)
  {
    leaderName: 'Tekedra Mawakana',
    publishedAt: '2026-05-19',
    sourceTitle: "Automotive World: Waymo Co-CEO Tekedra Mawakana Sets 1 Million Weekly Rides Metric for 2026",
    sourceUrl: 'https://www.automotiveworld.com/news/waymos-metric-for-2026-success-one-million-weekly-rides/',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '特克德拉·马瓦卡纳明确将“每周百万次付费无人驾驶出行”列为 Waymo 规模化商业验证的核心标尺，强调安全透明度与多城市复制能力是 Robotaxi 迈向盈利的关键。',
    evidenceQuote:
      'Scaling toward one million weekly autonomous rides across expanding U.S. and international markets proves that safety-first Waymo Driver technology can become everyday public infrastructure.',
    evidenceTranslation:
      '随着我们在更多美国及海外城市向每周一百万次无人驾驶订单迈进，这证明以安全为先的 Waymo Driver 技术能够成为日常公共出行基础设施。',
    reasoningPremise: '第六代硬件传感器大幅降本叠加高密度车队调度利用率提升，推动无人出租车单位里程成本逼近盈亏平衡线。',
  },

  // 44. Tobias Meyer (DHL Group)
  {
    leaderName: 'Tobias Meyer',
    publishedAt: '2026-07-02',
    sourceTitle: 'DHL Group Press Release: Contract Extension for CEO Tobias Meyer Through 2031 & Strategy 2030',
    sourceUrl:
      'https://group.dhl.com/en/media-relations/press-releases/2026/dhl-group-extends-contract-of-ceo-tobias-meyer.html',
    domainTag: '工业制造与物流',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '托比亚斯·迈尔在续任 DHL 集团 CEO 至 2031 年之际表示，全球供应链正从单一低成本转向“多极韧性”，数字化清关、绿色航空燃料与医药冷链将成为长期增长支柱。',
    evidenceQuote:
      'Global trade is not disappearing—it is diversifying into more resilient, multi-polar corridors, and our Strategy 2030 positions DHL to lead in digital logistics, life sciences cold chain, and decarbonized freight.',
    evidenceTranslation:
      '全球贸易并未消失，而是正在多元化重塑为更具韧性的多极走廊；我们的 2030 战略旨在让 DHL 持续领跑数字物流、生命科学冷链和低碳货运领域。',
    reasoningPremise: '近岸外包与跨区域制造分散化增加了中间品跨境流转频次，推升具备全球网络与合规能力的综合物流商份额。',
  },

  // 45. Marc Raibert (Robotics and AI Institute)
  {
    leaderName: 'Marc Raibert',
    publishedAt: '2026-11-28',
    sourceTitle: 'The Robot Report: Marc Raibert & RAI Institute Advance Athletic Intelligence and Physical AI',
    sourceUrl: 'https://www.therobotreport.com/top-10-robotics-stories-of-november-2026/',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '马克·雷伯特强调物理 AI 不能忽视动力学本体与实时全身控制，把强化学习、感知认知与高动态运动智能深度耦合，才能让机器人真正适应复杂非结构化物理环境。',
    evidenceQuote:
      'True physical AI must fuse athletic intelligence—dynamic balance, dexterity, and real-time whole-body control—with cognitive reasoning so robots can operate reliably outside scripted demos.',
    evidenceTranslation:
      '真正的物理 AI 必须将运动智能（动态平衡、灵巧操作与实时全身控制）与认知推理深度融合，机器人才可能在剧本化演示之外的真实世界中可靠作业。',
    reasoningPremise: '纯视觉语言模型缺乏高频力控与物理接触直觉，只有结合高动态本体控制与仿真训练才能跨越真实落地鸿沟。',
  },

  // 46. Pan Gongsheng (PBOC Governor)
  {
    leaderName: 'Pan Gongsheng',
    publishedAt: '2026-10-16',
    sourceTitle: '人民网财经：潘功胜谈适度宽松货币政策与防范 AI 资产估值波动的宏观审慎框架',
    sourceUrl: 'http://finance.people.com.cn/n1/2026/1016/c1004-40815701.html',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '潘功胜公开指出，央行将坚持支持性的适度宽松货币政策立场服务实体经济高质量发展，同时完善覆盖非银机构与科技资产估值波动的宏观审慎管理工具箱。',
    evidenceQuote:
      '实施好适度宽松的货币政策，保持流动性充裕以支持实体经济和科技创新，同时密切关注全球金融市场与前沿科技领域估值波动可能带来的跨境传导风险。',
    evidenceTranslation: null,
    reasoningPremise: '在宏观稳增长与防风险双重目标下，结构性金融工具既要引导资金流向硬科技，也需前瞻对冲外部资产周期外溢。',
  },

  // 47. Ren Zhengfei (Huawei Founder)
  {
    leaderName: 'Ren Zhengfei',
    publishedAt: '2025-12-05',
    sourceTitle: '中国新闻网：任正非与 ICPC 选手座谈——“算力过剩时代一定会到来，AI 主战场在行业落地”',
    sourceUrl: 'https://www.chinanews.com.cn/cj/2025/12-05/10527936.shtml',
    domainTag: 'AI与世界模型',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary:
      '任正非在与 ICPC 全球编程竞赛师生座谈时预言“算力过剩的时代一定会到来”，指出中国发展 AI 应避开纯模型喧嚣，扎根矿山、制造、港口与医疗等千行百业的实体应用。',
    evidenceQuote:
      '算力过剩的时代一定会到来，不要只盯着通用大模型本身；人工智能真正创造社会价值的主战场，在于与通信网络、能源电力以及工农业实体场景深度结合。',
    evidenceTranslation: null,
    reasoningPremise: '芯片集群与推理效率提升终将压平算力稀缺溢价，长期壁垒在于对复杂工业机理、可靠通信网与垂直数据闭环的掌控。',
  },

  // 48. Changpeng Zhao (CZ)
  {
    leaderName: 'Changpeng Zhao',
    publishedAt: '2026-10-08',
    sourceTitle: 'Crypto Briefing: CZ Warns on X That AI-Accelerated Exploits Demand Industry-Wide Defense',
    sourceUrl: 'https://cryptobriefing.com/cz-warns-crypto-hacks-per-day/',
    domainTag: '金融与资本配置',
    platform: 'x',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary:
      '赵长鹏（CZ）在 X 平台发出安全警示，指出黑客借助 AI 自动化审计漏洞正让加密与 Web3 攻击呈现高频常态化，呼吁行业大幅提高安全预算并建立跨平台联防机制。',
    evidenceQuote:
      'AI is dramatically accelerating how attackers discover smart-contract and infrastructure vulnerabilities; every crypto builder must treat security defense and real-time threat sharing as top priority.',
    evidenceTranslation:
      'AI 正在急剧加速攻击者发现智能合约与基础设施漏洞的速度；每一位加密行业建设者都必须把安全防御与实时威胁共享放在最高优先级。',
    reasoningPremise: '代码大模型显著降低了自动化漏洞挖掘门槛，而链上资产不可逆结算的特性使安全短板会被成倍放大。',
  },

  // 49. Justin Sun (TRON Founder)
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-11-05',
    sourceTitle: 'PANews：孙宇晨公开分享稳定币结算网络、AI Agent 支付与 RWA 资产上链趋势',
    sourceUrl: 'https://www.panewslab.com/zh/articles/01a226d0-06ac-73dd-a754-7c2b154ae6a8',
    domainTag: '金融与资本配置',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '孙宇晨在 X 与行业峰会发声指出，低费率高吞吐公链上的稳定币结算正成为 AI Agent 自主微支付与现实世界资产（RWA）全球流转的核心金融轨道。',
    evidenceQuote:
      '稳定币全球高频结算已经跑通了现实商业闭环，下一步最大的增量来自 AI Agent 机器间自主结算以及更多合规现实世界资产（RWA）上链流转。',
    evidenceTranslation: null,
    reasoningPremise: 'AI 智能体无法像自然人一样开立传统银行账户，7×24 小时可编程稳定币支付天然契合机器经济微结算需求。',
  },

  // 50. Satya Nadella (Microsoft)
  {
    leaderName: 'Satya Nadella',
    publishedAt: '2026-08-28',
    sourceTitle: 'StartupHub.ai: Satya Nadella Champions Multi-Model Enterprise AI Platform Strategy Across Azure',
    sourceUrl:
      'https://www.startuphub.ai/ai-news/ai-figures/2026/figure-satya-nadella-multi-model-vs-pichai-gemini-2026-08-28',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '纳德拉重申微软坚持“多模型中立平台”战略，认为企业客户不会只押注单一基座模型，Azure 与 Copilot 生态的核心价值在于帮企业按成本与任务灵活路由最优模型并治理数据权限。',
    evidenceQuote:
      'Enterprise customers want model choice, governance, and seamless integration into their existing workflows—not lock-in to a single model family as frontier capabilities rapidly commoditize.',
    evidenceTranslation:
      '企业客户需要的是模型选择权、合规治理以及与现有工作流的无缝集成，而不是在前沿模型能力快速商品化之际被绑定在单一模型家族上。',
    reasoningPremise: '当多家前沿模型性能差距收窄，云平台的企业数据治理、安全合规与多模型编排层将捕获更高的长期软件附加值。',
  },

  // 51. Sundar Pichai (Google / Alphabet)
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2026-08-28',
    sourceTitle: 'StartupHub.ai: Sundar Pichai Defends Google Full-Stack AI Advantage From TPUs to Gemini',
    sourceUrl:
      'https://www.startuphub.ai/ai-news/ai-figures/2026/figure-satya-nadella-multi-model-vs-pichai-gemini-2026-08-28',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '桑达尔·皮查伊强调谷歌从自研 TPU 芯片、数据中心基础设施到 Gemini 原生多模态模型与搜索/云产品的全栈协同，能在推理单位成本与迭代速度上构建难以复制的结构优势。',
    evidenceQuote:
      'Our full-stack approach—co-designing custom TPUs, Gemini models, and global products serving billions of users—lets us drive down inference cost per token faster than anyone else.',
    evidenceTranslation:
      '我们的全栈协同路线——联合设计自研 TPU 芯片、Gemini 模型以及服务数十亿用户的全球产品——让我们能够比任何对手更快地压低单 Token 推理成本。',
    reasoningPremise: '自研专用芯片免除外部 GPU 溢价，叠加数十亿级搜索与安卓入口反馈循环，在推理规模经济上具备显著护城河。',
  },

  // 52. Pony Ma (Tencent)
  {
    leaderName: 'Pony Ma',
    publishedAt: '2026-01-26',
    sourceTitle: '新华网：马化腾在腾讯员工大会定调 AI 是当前最值得坚定投入的核心战场',
    sourceUrl: 'https://www.news.cn/tech/20260126/d7cce7d14e6640348675d5f8673d5141/c.html',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '马化腾在 2026 年初腾讯员工大会上指出，AI 是当前唯一值得不惜投入重注的大赛道，强调腾讯不盲目跟风短期营销烧钱，而是把大模型能力扎实融入微信、社交协作与企业生产力场景。',
    evidenceQuote:
      'AI 是我们当前最值得坚定投入的战略方向，关键在于稳扎稳打、回归用户真实高频场景，把智能体能力自然融入社交、内容与办公产品底座中。',
    evidenceTranslation: null,
    reasoningPremise: '超级应用的高频真实场景与数据合规治理优势，决定了产品级体验渗透往往比孤立对话入口更具长期留存力。',
  },

  // 53. Robin Li (Baidu)
  {
    leaderName: 'Robin Li',
    publishedAt: '2026-11-12',
    sourceTitle: '搜狐科技：李彦宏百度世界 2026 演讲《下一幕，智能组织》',
    sourceUrl: 'https://m.sohu.com/a/1100769986_121160979',
    domainTag: 'AI与世界模型',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '李彦宏在百度世界 2026 发表《下一幕，智能组织》主题演讲，提出 AI 如同“新电能”，企业不能只换工具不改厂房，下一阶段竞争将全面转向以智能体为核心的“智能组织”重构。',
    evidenceQuote:
      'AI 就像当年的电力，如果只把蒸汽机换成电机却不改造厂房与协作流程，生产率无法爆发；人工智能的下一幕，是企业全面迈向人机协同的“智能组织”。',
    evidenceTranslation: null,
    reasoningPremise: '历史上的电气化红利直到工厂按电力布局重塑产线流程才真正释放，AI 落地同样取决于组织制度与业务流程再造。',
  },

  // 54. Wang Chuanfu (BYD)
  {
    leaderName: 'Wang Chuanfu',
    publishedAt: '2026-12-02',
    sourceTitle: '欧美同学会 / APEC 峰会：王传福谈中国绿色技术创新与新能源汽车全球本土化共赢',
    sourceUrl: 'https://www.wrsa.net/1000568/2026/12-02/content_42556640.htm',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '王传福在 2026 年底峰会发声指出，中国持续推进的电池与新能源技术创新已大幅压低全球绿色转型成本，比亚迪正通过海外本土化建厂与整车智能化升级构建全球共赢格局。',
    evidenceQuote:
      '中国新能源汽车与绿色电池产业的规模化创新，正在大幅降低全球低碳转型的门槛；未来我们将坚定推进海外本地化制造与整车智能电动融合，实现与当地市场共赢。',
    evidenceTranslation: null,
    reasoningPremise: '垂直整合供应链叠加海外属地化产能布局，能够同时化解贸易壁垒并把中国三电技术红利转化为全球市场份额。',
  },

  // 55. Wang Xingxing (Unitree Robotics)
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-08-22',
    sourceTitle: '财联社：王兴兴谈具身智能“ChatGPT 时刻”或在 2–10 年内到来，关键在泛化能力',
    sourceUrl: 'https://www.cls.cn/detail/2459068',
    domainTag: '具身智能',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '王兴兴在 2026 世界机器人大会公开演讲中指出，当前具身智能最大瓶颈已不在硬件本体而在陌生环境泛化能力，预计人形机器人迎来“ChatGPT 临界点”快则 2–3 年、慢则 5–10 年。',
    evidenceQuote:
      '当前具身智能最大的短板不是硬件做不出来，而是通用模型在陌生环境里的泛化能力不足；当机器人带到任意新场景靠语音就能完成 80% 任务时，ChatGPT 时刻就会到来，快则两三年，慢则五到十年。',
    evidenceTranslation: null,
    reasoningPremise: '国内机电一体化与关节执行器成本已大幅下探，真正决定千家万户渗透节奏的瓶颈在于统一具身大模型的通用操作泛化。',
  },

  // 56. C.C. Wei (TSMC)
  {
    leaderName: 'C.C. Wei',
    publishedAt: '2026-06-03',
    sourceTitle: '经理人月刊：魏哲家谈 AI 绝对是大趋势，“人们需要的不是会跳舞的机器人”',
    sourceUrl: 'https://www.managertoday.com.tw/articles/view/71880',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '魏哲家在公开演讲中强调 AI 是未来十年确定无疑的大趋势，台积电正以 2 纳米与先进封装承接全球算力爆发，同时务实提醒产业界“人们需要的不是会跳舞的机器人，而是扎实解决问题的工程落地”。',
    evidenceQuote:
      'AI 是绝对不可逆的大趋势，台积电二十年制程密度百倍跃进正好迎上这波浪潮；但产业必须务实，人们真正需要的不是只会跳舞的机器人，而是结合专业经验解决现实效率难题的工具。',
    evidenceTranslation: null,
    reasoningPremise: '2nm GAA 晶体管与 CoWoS 先进封装持续突破物理能效极限，确保台积电在 AI 芯片百花齐放中稳居价值链核心。',
  },
];
