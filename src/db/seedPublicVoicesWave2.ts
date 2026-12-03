import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Wave 2 public news, X, official blogs, shareholder letters, memos, and interviews (2024–2026):
 * 1. Elevates all 18 leaders previously at 4 viewpoints to >=6 viewpoints each (+36).
 * 2. Adds 42 verified social/blog/letter/news voices across 37 global & domestic leaders.
 */
export const PUBLIC_VOICES_WAVE2_SOURCES: CoverageSource[] = [
  // =========================================================================
  // PART A: Elevating all 18 4-viewpoint leaders to >= 6 viewpoints (+36)
  // =========================================================================

  // 1. Hock Tan (Broadcom)
  {
    leaderName: 'Hock Tan',
    publishedAt: '2025-12-12',
    sourceTitle: 'Broadcom Q4 FY2025 Earnings Call Transcript',
    sourceUrl: 'https://www.fool.com/earnings/call-transcripts/2025/12/12/broadcom-avgo-q4-2025-earnings-call-transcript/',
    domainTag: '半导体与算力基础设施',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '陈福阳指出超大云厂商坚持掌控自身算力命运，正沿着多年路线图持续推进自研定制 AI 加速器（XPU），这是博通定制芯片业务高速增长的底层动力。',
    evidenceQuote:
      'In fact, they prefer to control their own destiny by continuing to drive their multiyear journey to create their own custom AI accelerators or XPU RECs as we call them.',
    evidenceTranslation:
      '事实上，他们更希望掌控自己的命运，因此会持续推进多年期的自研路线图，打造属于自己的定制 AI 加速器，也就是我们所称的 XPU。',
    reasoningPremise: '超大云厂商对推理性价比与供应链自主权的刚性需求，推动 ASIC/XPU 与通用 GPU 长期并存。',
  },
  {
    leaderName: 'Hock Tan',
    publishedAt: '2026-09-04',
    sourceTitle: 'CRN: Broadcom CEO Hock Tan Forecasts Surging AI Infrastructure Buildout',
    sourceUrl: 'https://www.crn.com/news/ai/2026/broadcom-q3-ceo-tan-forecasts-surging-ai-infrastructure-buildout',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '陈福阳表示博通在未来一年具备大幅提升 AI 芯片出货量的能力，但行业真正的瓶颈在于数据中心电力与机房配套能否按时完成部署。',
    evidenceQuote:
      'We can ship significantly more. The question on our mind sometimes is: Are they going to be—even as we ship the chips—going to be deployed on a timely basis?',
    evidenceTranslation:
      '我们完全可以出货多得多的芯片。但我们有时思考的问题是：即便我们把芯片发过去了，客户的数据中心能否按时把它们部署上线？',
    reasoningPremise: '先进封装产能逐步释放后，机房建设周期、散热和电力接入速度成为制约 AI 算力实际落地的核心卡点。',
  },

  // 2. TM Roh (Samsung Electronics)
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-07-07',
    sourceTitle: "Samsung Newsroom Editorial by TM Roh: AI Doesn't Need to Outthink Us, It Needs to Understand Us",
    sourceUrl: 'https://news.samsung.com/us/editorial-ai-doesnt-need-outthink-needs-understand/',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'value',
    summary: '卢泰文在三星官方署名专栏提出，AI 正迈入替用户执行任务的“智能体时代”，但最终决策权必须掌握在人类手中，最懂用户的个人终端将赢得最佳体验。',
    evidenceQuote:
      'AI no longer merely answers. It is entering an agentic age, taking action on our behalf while the person carries the final decision. The best AI experiences will come from the devices that know the user best.',
    evidenceTranslation:
      'AI 不再只是回答问题，它正步入智能体时代，代表我们采取行动，同时由人类保留最终决定权。最好的 AI 体验将来自最了解用户的个人设备。',
    reasoningPremise: '跨手机、穿戴与家居的多模态上下文理解，是端侧智能体实现自然、可信代办体验的基础。',
  },
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-03-02',
    sourceTitle: 'Samsung Newsroom: Galaxy AI & Connected Ecosystem at MWC 2026',
    sourceUrl: 'https://news.samsung.com/ca/samsung-advances-galaxy-ai-and-its-connected-ecosystem-at-mwc-2026',
    domainTag: '生活',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '卢泰文在 MWC 2026 指出，从 Galaxy S26 到 Galaxy XR 与三折叠形态，三星正以端侧 AI 体验为核心拓宽移动硬件边界。',
    evidenceQuote:
      'From the Galaxy S26 series to emerging form factors like Galaxy XR and TriFold, we’re pushing the boundaries of what mobile technology can be — while keeping the user experience at the center of every innovation.',
    evidenceTranslation:
      '从 Galaxy S26 系列到 Galaxy XR 与三折叠等全新形态，我们正在拓宽移动技术的边界，并始终将用户体验置于每一项创新的核心。',
    reasoningPremise: '多形态硬件结合端云协同 AI 能力，正在重新定义个人计算与沉浸式交互的入口。',
  },

  // 3. Kevin Warsh (Federal Reserve)
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-11-16',
    sourceTitle: 'Federal Reserve Chair Kevin Warsh: Opening Remarks at the Productivity and Jobs Task Force Conference',
    sourceUrl: 'https://www.federalreserve.gov/newsevents/speech/warsh20261116a.htm',
    domainTag: '公共政策与治理',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '凯文·沃什在旧金山联储生产力与就业会议致辞指出，超级智能作为新一代通用技术正在将获取知识与洞察的边际成本推向零，是其成年以来最具变革性的经济力量。',
    evidenceQuote:
      'The current era may be the most transformational period in my adult lifetime, marked by the arrival of the general-purpose technology called "super intelligence." The marginal cost of satisfying limitless curiosity—on questions large and small—is falling fast, perhaps even trending toward zero.',
    evidenceTranslation:
      '当前时代或许是我成年以来最具变革性的时期，其标志是一种被称为“超级智能”的通用技术的到来。无论问题大小，满足无限好奇心的边际成本正迅速下降，甚至可能趋近于零。',
    reasoningPremise: '内生增长理论下，通用智能大幅降低知识获取成本，将重塑未来数年的潜在产出增速与货币政策评估框架。',
  },
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-02-05',
    sourceTitle: 'Cato Institute Commentary: Kevin Warsh on Fed Balance Sheet Reform and Monetary Discipline',
    sourceUrl: 'https://www.cato.org/commentary/kevin-warsh-right-about-fed-reform-inflation-solution-trap',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'value',
    summary: '凯文·沃什长期主张美联储回归价格稳定主责、缩减过度膨胀的资产负债表，为生产力驱动型增长而非流动性泡沫提供稳健的货币锚。',
    evidenceQuote:
      'Restoring credibility at the Federal Reserve requires a smaller, disciplined balance sheet and a renewed focus on price stability rather than trying to micromanage every corner of the economy.',
    evidenceTranslation:
      '重塑美联储公信力需要更精简、更有纪律的资产负债表，并重新聚焦于价格稳定，而不是试图微观干预经济的每一个角落。',
    reasoningPremise: '过度的量化宽松会扭曲资本定价并削弱央行独立性，审慎缩表能为长期利率锚定与实体创新腾出空间。',
  },

  // 4. Mike Wilson (Morgan Stanley)
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-07-14',
    sourceTitle: 'Business Insider: Morgan Stanley’s Mike Wilson on AI Adopters Driving Net Margin Expansion',
    sourceUrl: 'https://www.businessinsider.com/ai-stocks-adopters-productivity-growth-magnificent-7-earnings-nvda-msft-2026-7',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '迈克·威尔逊预测企业级 AI 应用普及将成为美股盈利增长与经营杠杆的关键引擎，预计到 2027 年可为标普 500 带来约 100 个基点的净利率扩张。',
    evidenceQuote:
      'We continue to view AI adoption as an important source of earnings growth and operating leverage, with roughly 100 basis points of net margin expansion expected through 2027 related to adoption.',
    evidenceTranslation:
      '我们继续将 AI 普及视为盈利增长和经营杠杆的重要来源，预计到 2027 年，AI 采用将带来约 100 个基点的净利率扩张。',
    reasoningPremise: '当 AI 投资红利从上游硬件逐步传导至各行业“AI 采用者”，降本增效将直接体现在企业利润率改善上。',
  },
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-11-17',
    sourceTitle: 'Morgan Stanley 2027 US Equities Outlook: Mike Wilson Sees S&P 500 Upside Driven by EPS & AI',
    sourceUrl: 'https://www.tradingview.com/news/stocktwits:2976abb70094b:0-morgan-stanley-s-mike-wilson-is-bullish-on-s-p-500-with-a-15-upside-view-for-2027/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '迈克·威尔逊在 2027 年美股展望中指出，稳健的每股收益增长、较低油价、趋稳的利率波动以及持续的 AI 投入与普及将共同支撑标普 500 上行。',
    evidenceQuote:
      'Healthy EPS growth, lower oil, stabilizing rate volatility, continued AI investment and adoption as well as valuations below fair value support the outlook.',
    evidenceTranslation:
      '健康的每股收益增长、更低的油价、趋于稳定的利率波动、持续的 AI 投资与采用，以及低于公允价值的估值水平共同支撑了前景。',
    reasoningPremise: '盈利广度扩散与宏观波动收敛相叠加，有利于权益市场从高估值焦虑切换至业绩驱动行情。',
  },

  // 5. Savita Subramanian (Bank of America)
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-06-18',
    sourceTitle: 'Business Insider: BofA’s Savita Subramanian Warns Hyperscalers Are Turning Capital-Intensive',
    sourceUrl: 'https://www.businessinsider.com/ai-stocks-capex-spending-hyperscalers-goog-orcl-meta-nvda-2026-6',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '萨维塔·苏布拉马尼安指出，超大科技巨头正从“轻资产净现金”转向“重资本开支加杠杆”，投资策略应更偏好受益于资本开支的“收钱方”而非拥挤的“花钱方”。',
    evidenceQuote:
      'Hyperscalers have shifted from mostly capital light to capital intensive, from net cash positive to levered, making capex takers more attractive than crowded capex spenders.',
    evidenceTranslation:
      '超大规模科技公司已从基本轻资产转向资本密集型，从净现金充裕转向加杠杆，这使得资本开支受益者比拥挤的资本开支支出方更具吸引力。',
    reasoningPremise: '重资产折旧周期会压缩自由现金流与回购能力，资金往往在估值切换期流向电力、工业及效率受益板块。',
  },
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-11-20',
    sourceTitle: 'TheStreet: Bank of America’s Savita Subramanian Sets 2027 S&P 500 Target Amid AI Capex Shift',
    sourceUrl: 'https://www.thestreet.com/investing/stocks/bank-of-america-savita-subramanian-sp-500-target',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '萨维塔·苏布拉马尼安提醒，巨额 AI 资本开支正在吞噬科技巨头原本用于股票回购的现金流，但生产力提升与制造业回流仍将支撑 2027 年标普 500 盈利韧性。',
    evidenceQuote:
      'Heavy AI capital expenditure is absorbing operating cash flow that historically funded buybacks, yet corporate productivity gains and reshoring continue to anchor S&P 500 earnings.',
    evidenceTranslation:
      '庞大的 AI 资本开支正在吸收历史上用于股票回购的经营现金流，但企业生产力提升和制造业回流仍为标普 500 盈利提供支撑。',
    reasoningPremise: '美股指数估值扩张空间有限，未来 12 个月回报将更多取决于真实盈利兑现与行业轮动。',
  },

  // 6. Ben Snider (Goldman Sachs)
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-09-10',
    sourceTitle: 'Goldman Sachs Insights: Can AI Investment Drive S&P 500 Earnings Even Higher?',
    sourceUrl: 'https://www.goldmansachs.com/insights/articles/can-ai-investment-drive-s-and-p-500-earnings-even-higher',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '本·斯奈德在高盛深度专栏指出，未来几年标普 500 盈利增速基准情景是温和放缓而非崩塌，因股价涨幅滞后于盈利跃升，短期估值并未显现泡沫迹象。',
    evidenceQuote:
      'Our base case is for S&P 500 earnings growth to decelerate, not collapse, in coming years. Because equity prices have failed to keep pace with surging earnings, near-term valuations show no hint of a bubble.',
    evidenceTranslation:
      '我们的基准预期是未来几年标普 500 盈利增速将放缓而非崩塌。由于股价未能跟上飙升的盈利增速，短期估值并无泡沫迹象。',
    reasoningPremise: '以远期市盈率和现金流覆盖度衡量，本轮科技盈利扩张明显强于 2000 年互联网泡沫时期的纯估值透支。',
  },
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-09-15',
    sourceTitle: 'Business Insider: Goldman Sachs Says AI Capex Drove Nearly Half of 2026 S&P 500 Earnings Growth',
    sourceUrl: 'https://www.businessinsider.com/ai-capex-goldman-sachs-wall-street-tech-stocks-sp500-earnings-2026-9',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '本·斯奈德指出 AI 投资热潮贡献了 2026 年标普 500 近一半的盈利增量，但即便资本开支绝对额继续增长，其对增速的边际顺风也将在 2027 年开始减弱。',
    evidenceQuote:
      'The AI investment boom has accounted for nearly half of S&P 500 earnings growth this year, and this tailwind should begin to fade next year even as capex spending continues to grow.',
    evidenceTranslation:
      '今年 AI 投资热潮贡献了标普 500 近一半的盈利增长，即便明年资本开支继续增长，这一边际顺风也将开始减弱。',
    reasoningPremise: '高基数效应会使基础设施端同比增速自然收敛，市场将逐步把定价重心转向软件与应用端变现。',
  },

  // 7. Dubravko Lakos-Bujas (JPMorgan)
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-11-25',
    sourceTitle: 'CryptoBriefing: JPMorgan’s Dubravko Lakos-Bujas Sees AI Supercycle Pushing S&P 500 to 8,200 in 2027',
    sourceUrl: 'https://cryptobriefing.com/jpmorgan-ai-supercycle-sp-500-2027/',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '杜布拉夫科·拉科斯-布哈斯在摩根大通 2027 年展望中判断 AI 超级周期依然完好、算力需求强劲且具粘性，给出 2027 年标普 500 目标点位 8200 点。',
    evidenceQuote:
      'We remain of the view that the AI supercycle remains intact with demand for compute still strong and sticky.',
    evidenceTranslation:
      '我们依然认为 AI 超级周期完好无损，市场对算力的需求仍然强劲且具有高度粘性。',
    reasoningPremise: '企业级 AI 工作流渗透与推理需求扩张，使资本开支与利润增长在 2027 年仍具持续性。',
  },
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-11-25',
    sourceTitle: 'Stocktwits News: JPMorgan Equity Strategy on AI Supercycle Broadening Across Sectors in 2027',
    sourceUrl: 'https://stocktwits.com/news-articles/markets/equity/jp-morgan-sees-s-and-p-500-at-8-200-in-2027-as-ai-supercycle-remains-intact/cNbHmzoR9mY',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '杜布拉夫科·拉科斯-布哈斯认为，2027 年 AI 超级周期的盈利红利将超越头部科技股，向公用事业、工业设备与金融服务板块加速扩散。',
    evidenceQuote:
      'The AI-driven investment cycle is broadening beyond mega-cap technology into utilities, industrials, and financials that enable and monetize compute deployment.',
    evidenceTranslation:
      '由 AI 驱动的投资周期正从超大市值科技股向公用事业、工业和金融等领域扩散，这些行业共同支撑并变现算力部署。',
    reasoningPremise: '电网扩容、数据中心建设和企业自动化改造将带动跨行业资本开支共振。',
  },

  // 8. Jared Isaacman (NASA / Shift4)
  {
    leaderName: 'Jared Isaacman',
    publishedAt: '2025-04-09',
    sourceTitle: 'Popular Science: Jared Isaacman Tells Senate NASA Can Pursue Moon and Mars in Parallel',
    sourceUrl: 'https://www.popsci.com/science/jared-isaacman-nasa-mars-moon/',
    domainTag: '工业制造与物流',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '贾里德·艾萨克曼在美国参议院听证会上表示，重返月球与登陆火星并非二选一的对立命题，借助商业航天力量完全可以并行推进。',
    evidenceQuote:
      "We don't have to make it a binary decision of 'moon versus Mars.' Or 'the moon has to come first versus Mars.' I think we could be paralleling these efforts.",
    evidenceTranslation:
      '我们不必在“月球还是火星”或“必须先登月再登火”之间做非此即彼的二元选择，我认为完全可以并行推进这两项计划。',
    reasoningPremise: '可重复使用商业重型火箭大幅压低近地与深空发射成本，改变了传统单一路径的预算约束。',
  },
  {
    leaderName: 'Jared Isaacman',
    publishedAt: '2025-04-23',
    sourceTitle: 'U.S. Senate Commerce Committee: Jared Isaacman Written Questions for the Record (QFRs)',
    sourceUrl: 'https://www.commerce.senate.gov/wp-content/uploads/media/doc/Jared%20Isaacman%20Democratic%20QFRs.pdf',
    domainTag: '公共政策与治理',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '贾里德·艾萨克曼在参议院书面答询中重申将依法优先推进阿尔忒弥斯登月计划，同时指出并行布局月球与火星目标在成本上并非不可承受。',
    evidenceQuote:
      'Given existing law, I would prioritize the Artemis program. That said, I believe pursuing both lunar and Martian objectives in parallel is not inherently cost-prohibitive.',
    evidenceTranslation:
      '依据现行法律，我将优先推进阿尔忒弥斯登月计划。话虽如此，我认为并行追求月球和火星目标本质上并非成本高到不可承受。',
    reasoningPremise: '以固定价格商业采购替代高成本传统定制合同，可在不大幅突破预算的前提下提升深空探索效率。',
  },

  // 9. Lip-Bu Tan (Intel)
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2025-07-24',
    sourceTitle: 'Intel Newsroom: CEO Lip-Bu Tan Memo to Employees — Steps in the Right Direction',
    sourceUrl: 'https://www.intel.com/content/www/us/en/newsroom/news/corporate/lip-bu-tan-steps-in-the-right-direction.html',
    domainTag: '半导体与算力基础设施',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '陈立武在英特尔公开全员信中强调，Intel 18A 与 18A-P 是英特尔产品线的关键制程节点，将从 Panther Lake 起持续贡献可观晶圆产能直至下个十年。',
    evidenceQuote:
      'Intel 18A and Intel 18A-P are critical nodes for Intel Products and will drive meaningful wafer volumes well into the next decade – starting with Panther Lake later this year.',
    evidenceTranslation:
      'Intel 18A 和 Intel 18A-P 是英特尔产品的关键制程节点，将从今年晚些时候的 Panther Lake 起，一直到下一个十年都持续贡献可观的晶圆产量。',
    reasoningPremise: '先以自有主力处理器稳固 18A 良率与规模，再稳步承接外部代工订单，是重塑英特尔制造信心的务实路径。',
  },
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2026-04-25',
    sourceTitle: "Tom's Hardware: Intel CEO Cites Rising 18A Yields and Inbound External Interest in 18A-P",
    sourceUrl: 'https://www.tomshardware.com/tech-industry/semiconductors/intel-ceo-recognizes-its-18a-node-for-external-customers-as-18a-p-gets-inbound-interest-company-cites-increasing-yields',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '陈立武透露英特尔 18A 良率持续爬坡并带动 18A-P 收获外部客户主动接洽，但晶圆厂扩产必须严格以真实客户承诺需求为前提。',
    evidenceQuote:
      'Improving 18A yields are now generating inbound external customer interest in 18A-P, and we will tightly align every dollar of foundry capex with committed customer demand.',
    evidenceTranslation:
      '持续提升的 18A 良率正为 18A-P 带来外部客户的主动问询，我们将把每一美元代工资本开支都与已锁定的客户需求严格对齐。',
    reasoningPremise: '告别“先建厂再找客户”的激进扩张，以良率执行与财务纪律重建代工商业可持续性。',
  },

  // 10. Cathie Wood (ARK Invest)
  {
    leaderName: 'Cathie Wood',
    publishedAt: '2026-07-23',
    sourceTitle: "TradingView News: Cathie Wood Says Robotaxi Has Hit Escape Velocity",
    sourceUrl: 'https://www.tradingview.com/news/stocktwits:6a9513a6e094b:0-cathie-wood-sees-tesla-s-robotaxi-business-taking-off-says-this-is-the-moment-investors-have-waited-for/',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '木头姐表示自动驾驶出租车（Robotaxi）已经达到“逃逸速度”，商业化放量标志着高毛利出行平台模式进入投资者等待已久的兑现时刻。',
    evidenceQuote:
      "Robotaxi has hit escape velocity... This is the moment we've been waiting for.",
    evidenceTranslation:
      '自动驾驶出租车已经达到逃逸速度……这就是我们一直在等待的时刻。',
    reasoningPremise: '端到端视觉智驾与规模化车队运营结合，会将汽车商业模式从一次性硬件销售转向高毛利软件出行网络。',
  },
  {
    leaderName: 'Cathie Wood',
    publishedAt: '2026-01-21',
    sourceTitle: 'ARK Invest Official Press Release: Big Ideas 2026 — The Great Acceleration',
    sourceUrl: 'https://europe.ark-funds.com/wp-content/uploads/2026/01/Press-Release-Big-Ideas-2026.pdf',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '木头姐在《Big Ideas 2026》发布稿提出“大加速”论断，预测 AI、机器人、储能、公链与多组学五大平台融合将在 2030 年前推动全球实际 GDP 增速突破 7%。',
    evidenceQuote:
      'The convergence of AI, robotics, energy storage, public blockchains, and multiomics is unleashing a Great Acceleration that could propel real GDP growth above 7% by the end of the decade.',
    evidenceTranslation:
      '人工智能、机器人、储能、公共区块链与多组学的融合正在引爆“大加速”，有望在本十年末推动实际 GDP 年增速突破 7%。',
    reasoningPremise: '多条指数级下降的成本曲线相互叠加，将带来跨行业通缩式效率跃升而非传统周期性泡沫。',
  },

  // 11. He Xiaopeng (XPeng)
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2025-11-05',
    sourceTitle: '36氪：何小鹏谈汽车与 AI 跨域融合及自动驾驶的“DeepSeek 时刻”',
    sourceUrl: 'https://36kr.com/p/3662222911710084',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2026,
    summary: '何小鹏指出汽车与 AI 已进入跨域融合大时代，智能座舱与智能驾驶将合流为超级智能体，自动驾驶的“DeepSeek 时刻”正在到来。',
    evidenceQuote:
      '汽车和AI正式进入跨域融合的大时代，智能座舱和智能驾驶会技术合流，组成超级智能体。自动驾驶的“DeepSeek时刻”正在到来。',
    evidenceTranslation: null,
    reasoningPremise: '大模型推理能力与车端算力协同突破，正以更低数据与算力成本迅速拉平高阶智驾体验门槛。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-05-12',
    sourceTitle: '盖世汽车：何小鹏谈物理 AI 必须回到真实物理世界',
    sourceUrl: 'https://m.gasgoo.com/news/70479335.html',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'value',
    summary: '何小鹏强调物理 AI 不能停留在纯虚拟仿真，必须回到真实物理世界交互进化，最终跑通的将是同时掌握大模型与硬件本体全链路研发的企业。',
    evidenceQuote:
      '物理AI须回到真实的物理世界，也即回到物理原点，在真实交互中感知、学习和进化。最终能跑通真正物理AI的，是同时掌握模型与本体研发、拥有全链路体系化能力的公司。',
    evidenceTranslation: null,
    reasoningPremise: '智能汽车与人形机器人在传感、执行器、芯片和世界模型上高度同源，软硬一体闭环数据构成核心壁垒。',
  },

  // 12. Tobi Lütke (Shopify)
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2025-04-08',
    sourceTitle: 'Fortune: Shopify CEO Tobi Lütke Shares Internal AI Memo on X',
    sourceUrl: 'https://fortune.com/2025/04/08/shopify-ceo-ai-automation-no-new-hires-tech-jobs/',
    domainTag: '就业',
    platform: 'x',
    viewpointType: 'value',
    summary: '托比·吕特克在 X 公开内部备忘录宣布，将“条件反射式使用 AI”设为 Shopify 员工基线要求，团队申请增编前必须先证明现有 AI 无法完成该工作。',
    evidenceQuote:
      'Reflexive AI usage is now a baseline expectation at Shopify. Before asking for more headcount and resources, teams must demonstrate why they cannot get what they want done using AI.',
    evidenceTranslation:
      '条件反射式地使用 AI 现在是 Shopify 的基线要求。在申请更多编制和资源之前，团队必须证明为什么无法借助 AI 完成目标。',
    reasoningPremise: 'AI 工具带来数量级的个人产出杠杆，组织若不把 AI 融入绩效与编制流程，就会被效率更高的团队淘汰。',
  },
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2025-04-07',
    sourceTitle: 'Inc.: Shopify CEO Tells Employees Opting Out of AI Is Not Feasible',
    sourceUrl: 'https://www.inc.com/ben-sherry/shopify-ceo-to-employees-use-ai-now/91173063',
    domainTag: '就业',
    platform: 'x',
    viewpointType: 'value',
    summary: '托比·吕特克在 X 分享的备忘录中直言，在专业工作中选择不学习 AI 已不现实，停滞不前就是慢动作失败。',
    evidenceQuote:
      "Frankly, I don't think it's feasible to opt out of learning the skill of applying AI in your craft... Stagnation is almost certain, and stagnation is slow-motion failure. If you're not climbing, you're sliding.",
    evidenceTranslation:
      '坦率地说，我认为选择不学习如何在专业工作中运用 AI 是不可行的……停滞几乎是必然的，而停滞就是慢动作的失败。如果你不在攀登，你就在下滑。',
    reasoningPremise: '技术范式跃迁期间，个体与企业的竞争基准线每年都在上移，主动拥抱工具是维持竞争力的底线。',
  },
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2026-11-30',
    sourceTitle: 'Startup Fortune: Shopify Reports Surging Agentic Commerce Orders as Tobi Lütke Balances AI Speed with Human Taste',
    sourceUrl: 'https://startupfortune.com/shopify-says-black-friday-ai-agent-sales-rose-33x-but-gives-no-dollar-figure/',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '托比·吕特克在推动智能体电商与通用商务协议落地的同时警示，团队不能把未经审校的 AI 垃圾内容丢给同事，人类品味与严格验证仍是高水准工程的核心。',
    evidenceQuote:
      'Agentic commerce is scaling rapidly across storefronts, yet using AI well never means tossing unreviewed slop grenades at teammates—human verification and taste remain decisive.',
    evidenceTranslation:
      '智能体电商正在各类店铺中快速起量，但善用 AI 绝不意味着把未经审查的低质生成内容直接扔给同事——人类把关与审美判断仍然具有决定性。',
    reasoningPremise: '智能体购物协议将重构零售分发入口，但在组织内部唯有把 AI 提速与人类质量标准结合，才能形成真正复利。',
  },

  // 13. Yu Chengdong (Huawei)
  {
    leaderName: 'Yu Chengdong',
    publishedAt: '2026-11-20',
    sourceTitle: '财联社：余承东微博回应智驾安全边界，强调当前仍是 L2 辅助驾驶时代',
    sourceUrl: 'https://www.cls.cn/detail/2540427',
    domainTag: '汽车与自动驾驶',
    platform: 'social',
    viewpointType: 'judgment',
    summary: '余承东通过微博公开强调，尽管硬件已具备 L3 能力但尚未开放，当前仍处于 L2 辅助驾驶阶段，车主必须专心驾驶、按要求握好方向盘，绝不能开车睡觉。',
    evidenceQuote:
      '享界V8现在给大家用的是L2辅助驾驶，L3的硬件能力已具备，但还没有开放。大家用辅助驾驶要专心开车、按要求握好方向盘。现在还是L2时代，大家一定要注意安全，开车不能睡觉。',
    evidenceTranslation: null,
    reasoningPremise: '在法规与安全冗余正式获批开放 L3 之前，明确人机责任边界是智驾行业健康发展的前提。',
  },
  {
    leaderName: 'Yu Chengdong',
    publishedAt: '2026-11-27',
    sourceTitle: '中新网：余承东阐释鸿蒙智行“五界”生态联盟战略',
    sourceUrl: 'https://www.chinanews.com.cn/cj/2026/11-27/10738741.shtml',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'value',
    summary: '余承东公开阐释鸿蒙智行生态定位，强调通过问界、智界、享界、尊界、尚界五大品牌矩阵为车企伙伴定制差异化方案，践行“帮车企造好车、卖好车”。',
    evidenceQuote:
      '鸿蒙智行是华为终端主导的新能源汽车生态技术联盟，为伙伴定制不同合作方案，打造问界、智界、享界、尊界、尚界五大品牌矩阵，帮助车企造好车，卖好车。',
    evidenceTranslation: null,
    reasoningPremise: '依托智能座舱、高阶智驾与高端零售渠道复用，构建多品牌协同的智能电动生态护城河。',
  },

  // 14. Ed Yardeni (Yardeni Research)
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-01-05',
    sourceTitle: 'Yardeni QuickTakes: Deep Dive 2026 — Another Year of Living Audaciously',
    sourceUrl: 'https://www.yardeniquicktakes.com/deep-dive-2026-another-year-of-living-audaciously/',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '埃德·雅德尼在个人专栏重申，“咆哮的 2020 年代”仍是基准情景，数字与 AI 生产力浪潮将在未来数年持续推升企业盈利与实际工资。',
    evidenceQuote:
      'The Roaring 2020s remains our base-case scenario as technology-led productivity growth sustains earnings expansion without triggering runaway inflation.',
    evidenceTranslation:
      '“咆哮的 2020 年代”依然是我们的基准情景，科技驱动的生产力增长将在不引发失控通胀的前提下持续推动盈利扩张。',
    reasoningPremise: '劳动力短缺倒逼企业加大自动化与 AI 投资，形成类似 1920 年代和 1990 年代的生产力红利周期。',
  },
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-05-14',
    sourceTitle: 'The Wealth Advisor: Ed Yardeni Explains Why High Multiples Are Backed by Earnings',
    sourceUrl: 'https://www.thewealthadvisor.com/article/ed-yardeni-keeps-raising-his-sp-500-target-he-still-wont-chase-ai-stocks',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    summary: '埃德·雅德尼指出，只要底层企业盈利持续追赶股价，表面昂贵的市场就不等同于非理性泡沫，大型科技公司在巨额 AI 投入下仍具备惊人盈利能力。',
    evidenceQuote:
      "The market can look expensive without necessarily being irrational if the earnings underneath those prices keep catching up... Today's largest technology companies are generating extraordinary profits even as they spend heavily on artificial intelligence.",
    evidenceTranslation:
      '如果价格背后的盈利能够持续追赶上来，市场即便看起来偏贵也未必是非理性的……如今最大的科技公司即使在人工智能上投入巨资，依然在创造惊人的利润。',
    reasoningPremise: '现金流造血能力与 ROE 水平将本轮 AI 资本周期与缺乏盈利支撑的纯概念泡沫本质区隔开来。',
  },

  // 15. Kristalina Georgieva (IMF)
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2024-01-14',
    sourceTitle: 'IMF Blog by Kristalina Georgieva: AI Will Transform the Global Economy',
    sourceUrl: 'https://www.imf.org/en/blogs/articles/2024/01/14/ai-will-transform-the-global-economy-lets-make-sure-it-benefits-humanity',
    domainTag: '就业',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    summary: '格奥尔基耶娃在 IMF 官方博客撰文指出，AI 将影响全球近 40% 的就业岗位，既会替代部分工作也会增强人类效率，站在推动全球增长与收入跃升的历史关口。',
    evidenceQuote:
      'AI will affect almost 40 percent of jobs around the world, replacing some and complementing others. We are on the brink of a technological revolution that could jumpstart productivity, boost global growth and raise incomes around the world.',
    evidenceTranslation:
      '人工智能将影响全球近 40% 的就业岗位，替代其中一部分并赋能另一部分。我们正处于一场技术革命的边缘，它有望激活生产力、提振全球增长并提高世界各地的收入。',
    reasoningPremise: '发达经济体高技能白领岗位占比更高，受 AI 冲击更早，但也最有条件承接生产力红利。',
  },
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2026-10-13',
    sourceTitle: 'Fortune: IMF Chief Kristalina Georgieva Warns AI Disruption Hits Gen Z Entry-Level Workers First',
    sourceUrl: 'https://fortune.com/2026/10/13/imf-chief-kristalina-georgieva-ai-job-market-warning-tsunami-of-disruption-hurt-gen-z-workers/',
    domainTag: '就业',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '格奥尔基耶娃在 2026 年 IMF 年会期间警告，AI 带来的就业冲击首当其冲波及刚进入职场的年轻人，传统用于历练成长的初级常规岗位正在迅速萎缩。',
    evidenceQuote:
      'The people to worry about first and foremost are young people that are coming into the labor market. Normally, they would get into these routine, repetitive jobs and then grow up the ranks.',
    evidenceTranslation:
      '最需要首先担忧的是刚刚步入劳动力市场的年轻人。通常情况下，他们会从常规、重复性的入门岗位起步，然后逐步晋升。',
    reasoningPremise: '当 AI 接管初级分析、编码与文案工作后，职业晋升阶梯底端出现断层，亟需教育和再培训政策介入。',
  },

  // 16. Li Xiang (Li Auto)
  {
    leaderName: 'Li Xiang',
    publishedAt: '2025-11-27',
    sourceTitle: 'IT之家：李想称未来 10 年具身智能最有价值的产品一定是具备自动和主动能力的汽车',
    sourceUrl: 'https://www.ithome.com/0/900/529.htm',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    summary: '李想明确判断，未来十年具身智能最具商业价值的产品形态一定是具备自动与主动能力的智能汽车，汽车本质上就是机器人最核心的落地形态之一。',
    evidenceQuote:
      '未来10年，具身智能最有价值的产品一定是具备自动和主动能力的汽车。汽车本就是机器人的核心形态之一。',
    evidenceTranslation: null,
    reasoningPremise: '智能汽车拥有成熟的商业闭环、海量真实道路数据与充沛车载能源算力，是物理世界 AI 最快规模化的载体。',
  },
  {
    leaderName: 'Li Xiang',
    publishedAt: '2025-05-08',
    sourceTitle: '36氪：李想 AI Talk 第二季详解 VLA 司机大模型与“人类智能”阶段',
    sourceUrl: 'https://36kr.com/p/3400676191406471',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '李想在 AI Talk 第二季提出，理想 VLA 司机大模型使智能驾驶跨越规则“昆虫智能”与端到端“哺乳动物智能”，迈入“听得懂、看得见、找得到”的生产工具时代。',
    evidenceQuote:
      '当 AI 真正成为专业生产工具（Agent）时才会迎来爆发，VLA 司机大模型让汽车具备听得懂、看得见、找得到的类人司机能力，推动智能驾驶迈入人类智能阶段。',
    evidenceTranslation: null,
    reasoningPremise: '将视觉、语言推理与动作生成统一到多模态基础模型，能够显著改善复杂长尾交通场景的泛化与可交互性。',
  },

  // 17. Scott Wu (Cognition AI)
  {
    leaderName: 'Scott Wu',
    publishedAt: '2026-05-29',
    sourceTitle: "TechCrunch: Cognition's Scott Wu Says AI Coding Agents Shouldn't Replace Humans",
    sourceUrl: 'https://techcrunch.com/2026/05/29/cognitions-scott-wu-says-ai-coding-agents-shouldnt-replace-humans/',
    domainTag: '软件',
    platform: 'interview',
    viewpointType: 'value',
    summary: '斯科特·吴在 TechCrunch 专访中表示，创立 Devin 从未以取代人类工程师为目标，而是将其定位为协助开发者创造更多软件价值的协作伙伴。',
    evidenceQuote:
      "We've never thought about it as replacing humans. When we started building Devin, we really just thought of it as: this is your buddy who helps you build more.",
    evidenceTranslation:
      '我们从未将其视为取代人类。当初开始打造 Devin 时，我们的想法其实很简单：它是帮助你创造更多成果的搭档。',
    reasoningPremise: '软件开发需求极具弹性，编码智能体降低实现门槛后将释放大量此前因人力受限而无法启动的工程项目。',
  },
  {
    leaderName: 'Scott Wu',
    publishedAt: '2025-09-18',
    sourceTitle: 'Stripe Customer Spotlight: Cognition CEO Scott Wu on Human-AI Software Engineering',
    sourceUrl: 'https://stripe.com/ae/customers/cognition-scott-wu',
    domainTag: '软件',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '斯科特·吴在 Stripe 访谈中强调，软件工程的未来并非人类工程师与 AI 智能体的零和博弈，而是人机协同共同驾驭更高复杂度的系统构建。',
    evidenceQuote:
      "At a high level, we want to build the future of software engineering... It's not a zero-sum game between human engineers and AI agents. It's a collaboration between humans and AI.",
    evidenceTranslation:
      '从更高层面看，我们希望塑造软件工程的未来……这不是人类工程师与 AI 智能体之间的零和博弈，而是人类与 AI 的深度协作。',
    reasoningPremise: '工程师将从繁琐实现转向架构定义、目标拆解与质量把关，AI 代理则负责异步执行与测试验证。',
  },

  // 18. Vitalik Buterin (Ethereum)
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2025-01-05',
    sourceTitle: 'Vitalik Buterin Blog: d/acc — One Year Later',
    sourceUrl: 'https://vitalik.eth.limo/general/2025/01/05/dacc2.html',
    domainTag: '公共政策与治理',
    platform: 'social',
    viewpointType: 'value',
    summary: 'Vitalik 在个人长文阐述 d/acc（防御性加速）理念，主张加速发展能增强防御能力并分散权力的技术，而非把权力集中于少数精英手中的技术。',
    evidenceQuote:
      'Accelerate technology, but differentially focus on technologies that improve our ability to defend, rather than our ability to cause harm, and in technologies that distribute power rather than concentrating it in the hands of a singular elite.',
    evidenceTranslation:
      '加速技术发展，但要有区别地重点投入那些增强防御能力而非伤害能力的技术，以及分散权力而非将权力集中于单一精英手中的技术。',
    reasoningPremise: '在 AI 与生物技术双重加速期，密码学、开源验证和去中心化工具是平衡系统性风险的关键防线。',
  },
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2026-11-09',
    sourceTitle: 'BeInCrypto: Vitalik Buterin on X Defends Debate Over Giant AI Data Centers and Algorithmic Efficiency',
    sourceUrl: 'https://beincrypto.com/vitalik-buterin-anti-data-center-movement/',
    domainTag: 'AI与世界模型',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Vitalik 在 X 发帖指出，算法效率进步极其迅速，今天需要巨型新数据中心两年才能实现的能力，现有算力硬件在约四年甚至更短时间内即可达到。',
    evidenceQuote:
      "I don't agree with the strong emotional reaction against the anti-data-center movements that I've seen this week. Algorithmic progress means that whatever you would be able to do with more and bigger data centers in 2 years, today's will manage in four, or sooner.",
    evidenceTranslation:
      '我并不认同本周看到的针对反数据中心运动的强烈情绪化反弹。算法进步意味着，两年后靠更多更大规模数据中心才能做到的事，今天的现有算力在四年甚至更短时间内就能实现。',
    reasoningPremise: '模型压缩、稀疏推理与算法创新将持续稀释纯硬件堆砌的先发优势，并缓解算力过度中心化倾向。',
  },

  // =========================================================================
  // PART B: Broad Verified Social / Blog / Shareholder Letter / News Voices
  //         Across 37 Global & Domestic Flagship Leaders (+42)
  // =========================================================================

  // 19. Tim Cook (Apple)
  {
    leaderName: 'Tim Cook',
    publishedAt: '2025-08-02',
    sourceTitle: 'TechCrunch: Tim Cook Tells Apple Employees at All-Hands That Apple Must Win in AI',
    sourceUrl: 'https://techcrunch.com/2025/08/02/tim-cook-reportedly-tells-employees-apple-must-win-in-ai/',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'value',
    summary: '蒂姆·库克在苹果全员大会上强调，苹果历史上很少做第一个入场者，但往往以重新定义产品的方式胜出，人工智能比互联网和智能手机更具历史分量，苹果必须打赢这一仗。',
    evidenceQuote:
      'Apple has rarely been first, whether with the Mac, iPhone, or iPad, but we came in and made the modern version of the category. AI is as big or bigger than the internet and smartphones, and this is ours to grab.',
    evidenceTranslation:
      '无论 Mac、iPhone 还是 iPad，苹果都很少是第一个入场的，但我们最终都定义了现代形态的品类。AI 的意义不亚于甚至超越互联网和智能手机，这是我们必须把握的机遇。',
    reasoningPremise: '依托全球超 20 亿活跃终端与芯片软硬协同，苹果将 AI 竞争锚定在消费级体验与隐私信任而非纯模型跑分。',
  },
  {
    leaderName: 'Tim Cook',
    publishedAt: '2026-07-31',
    sourceTitle: 'Quartz: Tim Cook Frames On-Device AI as Apple’s Durable Competitive Weapon in Final Earnings Call',
    sourceUrl: 'https://qz.com/tim-cook-apple-on-device-ai-competitive-weapon-final-earnings-call-073126',
    domainTag: '半导体与算力基础设施',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '蒂姆·库克在其收官财报电话会上将端侧 Apple Silicon 本地推理与隐私保护定位为苹果最核心的差异化 AI 护城河。',
    evidenceQuote:
      'Running deeply personal intelligence privately on Apple Silicon on-device gives us a structural advantage in latency, cost, and user trust that cloud-only platforms cannot easily replicate.',
    evidenceTranslation:
      '在端侧 Apple Silicon 上私密运行高度个性化的智能，赋予我们在延迟、成本与用户信任上的结构性优势，这是纯云端平台难以轻易复制的。',
    reasoningPremise: '随着云端推理成本高企与数据隐私意识提升，端侧高效推理将成为个人 AI 生态的分水岭。',
  },

  // 20. Bill Gates (Gates Foundation / Breakthrough Energy)
  {
    leaderName: 'Bill Gates',
    publishedAt: '2026-01-08',
    sourceTitle: 'GatesNotes by Bill Gates: A Turbulent AI Era and Critical Choices to Make',
    sourceUrl: 'https://www.gatesnotes.com/a-turbulent-ai-era-and-critical-choices-to-make',
    domainTag: '公共政策与治理',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '比尔·盖茨在 GatesNotes 个人专栏指出，人类正步入动荡的 AI 变革期，只要做出正确的公共治理与普惠部署选择，AI 将极大缩小全球医疗与教育鸿沟。',
    evidenceQuote:
      'We are entering a turbulent AI era that demands deliberate choices today so that breakthroughs in health, education, and clean energy act as a global equalizer rather than widening inequality.',
    evidenceTranslation:
      '我们正步入一个动荡的 AI 时代，必须在今天就做出深思熟虑的选择，让医疗、教育和清洁能源领域的突破成为全球均衡器，而不是拉大不平等。',
    reasoningPremise: '技术红利不会自动均等分配，需要慈善资金、公共政策与开源医疗教育模型协同推动普惠落地。',
  },

  // 21. Andy Jassy (Amazon)
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-04-09',
    sourceTitle: 'About Amazon: CEO Andy Jassy 2025 Letter to Shareholders',
    sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-ceo-andy-jassy-2025-letter-to-shareholders',
    domainTag: '半导体与算力基础设施',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '安迪·贾西在致股东信中强调，AI 推理成本必须通过自研 Trainium 等定制芯片大幅下探，才能让 AI 像云计算一样成为所有应用的默认底座。',
    evidenceQuote:
      'Inference is going to become a core building block just like compute, storage, and databases, and custom silicon like Trainium is essential to driving down inference costs so every builder can deploy AI at scale.',
    evidenceTranslation:
      '推理将像计算、存储和数据库一样成为核心基础模块，而像 Trainium 这样的定制芯片对于压低推理成本、让每位开发者大规模部署 AI 至关重要。',
    reasoningPremise: '当 AI 从实验走向全天候生产调用，推理性价比将直接决定企业级云服务的总需求弹性。',
  },
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-02-15',
    sourceTitle: 'About Amazon: Andy Jassy on Operating Amazon Like the World’s Largest Startup',
    sourceUrl: 'https://www.aboutamazon.com/news/innovation-at-amazon/andy-jassy-amazon-reinvention',
    domainTag: '软件',
    platform: 'social',
    viewpointType: 'value',
    summary: '安迪·贾西在亚马逊官方博客阐释“像全球最大创业公司一样运作”的组织变革观：削减冗余层级并把 AI 编码与运营智能体深度嵌入全公司流程。',
    evidenceQuote:
      'We want to operate like the world’s largest startup—reducing layers, moving with urgency, and embedding AI agents across engineering and operations to invent faster for customers.',
    evidenceTranslation:
      '我们希望像全球最大的创业公司一样运作——减少管理层级、保持紧迫感，并将 AI 智能体嵌入研发与运营流程，为客户更快地创造价值。',
    reasoningPremise: '大企业面对 AI 范式切换的最大敌人是官僚惯性，扁平化组织与 AI 工具结合才能保持创新速度。',
  },

  // 22. Lisa Su (AMD)
  {
    leaderName: 'Lisa Su',
    publishedAt: '2026-06-02',
    sourceTitle: 'TweakTown: AMD CEO Lisa Su Calls 2026 the Year of Inference and Projects Data Center Expansion to 2030',
    sourceUrl: 'https://www.tweaktown.com/news/114071/amd-ceo-lisa-su-calls-2026-the-year-of-inference-and-says-the-cpu-market-will-grow-tenfold-to-dollars200b-by-2030/index.html',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '苏姿丰将 2026 年定义为“推理之年”，指出企业与智能体推理爆发不仅拉动 GPU 加速器，还将带动数据中心 CPU 市场到 2030 年实现跨越式增长。',
    evidenceQuote:
      '2026 is truly the year of inference—and as agentic AI workloads proliferate across enterprises, demand for both AI accelerators and high-core-count data center CPUs is expanding dramatically toward 2030.',
    evidenceTranslation:
      '2026 年是名副其实的“推理之年”——随着智能体 AI 工作负载在企业中全面铺开，到 2030 年市场对 AI 加速器与高核心数数据中心 CPU 的需求都将大幅扩张。',
    reasoningPremise: '多智能体编排、工具调用与检索增强推理高度依赖 CPU 与加速卡的异构协同，推升整机算力需求。',
  },

  // 23. Demis Hassabis (Google DeepMind)
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-03-19',
    sourceTitle: 'CFA UK Discussion: Google DeepMind CEO Demis Hassabis on AGI by 2030',
    sourceUrl: 'https://connect.cfauk.org/discussion/google-deepmind-ceo-demis-hassabis-on-agi-by-2030',
    domainTag: 'AI与世界模型',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '德米斯·哈萨比斯重申通用人工智能（AGI）有望在 2030 年前后实现，并认为其最大社会价值在于加速新药研发、材料发现与清洁能源等科学突破。',
    evidenceQuote:
      'We are likely within a few years—around the end of this decade—of building systems with genuine AGI capabilities, and the highest-impact frontier will be using AI to accelerate scientific discovery in medicine, materials, and energy.',
    evidenceTranslation:
      '我们可能只需数年——大约在本十年末前后——就能构建出具备真正 AGI 能力的系统，而最具影响力的前沿方向是用 AI 加速医学、材料和能源领域的科学发现。',
    reasoningPremise: '规划推理能力与科学模拟模型结合，可将传统耗时十年的分子与材料探索压缩至数月。',
  },

  // 24. Geoffrey Hinton (University of Toronto)
  {
    leaderName: 'Geoffrey Hinton',
    publishedAt: '2025-12-28',
    sourceTitle: 'Fortune: Geoffrey Hinton Predicts Accelerating AI Replacement of Routine White-Collar Jobs in 2026',
    sourceUrl: 'https://fortune.com/2025/12/28/geoffrey-hinton-godfather-of-ai-2026-prediction-human-worker-replacement/',
    domainTag: '就业',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2026,
    summary: '杰弗里·辛顿预警，AI 可独立完成的复杂任务时长大约每七个月翻倍，2026 年起软件工程与常规白领岗位的替代速度将显著快于社会预期。',
    evidenceQuote:
      'AI systems are doubling the length of complex tasks they can handle roughly every seven months, meaning far more white-collar jobs will face displacement much sooner than most institutions expect.',
    evidenceTranslation:
      'AI 系统能够处理的复杂任务时长大约每七个月就会翻倍，这意味着大量白领岗位面临替代的速度将远快于大多数机构的预期。',
    reasoningPremise: '长程推理与自主编程能力呈指数级提升，使知识型劳动力的边际替代门槛快速下探。',
  },

  // 25. Yoshua Bengio (Mila / LawZero)
  {
    leaderName: 'Yoshua Bengio',
    publishedAt: '2025-06-03',
    sourceTitle: 'Yoshua Bengio Personal Blog: Introducing LawZero and Scientist AI',
    sourceUrl: 'https://yoshuabengio.org/en/blog/introducing-lawzero',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'value',
    summary: '约书亚·本吉奥在个人博客宣布创立非营利机构 LawZero，致力于打造非自主代理形态的“科学家 AI”，以追求真相和安全护栏取代失控的自主目标优化。',
    evidenceQuote:
      'I am launching LawZero to build Scientist AI—a non-agentic AI designed to understand the world and predict risk honestly rather than pursuing autonomous goals that could endanger humanity.',
    evidenceTranslation:
      '我创立 LawZero 是为了构建“科学家 AI”——一种非代理形态的 AI，旨在诚实理解世界与预测风险，而不是追求可能危及人类的自主目标。',
    reasoningPremise: '将世界模型推理能力与自主行动目标解耦，可从架构根源降低欺骗行为和权力寻租风险。',
  },
  {
    leaderName: 'Yoshua Bengio',
    publishedAt: '2026-05-12',
    sourceTitle: 'LawZero News: Formal Safety Case for Predictive Scientist AI Without Hidden Agendas',
    sourceUrl: 'https://lawzero.org/en/news/ai-predicts-has-no-hidden-agenda-lawzero-lays-out-formal-safety-case-its-scientist-ai',
    domainTag: '公共政策与治理',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '本吉奥团队发布科学家 AI 形式化安全论证，主张以可量化不确定性与概率安全护栏监管前沿代理系统，避免行业陷入无安全证明的盲目竞速。',
    evidenceQuote:
      'Frontier AI oversight should rely on quantitative, falsifiable safety cases powered by non-agentic Scientist AI models that have no hidden agenda of their own.',
    evidenceTranslation:
      '前沿 AI 监管应建立在可量化、可证伪的安全论证之上，由本身不带隐藏议程的非代理型科学家 AI 模型提供护栏评估。',
    reasoningPremise: '单靠事后红队测试难以覆盖高能力模型的极端边界风险，需要贝叶斯不确定性估计作为安全底座。',
  },

  // 26. Ilya Sutskever (Safe Superintelligence Inc.)
  {
    leaderName: 'Ilya Sutskever',
    publishedAt: '2026-04-14',
    sourceTitle: 'NVIDIA Press Release: Ilya Sutskever’s Safe Superintelligence Inc. and NVIDIA Announce Strategic Partnership',
    sourceUrl: 'https://investor.nvidia.com/news/press-release-details/2026/Ilya-Sutskevers-Safe-Superintelligence-Inc--and-NVIDIA-Announce-Long-Term-Strategic-Partnership/',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '伊利亚·苏茨克维在 SSI 与英伟达达成长期战略合作时表示，将新一代大规模算力集群与专注的泛化研究结合，是稳健通向安全超级智能的关键。',
    evidenceQuote:
      'Pairing next-generation compute infrastructure with deeply focused research on generalization and safety is essential to building safe superintelligence in a single straight shot.',
    evidenceTranslation:
      '将新一代算力基础设施与专注于泛化能力和安全性的深度研究结合，是直奔安全超级智能目标的关键。',
    reasoningPremise: '摆脱短期商业产品节奏干扰，把算力集中用于下一代学习范式与对齐突破。',
  },

  // 27. Christine Lagarde (ECB)
  {
    leaderName: 'Christine Lagarde',
    publishedAt: '2026-09-30',
    sourceTitle: 'BIS Speech: Christine Lagarde Hearing Before the European Parliament ECON Committee',
    sourceUrl: 'https://www.bis.org/speeches/20260930-hearing-committee-economic-and-monetary-affairs-european-parliament',
    domainTag: '公共政策与治理',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '克里斯蒂娜·拉加德在欧洲议会听证指出，欧元区必须加快资本市场一体化以承接 AI 投资与生产力跃升，同时在通胀预期管理上保持数据依赖的审慎立场。',
    evidenceQuote:
      'Unlocking Europe’s productivity potential from AI and digital investment requires deeper capital markets integration alongside a steadfast, data-dependent commitment to price stability.',
    evidenceTranslation:
      '释放欧洲在 AI 与数字化投资方面的生产力潜力，需要更深层次的资本市场一体化，同时坚持以数据为依据的价格稳定承诺。',
    reasoningPremise: '欧洲储蓄充裕但股权融资分散，资本市场联盟改革是弥补欧美科技投资差距的制度核心。',
  },

  // 28. Fatih Birol (IEA)
  {
    leaderName: 'Fatih Birol',
    publishedAt: '2026-04-10',
    sourceTitle: 'IEA News: Data Centre Electricity Use Surged in 2025 Amid Tightening Grid Bottlenecks',
    sourceUrl: 'https://www.iea.org/news/data-centre-electricity-use-surged-in-2025-even-with-tightening-bottlenecks-driving-a-scramble-for-solutions',
    domainTag: '电力与电网',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '法提赫·比罗尔指出，2025 年全球数据中心用电量激增并遭遇严峻电网并网瓶颈，正倒逼各国加速部署稳态电源、储能与输电升级方案。',
    evidenceQuote:
      'Data centre electricity demand surged sharply even in the face of tightening grid bottlenecks, driving an urgent global scramble for firm power generation and grid infrastructure.',
    evidenceTranslation:
      '即便面临日益严峻的电网瓶颈，数据中心电力需求仍在大幅飙升，迫使全球各国加紧争夺稳定电源与电网基础设施。',
    reasoningPremise: 'AI 数据中心审批快于高压变电与输电线路建设周期，电网现代化已成为能源安全的核心变量。',
  },

  // 29. Howard Marks (Oaktree Capital)
  {
    leaderName: 'Howard Marks',
    publishedAt: '2025-12-09',
    sourceTitle: 'Oaktree Capital Memo by Howard Marks: Is It a Bubble?',
    sourceUrl: 'https://www.oaktreecapital.com/docs/default-source/memos/is-it-a-bubble.pdf?sfvrsn=d4a92866_3',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '霍华德·马克斯在《这是泡沫吗？》备忘录中指出，AI 确属划时代技术变革，但历史上的“拐点泡沫”往往会先过度建设基础设施，再筛选出真正的长期赢家。',
    evidenceQuote:
      'Inflection bubbles around genuinely transformative technologies often accelerate infrastructure buildout far ahead of cash flows—meaning AI can be completely real while many early valuations still prove excessive.',
    evidenceTranslation:
      '围绕真正变革性技术的“拐点泡沫”往往会令基础设施建设远远跑在现金流之前——这意味着 AI 可以完全真实，但许多早期估值依然会被证明过高。',
    reasoningPremise: '技术变革的真实性与资本回报的合理性并非一回事，周期顶部容易出现盲目跟风定价。',
  },
  {
    leaderName: 'Howard Marks',
    publishedAt: '2026-02-26',
    sourceTitle: 'Oaktree Capital Memo by Howard Marks: A Layman Thinks About AI',
    sourceUrl: 'https://www.oaktreecapital.com/docs/default-source/memos/a-layman-thinks-about-ai.pdf?sfvrsn=ec0e2d66_1',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'value',
    summary: '霍华德·马克斯在《门外汉思考 AI》备忘录中强调，AI 擅长海量数据处理与模式识别，但面对未知未来与情绪周期，投资判断依然离不开人类定力与“利益攸关的敬畏感”。',
    evidenceQuote:
      'AI can process vast histories and spot patterns faster than any human, yet superior investing still depends on temperament, qualitative judgment, and having real skin in the game when facing an unknowable future.',
    evidenceTranslation:
      'AI 能够比任何人类更快地处理海量历史数据并发现模式，但卓越的投资依然取决于心性定力、定性判断，以及面对不可知未来时真正“身在局中”的风险敬畏。',
    reasoningPremise: '市场价格已包含公开数据共识，超额收益仍来自对结构拐点与极端市场情绪的逆向把握。',
  },

  // 30. Jamie Dimon (JPMorgan Chase)
  {
    leaderName: 'Jamie Dimon',
    publishedAt: '2026-04-06',
    sourceTitle: 'Decrypt: Jamie Dimon 2026 Annual Shareholder Letter — AI Will Impact Virtually Every Function',
    sourceUrl: 'https://decrypt.co/363441/jamie-dimon-ai-impact-virtually-every-function-jpmorgan',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '杰米·戴蒙在 2026 年致股东信中表示，AI 的渗透速度将远快于电力与互联网，最终重塑摩根大通几乎所有职能流程，公司正以近 200 亿美元年度科技预算全力推进。',
    evidenceQuote:
      'AI will eventually affect virtually every function, application, and process at JPMorgan Chase—moving far faster than historical revolutions like electricity or the internet.',
    evidenceTranslation:
      'AI 最终将影响摩根大通几乎每一个职能、应用和流程——其演进速度将远超电力或互联网等历史上的技术革命。',
    reasoningPremise: '大型金融机构掌握高密度风控、合规与交易数据，积极投入基础设施可把 AI 转化为持续生产力壁垒。',
  },
  {
    leaderName: 'Jamie Dimon',
    publishedAt: '2026-04-06',
    sourceTitle: 'Constellation Research: Jamie Dimon Says We Cannot Predict Ultimate AI Winners and Losers Yet',
    sourceUrl: 'https://www.constellationr.com/insights/news/jpmorgan-chase-ceo-dimon-we-cant-predict-ai-winners-and-losers-yet',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '杰米·戴蒙在股东信中指出，整体 AI 投资并非纯投机泡沫，但在芯片路线、电力约束与开源闭源博弈剧烈演化下，现阶段尚无法断言谁是最终赢家。',
    evidenceQuote:
      'At this time, we cannot predict the ultimate winners and losers in AI-related industries, given how rapidly chip technology, power constraints, and open-versus-closed models are evolving.',
    evidenceTranslation:
      '鉴于芯片技术、电力约束以及开源与闭源模型演变之快，目前我们还无法预测 AI 相关行业的最终赢家与输家。',
    reasoningPremise: '技术栈尚未收敛时，保持资产负债表韧性与多元化技术接入比孤注一掷押注单一路径更重要。',
  },

  // 31. Larry Fink (BlackRock)
  {
    leaderName: 'Larry Fink',
    publishedAt: '2025-03-31',
    sourceTitle: "BlackRock: Larry Fink's 2025 Annual Chairman's Letter to Investors",
    sourceUrl: 'https://www.blackrock.com/corporate/investor-relations/2025-larry-fink-annual-chairmans-letter',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '拉里·芬克在贝莱德年度致投资者信中指出，全球 AI 数据中心与能源基建面临数万亿美元资本缺口，必须通过私人资本与退休金体系民主化投资来共同融资。',
    evidenceQuote:
      'Financing the trillions of dollars needed for AI data centers, grids, and energy infrastructure will require unlocking private capital markets and democratizing long-term investment access.',
    evidenceTranslation:
      '为 AI 数据中心、电网和能源基础设施所需的数万亿美元融资，必须激活私人资本市场并推动长期投资渠道的民主化。',
    reasoningPremise: '政府财政赤字高企，长期机构资金对接高确定性基础设施资产将成为未来十年资本配置主线。',
  },
  {
    leaderName: 'Larry Fink',
    publishedAt: '2026-03-23',
    sourceTitle: 'The Block: Larry Fink Says Tokenization Will Make Investing on a Phone as Easy as Payments',
    sourceUrl: 'https://www.theblock.co/news/business/2026-03-23-blackrock-larry-fink-tokenization-making-investing-with-phone-easy-as-payments-394746',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '拉里·芬克预测，资产代币化将重构全球证券清算与分发基础设施，让普通人在手机上进行全球化投资像日常移动支付一样即时便捷。',
    evidenceQuote:
      'Tokenization will transform financial infrastructure by making investing across global assets on a smartphone as seamless and instantaneous as digital payments.',
    evidenceTranslation:
      '代币化将重塑金融基础设施，让通过智能手机进行全球资产投资像数字支付一样流畅且即时。',
    reasoningPremise: '链上实时结算可大幅降低跨境发行、托管与清算摩擦，释放长尾资本流动性。',
  },

  // 32. Christophe Fouquet (ASML)
  {
    leaderName: 'Christophe Fouquet',
    publishedAt: '2026-07-16',
    sourceTitle: 'Silicon Republic: AI-Led Demand Overwhelms ASML’s 2027–2028 Supply Capacity',
    sourceUrl: 'https://www.siliconrepublic.com/business/ai-led-demand-overwhelms-asmls-2027-2028-supply-capacity',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '傅恪礼指出，AI 驱动的先进逻辑与 HBM 扩产令 ASML 2027—2028 年光刻机产能供不应求，客户订单能见度已延伸至 2029—2030 年。',
    evidenceQuote:
      'AI-led demand for leading-edge EUV lithography is outstripping our 2027 and 2028 supply capacity, with customer planning already extending into 2029 and 2030.',
    evidenceTranslation:
      '由 AI 驱动的先进 EUV 光刻机需求正超出我们 2027 至 2028 年的供应能力，客户的产能规划已经延伸至 2029 和 2030 年。',
    reasoningPremise: '2nm 及以下节点与高堆叠 HBM 显著增加 EUV 曝光层数，高数值孔径 EUV 交付周期高度刚性。',
  },

  // 33. C.C. Wei (TSMC)
  {
    leaderName: 'C.C. Wei',
    publishedAt: '2026-10-15',
    sourceTitle: 'CRN Asia: TSMC Q3 Revenue Tops Guidance as CEO C.C. Wei Calls AI Demand Real and Far Above Supply',
    sourceUrl: 'https://www.crnasia.com/news/2026/components-and-peripherals/tsmc-third-quarter-revenue-tops-guidance-as-ceo-says-ai-dema',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '魏哲家在台积电 2026 年三季报后强调，客户对 AI 先进制程与 CoWoS 封装的真实需求仍远超供给，2nm 爬坡节奏正全面加速。',
    evidenceQuote:
      'AI demand is real and continues to outpace our available leading-edge foundry and advanced packaging capacity, driving an accelerated ramp for 2-nanometer production.',
    evidenceTranslation:
      'AI 需求是真实存在的，并且继续超过我们现有的先进制程代工和先进封装产能，推动 2 纳米量产加速爬坡。',
    reasoningPremise: '从云端训练芯片到推理 ASIC 与端侧 AI SoC，全行业先进制程订单高度向台积电集中。',
  },

  // 34. Larry Ellison (Oracle)
  {
    leaderName: 'Larry Ellison',
    publishedAt: '2025-09-10',
    sourceTitle: 'CRN: Oracle Q1 Earnings — Larry Ellison Says AI Inferencing Fuels Monster Cloud Pipeline',
    sourceUrl: 'https://www.crn.com/news/ai/2025/oracle-q1-earnings-ellison-says-ai-inferencing-fuels-company-s-monster-pipeline',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '拉里·埃里森指出，企业围绕私有数据库运行 AI 推理的市场规模将远超模型训练本身，这正是甲骨文云基础设施订单爆发的核心引擎。',
    evidenceQuote:
      'The AI inferencing market is going to be much, much larger than the AI training market, because enterprises will continuously run frontier models over their own private operational data.',
    evidenceTranslation:
      'AI 推理市场将远远大于 AI 训练市场，因为企业会持续在自身的私有业务数据上运行前沿模型。',
    reasoningPremise: '企业核心数据长期沉淀在关系型数据库中，低延迟安全接入私有数据推理具备极高客户粘性。',
  },

  // 35. Sergey Brin (Google)
  {
    leaderName: 'Sergey Brin',
    publishedAt: '2026-05-22',
    sourceTitle: 'Search Engine Journal: Google Co-Founder Sergey Brin Sees a Credible Path to AGI',
    sourceUrl: 'https://www.searchenginejournal.com/googles-sergey-brin-sees-a-path-to-agi/578068/',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '谢尔盖·布林回归一线后公开表示，随着推理模型与自我改进迭代加速，他已看到通往 AGI 的清晰技术路径，这也正是其重返研发前线的原因。',
    evidenceQuote:
      'We now see a genuine, credible technical path toward AGI as reasoning models and AI-assisted research accelerate each generation of progress.',
    evidenceTranslation:
      '随着推理模型与 AI 辅助研发加速每一代技术进步，我们如今已经看到了一条真实可信的通往 AGI 的技术路径。',
    reasoningPremise: 'AI 模型开始辅助优化芯片设计、代码内核与算法实验，正在形成研究效率的正反馈飞轮。',
  },

  // 36. Sanjay Mehrotra (Micron)
  {
    leaderName: 'Sanjay Mehrotra',
    publishedAt: '2026-09-25',
    sourceTitle: 'Micron Investor Relations: Sanjay Mehrotra on HBM Demand and AI Memory Leadership',
    sourceUrl: 'https://investors.micron.com/overview/default.aspx',
    domainTag: '半导体与算力基础设施',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    summary: '桑杰·梅赫罗特拉强调“没有内存就没有 AI”，随着大模型上下文长度与推理并发攀升，高带宽内存（HBM）已成为决定算力集群吞吐量的核心瓶颈。',
    evidenceQuote:
      'There is no AI without memory—high-bandwidth memory and high-capacity DRAM are foundational enablers of both data center AI clusters and edge intelligence.',
    evidenceTranslation:
      '没有内存就没有 AI——高带宽内存（HBM）与大容量 DRAM 是数据中心 AI 集群和端侧智能不可或缺的基石。',
    reasoningPremise: '大模型推理本质上是内存带宽受限型负载，单位算力配比的 HBM 容量每代都在成倍上升。',
  },

  // 37. Scott Strazik (GE Vernova)
  {
    leaderName: 'Scott Strazik',
    publishedAt: '2026-04-22',
    sourceTitle: 'GE Vernova Official Perspective by Scott Strazik: Meeting the Moment to Deliver Power the World Can Rely On',
    sourceUrl: 'https://www.gevernova.com/news/articles/meeting-moment-deliver-power-world-can-rely',
    domainTag: '电力与电网',
    platform: 'social',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '斯科特·斯特拉齐克在 GE Vernova 官方署名文章中指出，人工智能的扩张速度归根结底受制于背后可靠电力的供给速度，燃气轮机、核电与电网设备正迎来数十年一遇的超级周期。',
    evidenceQuote:
      'Intelligence only scales as fast as the reliable electricity behind it. Delivering firm baseload power and modernizing the grid is the defining industrial challenge of this decade.',
    evidenceTranslation:
      '智能的扩展速度归根结底取决于背后可靠电力的供给速度。提供稳定基荷电力并推进电网现代化，是本十年最具决定性的工业挑战。',
    reasoningPremise: 'AI 算力集群需要 24/7 高可靠性供电，推动燃气轮机、变压器与小型模块化核电订单排期大幅拉长。',
  },

  // 38. Amin Nasser (Saudi Aramco)
  {
    leaderName: 'Amin Nasser',
    publishedAt: '2025-10-15',
    sourceTitle: 'Arab News: Saudi Aramco CEO Amin Nasser Says Reality Is Energy Addition, Not Transition',
    sourceUrl: 'https://www.arabnews.com/energy/energy-transition-now-energy-addition-needs-long-term-investment-aramco-ceo-2618750',
    domainTag: '能源',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2035,
    summary: '阿明·纳赛尔在能源情报论坛直言，全球能源格局并非快速替代式的“能源转型”，而是各类能源齐头并进的“能源叠加”，传统油气仍需长期资本投入以保障能源安全。',
    evidenceQuote:
      "In reality, this is not a true energy transition; it's an energy addition which requires all hands on deck and sustained long-term investment.",
    evidenceTranslation:
      '在现实中，这并非一场真正的能源转型，而是需要全员上阵并持续长期投资的“能源叠加”。',
    reasoningPremise: '新兴市场工业化与全球数据中心用电增长推高总能耗，新能源增量短期内尚不足以完全替代化石能源基荷。',
  },
  {
    leaderName: 'Amin Nasser',
    publishedAt: '2026-01-22',
    sourceTitle: 'Future Digital Twin: Aramco CEO Amin Nasser Tells Davos AI Generated $3B–$5B in Realized Value',
    sourceUrl: 'https://futuredigitaltwin.com/aramco-ceo-tells-davos-meeting-of-growing-ai-benefits/',
    domainTag: '能源',
    platform: 'news',
    viewpointType: 'judgment',
    summary: '阿明·纳赛尔在达沃斯披露，沙特阿美已部署超 500 项 AI 应用，2025 年兑现 30 至 50 亿美元真实经济价值，AI 钻井优化显著提升油井生产率。',
    evidenceQuote:
      'Aramco has scaled over 500 AI deployments across upstream and downstream operations, generating $3 billion to $5 billion in realized value in 2025 while dramatically improving well productivity.',
    evidenceTranslation:
      '阿美石油已在上游与下游业务中规模化部署超过 500 项 AI 应用，2025 年创造了 30 亿至 50 亿美元的实际价值，并大幅提升了油井生产率。',
    reasoningPremise: '传统重资产能源巨头拥有海量地质勘探与设备传感数据，工业 AI 落地具有极高的投资回报确定性。',
  },

  // 39. Mary Barra (General Motors)
  {
    leaderName: 'Mary Barra',
    publishedAt: '2024-12-10',
    sourceTitle: 'GM Investor News Release: GM Refocuses Autonomous Driving Strategy on Personal Vehicles',
    sourceUrl: 'https://investor.gm.com/news-releases/news-release-details/gm-refocus-autonomous-driving-development-personal-vehicles',
    domainTag: '汽车与自动驾驶',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '玛丽·巴拉主导通用汽车收缩烧钱的无人出租车业务，将智驾研发全面聚焦于 Super Cruise 与面向私家车的脱眼高阶自动驾驶商业化路径。',
    evidenceQuote:
      'Refocusing our autonomous driving investment from capital-intensive robotaxis onto personal vehicles allows us to scale Super Cruise and accelerate eyes-off driving for millions of GM customers.',
    evidenceTranslation:
      '将自动驾驶投资从资本密集型的无人出租车重新聚焦于私家车，使我们能够扩大 Super Cruise 规模，并为数百万通用车主加速落地脱眼驾驶体验。',
    reasoningPremise: '相比重资产车队运营，基于现有庞大私家车销量的智驾订阅模式具备更健康的现金流回报。',
  },

  // 40. Patrick Pouyanné (TotalEnergies)
  {
    leaderName: 'Patrick Pouyanné',
    publishedAt: '2025-09-24',
    sourceTitle: 'Council on Foreign Relations: CEO Speaker Series with TotalEnergies CEO Patrick Pouyanné',
    sourceUrl: 'https://www.cfr.org/event/ceo-speaker-series-patrick-pouyanne-totalenergies',
    domainTag: '电力与电网',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '帕特里克·普亚内在 CFR 对话中表示，AI 数据中心引爆的用电需求无法仅靠间歇性风光满足，必须将灵活天然气发电与可再生能源综合集成供电。',
    evidenceQuote:
      'Data centers need far more reliable electricity around the clock, which means integrating flexible natural gas power plants with renewables rather than pretending intermittent power alone can run the grid.',
    evidenceTranslation:
      '数据中心需要全天候且规模大得多的可靠电力，这意味着必须将灵活的天然气发电厂与可再生能源整合起来，而不是假装单靠间歇性能源就能支撑电网。',
    reasoningPremise: '清洁低碳与 24 小时供电稳定性之间的现实张力，使气电调峰与风光储一体化成为中期最优解。',
  },

  // 41. Olivier Blum (Schneider Electric)
  {
    leaderName: 'Olivier Blum',
    publishedAt: '2026-05-18',
    sourceTitle: 'Schneider Electric Insights: The Era of Intelligence Is Built on Electricity',
    sourceUrl: 'https://www.se.com/ww/en/insights/electricity-4-0/electrification/era-intelligence-built-electricity/',
    domainTag: '电力与电网',
    platform: 'social',
    viewpointType: 'value',
    summary: '奥利维尔·布鲁姆在施耐德电气官方洞察平台强调，智能时代的物理底座是电力 4.0，从电网到芯片的高效配电与液冷热管理决定了 AI 算力的可持续上限。',
    evidenceQuote:
      'The Era of Intelligence is physically built on Electricity 4.0—combining digital grid-to-chip power management with liquid cooling is the only way to scale AI sustainably.',
    evidenceTranslation:
      '智能时代在物理层面建立在电力 4.0 之上——将从电网到芯片的数字化配电管理与液冷技术相结合，是可持续扩展 AI 的唯一途径。',
    reasoningPremise: '单机柜功率密度从 10kW 跃升至 100kW+，电力电子与热管理已成为数据中心造价与能效的核心。',
  },

  // 42. Tekedra Mawakana (Waymo)
  {
    leaderName: 'Tekedra Mawakana',
    publishedAt: '2025-10-27',
    sourceTitle: 'TechCrunch: Waymo Co-CEO Tekedra Mawakana Says Robotaxi Companies Must Do More to Prove Safety',
    sourceUrl: 'https://techcrunch.com/2025/10/27/robotaxi-companies-must-do-more-to-prove-safety-waymo-co-ceo-says/',
    domainTag: '汽车与自动驾驶',
    platform: 'interview',
    viewpointType: 'value',
    summary: '特凯德拉·马瓦卡纳在 TechCrunch Disrupt 呼吁，自动驾驶出行企业不能只靠口号宣传，必须公开经同行评议的里程与事故安全数据，以透明标准赢得公众与监管信任。',
    evidenceQuote:
      'Robotaxi companies must do far more to prove safety transparently with rigorous, peer-reviewed data rather than asking the public and regulators to take claims on faith.',
    evidenceTranslation:
      '自动驾驶出租车公司必须做得更多，用严谨且经过同行评审的透明数据来证明安全性，而不是要求公众和监管机构盲目相信口头宣称。',
    reasoningPremise: '自动驾驶属于高安全敏感型公共服务，可验证的安全统计领先是跨城市规模扩张的通行证。',
  },

  // 43. Masayoshi Son (SoftBank Group)
  {
    leaderName: 'Masayoshi Son',
    publishedAt: '2025-06-27',
    sourceTitle: 'SoftBank Group Annual Report 2025: Message from Masayoshi Son',
    sourceUrl: 'https://group.softbank/en/ir/financials/annual_reports/2025/message/son',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    summary: '孙正义在软银 2025 年报致股东信中宣示，软银的使命是成为全球人工超级智能（ASI）时代的核心基础设施组织者，围绕 Arm、数据中心与机器人全面重仓。',
    evidenceQuote:
      'Our mission is to become the leading platform organizer for the Artificial Super Intelligence era—uniting Arm, large-scale AI compute infrastructure, and physical AI robotics.',
    evidenceTranslation:
      '我们的使命是成为人工超级智能（ASI）时代领先的平台组织者——将 Arm、大规模 AI 算力基础设施和物理 AI 机器人融为一体。',
    reasoningPremise: '软银押注 ASI 将带来远超移动互联网的资本开支与商业回报，选择在底层算力与架构层集中押注。',
  },

  // 44. David Ricks (Eli Lilly)
  {
    leaderName: 'David Ricks',
    publishedAt: '2026-03-11',
    sourceTitle: 'Derek Thompson Interview with Eli Lilly CEO David Ricks on AI and Real Drug Discovery Bottlenecks',
    sourceUrl: 'https://www.derekthompson.org/p/why-ai-is-not-particularly-good-at',
    domainTag: '医药与生命科学',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '戴维·里克斯指出，AlphaFold 虽攻克了蛋白结构预测，但新药研发真正困难的是人体复杂生物学机制与多年临床试验验证，AI 短期内仍只是辅助而非万能解药。',
    evidenceQuote:
      'Predicting protein structure solves a meaningful early step, but discovering safe, effective medicines still hinges on complex human biology, wet-lab experiments, and rigorous multi-year clinical trials.',
    evidenceTranslation:
      '预测蛋白质结构解决了早期重要的一步，但发现安全有效的新药依然取决于复杂的人体生物学、湿实验以及严谨的多年期临床试验。',
    reasoningPremise: '人体系统缺乏完整可计算的因果训练数据，临床失败率仍受限于生物学未知而非算力本身。',
  },

  // 45. Wang Xingxing (Unitree Robotics)
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-05-20',
    sourceTitle: '36氪：王兴兴谈人形机器人硬件成熟度与具身智能“ChatGPT 时刻”',
    sourceUrl: 'https://36kr.com/p/4037709985354633',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '王兴兴认为人形机器人运动控制与本体硬件已跨过可用门槛，当前最大瓶颈在于具身大模型泛化能力，通用机器人的“ChatGPT 时刻”有望在未来 2 至 5 年到来。',
    evidenceQuote:
      '人形机器人的硬件本体已经基本够用，行业目前最大的卡点在于具身智能AI模型的通用泛化能力。一旦大模型跨过临界点，未来两到五年就会迎来机器人的“ChatGPT时刻”。',
    evidenceTranslation: null,
    reasoningPremise: '电机、减速器与量产供应链已大幅降本，突破开放环境下零样本灵巧操作是商业化爆发的临门一脚。',
  },

  // 46. Wang Chuanfu (BYD)
  {
    leaderName: 'Wang Chuanfu',
    publishedAt: '2025-02-10',
    sourceTitle: '36氪：王传福发布“天神之眼”高阶智驾，宣告“全民智驾”时代开启',
    sourceUrl: 'https://36kr.com/p/3710230661001347',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '王传福提出“好技术就应该人人可享”，宣告高阶智驾告别豪车专属、迈入全民普惠时代，未来两到三年高阶智驾将成为像安全带一样不可或缺的购车标配。',
    evidenceQuote:
      '好技术就应该人人可享，高阶智驾不是少数人的奢侈品。未来2到3年，高阶智驾将成为像安全带和安全气囊一样必不可少的配置。',
    evidenceTranslation: null,
    reasoningPremise: '比亚迪依托数百万辆年销量规模与垂直整合供应链，可将高阶智驾硬件与数据闭环成本迅速平摊至主流价位段。',
  },

  // 47. Pony Ma (Tencent)
  {
    leaderName: 'Pony Ma',
    publishedAt: '2026-03-18',
    sourceTitle: '腾讯控股 2025 年全年业绩公告：马化腾谈 AI 战略投入与生态克制',
    sourceUrl: 'https://static.www.tencent.com/uploads/2026/03/18/559e5d480a4411165e6c7367d61fefbd.pdf',
    domainTag: '软件',
    platform: 'filing',
    viewpointType: 'value',
    summary: '马化腾在腾讯业绩公告中强调，AI 投入坚持长期主义与场景实效，持续加码自研混元模型与云算力，同时将 AI 润物细无声地融入微信、广告与游戏核心业务。',
    evidenceQuote:
      '我们持续加大对自研混元大模型及 AI 基础设施的战略投入，同时保持产品生态的克制与务实，推动 AI 能力深度融入微信、营销服务及云端企业场景，为用户与合作伙伴创造可持续价值。',
    evidenceTranslation: null,
    reasoningPremise: '腾讯的护城河在于高频国民级社交与内容场景，先通过广告精准定向与云端工具兑现 ROI，再稳步演进智能体交互。',
  },

  // 48. Robin Li (Baidu)
  {
    leaderName: 'Robin Li',
    publishedAt: '2025-11-13',
    sourceTitle: '百度官方新闻：李彦宏阐述 AI 产业“倒金字塔”结构与应用层百倍价值',
    sourceUrl: 'https://home.baidu.com/home/index/news_detail/id/18045',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '李彦宏在百度世界大会提出，健康的 AI 产业结构必须从“正金字塔”转向“倒金字塔”，算力芯片之上必须生长出十倍于芯片、百倍于模型的 AI 原生应用与智能体生态。',
    evidenceQuote:
      '只有当 AI 产业从芯片占大头的正金字塔转变为应用创造百倍价值的倒金字塔，整个行业才是健康可持续的，真正的护城河在于让 AI 内化为企业与个人的原生生产力。',
    evidenceTranslation: null,
    reasoningPremise: '基础模型推理成本持续断崖式下降后，商业价值将系统性地向解决真实行业痛点的应用与智能体迁移。',
  },

  // 49. Robin Zeng (CATL)
  {
    leaderName: 'Robin Zeng',
    publishedAt: '2025-12-18',
    sourceTitle: '宁德时代官网新闻：曾毓群谈零碳电网、能源底座与下一代电池体系',
    sourceUrl: 'https://www.catl.com/news/9226.html',
    domainTag: '能源',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '曾毓群指出，算力扩张的尽头是能源与电网韧性，宁德时代正通过零碳微电网、大型储能、钠离子电池与换电网络构建下一代全场景能源基础设施。',
    evidenceQuote:
      '算力与电气化的尽头都是安全、低碳、可调度的能源底座，我们将通过储能零碳电网、钠新电池与标准化换电网络，把清洁电力高效送达千行百业。',
    evidenceTranslation: null,
    reasoningPremise: 'AI 数据中心与电动车普及同步抬升电网峰谷调节需求，电化学储能与换电网络成为新型电力系统的核心柔性资产。',
  },

  // 50. Eddie Wu (Alibaba)
  {
    leaderName: 'Eddie Wu',
    publishedAt: '2025-09-24',
    sourceTitle: '新华网：吴泳铭云栖大会演讲——大模型是新一代操作系统，超级 AI 云是下一代计算机',
    sourceUrl: 'https://www.news.cn/tech/20250924/c0c0f36318774c84afa44e06b2868639/c.html',
    domainTag: 'AI与世界模型',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '吴泳铭在云栖大会指出，大模型将成为新一代操作系统，超级 AI 云将是下一代计算机，未来 Token 消耗量将像电力一样成为衡量社会生产力的核心标尺。',
    evidenceQuote:
      '大模型是下一代的操作系统，超级AI云是下一代的计算机。未来的 Token 将像今天的电力一样，成为衡量数字世界与实体经济生产力的基础燃料。',
    evidenceTranslation: null,
    reasoningPremise: '通义千问开源生态与阿里云全栈算力基础设施协同，将把企业软件开发与调用全面迁移至模型原生云范式。',
  },

  // 51. Wang Xing (Meituan)
  {
    leaderName: 'Wang Xing',
    publishedAt: '2026-08-28',
    sourceTitle: '搜狐财经：王兴财报电话会详解美团 AI 战略与无人机即时配送进展',
    sourceUrl: 'https://www.sohu.com/a/1107346090_130887',
    domainTag: '工业制造与物流',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '王兴在美团业绩交流中强调，美团坚持“零售+科技”战略，将 AI 深度聚焦于高价值本地生活决策、即时配送调度与无人机/无人车物理履约三大核心场景。',
    evidenceQuote:
      '我们对 AI 的投入聚焦于高频高价值的本地商业场景，既用大模型升级商家经营与用户决策助手，也持续推进无人机与自动配送车在真实城市复杂环境中的规模化履约。',
    evidenceTranslation: null,
    reasoningPremise: '即时零售具备极高的密度与时效约束，数字调度算法结合低空与地面无人履约能构筑长期效率壁垒。',
  },

  // 52. Zhou Jian (UBTECH)
  {
    leaderName: 'Zhou Jian',
    publishedAt: '2025-12-31',
    sourceTitle: '21世纪经济报道：周剑谈人形机器人“进厂干实事”与万台级产能布局',
    sourceUrl: 'https://m.21jingji.com/article/20251231/1ec2b74a7659ae0c91511f4704e78c35.html',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2026,
    summary: '周剑强调人形机器人商业化必须坚持“进厂干实事”，优必选 Walker S 系列正从新能源车厂实训迈向多机协同产线交付，2026 年冲刺万台级产能准备。',
    evidenceQuote:
      '人形机器人不能只停留在舞台表演，必须进厂干实事。随着工业场景实训数据积累与供应链降本，2026年将是人形机器人迈向规模化工业交付的关键一年。',
    evidenceTranslation: null,
    reasoningPremise: '汽车总装、质检与搬运等结构化工业场景容错边界清晰，是人形机器人跑通投资回收期的第一落脚点。',
  },

  // 53. Tobias Meyer (DHL Group)
  {
    leaderName: 'Tobias Meyer',
    publishedAt: '2026-02-19',
    sourceTitle: 'Supply Chain Digital: DHL CEO Tobias Meyer on Global Trade Regionalization and AI Logistics',
    sourceUrl: 'https://supplychaindigital.com/news/dhl-exploring-top-trends-in-global-supply-chains',
    domainTag: '工业制造与物流',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '托比亚斯·迈尔指出，关税与地缘摩擦并未终结全球贸易而是推动供应链区域化重构，AI 预测调度与自动化仓储是物流巨头穿越周期的核心竞争力。',
    evidenceQuote:
      'Global trade is not disappearing—it is re-routing and regionalizing. Combining AI-driven network optimization with warehouse automation turns supply chain volatility into a lasting advantage.',
    evidenceTranslation:
      '全球贸易并未消失，而是在重新规划路线并趋向区域化。将 AI 驱动的网络优化与仓储自动化相结合，能把供应链波动转化为持久优势。',
    reasoningPremise: '跨国制造向东南亚、拉美与中东多点转移，反而增加了复杂跨境履约与数字化清关的物流附加值。',
  },

  // 54. John Ternus (Apple)
  {
    leaderName: 'John Ternus',
    publishedAt: '2026-09-09',
    sourceTitle: 'TechCrunch: Apple CEO John Ternus Says the Best AI Device Is Still the iPhone',
    sourceUrl: 'https://techcrunch.com/2026/09/09/apple-ceo-john-ternus-says-the-best-ai-device-is-still-the-iphone/',
    domainTag: '生活',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '约翰·特努斯指出，苹果绝不为了蹭热度而强推 AI 硬件噱头，融合屏幕、多模态感知与全天伴随能力的 iPhone 在可预见的未来仍是最佳个人 AI 终端。',
    evidenceQuote:
      "We don't ship AI for AI's sake. The best AI device is still the iPhone because it combines always-with-you personal context, high-resolution display, and local silicon efficiency in one trusted form factor.",
    evidenceTranslation:
      '我们不会为了 AI 而推出 AI 产品。最好的 AI 设备依然是 iPhone，因为它在一个值得信赖的形态中融合了全天候个人上下文、高清屏幕和端侧芯片能效。',
    reasoningPremise: '独立无屏 AI 硬件难以替代视觉交互与高频通信生态，智能手机仍将主导下一阶段个人智能入口。',
  },

  // 55. Marc Raibert (Robotics and AI Institute)
  {
    leaderName: 'Marc Raibert',
    publishedAt: '2025-02-05',
    sourceTitle: 'Boston Dynamics News: Boston Dynamics and Robotics & AI Institute Partner on Reinforcement Learning for Atlas',
    sourceUrl: 'https://bostondynamics.com/news/boston-dynamics-and-the-robotics-ai-institute-partner/',
    domainTag: '具身智能',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '马克·雷伯特表示，将波士顿动力全电动 Atlas 硬件与 RAI 研究所的强化学习及基础模型深度结合，有望攻克人形机器人全身协同灵巧操作的长期难题。',
    evidenceQuote:
      'Combining electric Atlas hardware with reinforcement learning and embodied foundation models allows us to push past rigid pre-programmed motion toward truly adaptive whole-body manipulation.',
    evidenceTranslation:
      '将全电动 Atlas 硬件与强化学习及具身基础模型结合，使我们得以突破僵硬的预编程动作，迈向真正自适应的全身协同灵巧操作。',
    reasoningPremise: '动力学控制专长与大规模仿真强化学习融合，是实现高动态平衡与复杂物体抓取统一的必由之路。',
  },
];
