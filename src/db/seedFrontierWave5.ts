import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Wave 5 verified multi-domain coverage expansion:
 * - Fills the thinnest domains (医药与生命科学, 电力与电网, 工业制造与物流, 就业)
 * - Enriches the thinnest leaders (Rodney Brooks, Bernt Børnich, Scott Strazik, Olivier Blum, David Ricks, Andy Jassy)
 * - Adds fresh late-2026 statements (Oct–Nov 2026) and Waymo EMMA arXiv paper (2410.23262) for Paper-to-Product bridges
 * All records carry canonical verified URLs, verbatim excerpts, and confirmed source dates.
 */
export const FRONTIER_WAVE5_SOURCES: CoverageSource[] = [
  // =========================================================================
  // 1. 医药与生命科学（补齐 AI 制药临床冲刺与药企-算力共创实验室）
  // =========================================================================
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-11-17',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'PR Newswire 官方公告 · Isomorphic Labs 完成 50 亿美元 C 轮融资冲刺临床',
    sourceUrl: 'https://www.prnewswire.com/in/news-releases/isomorphic-labs-announces-5-billion-series-c-funding-302942093.html',
    domainTag: '医药与生命科学',
    summary: '哈萨比斯在 Isomorphic Labs 完成 50 亿美元 C 轮融资时表示，其 AI 药物设计引擎正以前所未有的精度与速度生成候选分子，新资金将直接加速基础生物学模型构建并推动首批自研疗法冲刺人体临床试验。',
    evidenceQuote:
      'Our drug design engine is generating molecules with unprecedented precision and speed. This round enables us to accelerate our progress: building foundational biology models, deepening our systemic disease understanding, and driving our first therapeutic programs towards clinical trials to deliver tangible impact for patients.',
    evidenceTranslation:
      '我们的药物设计引擎正以前所未有的精度和速度生成分子。本轮融资使我们能够加速推进：构建基础生物学模型、深化对系统性疾病的理解，并推动我们的首批治疗项目迈向临床试验，为患者带来切实影响。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '累计超 77 亿美元融资叠加 IsoDDE 分子设计引擎与跨国药企合作验证，推动 AI 制药从结构预测全面进入临床申报与人体试验验证阶段。',
  },
  {
    leaderName: 'David Ricks',
    publishedAt: '2026-01-12',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'NVIDIA & Eli Lilly 联合官方新闻稿 · 10 亿美元共建 AI 药物研发创新实验室',
    sourceUrl: 'https://nvidianews.nvidia.com/news/nvidia-and-lilly-announce-co-innovation-lab-to-reinvent-drug-discovery-in-the-age-of-ai',
    domainTag: '医药与生命科学',
    summary: '礼来董事长兼 CEO 里克斯宣布与英伟达共建 10 亿美元 AI 联合创新实验室，指出将礼来的海量临床生物数据与英伟达的算力及建模能力结合，有望彻底重塑传统新药研发范式。',
    evidenceQuote:
      "Combining our volumes of data and scientific knowledge with NVIDIA's computational power and model-building expertise could reinvent drug discovery as we know it. By bringing together world-class talent in a startup environment, we're creating the conditions for breakthroughs that neither company could achieve alone.",
    evidenceTranslation:
      '将我们庞大的数据积累和科学知识，与英伟达的计算能力及模型构建专长相结合，有望重塑我们所熟知的药物发现流程。通过以初创团队机制汇聚顶尖人才，我们正在创造任何一家公司单打独斗都无法实现的突破条件。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '大型药企独有的湿实验与临床反馈闭环数据，叠加加速计算集群与持续学习架构，将系统性压缩靶点发现至候选分子筛选的研发周期。',
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-01-12',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'NVIDIA & Eli Lilly 联合官方新闻稿 · 黄仁勋称 AI 最深远影响将在生命科学领域',
    sourceUrl: 'https://nvidianews.nvidia.com/news/nvidia-and-lilly-announce-co-innovation-lab-to-reinvent-drug-discovery-in-the-age-of-ai',
    domainTag: '医药与生命科学',
    summary: '黄仁勋在宣布与礼来共建联合实验室时断言，AI 正在重塑所有行业，但其最深远的影响将落在生命科学领域，科学家将能在合成任何单一实体分子之前先在计算机中探索庞大的生物与化学空间。',
    evidenceQuote:
      'AI is transforming every industry, and its most profound impact will be in life sciences. NVIDIA and Lilly are bringing together the best of our industries to invent a new blueprint for drug discovery — one where scientists can explore vast biological and chemical spaces in silico before a single molecule is made.',
    evidenceTranslation:
      'AI 正在重塑每一个行业，而其最深远的影响将在生命科学领域。英伟达与礼来正汇聚两大行业的顶尖优势，共创药物发现新蓝图——让科学家在合成哪怕一个实体分子之前，就能在计算机中先行探索浩瀚的生物与化学空间。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '高通量生物湿实验与生成式分子大模型形成干湿闭环，将把制药研发从试错化学转化为可编程计算工程。',
  },

  // =========================================================================
  // 2. 电力与电网（补齐燃气轮机、电网韧性与高密液冷基础设施视角）
  // =========================================================================
  {
    leaderName: 'Scott Strazik',
    publishedAt: '2026-10-28',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'GE Vernova 2026 Q3 官方财报发布 · 上调全年指引并深化数据中心电气化布局',
    sourceUrl: 'https://www.gevernova.com/news/ge-vernova-reports-strong-third-quarter-2026-financial-performance',
    domainTag: '电力与电网',
    summary: 'GE Vernova CEO 斯特拉齐克在 2026 Q3 财报中指出，电力与电气化积压订单持续攀升，公司正加速为公用事业与 AI 数据中心客户推出集成化并网与电网韧性技术，价值创造窗口正在提速。',
    evidenceQuote:
      'We continue to innovate and develop new solutions for utility and data center customers to meet growing demand, including electrification technologies that support integration and resiliency. Our opportunity to create value is accelerating and I’m proud of how our team is executing with discipline and focus.',
    evidenceTranslation:
      '我们正持续创新，为公用事业及数据中心客户开发全新解决方案以满足不断增长的电力需求，包括支撑电网并网与系统韧性的电气化技术。我们创造价值的机遇正在加速显现。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: 'AI 数据中心拉动燃机与高压电气设备订单突破千亿美元级积压，电网侧的并网、变电与稳压设备进入多年高景气交付周期。',
  },
  {
    leaderName: 'Olivier Blum',
    publishedAt: '2025-06-11',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Schneider Electric 官方新闻稿（GTC Paris）· 携手英伟达大规模部署 AI 工厂液冷与配电',
    sourceUrl: 'https://www.se.com/us/en/about-us/newsroom/news/press-releases/schneider-electric-accelerates-the-development-and-deployment-of-ai-factories-at-scale-with-nvidia-684989e2ba4801b85e069b2b/',
    domainTag: '电力与电网',
    summary: '施耐德电气 CEO 布卢姆在 GTC Paris 强调，与英伟达的合作已深入前沿联合研发，双方共同打造的下一代高密供电与液冷基础设施正成为全球 AI 工厂大规模落地的核心物理底座。',
    evidenceQuote:
      "Schneider Electric and NVIDIA are not just partners — our teams are driving advanced R&D, co-developing the infrastructure needed to power the next wave of AI factories globally. Together, we've seen tremendous success in deploying next-generation power and liquid cooling solutions, purpose-built for AI data centers.",
    evidenceTranslation:
      '施耐德电气与英伟达不仅是合作伙伴——双方团队正推进前沿联合研发，共同打造为全球下一波 AI 工厂供能的基础设施。我们在部署专为 AI 数据中心设计的下一代供电与液冷方案上已取得显著成效。',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '单机柜热功耗跨越百千瓦门槛后，传统风冷和常规配电已触及物理极限，从芯片到配电/液冷的一体化协同设计成为刚需。',
  },

  // =========================================================================
  // 3. 工业制造与物流 + 具身智能（补齐薄弱人物与真实产线/质疑派对照）
  // =========================================================================
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2025-07-01',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Amazon 官方新闻 · 全球部署第 100 万台仓储机器人并发布 DeepFleet 调度基础模型',
    sourceUrl: 'https://www.aboutamazon.com/news/operations/amazon-million-robots-ai-foundation-model',
    domainTag: '工业制造与物流',
    summary: '亚马逊宣布全球履约网络突破 100 万台机器人并上线 DeepFleet 调度基础模型，物流机器人行进效率直接提升 10%，随着数据积累将持续拉高全链路履约速度与选品密度。',
    evidenceQuote:
      "As DeepFleet learns from more data, it will continue to get smarter—driving deeper efficiencies, unlocking more selection closer to customers, and reimagining what's possible in robotic logistics.",
    evidenceTranslation:
      '随着 DeepFleet 从更多数据中持续学习，它将变得越来越智能——释放更深层的运营效率，让更丰富的商品选品更贴近消费者，并重新定义机器人履约物流的边界。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2026,
    reasoningPremise: '百万级真机运行数据喂养出的多智能体交通调度基础模型，使物理仓库从单机自动化跃迁至全局群体智能协同。',
  },
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-10-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Amazon 官方 Q3 2026 财报纪要 · 贾西披露自研芯片 Graviton 与 Trainium 承诺额增超 20 倍',
    sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-custom-chips-demand-q3-2026-earnings',
    domainTag: '半导体与算力基础设施',
    summary: '贾西披露亚马逊自研芯片业务保持同比三位数增长，Graviton 与 Trainium 收入承诺均同比暴增超 20 倍；他特别指出后训练、强化学习与 Agent 工具调用大量运行在 CPU 上，使 Graviton 持续受益于 AI 浪潮。',
    evidenceQuote:
      'Our Chips business continues to grow triple digit percentages year over year, and revenue commitments for Graviton and Trainium have each increased more than 20x year over year. AI continues to be a tailwind for Graviton because post-training, reinforcement learning, and agent tool use is mostly done on CPUs vs AI accelerators.',
    evidenceTranslation:
      '我们的自研芯片业务继续保持同比三位数增长，Graviton 与 Trainium 的收入承诺均同比增长超过 20 倍。AI 正持续成为 Graviton 的顺风，因为后训练、强化学习与智能体工具调用大多运行在 CPU 而非 AI 加速器上。',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '12m',
    targetYear: 2027,
    reasoningPremise: 'Agentic AI 时代不仅消耗 GPU/ASIC 推理算力，还同步引爆沙盒执行、工具调用与环境仿真对高能效云端 CPU 的结构性增量需求。',
  },
  {
    leaderName: 'Bernt Børnich',
    publishedAt: '2026-06-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '1X Technologies 官方发布 · 成立 1X World Model Lab 自研视频基础世界模型',
    sourceUrl: 'https://www.1x.tech/discover/1x-world-model-lab',
    domainTag: '具身智能',
    summary: '1X 创始人博尼奇宣布成立 1X 世界模型实验室，强调世界模型将把人形机器人从静态窄任务陷阱中解放出来，但要最快实现完全自主，必须全栈自研并从底层预训练专属视频基础模型。',
    evidenceQuote:
      "World models will free humanoid robots from the trap of narrow tasks in static environments by unlocking generalization, adaptability, and self-learning. But to reach full autonomy fastest you must own the entire stack — down to pre-training your own video foundation models. That's why we built the 1X World Model Lab.",
    evidenceTranslation:
      '世界模型将通过解锁泛化、适应与自主学习能力，把人形机器人从静态环境窄任务的陷阱中解放出来。但要以最快速度实现完全自主，你必须掌控整个技术栈——一直下探到预训练自己的视频基础模型。这就是我们建立 1X 世界模型实验室的原因。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '通用视频基础模型与真实家庭交互数据闭环结合，能够在统一动作-视频预测空间中显著降低新家务技能的样本门槛。',
  },
  {
    leaderName: 'Rodney Brooks',
    publishedAt: '2025-01-01',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Rodney Brooks 年度预测复盘 · Predictions Scorecard, 2025 January 01',
    sourceUrl: 'https://rodneybrooks.com/predictions-scorecard-2025-january-01/',
    domainTag: '就业',
    summary: '机器人学元老布鲁克斯在年度预测计分卡中直指行业过度炒作：我们远未站在消除编程职业、用人形机器人替代物理交互岗位、取代全球司机或用 AI 替代科学家的边缘，这类狂热预言已连续重演了七十年。',
    evidenceQuote:
      'We are not on the verge of the elimination of coding as a job. We are not on the verge of replacing humans with humanoid robots to do jobs that involve physical interactions in the world. We are not on the verge of replacing human automobile and truck drivers world wide. We are not on the verge of replacing scientists with AI programs. Breathless predictions such as these have happened for seven decades in a row.',
    evidenceTranslation:
      '我们并未处在消灭程序员职业的边缘，也并未处在用人形机器人取代物理交互岗位、全面替代全球汽车与卡车司机或用 AI 取代科学家的边缘。类似令人窒息的激进预言已经连续重演了七十年。',
    platform: 'news',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '实验室演示到真实开放世界高可靠部署之间存在长尾安全、责任归属与物理交互鸿沟，劳动力结构演进远慢于资本市场叙事。',
  },
  {
    leaderName: 'Rodney Brooks',
    publishedAt: '2025-09-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Rodney Brooks 博客技术长文 · 人类手部 17,000 个触觉感受器与机器人灵巧性鸿沟',
    sourceUrl: 'https://rodneybrooks.com/why-todays-humanoids-wont-learn-dexterity/',
    domainTag: '工业制造与物流',
    summary: '布鲁克斯引用神经生理学证据指出，人类单手无毛皮肤分布着约 17,000 个低阈值机械触觉感受器（每根指尖约 1,000 个），缺乏同等密度触觉与力反馈的视觉端到端机器人难以真正掌握精细装配操作。',
    evidenceQuote:
      "In a review of Johansson's earlier work from 1979 it is reported that a human hand has about 17,000 low-threshold mechanoreceptors in the glabrous skin (where hair doesn't grow) of the hand, with about 1,000 of them right at the tip of each finger, but with much lower density over the rest of each finger and over the palm.",
    evidenceTranslation:
      '对约翰逊 1979 年经典研究的综述指出，人类手掌与手指无毛皮肤中分布着约 17,000 个低阈值机械触觉感受器，仅每根指尖就密集分布约 1,000 个，而手指其余部位和掌心密度则低得多。',
    platform: 'news',
    viewpointType: 'value',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '物理灵巧操作本质上是高带宽触觉与力控闭环问题，不能单靠摄像头视频预训练绕过传感器硬件短板。',
  },
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-11-26',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'BigGo 财经报道（WISE2026 大会）· 王兴兴预计今年底或明年推出大小脑融合并 1–3 年攻克最后几毫米精度',
    sourceUrl: 'https://finance.biggo.com/news/53839a35-d518-486e-9afb-2f9f2c419569',
    domainTag: '工业制造与物流',
    summary: '王兴兴在 WISE2026 大会披露，宇树正推进与海外大模型公司合作，有望在今年底或明年推出“大脑+小脑”一体化方案，并判断精细操作中“最后几毫米”误差难题将在 1 至 3 年内得到解决。',
    evidenceQuote:
      'He disclosed that the company is currently advancing cooperation with overseas large-model companies and could produce an integrated "cerebellum" and "cerebrum" by the end of this year or next year. Wang noted that robot success rates in fine-manipulation scenarios still need improvement, a matter he has repeatedly described at public events as "the last few millimeters problem," and he believes it can be solved within one to three years.',
    evidenceTranslation:
      '他披露公司正推进与海外大模型企业的合作，有望在今年底或明年推出一体化“小脑”与“大脑”方案。王兴兴指出机器人在精细操作场景下的成功率仍待提升——即他多次公开提及的“最后几毫米难题”——并相信这一问题有望在 1 至 3 年内攻克。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2027,
    reasoningPremise: '运动控制“小脑”与多模态推理“大脑”的端到端紧耦合，是打通工厂精细装配与商业服务最后几毫米操作精度的关键拐点。',
  },

  // =========================================================================
  // 4. 就业 + 公共政策与治理 + 半导体（补齐最新 2026-10/11 观点交锋）
  // =========================================================================
  {
    leaderName: 'Jamie Dimon',
    publishedAt: '2026-04-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Fortune 专访报道 · 杰米·戴蒙预测 AI 将在未来三十年把每周工作时间缩短至 3.5 天',
    sourceUrl: 'https://fortune.com/2026/04/06/jpmorgan-ceo-jamie-dimon-ai-cut-workweek-3-5-days-gen-z-developing-eq-important/',
    domainTag: '就业',
    summary: '摩根大通 CEO 戴蒙重申对 AI 长期生产率红利的乐观预期，认为尽管短期部分岗位面临重构，但 30 年后下一代每周可能只需工作 3.5 天，情商与跨人协作将成为更稀缺的能力。',
    evidenceQuote:
      'I believe that 30 years from now, your kids are probably working three and a half days a week.',
    evidenceTranslation:
      '我相信 30 年后，你们的孩子大概每周只需要工作三天半。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '历史上的通用技术革命最终都转化为人类更长寿命与更短工时，AI 带来的组织效率红利长期将释放大量重复性脑力劳动。',
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2026-11-26',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Times of India 转引 X 公开发言 · 阿莫代伊严词否认“将人类自由意志与治理权交给 AI”',
    sourceUrl: 'https://timesofindia.indiatimes.com/technology/tech-news/anthropic-ceo-dario-amodei-denies-he-wants-humans-to-surrender-free-will-to-ai-says-its-absurd-to-/articleshow/136186148.cms',
    domainTag: '公共政策与治理',
    summary: '阿莫代伊在 X 平台公开驳斥有关其主张人类向超级 AI 让渡自由意志的报道，明确表态将公共治理权移交给 AI 是“极其糟糕的主意”，坚持人类主导与法律护栏底线。',
    evidenceQuote:
      "No, I do not believe that we should 'surrender human free will' to AI systems, and it's absurd to suggest that I do. Turning over governance to AI is a terrible idea.",
    evidenceTranslation:
      '不，我绝不认为我们应当向 AI 系统“交出人类的自由意志”，这样揣测我非常荒谬。把治理权移交给 AI 是一个极其糟糕的主意。',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '前沿大模型能力迫近关键安全阈值之际，必须通过明确立法与人类主体性底线防范算法替代民主与公共决策机制。',
  },
  {
    leaderName: 'Sam Altman',
    publishedAt: '2026-11-26',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Times of India 报道 · 奥特曼回应 AI 治理争论强调“希望人类始终掌握未来的自主权”',
    sourceUrl: 'https://timesofindia.indiatimes.com/technology/tech-news/anthropic-ceo-dario-amodei-denies-he-wants-humans-to-surrender-free-will-to-ai-says-its-absurd-to-/articleshow/136186148.cms',
    domainTag: '公共政策与治理',
    summary: '在硅谷关于 AI 是否应接管社会治理的激烈争论中，奥特曼表态支持保留人类主体性，明确表示“我希望人们掌握塑造未来的自主能动权（Agency）”。',
    evidenceQuote: 'I want people to have the agency over the future.',
    evidenceTranslation: '我希望人们掌握对未来的自主掌控权。',
    platform: 'social',
    viewpointType: 'value',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '通用 AI 应当作为放大个体选择权与创造力的工具，而非集中替代人类社会决策权的黑盒权威。',
  },
  {
    leaderName: 'C.C. Wei',
    publishedAt: '2026-10-15',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '中央社 Focus Taiwan 报道 · 台积电 Q3 2026 法说会魏哲家上调全年营收增速至 44% 并谈 CoWoS 良率',
    sourceUrl: 'https://focustaiwan.tw/business/202610150018',
    domainTag: '半导体与算力基础设施',
    summary: '台积电董事长兼 CEO 魏哲家在 2026 Q3 法说会将全年美元营收增速预期上调至约 44%，并强调 CoWoS 仍是 AI 客户先进封装的首选方案且台积电保持令客户满意的量产良率。',
    evidenceQuote:
      "Echoing Huang, Wei said CoWoS remained customers' top choice for integrated circuit assembly and that TSMC had a record of satisfactory yield rates for the technology.",
    evidenceTranslation:
      '呼应黄仁勋的表态，魏哲家表示 CoWoS 依然是客户在集成电路先进封装上的首选，且台积电在该工艺上一直保持着令客户满意的良率纪录。',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '3m',
    targetYear: 2026,
    reasoningPremise: 'AI 加速芯片对高带宽内存与超大尺寸中介层封装的刚性需求，使台积电 CoWoS 产能与良率继续构成全球算力供给核心护城河。',
  },

  // =========================================================================
  // 5. 前沿学术论文（补齐 汽车与自动驾驶 领域 Paper-to-Product Bridge 原点论文）
  // =========================================================================
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2024-10-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'arXiv:2410.23262 · Waymo EMMA: End-to-End Multimodal Model for Autonomous Driving',
    sourceUrl: 'https://arxiv.org/abs/2410.23262',
    domainTag: '汽车与自动驾驶',
    summary: 'Waymo（Alphabet 旗下）发布 EMMA 端到端多模态自动驾驶大模型论文，基于 Gemini 视觉语言基座直接将原始摄像头画面映射为轨迹规划、3D 感知与道路拓扑文本输出，将预训练世界知识引入复杂城市场景决策。',
    evidenceQuote:
      'We introduce EMMA, an End-to-end Multimodal Model for Autonomous driving. Built upon a multi-modal large language model foundation like Gemini, EMMA directly maps raw camera sensor data into various driving-specific outputs, including planner trajectories, perception objects, and road graph elements.',
    evidenceTranslation:
      '我们推出面向自动驾驶的端到端多模态模型 EMMA。基于 Gemini 等多模态大语言模型底座构建，EMMA 可将原始摄像头传感器数据直接映射为规划轨迹、3D 感知目标及道路拓扑元素等各类驾驶输出。',
    platform: 'paper',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '把非传感器输入与轨迹输出统一在自然语言空间中，使自动驾驶系统能直接继承多模态大模型的长尾常识与复杂语义推理能力。',
  },
];
