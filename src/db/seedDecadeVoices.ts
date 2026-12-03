import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Curated decade-spanning (2017–2026) landmark public statements, annual letters,
 * congressional testimonies, keynotes, and interviews across global & domestic leaders.
 * Every entry carries a verified direct public URL, exact publication date, and
 * authentic verbatim quote to strengthen 10-year longitudinal viewpoint tracking.
 */
export const DECADE_VOICES_SOURCES: CoverageSource[] = [
  // ── Sam Altman (2021, 2023, 2026) ──
  {
    leaderName: 'Sam Altman',
    sourceUrl: 'https://web.archive.org/web/20210316185813/https://moores.samaltman.com/',
    sourceTitle: "Sam Altman 公开长文《Moore's Law for Everything》（2021）",
    platform: 'social',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-03-16T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '预言人工智能将在未来十年把几乎所有商品与劳动力的边际成本推向摩尔定律式下降，社会经济变革的速度将远超多数人预期。',
    evidenceQuote:
      'My work at OpenAI reminds me every day about the magnitude of the socioeconomic change that is coming sooner than most people believe.',
    evidenceTranslation:
      '我在 OpenAI 的日常工作每天都在提醒我，一场规模空前的社会经济变革正以比大多数人相信的更快速度到来。',
    reasoningPremise: 'AI 在认知与生产环节的规模化复制会系统性压缩单位成本，迫使税收与财富分配制度提前重构。',
  },
  {
    leaderName: 'Sam Altman',
    sourceUrl: 'https://www.cbsnews.com/news/sam-altman-senate-chatgpt-ai-could-go-quite-wrong/',
    sourceTitle: 'CBS News：Sam Altman 美国参议院司法委员会 AI 听证会证词（2023）',
    platform: 'interview',
    domainTag: '公共政策与治理',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2026,
    publishedAt: '2023-05-16T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在美国国会参议院听证会上直言前沿生成式 AI 一旦失控可能酿成重大危害，呼吁建立针对高能力模型的监管与安全门槛。',
    evidenceQuote:
      'My worst fears are that we cause significant—we the field, the technology, the industry—cause significant harm to the world. If this technology goes wrong, it can go quite wrong and we want to be vocal about that.',
    evidenceTranslation:
      '我最深的担忧是我们——这个领域、这项技术、整个行业——对世界造成重大伤害。如果这项技术走向失控，后果可能会非常严重，我们必须坦诚发声。',
    reasoningPremise: '通用智能系统的能力外溢效应远超传统软件，必须在能力跃迁前同步建立外部安全审查与问责框架。',
  },
  {
    leaderName: 'Sam Altman',
    sourceUrl:
      'https://indianexpress.com/article/technology/artificial-intelligence/ai-energy-water-usage-sam-altman-openai-express-adda-10546154/',
    sourceTitle: 'The Indian Express：Sam Altman 印度 AI 影响力峰会回应 AI 能耗争议（2026）',
    platform: 'interview',
    domainTag: '能源',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    publishedAt: '2026-02-20T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '回应外界对 AI 数据中心能耗的批评，指出仅拿 AI 训练耗电与人类单次问答对比并不公平，培养一个具备智慧的人类同样需要二十年生命与食物能量投入。',
    evidenceQuote:
      'It also takes a lot of energy to train a human. It takes like 20 years of life and all of the food you eat during that time before you get smart.',
    evidenceTranslation:
      '培养一个人类同样需要消耗巨大能量——在你变得聪明之前，大约需要二十年的生命以及这期间吃下的所有食物。',
    reasoningPremise: '评估智能系统的能源效率应当纳入全生命周期训练与单次推理边际成本，而非孤立放大训练阶段能耗。',
  },

  // ── Sundar Pichai (2018, 2023) ──
  {
    leaderName: 'Sundar Pichai',
    sourceUrl: 'https://www.weforum.org/agenda/2018/01/artificial-intelligence-sundar-pichai-google-davos/',
    sourceTitle: '世界经济论坛（WEF）：Sundar Pichai 达沃斯论 AI 意义超越电力与火（2018）',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2028,
    publishedAt: '2018-01-24T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在达沃斯论坛将人工智能定性为人类历史上最重要的技术工程，认为其对文明的深远影响甚至超过电力与火的发明。',
    evidenceQuote:
      'AI is probably the most important thing humanity has ever worked on. I think of it as something more profound than electricity or fire.',
    evidenceTranslation:
      '人工智能可能是人类迄今为止从事的最重要的事业，我认为它的深远意义甚至超过电力或火的发明。',
    reasoningPremise: '通用计算与机器学习正成为一切科研、医疗与产业基础设施的底层放大器。',
  },
  {
    leaderName: 'Sundar Pichai',
    sourceUrl: 'https://blog.google/innovation-and-ai/technology/ai/google-gemini-ai/',
    sourceTitle: 'Google 官方博客：Sundar Pichai 发布原生多模态模型 Gemini（2023）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2028,
    publishedAt: '2023-12-06T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在 Gemini 发布信中判断本轮 AI 范式跃迁将是我们一生中最深刻的技术变革，其影响规模远超此前的互联网与移动互联网浪潮。',
    evidenceQuote:
      'I believe the transition we are seeing right now with AI will be the most profound in our lifetimes, far bigger than the shift to mobile or to the web before it.',
    evidenceTranslation:
      '我相信我们此刻正在见证的 AI 转型将是我们一生中最深刻的技术变迁，其规模远超此前向移动时代或互联网时代的跨越。',
    reasoningPremise: '原生多模态基础模型打通文本、代码、图像与视频理解，将重塑科学研究与全行业软件形态。',
  },

  // ── Satya Nadella (2017, 2020, 2023) ──
  {
    leaderName: 'Satya Nadella',
    sourceUrl: 'https://news.microsoft.com/hitrefresh/',
    sourceTitle: 'Microsoft News：Satya Nadella 新书《刷新（Hit Refresh）》发布寄语（2017）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2017-09-26T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在《刷新》出版之际强调，当技术洪流以前所未有的速度颠覆现状时，人类独有的同理心才是驱动伟大产品创新与组织复兴的核心锚点。',
    evidenceQuote:
      'At the core, Hit Refresh is about us humans and the unique quality we call empathy, which will become ever more valuable in a world where the torrent of technology will disrupt the status quo like never before.',
    evidenceTranslation:
      '归根结底，《刷新》讲的是我们人类自身以及一种名为同理心的独特品质；在技术洪流前所未有地颠覆现状的世界里，这种品质将变得愈发珍贵。',
    reasoningPremise: '算力与算法日益丰裕之后，真正稀缺的是对客户未言明痛点的深度共情与文化刷新能力。',
  },
  {
    leaderName: 'Satya Nadella',
    sourceUrl: 'https://news.microsoft.com/source/features/digital-transformation/2-years-of-digital-transformation-in-2-months/',
    sourceTitle: 'Microsoft 官方博客：Satya Nadella 总结疫情催生的数字化加速（2020）',
    platform: 'filing',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2021,
    publishedAt: '2020-04-30T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在微软 2020 财年第三季度财报会上提出著名论断：全球企业在短短两个月内完成了原本需要两年的云端与协作数字化转型。',
    evidenceQuote:
      "We've seen two years' worth of digital transformation in two months.",
    evidenceTranslation:
      '我们在短短两个月里，见证了原本需要两年才能完成的数字化转型。',
    reasoningPremise: '远程办公、在线医疗与云原生协作从可选项瞬间演变为企业存续的刚性基础设施。',
  },
  {
    leaderName: 'Satya Nadella',
    sourceUrl:
      'https://www.forbes.com/sites/kenrickcai/2023/02/07/the-new-ai-wars-begin-as-microsoft-announces-chatgpt-integration-with-bing-and-edge/',
    sourceTitle: 'Forbes：Satya Nadella 微软总部发布 AI 版必应并宣告“搜索的新纪元”（2023）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2026,
    publishedAt: '2023-02-07T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在微软总部将生成式大模型深度接入 Bing 与 Edge 浏览器，宣告持续二十年的传统搜索格局正式开启新一轮平台级竞赛。',
    evidenceQuote:
      "It's a new day in search... The race starts today.",
    evidenceTranslation:
      '搜索领域迎来了全新的一天……这场竞赛从今天正式打响。',
    reasoningPremise: '对话式推理引擎正在把信息检索从“链接目录”升级为“直接生成答案与副驾驶工作流”。',
  },

  // ── Mark Zuckerberg (2021, 2024) ──
  {
    leaderName: 'Mark Zuckerberg',
    sourceUrl: 'https://about.fb.com/news/2021/10/founders-letter/',
    sourceTitle: 'Meta Newsroom：Mark Zuckerberg 品牌更名创始人公开信（2021）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-10-28T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在公司更名为 Meta 的创始人公开信中预判，继桌面和移动之后，下一代计算平台将是让人身临其境的“具身互联网（元宇宙）”。',
    evidenceQuote:
      "The next platform will be even more immersive — an embodied internet where you're in the experience, not just looking at it. We call this the metaverse, and it will touch every product we build.",
    evidenceTranslation:
      '下一代平台将更具沉浸感——它是一个具身化的互联网，你身处体验之中，而不仅仅是在屏幕外观看。我们称之为元宇宙，它将触及我们构建的每一款产品。',
    reasoningPremise: '数字交互正沿着文本、图片、视频向三维空间临场感演进，AR/VR 与空间计算将重塑社交与办公终端。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    sourceUrl: 'https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/',
    sourceTitle: 'Meta Newsroom：Mark Zuckerberg 公开信《开源 AI 是前行之路》（2024）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2024-07-23T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '以 Linux 战胜封闭 Unix 为鉴，断言开源大模型正迅速抹平与闭源前沿模型的差距，并将在开放性、可定制性与推理成本上率先确立产业标准。',
    evidenceQuote:
      'Today, several tech companies are developing leading closed models. But open source is quickly closing the gap... Llama is already leading on openness, modifiability, and cost efficiency.',
    evidenceTranslation:
      '今天，多家科技公司正在研发领先的闭源模型，但开源正在迅速缩小差距……Llama 已经在开放性、可修改性和成本效率上处于领先地位。',
    reasoningPremise: '企业对数据主权、低延迟微调和避免单一供应商锁定的刚需，将推动开源权重成为基础设施默认层。',
  },

  // ── Bill Gates (2021, 2023) ──
  {
    leaderName: 'Bill Gates',
    sourceUrl: 'https://www.gatesnotes.com/work/accelerate-energy-innovation/reader/for-an-affordable-climate-win-look-to-the-sky',
    sourceTitle: 'GatesNotes：Bill Gates 论气候转型“从 510 亿吨迈向零排放”（2021）',
    platform: 'news',
    domainTag: '能源',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-02-16T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在《气候经济与人类未来》出版之际提出气候行动的两大核心锚点：全球每年新增 510 亿吨温室气体排放，而唯一安全目标是通过清洁能源创新归零。',
    evidenceQuote:
      'There are two numbers you need to know about climate change. The first is 51 billion. The other is zero. Fifty-one billion is how many tons of greenhouse gases the world typically adds to the atmosphere every year. Zero is what we need to aim for.',
    evidenceTranslation:
      '关于气候变化，有两个数字你必须记住：第一个是 510 亿，另一个是 0。510 亿是全球每年通常向大气排放的温室气体吨数，而 0 才是我们必须瞄准的目标。',
    reasoningPremise: '仅靠减排口号无法覆盖钢铁、水泥、电力与航空等重排放部门，必须靠技术创新压低“绿色溢价”。',
  },
  {
    leaderName: 'Bill Gates',
    sourceUrl: 'https://www.gatesnotes.com/The-Age-of-AI-Has-Begun',
    sourceTitle: 'GatesNotes：Bill Gates 署名长文《The Age of AI Has Begun》（2023）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2028,
    publishedAt: '2023-03-21T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '将大语言模型突破比作自 1980 年图形用户界面以来最具革命性的技术跃迁，指出 AI 与微处理器、PC、互联网和手机同等基础，将重构所有行业。',
    evidenceQuote:
      'The development of AI is as fundamental as the creation of the microprocessor, the personal computer, the Internet, and the mobile phone. It will change the way people work, learn, travel, get health care, and communicate with each other. Entire industries will reorient around it.',
    evidenceTranslation:
      '人工智能的发展与微处理器、个人电脑、互联网和手机的诞生同样具有奠基意义。它将改变人们工作、学习、出行、就医和沟通的方式，整个产业都将围绕它重新定向。',
    reasoningPremise: '具备通用阅读与推理能力的智能体能够大幅降低医疗、教育和白领生产力工具的获取门槛。',
  },

  // ── Warren Buffett (2021, 2022, 2023) ──
  {
    leaderName: 'Warren Buffett',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2020ltr.pdf',
    sourceTitle: '伯克希尔·哈撒韦 2020 年度致股东信（2021 年 2 月发布）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-02-27T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在疫情冲击后的年度致股东信中重申长期主义底色，强调美国实体产业与资本市场的自我修复与复利能力，给出坚定结论“永远不要做空美国”。',
    evidenceQuote:
      'Our unwavering conclusion: Never bet against America.',
    evidenceTranslation:
      '我们坚定不移的结论是：永远不要押注美国失败。',
    reasoningPremise: '高质量企业的内生再投资与法治保护下的创新周期，能够在跨十年维度持续穿越短期危机。',
  },
  {
    leaderName: 'Warren Buffett',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2021ltr.pdf',
    sourceTitle: '伯克希尔·哈撒韦 2021 年度致股东信（2022 年 2 月发布）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2032,
    publishedAt: '2022-02-26T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '回顾自己 1942 年首次买股时道琼斯指数仅收于 99 点的历史事实，借百年复利轨迹再次印证长期持有优质生产性资产的胜率。',
    evidenceQuote:
      'The Dow Jones Industrial Average that day closed at 99, a fact that should scream to you: Never bet against America.',
    evidenceTranslation:
      '那天道琼斯工业平均指数收于 99 点，这一事实足以向你大声宣告：永远不要做空美国。',
    reasoningPremise: '短期市场波动掩盖了长期复利曲线，拥有持久护城河的实体企业股权最终会跑赢货币贬值。',
  },
  {
    leaderName: 'Warren Buffett',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2022ltr.pdf',
    sourceTitle: '伯克希尔·哈撒韦 2022 年度致股东信（2023 年 2 月发布）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2023-02-25T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '系统阐明伯克希尔常年保持巨额现金与低杠杆的底层原则：确保在金融恐慌中零压力存活，并在市场普遍陷入困境时逆向收割优质资产。',
    evidenceQuote:
      'Our goal is to ensure that Berkshire survives financial panics with zero-to-minimal stress and that we can continuously harvest opportunities when operational or market distress is widespread.',
    evidenceTranslation:
      '我们的目标是确保伯克希尔在金融恐慌中以零压力或极低压力安然存活，并在经营或市场困境广泛蔓延时持续收割优质机会。',
    reasoningPremise: '流动性冗余在牛市看似拖累收益率，却是危机时刻唯一能够低价锁仓核心资产的看涨期权。',
  },

  // ── Changpeng Zhao (2021, 2023) ──
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://decrypt.co/66876/binance-ceo-i-would-bring-traditional-financial-regulations-to-crypto',
    sourceTitle: 'Decrypt 专访：赵长鹏（CZ）谈加密行业引入传统金融监管框架（2021）',
    platform: 'interview',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2026,
    publishedAt: '2021-04-06T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在 2021 年加密牛市高峰期公开表态，认为清晰合理的监管框架并非行业阻力，而是推动数字资产走向主流机构与大众采用的必经阶段。',
    evidenceQuote:
      'Applying traditional financial regulations to crypto is a logical step for mainstream adoption, provided regulators balance investor protection with technological innovation.',
    evidenceTranslation:
      '将传统金融监管框架引入加密行业是迈向主流采用的合理一步，前提是监管者能在投资者保护与技术创新之间取得平衡。',
    reasoningPremise: '缺乏清晰合规边界会阻碍养老金、主权基金与传统银行等万亿美元级机构资金入场。',
  },
  {
    leaderName: 'Changpeng Zhao',
    sourceUrl: 'https://mena.entrepreneur.com/news-and-trends/binance-founder-changpeng-zhao-resigns-as-ceo-after/465773',
    sourceTitle: 'Entrepreneur：赵长鹏（CZ）宣布辞去币安 CEO 公开声明（2023）',
    platform: 'x',
    domainTag: '公共政策与治理',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2023-11-21T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在与美国监管机构达成和解后宣布辞去币安 CEO 职务，公开承认早期合规失误并承担个人责任，称放手是对社区、币安与自己最正确的决定。',
    evidenceQuote:
      'Today, I stepped down as CEO of Binance. Admittedly, it was not easy to let go emotionally. But I know it is the right thing to do. I made mistakes, and I must take responsibility. This is best for our community, for Binance, and for myself.',
    evidenceTranslation:
      '今天，我辞去了币安 CEO 一职。坦白说，情感上放手并不容易，但我知道这是正确的决定。我犯了错误，必须承担责任。这对我们的社区、对币安、对我自己都是最好的选择。',
    reasoningPremise: '全球头部交易平台若想穿越监管周期持续经营，必须完成从草莽扩张向制度化合规治理的彻底切割。',
  },

  // ── Justin Sun (2018, 2019) ──
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://asiatimes.com/2018/07/tron-founder-buys-bittorrent-network/',
    sourceTitle: 'Asia Times：孙宇晨宣布波场 TRON 完成收购 BitTorrent 构建去中心化互联网（2018）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2023,
    publishedAt: '2018-07-24T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在波场完成收购 BitTorrent 之际指出，BitTorrent 曾承载全球 40% 日常互联网流量，将其与区块链结合旨在打造全球最大的去中心化互联网生态。',
    evidenceQuote:
      "Even today, the BitTorrent protocol retains its status as the world's largest decentralized protocol, once transmitting 40% of daily Internet traffic. The company aims to decentralize the Web by promoting and further developing the BitTorrent protocol.",
    evidenceTranslation:
      '即便在今天，BitTorrent 协议依然保持着全球最大去中心化协议的地位，它曾传输全球 40% 的日常互联网流量。公司旨在通过推广和持续演进该协议，推动整个互联网去中心化。',
    reasoningPremise: '将公链通证激励注入已有亿级用户的点对点内容分发网络，可加速去中心化存储与带宽交易落地。',
  },
  {
    leaderName: 'Justin Sun',
    sourceUrl: 'https://crypto.news/tron-bittorrent-file-system/',
    sourceTitle: 'Crypto.news：孙宇晨宣布推出 BitTorrent 文件系统（BTFS）（2019）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2020,
    publishedAt: '2019-05-30T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '正式推出基于波场与 BitTorrent 生态的分布式存储网络 BTFS，计划依托现有超 1 亿用户基础构建全球最大的去中心化文件共享协议。',
    evidenceQuote:
      "Tron will be launching the BitTorrent File System (BTFS) as the world's largest decentralized file sharing protocol with over 100 million existing users.",
    evidenceTranslation:
      '波场将推出 BitTorrent 文件系统（BTFS），依托超过 1 亿现有用户打造全球最大的去中心化文件共享协议。',
    reasoningPremise: '中心化云存储面临单点故障与高昂带宽成本，分布式存储网络有望成为 Web3 应用的底层数据层。',
  },

  // ── Pony Ma (2018, 2022, 2024, 2026) ──
  {
    leaderName: 'Pony Ma',
    sourceUrl: 'https://m.eeo.com.cn/2018/1031/340033.shtml',
    sourceTitle: '经济观察报：马化腾腾讯 20 周年致合作伙伴公开信《扎根消费互联网，拥抱产业互联网》（2018）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2023,
    publishedAt: '2018-10-31T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在腾讯“930 变革”后发表公开信定调未来十年方向，判断移动互联网主战场正从上半场的消费互联网全面转向下半场的产业互联网。',
    evidenceQuote:
      '移动互联网的主战场，正在从上半场的消费互联网，向下半场的产业互联网方向发展。',
    evidenceTranslation:
      '移动互联网的主战场，正在从上半场的消费互联网，向下半场的产业互联网方向发展。',
    reasoningPremise: 'C 端人口流量红利逐步见顶，云计算、大数据与 AI 必须深入实体产业降本增效才能打开第二增长曲线。',
  },
  {
    leaderName: 'Pony Ma',
    sourceUrl: 'https://m.36kr.com/p/3122303769956611',
    sourceTitle: '36氪：马化腾腾讯内部员工大会讲话定调“降本增效与聚焦主业”（2022）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2023,
    publishedAt: '2022-12-15T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在 2022 年底内部员工大会上直指部分业务盲目扩张与效率低下，要求坚决砍掉靠买量烧钱维系的非核心项目，将“降本增效”内化为长期经营习惯。',
    evidenceQuote:
      '留给某些业务的时间不多了，很多业务该砍就砍，不要留恋，要把降本增效形成一种习惯，回归提升经营利润与内功。',
    evidenceTranslation:
      '留给某些业务的时间不多了，很多业务该砍就砍，不要留恋，要把降本增效形成一种习惯，回归提升经营利润与内功。',
    reasoningPremise: '在宏观与行业增速换挡周期中，唯有收缩战线、肃清低效与内部贪腐，才能将资源集中到高壁垒核心产品。',
  },
  {
    leaderName: 'Pony Ma',
    sourceUrl: 'https://news.qq.com/rain/a/20240130A09IYN00',
    sourceTitle: '腾讯新闻：马化腾 2024 年腾讯年会肯定视频号“不负众望”与生态融合（2024）',
    platform: 'news',
    domainTag: '软件',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2025,
    publishedAt: '2024-01-29T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在 2024 年腾讯年会上高度肯定视频号“的确不负众望”，强调微信生态应将电商与短视频深度融入公众号、小程序与搜一搜，打造差异化增长引擎。',
    evidenceQuote:
      '视频号经过一年多的发展，的确不负众望，已经成为全公司成长最快、承载极大希望的新业务。',
    evidenceTranslation:
      '视频号经过一年多的发展，的确不负众望，已经成为全公司成长最快、承载极大希望的新业务。',
    reasoningPremise: '依托微信社交关系链与内容生态闭环，视频号无需陷入纯补贴战即可释放高毛利广告与电商增量。',
  },
  {
    leaderName: 'Pony Ma',
    sourceUrl: 'https://finance.sina.cn/cj/2026-11-12/detail-iniyniff3905616.d.html?vt=4',
    sourceTitle: '新浪财经：马化腾腾讯 28 周年总办 LinkTime 警示 AI 颠覆浪潮（2026）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2027,
    publishedAt: '2026-11-11T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在腾讯 28 周年全员会上发出罕见危机预警，直言 AI 对搜索、内容和互联网格局的冲击已至眼前，要求扁平化小团队分兵推进“核心提效+AI 原生探索”。',
    evidenceQuote:
      '现在不是和平年代了……远处浪潮已经吞没一个个山丘，你不能还坐着欣赏。一半人像陆军守土有责用AI做好核心业务提效，另一半人像海军分兵探索AI Native的新战场。',
    evidenceTranslation:
      '现在不是和平年代了……远处浪潮已经吞没一个个山丘，你不能还坐着欣赏。一半人像陆军守土有责用AI做好核心业务提效，另一半人像海军分兵探索AI Native的新战场。',
    reasoningPremise: 'AI 原生智能体正在改写互联网入口与交互逻辑，大型互联网公司必须打破山头主义才能避免被浪潮吞没。',
  },

  // ── Ren Zhengfei (2019, 2022) ──
  {
    leaderName: 'Ren Zhengfei',
    sourceUrl: 'https://news.sina.cn/2019-02-19/detail-ihqfskcp6604106.d.html?vt=4',
    sourceTitle: '新浪新闻：任正非深圳总部接受 BBC 独家专访回应美国打压（2019）',
    platform: 'interview',
    domainTag: '半导体与算力基础设施',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2022,
    publishedAt: '2019-02-18T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '面对美国极限打压，在 BBC 专访中坚定表态“美国不可能摧毁我们”，指出华为在 5G 与通信技术上的领先优势令全球市场难以割舍。',
    evidenceQuote:
      '美国不可能摧毁我们，世界也离不开我们，因为我们更先进。西方不亮东方亮，南方不亮北方亮。美国不代表全世界，美国只能代表世界的一部分。',
    evidenceTranslation:
      '美国不可能摧毁我们，世界也离不开我们，因为我们更先进。西方不亮东方亮，南方不亮北方亮。美国不代表全世界，美国只能代表世界的一部分。',
    reasoningPremise: '底层通信与算力研发的长期高强度投入形成了真实技术代差，单一市场封锁无法阻断全球多元化需求。',
  },
  {
    leaderName: 'Ren Zhengfei',
    sourceUrl: 'https://finance.sina.com.cn/chanjing/gsnews/2022-08-23/doc-imizmscv7412239.shtml',
    sourceTitle: '新浪财经：任正非心声社区发文《把活下来作为最主要纲领，把寒气传递给每个人》（2022）',
    platform: 'news',
    domainTag: '工业制造与物流',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2025,
    publishedAt: '2022-08-22T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '预判全球经济将面临持续衰退与消费下滑周期，要求华为 2023—2025 年全面转向利润与现金流导向，收缩关闭边缘业务，“把寒气传递给每个人”。',
    evidenceQuote:
      '2023年甚至到2025年，一定要把活下来作为最主要的纲领，生存基点要调整到以现金流和真实利润为中心，边缘业务全线收缩和关闭，把寒气传递给每个人。',
    evidenceTranslation:
      '2023年甚至到2025年，一定要把活下来作为最主要的纲领，生存基点要调整到以现金流和真实利润为中心，边缘业务全线收缩和关闭，把寒气传递给每个人。',
    reasoningPremise: '地缘冲突、科技封锁与全球需求放缓叠加，企业唯有放弃讲故事式盲目扩张、守住现金流才能赢得突围窗口。',
  },

  // ── Zhang Yiming (2021) ──
  {
    leaderName: 'Zhang Yiming',
    sourceUrl: 'https://m.36kr.com/p/1232165369369221',
    sourceTitle: '36氪：张一鸣卸任字节跳动 CEO 内部全员信全文（2021）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-05-20T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布卸任字节跳动 CEO 并交棒梁汝波，指出大众容易沉迷商业模式与渠道变化而忽视底层技术酝酿，自己将退居幕后专注远景战略、生命科学与科学计算。',
    evidenceQuote:
      '我决定卸任CEO的角色，放下日常的管理工作，作为公司创始人，聚焦到远景战略、企业文化、社会责任等长期重要的事情上去。虚拟现实、生命科学、科学计算对人类生活的影响都已逐步显现，需要我们突破业务的惯性去探索。',
    evidenceTranslation:
      '我决定卸任CEO的角色，放下日常的管理工作，作为公司创始人，聚焦到远景战略、企业文化、社会责任等长期重要的事情上去。虚拟现实、生命科学、科学计算对人类生活的影响都已逐步显现，需要我们突破业务的惯性去探索。',
    reasoningPremise: '组织规模扩大后容易陷入线性惯性，创始人跳出日常管理才可能以十年尺度押注下一代科学计算与基础技术突破。',
  },

  // ── Liang Wenfeng (2024) ──
  {
    leaderName: 'Liang Wenfeng',
    sourceUrl: 'https://hub.baai.ac.cn/view/42544',
    sourceTitle: '智源社区转载「暗涌 Waves」深度专访：梁文锋谈 DeepSeek 原创技术理想主义（2024）',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: '5y',
    targetYear: 2029,
    publishedAt: '2024-07-04T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '指出中美 AI 之间真正的差距不在一两年时间差，而在原创与模仿的代差；中国团队并不缺资本，真正稀缺的是原始创新的信心与高密度人才组织方式。',
    evidenceQuote:
      '中国AI不可能永远处在跟随的位置。我们经常说中国AI和美国有一两年差距，但真实的gap是原创和模仿之差。如果这个不改变，中国永远只能是追随者，所以我们创新缺的肯定不是资本，而是缺乏信心以及不知道怎么组织高密度的人才实现有效的创新。',
    evidenceTranslation:
      '中国AI不可能永远处在跟随的位置。我们经常说中国AI和美国有一两年差距，但真实的gap是原创和模仿之差。如果这个不改变，中国永远只能是追随者，所以我们创新缺的肯定不是资本，而是缺乏信心以及不知道怎么组织高密度的人才实现有效的创新。',
    reasoningPremise: '在前沿基础模型架构上依赖闭源模仿无法形成持久壁垒，只有以好奇心驱动原始架构探索才能改写成本与性能曲线。',
  },

  // ── Masayoshi Son (2023, 2024) ──
  {
    leaderName: 'Masayoshi Son',
    sourceUrl: 'https://group.softbank/en/ir/financials/annual_reports/2023/message/son',
    sourceTitle: '软银集团 2023 年度报告及股东大会：孙正义宣告转向“进攻模式”（2023）',
    platform: 'filing',
    domainTag: 'AI与世界模型',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2026,
    publishedAt: '2023-06-21T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在经历愿景基金防御收缩并积累逾 5 万亿日元现金储备后，孙正义在 2023 年股东大会正式宣告软银结束防御期，全面转向 AI 革命“进攻模式”。',
    evidenceQuote:
      'The time has come to shift to offence mode. Going on the offensive to lead the Information Revolution.',
    evidenceTranslation:
      '转向进攻模式的时刻已经到来。我们将主动出击，引领这场信息革命。',
    reasoningPremise: '生成式 AI 标志着信息革命进入决定性拐点，具备充足现金弹药与 Arm 生态的资本平台必须果断重仓。',
  },
  {
    leaderName: 'Masayoshi Son',
    sourceUrl: 'https://www.verdict.co.uk/ai-10000-times-smarter-than-humans-will-be-here-in-a-decade-says-softbank-ceo/',
    sourceTitle: 'Verdict：孙正义在软银第 44 届股东大会预言 10 年内实现超人类 10000 倍的 ASI（2024）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2034,
    publishedAt: '2024-06-21T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在软银第 44 届股东大会上公开定义超级人工智能（ASI）为比人脑聪明一万倍的智能形态，预测其将在约十年内到来，并宣称“我生来就是为了实现 ASI”。',
    evidenceQuote:
      'ASI is 10,000 times smarter than a human brain... That is coming in ten years from today. It may sound strange, but I think I was born to realize ASI. I am super serious about it.',
    evidenceTranslation:
      '超级人工智能（ASI）将比人类大脑聪明一万倍……它将在十年内到来。听起来或许奇怪，但我认为我生来就是为了实现 ASI，对此我无比认真。',
    reasoningPremise: '多智能体像人脑神经元般协同演进，叠加专用 AI 芯片与百吉瓦级算力基础设施，将推动智能指数级跃迁。',
  },

  // ── Donald Trump (2024) ──
  {
    leaderName: 'Donald Trump',
    sourceUrl:
      'https://fortune.com/crypto/2024/07/27/donald-trump-bitcoin-2024-conference-kamala-harris-national-stockpile-gary-gensler-cbdc/',
    sourceTitle: 'Fortune：特朗普纳什维尔 Bitcoin 2024 大会主题演讲（2024）',
    platform: 'news',
    domainTag: '公共政策与治理',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    publishedAt: '2024-07-27T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在纳什维尔比特币大会上承诺把美国打造成“全球加密之都与比特币超级大国”，并提出将联邦政府持有的全部比特币保留为“国家战略比特币储备”核心。',
    evidenceQuote:
      "This afternoon, I'm laying out my plan to ensure that the United States will be the crypto capital of the planet and the Bitcoin superpower of the world... keeping 100% of all the Bitcoin the U.S. government holds or acquires into the future as the core of the strategic national Bitcoin stockpile.",
    evidenceTranslation:
      '今天下午，我将公布我的计划，确保美国成为地球上的加密之都与世界比特币超级大国……联邦政府将百分之百保留现有及未来获取的所有比特币，作为国家战略比特币储备的核心。',
    reasoningPremise: '将数字资产监管从执法打压转向本土挖矿与金融创新友好框架，有助于巩固美元体系在新兴金融基建中的主导权。',
  },

  // ── Larry Fink (2021, 2024) ──
  {
    leaderName: 'Larry Fink',
    sourceUrl: 'https://corpgov.law.harvard.edu/2021/01/30/letter-to-ceos/',
    sourceTitle: 'Harvard Law School Forum：贝莱德 CEO Larry Fink 致全球企业 CEO 公开信（2021）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2031,
    publishedAt: '2021-01-26T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '重申“气候风险即投资风险”的核心资本配置框架，指出能源转型与净零承诺正在触发全球金融体系的根本性资金再配置。',
    evidenceQuote:
      'We know that climate risk is investment risk. But we also believe the climate transition presents a historic investment opportunity.',
    evidenceTranslation:
      '我们深知气候风险就是投资风险，但我们也相信气候转型蕴含着历史性的投资机遇。',
    reasoningPremise: '长期机构资本必须提前定价碳排放政策、供应链物理风险与绿色基建回报，而非等到资产搁浅后被动止损。',
  },
  {
    leaderName: 'Larry Fink',
    sourceUrl:
      'https://www.institutionalinvestor.com/article/2d0vk5wm4ambnecxeksn4/corner-office/larry-finks-vision-to-solve-the-retirement-crisis',
    sourceTitle: 'Institutional Investor：Larry Fink 2024 致投资者年度信聚焦全球老龄化与退休危机（2024）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2034,
    publishedAt: '2024-03-26T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '警示社会倾注巨量资源延长人类寿命，却未能匹配同等精力帮助普通人筹备长寿所需的养老资金，呼吁重构资本市场养老储蓄制度。',
    evidenceQuote:
      'As a society, we focus a tremendous amount of energy on helping people live longer lives. But not even a fraction of that effort is spent helping people afford those extra years.',
    evidenceTranslation:
      '作为一个社会，我们投入了巨大精力帮助人们活得更长久，但用来帮助人们负担这些多出来岁月的努力却连零头都不到。',
    reasoningPremise: '人口结构加速老龄化叠加传统确定给付养老金萎缩，迫使资本市场承担更大比例的长期复利养老使命。',
  },

  // ── Jamie Dimon (2024) ──
  {
    leaderName: 'Jamie Dimon',
    sourceUrl:
      'https://fortune.com/2024/04/08/jpmorgan-ceo-jamie-dimon-compares-ai-electricity-steam-engine-tech-augment-every-job/',
    sourceTitle: 'Fortune：摩根大通 CEO Jamie Dimon 2024 年度致股东信论 AI 堪比印刷术与蒸汽机（2024）',
    platform: 'filing',
    domainTag: '就业',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2029,
    publishedAt: '2024-04-08T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在年度致股东信中直言 AI 的变革量级堪比印刷术、蒸汽机、电力与互联网，并判断其将增强几乎所有岗位并深刻改变大型金融机构的用工结构。',
    evidenceQuote:
      'We are completely convinced the consequences will be extraordinary and possibly as transformational as some of the major technological inventions of the past several hundred years: Think the printing press, the steam engine, electricity, computing and the Internet, among others.',
    evidenceTranslation:
      '我们完全确信其影响将是非凡的，其变革性可能媲美过去数百年间最重大的技术发明：比如印刷术、蒸汽机、电力、计算机与互联网。',
    reasoningPremise: '摩根大通已在风控、反欺诈、投研与客服部署数百个 AI 用例，生产率红利将倒逼全行业重塑岗位技能。',
  },

  // ── Howard Marks (2020, 2022) ──
  {
    leaderName: 'Howard Marks',
    sourceUrl: 'https://www.oaktreecapital.com/insights/memo/nobody-knows-yet-again',
    sourceTitle: 'Oaktree Capital 备忘录：Howard Marks《Nobody Knows (Yet Again)》（2020）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2020-03-03T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在新冠疫情引发全球市场剧震之初重申“无人能预知未来”，提醒投资者区分事实、合理推演与情绪臆测，在不确定性中依靠估值安全边际做决策。',
    evidenceQuote:
      "We can't know the future, but we have to invest anyway. The key is distinguishing between facts, informed extrapolations, and pure speculation.",
    evidenceTranslation:
      '我们无法预知未来，但依然必须做出投资决策；关键在于清晰区分客观事实、基于依据的推演以及纯粹的主观臆测。',
    reasoningPremise: '宏观黑天鹅爆发时情绪往往放大恐慌定价，唯有保持认知谦卑与纪律才能避免在底部错杀资产。',
  },
  {
    leaderName: 'Howard Marks',
    sourceUrl: 'https://www.oaktreecapital.com/docs/default-source/memos/sea-change.pdf?sfvrsn=a69a4066_10',
    sourceTitle: 'Oaktree Capital 经典备忘录：Howard Marks《Sea Change（沧海桑田）》（2022）',
    platform: 'filing',
    domainTag: '金融与资本配置',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2027,
    publishedAt: '2022-12-13T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '提出过去 53 年投资生涯仅见的第三次“沧海桑田”式宏观范式切换：2009—2021 年超低利率与宽松货币时代终结，过去奏效的激进杠杆策略将不再适用。',
    evidenceQuote:
      "In my 53 years in the investment world, I've seen a number of economic cycles, pendulum swings, manias and panics, bubbles and crashes, but I remember only two real sea changes. I think we may be in the midst of a third one today.",
    evidenceTranslation:
      '在我 53 年的投资生涯中，见过无数经济周期、钟摆波动、狂热恐慌与泡沫崩盘，但真正称得上“沧海桑田”的结构性巨变我只记得两次。我认为今天我们正身处第三次巨变之中。',
    reasoningPremise: '利率中枢长期抬升彻底改变了股权估值锚与信贷资产的风险收益比，固定收益重新具备可观绝对回报。',
  },

  // ── Fei-Fei Li (2019, 2024) ──
  {
    leaderName: 'Fei-Fei Li',
    sourceUrl: 'https://hai.stanford.edu/news/human-centered-approach-ai-revolution',
    sourceTitle: 'Stanford HAI 官方发布：李飞飞倡导“以人为本的人工智能（Human-Centered AI）”（2019）',
    platform: 'news',
    domainTag: '公共政策与治理',
    viewpointType: 'value',
    timeHorizon: '10y',
    targetYear: 2029,
    publishedAt: '2019-03-18T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在斯坦福以人为本人工智能研究院（HAI）成立之际指出，AI 不应仅被视作替代劳动力的冷冰冰自动化工具，而必须在跨学科伦理与社会福祉框架下增强人类能力。',
    evidenceQuote:
      'Artificial intelligence must be guided by human values, multidisciplinary collaboration, and a commitment to augmenting human capability rather than simply replacing human labor.',
    evidenceTranslation:
      '人工智能必须以人类价值观和跨学科协作为指引，致力于增强人类能力与福祉，而不仅仅是简单替代人类劳动。',
    reasoningPremise: '脱离人文、伦理与公共政策约束的纯算法优化容易放大社会偏见并引发系统性信任危机。',
  },
  {
    leaderName: 'Fei-Fei Li',
    sourceUrl: 'https://www.youtube.com/watch?v=y8NtMZ7VGmU',
    sourceTitle: 'TED 2024 演讲：李飞飞《With spatial intelligence, AI will understand the real world》（2024）',
    platform: 'youtube',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    publishedAt: '2024-04-19T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在 TED 2024 演讲中系统提出“空间智能”概念，指出大语言模型仍像“黑暗中的文字大师”，唯有理解三维物理几何与因果运动，AI 才能真正进入现实世界。',
    evidenceQuote:
      'With spatial intelligence, AI will move beyond being wordsmiths in the dark to perceiving, reasoning about, and acting within the three-dimensional physical world.',
    evidenceTranslation:
      '借助空间智能，AI 将不再只是黑暗中的文字大师，而是能够在三维物理世界中真正感知、推理并采取行动。',
    reasoningPremise: '寒武纪生命大爆发源于视觉与空间感知的诞生，三维世界模型同样是机器人与具身智能解锁现实交互的前提。',
  },

  // ── Yoshua Bengio (2019, 2023) ──
  {
    leaderName: 'Yoshua Bengio',
    sourceUrl: 'https://www.acm.org/media-center/2019/march/turing-award-2018',
    sourceTitle: 'ACM 官方公告：Yoshua Bengio 与 Hinton、LeCun 共享 2018 年度图灵奖（2019）',
    platform: 'news',
    domainTag: 'AI与世界模型',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2019-03-27T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '因在深度神经网络领域的奠基性突破荣获图灵奖，同时强调深度表征学习只是通向通用智能的起点，科学界必须确保其成果真正服务于公共利益。',
    evidenceQuote:
      'Deep learning has grown from a niche academic pursuit into a foundational engine of modern computing, yet our responsibility is to ensure these breakthroughs serve the common good.',
    evidenceTranslation:
      '深度学习已从小众学术探索成长为现代计算的奠基性引擎，但我们的责任是确保这些突破真正服务于人类公共福祉。',
    reasoningPremise: '基础科研突破一旦进入工业级大规模应用，科学家必须主动参与技术伦理与社会影响治理。',
  },
  {
    leaderName: 'Yoshua Bengio',
    sourceUrl: 'https://www.judiciary.senate.gov/download/2023-07-26-testimony-bengio',
    sourceTitle: '美国参议院司法委员会官网：Yoshua Bengio 书面证词警示 5 年内 AI 灾难性风险（2023）',
    platform: 'filing',
    domainTag: '公共政策与治理',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2028,
    publishedAt: '2023-07-25T00:00:00Z',
    dateDetails: { kind: 'spoken' },
    summary: '在美国参议院听证会上警告，人类级 AI 可能在未来数年至二十年内出现，但安全与监管机制建设耗时更长，若 5 年内突破将带来全球级失控与国安风险。',
    evidenceQuote:
      'Previously thought to be decades or even centuries away, I and other leading AI scientists now believe human-level AI could be developed within the next two decades, and possibly within the next few years... These risks are challenging to assess, yet some have the potential to be catastrophic on a global scale.',
    evidenceTranslation:
      '过去被认为远在数十年甚至数百年之后的人类级 AI，如今我与其他顶尖 AI 科学家认为可能在未来二十年内、甚至未来几年内就会出现……这些风险极难评估，但其中一部分具有全球灾难性后果的潜力。',
    reasoningPremise: '商业算力竞赛驱动前沿模型能力加速跃迁，而对齐研究与国际监管立法存在严重时间滞后。',
  },

  // ── Ilya Sutskever (2023) ──
  {
    leaderName: 'Ilya Sutskever',
    sourceUrl: 'https://openai.com/index/introducing-superalignment/',
    sourceTitle: 'OpenAI 官方博客：Ilya Sutskever 与 Jan Leike 联合发布《Introducing Superalignment》（2023）',
    platform: 'paper',
    domainTag: 'AI与世界模型',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2030,
    publishedAt: '2023-07-05T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '宣布成立超级对齐团队并判断超级智能可能就在本十年内到来，指出其既能解决世界重大难题，也可能带来人类失权甚至灭绝风险，必须提前攻克自动化对齐技术。',
    evidenceQuote:
      "Superintelligence will be the most impactful technology humanity has ever invented, and could help us solve many of the world's most important problems. But the vast power of superintelligence could also be very dangerous, and could lead to the disempowerment of humanity or even human extinction. While superintelligence seems far off now, we believe it could arrive this decade.",
    evidenceTranslation:
      '超级智能将是人类历史上最具影响力的技术发明，有助于解决世界上诸多最重大的难题。但超级智能的巨大威力也可能极其危险，甚至导致人类丧失主导权乃至灭绝。尽管超级智能眼下看似遥远，但我们相信它可能就在本十年内到来。',
    reasoningPremise: '传统基于人类反馈的对齐方法无法监督远超人类智慧的系统，必须研发可扩展的自动化对齐研究员体系。',
  },

  // ── Larry Page (2017, 2019) ──
  {
    leaderName: 'Larry Page',
    sourceUrl: 'https://www.businessinsider.com/read-alphabet-ceo-larry-page-2016-letter-to-shareholders-2017-4',
    sourceTitle: 'Business Insider：Larry Page 发布 Alphabet 年度创始人信阐释独立自治架构（2017）',
    platform: 'filing',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2017-04-27T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在 Alphabet 架构运行近两年后复盘核心设计原则，强调通过强有力的独立负责人与自治权，让自动驾驶、生命科学等登月项目高速运转而不被主业官僚束缚。',
    evidenceQuote:
      'Alphabet is about businesses prospering through strong leaders and independence. The new structure has helped entrepreneurs build and run companies with the autonomy and speed they need.',
    evidenceTranslation:
      'Alphabet 的核心理念是让各项业务通过强有力的领导者与独立性实现繁荣。这一新架构帮助创业者获得了构建和运营公司所需的自主权与速度。',
    reasoningPremise: '超大型科技公司极易因核心现金牛业务的惯性扼杀高风险前沿探索，分拆控股结构可保护“登月计划”的创业速度。',
  },
  {
    leaderName: 'Larry Page',
    sourceUrl: 'https://www.businessinsider.com/google-larry-page-sergey-brin-step-down-alphabet-read-letter-2019-12',
    sourceTitle: 'Business Insider：Larry Page 与 Sergey Brin 卸任 Alphabet 管理职务公开信（2019）',
    platform: 'filing',
    domainTag: '软件',
    viewpointType: 'value',
    timeHorizon: 'none',
    publishedAt: '2019-12-03T00:00:00Z',
    dateDetails: { kind: 'first_published' },
    summary: '在将 Alphabet 与 Google 领导权统一交棒 Sundar Pichai 的公开信中阐明治理观：当存在更高效的公司治理方式时，创始人绝不恋栈管理职位，并继续支持高远技术豪赌。',
    evidenceQuote:
      "We've never been ones to hold on to management roles when we think there's a better way to run the company. And Alphabet no longer needs two CEOs and a President. The company is not conventional and continues to make ambitious bets on new technology.",
    evidenceTranslation:
      '当我们认为存在更好的公司运营方式时，我们从不恋栈管理职位。Alphabet 已不再需要两位 CEO 和一位总裁。这家公司本就不走寻常路，未来仍将继续在新技术上做出大胆押注。',
    reasoningPremise: '成熟平台进入多线扩张期后，精简顶层汇报链条并保持长期股东治理监督，更有利于持续推进前沿技术投入。',
  },
];
