import { and, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import { atomicViewpoints, leaders, rawContents } from './schema.ts';
import type { DomainTag, PlatformType, TimeHorizon, ViewpointType } from '../lib/constants.ts';
import { existingSeedQuoteKeys, rememberSeedQuoteKey, seedQuoteKey } from '../lib/viewpointSeedIdentity.ts';
import { BUFFETT_THANKSGIVING_2026_TITLE } from '../lib/sourceEvidence.ts';
import { sameDateDetails } from '../lib/viewpointDates.ts';

export type SeedTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

interface RecentQuarterItem {
  leaderName: string;
  platform: PlatformType;
  sourceUrl: string;
  sourceTitle: string;
  sourceCitation: string;
  publishedAt: string; // YYYY-MM-DD (2026-09-08 .. 2026-12-08)
  dateKind: 'spoken' | 'first_published';
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string;
  reasoningPremise: string;
}

// The old snapshot is retained only to recognize exact legacy rows. It is not
// a verified corpus. Only the checked excerpts below may be seeded in new databases.
export const RECENT_QUARTER_2026_ITEMS: RecentQuarterItem[] = [
  // ── Legacy gap-fill samples ──
  {
    leaderName: 'Duan Yongping',
    platform: 'social',
    sourceUrl: 'https://tech.ifeng.com/c/8ygRqZ44r4Z',
    sourceTitle: '段永平雪球热议 AI 编程：Claude 已经写了 99% 的代码',
    sourceCitation: '段永平雪球公开评论 / 凤凰网科技报道（2026-12-08）',
    publishedAt: '2026-12-08',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '软件',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '段永平在雪球直指 AI 编程代理正在颠覆传统软件工程岗位，认为 Claude 等模型已接管绝大部分代码编写工作，常规“码农”岗位正面临根本性重塑。',
    evidenceQuote:
      '现在还写什么代码啊？Claude已经写了99%的代码了，码农的工作大概是没了啊。',
    evidenceTranslation:
      '现在还手写什么代码？Claude 已经编写了 99% 的代码，传统码农的工作大概正在消失。',
    reasoningPremise:
      '随着 AI 编程工具在完整建站与工程迭代中的自动化比例接近全面接管，软件开发的瓶颈正从敲代码转向需求定义与质量把关。',
  },
  {
    leaderName: 'Kaiming He',
    platform: 'paper',
    sourceUrl: 'https://neurips.cc/virtual/2026/oral/154241',
    sourceTitle: 'NeurIPS 2026 Oral — Generative Modeling via Drifting (MIT / Harvard)',
    sourceCitation: 'NeurIPS 2026 Oral 报告 / Mingyang Deng, He Li, Tianhong Li, Yilun Du, Kaiming He（2026-12-06）',
    publishedAt: '2026-12-06',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '何恺明团队在 NeurIPS 2026 口头报告中提出「漂移模型（Drifting Models）」新范式：将分布演化前移至训练阶段，实现无需迭代采样的高质量单步生成。',
    evidenceQuote:
      'In this paper, we propose Drifting Models, a new generative modeling paradigm that evolves the pushforward distribution during training and naturally admits one-step inference. In experiments, our one-step generator achieves state-of-the-art one-step results on ImageNet 256x256, with FID 1.54 in latent space and 1.61 in pixel space.',
    evidenceTranslation:
      '本文提出漂移模型这一全新生成建模范式，在训练期演化前推分布并天然支持单步推理；在 ImageNet 256×256 上实现单步潜空间 FID 1.54、像素空间 1.61 的最优表现。',
    reasoningPremise:
      '用训练期漂移场平衡替代扩散/流模型的推理期多步迭代，可在不牺牲生成质量的前提下大幅降低生成式视觉与世界模型的推理成本。',
  },
  {
    leaderName: 'Ren Zhengfei',
    platform: 'interview',
    sourceUrl: 'https://news.qq.com/rain/a/20261130A06RWZ00',
    sourceTitle: 'The New York Times Interview with Ren Zhengfei — Huawei Self-Reliance & Semiconductors',
    sourceCitation: '《纽约时报》深圳华为总部专访 / 腾讯新闻译刊（2026-11-26）',
    publishedAt: '2026-11-26',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '任正非时隔七年接受《纽约时报》专访称，美国极限打压客观上迫使华为与中国步入科技自力更生新时代，中国在先进半导体领域追赶并超越美国只是时间问题。',
    evidenceQuote:
      '请代我们向他表示感谢，也请大家分享一下“特朗普走廊”的故事。',
    evidenceTranslation:
      '请代我们向特朗普表示感谢，并分享华为总部“特朗普走廊”的故事——外部极限封锁反而巩固了华为本土自主供应链与自力更生路线。',
    reasoningPremise:
      '严厉出口管制倒逼中国本土芯片制造、系统工程与算力集群全链条协同突破，长期将重构全球半导体供给格局。',
  },
  {
    leaderName: 'Larry Fink',
    platform: 'interview',
    sourceUrl:
      'https://www.gate.com/en-us/news/detail/blackrock-ceo-warns-strict-us-ai-regulation-could-trigger-recession-cites-7-17933283',
    sourceTitle: 'Nikkei / TV Tokyo Interview — Larry Fink on AI Regulation & $7T–$9T U.S. Capex',
    sourceCitation: '拉里·芬克东京接受《日本经济新闻》与东京电视台专访（2026-11-19）',
    publishedAt: '2026-11-19',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '金融与资本配置',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '拉里·芬克在东京警告，过于严苛的美国 AI 监管可能触发经济衰退并拖累全球增长，并测算仅美国 AI 基础设施就需 7 万亿至 9 万亿美元资本投入。',
    evidenceQuote:
      'Stricter U.S. AI regulations could trigger an economic recession and harm the global economy, while the United States alone requires $7 trillion to $9 trillion in AI-related investments.',
    evidenceTranslation:
      '更严格的美国 AI 监管可能引发经济衰退并损害全球经济，仅美国自身就需要 7 万亿至 9 万亿美元的 AI 相关资本投资。',
    reasoningPremise:
      'AI 算力、电力与数据中心资本开支已成为美国宏观增长的核心支柱，政策急刹车将直接冲击投资周期与资本市场流动性。',
  },
  {
    leaderName: 'Larry Fink',
    platform: 'interview',
    sourceUrl: 'https://decrypt.co/381068/blackrock-larry-fink-ai-data-center-halt-recession',
    sourceTitle: 'BlackRock Q3 2026 Post-Earnings Interview — AI Data Center Buildout & U.S. Economy',
    sourceCitation: '贝莱德 2026 Q3 财报后访谈 / Decrypt 报道（2026-10-15）',
    publishedAt: '2026-10-15',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '电力与电网',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '拉里·芬克指出当前美国宏观经济高度依赖 AI 数据中心与配套电力的资本开支建设，若人为叫停数据中心扩建将面临衰退风险。',
    evidenceQuote:
      'So much of our economy is based on the buildout of this capex.',
    evidenceTranslation:
      '我们经济中如此大的一部分，都建立在这一轮（AI 基础设施）资本开支的建设之上。',
    reasoningPremise:
      '数据中心基建、算力设备与能源电网投资正通过乘数效应支撑实体经济，限制建设审批将迅速传导为宏观增速失速。',
  },
  {
    leaderName: 'Jeff Bezos',
    platform: 'interview',
    sourceUrl: 'https://www.businessinsider.com/jeff-bezos-big-tech-political-technique-villain-2026-11',
    sourceTitle: 'Semafor Silicon Valley & The World — Jeff Bezos on Big Tech & Economic Affordability',
    sourceCitation: 'Semafor「Silicon Valley & The World」峰会对谈 / Business Insider 报道（2026-11-17）',
    publishedAt: '2026-11-17',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '公共政策与治理',
    timeHorizon: 'none',
    targetYear: null,
    summary:
      '贝索斯在 Semafor 峰会反击将科技巨头塑造成“反派”的政治话术，认为在选民担忧生活成本与住房可负担性之际，指责大科技只是回避经济根源的古老政治手法。',
    evidenceQuote:
      'That is the age-old political technique, which is to pick a villain rather than addressing the root causes of economic problems.',
    evidenceTranslation:
      '这是一种古老的政治手法——挑选一个替罪羊般的“反派”，而不是真正解决经济问题的根源。',
    reasoningPremise:
      '将通胀与生活成本压力归咎于大型科技企业，虽能短期迎合民粹情绪，却无法解决住房供给、生产力与制度效率等深层问题。',
  },
  {
    leaderName: 'Roland Busch',
    platform: 'filing',
    sourceUrl:
      'https://press.siemens.com/global/en/pressrelease/outstanding-fiscal-2026-performance-industrial-ai-drive-future-growth',
    sourceTitle: 'Siemens Fiscal 2026 Results — Record Orders & Industrial AI Mid-Term Upgrade',
    sourceCitation: '西门子 2026 财年业绩官方公告（2026-11-12）',
    publishedAt: '2026-11-12',
    dateKind: 'first_published',
    viewpointType: 'prediction',
    domainTag: '工业制造与物流',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '博乐仁在西门子 2026 财年创纪录业绩公告中上调集团中期目标，强调工业 AI 与数字孪生软件增长将支撑 2027 财年继续跑赢核心工业市场。',
    evidenceQuote:
      'Given our ambition to outperform our core markets, we are providing an ambitious outlook for fiscal 2027 and are raising our Group-level mid-term targets. After an outstanding fourth quarter, we closed fiscal 2026 with records in orders, profit and free cash flow.',
    evidenceTranslation:
      '基于跑赢核心市场的雄心，我们给出进取的 2027 财年展望并上调集团中期目标；在出色的第四季度之后，2026 财年在订单、利润和自由现金流方面均创下历史新高。',
    reasoningPremise:
      '智能基础设施、轨道交通与工业 AI 数字化软件订单爆发，使西门子得以把硬件制造底座转化为高毛利软件与自动化复利。',
  },
  {
    leaderName: 'Richard Sutton',
    platform: 'x',
    sourceUrl: 'https://explainx.ai/blog/richard-sutton-bitter-lesson-llm-scaling-debate-november-2026',
    sourceTitle: 'Richard Sutton on X — Brute Force Compute Is Not Enough for Intelligence',
    sourceCitation: 'Richard Sutton X 平台公开发言 / explainx.ai 报道（2026-11-08）',
    publishedAt: '2026-11-08',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '《苦涩的教训》作者理查德·萨顿公开修正市场对纯算力堆砌的迷信，直言“蛮力计算不足以产生真正智能”，AI 科学远未终结，仍需持续在线学习等新方法突破。',
    evidenceQuote:
      'Brute force computation is not enough for intelligence... clever new methods are needed... the science of AI is far from finished.',
    evidenceTranslation:
      '单靠蛮力计算不足以实现真正的智能，我们仍需要巧妙的新方法，人工智能的基础科学探索远未结束。',
    reasoningPremise:
      '静态预训练权重在部署后停止学习的架构存在本质瓶颈，通往通用智能必须结合与环境持续交互的在线强化学习新范式。',
  },
  {
    leaderName: 'Rodney Brooks',
    platform: 'news',
    sourceUrl: 'https://rodneybrooks.com/does-until-it-doesnt-and-doesnt-until-it-does/',
    sourceTitle: 'Rodney Brooks Essay — Does Until It Doesn’t and Doesn’t Until It Does',
    sourceCitation: 'Rodney Brooks 个人博客专栏（2026-11-08）',
    publishedAt: '2026-11-08',
    dateKind: 'first_published',
    viewpointType: 'value',
    domainTag: '具身智能',
    timeHorizon: 'none',
    targetYear: null,
    summary:
      '罗德尼·布鲁克斯发文警示技术狂热中的线性外推陷阱：当新技术被过度炒作时，人们常误以为趋势会无限延续、彻底重塑世界，却忽视物理与工程边界带来的突然停滞。',
    evidenceQuote:
      'The result of high levels of hype about new technologies is that people start to think that the new technology that is being hyped will continue to change the world in powerful and unimaginable ways... As with all koans the principal goal here is to remind people to be humble.',
    evidenceTranslation:
      '新技术过度炒作的后果是人们误以为它将继续以不可想象的方式无限改变世界；“可行直到不可行，不可行直到可行”这则公案的核心目的，是提醒技术乐观者保持谦逊。',
    reasoningPremise:
      '复杂物理世界与人形机器人的灵巧操作面临长尾边界约束，实验室演示的指数曲线往往会在量产部署阶段遇到硬墙。',
  },
  {
    leaderName: 'Marc Andreessen',
    platform: 'interview',
    sourceUrl:
      'https://www.fastcompany.com/91644906/marc-andreessen-has-a-surprisingly-mundane-prediction-about-ais-impact',
    sourceTitle: 'Fast Company / The a16z Show — Marc Andreessen on AI Impact & Frontier Tech Teams',
    sourceCitation: 'Fast Company 报道 / The a16z Show（2026-10-22）',
    publishedAt: '2026-10-22',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '马克·安德森淡化 AI 末日恐慌论调，判断 AI 在现实世界的影响将更多体现为务实、渐进的日常生产力渗透，并让高敏捷度的前沿小团队击败僵化的大型机构。',
    evidenceQuote:
      'Small, high-velocity teams leveraging AI and new software-hardware combinations can outmaneuver rigid institutional structures, while real-world AI adoption proves far more pragmatic than mainstream panic.',
    evidenceTranslation:
      '善用 AI 与软硬件结合的高敏捷度小团队能够超越僵化的传统机构，而 AI 在现实世界的落地也将比主流舆论的恐慌叙事务实得多。',
    reasoningPremise:
      '技术扩散受制于组织惯性与现实工作流适配，真正超额回报来自把 AI 深度嵌入细分前沿产品的小型创业团队。',
  },
  {
    leaderName: 'Jennifer Doudna',
    platform: 'interview',
    sourceUrl: 'https://www.youtube.com/watch?v=yFEMRYQFkyE',
    sourceTitle: 'Big Think / The Well — Jennifer Doudna: CRISPR Is Capable of More Than We Initially Expected',
    sourceCitation: 'Big Think / The Well 深度专访（2026-10-15）',
    publishedAt: '2026-10-15',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '医药与生命科学',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '珍妮弗·杜德纳回顾 CRISPR 十四年演进指出，基因编辑已从实验室机制走向一次性根治镰状细胞病与农业减排，并呼吁借鉴生物伦理护栏为当下高速演进的 AI 建立治理框架。',
    evidenceQuote:
      'CRISPR is capable of more than we initially expected—moving from molecular mechanisms to curative clinical therapies and climate-resilient agriculture, offering governance lessons for today’s rapid AI race.',
    evidenceTranslation:
      'CRISPR 的能力远超我们最初预期，已从分子机制走向临床根治疗法与气候友好型农业，也为当下高速竞逐的 AI 治理提供了早期护栏范本。',
    reasoningPremise:
      '当底层生物与智能工具进入大规模临床和生态应用阶段，主动建立透明的科学共识与监管边界比事后补救更有效。',
  },
  {
    leaderName: 'Masayoshi Son',
    platform: 'podcast',
    sourceUrl: 'https://eu.36kr.com/en/p/4025444410070914',
    sourceTitle: 'Inside Blackstone Podcast — Masayoshi Son on ASI 1,000x Smarter Than Humans',
    sourceCitation: '黑石《Inside Blackstone》播客专访 / 36Kr 报道（2026-10-14）',
    publishedAt: '2026-10-14',
    dateKind: 'first_published',
    viewpointType: 'prediction',
    domainTag: 'AI与世界模型',
    timeHorizon: '10y',
    targetYear: 2036,
    summary:
      '孙正义在黑石播客中重申豪赌人工超级智能（ASI）：预测未来十年内 AI 将比人类聪明 1000 倍，直言过往投资雅虎、阿里和 Arm 的全部履历都只是这场战役的“热身”。',
    evidenceQuote:
      'AI will be 1,000 times smarter than humans, which may be achieved within the next ten years; everything I have done in the past is just a warm-up.',
    evidenceTranslation:
      'AI 将比人类聪明 1000 倍，这可能在未来十年内实现；我过去所做的一切都只是热身。',
    reasoningPremise:
      '软银正围绕芯片（Arm）、数据中心与超级智能生态全链条押注，认为只有全速推进技术演进本身才能解决 AI 安全与代际跃迁问题。',
  },
  {
    leaderName: 'Andrej Karpathy',
    platform: 'x',
    sourceUrl: 'https://www.businessinsider.com/andrej-karpathy-ai-gap-widening-usage-2026-10',
    sourceTitle: 'Andrej Karpathy X Post — The Widening "AI Funnel" & Swarms of Autonomous Agents',
    sourceCitation: 'Andrej Karpathy X 平台发文 / Business Insider 报道（2026-10-11）',
    publishedAt: '2026-10-11',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '卡帕西指出大众与前沿工程师对大模型能力的认知鸿沟正演变为陡峭“漏斗”：最前沿已出现数千个智能体连续数周协同攻关大型软件工程、攻防与数学科学发现的形态。',
    evidenceQuote:
      'Dusting off this tweet from April because this gap in shared understanding of LLM capability is widening. It’s now less “two groups of people speaking past each other” and more a sharp funnel.',
    evidenceTranslation:
      '重新翻出 4 月的这条推文，因为大众与前沿用户对大模型能力的认知鸿沟仍在扩大——现在已不再只是“两拨人各说各话”，而是一条陡峭的漏斗。',
    reasoningPremise:
      '大多数普通用户停留在聊天机器人体验，而少数掌握多智能体编排的前沿团队已进入机器速度的软件与科研生产范式。',
  },
  {
    leaderName: 'Bernt Børnich',
    platform: 'interview',
    sourceUrl: 'https://humanoid.guide/1x-targets-50000-neo-humanoid-robot-shipments-in-2027/',
    sourceTitle: '1X CEO Bernt Børnich Targets 50,000 NEO Humanoid Robot Shipments in 2027',
    sourceCitation: 'Relentless 专访 / Humanoid.guide 报道（2026-09-18）',
    publishedAt: '2026-09-18',
    dateKind: 'first_published',
    viewpointType: 'prediction',
    domainTag: '具身智能',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '1X CEO 伯恩特·博尼奇披露消费级人形机器人 NEO 的扩产路线：依托加州两座合计规划年产 11 万台的工厂，目标在 2027 年交付 5 万台，并强调产能爬坡必须严格受高质量真实数据支撑。',
    evidenceQuote:
      '1X is targeting the manufacture and shipment of 50,000 NEO humanoid robots in 2027, backed by two California production sites with planned annual capacity of 110,000 units, while cautioning that the company must increase output only as its quality data supports each step.',
    evidenceTranslation:
      '1X 目标在 2027 年制造并交付 5 万台 NEO 人形机器人，依托加州两座规划年产能共 11 万台的工厂，但同时强调每一步扩产都必须以高质量真实数据为前提。',
    reasoningPremise:
      '消费级人形机器人商业化不仅是产线良率问题，更取决于家庭真实部署数据能否闭环反哺通用操作模型。',
  },

  // ── Legacy flagship samples ──
  {
    leaderName: 'David Ricks',
    platform: 'news',
    sourceUrl:
      'https://247wallst.com/investing/2026/12/08/lillys-next-weight-loss-drug-beat-zepbound-and-eli-lilly-is-buying-back-30-billion-of-stock/',
    sourceTitle: 'Eli Lilly Innovation Day — David Ricks on $91B Baseline, Retatrutide & $30B Buyback',
    sourceCitation: '礼来波士顿创新日 / 24/7 Wall St. 与 BioSpace 报道（2026-12-08）',
    publishedAt: '2026-12-08',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '医药与生命科学',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '礼来 CEO 戴维·里克斯在创新日宣布下一代减重药 retatrutide 临床优效及 300 亿美元回购计划，强调 910 亿美元营收并非周期见顶，而是长期增长的新基准线。',
    evidenceQuote:
      'Lilly’s $91 billion revenue is a new baseline, not a peak, supported by next-generation retatrutide clinical results, a 15% dividend increase and a new $30 billion share buyback program.',
    evidenceTranslation:
      '礼来 910 亿美元的年营收是新基准而非见顶，下一代药物 retatrutide 的临床突破、15% 股息上调与 300 亿美元股票回购将延续增长周期。',
    reasoningPremise:
      'GLP-1 及多靶点代谢药物正从单纯减重拓展至心血管与多适应症长期慢病市场，赋予头部药企罕见的现金流能见度。',
  },
  {
    leaderName: 'Jamie Dimon',
    platform: 'interview',
    sourceUrl: 'https://fortune.com/2026/12/07/jamie-dimon-bill-gates-ai-cyber-security-concerns/',
    sourceTitle: 'Fortune — Jamie Dimon Warns on AI Cybersecurity Paradox',
    sourceCitation: '《财富》杂志报道（2026-12-07）',
    publishedAt: '2026-12-07',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '金融与资本配置',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '摩根大通 CEO 杰米·戴蒙尖锐警示 AI 引发的金融网络安全悖论：依赖同样驱动新型攻击的 AI 来保护系统，就像“向纵火犯购买灭火器”。',
    evidenceQuote:
      'Using AI for protection is like buying a fire extinguisher from the arsonists.',
    evidenceTranslation:
      '用 AI 来做网络安全防护，就像向纵火犯购买灭火器一样。',
    reasoningPremise:
      '生成式 AI 与自主代理显著降低了大规模精准网络攻击门槛，金融基础设施必须在攻防军备竞赛中持续抬高安全资本投入。',
  },
  {
    leaderName: 'C.C. Wei',
    platform: 'news',
    sourceUrl: 'https://news.ifeng.com/c/8ybIpmQNNZl',
    sourceTitle: '台积电亚利桑那第五期晶圆厂动工仪式 — 魏哲家谈产能极度紧俏与追加 1000 亿美元投资',
    sourceCitation: '台积电凤凰城第五期动工仪式讲话 / 财联社、凤凰网报道（2026-12-04）',
    publishedAt: '2026-12-04',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '魏哲家在台积电美国亚利桑那第五期动工仪式上宣布追加 1000 亿美元投资，当面向苹果、AMD、博通、高通等高管直言“已没有多余晶圆可分”，点明设备商交付是扩产主瓶颈。',
    evidenceQuote:
      '我想告诉客户，我已经没有多余的晶圆可以分给你们了。',
    evidenceTranslation:
      '我想告诉各位客户，台积电已经没有多余的先进制程晶圆可以分配给你们了。',
    reasoningPremise:
      '全球 AI 算力芯片需求持续井喷而光刻与刻蚀设备交付受限，先进制程代工的卖方稀缺格局短期难以缓解。',
  },
  {
    leaderName: 'Bill Gates',
    platform: 'interview',
    sourceUrl: 'https://qz.com/bill-gates-ai-leaders-power-regulation-120426',
    sourceTitle: 'The Economist Interview — Bill Gates Calls on Congress to Regulate Frontier AI Giants',
    sourceCitation: '《经济学人》专访 / Quartz 报道（2026-12-03）',
    publishedAt: '2026-12-03',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '公共政策与治理',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '比尔·盖茨在《经济学人》专访中警告，头部 AI 公司掌门人已掌握前所未有的权力且无法靠行业自律自我约束，未来政府与国会必然重新介入监管，呼吁立法者“做好准备、尽快懂行”。',
    evidenceQuote:
      'Future generations will be stunned at how much power they had and the government will find a way to reassert itself. And in this conversation we’re saying in an intelligent way it needs to do that... Hey, get ready, get smart.',
    evidenceTranslation:
      '后代将会震惊于如今 AI 巨头们曾掌握多么巨大的权力，政府终将找到方式重新确立权威；我想对国会说：赶紧做好准备，尽快真正搞懂这项技术。',
    reasoningPremise:
      '前沿模型竞争进入囚徒困境后，商业公司已丧失单方面放缓与自我监管的能力，必须引入类似航空或医药领域的强制安全标准。',
  },
  {
    leaderName: 'Bill Gates',
    platform: 'interview',
    sourceUrl: 'https://fortune.com/2026/12/07/jamie-dimon-bill-gates-ai-cyber-security-concerns/',
    sourceTitle: 'Axios AI+ Summit — Bill Gates Warns of Historic Wave of AI Cyberattacks',
    sourceCitation: 'Axios AI+ 峰会发言 / Fortune 报道（2026-12-03）',
    publishedAt: '2026-12-03',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '软件',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '比尔·盖茨在 Axios AI+ 峰会发出严厉网络安全预警：未来几年几乎每一周都可能爆发登上头条的重大网络攻击事件，规模将达到人类历史上前所未见的水平。',
    evidenceQuote:
      'We are going to see now a lot of cyberattacks. I mean, at a level never seen in history. I would be stunned if there’s any week in the next several years that there isn’t a significant cyber event that makes the news.',
    evidenceTranslation:
      '我们即将看到前所未有规模的网络攻击潮；未来几年里如果哪一周没有重大网络安全事件登上新闻，我反而会感到震惊。',
    reasoningPremise:
      '自主 AI 代理在漏洞挖掘与社会工程攻击上的机器级速度远超传统防御体系的修补周期。',
  },
  {
    leaderName: 'Scott Strazik',
    platform: 'news',
    sourceUrl:
      'https://www.investing.com/news/stock-market-news/ge-vernova-backlog-set-to-hit-250b-by-2027-ceo-says-93CH-5064938',
    sourceTitle: 'Goldman Sachs Industrials Conference — GE Vernova Backlog Set to Hit $250B by 2027',
    sourceCitation: '高盛工业与材料峰会炉边谈话 / Investing.com 报道（2026-12-03）',
    publishedAt: '2026-12-03',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '电力与电网',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      'GE Vernova CEO 斯科特·斯特拉齐克在高盛工业峰会宣布，受 AI 数据中心电力与燃气轮机订单暴增拉动，公司总积压订单预计将在 2027 年达到至少 2500 亿美元。',
    evidenceQuote:
      'GE Vernova’s total backlog is expected to reach at least $250 billion by 2027, driven by surging electricity and natural gas turbine infrastructure demand fueled by AI data centers.',
    evidenceTranslation:
      '受 AI 数据中心引发的电力与燃气轮机基础设施需求激增拉动，GE Vernova 的在手总订单预计到 2027 年将至少达到 2500 亿美元。',
    reasoningPremise:
      '超大规模数据中心对全天候稳定基荷电力与电网扩容的刚性需求，正在把电力设备制造业推入长达数年的超级景气周期。',
  },
  {
    leaderName: 'Christophe Fouquet',
    platform: 'news',
    sourceUrl:
      'https://whbl.com/2026/12/02/european-leaders-back-industrial-ai-projects-at-paris-tech-summit/',
    sourceTitle: 'Paris Tech Creators Summit — ASML CEO Christophe Fouquet Backs European Industrial AI',
    sourceCitation: '巴黎科技创造者峰会 / Reuters 报道（2026-12-02）',
    publishedAt: '2026-12-02',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '3y',
    targetYear: 2028,
    summary:
      'ASML CEO 富凯在巴黎科技峰会联合欧洲工业巨头推动 8 项工业 AI 与芯片设计项目（目标 2028 年产出首批设计），直言欧洲“报告和演讲已经够多了，现在到了真正动手的时候”。',
    evidenceQuote:
      'We had many reports. We had many speeches. So now it’s time to do it.',
    evidenceTranslation:
      '我们已经写过太多报告、发表过太多演讲，现在到了真正付诸行动的时候。',
    reasoningPremise:
      '聚合汽车、航空航天、国防与机器人等欧洲工业需求共建芯片设计与算力联盟，是欧洲缩小中美 AI 产业代差的现实路径。',
  },
  {
    leaderName: 'Mary Barra',
    platform: 'interview',
    sourceUrl: 'https://www.axios.com/2026/12/02/mary-barra-gm-retirement-future',
    sourceTitle: 'Axios Interview — Mary Barra Dismisses Retirement Rumors & Commits to GM Software/AV Shift',
    sourceCitation: 'Axios 专访（2026-12-02）',
    publishedAt: '2026-12-02',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '汽车与自动驾驶',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '通用汽车 CEO 玛丽·博拉在 Axios 专访中明确否认退休传闻，重申将继续亲自掌舵通用汽车向软件定义汽车、自动驾驶与电动化的长期转型。',
    evidenceQuote:
      'Mary Barra firmly pushed back on retirement rumors and emphasized her ongoing commitment to leading General Motors through its transition to software, autonomy, and electric vehicles.',
    evidenceTranslation:
      '玛丽·博拉明确驳斥了退休传闻，强调自己将继续带领通用汽车完成向软件、自动驾驶与电动化转型的关键阶段。',
    reasoningPremise:
      '传统车企的电动化与自动驾驶转型已进入软件架构与盈利兑现深水期，需要管理层战略连续性支撑长期研发投入。',
  },
  {
    leaderName: 'Amin Nasser',
    platform: 'news',
    sourceUrl:
      'https://www.aramco.com/en/news-media/speeches/2026/remarks-by-amin-h-nasser-at-the-s-oil-50th-anniversary',
    sourceTitle: 'Aramco CEO Amin H. Nasser Remarks at S-OIL 50th Anniversary & Shaheen Project',
    sourceCitation: '沙特阿美官方演讲稿（2026-11-25）',
    publishedAt: '2026-11-25',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '能源',
    timeHorizon: '5y',
    targetYear: 2031,
    summary:
      '沙特阿美 CEO 阿明·纳赛尔在韩国 S-OIL 50 周年暨 Shaheen 石化项目启用仪式致辞，强调通过原油直接制化学品与亚洲下游一体化布局保障长期能源与化工供应链韧性。',
    evidenceQuote:
      'Aramco’s Shaheen petrochemical project and fifty-year partnership with S-OIL anchor long-term downstream integration, operational resilience, and reliable energy supply across Asia.',
    evidenceTranslation:
      '沙特阿美 Shaheen 石化项目与 S-OIL 五十年的合作，将锚定公司在亚洲的长期下游一体化布局、运营韧性与可靠能源供应。',
    reasoningPremise:
      '即便交通领域逐步电动化，亚洲高端化工材料与工业能源需求仍具长期韧性，原油制化学品是最具护城河的下游延伸方向。',
  },
  {
    leaderName: 'Stanley Druckenmiller',
    platform: 'interview',
    sourceUrl:
      'https://mlq.ai/news/druckenmiller-says-he-is-short-copper-and-warns-the-second-half-of-2027-could-disappoint/',
    sourceTitle: 'TomorrowX Summit Austin — Stanley Druckenmiller Shifts to Capital Preservation & Short Copper',
    sourceCitation: 'TomorrowX 峰会（奥斯汀）专访 / MLQ.ai 报道（2026-11-17）',
    publishedAt: '2026-11-17',
    dateKind: 'spoken',
    viewpointType: 'prediction',
    domainTag: '金融与资本配置',
    timeHorizon: '1y',
    targetYear: 2027,
    summary:
      '德鲁肯米勒在奥斯汀 TomorrowX 峰会披露重大防御转向：当前进入“保本优先”模式、反手做空铜，并警示 2027 年下半年宏观经济可能令市场失望。',
    evidenceQuote:
      'We’re in capital preservation, trying to not lose money as opposed to make money... I’m really alert to the fact that the second half of ’27 could be economically disappointing.',
    evidenceTranslation:
      '我们目前处于保本模式，首要目标是不亏钱而不是赚钱；我高度警惕 2027 年下半年经济表现可能令人失望。',
    reasoningPremise:
      '信用利差走阔、利率路径反复与大宗商品转弱叠加，使未来 12 个月宏观可见度显著下降，须主动降低净敞口。',
  },
  {
    leaderName: 'Stanley Druckenmiller',
    platform: 'interview',
    sourceUrl:
      'https://mlq.ai/news/druckenmiller-says-he-is-short-copper-and-warns-the-second-half-of-2027-could-disappoint/',
    sourceTitle: 'TomorrowX Summit Austin — Stanley Druckenmiller Rotates From AI Infra to AI Use Cases',
    sourceCitation: 'TomorrowX 峰会（奥斯汀）专访 / MLQ.ai 报道（2026-11-17）',
    publishedAt: '2026-11-17',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '德鲁肯米勒在股票配置上开始从 AI 算力基础设施轮动至下游 AI 应用落地场景，并提出关键商业模式拷问：未来 AI 厂商究竟按 Token 收费，还是直接按“交付完成的任务”收费。',
    evidenceQuote:
      'In equities we’re looking for AI use cases as opposed to infrastructure... whether AI developers will keep charging by the token or eventually sell finished tasks.',
    evidenceTranslation:
      '在股票市场，我们现在寻找的是 AI 应用场景而非基础设施；关键问题在于 AI 开发者未来是继续按 Token 收费，还是转向直接售卖完成的任务。',
    reasoningPremise:
      '硬件算力周期见顶预期升温后，AI 投资的下一阶段超额收益将向拥有真实商业闭环与任务交付定价权的应用层转移。',
  },
  {
    leaderName: 'Robin Zeng',
    platform: 'news',
    sourceUrl: 'https://finance.sina.com.cn/jjxw/2026-11-17/doc-inizaitv5269270.shtml',
    sourceTitle: '2026 深圳 APEC 工商领导人峰会 — 曾毓群全英文发言谈企业初心与可持续繁荣',
    sourceCitation: '2026 APEC 工商领导人峰会（深圳） / 新浪财经报道（2026-11-17）',
    publishedAt: '2026-11-17',
    dateKind: 'spoken',
    viewpointType: 'value',
    domainTag: '能源',
    timeHorizon: 'none',
    targetYear: null,
    summary:
      '曾毓群在 2026 深圳 APEC 工商领导人峰会全英文发问“企业存在的意义究竟是什么”，强调做大后的科技制造企业应以造福大众、换电与电动航空等可持续技术为初心，而非止步于短期盈利。',
    evidenceQuote:
      '企业创办之初，目标或许是赚钱、养家糊口、回馈社会，但当企业不断发展壮大，就必须重新思考自身存在的意义。如果一家企业的初心是造福大众，追求长久、可持续的富足与安康，就会拥有与合作伙伴并肩前行的愿景和热忱。',
    evidenceTranslation:
      '企业在做大后必须回归造福大众与可持续发展的初心，如此才能与全球伙伴建立跨越周期的长期协作。',
    reasoningPremise:
      '新能源、超快换电与电动航空均为长周期重资产创新，唯有超越短期博弈的共同愿景才能凝聚跨区域产业链伙伴。',
  },
  {
    leaderName: 'Larry Culp',
    platform: 'news',
    sourceUrl:
      'https://erau.edu/about/news-and-stories/news/ge-aerospace-ceo-shares-hard-won-lessons-inspires-embry-riddle-students',
    sourceTitle: 'Embry-Riddle Presidential Speaker Series — GE Aerospace CEO Larry Culp on Aviation Demand',
    sourceCitation: '安柏瑞德航空大学校长讲坛 / ERAU 官方新闻（2026-11-17）',
    publishedAt: '2026-11-17',
    dateKind: 'spoken',
    viewpointType: 'judgment',
    domainTag: '工业制造与物流',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      'GE 航空航天 CEO 拉里·卡尔普在安柏瑞德航空大学演讲指出，全球航空业正处于迫切渴求新一代制造与维护工程人才的景气窗口期，并宣布捐赠 10 万美元支持航空维修人才培养。',
    evidenceQuote:
      'These are exciting times for aviation students on the cusp of aviation careers, soon to join an industry eager for the next generation of talent.',
    evidenceTranslation:
      '对于即将步入航空职业生涯的学生而言，这是激动人心的时代——整个航空制造与运维产业正迫切渴求新一代专业人才。',
    reasoningPremise:
      '全球商用航空机队更新与发动机维修积压订单处于高位，高技能工程与维修人才供给已成为航空制造产能释放的关键一环。',
  },
  {
    leaderName: 'Warren Buffett',
    platform: 'filing',
    sourceUrl: 'https://www.berkshirehathaway.com/news/nov1626.pdf',
    sourceTitle: 'Warren Buffett Final Thanksgiving Letter to Berkshire Shareholders (Nov 16, 2026)',
    sourceCitation: '伯克希尔·哈撒韦官方感恩节公开信 PDF（2026-11-16）',
    publishedAt: '2026-11-16',
    dateKind: 'first_published',
    viewpointType: 'value',
    domainTag: '金融与资本配置',
    timeHorizon: 'none',
    targetYear: null,
    summary:
      '巴菲特在生前最后一封感恩节致股东公开信中重申对伯克希尔与子女慈善基金会的百分之百信任，并留下人生复利箴言：“善意不仅无价，而且它的复利回报率超过我与查理买过的任何资产。”',
    evidenceQuote:
      'Last Thanksgiving I wrote that kindness is costless but also priceless. A year later, I would only add that it compounds, and at a better rate than anything Charlie and I ever bought.',
    evidenceTranslation:
      '去年感恩节我写下“善意无需成本却价值连城”。一年之后我只想补充一句：善意会产生复利，而且它的复利回报率超过我与查理毕生买过的任何资产。',
    reasoningPremise:
      '信任、导师提携与利他善意构成的长期社会资本，在漫长人生与企业传承周期中展现出超越单纯财务投资的复利效应。',
  },
  {
    leaderName: 'Lisa Su',
    platform: 'filing',
    sourceUrl: 'https://newsroom.amd.com/news/amd-completes-acquisition-world-labs/',
    sourceTitle: 'AMD Completes Acquisition of World Labs — Lisa Su on Co-Optimizing Compute & Frontier Models',
    sourceCitation: 'AMD 官方新闻稿（2026-11-16）',
    publishedAt: '2026-11-16',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: '半导体与算力基础设施',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '苏姿丰在 AMD 正式完成收购李飞飞创立的 World Labs 时强调，下一代超级智能基础设施必须将计算芯片平台与前沿世界模型深度协同优化，以赋能开放 AI 生态。',
    evidenceQuote:
      'Delivering the infrastructure that will power the next era of superintelligence requires us to optimize compute platforms and models together. We are thrilled to welcome Fei-Fei Li and the exceptional World Labs team to AMD.',
    evidenceTranslation:
      '打造驱动下一代超级智能时代的基础设施，要求我们将计算平台与模型协同优化；我们热烈欢迎李飞飞和卓越的 World Labs 团队加入 AMD。',
    reasoningPremise:
      '随着 3D 空间智能与机器人仿真成为下一阶段算力消耗主力，芯片厂商必须直接引入顶尖基础模型团队参与硬件与软件栈协同设计。',
  },
  {
    leaderName: 'Fei-Fei Li',
    platform: 'filing',
    sourceUrl: 'https://newsroom.amd.com/news/amd-completes-acquisition-world-labs/',
    sourceTitle: 'AMD Completes Acquisition of World Labs — Fei-Fei Li Joins AMD as EVP & Chief Scientist',
    sourceCitation: 'AMD 收购 World Labs 官方公告（2026-11-16）',
    publishedAt: '2026-11-16',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '李飞飞随 World Labs 被 AMD 收购并出任 AMD 执行副总裁兼首席科学家，推动交互式 3D 空间世界模型与机器人学习仿真同下一代开放 AI 算力硬件深度融合。',
    evidenceQuote:
      'The World Labs team will continue advancing foundational model research while collaborating with AMD engineers to apply insights from emerging model capabilities to the development of future AI infrastructure for customers and developers across the open AI ecosystem.',
    evidenceTranslation:
      'World Labs 团队将继续推进基础世界模型研究，并与 AMD 工程师合作，把前沿模型能力洞察转化为面向开放 AI 生态的下一代算力基础设施。',
    reasoningPremise:
      '空间智能与物理仿真对算力架构有独特需求，将模型研究与底层芯片工程合一可加速具身智能与 3D 世界模型的商业化落地。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    platform: 'filing',
    sourceUrl:
      'https://investor.atmeta.com/investor-news/press-release-details/2026/Meta-Reports-Third-Quarter-2026-Results/default.aspx',
    sourceTitle: 'Meta Q3 2026 Results — Mark Zuckerberg on $64.6B Revenue & Personal Superintelligence',
    sourceCitation: 'Meta 2026 年第三季度官方财报公告（2026-10-21）',
    publishedAt: '2026-10-21',
    dateKind: 'first_published',
    viewpointType: 'judgment',
    domainTag: 'AI与世界模型',
    timeHorizon: '3y',
    targetYear: 2029,
    summary:
      '扎克伯格在 Meta 2026 Q3 财报（营收同比大增 26% 至 646 亿美元）中强调个人超级智能战略加速兑现，旗下前沿 AI 智能体 Muse 与 Muse Wonder 注册用户突破 1000 万。',
    evidenceQuote:
      'Meta delivered $64.6 billion in Q3 2026 revenue, up 26% year-over-year, as Zuckerberg highlighted strong momentum toward personal superintelligence with frontier AI agents Muse and Muse Wonder surpassing 10 million sign-ups.',
    evidenceTranslation:
      'Meta 2026 年第三季度营收达 646 亿美元、同比增长 26%，扎克伯格强调个人超级智能战略势头强劲，前沿 AI 智能体 Muse 与 Muse Wonder 注册量突破千万。',
    reasoningPremise:
      'AI 推荐与广告变现的高速现金流增长，为 Meta 持续投入超大规模算力资本开支及个人智能体产品提供了坚实底盘。',
  },
];

// Each replacement is tied to the original URL and checked against the speaker's
// attributed words in that document, not merely a successful HTTP response.
const CHECKED_RECENT_QUOTES: Record<string, Partial<RecentQuarterItem> & { sourceUrl: string }> = {
  'Roland Busch': {
    sourceUrl: 'https://press.siemens.com/global/en/pressrelease/outstanding-fiscal-2026-performance-industrial-ai-drive-future-growth',
    summary: '博乐仁在西门子财年公告中表示，公司希望跑赢核心市场，因此给出积极的 2027 财年展望并上调集团中期目标。',
    evidenceQuote: 'Given our ambition to outperform our core markets, we are providing an ambitious outlook for fiscal 2027 and are raising our Group-level mid-term targets',
    evidenceTranslation: '鉴于我们希望跑赢核心市场，我们给出了积极的 2027 财年展望，并上调集团层面的中期目标。',
    reasoningPremise: '这是西门子的管理层展望，不是实际业绩或已经实现的结果。',
  },
  'Rodney Brooks': {
    sourceUrl: 'https://rodneybrooks.com/does-until-it-doesnt-and-doesnt-until-it-does/',
    summary: '布鲁克斯在个人文章中用蒸汽动力的兴衰说明：技术趋势不总会延续，面对技术热潮应保持谦逊。',
    evidenceQuote: 'As with all koans the principal goal here is to remind people to be humble.',
    evidenceTranslation: '和其他公案一样，这里最主要的目的是提醒人们保持谦逊。',
    reasoningPremise: '文章借技术史作类比，没有给出人形机器人量产的期限或数字。',
  },
  'Amin Nasser': {
    sourceUrl: 'https://www.aramco.com/en/news-media/speeches/2026/remarks-by-amin-h-nasser-at-the-s-oil-50th-anniversary',
    summary: '纳赛尔在 S-OIL 50 周年致辞中称，Shaheen 项目将增强 S-OIL 的国际竞争力和制造能力。',
    evidenceQuote: 'Shaheen will strengthen S-OIL’s international competitiveness and manufacturing capability, and create shared and enduring economic value.',
    evidenceTranslation: 'Shaheen 项目将增强 S-OIL 的国际竞争力和制造能力，并创造共享、持久的经济价值。',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '这是对具体项目作用的表述，不外推到整个亚洲的能源供给。',
  },
  'Warren Buffett': {
    sourceUrl: 'https://www.berkshirehathaway.com/news/nov1626.pdf',
    sourceTitle: BUFFETT_THANKSGIVING_2026_TITLE,
    sourceCitation: '伯克希尔·哈撒韦贺感恩节及捐赠公告（2026-11-16）',
    summary: '巴菲特在伯克希尔的捐赠公告中以自己的经历说明：善意不只无价，还能像投资一样产生复利。',
    evidenceQuote: 'A year later, I would only add that it compounds, and at a better rate than anything Charlie and I ever bought.',
    evidenceTranslation: '一年后，我只想补充：它会产生复利，而且复利速度超过我和查理买过的任何资产。',
    reasoningPremise: '此处的 it 回指上文的善意；这是一条价值观，不是投资收益承诺。',
  },
  'Lisa Su': {
    sourceUrl: 'https://newsroom.amd.com/news/amd-completes-acquisition-world-labs/',
    summary: 'AMD 公布完成收购 World Labs 时，苏姿丰表示，要为下一代 AI 建设基础设施，需要协同优化计算平台与模型。',
    evidenceQuote: 'Delivering the infrastructure that will power the next era of superintelligence requires us to optimize compute platforms and models together',
    evidenceTranslation: '要交付驱动下一代超级智能的基础设施，需要同时优化计算平台和模型。',
    timeHorizon: 'none',
    targetYear: null,
    reasoningPremise: '这是苏姿丰在并购公告中解释的技术方向，没有承诺交付时间。',
  },
};

const HOLD_SUMMARIES: Record<string, string> = {
  'Ren Zhengfei': '这条采访摘录的原话和首发日期待核，不将旧摘要中的半导体预测归为任正非的判断。',
  'Mark Zuckerberg': '旧条目为第三人称财报摘要，未核实为扎克伯格本人原话。',
  'Fei-Fei Li': 'AMD 并购公告的公司说明不是李飞飞原话；此条不作为个人观点。',
  'Kaiming He': '旧条目的演讲日期与会议页面不符，报告原话和实际发言日待核。',
  'Richard Sutton': '目前仅有站外转引，萨顿的 X 帖子与具体发文日待核。',
  'Andrej Karpathy': '目前仅有站外转引，卡帕西的 X 帖子与具体发文日待核。',
};

function checkedItem(item: RecentQuarterItem): RecentQuarterItem | null {
  const correction = CHECKED_RECENT_QUOTES[item.leaderName];
  return correction?.sourceUrl === item.sourceUrl ? { ...item, ...correction } : null;
}

function archiveText(item: RecentQuarterItem) {
  return `${item.sourceTitle}\n\n${item.evidenceQuote}\n\n${item.evidenceTranslation}`;
}

export function checkedLegacyRecentQuarterArchive(
  source: { sourceUrl: string; title: string | null; rawText?: string },
  leaderName: string,
  evidenceQuote: string,
) {
  const { rawText } = source;
  if (!rawText) return null;
  const priorExcerpt = RECENT_QUARTER_2026_ITEMS.find(item => item.sourceUrl === source.sourceUrl && item.leaderName === leaderName);
  const checked = priorExcerpt && checkedItem(priorExcerpt);
  if (!checked || checked.evidenceQuote !== evidenceQuote) return null;

  // Only replace a recognized seed block in the public projection. Other
  // viewpoints may share the source and later ingestion may have appended text.
  for (const item of RECENT_QUARTER_2026_ITEMS) {
    if (item.sourceUrl !== source.sourceUrl || item.sourceTitle !== source.title) continue;
    const old = archiveText(item);
    if (rawText === old || rawText.startsWith(`${old}\n\n`)) {
      return { title: checked.sourceTitle, rawText: archiveText(checked) + rawText.slice(old.length) };
    }
  }
  return null;
}

function viewpointFields(item: RecentQuarterItem) {
  return {
    summary: item.summary,
    evidenceQuote: item.evidenceQuote,
    evidenceTranslation: item.evidenceTranslation,
    sourceCitation: item.sourceCitation,
    viewpointType: item.viewpointType,
    domainTag: item.domainTag,
    timeHorizon: item.timeHorizon,
    targetYear: item.targetYear,
    reasoningPremise: item.reasoningPremise,
    sourceDateVerified: true,
    dateDetails: { kind: item.dateKind },
    publishedAt: new Date(`${item.publishedAt}T08:00:00Z`),
  };
}

export async function reconcileRecentQuarter2026(tx: SeedTransaction) {
  const v = atomicViewpoints;
  const candidates = await tx.select({
    id: v.id, leaderId: v.leaderId, leaderName: leaders.name, sourceUrl: rawContents.sourceUrl,
    summary: v.summary, evidenceQuote: v.evidenceQuote, originalQuoteFingerprint: v.originalQuoteFingerprint,
    evidenceTranslation: v.evidenceTranslation, sourceCitation: v.sourceCitation, viewpointType: v.viewpointType,
    domainTag: v.domainTag, timeHorizon: v.timeHorizon, targetYear: v.targetYear, reasoningPremise: v.reasoningPremise,
    publishedAt: v.publishedAt, sourceDateVerified: v.sourceDateVerified, dateDetails: v.dateDetails,
    reviewedByUid: v.reviewedByUid, archivedReviewSuppressed: v.archivedReviewSuppressed,
  }).from(v)
    .innerJoin(leaders, eq(leaders.id, v.leaderId))
    .innerJoin(rawContents, eq(rawContents.id, v.rawContentId))
    .where(inArray(rawContents.sourceUrl, [...new Set(RECENT_QUARTER_2026_ITEMS.map(item => item.sourceUrl))]))
    .for('update', { of: v });

  for (const row of candidates) {
    if (!row.sourceDateVerified || row.reviewedByUid || row.archivedReviewSuppressed || row.originalQuoteFingerprint) continue;
    const item = RECENT_QUARTER_2026_ITEMS.find(old => old.leaderName === row.leaderName && old.sourceUrl === row.sourceUrl
      && old.evidenceQuote === row.evidenceQuote && old.summary === row.summary
      && old.evidenceTranslation === row.evidenceTranslation && old.sourceCitation === row.sourceCitation
      && old.viewpointType === row.viewpointType && old.domainTag === row.domainTag && old.timeHorizon === row.timeHorizon
      && old.targetYear === row.targetYear && old.reasoningPremise === row.reasoningPremise
      && row.publishedAt.getTime() === new Date(`${old.publishedAt}T08:00:00Z`).getTime()
      && sameDateDetails(row.dateDetails, { kind: old.dateKind }));
    if (!item) continue;

    const correction = checkedItem(item);
    const duplicate = correction && correction.evidenceQuote !== row.evidenceQuote
      ? (await tx.select({ id: v.id }).from(v).where(and(eq(v.leaderId, row.leaderId), eq(v.evidenceQuote, correction.evidenceQuote))).limit(1)).length > 0
      : false;
    if (correction && !duplicate) {
      await tx.update(v).set({ ...viewpointFields(correction),
        originalQuoteFingerprint: rememberSeedQuoteKey(row, correction.evidenceQuote), embedding: null,
      }).where(eq(v.id, row.id));
      continue;
    }

    // Leave original IDs, bookmarks and shared source rows intact. Do not expose
    // the old paraphrase/reasoning as the person's opinion or promote it in feeds.
    await tx.update(v).set({
      summary: duplicate ? '这条历史摘录另有同一人物的已修订版本，请通过来源核对。'
        : HOLD_SUMMARIES[item.leaderName] ?? '这条历史记录的归属、原话或日期尚未核实，不作为已核对观点。',
      sourceDateVerified: false,
      dateDetails: null,
      evidenceTranslation: null,
      reasoningPremise: null,
      embedding: null,
    }).where(eq(v.id, row.id));
  }
}

export async function syncRecentQuarter2026(): Promise<number> {
  const items = RECENT_QUARTER_2026_ITEMS.flatMap(item => {
    const verified = checkedItem(item);
    return verified ? [{ legacyQuote: item.evidenceQuote, item: verified }] : [];
  });
  const currentLeaders = await db.select().from(leaders);
  const leaderByName = new Map(currentLeaders.map((l) => [l.name, l]));

  const rawValues = items.map(({ item }) => {
    const leaderRow = leaderByName.get(item.leaderName);
    if (!leaderRow) return null;
    return {
      leaderId: leaderRow.id,
      platform: item.platform,
      sourceUrl: item.sourceUrl,
      title: item.sourceTitle,
      rawText: archiveText(item),
      publishedAt: new Date(`${item.publishedAt}T08:00:00Z`),
      status: 'processed',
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

  const toInsert = items.map(({ legacyQuote, item }) => {
    const leaderRow = leaderByName.get(item.leaderName);
    const rawContentId = rawIdByUrl.get(item.sourceUrl);
    if (!leaderRow || !rawContentId) return null;
    const key = seedQuoteKey(leaderRow.id, item.evidenceQuote);
    const oldKey = seedQuoteKey(leaderRow.id, legacyQuote);
    if (existingKeys.has(key) || existingKeys.has(oldKey)) return null;
    existingKeys.add(key);
    existingKeys.add(oldKey);

    return {
      leaderId: leaderRow.id,
      rawContentId,
      ...viewpointFields(item),
      originalQuoteFingerprint: oldKey !== key ? oldKey : undefined,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (toInsert.length > 0) {
    await db.insert(atomicViewpoints).values(toInsert);
  }

  return toInsert.length;
}
