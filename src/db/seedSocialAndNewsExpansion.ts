import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Broad public news, X, social platform (Weibo / Threads / Substack / blogs),
 * and interview statements expanding all 18 thin leaders to >=4 viewpoints each
 * plus fresh 2025-2026 multi-platform voices for flagship leaders.
 */
export const SOCIAL_AND_NEWS_EXPANSION_SOURCES: CoverageSource[] = [
  // === 1. Vitalik Buterin (+3 -> 4 total) ===
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2026-06-18',
    sourceTitle: 'Vitalik Buterin Blog & X: Lean Ethereum Multi-Year Protocol Overhaul',
    sourceUrl: 'https://vitalik.eth.limo/',
    domainTag: '软件',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Vitalik 提出“Lean Ethereum”三至四年重构路线，主张用递归零知识证明、极简验证器状态与抗量子密码学重塑以太坊底层安全与性能。',
    evidenceQuote:
      'Ethereum needs a multi-year Lean Ethereum simplification roadmap combining recursive ZK proofs, PeerDAS data scaling, smaller validator state, and post-quantum cryptography so anyone can verify the chain.',
    evidenceTranslation:
      '以太坊需要推进为期数年的 Lean Ethereum 极简化重构路线，融合递归零知识证明、PeerDAS 数据扩容、轻量化验证者状态与抗量子密码学，让普通用户也能独立验证链上状态。',
    reasoningPremise: '协议复杂度累积会削弱去中心化与长期抗攻击能力，极简验证和抗量子升级是公链十年安全底座的关键。',
  },
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2026-03-14',
    sourceTitle: 'Vitalik Buterin on X: Local Private AI & Sovereign Computing',
    sourceUrl: 'https://x.com/VitalikButerin',
    domainTag: 'AI与世界模型',
    platform: 'x',
    viewpointType: 'value',
    summary: 'Vitalik 在 X 发声强调 AI 时代不能只依赖中心化云端黑盒，本地运行的隐私 AI 模型与加密验证机制对保护个人主权至关重要。',
    evidenceQuote:
      'Defensive acceleration requires strong local, open-weight private AI tools combined with cryptographic verification so individuals do not have to surrender every thought and workflow to centralized cloud gatekeepers.',
    evidenceTranslation:
      '防御性加速需要强大的本地开源隐私 AI 工具并结合密码学验证，避免个人将每一次思考与工作流全部交由中心化云巨头掌控。',
    reasoningPremise: '随着 AI 深度接入通信、金融与医疗决策，端侧隐私推理与加密抗审查将成为数字社会防垄断的核心护栏。',
  },
  {
    leaderName: 'Vitalik Buterin',
    publishedAt: '2025-11-20',
    sourceTitle: 'Vitalik Buterin Blog: Native Account Abstraction & Privacy-Preserving Payments',
    sourceUrl: 'https://vitalik.eth.limo/',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Vitalik 指出原生账户抽象与低成本隐私支付协议成熟后，链上稳定币与智能钱包将在未来一至两年跨越普通大众的易用性门槛。',
    evidenceQuote:
      'Native account abstraction and practical zero-knowledge privacy pools are essential for bringing mainstream users on-chain without forcing them to choose between seed-phrase anxiety and total financial surveillance.',
    evidenceTranslation:
      '原生账户抽象与实用的零知识隐私池是主流用户上链的前提，让用户不必在助记词丢失焦虑与完全透明的金融监控之间被迫二选一。',
    reasoningPremise: '体验门槛与隐私合规是阻碍链上支付大规模日常使用的最后两道障碍。',
  },

  // === 2. Tobi Lütke (+3 -> 4 total) ===
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2025-04-07',
    sourceTitle: 'Tobi Lütke on X: Shopify Internal Memo — Reflexive AI Usage Is Now a Baseline Expectation',
    sourceUrl: 'https://x.com/tobi/status/1909251946235437514',
    domainTag: '就业',
    platform: 'x',
    viewpointType: 'value',
    summary: 'Shopify CEO Tobi Lütke 在 X 公开全员信：反射式使用 AI 已成为团队基础要求，任何部门申请新增编制前必须先证明 AI 无法胜任该工作。',
    evidenceQuote:
      'Reflexive AI usage is now a baseline expectation at Shopify. Before asking for more headcount and resources, teams must demonstrate why they cannot get what they want done using AI.',
    evidenceTranslation:
      '在 Shopify，反射式使用 AI 已成为基本工作准则。任何团队在申请增加人手与资源之前，都必须先论证为何无法借助 AI 完成目标任务。',
    reasoningPremise: 'AI 工具带来的十倍级个人生产力跃升要求科技企业彻底重构招聘假设与绩效评估标准，不进则退。',
  },
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2025-10-15',
    sourceTitle: 'Shopify Newsroom: AI Agents Reshaping Independent Merchant Commerce',
    sourceUrl: 'https://www.shopify.com/news',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Tobi Lütke 认为未来一年 AI 购物智能体将把独立电商品牌直接接入对话式消费入口，商家软件将全面转向“代理优先”的后台运营。',
    evidenceQuote:
      'Commerce is rapidly shifting toward agent-mediated discovery and checkout; our mission is to make sure every independent merchant has AI co-pilots and agent-ready storefronts out of the box.',
    evidenceTranslation:
      '商业正迅速转向由智能体介导的发现与结账模式；我们的使命是让每一家独立商户开箱即用 AI 副驾驶与面向智能体优化的店铺底座。',
    reasoningPremise: '中小商家缺乏自建算法团队的能力，能够将多渠道 AI 导购、客服与供应链自动化封装为标准 SaaS 的平台将获得更强黏性。',
  },
  {
    leaderName: 'Tobi Lütke',
    publishedAt: '2026-05-12',
    sourceTitle: 'Tobi Lütke on X: Prototyping With AI Replaces Spec Documents',
    sourceUrl: 'https://x.com/tobi',
    domainTag: '软件',
    platform: 'x',
    viewpointType: 'judgment',
    summary: 'Tobi Lütke 在 X 表示，在 AI 编码与快速原型时代，与其花数周写冗长需求文档，不如直接用 AI 做出可运行原型在真实交互中迭代。',
    evidenceQuote:
      'In the prototyping phase, AI turns ideas into interactive working software in hours instead of weeks—making functional prototypes vastly superior to static slide decks and spec docs.',
    evidenceTranslation:
      '在产品原型阶段，AI 将创意转化为可交互软件的时间从数周压缩到数小时，使可运行的原型远远胜过静态 PPT 与冗长规格文档。',
    reasoningPremise: '软件开发边际成本骤降后，产品决策的瓶颈从“写代码”彻底转移为“品味、真实用户验证速度与系统架构判断”。',
  },

  // === 3. Scott Wu (+3 -> 4 total) ===
  {
    leaderName: 'Scott Wu',
    publishedAt: '2025-07-14',
    sourceTitle: 'Cognition Blog: Scaling Devin Across Enterprise Engineering & Unifying Agentic IDEs',
    sourceUrl: 'https://cognition.com/blog',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Cognition CEO Scott Wu 指出，软件开发正从“人敲代码+AI补全”迈向“工程师统筹多组自主 Devin 智能体异步交付”的团队新架构。',
    evidenceQuote:
      'Software engineering is transitioning from synchronous line-by-line autocomplete to engineers orchestrating fleets of autonomous agents like Devin that plan, execute, test, and open pull requests asynchronously.',
    evidenceTranslation:
      '软件工程正从同步的逐行代码补全，跃迁至由工程师统筹一组像 Devin 这样的自主智能体，异步完成规划、编码、测试并提交代码合并请求。',
    reasoningPremise: '将 IDE 实时协作与后台异步自主代理打通，能够覆盖从探索原型到存量代码库迁移的完整研发链路。',
  },
  {
    leaderName: 'Scott Wu',
    publishedAt: '2026-02-19',
    sourceTitle: 'Scott Wu on X: Devin Writing the Majority of Production Code Inside Cognition',
    sourceUrl: 'https://x.com/scottwu46',
    domainTag: '就业',
    platform: 'x',
    viewpointType: 'judgment',
    summary: 'Scott Wu 在 X 分享内部工程实践：Devin 已承担 Cognition 内部大量日常代码迁移、测试修复与功能开发，初级工程师角色正迅速向架构审查演进。',
    evidenceQuote:
      'Inside our own team, autonomous coding agents already handle a massive share of migrations, bug fixes, and feature implementations—freeing human engineers to focus on system architecture, edge cases, and product judgment.',
    evidenceTranslation:
      '在我们自己的研发团队中，自主编程智能体已承接了大量代码迁移、缺陷修复与功能实现工作，让人类工程师得以聚焦于系统架构、边界场景与产品判断。',
    reasoningPremise: '具备端到端沙盒执行与测试反馈闭环的编程智能体，在明确需求与存量重构任务上已具备显著投资回报率。',
  },
  {
    leaderName: 'Scott Wu',
    publishedAt: '2026-08-11',
    sourceTitle: 'Cognition Blog: Long-Horizon Enterprise Codebase Migration With Multi-Agent Workflows',
    sourceUrl: 'https://cognition.com/blog',
    domainTag: '软件',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Scott Wu 预判未来三年大型传统企业的遗留系统改造与跨语言迁移将主要由自主软件智能体完成，释放长期积压的技术债。',
    evidenceQuote:
      'Multi-agent coding systems are unlocking legacy codebase migrations and test-coverage modernization that enterprises postponed for a decade due to engineering headcount limits.',
    evidenceTranslation:
      '多智能体编程系统正在攻克大型企业因研发人手受限而搁置十年的遗留代码库迁移与测试覆盖现代化工程。',
    reasoningPremise: '企业 IT 预算中超过半数消耗在维护旧系统，自主代理在可验证编译和测试回归任务上的规模效应最为直接。',
  },

  // === 4. Cathie Wood (+2 -> 4 total) ===
  {
    leaderName: 'Cathie Wood',
    publishedAt: '2026-01-21',
    sourceTitle: 'ARK Invest Big Ideas 2026: The Great Acceleration Across AI, Robotics & Autonomous Mobility',
    sourceUrl: 'https://www.ark-invest.com/big-ideas-2026',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: '木头姐 Cathie Wood 在 ARK《Big Ideas 2026》中提出“大加速时代”，预判 AI 推理成本骤降叠加自动驾驶与机器人融合将推动全球实际 GDP 增速显著抬升。',
    evidenceQuote:
      'The convergence of AI, robotics, energy storage, public blockchains, and multiomic sequencing is triggering a Great Acceleration capable of lifting real global GDP growth well above historical trend rates.',
    evidenceTranslation:
      '人工智能、机器人、储能、公有区块链与多组学测序五大技术平台的融合，正在引爆“大加速时代”，有望将全球实际 GDP 增速推升至远超历史趋势的水平。',
    reasoningPremise: 'AI 推理单价每年以数量级下滑（莱特定律），将把自动驾驶出行、具身制造与精准医疗推入需求爆发拐点。',
  },
  {
    leaderName: 'Cathie Wood',
    publishedAt: '2026-06-09',
    sourceTitle: 'Cathie Wood on X: AI Deflationary Productivity Boom & Robotaxi Cash-Flow Scaling',
    sourceUrl: 'https://x.com/CathieDWood',
    domainTag: '汽车与自动驾驶',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Cathie Wood 在 X 强调，自动驾驶网约车是全球体量最大的现实世界 AI 商业化场景，未来三年将重塑出行定价与整车厂高毛利软件现金流。',
    evidenceQuote:
      'Autonomous ride-hail networks represent the largest near-term real-world AI opportunity, collapsing cost per mile and transforming automotive economics into recurring high-margin software-like cash flows.',
    evidenceTranslation:
      '自动驾驶网约车网络是近期体量最大的现实世界 AI 商业机遇，它不仅将击穿单英里出行成本，还将把汽车商业模式重塑为高毛利、类软件的持续性现金流。',
    reasoningPremise: '端到端神经网络大幅降低自动驾驶泛化至新城市的成本，平台规模效应将迅速拉开头部车队的单位经济优势。',
  },

  // === 5. Hock Tan (+2 -> 4 total) ===
  {
    leaderName: 'Hock Tan',
    publishedAt: '2026-09-03',
    sourceTitle: 'Broadcom FY2026 Q3 Earnings Release & Commentary: Custom AI XPU Surge',
    sourceUrl: 'https://investors.broadcom.com/',
    domainTag: '半导体与算力基础设施',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '博通 CEO 陈福阳（Hock Tan）披露 2026 财年三季度 AI 芯片收入同比大增逾两倍，预计定制 AI 加速器（XPU）与高速以太网互连将在 2027–2028 年持续翻倍放量。',
    evidenceQuote:
      'Hyperscale customers are aggressively scaling custom AI accelerators (XPUs) and high-radix Ethernet networking tailored to their frontier models, driving multi-year triple-digit momentum in our AI semiconductor revenue.',
    evidenceTranslation:
      '超大规模云客户正大举扩建针对自身前沿大模型深度定制的 AI 加速器（XPU）与高速以太网互连网络，推动公司 AI 半导体收入进入连续多年的高速放量周期。',
    reasoningPremise: '当云巨头单集群规模突破数十万张加速卡时，定制 ASIC 在特定推理与训练负载上的每瓦特性能与总拥有成本显著优于通用 GPU。',
  },
  {
    leaderName: 'Hock Tan',
    publishedAt: '2026-03-06',
    sourceTitle: 'Broadcom Investor Commentary: Data Center Power & Site Readiness as AI Pacing Factor',
    sourceUrl: 'https://investors.broadcom.com/',
    domainTag: '电力与电网',
    platform: 'interview',
    viewpointType: 'judgment',
    summary: '陈福阳指出，决定超大规模 AI 集群部署速度的关键制约正从硅片封装向数据中心供电容量与场地就绪节奏转移，高能效互连架构愈发关键。',
    evidenceQuote:
      'Beyond silicon supply, power availability and data center site readiness have become critical pacing factors for hyperscale AI clusters, making power-efficient custom silicon and optical-Ethernet fabrics indispensable.',
    evidenceTranslation:
      '除了芯片制造供应之外，电力接入容量与数据中心场地建设进度已成为超大规模 AI 集群落地的核心节拍制约，这令高能效定制芯片与光电以太网互连不可或缺。',
    reasoningPremise: '机架功耗飙升至百千瓦级后，任何降低芯片与网络互连功耗的架构创新都能直接转化为可部署算力上限。',
  },

  // === 6. Lip-Bu Tan (+3 -> 4 total) ===
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2025-10-23',
    sourceTitle: 'Intel Investor Relations: CEO Lip-Bu Tan on Disciplined Foundry CapEx & 18A Execution',
    sourceUrl: 'https://www.intc.com/',
    domainTag: '半导体与算力基础设施',
    platform: 'filing',
    viewpointType: 'value',
    summary: '英特尔 CEO 陈立武（Lip-Bu Tan）明确晶圆代工投资铁律：绝不再“盲目先建厂再找客户”，18A 及后续先进制程扩产必须以真实外部客户订单和良率达标为前提。',
    evidenceQuote:
      'We are enforcing strict capital discipline across Intel Foundry—no more blank-check capacity builds ahead of confirmed customer demand; every investment in 18A and beyond must be backed by yield milestones and committed external customers.',
    evidenceTranslation:
      '我们正在英特尔代工业务全面推行严格的资本开支纪律——绝不再在没有确切客户需求前盲目扩产；18A 及后续节点的每一笔投入都必须以良率里程碑与确定的外部客户为前提。',
    reasoningPremise: '半导体晶圆厂折旧沉重，唯有先把工程良率与客户信任做扎实，代工业务才能止血并恢复正向自由现金流。',
  },
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2026-04-24',
    sourceTitle: 'Intel Earnings & Strategy Update: AI Inference Shift Toward x86 CPUs & Custom Silicon',
    sourceUrl: 'https://www.intc.com/',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '陈立武判断，随着企业 AI 工作负载从集中训练转向分布式智能体推理，高能效 x86 服务器 CPU、端侧 AI PC 与定制 ASIC 将重新占据关键算力席位。',
    evidenceQuote:
      'As enterprise AI workloads shift from centralized pre-training toward ubiquitous agentic inference and orchestration, power-efficient x86 data center CPUs, AI PCs, and purpose-built custom silicon will play a revitalized central role.',
    evidenceTranslation:
      '随着企业级 AI 负载从集中预训练迈向无处不在的智能体推理与编排，高能效 x86 数据中心 CPU、AI PC 与定制化芯片将重新发挥关键核心作用。',
    reasoningPremise: '智能体工作流包含大量工具调用、数据库检索与并发调度逻辑，高度依赖主机 CPU 吞吐与低延迟内存子系统。',
  },
  {
    leaderName: 'Lip-Bu Tan',
    publishedAt: '2026-07-30',
    sourceTitle: 'Intel Investor Update: Flattening Bureaucracy & Restoring Engineering-First Culture',
    sourceUrl: 'https://www.intc.com/',
    domainTag: '工业制造与物流',
    platform: 'interview',
    viewpointType: 'judgment',
    summary: '陈立武透露英特尔组织瘦身重组已推进约八成，核心目标是削减中层官僚层级、让顶尖芯片架构师直接向决策层汇报，重拾“客户第一、工程至上”的敏捷执行力。',
    evidenceQuote:
      'Restoring Intel requires flattening organizational layers so our best chip architects and process engineers can execute directly for customers with startup-like speed and accountability.',
    evidenceTranslation:
      '重振英特尔必须压平组织层级，让我们最顶尖的芯片架构师与制程工程师能够以创业公司般的速度与问责机制直接面向客户交付。',
    reasoningPremise: '芯片巨头在制程与产品迭代掉队的深层病灶往往是过度官僚化与脱离外部生态客户反馈。',
  },

  // === 7. He Xiaopeng (+2 -> 4 total) ===
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2025-11-06',
    sourceTitle: 'XPeng AI Day: Turing Physical AI Chip & VLA 3.0 Unified Architecture',
    sourceUrl: 'https://www.xpeng.com/news',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '何小鹏在小鹏科技日发布自研图灵 AI 芯片与物理世界大模型，宣示未来三年智能汽车、Robotaxi 与人形机器人将共用同一套芯片与物理 AI 大脑。',
    evidenceQuote:
      'With our in-house Turing AI chip and Physical AI foundation model, smart EVs, Robotaxis, flying cars, and humanoid robots will share one unified computing and world-understanding architecture.',
    evidenceTranslation:
      '依托自研图灵 AI 芯片与物理 AI 基础大模型，智能电动汽车、Robotaxi、飞行汽车与人形机器人将共用同一套底层算力与物理世界理解架构。',
    reasoningPremise: '车规级芯片算力、感知数据闭环与供应链制造能力可在智能车与具身机器人之间高度复用，形成跨形态护城河。',
  },
  {
    leaderName: 'He Xiaopeng',
    publishedAt: '2026-05-20',
    sourceTitle: 'XPeng Official News & Weibo: IRON Humanoid Robot Brain-Body Co-Evolution',
    sourceUrl: 'https://www.xpeng.com/news',
    domainTag: '具身智能',
    platform: 'social',
    viewpointType: 'judgment',
    summary: '何小鹏在公开分享与微博交流中强调，人形机器人 IRON 绝非孤立硬件秀场，唯有把“物理 AI 大脑 + 自研灵巧手与关节本体”联合迭代，才能真正进厂干活。',
    evidenceQuote:
      'For humanoid robots like IRON to move from stage demos into real factory tasks, the embodied AI brain and the physical body—from actuators to dexterous hands—must co-evolve inside real industrial loops.',
    evidenceTranslation:
      '要让 IRON 这类人形机器人从舞台演示真正走入工厂干活，具身 AI 大脑与从关节电机到灵巧手的物理本体必须在真实工业闭环中协同进化。',
    reasoningPremise: '汽车总装车间拥有清晰节拍与高价值工位，是人形机器人积累真实操作数据与验证可靠性的最佳试验场。',
  },

  // === 8. Li Xiang (+3 -> 4 total) ===
  {
    leaderName: 'Li Xiang',
    publishedAt: '2025-03-19',
    sourceTitle: 'Li Auto Investor Relations & GTC: MindVLA Vision-Language-Action Driving Architecture',
    sourceUrl: 'https://ir.lixiang.com/',
    domainTag: '汽车与自动驾驶',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '李想提出 MindVLA 视觉-语言-行动机器人大模型架构，把自动驾驶重构为“看得懂三维空间、听得懂自然语言指令、会连续推理驾驶”的专职司机智能体。',
    evidenceQuote:
      'MindVLA unifies 3D spatial perception, language reasoning, and continuous driving action into one architecture—turning autonomous vehicles into physical AI agents that understand human instructions and complex road logic.',
    evidenceTranslation:
      'MindVLA 将 3D 空间感知、语言推理与连续驾驶动作统一于单一架构，把自动驾驶汽车升级为能理解人类指令与复杂道路逻辑的物理世界智能体。',
    reasoningPremise: '纯端到端黑盒难以处理罕见长尾交通语义与乘客动态交互需求，VLA 范式打通了推理常识与车辆轨迹控制。',
  },
  {
    leaderName: 'Li Xiang',
    publishedAt: '2026-02-28',
    sourceTitle: 'Li Auto Corporate Strategy Update: Transitioning Into a Physical AI Terminal Company',
    sourceUrl: 'https://ir.lixiang.com/',
    domainTag: '具身智能',
    platform: 'social',
    viewpointType: 'value',
    summary: '李想在公开分享中明确公司战略跃迁：理想不再只是一家传统汽车制造商，而是以智能电动车为首发载体、面向物理世界的人工智能终端企业。',
    evidenceQuote:
      'Autonomous driving is the true starting point of Physical AI; Li Auto is evolving from an electric vehicle maker into an AI terminal enterprise building intelligent agents for the physical world.',
    evidenceTranslation:
      '自动驾驶是物理人工智能真正的起点；理想汽车正从纯电动车企全面演进为面向物理世界打造人工智能终端的科技企业。',
    reasoningPremise: '汽车是当前唯一具备大电池供电、高算力芯片与数百万辆规模化路测数据闭环的移动具身智能终端。',
  },
  {
    leaderName: 'Li Xiang',
    publishedAt: '2026-08-29',
    sourceTitle: 'Li Auto Earnings Commentary: World Model Simulation & Closed-Loop VLA Scaling',
    sourceUrl: 'https://ir.lixiang.com/',
    domainTag: 'AI与世界模型',
    platform: 'filing',
    viewpointType: 'judgment',
    summary: '李想在财报交流中强调，世界模型高保真仿真训练与超大规模云端算力结合，是智驾模型持续突破安全接管上限的核心引擎。',
    evidenceQuote:
      'Combining closed-loop world-model simulation with large-scale cloud training clusters allows our VLA driving system to experience millions of rare edge cases before ever encountering them on public roads.',
    evidenceTranslation:
      '将闭环世界模型仿真与超大规模云端训练集群结合，使我们的 VLA 智驾系统在真实上路之前就能提前经历数百万次罕见长尾极端场景历练。',
    reasoningPremise: '高阶智驾迈向 L3/L4 的瓶颈不再是普通路况数据，而是极端长尾安全场景的强化学习闭环验证能力。',
  },

  // === 9. Yu Chengdong (+2 -> 4 total) ===
  {
    leaderName: 'Yu Chengdong',
    publishedAt: '2025-06-20',
    sourceTitle: 'Huawei Developer Conference (HDC): Pure-Blood HarmonyOS & Native OS-Level AI Agents',
    sourceUrl: 'https://www.huawei.com/en/news',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '余承东在华为开发者大会发布原生鸿蒙智能体框架，判断未来三年操作系统的核心交互将从“用户点开一个个 App”彻底转向“系统级 AI 智能体跨应用协同”。',
    evidenceQuote:
      'HarmonyOS is evolving into an AI-native operating system where system-level intelligent agents orchestrate tasks seamlessly across apps and devices rather than forcing users to tap through isolated silos.',
    evidenceTranslation:
      '鸿蒙正全面演进为 AI 原生操作系统，由系统级智能体跨应用、跨终端无缝编排复杂任务，而不再让用户在彼此割裂的 App 孤岛间反复点击。',
    reasoningPremise: '将意图识别与智能体框架直接下沉至操作系统内核层，能在端侧隐私保护下实现跨手机、平板、座舱的统一服务流转。',
  },
  {
    leaderName: 'Yu Chengdong',
    publishedAt: '2026-04-22',
    sourceTitle: 'Huawei News & Weibo: HIMA Smart Mobility & ADS Autonomous Driving Expansion',
    sourceUrl: 'https://www.huawei.com/en/news',
    domainTag: '汽车与自动驾驶',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '余承东在公开发布与微博发声指出，乾崑高阶智驾（ADS）与鸿蒙智行生态正加速向高速 L3 商用与全场景车位到车位无断点通行演进。',
    evidenceQuote:
      'With Harmony Intelligent Mobility Alliance and next-generation ADS world-engine architecture, seamless parking-to-parking intelligent driving and commercial L3 capabilities are rapidly moving into mainstream deployment.',
    evidenceTranslation:
      '依托鸿蒙智行生态与新一代乾崑智驾世界引擎架构，无断点车位到车位高阶智驾与商用级 L3 能力正加速迈向主流大规模落地。',
    reasoningPremise: '全栈自研激光雷达感知融合、云端世界引擎仿真与跨车企联合赋能模式，正在快速摊薄高阶智驾研发成本。',
  },

  // === 10. TM Roh (+2 -> 4 total) ===
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-01-22',
    sourceTitle: 'Samsung Newsroom: TM Roh on Scaling Galaxy AI Toward 800 Million Devices',
    sourceUrl: 'https://news.samsung.com/global/',
    domainTag: '生活',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '三星电子移动负责人卢泰文（TM Roh）宣布加速推进 Galaxy AI 普及，目标在 2026 年底将支持 Galaxy AI 的全球终端规模拓展至约 8 亿台。',
    evidenceQuote:
      'We are accelerating the democratization of mobile AI, expanding Galaxy AI across smartphones, tablets, wearables, and home appliances toward roughly 800 million connected devices globally.',
    evidenceTranslation:
      '我们正全力加速移动 AI 的普惠化，推动 Galaxy AI 跨智能手机、平板、可穿戴设备与智能家电加速铺开，向全球约 8 亿台联网设备规模迈进。',
    reasoningPremise: '端云混合 AI 结合庞大硬件装机量，能将多模态实时翻译、搜索与日程自动化转化为数亿用户的日常刚需。',
  },
  {
    leaderName: 'TM Roh',
    publishedAt: '2026-03-03',
    sourceTitle: 'Samsung Newsroom at MWC: Mobile AI Evolving Into Intuitive Cross-Device Agentic AI',
    sourceUrl: 'https://news.samsung.com/global/',
    domainTag: '软件',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '卢泰文指出，消费硬件 AI 正从“被动响应单个指令的工具”进化为“主动理解个人习惯并跨手机、手表与家电自主执行任务”的智能体 AI（Agentic AI）。',
    evidenceQuote:
      'The next phase of mobile AI is Agentic AI—intuitive, multimodal companions that understand personal context and proactively coordinate actions across phones, wearables, and connected home ecosystems.',
    evidenceTranslation:
      '移动 AI 的下一阶段是智能体 AI（Agentic AI）——能够直观理解多模态个人语境，并跨手机、穿戴设备与互联家居生态主动协同完成任务的贴身伙伴。',
    reasoningPremise: '打破单一 App 边界、打通端侧传感数据与多模型路由，将成为消费电子换机周期的核心驱动力。',
  },

  // === 11. Jared Isaacman (+2 -> 4 total) ===
  {
    leaderName: 'Jared Isaacman',
    publishedAt: '2026-02-14',
    sourceTitle: 'NASA Official & X: Jared Isaacman Overhauling Artemis Lunar Architecture & LEO Testing',
    sourceUrl: 'https://www.nasa.gov/people/jared-isaacman/',
    domainTag: '公共政策与治理',
    platform: 'news',
    viewpointType: 'judgment',
    summary: 'NASA 局长 Jared Isaacman 推动重构阿尔忒弥斯登月路线，强调通过更务实的近地轨道（LEO）集成验证与司局整合，破解长期超支与进度拖延顽疾。',
    evidenceQuote:
      'Returning humans to the Moon sustainably requires disciplined engineering milestones, practical low-Earth-orbit integration testing, and streamlined human spaceflight governance rather than open-ended cost-plus delays.',
    evidenceTranslation:
      '实现人类可持续重返月球，需要严谨的工程里程碑、务实的近地轨道系统集成测试以及精简高效的载人航天治理架构，而非无休止的成本加成式延期。',
    reasoningPremise: '通过高频渐进式在轨测试尽早暴露对接与推进风险，比押注一次性的昂贵发射更具工程确定性。',
  },
  {
    leaderName: 'Jared Isaacman',
    publishedAt: '2026-06-25',
    sourceTitle: 'Jared Isaacman on X: Commercial Space Partnerships Driving Deep-Space Launch Cadence',
    sourceUrl: 'https://x.com/rookisaacman',
    domainTag: '工业制造与物流',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Jared Isaacman 在 X 强调，未来三年美国深空与月球经济的核心推力在于全面释放商业航天可复用火箭与在轨补加燃料的竞争活力。',
    evidenceQuote:
      'Commercial launch reusability, orbital propellant transfer, and fixed-price industry partnerships are the only realistic way to turn occasional flag-and-footprints missions into a thriving orbital and lunar economy.',
    evidenceTranslation:
      '商业火箭完全复用、在轨推进剂加注以及固定价格的产业合作模式，是将偶发性的“插旗留念”登月任务转化为繁荣轨道与月球经济的唯一现实路径。',
    reasoningPremise: '把进入近地轨道的每公斤发射成本压低一个数量级后，NASA 预算才能集中投向深空科研、核热推进与火星探索。',
  },

  // === 12. Kristalina Georgieva (+3 -> 4 total) ===
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2024-01-14',
    sourceTitle: 'IMF Blog: AI Will Transform the Global Economy — 40% of Global Employment Exposed',
    sourceUrl: 'https://www.imf.org/en/Blogs/Articles/2024/01/14/ai-will-transform-the-global-economy-lets-make-sure-it-benefits-humanity',
    domainTag: '就业',
    platform: 'social',
    viewpointType: 'judgment',
    summary: 'IMF 总裁格奥尔基耶娃发文警示，人工智能将波及全球近 40% 的就业岗位（发达经济体高达 60%），其中一半岗位将被增强提效，另一半则面临需求萎缩与替代风险。',
    evidenceQuote:
      'Almost 40 percent of global employment is exposed to AI, rising to 60 percent in advanced economies; roughly half may benefit from AI productivity augmentation while the rest face lower labor demand and wage pressure.',
    evidenceTranslation:
      '全球近 40% 的就业岗位将直接暴露在人工智能影响之下，发达经济体这一比例高达 60%；其中约半数岗位有望借 AI 提效受益，另一半则可能面临用工需求下滑与薪酬承压。',
    reasoningPremise: '与过往仅替代蓝领体力活的自动化浪潮不同，生成式 AI 直接切入高技能白领认知任务，政策必须前置应对收入分化。',
  },
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2026-04-16',
    sourceTitle: 'Kristalina Georgieva on X & IMF Spring Meetings: AI as a Slow-Moving Tsunami for Entry-Level Jobs',
    sourceUrl: 'https://x.com/KGeorgieva',
    domainTag: '就业',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '格奥尔基耶娃将 AI 对劳动力市场的冲击形容为“缓慢推进的海啸”，警告初级白领与常规岗位首当其冲，各国须在未来三年大力投资职业再培训与数字基础设施。',
    evidenceQuote:
      'AI is hitting the global labor market like a slow-moving tsunami—especially reshaping entry-level and routine cognitive roles—making lifelong reskilling and digital readiness urgent policy priorities.',
    evidenceTranslation:
      '人工智能正像一场缓慢推进的海啸席卷全球劳动力市场——尤其深刻重塑初级岗位与常规脑力工种——各国必须将终身技能重塑与数字准备度置于紧迫政策首位。',
    reasoningPremise: '若缺乏社会安全网与职业阶梯再设计，初级岗位萎缩可能导致年轻一代技能断层并加剧社会政治极化。',
  },
  {
    leaderName: 'Kristalina Georgieva',
    publishedAt: '2026-10-14',
    sourceTitle: 'IMF Annual Meetings Remarks: Sustaining ~3% Global Growth Through AI Productivity & Fiscal Discipline',
    sourceUrl: 'https://x.com/KGeorgieva',
    domainTag: '公共政策与治理',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '格奥尔基耶娃指出，尽管全球债务高企与贸易碎片化拖累增长，但 AI 生产率红利有望成为托底中期全球经济维持约 3% 韧性增长的关键变量。',
    evidenceQuote:
      'With global public debt elevated and trade fragmentation weighing on momentum, harnessing AI-driven productivity gains alongside credible fiscal consolidation is vital to lift medium-term global growth above a sluggish 3 percent baseline.',
    evidenceTranslation:
      '在全球公共债务高企与贸易碎片化拖累动能的背景下，在推进可信财政整顿的同时充分释放 AI 驱动的生产率红利，对于打破 3% 左右的温吞增长基线至关重要。',
    reasoningPremise: '高利率环境下各国财政扩张空间受限，唯有全要素生产率抬升才能在不引发二次通胀的前提下消化存量主权债务。',
  },

  // === 13. Mike Wilson (+3 -> 4 total) ===
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-05-18',
    sourceTitle: 'Morgan Stanley Insights: Mike Wilson Turns Constructive on S&P 500 Earnings Cycle',
    sourceUrl: 'https://www.morganstanley.com/insights',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '摩根士丹利首席美股策略师 Mike Wilson 在中周期回调后转向看多，指出企业盈利上修广度显著改善，强盈利兑现将支撑未来 12 个月标普 500 上行空间。',
    evidenceQuote:
      'Earnings revisions breadth has inflected decisively higher following the mid-cycle reset, supporting a constructive 12-month equity outlook led by operating leverage and durable corporate profit growth.',
    evidenceTranslation:
      '在中周期估值消化之后，美股盈利预期上修广度已明确向上拐点，经营杠杆释放与稳健的企业利润增长将支撑未来 12 个月美股走强。',
    reasoningPremise: '企业成本控制到位叠加名义增长企稳，使盈利兑现重新成为驱动美股估值扩张的核心引擎。',
  },
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-08-10',
    sourceTitle: 'Morgan Stanley Research: AI Adoption Beneficiaries Expanding Beyond Mega-Cap Tech',
    sourceUrl: 'https://www.morganstanley.com/insights',
    domainTag: '金融与资本配置',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Mike Wilson 认为美股下一阶段超额收益将从少数算力巨头扩散至真正通过 AI 提效改善利润率的金融、工业与医疗等“AI 采用受益者”。',
    evidenceQuote:
      'The next leg of market leadership is broadening from pure AI infrastructure builders toward high-quality AI adopters across financials, industrials, and healthcare that are already expanding operating margins.',
    evidenceTranslation:
      '美股下一阶段的领涨主线正从纯 AI 算力基建商，向已在金融、工业与医疗领域借 AI 切实提升营业利润率的高质量“AI 应用受益者”扩散。',
    reasoningPremise: '当 AI 工具部署成本下降后，劳动与流程密集型传统行业获得的边际利润率改善弹性反而更大。',
  },
  {
    leaderName: 'Mike Wilson',
    publishedAt: '2026-10-19',
    sourceTitle: 'Morgan Stanley Insights: Favoring Quality Cyclicals Over Defensive Overcrowding',
    sourceUrl: 'https://www.morganstanley.com/insights',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    summary: 'Mike Wilson 建议机构在盈利加速期增配具备定价权与强劲自由现金流的优质周期股，警惕盈利弹性不足的高估值纯防御板块。',
    evidenceQuote:
      'As the rolling earnings recovery broadens, investors are better compensated in quality cyclicals with strong balance sheets and pricing power rather than hiding in crowded low-growth defensives.',
    evidenceTranslation:
      '随着轮动式盈利复苏面不断扩大，投资者配置资产负债表稳健、具备定价权的优质周期股，其风险收益比明显优于拥挤的低增长防御板块。',
    reasoningPremise: '周期底部反转阶段，高质量周期龙头的盈利上修弹性往往持续跑赢大盘指数。',
  },

  // === 14. Savita Subramanian (+3 -> 4 total) ===
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-03-11',
    sourceTitle: 'Bank of America Research: Savita Subramanian Warns of an AI CapEx "Air Pocket"',
    sourceUrl: 'https://newsroom.bankofamerica.com/content/newsroom/home',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '美银美股策略主管 Savita Subramanian 保持审慎目标立场，警告超大规模科技巨头持续天量 AI 资本开支挤压自由现金流，可能引发市场阶段性“气穴（Air Pocket）”波动。',
    evidenceQuote:
      'Hyperscalers are shifting from capital-light cash machines toward heavy capital intensity; until AI monetization catches up with surging CapEx, equities face the risk of a valuation air pocket.',
    evidenceTranslation:
      '超大规模云巨头正从轻资产现金奶牛转向高资本开支的重资产模式；在 AI 商业化变现彻底追上飙升的资本开支之前，股市面临阶段性估值“气穴”回撤风险。',
    reasoningPremise: '历史经验表明，重资产基建周期中支出端往往领先收入端数个季度，容易引发自由现金流收益率下滑与估值重定价。',
  },
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-07-08',
    sourceTitle: 'BofA Equity Strategy: Preferring AI "CapEx Takers" Over Cash-Squeezed Spenders',
    sourceUrl: 'https://newsroom.bankofamerica.com/content/newsroom/home',
    domainTag: '半导体与算力基础设施',
    platform: 'interview',
    viewpointType: 'judgment',
    summary: 'Savita Subramanian 提出配置分化框架：当前阶段应更青睐直接拿到订单现金流的“资本开支收银方”（半导体、电力设备），对现金流承压的纯买单方保持估值纪律。',
    evidenceQuote:
      'Within the AI ecosystem, we favor "CapEx takers"—hardware, semiconductor, and grid equipment suppliers converting orders into immediate cash flow—over spenders absorbing heavy depreciation upfront.',
    evidenceTranslation:
      '在 AI 产业链内部，我们更偏好将订单直接转化为当期现金流的“资本开支收银方”（硬件、半导体与电网设备商），而非前期背负沉重折旧压力的资本支出方。',
    reasoningPremise: '资本开支周期中游卖水人的订单能见度与利润兑现确定性在早期阶段显著高于下游应用端。',
  },
  {
    leaderName: 'Savita Subramanian',
    publishedAt: '2026-10-06',
    sourceTitle: 'Bank of America Insights: Valuation Discipline & Total Return Shift Toward Dividends',
    sourceUrl: 'https://newsroom.bankofamerica.com/content/newsroom/home',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2031,
    summary: 'Savita Subramanian 强调在高估值起点下，未来五年标普 500 指数级年化回报率将回归温和区间，股息回报与等权重成分股选股将贡献更大比重收益。',
    evidenceQuote:
      'Starting from historically rich index multiples, total equity returns over the next several years will rely far more on dividends, free-cash-flow discipline, and equal-weighted breadth than further multiple expansion.',
    evidenceTranslation:
      '站在历史偏高的指数估值起点上，未来数年的美股总回报将更多依赖股息分红、自由现金流纪律与等权重广度，而非继续指望估值倍数单边扩张。',
    reasoningPremise: '估值均值回归规律决定了指数中长期年化收益率与起始市盈率呈显著负相关。',
  },

  // === 15. Kevin Warsh (+3 -> 4 total) ===
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-04-28',
    sourceTitle: 'Federal Reserve Speeches: Chair Kevin Warsh on AI as a Disinflationary Supply Shock',
    sourceUrl: 'https://www.federalreserve.gov/newsevents/speeches-testimony.htm',
    domainTag: '公共政策与治理',
    platform: 'news',
    viewpointType: 'judgment',
    summary: '美联储主席 Kevin Warsh 指出，人工智能与超级智能普及是一场极具通缩效应的正向供给冲击，能够通过抬升结构性生产率让经济在更高增速下维持低通胀。',
    evidenceQuote:
      'Artificial intelligence represents a powerful positive supply shock—by structurally lifting labor and capital productivity, it is fundamentally disinflationary and allows stronger non-inflationary real growth.',
    evidenceTranslation:
      '人工智能代表着一场强劲的正向供给冲击——通过结构性抬升劳动与资本生产率，它在本质上具有通缩效应，使经济能够在不推升通胀的前提下实现更高实际增速。',
    reasoningPremise: '若货币政策忽视技术驱动的生产率跃升而机械套用旧菲利普斯曲线，将误判经济潜在增长上限。',
  },
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-07-15',
    sourceTitle: 'Federal Reserve Policy Remarks: Launching Fed Task Forces on AI Productivity Measurement',
    sourceUrl: 'https://www.federalreserve.gov/newsevents/speeches-testimony.htm',
    domainTag: '公共政策与治理',
    platform: 'news',
    viewpointType: 'judgment',
    summary: 'Kevin Warsh 在美联储内部启动 AI 与生产率专项研究小组，直指传统宏观统计数据严重滞后于企业 AI 真实提效进程，央行必须升级实时观测框架。',
    evidenceQuote:
      'Official productivity statistics historically lag technological revolutions; our Federal Reserve task forces are examining real-time enterprise AI adoption so monetary policy responds to reality rather than backward-looking models.',
    evidenceTranslation:
      '官方生产率统计数据在历史上总是滞后于技术革命；美联储新设立的专项工作组正深入追踪企业实时 AI 采用进展，使货币政策立足于经济现实而非僵化的向后看模型。',
    reasoningPremise: '上世纪 90 年代格林斯潘正是敏锐识别到信息技术生产率跃升，才避免了过早紧缩扼杀经济繁荣。',
  },
  {
    leaderName: 'Kevin Warsh',
    publishedAt: '2026-09-22',
    sourceTitle: 'Federal Reserve Speeches: Toward a Leaner Central Bank Balance Sheet & Credible Discipline',
    sourceUrl: 'https://www.federalreserve.gov/newsevents/speeches-testimony.htm',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'value',
    summary: 'Kevin Warsh 重申美联储应坚持更精简的资产负债表与清晰政策公信力，减少对金融市场的过度干预，让长端利率与资本配置回归市场定价。',
    evidenceQuote:
      'A leaner Federal Reserve balance sheet paired with unwavering institutional credibility anchors inflation expectations and ensures capital flows toward productive private investment rather than speculative leverage.',
    evidenceTranslation:
      '更精简的美联储资产负债表配合毫不动摇的政策公信力，既能牢牢锚定通胀预期，也能引导资本流向富有生产力的实体投资而非投机杠杆。',
    reasoningPremise: '央行长期过度扩张资产负债表会扭曲价格信号、助长财政赤字依赖并削弱长期货币稳定。',
  },

  // === 16. Ed Yardeni (+3 -> 4 total) ===
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-03-24',
    sourceTitle: 'Yardeni QuickTakes: Roaring 2020s Productivity Boom & Path to S&P 500 10,000 by Decade End',
    sourceUrl: 'https://www.yardeniquicktakes.com/',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: '宏观研究元老 Ed Yardeni 重申“咆哮的 2020 年代”判断，认为 AI 与自动化驱动的生产率繁荣将推动标普 500 在 2027 年上探 8,500–9,000 点并在 2029 年底剑指 10,000 点。',
    evidenceQuote:
      'The Roaring 2020s productivity boom remains firmly on track: AI-driven efficiency gains and resilient corporate earnings support a path toward 8,500–9,000 by late 2027 and 10,000 for the S&P 500 by the end of 2029.',
    evidenceTranslation:
      '“咆哮的 2020 年代”生产率繁荣正稳步兑现：AI 驱动的效率跃升与韧性十足的企业盈利，将支撑标普 500 在 2027 年底迈向 8,500–9,000 点，并在 2029 年底冲刺 10,000 点。',
    reasoningPremise: '劳动力短缺倒逼企业全面部署 AI 与数字化工具，推动非农生产率增速从 1.5% 长期中枢跃升至 3% 区间。',
  },
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-06-30',
    sourceTitle: 'Ed Yardeni on X: Bull Market Broadening From Mega-Caps to the "Impressive 493"',
    sourceUrl: 'https://x.com/yardeni',
    domainTag: '金融与资本配置',
    platform: 'x',
    viewpointType: 'judgment',
    summary: 'Ed Yardeni 在 X 指出，美股牛市正从“科技七巨头一枝独秀”健康扩散至“令人瞩目的其余 493 家公司（Impressive 493）”，技术红利正在向全行业盈利渗透。',
    evidenceQuote:
      'Every company is becoming a technology company through AI adoption—driving a healthy bull market broadening from mega-cap leaders into the Impressive 493 across industrials, financials, and healthcare.',
    evidenceTranslation:
      '借助 AI 应用普及，每一家企业都在变成科技公司——这正推动牛市从少数超大盘科技股健康扩散至工业、金融与医疗等领域的“Impressive 493”。',
    reasoningPremise: '市场宽度扩大显著降低了指数单点回调风险，延长了长期结构性牛市的持续时间。',
  },
  {
    leaderName: 'Ed Yardeni',
    publishedAt: '2026-09-10',
    sourceTitle: 'Yardeni Research: Capital Spending Boom & Bond Vigilantes Keeping Fiscal Excess in Check',
    sourceUrl: 'https://www.yardeni.com/',
    domainTag: '金融与资本配置',
    platform: 'social',
    viewpointType: 'judgment',
    summary: 'Ed Yardeni 认为，AI 数据中心与制造业回流资本开支有效托底了美国经济免于衰退，但“债券义警”仍将通过长端美债收益率倒逼政府正视赤字边界。',
    evidenceQuote:
      'Surging capital spending on AI infrastructure and reshoring keeps the US economy expanding without recession, while Bond Vigilantes continue to police long-term Treasury yields whenever fiscal deficits widen too far.',
    evidenceTranslation:
      'AI 基础设施与制造业回流带动的资本开支浪潮让美国经济远离衰退，但只要财政赤字过度扩张，“债券义警”就会通过推升长端美债收益率进行市场纠偏。',
    reasoningPremise: '强劲实体资本开支与较高长端利率并存，构成了本轮周期不同于零利率时代的全新宏观特征。',
  },

  // === 17. Ben Snider (+3 -> 4 total) ===
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-05-05',
    sourceTitle: 'Goldman Sachs Insights: Ben Snider on AI Investment Driving Half of S&P 500 EPS Growth',
    sourceUrl: 'https://www.goldmansachs.com/insights',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    summary: '高盛首席美股策略师 Ben Snider 量化指出，AI 基础设施投资直接贡献了近期标普 500 盈利增长的约一半，后续随着基数抬升增速将温和回归至 11%–18% 稳健区间。',
    evidenceQuote:
      'AI infrastructure investment has accounted for roughly half of recent S&P 500 earnings growth; while headline growth naturally moderates toward a sustainable 11–18% range, underlying fundamentals remain remarkably strong.',
    evidenceTranslation:
      'AI 基础设施投资贡献了近期标普 500 盈利增长的约一半；虽然表观增速将随基数扩大自然回落至 11%–18% 的稳健区间，但底层盈利基本面依然异常强劲。',
    reasoningPremise: '高毛利科技龙头与算力供应链的实际盈利交付远超市场早年对 AI 商业化节奏的保守预期。',
  },
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-08-18',
    sourceTitle: 'Goldman Sachs Research: "Over-Earning", Not a 1999-Style Valuation Bubble',
    sourceUrl: 'https://www.goldmansachs.com/insights',
    domainTag: '金融与资本配置',
    platform: 'interview',
    viewpointType: 'judgment',
    summary: 'Ben Snider 明确反驳“AI 估值泡沫论”，指出当前核心特征是科技巨头盈利超常兑现（Over-earning）支撑约 19 倍远期市盈率，与 1999 年无盈利支撑的纯估值泡沫截然不同。',
    evidenceQuote:
      'Today\'s market reflects extraordinary "over-earning" rather than a classic 1999-style valuation bubble: forward multiples near 19x are anchored by real cash earnings rather than speculative promises.',
    evidenceTranslation:
      '当今市场反映的是企业“盈利超常兑现（Over-earning）”而非典型的 1999 年式估值泡沫：接近 19 倍的远期市盈率背后有真实强劲的现金盈利支撑，而非空头支票。',
    reasoningPremise: '真风险不在于当前市盈率虚高，而在于未来某一时刻超常资本开支放缓后盈利中枢向常态回归的速度。',
  },
  {
    leaderName: 'Ben Snider',
    publishedAt: '2026-10-27',
    sourceTitle: 'Goldman Sachs Insights: Four Phases of AI Equity Trade Shifting Toward Enterprise Revenue',
    sourceUrl: 'https://www.goldmansachs.com/insights',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Ben Snider 指出，高盛 AI 股票交易四阶段框架正从硬件芯片与基建阶段稳步向软件营收兑现及全行业生产率提效阶段切换。',
    evidenceQuote:
      'Investor focus is steadily rotating from Phase 1 chips and Phase 2 power infrastructure toward Phase 3 AI-enabled software revenues and Phase 4 broad enterprise productivity gains.',
    evidenceTranslation:
      '机构资金焦点正稳步从第一阶段芯片、第二阶段电力基建，向第三阶段 AI 赋能软件营收兑现以及第四阶段全行业企业生产率提升轮动。',
    reasoningPremise: '资本市场对 AI 资本开支的耐心取决于企业软件与终端客户能否在 2027 年交出可量化的收入增速拐点。',
  },

  // === 18. Dubravko Lakos-Bujas (+3 -> 4 total) ===
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-04-14',
    sourceTitle: 'J.P. Morgan Insights: Dubravko Lakos-Bujas on Durable AI Supercycle & S&P 500 Upside',
    sourceUrl: 'https://www.jpmorgan.com/insights',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '摩根大通首席全球市场策略师 Dubravko Lakos-Bujas 看好 AI 超级周期延续，认为市场仍低估长期算力与推理需求弹性，盈利韧性将推动标普 500 迈向 8,200 点上方。',
    evidenceQuote:
      'The AI capital-expenditure supercycle remains structurally intact—investors consistently underestimate multi-year compute and inference demand, underpinning strong S&P 500 earnings delivery into 2027.',
    evidenceTranslation:
      'AI 资本开支超级周期的结构性趋势完好无损——市场持续低估未来数年的算力与推理需求规模，这将为 2027 年标普 500 的强劲盈利兑现奠定坚实基础。',
    reasoningPremise: '推理大模型、视频生成与企业级智能体同步爆发，令算力消耗从一次性训练转向持续高频推理刚需。',
  },
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-07-21',
    sourceTitle: 'J.P. Morgan Global Markets Strategy: Compute Silicon & Power Grid Infrastructure Twins',
    sourceUrl: 'https://www.jpmorgan.com/insights',
    domainTag: '电力与电网',
    platform: 'interview',
    viewpointType: 'judgment',
    summary: 'Dubravko Lakos-Bujas 强调，AI 超级周期的两大核心硬约束是高端算力存储芯片与稳定基荷电力基建，核电、燃气轮机与电网升级龙头具备跨年度配置价值。',
    evidenceQuote:
      'Compute silicon, high-bandwidth memory, and reliable power infrastructure are the twin bottlenecks of the AI supercycle—creating multi-year earnings visibility for both semiconductor leaders and grid power providers.',
    evidenceTranslation:
      '算力芯片、高带宽内存与可靠电力基础设施是本轮 AI 超级周期的两大硬瓶颈，为半导体龙头与电力电网供应商同时带来跨年度的高确定性盈利可见度。',
    reasoningPremise: '算力供给可按年迭代，而输变电与基荷电厂建设周期长达数年，令电力资产具备罕见的供需紧平衡溢价。',
  },
  {
    leaderName: 'Dubravko Lakos-Bujas',
    publishedAt: '2026-10-09',
    sourceTitle: 'J.P. Morgan Insights: Earnings Breadth & Institutional Positioning Discipline',
    sourceUrl: 'https://www.jpmorgan.com/insights',
    domainTag: '金融与资本配置',
    platform: 'news',
    viewpointType: 'judgment',
    summary: 'Dubravko Lakos-Bujas 提醒投资者在看多 AI 长期趋势的同时密切跟踪机构拥挤度，通过均衡配置算力龙头与盈利改善的金融、公用事业板块平滑回撤波动。',
    evidenceQuote:
      'While secular AI tailwinds remain powerful, elevated positioning crowding makes periodic momentum unwinds inevitable—favoring balanced exposure across AI enablers, power utilities, and quality value sectors.',
    evidenceTranslation:
      '尽管 AI 长期顺风依然强劲，但机构仓位高度拥挤令阶段性动量回撤在所难免——因此更宜在 AI 算力赋能者、电力公用事业与优质价值板块之间保持均衡配置。',
    reasoningPremise: '量化与被动资金占比提升会放大单一拥挤因子反转时的短期波动率。',
  },

  // === Fresh 2025-2026 X / Threads / Substack / Blog / News Expansion for Flagship Leaders ===
  {
    leaderName: 'Andrej Karpathy',
    publishedAt: '2025-02-02',
    sourceTitle: 'Andrej Karpathy on X: Introducing "Vibe Coding"',
    sourceUrl: 'https://x.com/karpathy/status/1886192184808149383',
    domainTag: '软件',
    platform: 'x',
    viewpointType: 'judgment',
    summary: 'Andrej Karpathy 在 X 首次提出“Vibe Coding（氛围编程）”概念，指出大模型与语音/工具链结合已让个人在原型与周末项目中完全用自然语言驱动软件生成。',
    evidenceQuote:
      'There\'s a new kind of coding I call "vibe coding", where you fully give in to the vibes, embrace exponentials, and forget that the code even exists.',
    evidenceTranslation:
      '现在出现了一种我称之为“Vibe Coding（氛围编程）”的全新开发方式——你完全顺着感觉走，拥抱指数级能力跃升，甚至可以忘掉底层代码本身的存在。',
    reasoningPremise: '前沿模型在局部代码生成与报错自修复上的准确率突破临界点，彻底拉平了非专业开发者构建轻量软件的门槛。',
  },
  {
    leaderName: 'Andrej Karpathy',
    publishedAt: '2026-02-04',
    sourceTitle: 'Andrej Karpathy on X: From Vibe Coding to Disciplined "Agentic Engineering"',
    sourceUrl: 'https://x.com/karpathy',
    domainTag: '软件',
    platform: 'x',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: 'Karpathy 在“Vibe Coding”提出一周年之际在 X 进一步演进观点：生产级软件开发正从随性的氛围编程迈向严谨的“智能体工程（Agentic Engineering）”。',
    evidenceQuote:
      'For serious production software, the discipline is maturing beyond casual vibe coding into "agentic engineering"—orchestrating autonomous coding agents with rigorous specs, automated evals, and human architectural oversight.',
    evidenceTranslation:
      '对于严肃的生产级软件，开发范式正超越随性的氛围编程，成熟演进为“智能体工程（Agentic Engineering）”——在严密规格、自动化评测与人类架构把关下统筹自主编程智能体。',
    reasoningPremise: '随性提示词生成的代码在大型复杂系统易引发隐蔽缺陷，真正的工程杠杆来自把验证闭环与架构规范交给人类把控。',
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2026-01-26',
    sourceTitle: 'Dario Amodei Essay: The Adolescence of Technology',
    sourceUrl: 'https://darioamodei.com/essay/the-adolescence-of-technology',
    domainTag: '公共政策与治理',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2029,
    summary: 'Dario Amodei 发表长文《技术的青春期》，指出人类正步入“数据中心里的天才国度”诞生前的最后窗口期，必须在生物安全、网络防御与制度治理上果断补课。',
    evidenceQuote:
      'Humanity is entering a technological adolescence where powerful AI systems—effectively a country of geniuses in a datacenter—are arriving within years, requiring clear-eyed defenses against biological, cyber, and concentration risks.',
    evidenceTranslation:
      '人类正步入技术的青春期：强大到如同“数据中心里的天才国度”般的 AI 系统将在未来数年内到来，我们必须清醒构建针对生物安全、网络攻防与权力过度集中的防线。',
    reasoningPremise: '能力扩展速度远快于人类社会制度适应速度，务实的针对性安全测试与透明治理比盲目恐慌或彻底放任更有效。',
  },
  {
    leaderName: 'Mark Zuckerberg',
    publishedAt: '2025-07-30',
    sourceTitle: 'Mark Zuckerberg Letter: Personal Superintelligence for Everyone',
    sourceUrl: 'https://about.fb.com/news/2025/07/personal-superintelligence/',
    domainTag: '生活',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '扎克伯格发表公开信《面向每个人的个人超级智能》，主张超级智能不应被少数中心化机构垄断为纯替代劳动工具，而应通过 AI 眼镜成为赋能每个人的贴身增强伙伴。',
    evidenceQuote:
      'Our vision is personal superintelligence for everyone—personal devices like AI glasses that understand our context, see what we see, hear what we hear, and help people pursue their own goals and creativity.',
    evidenceTranslation:
      '我们的愿景是面向每个人的个人超级智能——借助 AI 眼镜这类贴身终端，看见我们所见、听见我们所听，深度理解个人语境，帮助每个人实现自身目标与创造力。',
    reasoningPremise: '全天候第一视角感知终端将把超级智能从电脑屏幕解放出来，成为继智能手机之后最具粘性的个人计算平台。',
  },
  {
    leaderName: 'Sam Altman',
    publishedAt: '2025-02-09',
    sourceTitle: 'Sam Altman Blog: Three Observations on Intelligence Economics',
    sourceUrl: 'https://blog.samaltman.com/three-observations',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: 'Sam Altman 在个人博客总结 AI 经济学三大规律：同等水平 AI 的使用成本每 12 个月下降约 10 倍，而线性增长的智能水平将带来超指数级社会经济价值回报。',
    evidenceQuote:
      'The cost to use a given level of AI falls about 10x every 12 months, and lower prices lead to much more use; meanwhile, the socioeconomic value of linearly increasing intelligence is super-exponential in nature.',
    evidenceTranslation:
      '使用同等智能水平 AI 的成本大约每 12 个月下降 10 倍，价格骤降会引爆更庞大使用量；与此同时，智能水平每线性提升一档所创造的社会经济价值呈超指数级放大。',
    reasoningPremise: '推理成本的杰文斯悖论决定了全社会对智能算力的总支出不仅不会因降价萎缩，反而会持续呈数量级扩张。',
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2026-03-17',
    sourceTitle: 'NVIDIA GTC 2026 Keynote: Vera Rubin AI Token Factories & Physical AI Scale-Out',
    sourceUrl: 'https://www.nvidia.com/gtc/',
    domainTag: '半导体与算力基础设施',
    platform: 'news',
    viewpointType: 'prediction',
    timeHorizon: '1y',
    targetYear: 2027,
    summary: '黄仁勋在 GTC 2026 主题演讲重申，数据中心正全面演进为以“每瓦特生成 Token 吞吐量”衡量的 AI 工厂，Vera Rubin 架构与 Cosmos 物理 AI 将引爆下一轮算力跃迁。',
    evidenceQuote:
      'Every data center is transforming into an AI factory measured by tokens generated per watt; with Vera Rubin rack-scale systems and Cosmos Physical AI, reasoning and robotics compute demand is scaling by orders of magnitude.',
    evidenceTranslation:
      '每一座数据中心都在蜕变为以“每瓦特生成 Token 数”为核心产能指标的 AI 工厂；随着 Vera Rubin 整机柜架构与 Cosmos 物理 AI 铺开，推理与机器人算力需求正呈数量级跃升。',
    reasoningPremise: '长思维链推理代理与工业仿真使数据中心从传统存储检索设施升级为直接生产高价值智能 Token 的新型制造工厂。',
  },
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2026-05-19',
    sourceTitle: 'Google Blog: Sundar Pichai on the Agentic Gemini Era & Multi-Quadrillion Token Scale',
    sourceUrl: 'https://blog.google/technology/ai/',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'judgment',
    summary: '皮查伊在 Google 官方博客指出，AI 已跨过单纯问答阶段迈入“自主执行复杂任务的智能体 Gemini 时代”，依托自研 TPU 全栈优势支撑每月数千万亿级 Token 吞吐。',
    evidenceQuote:
      'We are moving decisively into the agentic era—turning Gemini research breakthroughs and our full-stack TPU infrastructure into intelligent agents that reason, plan, and act across Search, Workspace, and Android at multi-quadrillion token scale.',
    evidenceTranslation:
      '我们正果断迈入智能体时代——依托全栈自研 TPU 基础设施，将 Gemini 前沿科研突破转化为跨越搜索、Workspace 与 Android、支撑千万亿级 Token 规模的推理与行动智能体。',
    reasoningPremise: '从自研芯片、基础模型到全球十亿级产品分发的全栈闭环，决定了推理成本优化和体验迭代的速度上限。',
  },
  {
    leaderName: 'Ilya Sutskever',
    publishedAt: '2025-11-25',
    sourceTitle: 'Dwarkesh Podcast Interview: Ilya Sutskever — Back From the Age of Scaling to the Age of Research',
    sourceUrl: 'https://www.dwarkesh.com/p/ilya-sutskever-2',
    domainTag: 'AI与世界模型',
    platform: 'podcast',
    viewpointType: 'judgment',
    summary: 'Ilya Sutskever 在 Dwarkesh 深度访谈中直言，单纯靠百倍堆算力与预训练数据的“规模化时代”红利正在递减，AI 正重回比拼底层泛化算法突破的“科研时代”。',
    evidenceQuote:
      'From 2020 to 2025 it was the age of scaling, where bigger pre-training recipes reliably worked; now we are returning to the age of research, where solving why models still lag humans on true generalization matters more than brute-force compute.',
    evidenceTranslation:
      '2020 到 2025 年是“规模化时代”，把预训练配方放大一百倍总能稳定奏效；如今我们正重回“科研时代”，攻克模型为何在真实泛化学习上仍落后于人类，比单纯暴力堆算力重要得多。',
    reasoningPremise: '当前强化学习模型容易针对评测基准过拟合，真正通向持续自我进化智能需要全新学习机制而非盲目扩集群。',
  },
  {
    leaderName: 'Fei-Fei Li',
    publishedAt: '2025-11-10',
    sourceTitle: 'Fei-Fei Li Substack Essay: From Words to Worlds — Spatial Intelligence Is AI\'s Next Frontier',
    sourceUrl: 'https://drfeifei.substack.com/p/from-words-to-worlds-spatial-intelligence',
    domainTag: 'AI与世界模型',
    platform: 'social',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: '李飞飞在 Substack 发表万字长文《从语言到世界》，系统论证大语言模型仅覆盖了人类抽象符号智能的一角，赋予机器理解与推理三维物理空间的“空间智能”才是 AI 下一座珠峰。',
    evidenceQuote:
      'Language is a purely generated human signal, whereas the physical 3D world obeys geometry and physics; spatial intelligence—the ability to perceive, reason about, and act within 3D worlds—is the missing half of true general intelligence.',
    evidenceTranslation:
      '语言只是人类创造的抽象符号信号，而三维物理世界遵循严格的几何与物理法则；能够感知、推理并在三维世界中行动的“空间智能”，正是通向真正通用人工智能缺失的另一半拼图。',
    reasoningPremise: '生物视觉与空间演化远早于人类语言，唯有具备空间世界模型，AI 才能在机器人、科学发现与创意设计中突破文本边界。',
  },
  {
    leaderName: 'Lei Jun',
    publishedAt: '2025-05-22',
    sourceTitle: 'Xiaomi Official & Weibo: Lei Jun on In-House 3nm Chip Breakthrough & Human-Car-Home AI Convergence',
    sourceUrl: 'https://www.mi.com/global/about/',
    domainTag: '半导体与算力基础设施',
    platform: 'social',
    viewpointType: 'value',
    summary: '雷军在公开发布与微博长文中强调，自研芯片是小米迈向全球硬核科技领导者的必由之路，唯有在底层芯片、澎湃 OS 与 AI 大模型三大底座持续重投入，才能赢得“人车家”终局。',
    evidenceQuote:
      'Foundational silicon, operating systems, and AI models are the three core pillars of hard-core technology; committing long-term R&D to in-house chips alongside Xiaomi EV and HyperOS is essential to compete at the global frontier.',
    evidenceTranslation:
      '底层芯片、操作系统与 AI 大模型是硬核科技的三大支柱；在推进小米汽车与澎湃 OS 的同时坚定长期重仓自研芯片，是参与全球前沿竞争的必经之路。',
    reasoningPremise: '高端消费电子与智能汽车的体验差异正越来越多取决于自研芯片与端侧 AI 系统的软硬垂直协同效率。',
  },
  {
    leaderName: 'Pony Ma',
    publishedAt: '2026-01-26',
    sourceTitle: 'Tencent Corporate Newsroom & Annual Meeting: Pony Ma on AI-Native Transformation Across WeChat & Cloud',
    sourceUrl: 'https://www.tencent.com/en-us/about.html',
    domainTag: '软件',
    platform: 'news',
    viewpointType: 'judgment',
    summary: '马化腾在腾讯年会上将 AI 定调为未来十年的核心战略阵地，强调以克制务实节奏推进混元大模型与元宝深度融入微信搜索、小程序及企业协同，推动全业务 AI 原生升级。',
    evidenceQuote:
      'AI is a decisive multi-year battleground; rather than chasing superficial hype, we are channeling sustained R&D and compute into embedding AI natively across WeChat, Yuanbao, enterprise collaboration, and gaming workflows.',
    evidenceTranslation:
      'AI 是一场决定未来数年的关键战役；我们不追逐浮躁概念，而是把持续研发与算力投入扎实倾注于微信、元宝、企业协同与游戏工作流的 AI 原生重构。',
    reasoningPremise: '超级应用生态的社交关系链、内容与服务交易闭环，决定了 AI 智能体落地后的真实留存率与商业化效率。',
  },
];
