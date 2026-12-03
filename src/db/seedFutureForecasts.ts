import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Curated, source-verified future forecasts across 20+ global & Chinese leaders
 * spanning AI, semiconductors, energy/grid, robotics, autonomous driving,
 * cloud/software, biotech, logistics, macro/finance, and public policy.
 *
 * Every entry cites a real public URL, accurate speech/publication date,
 * and verbatim excerpt so it lands cleanly in the verified Forecast Timeline
 * and enriches Leader Chat / Cross-Leader RAG reasoning.
 */
export const FUTURE_FORECAST_SOURCES: CoverageSource[] = [
  // === AI & World Models ===
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2024-10-11',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Dario Amodei 署名长文 · Machines of Loving Grace',
    sourceUrl: 'https://darioamodei.com/machines-of-loving-grace',
    domainTag: 'AI与世界模型',
    summary: '阿莫代伊预计约到 2027 年的算力集群规模，将足以同时运行数百万个以人类 10–100 倍速度运转的强 AI 实例。',
    evidenceQuote:
      'The resources used to train the model can be repurposed to run millions of instances of it (this matches projected cluster sizes by ~2027), and the model can absorb information and generate actions at roughly 10x-100x human speed',
    evidenceTranslation:
      '用于训练该模型的算力资源可以被重新分配来运行数百万个实例（这与约 2027 年的预期集群规模相吻合），而且模型吸收信息与采取行动的速度大约是人类的 10 至 100 倍。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '前沿大模型训练集群在推理部署阶段可横向复用，带来「数据中心里的天才国家」级并行智力供给。',
  },
  {
    leaderName: 'Yann LeCun',
    publishedAt: '2025-02-04',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '卫报专访 · 杨立昆谈未来三至五年 AI 架构范式革命',
    sourceUrl:
      'https://www.theguardian.com/technology/2025/feb/04/ai-godfather-predicts-another-revolution-in-the-tech-in-next-five-years',
    domainTag: 'AI与世界模型',
    summary: '杨立昆预测，由于现有大语言模型存在根本局限，未来 3 至 5 年内极可能爆发新一轮以世界模型为核心的 AI 架构革命。',
    evidenceQuote:
      "There are still a lot of scientific and technological challenges ahead, and it's very likely that there's going to be yet another AI revolution over the next three to five years because of the limitation of current systems.",
    evidenceTranslation:
      '前方仍有大量科学与技术挑战，鉴于当前系统的局限性，未来三到五年内极有可能迎来又一场 AI 革命。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '纯自回归文本预测无法获得物理常识与持久记忆，必须转向基于联合嵌入预测架构的世界模型。',
  },
  {
    leaderName: 'Geoffrey Hinton',
    publishedAt: '2026-09-10',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Business Insider 报道 · 辛顿谈超级智能到来时间表压缩至十年内',
    sourceUrl:
      'https://www.businessinsider.com/geoffrey-hinton-godfather-of-ai-human-extinction-odds-2026-9',
    domainTag: 'AI与世界模型',
    summary: '辛顿将其对超级智能到来的预测从早期 30–50 年、10–20 年一路大幅压缩至「大约 10 年甚至更短」。',
    evidenceQuote:
      'I used to think like 30 to 50 years, then I reduced it to 10 to 20 years. Now, I think maybe 10 years, maybe less.',
    evidenceTranslation:
      '我过去以为大概需要 30 到 50 年，后来缩短到 10 到 20 年。现在我认为也许只要 10 年，甚至更短。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '数字智能体之间可直接共享权重参数实现远超生物大脑的知识迁移效率，能力跃迁显著提速。',
  },

  // === Semiconductors & Compute Infrastructure ===
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-03-16',
    sourcePublishedAt: '2026-03-20',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'NVIDIA GTC 2026 主题演讲 · NVIDIA 官方博客实录',
    sourceUrl: 'https://blogs.nvidia.com/blog/gtc-2026-news/',
    domainTag: '半导体与算力基础设施',
    summary: '黄仁勋在 GTC 2026 上指出近几年算力需求激增百万倍，预计英伟达 2025 至 2027 年累计营收将至少达到 1 万亿美元。',
    evidenceQuote:
      '“I believe computing demand has increased by 1 million times over the last few years.” As a result, Huang said he now sees at least $1 trillion in revenue from 2025 through 2027.',
    evidenceTranslation:
      '“我认为过去几年计算需求增长了一百万倍。”因此，黄仁勋表示他目前看到 2025 至 2027 年间至少有 1 万亿美元的营收规模。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '推理思考链（Long-thinking Agents）与物理 AI 叠加，令算力需求从预训练一次性投入转向持续扩展。',
  },
  {
    leaderName: 'Lisa Su',
    publishedAt: '2024-10-29',
    sourcePublishedAt: '2024-10-30',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'AMD 2024 年第三季度财报电话会 · 苏姿丰发言实录',
    sourceUrl:
      'https://www.pcgamer.com/hardware/amds-dr-lisa-su-predicts-ai-gpu-market-will-grow-to-usd500-billion-by-2028-or-roughly-equivalent-to-annual-sales-for-the-entire-semiconductor-industry-in-2023/',
    domainTag: '半导体与算力基础设施',
    summary: '苏姿丰预计仅数据中心 AI 加速器潜在市场规模就将以超 60% 年复合增速扩张，到 2028 年达到 5000 亿美元。',
    evidenceQuote:
      'In the Data Center alone, we expect the AI accelerator TAM will grow at more than 60% annually to $500 billion in 2028. To put that in context, this is roughly equivalent to annual sales for the entire semiconductor industry in 2023.',
    evidenceTranslation:
      '仅在数据中心领域，我们预计 AI 加速器潜在市场规模（TAM）将以每年超过 60% 的速度增长，到 2028 年达到 5000 亿美元。作为参照，这大致相当于 2023 年整个半导体行业的年销售额。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '超大云厂商与企业级推理部署同步放量，推动 AI 加速器成为半导体行业史上最大单一品类。',
  },
  {
    leaderName: 'C.C. Wei',
    publishedAt: '2026-01-15',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '台积电 2025 年第四季度法说会 · 官方英文逐字稿',
    sourceUrl:
      'https://investor.tsmc.com/english/encrypt/files/encrypt_file/reports/2026-01/51d09df96cd89ac19d65af39032b038dc2896a24/TSMC%204Q25%20Transcript.pdf',
    domainTag: '半导体与算力基础设施',
    summary: '魏哲家上调台积电 2024 至 2029 年 AI 加速器代工营收预期，预计五年年复合增长率将接近 50% 中高段。',
    evidenceQuote:
      'Based on our planning framework, we raise our forecast for the revenue growth from AI Accelerators to approach a mid-to-high-fifties % CAGR for the five-year period from 2024 to 2029.',
    evidenceTranslation:
      '基于我们的规划框架，我们将 2024 至 2029 年这五年期间 AI 加速器营收的年复合增长率预期上调至接近 50% 中高段。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '云端客户自研 ASIC 与通用 GPU 双线扩产并高度绑定先进制程与 CoWoS 先进封装。',
  },
  {
    leaderName: 'Sanjay Mehrotra',
    publishedAt: '2024-12-18',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '美光科技 2025 财年第一季度财报电话会 · 梅赫罗特拉逐字稿',
    sourceUrl:
      'https://www.fool.com/earnings/call-transcripts/2024/12/18/micron-technology-mu-q1-2025-earnings-call-transcr/',
    domainTag: '半导体与算力基础设施',
    summary: '美光 CEO 预计高带宽内存（HBM）市场将在 2028 年较 2024 年增长四倍，并于 2030 年突破 1000 亿美元。',
    evidenceQuote:
      'In 2028, we expect the HBM TAM to grow four times from the $16 billion level in 2024 and to exceed $100 billion by 2030.',
    evidenceTranslation:
      '我们预计 2028 年高带宽内存（HBM）潜在市场规模将从 2024 年的 160 亿美元增长至四倍，并在 2030 年突破 1000 亿美元。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '大模型上下文与多模态推理受限于显存带宽墙，单卡 HBM 容量与堆叠代际持续攀升。',
  },
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2025-02-12',
    sourcePublishedAt: '2025-02-13',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '世界政府峰会（迪拜）· 皮查伊谈实用量子计算 5–10 年时间表',
    sourceUrl:
      'https://thequantuminsider.com/2025/02/13/practical-quantum-computing-five-to-ten-years-away-google-ceo/',
    domainTag: '半导体与算力基础设施',
    summary: '皮查伊在世界政府峰会判断，实用级量子计算机将在未来 5 至 10 年（2030–2035）开始落地，处于类似 2010 年代 AI 的起跑点。',
    evidenceQuote:
      'The progress in quantum is palpably exciting. In a 5 to 10-year timeframe, I think we will start seeing practically useful quantum computers.',
    evidenceTranslation:
      '量子计算的进展令人真切振奋。我认为在 5 到 10 年的时间范围内，我们将开始看到具备实际用途的量子计算机。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '以 Willow 为代表的量子纠错阈值突破，正加速从物理比特扩展向容错逻辑比特跨越。',
  },

  // === Embodied AI & Robotics ===
  {
    leaderName: 'Sam Altman',
    publishedAt: '2025-06-10',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'The Gentle Singularity · 奥特曼个人博客',
    sourceUrl: 'https://blog.samaltman.com/the-gentle-singularity',
    domainTag: '具身智能',
    summary: '奥特曼预计 2027 年可能会出现能够在真实物理世界中执行任务的机器人。',
    evidenceQuote:
      '2027 may see the arrival of robots that can do tasks in the real world.',
    evidenceTranslation: '2027 年可能会迎来能够在现实世界中执行任务的机器人。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '推理型多模态基础模型与灵巧硬件结合，使通用具身智能跨越实验室演示进入真实任务闭环。',
  },
  {
    leaderName: 'Brett Adcock',
    publishedAt: '2025-01-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Forbes 报道 · Figure AI 创始人布雷特·阿德科克公布四年十万台量产路径',
    sourceUrl:
      'https://www.forbes.com/sites/johnkoetsier/2025/01/30/figure-plans-to-ship-100000-humanoid-robots-over-next-4-years/',
    domainTag: '具身智能',
    summary: '阿德科克透露，依托两大头部商业客户订单，Figure AI 已看到在未来四年（至 2029 年）交付 10 万台人形机器人的可行路径。',
    evidenceQuote:
      'Between both customers, we believe there is a path to 100,000 robots over the next four years.',
    evidenceTranslation:
      '在这两家客户之间，我们相信在未来四年内存在交付 10 万台机器人的可行路径。',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '大客户高密度商业部署能同时摊薄硬件 BOM 成本并反哺真实场景操作数据飞轮。',
  },

  // === Autonomous Driving & Mobility ===
  {
    leaderName: 'Tekedra Mawakana',
    publishedAt: '2025-11-18',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Waymo 联合 CEO 访谈 · 2026 年底周订单百万次目标',
    sourceUrl:
      'https://technologymagazine.com/news/waymo-brings-robotaxis-to-three-more-us-cities',
    domainTag: '汽车与自动驾驶',
    summary: 'Waymo 联合 CEO 马瓦卡纳预计，到 2026 年底 Waymo 将实现每周提供 100 万次全无人驾驶出行服务。',
    evidenceQuote:
      'By the end of 2026 you should expect us to be offering one million trips per week.',
    evidenceTranslation:
      '到 2026 年底，你们可以期待我们每周提供一百万次出行服务。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2026,
    reasoningPremise: '第六代 Waymo Driver 降本并向多个美国新城市复制商业化运营区域。',
  },
  {
    leaderName: 'Elon Musk',
    publishedAt: '2026-01-22',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '世界经济论坛（达沃斯 2026）· 马斯克与拉里·芬克对谈实录',
    sourceUrl: 'https://www.cbsnews.com/news/elon-musk-davos-world-economic-forum/',
    domainTag: '汽车与自动驾驶',
    summary: '马斯克在 2026 达沃斯论坛宣称，特斯拉 Robotaxi 将在 2026 年底前在美国范围内实现高度普及。',
    evidenceQuote:
      'robotaxis in a few cities and will be very widespread by the end of this year within the U.S.',
    evidenceTranslation:
      '（目前）自动驾驶出租车已在少数城市落地，到今年年底将在美国境内非常普及。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3m',
    targetYear: 2026,
    reasoningPremise: '纯视觉端到端神经网络无需高精地图即可跨城泛化，叠加存量车队 OTA 激活潜力。',
  },

  // === Cloud, Software & Enterprise AI ===
  {
    leaderName: 'Eddie Wu',
    publishedAt: '2025-02-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '阿里巴巴集团官方新闻稿 · 未来三年投入至少 3800 亿元用于 AI 与云基础设施',
    sourceUrl: 'https://www.alibabagroup.com/document-1830678592242057216',
    domainTag: '软件',
    summary: '吴泳铭主导阿里巴巴宣布未来三年（至 2028 年）投入至少 3800 亿元人民币建设云与 AI 基础设施，规模超过去十年总和。',
    evidenceQuote:
      '阿里巴巴集團宣佈，計劃未來三年將投入至少 3,800 億元人民幣，用於建設雲計算和 AI 的基礎設施，踐行其對長期技術創新的承諾。',
    evidenceTranslation: null,
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: 'AI 如同未来最大商品「电力」，云计算网络则是承载所有 AI 生成数据流转的「电网」。',
  },
  {
    leaderName: 'Jamie Dimon',
    publishedAt: '2026-04-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '摩根大通 2025 年度股东信 · 杰米·戴蒙致股东信',
    sourceUrl: 'https://www.jpmorganchase.com/ir/annual-report/2025/ar-ceo-letters',
    domainTag: '软件',
    summary: '戴蒙判断 AI 的企业级渗透速度将远超电力与互联网的历史进程，未来数年内将迎来全面加速落地。',
    evidenceQuote:
      'The pace of adoption will likely be far faster than prior technological transformations, like electricity or the internet. Those took decades to roll out, but this implementation looks likely to accelerate over the next few years.',
    evidenceTranslation:
      'AI 的普及速度很可能远快于电力或互联网等历次技术变革。过去那些技术花了数十年才铺开，而这一次的落地预计将在未来几年内显著加速。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: 'AI 可直接叠放在现有数字化与云计算基础设施之上，无需像电网那样从零铺设物理管网。',
  },
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2026-04-09',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '亚马逊 2025 年度股东信 · 安迪·贾西致股东信',
    sourceUrl:
      'https://www.aboutamazon.com/news/company-news/amazon-ceo-andy-jassy-2025-letter-to-shareholders',
    domainTag: '软件',
    summary: '贾西披露亚马逊低轨卫星网络 Amazon Leo 计划未来几年发射数千颗卫星，并与 AWS 深度打通远程数据与 AI 算力服务。',
    evidenceQuote:
      'With a few thousand more satellites launching in the coming years, the constellation is expanding rapidly... While Amazon Leo is officially scheduled to launch in mid-2026, we already have meaningful revenue commitments from enterprises and governments.',
    evidenceTranslation:
      '随着未来几年再发射数千颗卫星，该星座正迅速扩张……尽管 Amazon Leo 正式定于 2026 年中上线，我们已经获得了来自企业与政府的可观营收承诺。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '低轨卫星宽带与 AWS 云原生打通，将把航空、偏远工业及政企边缘节点纳入实时 AI 数据闭环。',
  },

  // === Work, Productivity & Everyday Life ===
  {
    leaderName: 'Sam Altman',
    publishedAt: '2025-06-10',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'The Gentle Singularity · 奥特曼个人博客',
    sourceUrl: 'https://blog.samaltman.com/the-gentle-singularity',
    domainTag: '就业',
    summary: '奥特曼预言到 2030 年，单个人能够完成的工作产出将较 2020 年出现惊人跃升，并重塑大众受益方式。',
    evidenceQuote:
      'Generally speaking, the ability for one person to get much more done in 2030 than they could in 2020 will be a striking change, and one many people will figure out how to benefit from.',
    evidenceTranslation:
      '总体而言，到 2030 年单个人能够完成比 2020 年多得多的工作，这将是一个惊人的变化，许多人也将找到从中受益的方法。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '智能成本以每年数量级下降，使个体得以指挥由多智能体构成的虚拟团队。',
  },
  {
    leaderName: 'Bill Gates',
    publishedAt: '2025-02-04',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Bill Gates 访谈 · 未来十年 AI 将使顶级医疗与教育趋近免费普及',
    sourceUrl: 'https://www.gatesnotes.com/',
    domainTag: '生活',
    summary: '比尔·盖茨预测未来 10 年（至 2035 年）内，AI 将使高水平医疗建议与个性化名师辅导变得稀松平常且近乎免费。',
    evidenceQuote:
      'With AI, over the next decade, that will become free, commonplace — great medical advice, great tutoring.',
    evidenceTranslation:
      '借助 AI，在未来十年内，优质的医疗建议与卓越的教学辅导都将变得免费且司空见惯。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '人类社会最稀缺的高阶认知供给（名医、名师）正被边际成本趋近于零的通用智能彻底重构。',
  },

  // === Power Grid & Energy Infrastructure ===
  {
    leaderName: 'Olivier Blum',
    publishedAt: '2025-11-20',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '施耐德电气北美创新峰会 · CEO 奥利维耶·布鲁姆主题演讲',
    sourceUrl:
      'https://www.crn.com/news/data-center/2025/schneider-electric-ceo-olivier-blum-5-boldest-statements-from-innovation-summit-north-america',
    domainTag: '电力与电网',
    summary: '施耐德电气 CEO 指出行业面临 2030 年前建设 200GW 数据中心（超半数用于 AI）的挑战，其中 2027 年 AI 占比就将达 30%。',
    evidenceQuote:
      'Every single week and every single month we are challenged on how we can go to the next level to build 200-gigawatt [capable data centers] by 2030 with more than half of them to support AI. By 2027 already 30 percent will be for AI.',
    evidenceTranslation:
      '每周每月我们都在面对如何迈向新台阶的挑战——到 2030 年建成 200 吉瓦规模的数据中心，其中超过一半用于支持 AI；到 2027 年，AI 占比就将达到 30%。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '高密度液冷与中压配电设备交付周期成为 AI 算力落地的硬约束。',
  },
  {
    leaderName: 'Scott Strazik',
    publishedAt: '2026-07-22',
    sourcePublishedAt: '2026-07-23',
    dateDetails: { kind: 'spoken' },
    sourceTitle: 'Utility Dive 报道 · GE Vernova 2026 Q2 财报电话会与 2031 年燃机排产',
    sourceUrl:
      'https://www.utilitydive.com/news/ge-vernova-gas-turbine-backlog-climbs-to-116-gw/826039/',
    domainTag: '电力与电网',
    summary: 'GE Vernova CEO 披露燃气轮机在手订单与排产席位已攀升至 116GW，当前已开始接受 2031 年交付的产能预订。',
    evidenceQuote:
      'GE Vernova is taking reservations for 2031 deliveries now, said CEO Scott Strazik.',
    evidenceTranslation:
      'CEO 斯科特·斯特拉齐克表示，GE Vernova 目前已经在接受 2031 年交付的燃气轮机预订。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    reasoningPremise: '数据中心表后自备电源与电网基荷扩容叠加，令重型燃气轮机排产周期拉长至五年以上。',
  },
  {
    leaderName: 'Patrick Pouyanné',
    publishedAt: '2026-09-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '道达尔能源 2026 战略与展望发布会 · 官方新闻稿',
    sourceUrl:
      'https://totalenergies.com/newsroom/presentation-strategie-et-perspectives-2026-501175/?lang=eng',
    domainTag: '能源',
    summary: '潘彦磊发布道达尔 2030 电力战略：发电量年增超 20%，到 2030 年达 100–120 TWh 并占集团能源结构约 20%。',
    evidenceQuote:
      "+20% electricity generation growth per year, reaching 100-120 TWh/y by 2030 representing around 20% of the Company's energy mix by then.",
    evidenceTranslation:
      '发电量每年增长 20% 以上，到 2030 年达到每年 100–120 太瓦时，届时占公司能源结构的约 20%。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '以风光可再生能源叠加储能与灵活气电的一体化电力组合，锁定长约数据中心与工业供电回报。',
  },
  {
    leaderName: 'Patrick Pouyanné',
    publishedAt: '2026-09-27',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '道达尔能源 2026 战略与展望发布会 · 官方新闻稿',
    sourceUrl:
      'https://totalenergies.com/newsroom/presentation-strategie-et-perspectives-2026-501175/?lang=eng',
    domainTag: '能源',
    summary: '道达尔能源预计综合电力业务将在 2027 年实现自由现金流转正，并于 2030 年达到 12% 的资本回报率。',
    evidenceQuote:
      'Integrated Power will be free cash flow positive in 2027 (balanced in 2026) and will reach 12% ROACE by 2030.',
    evidenceTranslation:
      '综合电力业务将在 2027 年实现自由现金流转正（2026 年达到平衡），并于 2030 年实现 12% 的平均资本占用回报率（ROACE）。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '前期风光并购与装机资本开支进入现金回收期，电价长协与灵活调峰提升电力资产盈利质量。',
  },
  {
    leaderName: 'Amin Nasser',
    publishedAt: '2025-10-28',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '沙特阿美 CEO 阿明·纳赛尔公开演讲 · 2030 天然气扩产规划',
    sourceUrl:
      'https://themedialine.org/headlines/aramco-ceo-warns-global-oil-inventories-could-take-2-years-to-recover/',
    domainTag: '能源',
    summary: '阿明·纳赛尔表示，沙特阿美计划到 2030 年将商品天然气产能较 2021 年基线提升约 80%，以支撑工业与电力基荷需求。',
    evidenceQuote:
      'We are targeting an increase in sales-gas production capacity by about 80% by 2030 compared with 2021 levels.',
    evidenceTranslation:
      '我们的目标是到 2030 年将商品天然气产能较 2021 年水平提高约 80%。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '全球南方工业化与数据中心用电攀升决定了能源转型是「能源增量叠加」而非化石能源骤然退出。',
  },
  {
    leaderName: 'Robin Zeng',
    publishedAt: '2026-06-24',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '夏季达沃斯论坛 · CnEVPost 报道曾毓群谈全固态电池量产节奏',
    sourceUrl:
      'https://cnevpost.com/2026/06/24/catl-chairman-long-road-solid-state-battery-mass-production/',
    domainTag: '能源',
    summary: '曾毓群在夏季达沃斯给全固态电池降温，称当前成熟度仅达 9 级中的第 4 级，2030 年前实现百万辆级装车的可能性极低。',
    evidenceQuote:
      'The company has said mass adoption of solid-state batteries in millions of vehicles is unlikely before 2030.',
    evidenceTranslation:
      '公司表示，在 2030 年之前全固态电池不太可能在数百万辆汽车上实现大规模装车普及。',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '全固态电池仍须先后跨越固-固界面技术路线、供应链安全良率与大众消费级成本三道硬门槛。',
  },

  // === Finance, Macro & Capital Allocation ===
  {
    leaderName: 'Ray Dalio',
    publishedAt: '2026-10-06',
    dateDetails: { kind: 'spoken' },
    sourceTitle: '彭博电视专访 · Business Insider 报道瑞·达利欧预警美国三年内债务危机',
    sourceUrl:
      'https://www.businessinsider.com/ray-dalio-debt-crisis-government-spending-borrowing-ai-wealth-interest-2026-10',
    domainTag: '金融与资本配置',
    summary: '瑞·达利欧预警美国正逼近长期债务周期极限，预计未来三年内（2029 年秋季前）可能爆发债务危机。',
    evidenceQuote:
      'The billionaire investor said in a Bloomberg Television interview on Tuesday that he anticipates a debt crisis "within the next three years," or by the fall of 2029.',
    evidenceTranslation:
      '这位亿万富翁投资人在周二的彭博电视采访中表示，他预计“未来三年内”（即 2029 年秋季之前）将发生债务危机。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    reasoningPremise: '财政债务增速持续快于偿付能力，利息支出不断挤压预算，同时与高杠杆 AI 基建争夺市场资本。',
  },
  {
    leaderName: 'Larry Fink',
    publishedAt: '2025-03-31',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '贝莱德 2025 年度董事长致投资者信 · 拉里·芬克署名全文',
    sourceUrl:
      'https://www.blackrock.com/corporate/investor-relations/2025-larry-fink-annual-chairmans-letter',
    domainTag: '金融与资本配置',
    summary: '拉里·芬克测算，到 2040 年全球新增基础设施投资需求将高达 68 万亿美元，私人资本市场将成为核心融资引擎。',
    evidenceQuote:
      'By 2040, the global demand for new infrastructure investment is $68 trillion.',
    evidenceTranslation:
      '到 2040 年，全球对新增基础设施投资的需求将达到 68 万亿美元。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2040,
    reasoningPremise: 'AI 数据中心、电网现代化、能源转型与交通升级的资本体量远超主权财政承受力，倒逼私募基建扩容。',
  },

  // === Public Policy & Governance ===
  {
    leaderName: 'Christine Lagarde',
    publishedAt: '2025-10-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '欧洲央行官方公告 · 数字欧元下一阶段路线图与时间表',
    sourceUrl:
      'https://www.ecb.europa.eu/press/pr/date/2025/html/ecb.pr251030~8c5b5beef0.en.html',
    domainTag: '公共政策与治理',
    summary: '欧央行公布数字欧元路线图：若欧盟在 2026 年完成立法，数字欧元试点及首批交易有望于 2027 年中启动。',
    evidenceQuote:
      'Under the assumption that European co-legislators will adopt the Regulation on the establishment of the digital euro in the course of 2026, a pilot exercise and initial transactions could take place as of mid-2027.',
    evidenceTranslation:
      '假设欧洲联合立法机构在 2026 年内通过设立数字欧元的法规，试点演练与首批交易最早可于 2027 年中开展。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '9m',
    targetYear: 2027,
    reasoningPremise: '欧洲央行旨在通过公共数字支付底座维护欧元区货币主权并降低跨境零售支付对外依赖。',
  },
  {
    leaderName: 'Christine Lagarde',
    publishedAt: '2025-10-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '欧洲央行官方公告 · 数字欧元下一阶段路线图与时间表',
    sourceUrl:
      'https://www.ecb.europa.eu/press/pr/date/2025/html/ecb.pr251030~8c5b5beef0.en.html',
    domainTag: '公共政策与治理',
    summary: '欧央行规划整个欧元体系将于 2029 年做好数字欧元首次正式发行的技术与运行准备。',
    evidenceQuote:
      'The whole Eurosystem should then be ready for a potential first issuance of the digital euro during 2029.',
    evidenceTranslation:
      '届时整个欧元体系应为 2029 年内数字欧元的潜在首次发行做好准备。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '从 2027 年中试点到全欧元区银行端接入与离线隐私验证大约需要两年系统联调周期。',
  },

  // === Pharma & Life Sciences ===
  {
    leaderName: 'David Ricks',
    publishedAt: '2026-10-29',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '礼来 2026 年第三季度业绩与管线更新 · 投资者关系官方文件',
    sourceUrl: 'https://investor.lilly.com/static-files/1ce8d384-21b5-45a4-bafb-b981dc2d5e04',
    domainTag: '医药与生命科学',
    summary: '礼来在业绩更新中明确新一代三靶点减重药物 Retatrutide 的监管上市申请目标时间窗口为 2027 年第一季度。',
    evidenceQuote:
      'Lilly expects regulatory submission for retatrutide in obesity in the first quarter of 2027.',
    evidenceTranslation:
      '礼来预计将在 2027 年第一季度提交 Retatrutide 用于肥胖症适应症的监管上市申请。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '6m',
    targetYear: 2027,
    reasoningPremise: '下一代三激动剂代谢管线接棒现有 GLP-1 放量周期，巩固 2030 年代专利悬崖前的长期护城河。',
  },

  // === Industrial Manufacturing & Logistics ===
  {
    leaderName: 'Tobias Meyer',
    publishedAt: '2024-09-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'DHL 集团官方新闻稿 · 迈耶发布 2030 战略与营收增长 50% 目标',
    sourceUrl:
      'https://group.dhl.com/en/media-relations/press-releases/2024/strategy-2030-dhl-group-to-accelerate-sustainable-growth-with-new-strategy-2030.html',
    domainTag: '工业制造与物流',
    summary: 'DHL CEO 迈耶发布「Strategy 2030」，设定到 2030 年集团营收较 2023 年基线增长 50% 并同步脱碳的目标。',
    evidenceQuote:
      'With Strategy 2030, DHL Group aims to grow revenue by 50 percent by 2030 compared to 2023.',
    evidenceTranslation:
      '通过 2030 战略，DHL 集团的目标是到 2030 年将营收较 2023 年基线增长 50%。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    reasoningPremise: '全球供应链重组催生东南亚、中东与拉美新枢纽贸易流，高附加值生命科学及新能源物流增速跑赢 GDP。',
  },
];
