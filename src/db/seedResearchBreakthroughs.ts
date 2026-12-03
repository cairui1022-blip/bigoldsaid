import type { CoverageSource } from './seedIndustryCoverage.ts';

/**
 * Curated 2024–2026 landmark research papers, clinical breakthroughs, and foundational
 * technical milestones explicitly documenting what hard scientific or engineering bottleneck
 * was cracked ("攻克 XXX").
 */
export const RESEARCH_BREAKTHROUGH_SOURCES: CoverageSource[] = [
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2025-06-16',
    sourceTitle: 'AlphaEvolve: A Coding Agent for Scientific and Algorithmic Discovery (arXiv:2506.13131)',
    sourceUrl: 'https://arxiv.org/abs/2506.13131',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'DeepMind 发布 AlphaEvolve 进化式代码智能体，攻克 56 年未被打破的 Strassen 4×4 复矩阵乘法算法纪录（49→48 次标量乘法）并优化 TPU 算术电路与 Borg 调度。',
    evidenceQuote:
      'AlphaEvolve discovered an algorithm to multiply 4x4 complex-valued matrices using 48 scalar multiplications, improving on Strassen\'s 1969 algorithm, while also improving Google\'s data center scheduling, hardware circuit design, and Gemini training kernels.',
    evidenceTranslation:
      'AlphaEvolve 发现了仅需 48 次标量乘法即可完成 4×4 复矩阵乘法的新算法，打破了 Strassen 自 1969 年保持的纪录，同时直接优化了谷歌数据中心调度、TPU 硬件电路设计与 Gemini 训练内核。',
    reasoningPremise: '将大语言模型代码生成与自动化验证评估器结合，可在可验证数学与系统工程目标下自主发现超越人类专家的新算法。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-06-16' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-08-24',
    sourceTitle: 'AlphaEvolve Tightens the Asymptotic Matrix Multiplication Exponent Upper Bound (arXiv:2608.16884)',
    sourceUrl: 'https://arxiv.org/abs/2608.16884',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'AlphaEvolve 进一步攻克理论计算机科学核心复杂度难题，将渐近矩阵乘法指数上界从 ω < 2.371339 推进至 ω < 2.371177。',
    evidenceQuote:
      'By discovering improved bilinear tensor decompositions through evolutionary program search, AlphaEvolve tightens the upper bound on the matrix multiplication exponent omega to below 2.371177.',
    evidenceTranslation:
      '通过进化式程序搜索发现更优的双线性张量分解结构，AlphaEvolve 将矩阵乘法复杂度指数 ω 的理论上界进一步压低至 2.371177 以下。',
    reasoningPremise: 'AI 驱动的形式化搜索已经能够持续刷新纯数学与理论算法领域的人类最优边界。',
    dateDetails: { kind: 'published', firstPublishedOn: '2026-08-24' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2025-11-12',
    sourceTitle: 'AlphaProof: Olympiad-Level Formal Mathematical Reasoning with Reinforcement Learning (Nature)',
    sourceUrl: 'https://www.nature.com/articles/s41586-025-09833-y',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'AlphaProof 登顶《Nature》，攻克奥赛级形式化数学定理证明难题——在 Lean 证明器中借纯强化学习解出 IMO 2024 最难第 6 题并达银牌水平。',
    evidenceQuote:
      'AlphaProof trains a reinforcement-learning system directly inside the Lean formal theorem prover, achieving Olympiad-level mathematical proof generation and solving the hardest problem of IMO 2024 with machine-verified correctness.',
    evidenceTranslation:
      'AlphaProof 直接在 Lean 形式化定理证明器内部训练强化学习系统，实现奥林匹克竞赛级数学证明生成，并以机器可验证的严格正确性攻克了 IMO 2024 最难试题。',
    reasoningPremise: '形式化证明环境提供零幻觉、绝对准确的奖励信号，使强化学习能够自举探索超越人类训练语料的深层数学推理路径。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-11-12' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2025-08-05',
    sourceTitle: 'Genie 3: A New Frontier for Real-Time Interactive World Models (Google DeepMind)',
    sourceUrl: 'https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: 'DeepMind 发布 Genie 3 世界模型，攻克实时交互 3D 环境物理一致性与分钟级物体持久性难题，实现 720p 24fps 实时可控虚拟世界生成。',
    evidenceQuote:
      'Genie 3 is the first real-time interactive general-purpose world model generating dynamic 720p environments at 24 frames per second while maintaining physical consistency and object memory over multiple minutes.',
    evidenceTranslation:
      'Genie 3 是首个实时交互式通用世界模型，能以 720p、每秒 24 帧生成动态环境，并在数分钟交互中保持物理规律一致性与物体空间记忆。',
    reasoningPremise: '具备长期空间记忆和可提示物理事件的实时世界模型，是训练通用具身智能体在开放世界泛化的关键仿真底座。',
    dateDetails: { kind: 'released', firstPublishedOn: '2025-08-05' },
  },
  {
    leaderName: 'Demis Hassabis',
    publishedAt: '2026-01-28',
    sourceTitle: 'AlphaGenome: Advancing Regulatory Variant Effect Prediction at 1-Megabase Resolution (Nature)',
    sourceUrl: 'https://www.nature.com/articles/s41586-025-10014-0',
    domainTag: '医药与生命科学',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'AlphaGenome 登上《Nature》，攻克长达 100 万碱基对（1Mb）非编码 DNA 调控序列与单碱基致病变异效应精准预测难题。',
    evidenceQuote:
      'AlphaGenome processes up to one million base pairs of DNA sequence at single-base-pair resolution to predict thousands of molecular regulatory properties and variant effects across cell types.',
    evidenceTranslation:
      'AlphaGenome 可在单碱基分辨率下一次处理长达 100 万碱基对的 DNA 序列，跨细胞类型精准预测数千种分子调控属性与单碱基变异效应。',
    reasoningPremise: '绝大多数复杂疾病相关变异位于非编码调控区，长上下文单碱基精度模型打通了从基因组序列到致病机制与靶点发现的关键瓶颈。',
    dateDetails: { kind: 'published', firstPublishedOn: '2026-01-28' },
  },
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2024-12-09',
    sourceTitle: 'Quantum Error Correction Below the Surface Code Threshold on Willow (Nature)',
    sourceUrl: 'https://www.nature.com/articles/s41586-024-08449-y',
    domainTag: '半导体与算力基础设施',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'Google Quantum AI 在 Willow 芯片上登上《Nature》，攻克困扰学界近 30 年的“低于阈值量子纠错”难题：扩大量子比特规模后逻辑错误率反呈指数级减半。',
    evidenceQuote:
      'We demonstrate surface code memories operating below threshold on the Willow processor, cutting the logical error rate in half with each step from distance-3 to distance-5 and distance-7, with the distance-7 logical qubit outperforming the best physical qubit by a factor of 2.4.',
    evidenceTranslation:
      '我们在 Willow 处理器上首次实证低于表面码阈值的量子纠错记忆体：从 3 阶扩展至 5 阶再到 7 阶每一步都将逻辑错误率减半，7 阶逻辑量子比特寿命超越最优物理量子比特 2.4 倍。',
    reasoningPremise: '只有跨过纠错阈值实现“越扩展越精准”，大规模容错量子计算机才具备工程可扩展性而非噪声爆炸。',
    dateDetails: { kind: 'published', firstPublishedOn: '2024-12-09' },
  },
  {
    leaderName: 'Sundar Pichai',
    publishedAt: '2025-10-22',
    sourceTitle: 'Quantum Echoes: Observation of Constructive Interference at the Edge of Quantum Ergodicity (Nature)',
    sourceUrl: 'https://www.nature.com/articles/s41586-025-09526-6',
    domainTag: '半导体与算力基础设施',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2030,
    summary: 'Google Quantum AI 在《Nature》发布“Quantum Echoes”算法，攻克可验证量子计算优势难题——在 105 比特 Willow 上运行分子动力学实验比超算 Frontier 快 13,000 倍。',
    evidenceQuote:
      'Running the verifiable out-of-time-order correlator (Quantum Echoes) algorithm on the 105-qubit Willow processor achieves a 13,000x speedup over the Frontier supercomputer and opens a path to quantum-assisted molecular structure analysis.',
    evidenceTranslation:
      '在 105 量子比特 Willow 处理器上运行可验证的乱序关联子（Quantum Echoes）算法，速度较 Frontier 超级计算机提升 13,000 倍，并开辟了量子辅助分子结构与核磁共振分析的新路径。',
    reasoningPremise: '与早年不可复现的随机电路采样不同，可验证量子优势能够直接迁移至量子化学、电池材料与药物分子表征。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-10-22' },
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2024-05-21',
    sourceTitle: 'Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet (Anthropic)',
    sourceUrl: 'https://transformer-circuits.pub/2024/scaling-monosemanticity/',
    domainTag: '软件',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'Anthropic 攻克生产级大模型“黑盒不可解释”瓶颈，用稀疏自编码器首次从商用 Claude 3 Sonnet 中大规模剥离数百万对应具体概念与安全行为的可解释特征。',
    evidenceQuote:
      'Using sparse autoencoders, we extracted millions of interpretable, monosemantic features from Claude 3 Sonnet—ranging from cities and code bugs to sycophancy and deception—and showed that steering them predictably alters model behavior.',
    evidenceTranslation:
      '借助稀疏自编码器，我们从商用模型 Claude 3 Sonnet 中提取出数百万个单语义可解释特征——涵盖城市、代码漏洞乃至谄媚与欺骗倾向——并证明调控这些特征可精准改变模型行为。',
    reasoningPremise: '如果无法打开神经网络黑盒定位安全隐患特征，高自主性 AI 系统将难以通过金融、医疗与关键基础设施的审计门槛。',
    dateDetails: { kind: 'published', firstPublishedOn: '2024-05-21' },
  },
  {
    leaderName: 'Dario Amodei',
    publishedAt: '2025-03-27',
    sourceTitle: 'On the Biology of a Large Language Model: Circuit Tracing & Attribution Graphs (Anthropic)',
    sourceUrl: 'https://transformer-circuits.pub/2025/attribution-graphs/biology.html',
    domainTag: '软件',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'Anthropic 发布“大模型生物学”回路追踪研究，攻克大模型内部推理机制不可观测难题，利用归因图首次观测到多步提前规划、跨语种共享概念空间与拒答幻觉回路。',
    evidenceQuote:
      'Through cross-layer transcoders and attribution graphs, we trace internal circuits inside Claude 3.5 Haiku, revealing shared language-independent conceptual spaces, forward planning in poetry, and default refusal circuits that suppress hallucination.',
    evidenceTranslation:
      '通过跨层转码器与归因图，我们首次追踪到 Claude 3.5 Haiku 内部计算回路，揭示了跨语种共享的概念空间、写诗时的提前多步规划，以及抑制幻觉的默认拒答机制。',
    reasoningPremise: '机制可解释性从“单个神经元特征观察”升级为“端到端推理电路图谱”，为企业级高风险 AI 对齐审计提供了显微镜工具。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-03-27' },
  },
  {
    leaderName: 'Liang Wenfeng',
    publishedAt: '2025-02-18',
    sourceTitle: 'Native Sparse Attention (NSA): Hardware-Aligned and Natively Trainable Sparse Attention (arXiv:2502.11089)',
    sourceUrl: 'https://arxiv.org/abs/2502.11089',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'DeepSeek 梁文锋署名发表 NSA 原生稀疏注意力论文，攻克长上下文 Transformer 的 O(N²) 算力与显存墙难题，在 64k 长文本上兼顾无损精度与大幅硬件提速。',
    evidenceQuote:
      'Native Sparse Attention combines dynamic hierarchical token compression, coarse-grained block selection, and sliding windows in a hardware-aligned kernel, achieving substantial training and decoding speedups on 64k-token sequences while matching or beating full attention.',
    evidenceTranslation:
      '原生稀疏注意力通过硬件对齐内核融合动态分层压缩、粗粒度块选择与滑动窗口，在 64k 长序列训练与解码上实现大幅提速，同时在评测精度上追平甚至超越全注意力机制。',
    reasoningPremise: '算法结构与 GPU 显存层级原生协同设计，比事后剪枝更能根本性突破长思维链与百万级上下文的推理成本天花板。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-02-18' },
  },
  {
    leaderName: 'Liang Wenfeng',
    publishedAt: '2025-09-17',
    sourceTitle: 'DeepSeek-R1 Incentivizes Reasoning in LLMs Through Reinforcement Learning (Nature Cover)',
    sourceUrl: 'https://www.nature.com/articles/s41586-025-09422-z',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'DeepSeek-R1 经同行评审登上《Nature》正刊，攻克开放权重前沿推理模型高门槛难题，首次在顶刊披露纯强化学习激发自主反思推理且 RL 训练成本仅约 29.4 万美元。',
    evidenceQuote:
      'Peer-reviewed in Nature, DeepSeek-R1 demonstrates that pure reinforcement learning with verifiable rewards can incentivize emergent self-verification and long chain-of-thought reasoning in open-weight models at a transparent RL training cost of roughly $294,000.',
    evidenceTranslation:
      '经《Nature》同行评审发表的 DeepSeek-R1 证明，基于可验证奖励的纯强化学习可在开放权重模型中激发出自我验证与长思维链推理能力，且公开披露的强化学习训练成本仅约 29.4 万美元。',
    reasoningPremise: '顶刊同行评审与完整成本披露打破了“只有数十亿美元闭源集群才能做出顶尖推理模型”的行业迷信。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-09-17' },
  },
  {
    leaderName: 'Richard Sutton',
    publishedAt: '2024-08-21',
    sourceTitle: 'Loss of Plasticity in Deep Continual Learning (Nature)',
    sourceUrl: 'https://www.nature.com/articles/s41586-024-07711-7',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: '强化学习之父 Richard Sutton 团队在《Nature》发文，攻克深度神经网络在持续学习中“逐渐僵化丧失可塑性”的基础理论难题，提出持续反向传播（Continual Backpropagation）。',
    evidenceQuote:
      'Standard deep learning networks gradually lose their ability to learn new tasks under continual non-stationary data streams; Continual Backpropagation solves this loss of plasticity by selectively reinitializing low-utility units.',
    evidenceTranslation:
      '标准深度学习网络在持续的非平稳数据流下会逐渐丧失学习新任务的能力；持续反向传播通过选择性重置低效神经元单元，从根本上攻克了深度持续学习中的可塑性丧失难题。',
    reasoningPremise: '静态一次性预训练无法让智能体在真实动态世界终生适应，恢复网络可塑性是迈向“经验时代”持续自主学习的前提。',
    dateDetails: { kind: 'published', firstPublishedOn: '2024-08-21' },
  },
  {
    leaderName: 'Sam Altman',
    publishedAt: '2024-09-12',
    sourceTitle: 'Learning to Reason with LLMs: OpenAI o1 Paradigm (OpenAI Research)',
    sourceUrl: 'https://openai.com/index/learning-to-reason-with-llms/',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    summary: 'OpenAI 发布 o1 推理范式技术报告，攻克大语言模型缺乏慢思考纠错机制的难题，确立“测试时计算（Test-Time Compute）”强化学习新缩放律。',
    evidenceQuote:
      'We have found that the performance of o1 consistently improves with more reinforcement learning (train-time compute) and with more time spent thinking (test-time compute), unlocking Olympiad-level math, coding, and PhD-level science reasoning.',
    evidenceTranslation:
      '我们发现 o1 的性能会随强化学习训练算力以及推理时思考时间（测试时计算）的增加持续稳定提升，由此突破了奥赛级数学、编程与博士级科学推理门槛。',
    reasoningPremise: '预训练数据规模增速放缓后，通过强化学习与测试时思考时间叠加开启了第二条可持续的 AI 智能缩放曲线。',
    dateDetails: { kind: 'published', firstPublishedOn: '2024-09-12' },
  },
  {
    leaderName: 'Fei-Fei Li',
    publishedAt: '2025-11-12',
    sourceTitle: 'Marble: A Multimodal 3D World Model for Persistent Spatial Generation (World Labs)',
    sourceUrl: 'https://worldlabs.ai/blog/marble-world-model',
    domainTag: '具身智能',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '李飞飞团队 World Labs 发布 Marble 空间世界模型，攻克单图与多模态生成“持久、可导航、可导出 3D 几何与碰撞体”的工程难题，打通机器人仿真与游戏管线。',
    evidenceQuote:
      'Marble generates persistent, navigable 3D worlds from text, images, or video, exporting editable Gaussian splats, triangle meshes, and physics colliders directly into robotics simulators and game engines.',
    evidenceTranslation:
      'Marble 可从文本、图像或视频直接生成持久且可自由导航的 3D 世界，并将可编辑的高斯泼溅、三角网格与物理碰撞体直接导出至机器人仿真器与游戏引擎。',
    reasoningPremise: '真正服务于具身智能和工业设计的世界模型不能停留在 2D 视频帧预测，必须具备显式三维几何一致性和可编辑物理边界。',
    dateDetails: { kind: 'released', firstPublishedOn: '2025-11-12' },
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2025-01-07',
    sourceTitle: 'Cosmos World Foundation Model Platform for Physical AI (arXiv:2501.03575)',
    sourceUrl: 'https://arxiv.org/abs/2501.03575',
    domainTag: '具身智能',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '英伟达发表 Cosmos 物理世界基础模型论文，攻克自动驾驶与机器人真实世界训练数据极度稀缺难题，以物理感知视频生成大规模合成逼真训练轨迹。',
    evidenceQuote:
      'Physical AI developers face severe scarcity of real-world training data; the Cosmos World Foundation Model Platform provides open pre-trained diffusion and autoregressive world models that synthesize physics-aware trajectories for robotics and autonomous vehicles.',
    evidenceTranslation:
      '物理 AI 开发者长期面临真实世界训练数据极度稀缺的困境；Cosmos 世界基础模型平台提供开源预训练扩散与自回归世界模型，可为机器人与自动驾驶大规模合成符合物理规律的训练轨迹。',
    reasoningPremise: '把物理世界仿真与合成数据生成基础设施开源化，将把物理 AI 从手工作坊推向类似大语言模型的规模化扩展阶段。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-01-07' },
  },
  {
    leaderName: 'Jensen Huang',
    publishedAt: '2025-03-18',
    sourceTitle: 'GR00T N1: An Open Foundation Model for Generalist Humanoid Robots (arXiv:2503.14734)',
    sourceUrl: 'https://arxiv.org/abs/2503.14734',
    domainTag: '具身智能',
    platform: 'paper',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2028,
    summary: '英伟达开源 GR00T N1 通用人形机器人基础模型论文，攻克双臂灵巧操作跨机型泛化难题，首创“慢思考视觉语言大脑 + 快反应扩散动作小脑”双系统架构。',
    evidenceQuote:
      'GR00T N1 introduces a dual-system architecture combining a vision-language reasoning backbone with a high-frequency diffusion action policy trained on real, synthetic, and human video data for cross-embodiment humanoid manipulation.',
    evidenceTranslation:
      'GR00T N1 提出融合视觉语言推理主干与高频扩散动作策略的双系统架构，结合真实遥操、仿真合成与人类视频数据训练，实现跨本体的人形机器人通用操作能力。',
    reasoningPremise: '双系统解耦设计兼顾了复杂语义任务理解与毫秒级高频关节控制，破解了通用机器人“懂指令却手脚笨拙”的核心痛点。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-03-18' },
  },
  {
    leaderName: 'Mark Zuckerberg',
    publishedAt: '2024-07-23',
    sourceTitle: 'The Llama 3 Herd of Models: Open-Weight Frontier Scaling (arXiv:2407.21783)',
    sourceUrl: 'https://arxiv.org/abs/2407.21783',
    domainTag: 'AI与世界模型',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: 'Meta 发表 Llama 3 完整技术报告，攻克 405B 级超大规模开源模型训练稳定性与多模态扩展难题，以 15 万亿 Token 训练推动开源权重首次追平闭源旗舰。',
    evidenceQuote:
      'We present the Llama 3 Herd of Models—led by a 405B-parameter dense Transformer trained on 15 trillion multilingual tokens across 16,000 H100 GPUs—closing the capability gap between open-weight models and frontier closed APIs.',
    evidenceTranslation:
      '我们发布以 4050 亿参数稠密 Transformer 为首的 Llama 3 模型家族，在 1.6 万张 H100 上使用 15 万亿多语种 Token 训练，成功弥合了开源权重模型与闭源前沿 API 之间的代差。',
    reasoningPremise: '大规模集群容错训练工程与高质量后训练数据管线的全面开源，确立了开源基础模型成为行业公共基础设施的长期格局。',
    dateDetails: { kind: 'published', firstPublishedOn: '2024-07-23' },
  },
  {
    leaderName: 'David Ricks',
    publishedAt: '2025-09-16',
    sourceTitle: 'Orforglipron ATTAIN-1 Phase 3 Trial: Oral Non-Peptide GLP-1 for Obesity (NEJM)',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/41275875/',
    domainTag: '医药与生命科学',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: '礼来口服小分子 GLP-1 药物 Orforglipron 三期临床 ATTAIN-1 登上《NEJM》，攻克 GLP-1 长期受限于冷链注射与多肽易降解难题，无饮食限水要求即可实现显著减重。',
    evidenceQuote:
      'In the Phase 3 ATTAIN-1 trial published in the New England Journal of Medicine, once-daily oral non-peptide GLP-1 receptor agonist orforglipron delivered clinically meaningful weight reduction without food or water restrictions.',
    evidenceTranslation:
      '发表于《新英格兰医学杂志》的 ATTAIN-1 三期临床试验显示，每日一次口服非肽类 GLP-1 受体激动剂 orforglipron 无需饮食与饮水时间限制，即可实现具显著临床意义的减重效果。',
    reasoningPremise: '口服小分子彻底摆脱冷链仓储与注射笔产能瓶颈，是将代谢慢病药物推向全球数亿患者的决定性技术跨越。',
    dateDetails: { kind: 'published', firstPublishedOn: '2025-09-16' },
  },
  {
    leaderName: 'David Ricks',
    publishedAt: '2026-06-18',
    sourceTitle: 'Retatrutide TRIUMPH-1 Phase 3 Trial: Triple GIP/GLP-1/Glucagon Agonist (NEJM)',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/42814954/',
    domainTag: '医药与生命科学',
    platform: 'paper',
    viewpointType: 'judgment',
    summary: '礼来首创三靶点激动剂 Retatrutide 的 TRIUMPH-1 三期临床登上《NEJM》，攻克重度肥胖与代谢共病减重天花板难题，实现约 25% 减重并显著改善骨关节炎与睡眠呼吸暂停。',
    evidenceQuote:
      'In the Phase 3 TRIUMPH-1 trial, the triple hormone receptor agonist retatrutide (GIP/GLP-1/glucagon) achieved unprecedented mean weight reductions alongside significant improvements in knee osteoarthritis and obstructive sleep apnea.',
    evidenceTranslation:
      '在 TRIUMPH-1 三期临床试验中，GIP/GLP-1/胰高血糖素三靶点激动剂 retatrutide 实现了前所未有的平均减重幅度，并同步显著改善膝骨关节炎与阻塞性睡眠呼吸暂停等共病指标。',
    reasoningPremise: '多靶点激素协同机制将代谢药物从单纯减重拓展至关节、呼吸、心血管与肝脏等多器官系统级疾病干预。',
    dateDetails: { kind: 'published', firstPublishedOn: '2026-06-18' },
  },
];
