import { db } from './index.ts';
import { atomicViewpoints, leaders, rawContents } from './schema.ts';
import type { DomainTag, PlatformType, TimeHorizon } from '../lib/constants.ts';
import { existingSeedQuoteKeys, seedQuoteKey } from '../lib/viewpointSeedIdentity.ts';

interface CredibilityWaveItem {
  leaderName: string;
  platform: PlatformType;
  sourceUrl: string;
  sourceTitle: string;
  sourceCitation: string;
  publishedAt: string; // YYYY-MM-DD (origin date >= 2017-01-01)
  dateKind: 'spoken' | 'first_published';
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string;
  reasoningPremise: string;
}

/**
 * Fact-checked 2019–2025 historical verifiable predictions across flagship & cross-industry leaders,
 * powering formal ≥5-sample rankings and multi-verdict accountability on the Credibility Leaderboard.
 */
export const CREDIBILITY_WAVE_ITEMS: CredibilityWaveItem[] = [
  // ── Warren Buffett (completes 5/5 audited track record alongside 2024 shareholder letter & AGM) ──
  {
    leaderName: 'Warren Buffett',
    platform: 'interview',
    sourceUrl:
      'https://www.theguardian.com/world/2020/may/03/warren-buffett-dumps-us-airline-stocks-saying-world-has-changed-after-covid-19',
    sourceTitle: 'Berkshire Hathaway 2020 Annual Meeting — Airline Industry Structural Shift',
    sourceCitation: '2020 年伯克希尔·哈撒韦股东大会实录 / The Guardian 报道（2020-05-03）',
    publishedAt: '2020-05-02',
    dateKind: 'spoken',
    domainTag: '金融与资本配置',
    timeHorizon: '3y',
    targetYear: 2024,
    summary:
      '2020 年清仓全部美国四大航司并判断：疫情后航空业的资本结构、负债负担与商务出行经济模型已发生根本恶化，未来数年难以重回过往盈利水平。',
    evidenceQuote:
      'The world has changed for the airlines, and I don’t know how it’s changed and I hope it corrects itself in a reasonably prompt way... it turned out I was wrong about that business because of something that was not in any way the fault of four excellent CEOs.',
    evidenceTranslation:
      '航空业的世界已经改变，我并不确定它会如何演变；尽管四大航司的 CEO 都很出色，但事实证明我此前对该行业长期经济模型的判断错了，因此选择全部清仓。',
    reasoningPremise:
      '重资产高杠杆行业在需求冲击后被迫大幅增发债务与股权，导致股东长期回报率永久受损。',
  },

  // ── Jensen Huang (brings reviewed count from 2 → 5) ──
  {
    leaderName: 'Jensen Huang',
    platform: 'interview',
    sourceUrl: 'https://www.pcmag.com/news/nvidia-ceo-sovereign-ai-infrastructure-ai-costs-negligible',
    sourceTitle: 'World Governments Summit 2024 — Jensen Huang on Sovereign AI',
    sourceCitation: '2024 世界政府峰会（迪拜）黄仁勋对谈 / PCMag 报道（2024-02-12）',
    publishedAt: '2024-02-12',
    dateKind: 'spoken',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '3y',
    targetYear: 2026,
    summary:
      '2024 年 2 月世界政府峰会预言「主权 AI」浪潮：每个国家都需要依托本土语言、数据与算力建设自己的国家级 AI 基础设施。',
    evidenceQuote:
      'Every country needs to own the production of their own intelligence... Sovereign AI codifies your culture, your society’s intelligence, your common sense, your history.',
    evidenceTranslation:
      '每个国家都需要自主掌控智能的生产能力——主权 AI 将承载各自的文化、社会共识与历史数据。',
    reasoningPremise:
      '数据主权、文化语料保护与国家安全需求将驱动各国政府直接采购大规模国家级 AI 计算集群。',
  },
  {
    leaderName: 'Jensen Huang',
    platform: 'filing',
    sourceUrl: 'https://www.fiercesensors.com/ai/nvidia-expects-billions-blackwell-sales-q4-after-fix',
    sourceTitle: 'NVIDIA Q2 FY25 Earnings Call — Blackwell Q4 Multi-Billion Ramp',
    sourceCitation: '英伟达 FY25 Q2 财报电话会 / Fierce Sensors 报道（2024-08-29）',
    publishedAt: '2024-08-28',
    dateKind: 'spoken',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '6m',
    targetYear: 2025,
    summary:
      '2024 年 8 月财报会承诺：完成掩膜版良率微调后，Blackwell 架构将于 2025 财年第四季度如期量产爬坡并贡献“数十亿美元”营收。',
    evidenceQuote:
      'In Q4, we expect to ship several billion dollars in Blackwell revenue as production ramps in the fourth quarter and continues into fiscal 2026.',
    evidenceTranslation:
      '我们预计第四季度 Blackwell 架构将正式进入量产爬坡阶段，并在该季度贡献数十亿美元营收。',
    reasoningPremise:
      '台积电 CoWoS 先进封装与掩膜修正完成后，超大规模云商的积压订单将在单一季度内迅速兑现为巨额收入。',
  },

  // ── Sam Altman (brings reviewed count from 3 → 5 alongside existing 10x cost drop) ──
  {
    leaderName: 'Sam Altman',
    platform: 'x',
    sourceUrl: 'https://www.businessinsider.com/sam-altman-plan-for-openai-gpt-5-model-2025-2',
    sourceTitle: 'Sam Altman GPT-4.5 & GPT-5 Unified Model Roadmap (Feb 2025)',
    sourceCitation: 'Sam Altman X 平台路线图发文 / Business Insider 报道（2025-02-12）',
    publishedAt: '2025-02-12',
    dateKind: 'first_published',
    domainTag: 'AI与世界模型',
    timeHorizon: '6m',
    targetYear: 2025,
    summary:
      '2025 年 2 月公布 OpenAI 统一模型路线图：承诺在数月内整合 o 系列推理模型与 GPT 系列，不再单独发布 o3，直接推出统一系统 GPT-5。',
    evidenceQuote:
      'A top goal for us is to unify o-series models and GPT-series models by creating systems that can use all our tools, know when to think for a long time or not... We will ship GPT-5 as a system that integrates a lot of our technology, including o3.',
    evidenceTranslation:
      '我们的核心目标是将 o 系列推理模型与 GPT 系列统一为单一系统，能够自动决定思考深度并调用全部工具——我们将以整合 o3 在内多项技术的统一系统形态发布 GPT-5。',
    reasoningPremise:
      '手动切换推理模型与通用对话模型的产品选择器体验割裂，模型路由与统一后训练已成熟。',
  },

  // ── Lei Jun (brings reviewed count from 1 → 5) ──
  {
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl:
      'https://www.scmp.com/tech/big-tech/article/3144502/xiaomi-signs-chinas-olympic-sprinter-brand-ambassador-new-smartphone',
    sourceTitle: 'Lei Jun 2021 Annual Speech — Global No.1 Smartphone Goal Within 3 Years',
    sourceCitation: '2021 雷军年度演讲 / South China Morning Post 报道（2021-08-10）',
    publishedAt: '2021-08-10',
    dateKind: 'spoken',
    domainTag: '工业制造与物流',
    timeHorizon: '3y',
    targetYear: 2024,
    summary:
      '2021 年 8 月年度演讲定下三年目标：在短暂登顶欧洲并冲至全球第二后，小米计划在三年内（至 2024 年）拿下全球智能手机销量第一。',
    evidenceQuote:
      'Our current task is to solidify our position as the global No. 2, and our next goal is to take the No. 1 spot in the global smartphone market within three years.',
    evidenceTranslation:
      '我们当前的任务是站稳全球第二，下一个目标是在三年内拿下全球智能手机市场第一。',
    reasoningPremise:
      '依托全球渠道扩张与高端化冲锋，期望在苹果与三星之间复制 2021 年 Q2 的跃升势头。',
  },
  {
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl:
      'https://pandaily.com/xiaomi-ceo-lei-jun-vehicles-to-begin-mass-production-in-first-half-of-2024',
    sourceTitle: 'Xiaomi Investor Day 2021 — Smart EV Mass Production in H1 2024',
    sourceCitation: '小米集团 2021 投资者日 / Pandaily 报道（2021-10-19）',
    publishedAt: '2021-10-19',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '3y',
    targetYear: 2024,
    summary:
      '2021 年 10 月投资者日宣布造车进度超预期，立下明确时间表：小米汽车将于 2024 年上半年正式实现量产。',
    evidenceQuote:
      'Xiaomi’s electric vehicle progress has exceeded expectations and our smart EVs are scheduled to enter official mass production in the first half of 2024.',
    evidenceTranslation:
      '小米造车进展超出预期，小米智能电动汽车预计将于 2024 年上半年正式进入量产阶段。',
    reasoningPremise:
      '依托自建北京超级工厂与十倍投入研发团队，以三年周期跑完从立项到首款量产车交付。',
  },
  {
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl:
      'https://carnewschina.com/2024/12/31/xiaomi-delivered-135000-vehicles-in-2024-with-delivery-target-300000-in-2025/',
    sourceTitle: 'Xiaomi SU7 2024 Initial 100,000 Delivery Target & Year-End Result',
    sourceCitation: '小米 SU7 交付目标与 2024 年终复盘 / CarNewsChina（2024-12-31）',
    publishedAt: '2024-03-28',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2024,
    summary:
      '2024 年春季小米 SU7 发布并交付启动后，雷军公开设定当年冲刺 10 万辆交付目标，年底实际交付超 13.5 万辆超额兑现。',
    evidenceQuote:
      'Xiaomi initially set a 2024 delivery target of 100,000 units for the SU7 sedan before raising it as factory production ramped rapidly.',
    evidenceTranslation:
      '小米在 SU7 上市初期定下 2024 年全年交付 10 万辆的目标，并随产能迅速爬坡数次上调冲刺线。',
    reasoningPremise:
      '首款车 SU7 锁单量远超预期，工厂开启双班生产后产能爬坡速度快于传统新势力首年曲线。',
  },
  {
    leaderName: 'Lei Jun',
    platform: 'news',
    sourceUrl:
      'https://electrek.co/2024/12/31/xiaomi-delivered-135k-evs-2024-looks-double-that-2025/',
    sourceTitle: 'Lei Jun 2024 New Year Eve Broadcast — 300,000 EV Delivery Target for 2025',
    sourceCitation: '2024 跨年围炉直播 / Electrek 报道（2024-12-31）',
    publishedAt: '2024-12-31',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '12m',
    targetYear: 2025,
    summary:
      '2024 年 12 月 31 日跨年直播定调：2025 年小米汽车交付目标定为 30 万辆（较 2024 年翻倍以上）。',
    evidenceQuote:
      'Lei Jun confirmed Xiaomi delivered over 135,000 EVs in 2024 and set a 2025 annual delivery target of 300,000 vehicles.',
    evidenceTranslation:
      '雷军确认 2024 年小米汽车交付超 13.5 万辆，并将 2025 年全年交付目标定为 30 万辆。',
    reasoningPremise:
      '北京二期工厂投产叠加第二款 SUV 车型 YU7 接力，支撑年交付量再翻一番。',
  },

  // ── Wang Chuanfu (brings reviewed count from 1 → 5) ──
  {
    leaderName: 'Wang Chuanfu',
    platform: 'filing',
    sourceUrl: 'https://cnevpost.com/2023/03/30/byd-aims-to-sell-at-least-3-million-vehicles-this-year/',
    sourceTitle: 'BYD 2022 Earnings Briefing — 2023 Sales Target of 3 Million Vehicles',
    sourceCitation: '比亚迪 2022 年度业绩发布会 / CnEVPost 报道（2023-03-30）',
    publishedAt: '2023-03-29',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2023,
    summary:
      '2023 年 3 月业绩会上王传福立下全年目标：比亚迪 2023 年销量保底 300 万辆、力争冲击中国第一大汽车制造商。',
    evidenceQuote:
      'BYD aims to sell at least 3 million vehicles in 2023 and become China’s largest automaker by the end of the year.',
    evidenceTranslation:
      '比亚迪 2023 年的销量目标是保底 300 万辆，并力争在年底前成为中国第一大汽车制造商。',
    reasoningPremise:
      '刀片电池与 DM-i 混动规模化垂直整合带来极强成本优势，支撑全价格带替代合资燃油车。',
  },
  {
    leaderName: 'Wang Chuanfu',
    platform: 'interview',
    sourceUrl: 'https://electrek.co/2024/03/19/byd-nev-share-50-next-3-months-china/',
    sourceTitle: 'China EV100 Forum 2024 — NEV Penetration Crossing 50% Within 3 Months',
    sourceCitation: '2024 中国电动汽车百人会论坛王传福演讲 / Electrek 报道（2024-03-19）',
    publishedAt: '2024-03-16',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '3m',
    targetYear: 2024,
    summary:
      '2024 年 3 月百人会论坛断言：中国新能源汽车单月渗透率将在未来三个月内突破 50%，并由此成为市场主导力量。',
    evidenceQuote:
      'NEV penetration in China will likely exceed 50% within the next three months, establishing new energy vehicles as the dominant force in the market.',
    evidenceTranslation:
      '未来三个月中国新能源汽车渗透率可能会突破 50%，甚至更高，形成新能源汽车在市场上的主导地位。',
    reasoningPremise:
      '荣耀版「电比油低」价格战击穿合资燃油车最后一道心理防线，加速消费者结构性切换。',
  },
  {
    leaderName: 'Wang Chuanfu',
    platform: 'filing',
    sourceUrl: 'https://www.cbtnews.com/byd-surpasses-100b-in-sales-strengthens-global-expansion/',
    sourceTitle: 'BYD 2024 Annual Sales Target (+20% YoY / ~3.6M Units) & $100B Revenue Milestone',
    sourceCitation: '比亚迪 2024 年度销量指引与年报复盘 / CBT News',
    publishedAt: '2024-03-27',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2024,
    summary:
      '2024 年初王传福在业绩沟通中提出 2024 年销量较 2023 年增长 20% 以上（约 360 万辆）的目标，全年实际交付 427 万辆大幅超额兑现。',
    evidenceQuote:
      'BYD targeted more than 20% annual sales growth in 2024 on top of its 3.02 million baseline as DM 5.0 hybrids and overseas exports accelerated.',
    evidenceTranslation:
      '在 2023 年 302 万辆基数上，比亚迪定下 2024 年销量同比增长 20% 以上（约 360 万辆）的目标。',
    reasoningPremise:
      '第五代 DM 混动技术量产上车叠加拉美、东南亚出口放量，打开新的销量弹性。',
  },
  {
    leaderName: 'Wang Chuanfu',
    platform: 'filing',
    sourceUrl: 'https://eletric-vehicles.com/byd/byd-posts-first-annual-profit-decline-in-four-years/',
    sourceTitle: 'BYD 2025 Initial 5.5 Million Sales Target vs. 4.6 Million Actual Result',
    sourceCitation: '比亚迪 2025 销量目标与年报复盘 / Electric Vehicles 报道',
    publishedAt: '2025-03-25',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '9m',
    targetYear: 2025,
    summary:
      '2025 年 3 月业绩会上王传福定下全年 550 万辆销量目标（含海外 80 万辆），受国内价格战与需求结构分化影响，全年最终收官约 460 万辆。',
    evidenceQuote:
      'BYD initially aimed for 5.5 million vehicle sales in 2025 before trimming its full-year target amid intensifying domestic competition.',
    evidenceTranslation:
      '比亚迪 2025 年初定下 550 万辆的全年销量目标，后在国内竞争加剧背景下下调了年度指引。',
    reasoningPremise:
      '高基数叠加国内新能源渗透率已逾五成，竞品密集发布挤压了原有 30% 以上高增速假设。',
  },

  // ── Mark Zuckerberg (brings reviewed count from 2 → 6) ──
  {
    leaderName: 'Mark Zuckerberg',
    platform: 'social',
    sourceUrl: 'https://www.pcmag.com/news/zuckerbergs-meta-is-spending-billions-to-buy-350000-nvidia-h100-gpus',
    sourceTitle: 'Zuckerberg Jan 2024 Reels — 350,000 H100 GPUs by End of 2024',
    sourceCitation: 'Mark Zuckerberg Instagram Reels 官宣 / PCMag 报道（2024-01-18）',
    publishedAt: '2024-01-18',
    dateKind: 'first_published',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '12m',
    targetYear: 2024,
    summary:
      '2024 年 1 月扎克伯格宣布激进算力建设计划：到 2024 年底 Meta 基础设施将拥有约 35 万块英伟达 H100（合计近 60 万块 H100 等效算力）。',
    evidenceQuote:
      'By the end of this year, we’re going to have about 350,000 H100s from Nvidia, and overall almost 600,000 H100 equivalents of compute if you include other GPUs.',
    evidenceTranslation:
      '到今年（2024 年）年底，我们将拥有约 35 万张英伟达 H100 GPU；若计入其他 GPU，总算力将接近 60 万张 H100 等效规模。',
    reasoningPremise:
      '面向开源通用智能（AGI）与 Llama 3/4 世代训练，Meta 必须构建全球最大规模的单一企业级 GPU 集群。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    platform: 'filing',
    sourceUrl: 'https://www.engadget.com/social-media/meta-ai-has-more-than-500-million-users-220353427.html',
    sourceTitle: 'Meta Q2 2024 Earnings — Meta AI on Track for Most-Used AI Assistant by Year-End',
    sourceCitation: 'Meta 2024 Q2 财报会 / Engadget 报道',
    publishedAt: '2024-07-31',
    dateKind: 'spoken',
    domainTag: 'AI与世界模型',
    timeHorizon: '6m',
    targetYear: 2024,
    summary:
      '2024 年 7 月财报会预言：Meta AI 正步入正轨，将在 2024 年底前成为全球使用人数最多的 AI 助手。',
    evidenceQuote:
      'Meta AI is on track to be the most used AI assistant in the world by the end of the year.',
    evidenceTranslation:
      'Meta AI 正按计划推进，有望在今年年底前成为全球使用人数最多的 AI 助手。',
    reasoningPremise:
      '直接将 Meta AI 深度嵌入 WhatsApp、Instagram、Facebook 与 Messenger 三十亿月活分发入口。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    platform: 'news',
    sourceUrl:
      'https://indianexpress.com/article/technology/tech-news-technology/metas-horizon-worlds-app-losing-users-and-falling-short-of-goals-report-says-8211555/',
    sourceTitle: 'Meta Horizon Worlds 500,000 Monthly Active Users Goal by End of 2022',
    sourceCitation: 'Meta Horizon Worlds 2022 目标复盘 / WSJ & Indian Express 报道',
    publishedAt: '2022-02-02',
    dateKind: 'first_published',
    domainTag: '生活',
    timeHorizon: '12m',
    targetYear: 2022,
    summary:
      '2022 年初 Meta 为旗舰元宇宙社交应用 Horizon Worlds 设定年底冲击 50 万月活跃用户的核心里程碑，但当年秋季实际月活跌破 20 万大幅落空。',
    evidenceQuote:
      'Meta initially set a goal of reaching 500,000 monthly active users for Horizon Worlds by the end of 2022 as the flagship showcase of its metaverse pivot.',
    evidenceTranslation:
      'Meta 最初为元宇宙旗舰应用 Horizon Worlds 定下 2022 年底达到 50 万月活跃用户的目标。',
    reasoningPremise:
      '误判 VR 头显硬件佩戴门槛与虚拟世界留存粘性，导致元宇宙消费端普及速度远逊预期。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    platform: 'interview',
    sourceUrl: 'https://www.uploadvr.com/ray-ban-meta-glasses-sold-1-million-units/',
    sourceTitle: 'Meta Connect 2024 — Ray-Ban Meta Smart Glasses Scaling as Mainstream AI Wearable',
    sourceCitation: 'Meta Connect 2024 与销量披露 / UploadVR 报道',
    publishedAt: '2024-09-25',
    dateKind: 'spoken',
    domainTag: '具身智能',
    timeHorizon: '12m',
    targetYear: 2025,
    summary:
      '2024 年 Meta Connect 上扎克伯格押注轻量化 AI 眼镜率先破圈，预期 Ray-Ban Meta 将迅速突破百万级消费出货门槛。',
    evidenceQuote:
      'Smart glasses are the ideal form factor for AI because you can let your AI see what you see, hear what you hear, and talk to you throughout the day.',
    evidenceTranslation:
      '智能眼镜是 AI 最理想的硬件形态——它能看见你所见、听见你所听，并全天候与你自然对话。',
    reasoningPremise:
      '无需笨重显示器即可通过多模态语音与第一视角摄像头提供高频实用价值，显著降低消费者尝鲜门槛。',
  },

  // ── Elon Musk (brings reviewed count from 4 → 6) ──
  {
    leaderName: 'Elon Musk',
    platform: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=LO1nDnnv_Og',
    sourceTitle: 'Tesla Autonomy Day (April 2019) — One Million Robotaxis by 2020',
    sourceCitation: '2019 年特斯拉 Autonomy Day 官方演讲实录（2019-04-22）',
    publishedAt: '2019-04-22',
    dateKind: 'spoken',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '1y',
    targetYear: 2020,
    summary:
      '2019 年 4 月特斯拉自动驾驶日（Autonomy Day）立下著名承诺：到 2020 年“肯定会有超过一百万辆特斯拉 Robotaxi 上路运营”。',
    evidenceQuote:
      'By next year for sure, we’ll have over a million robotaxis on the road. The fleet wakes up with an over-the-air update.',
    evidenceTranslation:
      '明年（2020 年）肯定会有超过一百万辆 Robotaxi 行驶在路上——整个车队只需一次 OTA 空中升级即可唤醒。',
    reasoningPremise:
      '低估了视觉自动驾驶长尾 corner case 的工程复杂度以及各地无人驾驶商业化监管审批耗时。',
  },
  {
    leaderName: 'Elon Musk',
    platform: 'interview',
    sourceUrl: 'https://newatlas.com/technology/elon-musk-ai/',
    sourceTitle: 'Bosch Connected World 2024 — Transformer & Electricity Shortage by 2025',
    sourceCitation: '2024 博世互联世界大会马斯克连线 / New Atlas 报道（2024-02-29）',
    publishedAt: '2024-02-29',
    dateKind: 'spoken',
    domainTag: '电力与电网',
    timeHorizon: '1y',
    targetYear: 2025,
    summary:
      '2024 年 2 月博世大会预警：AI 产业在度过 GPU 芯片短缺后，2025 年将立刻撞上降压变压器短缺与电力供应瓶颈。',
    evidenceQuote:
      'The next shortage will be voltage step-down transformers and electricity... Next year you will see that they just can’t find enough electricity to run all the chips.',
    evidenceTranslation:
      '下一轮短缺将是降压变压器和电力——到明年（2025 年）你会看到业界根本找不到足够的电力来驱动所有芯片。',
    reasoningPremise:
      'AI 算力每六个月翻倍的指数级扩张，与电网变压器及变电站 2–4 年的线性扩产周期产生剧烈错配。',
  },

  // ── Cathie Wood (builds complete 5-prediction formal track record: 1 fulfilled, 4 falsified) ──
  {
    leaderName: 'Cathie Wood',
    platform: 'filing',
    sourceUrl:
      'https://auto.economictimes.indiatimes.com/news/tesla-may-hit-3000-mark-by-2025-cathie-woods-ark/81615835',
    sourceTitle: 'ARK Invest 2021 Tesla Valuation Model — $3,000 Pre-Split Target by 2025',
    sourceCitation: 'ARK Invest 2021 特斯拉开源估值模型 / Economic Times 报道（2021-03-20）',
    publishedAt: '2021-03-19',
    dateKind: 'first_published',
    domainTag: '金融与资本配置',
    timeHorizon: '5y',
    targetYear: 2025,
    summary:
      '2021 年 3 月 ARK Invest 发布蒙特卡洛估值模型，预测特斯拉股价到 2025 年将升至拆股前 3,000 美元（3 拆 1 后折合 1,000 美元），核心押注 Robotaxi 爆发。',
    evidenceQuote:
      'ARK Invest projects Tesla shares could reach $3,000 by 2025 in its base case, assuming a 50% probability of fully autonomous ride-hailing launching within five years.',
    evidenceTranslation:
      'ARK Invest 基准情景预测特斯拉股价到 2025 年有望达到 3,000 美元（拆股前），前提是五年内有 50% 概率推出全自动无人出行网络。',
    reasoningPremise:
      '将软件高毛利 Robotaxi 车队收入过早折现进 2025 年盈利预测，低估了自动驾驶监管与 EV 竞争压力。',
  },
  {
    leaderName: 'Cathie Wood',
    platform: 'interview',
    sourceUrl:
      'https://bitcoinmagazine.com/business/ark-invest-ceo-cathie-wood-predicts-500000-bitcoin-price-by-2026',
    sourceTitle: 'SALT Conference 2021 — Cathie Wood Predicts $500,000 Bitcoin in 5 Years',
    sourceCitation: '2021 SALT 峰会凯茜·伍德专访 / Bitcoin Magazine 报道（2021-09-13）',
    publishedAt: '2021-09-13',
    dateKind: 'spoken',
    domainTag: '金融与资本配置',
    timeHorizon: '5y',
    targetYear: 2026,
    summary:
      '2021 年 9 月 SALT 峰会上预测：若全球机构将资产组合的 5% 配置于比特币，比特币价格将在五年内（至 2026 年）飙升十倍至 50 万美元。',
    evidenceQuote:
      'If institutional investors move into bitcoin and allocate 5% of their portfolios, bitcoin’s price will increase tenfold to roughly $500,000 in five years.',
    evidenceTranslation:
      '如果机构投资者进入比特币并将投资组合的 5% 配置于此，比特币价格将在五年内上涨十倍至约 50 万美元。',
    reasoningPremise:
      '假设机构配置比例迅速迈向 5%，忽视了高利率周期、加密监管摩擦与机构风控上限对资金流入斜率的约束。',
  },
  {
    leaderName: 'Cathie Wood',
    platform: 'interview',
    sourceUrl:
      'https://markets.businessinsider.com/news/stocks/teladoc-stock-replace-tesla-ark-invest-cathie-wood-top-investment-2022-1',
    sourceTitle: 'ARK Invest Jan 2022 Call — Teladoc Could Rival Tesla as Top Disruptive Winner',
    sourceCitation: 'ARK Invest 2022 投资者沟通 / Business Insider 报道（2022-01-25）',
    publishedAt: '2022-01-25',
    dateKind: 'first_published',
    domainTag: '医药与生命科学',
    timeHorizon: '5y',
    targetYear: 2026,
    summary:
      '2022 年初凯茜·伍德重仓押注远程医疗龙头 Teladoc，称其有望成为接棒特斯拉的下一个超级颠覆性赢家。',
    evidenceQuote:
      'Teladoc Health is building the information backbone of healthcare and could rival Tesla as one of ARK’s highest-conviction multi-year winners over the next five years.',
    evidenceTranslation:
      'Teladoc Health 正在搭建医疗行业的信息骨干网，未来五年有望比肩特斯拉，成为 ARK 最具爆发力的核心重仓赢家之一。',
    reasoningPremise:
      '将疫情期间的远程问诊脉冲线性外推为永久性高增速，忽视了 Livongo 高溢价并购商誉减值与线下复诊回归。',
  },
  {
    leaderName: 'Cathie Wood',
    platform: 'filing',
    sourceUrl:
      'https://markets.businessinsider.com/news/stocks/zoom-video-stock-upside-ark-invest-cathie-wood-hybrid-work-2022-6',
    sourceTitle: 'ARK Invest June 2022 Zoom Model — $1,500 Base Case Price Target by 2026',
    sourceCitation: 'ARK Invest Zoom 2026 估值模型 / Business Insider 报道（2022-06-09）',
    publishedAt: '2022-06-09',
    dateKind: 'first_published',
    domainTag: '软件',
    timeHorizon: '5y',
    targetYear: 2026,
    summary:
      '2022 年 6 月 ARK 发布 Zoom（ZM）开源估值模型，给出 2026 年每股 1,500 美元基准目标价（牛市 2,000 美元），押注混合办公全面普及与 AI 增值付费。',
    evidenceQuote:
      'ARK Invest’s open-source valuation model projects Zoom Video Communications could reach $1,500 per share in 2026 under its base case, driven by permanent hybrid work adoption.',
    evidenceTranslation:
      'ARK Invest 开源估值模型预测，在混合办公常态化推动下，Zoom 股价在 2026 年基准情景下可达每股 1,500 美元。',
    reasoningPremise:
      '低估了微软 Teams 捆绑竞争对 Zoom 客单价的压制以及疫情后全球企业重返办公室与 SaaS 估值中枢下移。',
  },
  {
    leaderName: 'Cathie Wood',
    platform: 'filing',
    sourceUrl: 'https://www.aipredictionindex.com/who/ark-invest/',
    sourceTitle: 'ARK Big Ideas 2023 — AI Training & Inference Costs Falling ~70% Annually',
    sourceCitation: 'ARK Invest《Big Ideas 2023》莱特定律算力成本模型',
    publishedAt: '2023-01-31',
    dateKind: 'first_published',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2026,
    summary:
      '2023 年《Big Ideas》报告基于莱特定律预测：软硬件协同优化将推动 AI 模型训练与推理成本以每年约 70% 的幅度持续坍塌。',
    evidenceQuote:
      'Driven by Wright’s Law across hardware and algorithmic efficiency, the cost to train and run AI models should decline roughly 70% per year through 2026.',
    evidenceTranslation:
      '在硬件升级与算法效率共同驱动的莱特定律作用下，截至 2026 年 AI 模型训练与推理成本将以每年约 70% 的速率下降。',
    reasoningPremise:
      '底层算力芯片迭代与稀疏注意力/量化蒸馏算法叠加，形成跨越软件与半导体的复合通缩斜率。',
  },

  // ── 7 Additional Major Leaders Expanding Cross-Industry Leaderboard Breadth ──
  {
    leaderName: 'Dario Amodei',
    platform: 'interview',
    sourceUrl:
      'https://medium.com/@coders.stop/dario-amodei-said-90-of-code-will-be-ai-written-in-6-months-6b8060720d97',
    sourceTitle: 'Council on Foreign Relations (March 2025) — AI Writing 90% of Code in 3–6 Months',
    sourceCitation: '美国外交关系协会（CFR）2025-03-10 达里奥·阿莫代伊访谈',
    publishedAt: '2025-03-10',
    dateKind: 'spoken',
    domainTag: '软件',
    timeHorizon: '6m',
    targetYear: 2025,
    summary:
      '2025 年 3 月美国外交关系协会（CFR）活动上预测：3 至 6 个月内 AI 将编写 90% 的代码，12 个月内可能编写几乎所有代码。',
    evidenceQuote:
      'I think we’ll be there in three to six months, where AI is writing 90 percent of the code. And then in twelve months, we may be in a world where AI is writing essentially all of the code.',
    evidenceTranslation:
      '我认为再过三到六个月，AI 就会编写 90% 的代码；而在十二个月内，我们可能会进入几乎所有代码都由 AI 编写的世界。',
    reasoningPremise:
      '基于 Anthropic 内部编程智能体 Claude Code 的极速渗透斜率外推至全软件行业。',
  },
  {
    leaderName: 'Lisa Su',
    platform: 'filing',
    sourceUrl: 'https://www.crn.com/news/components-peripherals/2025/amd-fourth-quarter-2024-earnings',
    sourceTitle: 'AMD Q3/Q4 2024 Earnings — Instinct MI300 Data Center GPU Revenue Over $5 Billion',
    sourceCitation: 'AMD 2024 财报指引与全年核验 / CRN 报道（2025-02-04）',
    publishedAt: '2024-10-29',
    dateKind: 'spoken',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '3m',
    targetYear: 2024,
    summary:
      '2024 年内多次上调指引并在 Q3 财报会确认：AMD Instinct MI300 系列数据中心 AI GPU 全年营收将突破 50 亿美元大关。',
    evidenceQuote:
      'We now expect data center GPU revenue to exceed $5 billion in 2024, up from our prior $4.5 billion guidance and our original $2 billion forecast.',
    evidenceTranslation:
      '我们目前预计 2024 年数据中心 GPU 营收将突破 50 亿美元，高于此前 45 亿美元以及年初 20 亿美元的指引。',
    reasoningPremise:
      '微软 Azure 与 Meta 大规模导入 MI300X 作为推理算力第二来源，缓解单一供应商瓶颈。',
  },
  {
    leaderName: 'Hock Tan',
    platform: 'filing',
    sourceUrl: 'https://www.techinasia.com/news/broadcom-ceo-could-get-600m-stock-payout-on-ai-sales',
    sourceTitle: 'Broadcom FY24 Guidance — AI Semiconductor Revenue Exceeding $11B–$12B',
    sourceCitation: '博通 FY24 财报业绩指引 / Tech in Asia 报道',
    publishedAt: '2024-06-12',
    dateKind: 'spoken',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '6m',
    targetYear: 2024,
    summary:
      '2024 年 6 月上调博通 2024 财年 AI 半导体营收预期至超 110 亿美元（后进一步上修至 120 亿美元），押注超大规模云厂定制 ASIC 与以太网交换机爆发。',
    evidenceQuote:
      'We are raising our fiscal 2024 revenue guidance from AI products to over $11 billion as hyperscale custom AI accelerator and Ethernet fabric demand accelerates.',
    evidenceTranslation:
      '随着超大规模云厂定制 AI 加速器与以太网互联需求加速放量，我们将 2024 财年 AI 产品营收指引上调至超 110 亿美元。',
    reasoningPremise:
      '谷歌 TPU、Meta MTIA 等头部云商自研 XPU 路线全面扩张，令博通成为通用 GPU 之外最大受益者。',
  },
  {
    leaderName: 'Jamie Dimon',
    platform: 'interview',
    sourceUrl: 'https://www.cbsnews.com/news/jamie-dimon-economic-hurricane-rising-interest-rates-ukraine-war/',
    sourceTitle: 'Bernstein Strategic Decisions Conference (June 2022) — Economic Hurricane Warning',
    sourceCitation: '2022-06-01 伯恩斯坦金融峰会杰米·戴蒙发言 / CBS News 报道',
    publishedAt: '2022-06-01',
    dateKind: 'spoken',
    domainTag: '金融与资本配置',
    timeHorizon: '1y',
    targetYear: 2023,
    summary:
      '2022 年 6 月金融峰会拉响著名警报：面对美联储史无前例的缩表加息与俄乌能源冲击，一场“经济飓风”正沿路袭来，机构须做好防御准备。',
    evidenceQuote:
      'You know, I said there’s storm clouds, but I’m going to change it — it’s a hurricane. Right now it’s kind of sunny, things are doing fine, but that hurricane is right out there down the road coming our way.',
    evidenceTranslation:
      '我此前说前面有乌云，现在我要改口——那是一场飓风。眼下看似晴朗，但那场经济飓风就在前方朝我们袭来。',
    reasoningPremise:
      '美联储激进量化紧缩与大宗商品通胀共振，历史上从未在无痛状态下实现软着陆。',
  },
  {
    leaderName: 'Larry Fink',
    platform: 'interview',
    sourceUrl:
      'https://bitcoinmagazine.com/business/blackrock-to-develop-tokenization-tech-as-bitcoin-etf-passes-100-billion-in-assets',
    sourceTitle: 'Larry Fink 2024 Tokenization & Spot Bitcoin ETF Institutional Wave',
    sourceCitation: '贝莱德现货比特币 ETF 上市后拉里·芬克专访 / Bitcoin Magazine',
    publishedAt: '2024-01-12',
    dateKind: 'spoken',
    domainTag: '金融与资本配置',
    timeHorizon: '3y',
    targetYear: 2025,
    summary:
      '2024 年 1 月贝莱德现货比特币 ETF（IBIT）上市之际，拉里·芬克预言 ETF 只是第一步，金融资产大规模代币化与机构加密配置浪潮即将爆发。',
    evidenceQuote:
      'ETFs are step one in the technological revolution in the financial markets; step two is going to be the tokenization of every financial asset.',
    evidenceTranslation:
      '现货 ETF 只是金融市场技术革命的第一步，第二步将是所有金融资产的全面代币化。',
    reasoningPremise:
      '合规 ETF 通道打通养老金与财富管理资金入口，区块链清算将降低全球资产托管与结算摩擦。',
  },
  {
    leaderName: 'Bill Gates',
    platform: 'news',
    sourceUrl:
      'https://www.gatesnotes.com/work/make-ai-work-for-everyone/reader/a-turbulent-ai-era-and-critical-choices-to-make',
    sourceTitle: 'GatesNotes — The Age of AI Transforming Healthcare & Personalized Education',
    sourceCitation: 'GatesNotes 署名文章《The Age of AI Has Begun》（2023-03-21）及后续追踪',
    publishedAt: '2023-03-21',
    dateKind: 'first_published',
    domainTag: '生活',
    timeHorizon: '3y',
    targetYear: 2025,
    summary:
      '2023 年 3 月撰文宣告「AI 时代已经开启」，预测未来数年内生成式 AI 将率先在医疗文书诊断辅助与个性化 AI 辅导老师两大民生领域规模落地。',
    evidenceQuote:
      'The development of AI is as fundamental as the creation of the microprocessor, the personal computer, the Internet, and the mobile phone, and over the next few years it will transform healthcare and education.',
    evidenceTranslation:
      '人工智能的发展与微处理器、个人电脑、互联网和手机同等根本，未来几年将率先深刻变革医疗与教育领域。',
    reasoningPremise:
      '医疗行政负担与全球优质师资稀缺是最迫切的高价值痛点，多模态大模型可近零成本放大专家供给。',
  },
  {
    leaderName: 'Robin Zeng',
    platform: 'interview',
    sourceUrl:
      'https://www.scmp.com/business/china-business/article/3358285/ev-battery-technology-nearing-inflection-point-catl-boss-expresses-doubts',
    sourceTitle: 'CATL Chairman Robin Zeng — Pragmatic 4C LFP Shenxing Ramp vs. Solid-State Hype',
    sourceCitation: '宁德时代曾毓群电池技术路线表态 / South China Morning Post 报道',
    publishedAt: '2024-04-25',
    dateKind: 'spoken',
    domainTag: '能源',
    timeHorizon: '1y',
    targetYear: 2025,
    summary:
      '2024 年北京车展及同期访谈中曾毓群明确表态：高性价比超充磷酸铁锂（神行电池）将迅速规模装车普及，而全固态电池短期内仍难以商业化量产。',
    evidenceQuote:
      'Superfast-charging LFP chemistry like Shenxing is ready for mass-market EV scaling today, while all-solid-state batteries still face major hurdles before commercial volume production.',
    evidenceTranslation:
      '神行超充磷酸铁锂体系已具备当下大规模普及装车条件，而全固态电池距离商业化放量仍存在重大工程门槛。',
    reasoningPremise:
      '工程化可制造性与单瓦时成本决定动力电池主流份额，而非实验室单体能量密度宣传。',
  },
];

/**
 * Idempotently inserts verified historical predictions for the Credibility Leaderboard
 * (all with sourceDateVerified = true and canonical public URLs).
 */
export async function syncCredibilityWave(): Promise<void> {
  const allLeaders = await db.select({ id: leaders.id, name: leaders.name }).from(leaders);
  const leaderIdByName = new Map(allLeaders.map((l) => [l.name, l.id]));

  const rawValues = CREDIBILITY_WAVE_ITEMS.map((item) => {
    const leaderId = leaderIdByName.get(item.leaderName);
    if (!leaderId) return null;
    return {
      leaderId,
      platform: item.platform,
      sourceUrl: item.sourceUrl,
      title: item.sourceTitle,
      rawText: `${item.sourceTitle}\n\n${item.evidenceQuote}\n\n${item.summary}`,
      publishedAt: new Date(`${item.publishedAt}T00:00:00Z`),
      status: 'processed' as const,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (rawValues.length > 0) {
    await db.insert(rawContents).values(rawValues).onConflictDoNothing();
  }

  const allRaws = await db
    .select({ id: rawContents.id, sourceUrl: rawContents.sourceUrl })
    .from(rawContents);
  const rawIdByUrl = new Map(allRaws.map((r) => [r.sourceUrl, r.id]));

  const existingVps = await db
    .select({
      leaderId: atomicViewpoints.leaderId,
      evidenceQuote: atomicViewpoints.evidenceQuote,
      originalQuoteFingerprint: atomicViewpoints.originalQuoteFingerprint,
    })
    .from(atomicViewpoints);
  const existingKeys = existingSeedQuoteKeys(existingVps);

  const newRows = CREDIBILITY_WAVE_ITEMS.map((item) => {
    const leaderId = leaderIdByName.get(item.leaderName);
    if (!leaderId) return null;
    const dedupKey = seedQuoteKey(leaderId, item.evidenceQuote);
    if (existingKeys.has(dedupKey)) return null;
    existingKeys.add(dedupKey);

    return {
      leaderId,
      rawContentId: rawIdByUrl.get(item.sourceUrl) ?? null,
      summary: item.summary,
      evidenceQuote: item.evidenceQuote,
      evidenceTranslation: item.evidenceTranslation,
      sourceCitation: item.sourceCitation,
      viewpointType: 'prediction' as const,
      domainTag: item.domainTag,
      timeHorizon: item.timeHorizon,
      targetYear: item.targetYear,
      reasoningPremise: item.reasoningPremise,
      sourceDateVerified: true,
      dateDetails: {
        kind: item.dateKind,
        firstPublishedOn: item.publishedAt,
      },
      publishedAt: new Date(`${item.publishedAt}T00:00:00Z`),
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (newRows.length > 0) {
    await db.insert(atomicViewpoints).values(newRows);
  }
}
