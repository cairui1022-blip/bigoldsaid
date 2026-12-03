import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Source-verified multi-channel first-hand original voices (多渠道一手原声扩展包).
 * Every entry uses a live-verified public canonical URL (X oEmbed, YouTube oEmbed,
 * arXiv, Substack, Dwarkesh transcript, official regulatory/company filings, or primary interviews),
 * verified speech/publication date, and verbatim original quote.
 */
export const MULTI_CHANNEL_VOICES_SOURCES: CoverageSource[] = [
  // ========================
  // 1. X / Twitter 一手原帖 (x)
  // ========================
  {
    leaderName: 'Sam Altman',
    publishedAt: '2025-05-08',
    platform: 'x',
    domainTag: 'AI与世界模型',
    sourceTitle: 'Sam Altman 的 X 原帖：组织分工与聚焦超级智能核心',
    sourceUrl: 'https://x.com/sama/status/1920341429655634024',
    summary: '奥特曼在 X 宣布引入应用业务 CEO 后，自己将把更多精力集中在研究、算力与安全三大核心，并称三者是迈向超级智能的关键。',
    evidenceQuote:
      "i'll remain ceo of openai, but in this new configuration i'll be able to increase my focus on research, compute, and safety. these are critical as we approach superintelligence.",
    evidenceTranslation:
      '我仍将担任 OpenAI 首席执行官，但在这一新架构下，我能够把更多精力投入研究、算力和安全——在我们迈向超级智能的过程中，这三项至关重要。',
    reasoningPremise: '消费级与企业级应用规模化后需要独立运营管理，使创始人能够回归底层模型研究、算力基建与安全对齐。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Elon Musk',
    publishedAt: '2025-08-05',
    platform: 'x',
    domainTag: 'AI与世界模型',
    sourceTitle: 'Elon Musk 的 X 原帖：Grok Imagine 实时图视频生成上线',
    sourceUrl: 'https://x.com/elonmusk/status/1952535613560983757',
    summary: '马斯克在 X 宣布 Grok 应用内置的超高速图像与视频生成功能 Imagine 已向所有 X Premium 订阅用户全面开放。',
    evidenceQuote:
      'Super fast image & video generation via Imagine in the @Grok app is now available to all X Premium users',
    evidenceTranslation:
      'Grok 应用中通过 Imagine 实现的超高速图像与视频生成功能，现已向所有 X Premium 用户开放。',
    reasoningPremise: '多模态内容生成正从离线渲染走向低延迟实时交互，并与社交分发平台深度整合。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Andrej Karpathy',
    publishedAt: '2025-12-26',
    platform: 'x',
    domainTag: '软件',
    sourceTitle: 'Andrej Karpathy 的 X 原帖：程序员职业正在被剧烈重构',
    sourceUrl: 'https://x.com/karpathy/status/2004607146781278521',
    summary: '卡帕西在 X 直言自己作为程序员从未感到如此“掉队”，软件开发职业正在被 AI 剧烈重构，程序员直接手写的代码片段越来越稀疏。',
    evidenceQuote:
      "I've never felt this much behind as a programmer. The profession is being dramatically refactored as the bits contributed by the programmer are increasingly sparse and between.",
    evidenceTranslation:
      '作为一名程序员，我从未像现在这样感到落后。这个职业正在被剧烈重构，程序员亲手贡献的代码片段正变得越来越稀疏。',
    reasoningPremise: '编码智能体与工具链快速演进，开发者的核心杠杆正从逐行写代码转向编排模型、上下文与验证闭环。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Satya Nadella',
    publishedAt: '2026-10-10',
    platform: 'x',
    domainTag: 'AI与世界模型',
    sourceTitle: 'Satya Nadella 的 X 长文：《超级智能时代把模型视为内部风险》',
    sourceUrl: 'https://x.com/satyanadella/status/2108931348857827686',
    summary: '纳德拉在 X 发布关于 AI 信任架构的长文，主张从一开始就假设前沿模型可能被攻破并加以隔离约束，如同为系统安装“紧急制动”。',
    evidenceQuote:
      'We must assume a model is compromised and contain it from the start. Think of it like an emergency brake.',
    evidenceTranslation:
      '我们必须从一开始就假设模型可能已被攻破并加以隔离限制，可以把它想象成一套紧急制动装置。',
    reasoningPremise: '模型能力越强，越不能仅靠模型自身对齐自证安全，必须把执行编排层、权限隔离与可随时介入的确定性护栏解耦。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2026-11-25',
    platform: 'x',
    domainTag: '公共政策与治理',
    sourceTitle: 'Dario Amodei 的 X 原帖：重申 AI 必须受合法民主程序治理',
    sourceUrl: 'https://x.com/DarioAmodei/status/2125656399392690605',
    summary: '阿莫代伊在 X 公开驳斥关于 Anthropic 主张“把人类自由意志交给 AI”的指控，重申其数百页文章一贯主张 AI 必须受合法民主程序治理。',
    evidenceQuote:
      'No, I do not believe that we should “surrender human free will” to AI systems, and it’s absurd to suggest that I do. I have written hundreds of pages of essays and a constant theme in them is the need for AI to be governed by legitimate democratic processes.',
    evidenceTranslation:
      '不，我绝不认为我们应该向 AI 系统“交出人类自由意志”，暗示我有这种想法非常荒谬。我写过数百页文章，其中一以贯之的主题就是 AI 必须受到合法民主程序的治理。',
    reasoningPremise: '前沿模型的社会影响超出单一企业决策边界，必须区分日常任务自动化与社会公共治理权。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 2. 社媒专栏 / Substack / 微博原声 (social)
  // ========================
  {
    leaderName: 'Ray Dalio',
    publishedAt: '2026-02-24',
    platform: 'social',
    domainTag: '金融与资本配置',
    sourceTitle: 'Ray Dalio Substack 专栏发刊笔记：《Principled Perspectives》',
    sourceUrl: 'https://substack.com/@raydalio/note/c-219018784',
    summary: '达利欧在 Substack 宣布开启免费专栏，系统分享其关于生活、工作、宏观经济、市场、世界秩序变迁、AI 与大周期的原则框架。',
    evidenceQuote:
      'My articles will be about principles, tools, and what’s going on with life, work, economics, markets, politics, the changing world order, AI, the Big Cycle, and other such things.',
    evidenceTranslation:
      '我的文章将围绕原则、工具，以及生活、工作、经济、市场、政治、变迁中的世界秩序、AI 与大周期等正在发生的一切展开。',
    reasoningPremise: '跨周期宏观分析需要把历史规律提炼为可公开检验与反复迭代的系统化原则。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Ray Dalio',
    publishedAt: '2026-10-13',
    platform: 'social',
    domainTag: '金融与资本配置',
    sourceTitle: 'Ray Dalio Substack 笔记：用国家债务大周期模板对照现实',
    sourceUrl: 'https://substack.com/@raydalio/note/c-359905482',
    summary: '达利欧在 Substack 笔记中指出，他在《国家如何破产》中给出经典机械动力学模板和推演，正是为了让读者对照检验现实走势。',
    evidenceQuote:
      'In my book How Countries Go Broke: The Big Cycle, I laid out in detail the classic mechanical dynamic that serves as a template to explain how countries go broke, and I gave my projections for what would likely happen so that one could compare both of those with what is actually happening.',
    evidenceTranslation:
      '在我的新书《国家如何破产：大周期》中，我详细阐释了解释国家如何破产的经典机械动力学模板，并给出可能发生情景的推演，以便读者将模板和推演与现实中正在发生的一切相对照。',
    reasoningPremise: '主权债务扩张与货币化遵循可观测的因果机制，持续比对推演与现实比单点预测更有价值。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Satya Nadella',
    publishedAt: '2026-06-29',
    platform: 'social',
    domainTag: '软件',
    sourceTitle: '纳德拉社媒长文《没有生态系统的前沿并不稳定》（VentureBeat 全文引述）',
    sourceUrl:
      'https://venturebeat.com/technology/satya-nadella-warns-that-ai-could-hollow-out-entire-industries-echoing-the-damage-done-by-globalization',
    summary: '纳德拉撰文指出，企业真正的 AI 机会不在于押注某一个最强模型，而在于围绕模型构建让“人力资本”与“Token 资本”持续复利的学习闭环。',
    evidenceQuote:
      'The real opportunity is not in picking the best model but instead in building a learning loop on top of models where human capital and token capital compound.',
    evidenceTranslation:
      '真正的机会并不在于挑出最好的单一模型，而在于在模型之上构建一个让“人力资本”与“Token 资本”不断复利叠加的学习闭环。',
    reasoningPremise: '基础模型能力迅速商品化，企业的持久护城河来自组织专有数据、工作流反馈与人机协同学习机制。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Fei-Fei Li',
    publishedAt: '2025-11-10',
    platform: 'social',
    domainTag: 'AI与世界模型',
    sourceTitle: '李飞飞 Substack 长文：《From Words to Worlds》空间智能宣言',
    sourceUrl: 'https://drfeifei.substack.com/p/from-words-to-worlds-spatial-intelligence',
    summary: '李飞飞在个人 Substack 指出，当前大语言模型仍是“黑暗中的文字匠”，博学却缺乏物理接地；空间智能才是 AI 迈向真实与虚拟世界交互的下一前沿。',
    evidenceQuote:
      'Yet they remain wordsmiths in the dark; eloquent but inexperienced, knowledgeable but ungrounded. Spatial intelligence will transform how we create and interact with real and virtual worlds—revolutionizing storytelling, creativity, robotics, scientific discovery, and beyond. This is AI’s next frontier.',
    evidenceTranslation:
      '然而它们依然是黑暗中的文字匠——能言善辩却缺乏体验，知识渊博却没有物理接地。空间智能将重塑我们创造并与真实及虚拟世界交互的方式，革新叙事、创造力、机器人、科学发现等领域。这就是 AI 的下一个前沿。',
    reasoningPremise: '纯语言统计规律无法自动涌现三维几何、物理因果与具身交互能力，世界模型与空间智能是必经台阶。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Lei Jun',
    publishedAt: '2026-11-17',
    platform: 'social',
    domainTag: '汽车与自动驾驶',
    sourceTitle: '雷军 APEC 发言微博热议原声：AI 走向物理世界与终端深度结合',
    sourceUrl: 'https://www.sina.cn/news/detail/5366279583302223.html',
    summary: '雷军在 2026 APEC 工商领导人峰会发言并引发微博广泛传播，指出 AI 正走向物理世界，与硬件终端及应用场景深度结合后将诞生巨大商业机会。',
    evidenceQuote:
      '过去四年AI大模型技术突飞猛进，给我们的生活和工作带来了巨大的变化。AI是一个全新的时代，一定会带来非常多的商业机会，尤其是AI走向物理世界，跟终端、跟各种应用场景深度结合以后会有巨大的机会。',
    evidenceTranslation: null,
    reasoningPremise: '端侧设备、智能汽车与 AIoT 生态构成大模型落地物理世界的关键承载界面。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Brett Adcock',
    publishedAt: '2026-11-06',
    platform: 'social',
    domainTag: '具身智能',
    sourceTitle: 'Figure 全员会与社媒公开进展：人形机器人泛化突破如同“早期 AGI”',
    sourceUrl:
      'https://www.forbes.com/sites/johnkoetsier/2026/11/06/figure-ceo-brett-adcock-every-major-announcement-from-company-meeting/',
    summary: '阿德科克公开全员会与社媒演示内容时形容，Figure 新一代视觉-语言-动作模型在通用人形机器人上的零样本操作突破堪称“早期 AGI”。',
    evidenceQuote:
      "It was the most significant moment I've ever had in robotics... I think it's baby AGI.",
    evidenceTranslation:
      '这是我在机器人领域经历过的最重大时刻……我认为这就是早期形态的通用人工智能（baby AGI）。',
    reasoningPremise: '端到端视觉-语言-动作大模型与量产人形本体结合后，机器人开始跨任务泛化而非依赖单一脚本编程。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 3. YouTube 主题演讲与一线视频对话 (youtube)
  // ========================
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2025-03-18',
    platform: 'youtube',
    domainTag: '具身智能',
    sourceTitle: 'YouTube：NVIDIA GTC 2025 主题演讲（黄仁勋谈物理 AI）',
    sourceUrl: 'https://www.youtube.com/watch?v=pH5TH3lSOrA',
    summary: '黄仁勋在 GTC 2025 主题演讲中明确提出，AI 的下一个前沿是能够理解摩擦、惯性与因果规律的“物理 AI”。',
    evidenceQuote: 'The next frontier of AI is physical AI.',
    evidenceTranslation: '人工智能的下一个前沿是物理 AI。',
    reasoningPremise: 'AI 演进正从感知式 AI、生成式 AI、代理式 AI 迈向与真实物理世界交互的机器人与工业系统。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-05-03',
    platform: 'youtube',
    domainTag: '金融与资本配置',
    sourceTitle: 'YouTube：2025 伯克希尔股东大会上午场视频实录（巴菲特谈日本五大商社）',
    sourceUrl: 'https://www.youtube.com/watch?v=hrvWYAxhtWQ',
    summary: '巴菲特在 2025 年伯克希尔股东大会上强调对日本五大商社的长期持有承诺，称未来 50 年都不会考虑卖出这些头寸。',
    evidenceQuote: "In the next 50 years... we won’t give a thought to selling those positions.",
    evidenceTranslation: '在未来 50 年里……我们根本不会动卖出这些持股的念头。',
    reasoningPremise: '日本五大商社资本配置稳健、股息回报高且管理层与股东利益一致，符合伯克希尔超长期复利持有标准。',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2075,
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Lisa Su',
    publishedAt: '2026-01-05',
    platform: 'youtube',
    domainTag: '半导体与算力基础设施',
    sourceTitle: 'YouTube：AMD CEO 苏姿丰 CES 2026 主题演讲（迈向 Yottaflop 算力时代）',
    sourceUrl: 'https://www.youtube.com/watch?v=CEKs4UBrzfY',
    summary: '苏姿丰在 CES 2026 开幕演讲中提出全球 AI 算力正迈向 Yottaflop（10 的 24 次方）时代，10 Yottaflops 相当于 2022 年全球算力的 1 万倍。',
    evidenceQuote:
      'A yottaflop is a one followed by 24 zeros. So 10 yottaflops is 10,000 times more compute than we had in 2022.',
    evidenceTranslation:
      '一个 Yottaflop 就是 1 后面跟着 24 个零。因此，10 Yottaflops 意味着比我们在 2022 年拥有的算力高出 1 万倍。',
    reasoningPremise: '全天候推理智能体与多模态训练并行爆发，推动全球算力基建从 Zetta 级跃迁至数十 Yottaflops 级。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-05-20',
    platform: 'youtube',
    domainTag: 'AI与世界模型',
    sourceTitle: 'YouTube：Google I/O 2026 主题演讲（AI x Society）',
    sourceUrl: 'https://www.youtube.com/watch?v=34q_KjF64E8',
    summary: '哈萨比斯在 Google I/O 2026 谈及 AI 与社会变革时指出，AI 带来的技术转型规模可能是工业革命的 10 倍，且演进速度也要快 10 倍。',
    evidenceQuote:
      '10 times bigger than the industrial revolution and maybe 10 times faster',
    evidenceTranslation: '规模比工业革命大 10 倍，而且速度可能快上 10 倍。',
    reasoningPremise: '通用认知自动化与科学发现工具叠加扩散，正在以远超以往通用技术的速度渗透全行业。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Eddie Wu',
    publishedAt: '2026-09-24',
    platform: 'youtube',
    domainTag: '半导体与算力基础设施',
    sourceTitle: 'YouTube：2026 云栖大会阿里巴巴 CEO 吴泳铭主旨演讲完整视频',
    sourceUrl: 'https://www.youtube.com/watch?v=0mKEzZmKXxw',
    summary: '吴泳铭在 2026 云栖大会主旨演讲中提出，世界正进入“机器智能”时代，未来机器思考总量将达人类 1000 倍以上，阿里将坚定投入 AI 模型、AI 芯片与 AI 云三大基石。',
    evidenceQuote:
      '我们正进入“机器智能”时代，未来机器思考总量将达到人类的1000倍以上，而阿里将坚定投入AI模型、AI芯片、AI云三大基石。',
    evidenceTranslation: null,
    reasoningPremise: 'Token 成为新一代电力与思考单位，模型、芯片与云基础设施协同决定规模化供给能力。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Sanjay Mehrotra',
    publishedAt: '2026-11-24',
    platform: 'youtube',
    domainTag: '半导体与算力基础设施',
    sourceTitle: 'YouTube：TomorrowX 峰会专访美光 CEO 梅赫罗特拉《Why AI Needs Memory》',
    sourceUrl: 'https://www.youtube.com/watch?v=-f_cCCYMwYw',
    summary: '梅赫罗特拉在峰会视频对话中指出，如今“没有内存就没有 AI”，AI 系统同时要求更大容量、更高性能与更低功耗，彻底改写了存储芯片的价值公式。',
    evidenceQuote:
      'Today there is no AI without memory. AI systems need more memory. They need higher performance memory. They need lower power memory... the value of memory, that equation has totally changed.',
    evidenceTranslation:
      '今天没有内存就没有 AI。AI 系统需要更多内存、更高性能的内存和更低功耗的内存……内存的价值公式已经彻底改变了。',
    reasoningPremise: '大模型上下文扩展与推理并发令显存带宽与容量成为核心瓶颈，客户谈判重心已从价格转向性能、产能与散热。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Christophe Fouquet',
    publishedAt: '2026-10-15',
    platform: 'youtube',
    domainTag: '半导体与算力基础设施',
    sourceTitle: 'YouTube：Bloomberg Tech 专访 ASML CEO 富凯（AI 投入“军备竞赛”）',
    sourceUrl: 'https://www.youtube.com/watch?v=ujS_S2q0gCk',
    summary: '富凯在接受 Bloomberg Tech 视频专访时指出，客户正不断上调光刻设备需求预期，并对 AI 投资的规模与持续时间比以往更加乐观。',
    evidenceQuote:
      'Customers are continuously raising their equipment demand forecasts, especially being more optimistic than before about the scale and duration of AI investment.',
    evidenceTranslation:
      '客户正在不断上调设备需求预测，尤其是对 AI 投资的规模与持续周期比此前更加乐观。',
    reasoningPremise: '全球科技巨头与晶圆代工厂围绕先进制程与 HBM 展开长期产能竞速，光刻设备需求受真实结构性订单支撑。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2025-02-17',
    platform: 'youtube',
    domainTag: '具身智能',
    sourceTitle: 'YouTube：王兴兴采访视频《2025年人形机器人会达到“新量级”》',
    sourceUrl: 'https://www.youtube.com/watch?v=onn2Zff33uQ',
    summary: '王兴兴在受访视频中表示，当前 AI 驱动下的机器人每天进化速度超出他的预期，只要把机器人 AI 模型做好并用更强算力训练，技术进步就会大幅加速。',
    evidenceQuote:
      '现在AI驱动机器人每天进化非常快，基本上速度是超过我预期的，每天给我的惊喜也非常大。要把机器人的AI模型做好，做好了以后用更好的AI算力去把它训练出来就好了，所以大大加速了技术进步。',
    evidenceTranslation: null,
    reasoningPremise: '硬件本体逐步成熟后，AI 运动控制与泛化模型成为机器人能力跃升的主要瓶颈与加速器。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Satya Nadella',
    publishedAt: '2025-02-19',
    platform: 'youtube',
    domainTag: 'AI与世界模型',
    sourceTitle: 'YouTube：Dwarkesh Patel 专访纳德拉《微软如何看待 AGI》',
    sourceUrl: 'https://www.youtube.com/watch?v=8-boBsWcr5A',
    summary: '纳德拉在 Dwarkesh 视频访谈中提出，检验 AI 时代是否真正到来，不应看实验室自宣的 AGI 标签，而要看它能否推动发达经济体实现 10% 级别的真实经济增长。',
    evidenceQuote: 'AGI is not the real benchmark: 10% economic growth is',
    evidenceTranslation: 'AGI 不是真正的衡量标准，10% 的经济增长才是。',
    reasoningPremise: '就像工业革命最终通过全要素生产率与 GDP 增速兑现一样，AI 巨额基础设施投资必须转化为宏观真实产出。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 4. 深度播客逐字稿 (podcast)
  // ========================
  {
    leaderName: 'Mark Zuckerberg',
    publishedAt: '2025-04-29',
    platform: 'podcast',
    domainTag: '软件',
    sourceTitle: 'Dwarkesh Podcast 逐字稿：扎克伯格预测 12 至 18 个月内 AI 编写大部分代码',
    sourceUrl: 'https://www.dwarkesh.com/p/mark-zuckerberg-2',
    summary: '扎克伯格在 Dwarkesh 播客中预测，未来 12 至 18 个月内，Meta 相关核心研发项目的大部分代码将由 AI 编写。',
    evidenceQuote:
      "I would guess that sometime in the next 12 to 18 months, we'll reach the point where most of the code that's going toward these efforts is written by AI.",
    evidenceTranslation:
      '我估计在未来 12 到 18 个月的某个时候，我们会达到这样一个节点：投入到这些核心研发项目中的大部分代码都将由 AI 编写。',
    reasoningPremise: '代码生成智能体已能根据工程目标自主运行测试、定位缺陷并持续优化实现质量。',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2026,
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Mark Zuckerberg',
    publishedAt: '2025-04-29',
    platform: 'podcast',
    domainTag: '软件',
    sourceTitle: 'Dwarkesh Podcast 逐字稿：扎克伯格谈 AI 编程智能体的工程质量跃升',
    sourceUrl: 'https://www.dwarkesh.com/p/mark-zuckerberg-2',
    summary: '扎克伯格在同一期播客中强调，这绝非简单的代码自动补全——只要给 AI 明确目标，它就能运行测试、发现问题并写出高于团队优秀工程师平均水平的代码。',
    evidenceQuote:
      "And I don't mean autocomplete. Today you have good... if you give it a goal, it can run tests, it can improve things, it can find issues, it writes higher quality code than the average very good person on the team already.",
    evidenceTranslation:
      '我说的不是自动补全。如今只要给它一个目标，它就能运行测试、持续改进、发现问题，它写出的代码质量已经高于团队里普通优秀工程师的平均水平。',
    reasoningPremise: '从代码补全升级到具备测试与反馈闭环的目标驱动型智能体，使软件工程生产力发生质变。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 5. 学术论文 / arXiv 预印本 (paper)
  // ========================
  {
    leaderName: 'Yoshua Bengio',
    publishedAt: '2025-01-29',
    platform: 'paper',
    domainTag: '公共政策与治理',
    sourceTitle: 'arXiv：本吉奥领衔《International AI Safety Report》（国际 AI 安全报告）',
    sourceUrl: 'https://arxiv.org/abs/2501.17805',
    summary: '由本吉奥担任主席、汇集 30 国及联合国/经合组织/欧盟百位专家的首份《国际 AI 安全报告》，系统综合了前沿 AI 能力、风险与安全证据。',
    evidenceQuote:
      'The first International AI Safety Report comprehensively synthesizes the current evidence on the capabilities, risks, and safety of advanced AI systems.',
    evidenceTranslation:
      '首份《国际人工智能安全报告》全面综合了当前关于先进 AI 系统能力、风险与安全性的科学证据。',
    reasoningPremise: '前沿 AI 治理需要跨国科学共识作为政策基准，而非仅凭单一机构或企业的自我声明。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Yann LeCun',
    publishedAt: '2026-07-04',
    platform: 'paper',
    domainTag: 'AI与世界模型',
    sourceTitle: 'arXiv：勒昆合著《将表征与重构分离以构建可扩展文本编码器》',
    sourceUrl: 'https://arxiv.org/abs/2607.04011',
    summary: '勒昆与合作者指出，尽管自回归解码器规模飞速扩张，但文本编码器自 BERT 以来几乎停滞不前，需要把语义表征学习与像素/词元重构解耦。',
    evidenceQuote:
      'While decoders have rapidly scaled, encoders have remained largely unchanged since BERT.',
    evidenceTranslation:
      '尽管解码器经历了高速规模化，但编码器自 BERT 以来基本没有发生根本变化。',
    reasoningPremise: '把高层抽象表征与底层细节重构解耦，是联合嵌入预测架构（JEPA）优于传统生成式预训练的核心机理。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Geoffrey Hinton',
    publishedAt: '2026-09-28',
    platform: 'paper',
    domainTag: 'AI与世界模型',
    sourceTitle: 'arXiv：辛顿与本吉奥等合著《如果自动化 AI 研发触发智能爆炸会怎样？》',
    sourceUrl: 'https://arxiv.org/abs/2609.36054',
    summary: '辛顿等学者在论文中指出，前沿实验室大部分代码如今已由 AI 编写，随着更多研发流水线自动化，AI 进步可能进入“智能爆炸”，将数年进展压缩进数月。',
    evidenceQuote:
      'In contrast to even a year ago, AI systems now write most of the code inside the companies that build them. As more of the AI research and development (R&D) pipeline is automated, could AI progress radically accelerate in an "intelligence explosion," where years of advances are compressed into months?',
    evidenceTranslation:
      '与仅仅一年前相比，AI 系统如今已经在构建它们的公司内部编写了大部分代码。随着越来越多 AI 研发流程实现自动化，AI 进展是否会剧烈加速并引发“智能爆炸”，把数年的突破压缩到数月之中？',
    reasoningPremise: '当 AI 开始深度参与算法改进与实验迭代，研发反馈回路缩短可能让安全治理时间窗急剧收窄。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Yann LeCun',
    publishedAt: '2026-10-29',
    platform: 'paper',
    domainTag: 'AI与世界模型',
    sourceTitle: 'arXiv：勒昆合著《用 JEPA 证明并改进柏拉图表征假说》',
    sourceUrl: 'https://arxiv.org/abs/2610.39302',
    summary: '勒昆团队在论文中从理论上证明了“柏拉图表征假说”：不同模态训练的模型在规模扩大后会收敛到一致的世界表征，而 JEPA 为此提供了严格数学路径。',
    evidenceQuote:
      'Whether models trained on different modalities converge to the same representation of the world is central to AI. The Platonic Representation Hypothesis (PRH) conjectures that they do as they scale, but without a proof it offers neither a guarantee nor a recipe. We turn the hypothesis into a theorem.',
    evidenceTranslation:
      '在不同模态上训练的模型是否会收敛到同一种世界表征，是人工智能的核心问题。柏拉图表征假说猜想它们会随规模扩大而收敛，但缺乏证明便既无保证也无方法。我们将这一假说转化为了定理。',
    reasoningPremise: '视觉、语言与物理交互背后的底层世界结构具有统一性，联合嵌入预测表征可打通跨模态理解。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 6. 财报电话会、监管官方演讲与一线深度专访 (filing / interview)
  // ========================
  {
    leaderName: 'Wang Xing',
    publishedAt: '2026-11-27',
    platform: 'filing',
    domainTag: '软件',
    sourceTitle: '美团 2026 年第三季度财报电话会：王兴谈 AI 价值闭环（财联社实录）',
    sourceUrl: 'https://www.cls.cn/detail/2547010',
    summary: '王兴在美团三季度财报电话会上表示，无论前端交互如何演变，用户对本地生活服务的核心需求未变，AI 创造价值的关键在于高价值场景、高质量数据与闭环执行能力。',
    evidenceQuote:
      '无论前端交互方式如何演进，用户对本地生活服务的核心需求并未改变。AI要真正创造价值，关键在于将高价值场景、高质量数据和闭环执行能力深度结合，这正是美团的优势所在。',
    evidenceTranslation: null,
    reasoningPremise: '大模型入口变化不会替代线下履约与供给网络，真实场景与闭环执行能力决定 AI 商业变现深度。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Wang Xing',
    publishedAt: '2026-11-27',
    platform: 'filing',
    domainTag: '半导体与算力基础设施',
    sourceTitle: '美团 2026 年第三季度财报电话会：王兴预计 2027 年 AI 资本支出低于 2026 年',
    sourceUrl: 'https://www.cls.cn/detail/2547010',
    summary: '王兴在同一场业绩会上披露，美团已通过今年订单提前锁定部分未来所需算力，因此预计 2027 年 AI 相关资本支出将低于 2026 年。',
    evidenceQuote:
      '今年我们通过AI相关的资本支出订单锁定了部分算力用于未来使用，因此我们预计明年AI相关的资本支出将低于今年。',
    evidenceTranslation: null,
    reasoningPremise: '前置锁定算力后，公司将更强调 AI 资本开支的投入产出比与实际业务转化。',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Zhou Jian',
    publishedAt: '2026-11-17',
    platform: 'interview',
    domainTag: '具身智能',
    sourceTitle: '2026 APEC 工商领导人峰会：优必选周剑谈人形机器人 20–30 年工业重构',
    sourceUrl: 'https://www.cls.cn/detail/2536887',
    summary: '周剑在 2026 APEC 峰会表示，未来 20 至 30 年若人形机器人大规模承担柔性岗位，全球工业模式与地缘经济格局或发生深刻变化；现阶段场景数据与端侧理解最为关键。',
    evidenceQuote:
      '未来20至30年，若人形机器人能够大规模承担柔性工作场景，而不仅限于机械臂在焊接、喷涂、汽车总装等环节作业，全球地缘政治经济格局和工业模式都可能发生较大变化。',
    evidenceTranslation: null,
    reasoningPremise: '通用人形机器人一旦突破硬件与大模型泛化瓶颈，将改变全球制造业对人力密度与区位成本的依赖格局。',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2056,
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Wang Chuanfu',
    publishedAt: '2025-06-19',
    platform: 'filing',
    domainTag: '汽车与自动驾驶',
    sourceTitle: '比亚迪年度股东大会：王传福谈长期主义与技术竞争原则（凤凰网实录）',
    sourceUrl: 'https://i.ifeng.com/c/8kJVWSBKsXF',
    summary: '王传福在比亚迪股东大会上回应行业价格战与舆论竞争时表示，公司短期虽面临压力但坚持长期主义，依靠绿色与技术创新，并坚持“绝不拉踩同行”的原则。',
    evidenceQuote:
      '短期虽然面临压力，但是比亚迪坚持长期主义，我们不会拉踩同行，不管在发布会还是在店端，只会说自己好，这是比亚迪的原则。',
    evidenceTranslation: null,
    reasoningPremise: '依靠工程师红利与垂直整合技术迭代解决用户痛点，比短期营销攻讦更具长期生命力。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Ren Zhengfei',
    publishedAt: '2025-12-05',
    platform: 'interview',
    domainTag: '半导体与算力基础设施',
    sourceTitle: '任正非座谈纪要：算力过剩时代一定会到来，没有网络的算力是信息孤岛（中新网）',
    sourceUrl: 'https://www.chinanews.com.cn/cj/2025/12-05/10527936.shtml',
    summary: '任正非在座谈中判断算力过剩时代终将到来，当前更重要的是网络通信与全社会产业协作——没有网络的算力只是信息孤岛，孤岛化的 AI 无法实现真正智能。',
    evidenceQuote:
      '算力过剩时代一定会到来，并非想象中的不足……人工智能（AI）要真正产生出价值，需要全社会的协作，发挥各自的优势。没有网络的算力是信息孤岛，孤岛化的AI无法实现真正的智能。',
    evidenceTranslation: null,
    reasoningPremise: 'AI 在矿山、港口、高炉炼铁等工农业场景落地，离不开高可靠低时延网络把感知、控制与异地算力贯通。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Wang Xingxing',
    publishedAt: '2026-11-17',
    platform: 'interview',
    domainTag: '具身智能',
    sourceTitle: '2026 APEC 工商领导人峰会：王兴兴称 AI 与机器人“水面以下”波涛汹涌（澎湃新闻）',
    sourceUrl: 'https://www.thepaper.cn/newsDetail_forward_34491510',
    summary: '王兴兴在 2026 APEC 峰会受访时表示，公众看到的 AI 进步多停留在“水面以上”，而大模型与机器人领域“水面以下”的突破更加波涛汹涌，未来几年的方向已经非常清晰。',
    evidenceQuote:
      '2026年无论是AI大模型领域，包括机器人领域，在水面以下能看到很多情况是非常激动人心的，并且已经看到了未来几年整个的方向，未来潜力非常大。',
    evidenceTranslation: null,
    reasoningPremise: '实验室与供应链底层的模型泛化、硬件降本与数据闭环正在同步突破，实际迭代速度远超大众直观感受。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Pan Gongsheng',
    publishedAt: '2026-06-22',
    platform: 'filing',
    domainTag: '金融与资本配置',
    sourceTitle: '央行行长潘功胜 2026 陆家嘴论坛主题演讲全文（国家外汇管理局官网）',
    sourceUrl: 'https://www.safe.gov.cn/dalian/2026/0622/2739.html',
    summary: '潘功胜在 2026 陆家嘴论坛指出，面对复杂地缘经贸调整与深刻产业技术变革，全球资本流动正呈现出“波动、分化与韧性”的新特征。',
    evidenceQuote:
      '2020年以来，世界动荡变革，不稳定不确定因素增多。面对更加复杂的经济金融环境、更加广泛的地缘经贸调整、更加深刻的产业技术变革，全球资本流动呈现出“波动、分化与韧性”的新特征。',
    evidenceTranslation: null,
    reasoningPremise: '开放与融合仍是长周期全球资本流动的底色，中国需在统筹安全与发展的框架下稳步提升资本项目开放水平。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Pan Gongsheng',
    publishedAt: '2026-11-13',
    platform: 'filing',
    domainTag: '公共政策与治理',
    sourceTitle: '央行行长潘功胜 2026 金融街论坛年会主题演讲全文（国家外汇管理局官网）',
    sourceUrl: 'https://www.safe.gov.cn/jiangxi/2026/1112/3129.html',
    summary: '潘功胜宣布央行将会同金融监管总局、证监会设立应对非银机构大额赎回的流动性支持工具，并在债券市场出现赎回—抛售负向循环时按高等级抵押品规则启用。',
    evidenceQuote:
      '将会同金融监管总局、中国证监会设立应对非银机构大额赎回的流动性支持工具……在资管机构面临群体性流动性风险、债券市场出现赎回—抛售负向循环的特定情景时启用；与央行开展操作必须满足宏观审慎要求、提供高等级抵押品，防止金融市场定价扭曲、形成兜底幻觉，维护市场纪律。',
    evidenceTranslation: null,
    reasoningPremise: '非银资管规模扩大后，需要制度化宏观审慎稳定机制防范系统性踩踏，同时以严格抵押约束遏制道德风险。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Larry Ellison',
    publishedAt: '2026-10-31',
    platform: 'interview',
    domainTag: '软件',
    sourceTitle: 'Oracle AI World 主题演讲：埃里森驳斥“SaaS 末日论”（TechRadar 实录）',
    sourceUrl:
      'https://www.techradar.com/pro/theyre-not-done-oracle-co-founder-larry-ellison-says-ai-can-finally-help-us-finish-building-apps-dismissing-saaspocalypse-fears',
    summary: '埃里森在 Oracle AI World 演讲中反驳“AI 将终结企业 SaaS”的论调，认为企业仍会使用并构建专业软件，而 AI 将帮助开发者把以往只覆盖局部的软件真正“做完整”。',
    evidenceQuote:
      "There's been some talk about there's going to be a SaaSpocalypse because everyone's going to use AI to build their own applications. I don't think that's quite true. I think companies will continue to build applications, but they will be quite different because of AI.",
    evidenceTranslation:
      '近来有不少论调称“SaaS 末日”将至，因为每个人都会用 AI 自己写应用。我不认为这完全成立。我认为企业仍将继续构建和采用应用软件，只不过因为 AI 的加入，这些应用的形态将会截然不同。',
    reasoningPremise: '传统企业软件长期仅自动化了部分业务流程，生成式 AI 使全流程端到端自动化与行业深度定制首次可行。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Sergey Brin',
    publishedAt: '2026-10-15',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    sourceTitle: 'Google 内部圆桌对话：布林称已踏上递归自我改进（RSI）飞轮（Business Insider 实录）',
    sourceUrl:
      'https://www.businessinsider.com/sergey-brin-google-gemini-ai-argon-recursive-self-improvement-rsi-2026-10',
    summary: '布林在 Google 发布的模型圆桌对话中透露，研究员正与现有模型并肩构建下一代模型，AI 研发已经开始踏上“递归自我改进（RSI）”的加速跑道。',
    evidenceQuote:
      'And now our researchers and the model work hand in hand to make the next version of the model... We are starting to get onto that RSI treadmill.',
    evidenceTranslation:
      '现在，我们的研究员与模型正并肩协作来打造下一代模型……我们已经开始踏上递归自我改进（RSI）的加速跑道。',
    reasoningPremise: '当编码与研究智能体承担大部分日常研发与缺陷修复工作，前沿模型的迭代周期开始呈现自我强化的飞轮效应。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Bill Gates',
    publishedAt: '2026-09-15',
    platform: 'interview',
    domainTag: '公共政策与治理',
    sourceTitle: '比尔·盖茨谈 2026 目标守卫者报告：放任市场将让 AI 只服务最富人群（Forbes 实录）',
    sourceUrl:
      'https://www.forbes.com/sites/siladityaray/2026/09/15/bill-gates-warns-ai-will-be-designed-by-and-for-the-richest-without-regulation/',
    summary: '盖茨在发布 2026 目标守卫者报告时警告，AI 要么成为史上最伟大的平等推进器，要么成为最严重的不公源头——如果完全交由市场决定，AI 将只为最富有群体设计。',
    evidenceQuote:
      'AI will either be the greatest equalizer ever invented, or the worst source of injustice... If things are left to the market, AI will be designed by and for the richest people in the world.',
    evidenceTranslation:
      'AI 要么成为人类发明过的最伟大平等推进器，要么成为最严重的不公之源……如果一切完全听任市场，AI 就只会被世界上最富有的人设计，也只服务于最富有的人。',
    reasoningPremise: '商业资本天然优先流向高付费能力市场，医疗与教育等普惠 AI 需要公共政策与慈善资金主动引导。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 7. 补强薄弱领域：医药与生命科学（多大佬跨界原声）
  // ========================
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-11-17',
    platform: 'filing',
    domainTag: '医药与生命科学',
    sourceTitle: 'Isomorphic Labs 50 亿美元 C 轮融资官方公告（PR Newswire）',
    sourceUrl:
      'https://www.prnewswire.com/news-releases/isomorphic-labs-announces-5-billion-series-c-funding-302942093.html',
    summary: '哈萨比斯在 Isomorphic Labs 宣布 50 亿美元 C 轮融资时表示，创立该公司的核心信念是能够在最底层分子尺度理解与建模生命，并通过 AI 极大加速药物研发。',
    evidenceQuote:
      'When we founded Isomorphic, our conviction was that biology could be understood and modelled at the most fundamental molecular level and radically accelerated through AI.',
    evidenceTranslation:
      '当我们创立 Isomorphic 时，我们的信念就是生命可以在最基础的分子层面上被理解和建模，并通过人工智能实现根本性的加速。',
    reasoningPremise: '蛋白质结构预测与分子相互作用建模走向端到端生成设计，有望把新药发现周期从数年大幅压缩。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-11-17',
    platform: 'interview',
    domainTag: '医药与生命科学',
    sourceTitle: 'Endpoints News 报道：哈萨比斯谈 Isomorphic Labs 规模化 AI 制药平台',
    sourceUrl:
      'https://endpoints.news/analysis-3-thoughts-on-isomorphics-record-5b-series-c-for-ai-in-bio/',
    summary: '哈萨比斯称 Isomorphic Labs 的长期目标不是单点研发某一款药，而是打造能够每年设计数百款候选药物的通用 AI 制药平台。',
    evidenceQuote: "What we're trying to build is a platform to do hundreds of drugs a year.",
    evidenceTranslation: '我们试图打造的，是一个每年能够设计数百款药物的平台。',
    reasoningPremise: '统一分子设计引擎与临床基础设施结合后，AI 制药有望从作坊式试错转向高通量工业化管线。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-03-16',
    platform: 'interview',
    domainTag: '医药与生命科学',
    sourceTitle: '黄仁勋谈数字生物学：下一场最宏大的技术革命（GlobeNewswire 引述）',
    sourceUrl:
      'https://www.globenewswire.com/news-release/2026/03/16/3256399/0/en/nvidia-s-bet-on-digital-biology-and-stocks-that-could-ride-the-wave.html',
    summary: '黄仁勋指出，下一场最令人震撼且史上规模最大的技术革命之一，毫无疑问将发生在“数字生物学”领域。',
    evidenceQuote:
      "Where do I think that the next amazing revolution is going to come? And this is going to be flat-out one of the biggest ones ever… And there's no question that digital biology is going to be it.",
    evidenceTranslation:
      '我认为下一场令人惊叹的革命将来自哪里？这将是史上规模最大的革命之一……毫无疑问，它就是数字生物学。',
    reasoningPremise: '加速计算与生物基础模型让生命科学首次从经验观察学科转向可编程、可仿真的工程学科。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'David Ricks',
    publishedAt: '2025-11-11',
    platform: 'podcast',
    domainTag: '医药与生命科学',
    sourceTitle: 'Stripe《Cheeky Pint》播客专访：礼来 CEO 里克斯谈 140 亿美元研发与 AI 辅助科研',
    sourceUrl: 'https://cheekypint.substack.com/p/dave-ricks-ceo-of-eli-lilly-on-glp',
    summary: '里克斯在播客中透露，礼来年度医药研发投入已达 140 亿美元的“国家级”规模，而他本人每场会议每一分钟都同时运行一两个 AI 工具，随时追问前沿科学问题。',
    evidenceQuote:
      "Yeah, we're at the nation state level. It'll be $14 billion this year... I have at least one or two AIs running every minute of every meeting I'm in, and I just am asking it science questions.",
    evidenceTranslation:
      '没错，我们已经达到国家级投入水平，今年研发支出将达 140 亿美元……我参加的每一场会议的每一分钟里，都至少开着一两个 AI，随时向它追问科学问题。',
    reasoningPremise: '创新药企的资本与数据密度极高，AI 正从药物分子筛选渗透到高管与科学家的日常决策工作流。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Tim Cook',
    publishedAt: '2019-01-09',
    platform: 'interview',
    domainTag: '医药与生命科学',
    sourceTitle: '历史资料：CNBC 专访库克——苹果对人类最大的贡献将是健康（Business Insider 实录）',
    sourceUrl:
      'https://www.businessinsider.com/tim-cook-says-health-will-be-apples-greatest-contribution-to-mankind-2019-1',
    summary: '库克在访谈中提出长期愿景：如果未来人们回望苹果对人类做出的最伟大贡献，那一定是医疗与健康领域。',
    evidenceQuote:
      "If you zoom out into the future, and you look back, and you ask the question, 'What was Apple's greatest contribution to mankind,' it will be about health.",
    evidenceTranslation:
      '如果你把时间拉长到未来再回望，问“苹果对人类最伟大的贡献是什么”，答案一定会是健康。',
    reasoningPremise: '可穿戴设备与连续生理传感让消费电子能够全天候监测健康风险，把医疗从被动治疗前移到主动预防。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 8. 补强薄弱领域：就业与组织生产力重构
  // ========================
  {
    leaderName: 'Andy Jassy',
    publishedAt: '2025-06-17',
    platform: 'filing',
    domainTag: '就业',
    sourceTitle: '亚马逊官方全员信：安迪·贾西谈生成式 AI 与未来几年企业人力规模缩减',
    sourceUrl:
      'https://www.aboutamazon.com/news/company-news/amazon-ceo-andy-jassy-on-generative-ai',
    summary: '贾西在亚马逊官方全员信中明确指出，随着生成式 AI 与智能体在公司广泛铺开并释放效率红利，预计未来几年亚马逊整体企业员工规模将会缩减。',
    evidenceQuote:
      'As we roll out more Generative AI and agents, it should change the way our work is done. We will need fewer people doing some of the jobs that are being done today, and more people doing other types of jobs. It\'s hard to know exactly where this nets out over time, but in the next few years, we expect that this will reduce our total corporate workforce as we get efficiency gains from using AI extensively across the company.',
    evidenceTranslation:
      '随着我们部署更多生成式 AI 和智能体，工作方式将会改变。某些现有岗位所需人数将减少，另一些新岗位则需要更多人。目前很难精确预估长期净值，但随着我们在全公司广泛使用 AI 获得效率提升，预计未来几年公司整体企业员工规模将会减少。',
    reasoningPremise: 'AI 智能体接管大量例行知识工作后，大型科技企业的人均产出上升将直接转化为组织编制收敛。',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2025-05-28',
    platform: 'interview',
    domainTag: '就业',
    sourceTitle: 'Axios 专访阿莫代伊：警告 AI 未来 1–5 年或冲击一半初级白领岗位',
    sourceUrl:
      'https://www.axios.com/2025/05/28/ai-jobs-white-collar-unemployment-anthropic',
    summary: '阿莫代伊在 Axios 专访中呼吁科技界与政府不要粉饰现实，警告 AI 在未来 1 至 5 年内可能冲击多达一半初级白领岗位，并把失业率推高至 10%–20%。',
    evidenceQuote:
      'wipe out half of all entry-level white-collar jobs — and spike unemployment to 10-20% in the next one to five years',
    evidenceTranslation:
      '在未来 1 到 5 年内，可能抹去一半的初级白领岗位，并使失业率飙升至 10% 到 20%。',
    reasoningPremise: '科技、金融、法律与咨询等行业的初级分析与文书工作高度结构化，最先受到前沿推理与编码模型替代冲击。',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Jamie Dimon',
    publishedAt: '2026-03-31',
    platform: 'interview',
    domainTag: '就业',
    sourceTitle: 'CBS News 专访戴蒙：30 年后下一代或实行 3.5 天工作制',
    sourceUrl:
      'https://www.cbsnews.com/news/jamie-dimon-artificial-intelligence-work-week/',
    summary: '戴蒙在接受 CBS 专访时预测，30 年后在 AI 生产力红利推动下，下一代可能每周只需工作三天半且寿命逼近百岁，但短期必须正视岗位冲击并提前开展再培训。',
    evidenceQuote:
      "I believe that 30 years from now... your kids are probably working three and a half days a week. They'll probably live to 100, and a lot of the diseases that afflicted a lot of us, they won't get.",
    evidenceTranslation:
      '我相信 30 年后……你们的孩子大概每周只需工作三天半，他们很可能会活到 100 岁，而且许多困扰我们这一代人的疾病他们都不会再得。',
    reasoningPremise: '长期技术进步会缩短工时并提升医疗福祉，但过渡期的结构性失业需要企业与政府协同转岗培训。',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2056,
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-04-22',
    platform: 'interview',
    domainTag: '就业',
    sourceTitle: '《财富》报道黄仁勋谈 AI 就业：你不会被 AI 取代，而是被会用 AI 的人取代',
    sourceUrl:
      'https://fortune.com/2026/04/22/jensen-huang-nvidia-ai-replace-workers-not-jobs/',
    summary: '黄仁勋指出，大多数职场人不会直接因为 AI 本身而失业，但会因为落后于那些率先掌握并善用 AI 工具提升生产力的同行而失去岗位。',
    evidenceQuote:
      "You're not going to lose your job to an AI, but you're going to lose your job to someone who uses AI.",
    evidenceTranslation: '你不会把工作输给人工智能，但你会把工作输给一个会使用人工智能的人。',
    reasoningPremise: 'AI 充当个人效率放大器，在同一岗位内部迅速拉开人与人之间的产出差距。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Geoffrey Hinton',
    publishedAt: '2025-12-28',
    platform: 'interview',
    domainTag: '就业',
    sourceTitle: '《财富》引述辛顿访谈：AI 2026 年将具备替代更多人类工作的能力',
    sourceUrl:
      'https://fortune.com/2025/12/28/geoffrey-hinton-godfather-of-ai-2026-prediction-human-worker-replacement/',
    summary: '辛顿在接受年底访谈时警告，AI 能力将在 2026 年继续快速跃升，并开始具备在更大范围内替代多种人类工作的能力。',
    evidenceQuote: 'replace many other jobs',
    evidenceTranslation: '替代许多其他工作岗位。',
    reasoningPremise: '长程推理与编程任务上的能力翻倍周期不断缩短，使常规脑力岗位面临更快替代压力。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Robin Li',
    publishedAt: '2026-05-14',
    platform: 'interview',
    domainTag: '就业',
    sourceTitle: 'Create 2026 百度 AI 开发者大会：李彦宏称最小生产力单元已变成“超级个体”（澎湃新闻）',
    sourceUrl: 'https://www.thepaper.cn/newsDetail_forward_33174389',
    summary: '李彦宏在 Create 2026 大会上提出，AI 正从模型时代进入应用与智能体时代，公司最小生产力单元已从“一个团队”演变为“一个人加一支智能体编队”的超级个体。',
    evidenceQuote:
      '以前，一个公司的最小生产力单元是一个团队。今天，最小生产力单元变成了一个超级个体，就是一个人加上一支智能体编队。',
    evidenceTranslation: null,
    reasoningPremise: '多智能体编排把原本需要跨职能协作完成的研发、内容与运营链路压缩到单个创作者或工程师手中。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },

  // ========================
  // 9. 补强工业制造与物流、电力与电网，并实现 60 位大佬 100% 多渠道覆盖
  // ========================
  {
    leaderName: 'Zhou Jian',
    publishedAt: '2026-09-01',
    platform: 'filing',
    domainTag: '工业制造与物流',
    sourceTitle: '优必选 2026 半年报业绩电话会：周剑重申 35–40 亿元全年营收目标（澎湃新闻实录）',
    sourceUrl: 'https://www.thepaper.cn/newsDetail_forward_33983268',
    summary: '优必选 2026 上半年全尺寸人形机器人面向工业制造与仓储物流等 B 端交付放量，董事长周剑在业绩电话会上重申对全年 35 亿至 40 亿元营收目标充满信心。',
    evidenceQuote: '面对营收预期，优必选董事长周剑在电话会上重申，对全年35亿元至40亿元的营收目标“仍然充满信心”。',
    evidenceTranslation: null,
    reasoningPremise: 'Walker S 系列在汽车与 3C 产线进入批量商业化交付，验证了工业制造与仓储物流是人形机器人率先兑现收入的主战场。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Tobias Meyer',
    publishedAt: '2026-05-15',
    platform: 'youtube',
    domainTag: '工业制造与物流',
    sourceTitle: 'YouTube：Quest Means Business 专访 DHL CEO 迈耶——“科技战胜关税”',
    sourceUrl: 'https://www.youtube.com/watch?v=nGEZ-xCANmA',
    summary: '迈耶在电视视频专访中总结全球物流格局为“科技战胜关税”，指出数据中心与科技硬件供应链正在强劲拉动航空货运与快递板块需求。',
    evidenceQuote:
      'This year I would say tech beats tariffs. We have seen quite some good demand for our business, but also across the industry, especially for the air freight and express segment driven by tech, by data centers especially.',
    evidenceTranslation:
      '今年我会形容为“科技战胜关税”。我们的业务乃至整个行业都看到了相当强劲的需求，尤其是由科技、特别是数据中心建设拉动的航空货运与快递板块。',
    reasoningPremise: '全球 AI 服务器、光模块与算力基建跨洲高速流转，成为对冲传统贸易关税摩擦的新增物流引擎。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Olivier Blum',
    publishedAt: '2025-06-16',
    platform: 'news',
    domainTag: '电力与电网',
    sourceTitle: '施耐德电气与英伟达欧洲合作公告：联合研发全球 AI 工厂供电设施（ESG News）',
    sourceUrl:
      'https://esgnews.com/schneider-electric-and-nvidia-partner-to-power-sustainable-ai-factory-infrastructure-across-europe/',
    summary: '布鲁姆表示，施耐德电气与英伟达不只是商业伙伴，双方研发团队正深度协同，共同开发支撑全球下一波 AI 工厂所需的供配电与冷却基础设施。',
    evidenceQuote:
      'Schneider Electric and NVIDIA are not just partners — our teams are driving advanced R&D, co-developing the infrastructure needed to power the next wave of AI factories globally.',
    evidenceTranslation:
      '施耐德电气与英伟达不只是合作伙伴——我们的团队正在推进前沿研发，共同开发为全球下一波 AI 工厂提供动力所需的基础设施。',
    reasoningPremise: '高密机柜与兆瓦级液冷要求电力架构、温控与芯片平台从设计之初联合定义。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Olivier Blum',
    publishedAt: '2026-02-10',
    platform: 'news',
    domainTag: '电力与电网',
    sourceTitle: '施耐德电气官网署名文章：布鲁姆谈《智能时代的物理基石是电力》',
    sourceUrl:
      'https://www.se.com/ww/en/insights/electricity-4-0/electrification/era-intelligence-built-electricity/',
    summary: '布鲁姆在署名文章中指出，人类已经步入智能时代，而它的物理地基正是电力——人工智能虽是数字形态，但必须运行在物理世界的电网与能源之上。',
    evidenceQuote:
      'We have entered the Era of Intelligence, and its physical foundation is electricity... AI may be digital. But it runs on the physical world.',
    evidenceTranslation:
      '我们已经进入了智能时代，而它的物理基础是电力……人工智能或许是数字化的，但它运行在物理世界之上。',
    reasoningPremise: '数据中心扩建与工业电气化叠加，电网可靠性、能效与配电现代化决定了 AI 扩展上限。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Fatih Birol',
    publishedAt: '2026-11-18',
    platform: 'youtube',
    domainTag: '电力与电网',
    sourceTitle: 'YouTube：IEA 署长比罗尔呼吁设定 2035 年全球电力占比达 35% 目标（DRM News）',
    sourceUrl: 'https://www.youtube.com/watch?v=i3IOTp6oeqU',
    summary: '比罗尔在国际气候大会发言中呼吁各国加速迈入“电力时代”，建议把“到 2035 年电力占全球最终能源消费比重提升至 35%”确立为全球核心目标。',
    evidenceQuote:
      'Global energy demand continued to increase in 2025 against a complex economic and geopolitical backdrop, with one trend unmistakeable: the expanding electrification of economies.',
    evidenceTranslation:
      '在复杂的经济和地缘政治背景下，2025 年全球能源需求继续增长，其中有一个无可置疑的趋势：各经济体的电气化进程正在持续扩大。',
    reasoningPremise: 'AI 数据中心、先进制造、电动车与供暖电气化共同推动电力成为全球能源体系的核心载体。',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    dateDetails: { kind: 'first_published' },
  },

  // ========================
  // 10. 补强薄弱核心中外大佬一手原声
  // ========================
  {
    leaderName: 'Pony Ma',
    publishedAt: '2026-01-26',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    sourceTitle: '腾讯 2025 年度员工大会：马化腾谈 AI 战略节奏与重点投入（界面新闻实录）',
    sourceUrl: 'https://www.jiemian.com/article/13935885.html',
    summary: '马化腾在员工大会上表示，每个企业基因与体质不同，腾讯的风格就是稳扎稳打，而在所有业务线中，目前唯一值得大力花钱投入的方向就是 AI。',
    evidenceQuote:
      '每个企业的基因不同、体质不同，腾讯的风格就是稳扎稳打。2025年是AI大年，腾讯的业务线中唯一花钱比较多、且目前唯一还值得大力投入的就是AI。',
    evidenceTranslation: null,
    reasoningPremise: '依托长青业务现金流保持战略定力，围绕核心产品竞争力与用户体验持续深耕 AI。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Pony Ma',
    publishedAt: '2026-11-17',
    platform: 'interview',
    domainTag: '软件',
    sourceTitle: '腾讯 28 周年司庆内部讲话：马化腾呼吁全员“陆战变海战”迎战 AI 浪潮（潮新闻实录）',
    sourceUrl: 'https://tidenews.com.cn/news.html?id=3616557',
    summary: '马化腾在腾讯 28 周年内部讲话中发出紧迫警示，称 AI 浪潮正在吞没看似稳固的传统业务山丘，号召全员“陆战变海战，陆军变海军”，迅速转变技能与打法。',
    evidenceQuote:
      '浪已经杀过来了。一些核心业务看起来地位稳固，但AI的进展飞快，远处的浪潮已经在吞没一个个山丘了，你不能还坐着欣赏。大家要着急，赶紧站起来准备新的打法，找到新的高地。陆战变海战，陆军变海军，大家都要搬运物资，转变技能，迅速上船应战。',
    evidenceTranslation: null,
    reasoningPremise: '互联网巨头从轻资产转向重算力与原生 AI 战场，唯有主动打破舒适区推动组织与技能转型才能守住护城河。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Robin Li',
    publishedAt: '2025-11-13',
    platform: 'news',
    domainTag: 'AI与世界模型',
    sourceTitle: '2025 百度世界大会主旨演讲《效果涌现》：李彦宏提出“倒金字塔”AI 产业结构（百度官网）',
    sourceUrl: 'https://home.baidu.com/home/index/news_detail/id/18045',
    summary: '李彦宏在 2025 百度世界大会指出，芯片拿走绝大部分价值的“正金字塔”不可持续，健康的 AI 生态必须是芯片之上的模型产生 10 倍价值、应用创造 100 倍价值的“倒金字塔”。',
    evidenceQuote:
      '什么是“倒金字塔”形的产业结构？就是说，芯片厂商不管赚多少钱，芯片之上的模型要产生10倍的价值，基于模型开发的应用要创造100倍的价值，这才是一个健康的产业生态。',
    evidenceTranslation: null,
    reasoningPremise: '底层算力本身不直接创造终端价值，只有通过规模化应用内化为行业生产力，整个 AI 产业链才能形成正循环。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Jack Ma',
    publishedAt: '2024-12-08',
    platform: 'interview',
    domainTag: 'AI与世界模型',
    sourceTitle: '蚂蚁集团 20 周年活动讲话：马云谈未来 20 年 AI 变革（东方财富实录）',
    sourceUrl: 'https://wap.eastmoney.com/a/202412083262183053.html',
    summary: '马云在蚂蚁集团 20 周年活动上表示，未来 20 年 AI 带来的巨大变革将超出所有人想象，AI 会改变一切，但这并不代表 AI 会决定一切，胜负仍取决于人类创造的独特价值。',
    evidenceQuote:
      '从今天来看，未来的20年，AI时代所带来的巨大的变革会超出所有人的想象，因为AI会是一个更加伟大的时代，AI会改变一切，但这并不代表AI会决定一切。',
    evidenceTranslation: null,
    reasoningPremise: '技术代际跃迁重塑基础设施与工具，但长期商业与社会价值归根结底由人文关怀与差异化创造力决定。',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2044,
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Jack Ma',
    publishedAt: '2025-04-11',
    platform: 'interview',
    domainTag: '生活',
    sourceTitle: '阿里云新财年启动会演讲：马云称高科技更应呵护人间烟火（新浪财经实录）',
    sourceUrl: 'https://finance.sina.com.cn/wm/2025-04-11/doc-inestzyc8551676.shtml',
    summary: '马云在阿里云内部交流中提出，高科技绝不只是征服星辰大海，更应该呵护人间烟火；科技人员的责任不是让 AI 取代人类，而是让 AI 更懂人类、服务人类。',
    evidenceQuote:
      '高科技绝不仅是征服星辰大海，更应该呵护人间烟火。科技人员的责任，不是让AI取代人类，而是让AI更懂人类、更好地服务人类。',
    evidenceTranslation: null,
    reasoningPremise: '普惠民生与日常生活体验是技术真正落地生根、赢得社会信任的最终标尺。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Howard Marks',
    publishedAt: '2026-02-26',
    platform: 'podcast',
    domainTag: '金融与资本配置',
    sourceTitle: '橡树资本官方音频备忘录：《AI Hurtles Ahead》',
    sourceUrl: 'https://www.oaktreecapital.com/insights/memo-podcast/ai-hurtles-ahead',
    summary: '马克斯在橡树资本官方音频备忘录中强调，人工智能绝非一阵短暂风潮，但投资者在看到其变革潜力的同时，必须审慎评估相关资产价格是否合理。',
    evidenceQuote:
      'AI is far from a fad, and investors must combine an appreciation of its transformative potential with discipline regarding the reasonableness of AI-related asset prices.',
    evidenceTranslation:
      '人工智能远非一阵短暂风潮，投资者必须把对其变革潜力的认知，与对 AI 相关资产价格合理性的纪律性评估结合起来。',
    reasoningPremise: '再伟大的技术革命，在二级市场与信贷周期中都可能因为过度乐观的估值与杠杆而孕育投资风险。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'C.C. Wei',
    publishedAt: '2026-06-04',
    platform: 'interview',
    domainTag: '半导体与算力基础设施',
    sourceTitle: '台积电 2026 股东大会实录：魏哲家称距离满足客户 AI 芯片需求仍需很长时间（Tom’s Hardware）',
    sourceUrl:
      'https://www.tomshardware.com/tech-industry/semiconductors/tsmc-ceo-c-c-wei-says-it-will-be-a-long-time-before-we-can-meet-customer-demand-tells-shareholders-that-he-will-keep-prices-stable-refrain-from-implementing-price-hikes',
    summary: '魏哲家在台积电股东大会上坦言，全球客户对 AI 芯片的需求持续远超产能供给，“距离我们能够满足客户需求还有很长一段时间”，但台积电仍将坚持稳健定价原则。',
    evidenceQuote: 'It will be a long time before we can meet customer demand.',
    evidenceTranslation: '距离我们能够满足客户需求，还有很长一段时间。',
    reasoningPremise: '先进制程与 CoWoS 先进封装建厂周期长达数年，而超大规模云厂商的 AI 资本开支仍在加速扩张。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'Mary Barra',
    publishedAt: '2026-09-10',
    platform: 'youtube',
    domainTag: '汽车与自动驾驶',
    sourceTitle: 'YouTube：《财富》Titans and Disruptors 专访通用汽车 CEO 玛丽·博拉',
    sourceUrl: 'https://www.youtube.com/watch?v=RSZSGa9if8k',
    summary: '博拉在视频专访中回应市场对电动车增速放缓的质疑，强调通用汽车的长期使命没有动摇，“我们依然认为电动车是最终归宿”。',
    evidenceQuote: "I don't think it's shifted our mission... We still think EVs are the endgame.",
    evidenceTranslation: '我不认为这改变了我们的使命……我们依然认为电动汽车是最终归宿。',
    reasoningPremise: '尽管短期受政策与补能节奏波动影响，但电池成本下降与软件定义汽车趋势决定了长期全面电动化方向。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
  {
    leaderName: 'John Ternus',
    publishedAt: '2026-09-09',
    platform: 'news',
    domainTag: '生活',
    sourceTitle: '苹果 2026 秋季发布会首秀：新任 CEO 约翰·特纳斯开场致辞（The Guardian 实录）',
    sourceUrl:
      'https://www.theguardian.com/technology/2026/sep/09/apple-product-showcase-ceo-john-ternus',
    summary: '特纳斯正式出任苹果 CEO 后的首场秋季发布会上表示，自己大半人生在苹果度过，至今每天仍被定义苹果的好奇心、创造力与对卓越的不懈追求所激励。',
    evidenceQuote:
      "I want to take a moment to express what an extraordinary privilege it is to represent the remarkable teams here at Apple. I've spent much of my life at this company, and I continue to be inspired every single day by the curiosity, invention and relentless pursuit of excellence that define Apple.",
    evidenceTranslation:
      '我想花一点时间表达，代表苹果公司这些卓越团队是一件多么非凡的荣幸。我大半人生都在这家公司度过，定义苹果的好奇心、创造力以及对卓越的不懈追求，每天依然在深深激励着我。',
    reasoningPremise: '硬件工程与软硬一体体验仍是苹果新任管理层延续产品主义的核心基因。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'spoken' },
  },
  {
    leaderName: 'Marc Raibert',
    publishedAt: '2023-09-07',
    platform: 'interview',
    domainTag: '具身智能',
    sourceTitle: '历史资料：TIME100 AI 专访马克·雷伯特——“机器人仍像烤面包机一样笨”',
    sourceUrl: 'https://time.com/collections/time100-ai/6308790/marc-raibert/',
    summary: '雷伯特一针见血地指出，尽管机器人肢体已足够敏捷，但在智能上仍“像烤面包机、门把手一样笨”，只能在高度预设的环境里照章办事，真正的突破在于赋予其环境理解能力。',
    evidenceQuote:
      "Robots are as dumb as toasters, they're as dumb as doorknobs... They do what you tell them to do, but you usually need a pretty well-defined environment in which they can do it.",
    evidenceTranslation:
      '机器人现在笨得就像烤面包机和门把手……它们只会照你的指令行事，而且通常还需要一个定义得非常清楚的环境才能完成任务。',
    reasoningPremise: '从运动控制走向认知智能与开放环境泛化，是波士顿动力之后新一代机器人研究的核心主线。',
    viewpointType: 'judgment',
    dateDetails: { kind: 'first_published' },
  },
];

