import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * 孙宇晨（Justin Sun）2026 全年核心预测与公开观点扩充（12 条一手核实记录）：
 * - 时间跨度：2026-04-14 至 2026-12-02，全面补齐其在香港 Web3 嘉年华、东京 WebX 2026、
 *   香港 Bitcoin Asia 2026、新加坡 TOKEN2049、Blockworks DAS Asia、Binance Blockchain Week 2026、
 *   吴说专访及官方社媒发布的全部重要 2026 年度预测与判断。
 * - 涵盖主线：后量子安全（Q-Day）、物理 AI 与具身智能、AI 智能体五年最大加密用例、比特币四年周期弱化、
 *   美国监管“两年宽限期”、24/7 代币化美股与美债 RWA、ETH 双顶减仓 vs BTC 冷存储、TRON 市值超越京东、
 *   2026 年 12 月新 AI 应用落地，以及纯 AI 交易红利进入平台期。
 */
export const JUSTIN_SUN_2026_SOURCES: CoverageSource[] = [
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-04-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Crypto.news 报道 · 孙宇晨启动波场后量子抗破解升级并公布 2026 路线图',
    sourceUrl: 'https://crypto.news/justin-sun-sets-2026-timeline-for-tron-quantum-resistant-upgrade/',
    domainTag: '半导体与算力基础设施',
    summary: '孙宇晨正式启动波场 TRON 后量子抗破解升级计划并设定 2026 年测试网与主网推进时间表，警示行业在追逐 AI 应用红利的同时，必须高度警惕 AI 加速量子计算破解现有加密体系（Q-Day）的核心风险。',
    evidenceQuote:
      "As the founder of a major cryptocurrency, we should, while focusing on the benefits of AI applications, pay close attention to the risks brought by AI development, with quantum computing's decryption being the most core key. While Bitcoin debates whether to freeze vulnerable coins and Ethereum forms research committees, TRON is building. Today I'm announcing that TRON is officially launching its post-quantum upgrade initiative.",
    evidenceTranslation:
      '作为主流加密货币的创始人，我们在关注 AI 应用带来红利的同时，必须高度警惕 AI 发展伴随的风险，其中量子计算的解密威胁是最核心的关键。当比特币社区还在争论是否冻结易受攻击的币、以太坊还在组建研究委员会时，波场已经开始动手建设。今天我宣布波场正式启动后量子升级计划。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2026,
    reasoningPremise: 'AI 算力与算法加速量子纠错突破，提前部署后量子签名体系将成为主流公链抵御长期底层密码学风险的必修课。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-05-16',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '新浪新闻实录 · 孙宇晨论“物理 AI”：只会聊天的 AI 已过时，2026 具身智能进入爆发期',
    sourceUrl: 'https://www.sina.cn/news/detail/5299039524619141.html',
    domainTag: '具身智能',
    summary: '孙宇晨在 2026 年春夏季公开演讲与社媒发言中将 2026 年定性为新旧文明分水岭，断言“只会聊天的 AI 已经过时”，未来三年主线是涵盖具身智能、无人机、空间计算与太空探索的“物理 AI”，并将波场 DAO AI 基金大幅加码押注该赛道。',
    evidenceQuote:
      'AI不应停留在虚拟对话和内容生成层面，2026年之后的重要方向是“物理AI”，包括具身智能、无人机、空间计算、太空探索等领域。只会聊天的AI，已经过时了。2026年具身智能进入爆发期，无人机是AI在物理世界首个商业闭环，空间计算是AI理解物理世界的关键。',
    evidenceTranslation: null,
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '纯文本与内容生成大模型的边际商业红利逐渐触顶，能够感知重力、空间与因果律并在实体世界执行闭环动作的物理 AI 正接棒成为下一轮产业爆发点。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-07-15',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Foresight News 实录 · 孙宇晨日本 WebX 2026 主题演讲：区块链是 AI 智能体唯一金融底座',
    sourceUrl: 'https://dev.foresightnews.pro/article/detail/98747',
    domainTag: 'AI与世界模型',
    summary: '孙宇晨在日本东京 WebX 2026 大会发表主题演讲指出，随着 AI 智能体从智能决策跨入自主交易阶段，传统银行无法为机器开户，区块链凭借无需许可、透明与可编程结算能力正成为 AI 智能体机器间支付（M2M）不可或缺的底层金融底座。',
    evidenceQuote:
      '随着AI智能体从智能决策走向自主交易，数字身份、独立资金管理、开放支付通道与可信结算成为核心刚需。传统银行无法为AI提供账户，而区块链的无需许可、透明和可编程结算特性正补齐这一短板，成为AI智能体接入全球金融体系的底层基础设施。',
    evidenceTranslation: null,
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: 'AI Agent 规模化执行高频微支付、算力采购与 API 结算时，只能依托无需人工 KYC 审核的链上钱包与稳定币清算网络。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-08-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '钜亨网（CNYES）报道 · 孙宇晨香港 Bitcoin Asia 2026 对话：四年减半周期影响力正在下降',
    sourceUrl: 'https://news.cnyes.com/news/id/6587629',
    domainTag: '金融与资本配置',
    summary: '孙宇晨在 2026 年 8 月香港 Bitcoin Asia 2026 峰会炉边对话中判断，比特币传统的“四年减半周期”虽仍存在但影响力持续减弱，市场驱动力已转向机构资金、稳定币与链上资产，比特币正确立类似传统金融体系中黄金的顶级抵押品地位。',
    evidenceQuote:
      '比特币“四年减半周期”仍然存在，但影响力正在下降。比特币仍然是加密行业的重要抵押品，就像黄金在传统金融体系中的作用一样。',
    evidenceTranslation: null,
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '比特币新增挖矿供应占总流通盘比例日趋微小，机构 ETF 资金流、宏观流动性与稳定币结算规模正取代减半成为主导定价变量。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-10-08',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Cointelegraph YouTube 视频专访（TOKEN2049 新加坡）· 孙宇晨称加密行业正处“两年宽限期”',
    sourceUrl: 'https://www.youtube.com/watch?v=53Owd8mjMgU',
    domainTag: '公共政策与治理',
    summary: '孙宇晨在 2026 年 10 月新加坡 TOKEN2049 接受 Cointelegraph 视频专访时发出冷静提醒：美国友好监管环境实质上只给了加密货币行业“两年宽限期”，全行业必须在此窗口期内向普通大众交付真实可见的产品效用。',
    evidenceQuote:
      'Crypto has a two-year grace period to prove its real-world utility and deliver tangible benefits to everyday users.',
    evidenceTranslation:
      '加密行业拥有两年的宽限期，必须在此期间证明自身的现实效用，并为普通用户带来切实可见的益处。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '政策周期存在明显选举与民意约束，若加密行业无法在两年的宽松窗口内将技术转化为大众日常金融普惠工具，监管钟摆仍可能再度收紧。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-10-08',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Cointelegraph YouTube / TOKEN2049 新加坡主舞台 · 孙宇晨预测五年内 AI 智能体成加密最大用例',
    sourceUrl: 'https://www.youtube.com/watch?v=53Owd8mjMgU',
    domainTag: 'AI与世界模型',
    summary: '孙宇晨在 2026 年 10 月新加坡 TOKEN2049 与 Blockworks DAS Asia 主舞台给出明确五年预测：使用加密货币的 AI 智能体将在未来五年（2031 年前）成长为整个数字资产行业规模最大的核心应用场景。',
    evidenceQuote:
      "AI agents using crypto will become the industry's biggest use case within the next five years.",
    evidenceTranslation:
      '使用加密货币的 AI 智能体，将在未来五年内成为整个行业最大的应用场景。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '自主软件智能体 24 小时全天候管理钱包、调用模型服务与执行链上交易，其交易频次和规模终将远超人类手动操作上限。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-10-19',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CryptoBriefing 报道 · 孙宇晨阐述波场超越数字美元的代币化美股与美债 RWA 规划',
    sourceUrl: 'https://cryptobriefing.com/justin-sun-tron-tokenized-stocks-plans/',
    domainTag: '金融与资本配置',
    summary: '孙宇晨于 2026 年 10 月公布波场超越稳定币的下一阶段战略：依托美国 SEC 与 CFTC 现有的支持性监管框架，即便无需等待国会新立法，波场也将加速推出全天候 24/7 代币化美股与美债资产，让新兴市场用户一键直连华尔街美元资产。',
    evidenceQuote:
      'Supportive frameworks from regulatory bodies such as the CFTC and SEC provide sufficient footing to move forward with tokenized equities and U.S. Treasuries on TRON, extending beyond digital dollars to give emerging markets 24/7 on-chain access to traditional dollar-denominated assets.',
    evidenceTranslation:
      '来自 CFTC 和 SEC 等监管机构的支持性框架，已为波场推进代币化股票与美国国债提供了足够立足点，使我们得以超越数字美元，为新兴市场用户提供全天候 24/7 的链上传统美元资产通道。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '在稳定币沉淀数百亿美元新兴市场用户之后，将高流动性美股与国债收益资产引入同一清算轨道，可大幅提升资金留存与资本效率。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-11-01',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'ZyCrypto 报道（援引吴说专访）· 孙宇晨称以太坊现“脆弱双顶”已减持 80%–90% 仓位',
    sourceUrl: 'https://zycrypto.com/tron-ceo-says-ethereums-fragile-double-top-prompted-him-to-sell-80-90-of-eth-holdings/',
    domainTag: '金融与资本配置',
    summary: '孙宇晨在 2026 年秋末专访中透露，自己在 3,600 至 4,000 美元区间清仓了 80% 至 90% 的激进以太坊头寸并转投美股加密概念股，理由是以太坊走势呈现“脆弱双顶”结构；与此同时，其核心比特币冷钱包底仓丝毫未动。',
    evidenceQuote:
      "I sold 80% to 90% of my aggressive Ethereum holdings in the $3,600 to $4,000 range due to Ethereum's fragile double top pattern, reallocating into U.S. crypto equities while leaving foundational Bitcoin holdings untouched in cold storage.",
    evidenceTranslation:
      '由于以太坊走势呈现出脆弱的双顶形态，我在 3,600 至 4,000 美元区间卖出了 80% 到 90% 的激进以太坊持仓，转而配置美股加密股票，同时我的底层比特币资产依然原封不动地留在冷钱包中。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '在周期高位果断兑现弹性公链仓位并切换至具备合规资本溢价的美股加密标的，同时保留比特币作为跨周期底层压舱石，体现攻守兼备的仓位风控。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-11-09',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Crypto.news 报道 · 孙宇晨宣布火币 HTX 正式上线 20 只代币化美股现货交易',
    sourceUrl: 'https://crypto.news/justin-sun-htx-us-stock-trading-tokenized-stocks/',
    domainTag: '金融与资本配置',
    summary: '孙宇晨于 2026 年 11 月 9 日正式宣布火币 HTX 上线首批 20 只美股代币化现货交易，标志着其“加密交易所与传统美股融合”的 RWA 战略正式进入面向全球散户与机构的实盘落地阶段。',
    evidenceQuote:
      'US stock spot trading has officially launched on Huobi HTX.',
    evidenceTranslation:
      '美股现货交易已正式在火币 HTX 上线。',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '传统券商存在开户门槛高、地域限制与非交易时段割裂痛点，加密交易平台承接 24/7 美股代币化流动性具备天然全球化分发优势。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-11-17',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CryptoNews.net 报道 · 孙宇晨预测波场 TRON 市值将很快超越京东',
    sourceUrl: 'https://cryptonews.net/news/altcoins/33764563/',
    domainTag: '软件',
    summary: '孙宇晨在 2026 年 11 月公开发声预测波场 TRON 市值将很快超越电商巨头京东，并特别强调波场仅依靠约 500 人的精干团队即可撬动比肩数十万员工传统巨头的资本体量，彰显去中心化协议极致的组织人均杠杆。',
    evidenceQuote:
      "JD.com's market cap will soon be lower than TRON's. TRON has 500 employees.",
    evidenceTranslation:
      '京东的市值很快就会低于波场 TRON，而波场只有 500 名员工。',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '高吞吐金融清算协议依靠全球节点与开源生态扩张，无需传统零售物流重资产人力堆叠，单位人效与协议利润率远高于传统互联网巨头。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-11-29',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Binance 官方 YouTube（Binance Blockchain Week 2026）· 孙宇晨预告 12 月底上线波场代币化股票与新 AI 应用',
    sourceUrl: 'https://www.youtube.com/watch?v=Kktq0WqEH18',
    domainTag: 'AI与世界模型',
    summary: '在 2026 年 11 月底 Binance Blockchain Week 主舞台对话中，孙宇晨预告波场计划于 2026 年 12 月底正式上线链上代币化股票并同步发布全新 AI 应用，同时披露其个人 Tron Bot 已实现跨 Solana、BNB Chain、以太坊与 Base 的多链支付，预言加密与 AI 融合应用将迎来大爆发。',
    evidenceQuote:
      'TRON plans to launch tokenized stocks at the end of December and release a new AI application in the same month. My personal Tron Bot can already complete payments across Solana, BNB Chain, Ethereum, and Base, and we expect a large number of applications combining cryptocurrency and AI to emerge.',
    evidenceTranslation:
      '波场计划在 12 月底上线代币化股票，并在同月发布一款全新 AI 应用。我个人的 Tron Bot 已经能够跨 Solana、BNB Chain、以太坊和 Base 完成支付，预计未来将涌现大量加密货币与 AI 深度结合的应用。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '1m',
    targetYear: 2026,
    reasoningPremise: '跨链 AI 支付机器人打通多链流动性孤岛，与代币化股票等高价值资产结合后，将加速链上金融从单一币种炒作迈向自动化资产配置时代。',
  },
  {
    leaderName: 'Justin Sun',
    publishedAt: '2026-12-02',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Phemex News 报道 · 孙宇晨称纯 AI 交易红利期已过、行业正步入平台期',
    sourceUrl: 'https://phemex.com/news/article/justin-sun-says-ai-trading-peak-has-passed-industry-entering-plateau-105433',
    domainTag: 'AI与世界模型',
    summary: '孙宇晨于 2026 年 12 月初发表冷静研判：纯代码与数字层面的“低垂果实”已基本摘尽，轻松躺赢的 AI 交易高峰期已经过去，行业正进入平台期；当前 AI 成就高度依赖过去 40 年互联网积累的存量数据，而 AI 智能体与真实人类交互仍面临不可控性瓶颈。',
    evidenceQuote:
      "Today's AI achievements rely heavily on massive data accumulated by the internet over the past 40 years. The peak period of easy AI trading has passed and the industry is entering a plateau phase as low-hanging fruit in pure numbers and code is exhausted.",
    evidenceTranslation:
      '当今 AI 的成就高度依赖互联网过去 40 年积累的海量数据。随着纯数字和代码领域的低垂果实被摘尽，轻松获利的 AI 交易高峰期已经过去，行业正步入平台期。',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: '单纯基于互联网历史语料与量化套利的 AI 叙事边际收益递减，下一阶段突破必须走向可控的真实世界交互、链上支付验证与实体数据闭环。',
  },
];
