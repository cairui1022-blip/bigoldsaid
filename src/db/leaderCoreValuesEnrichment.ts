import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { leaders, type CoreValueItem } from './schema.ts';

/**
 * Curated, grounded core beliefs & operating principles for:
 * 1) All 25 leaders that previously had empty `core_values` arrays
 * 2) The 3rd complementary core belief for all 14 leaders that previously had 2 items
 *
 * Ensures all 62 leaders display a complete, balanced 3-card "核心价值观与底层信条" grid
 * and accurate Skill dialogue personas without generic fallback placeholders.
 */
export const LEADER_CORE_VALUES_ENRICHMENT: Record<string, CoreValueItem[]> = {
  // === 25 Leaders Previously Missing Core Values (0 -> 3) ===
  'Bill Gates': [
    {
      title: '用技术杠杆缩小全球健康与教育鸿沟',
      detail: 'AI 与生物技术若完全交由市场分配只会放大不平等，必须通过公共与慈善投入让医疗、疫苗和教育惠及最脆弱人群。',
      frequency: '核心信条 · 2000-2026',
    },
    {
      title: '零碳能源靠硬科技突破而非单纯节制',
      detail: '应对气候变化的关键在于压低绿色溢价，长期重注下一代核电、长时储能与工业脱碳技术。',
      frequency: '高频信条 · 2015-2026',
    },
    {
      title: '基于实证数据的“有脚注乐观主义”',
      detail: '正视AI冲击就业、贫富分化与地缘风险，但不陷入虚无主义，而是寻找可衡量的制度与工程解法。',
      frequency: '底层基因 · 2010-2026',
    },
  ],
  'C.C. Wei': [
    {
      title: '绝不与客户竞争的纯代工信任法则',
      detail: '台积电只做客户最可信赖的技术与产能后盾，通过保护客户设计机密与共同定义工艺路线赢得长期份额。',
      frequency: '底层基因 · 1998-2026',
    },
    {
      title: '先进制程与先进封装协同推进',
      detail: 'AI 算力需求已从单纯晶体管微缩转向 2nm/A16 与 CoWoS 封装、测试及设备供应链的全链路协同破瓶。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '纪律严明的跨周期资本开支',
      detail: '围绕真实且可持续的长期需求规划晶圆厂与全球产能布局，在产能扩张与毛利纪律之间保持稳健平衡。',
      frequency: '核心管理原则 · 2018-2026',
    },
  ],
  'Christine Lagarde': [
    {
      title: '数据依赖与中期物价稳定优先',
      detail: '不预先锁定单一利率路径，坚持依据通胀粘性、薪资增速与宏观预测逐次会议审慎校准货币政策。',
      frequency: '核心信条 · 2019-2026',
    },
    {
      title: '强化欧洲战略自主与统一资本市场',
      detail: '面对地缘碎片化与外部政策外溢，欧洲必须深化内部单一市场、金融基础设施与创新融资能力。',
      frequency: '高频信条 · 2022-2026',
    },
    {
      title: '维护央行独立性与多边规则秩序',
      detail: '在经济与地缘多重冲击下，坚守制度公信力、跨国政策协调与金融体系审慎监管底线。',
      frequency: '一贯信条 · 2011-2026',
    },
  ],
  'Christophe Fouquet': [
    {
      title: '光刻技术创新延续芯片降本定律',
      detail: '通过 Low-NA 与 High-NA EUV 系统持续提升曝光精度与晶圆产出率，支撑 AI 算力芯片每瓦性能长期跃升。',
      frequency: '高频信条 · 2018-2026',
    },
    {
      title: '十年尺度的超长周期产能协同',
      detail: '极紫外光刻系统高度复杂，必须与头部晶圆厂和光学、光源供应商提前数年共研规格并锁定产能爬坡。',
      frequency: '核心战略 · 2024-2026',
    },
    {
      title: '以客户经济性定义新一代设备演进',
      detail: '不只追求极限物理分辨率，更强调设备可靠性、运行效率与全生命周期成本（CoO）优势。',
      frequency: '底层基因 · 2008-2026',
    },
  ],
  'David Ricks': [
    {
      title: '以高研发密度押注同类首创（First-in-Class）新药',
      detail: '集中资源攻克代谢、肿瘤、神经退行性疾病等重大未满足医疗需求，用颠覆性疗效而非营销驱动长期增长。',
      frequency: '核心信条 · 2017-2026',
    },
    {
      title: '重资产自建供应链化解重磅药产能瓶颈',
      detail: '对于 GLP-1 及新一代口服/多靶点疗法，提前投入数百亿美元建设全球制造基地是兑现商业放量的硬前提。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '拥抱 AI 与开放合作加速药物发现',
      detail: '结合内部研发、精准并购与计算生物学工具缩短临床前筛选周期，把创新药物更快带给全球患者。',
      frequency: '核心战略 · 2022-2026',
    },
  ],
  'Donald Trump': [
    {
      title: '美国优先与本土制造业回流',
      detail: '以关税谈判、税收激励和能源松绑为杠杆，推动半导体、AI 基础设施与核心制造业产能回归美国本土。',
      frequency: '核心信条 · 2017-2026',
    },
    {
      title: '放松监管以赢得 AI 与前沿科技竞赛',
      detail: '主张移除繁琐联邦审批与合规障碍，把算力中心审批、能源供给与前沿科研上升至国家竞争优先级。',
      frequency: '高频信条 · 2025-2026',
    },
    {
      title: '廉价充沛能源支撑工业与算力扩张',
      detail: '强调通过扩大本土油气与多元基荷电力供给降低能源成本，为高耗能制造业和超级数据中心提供底座。',
      frequency: '一贯信条 · 2016-2026',
    },
  ],
  'Fatih Birol': [
    {
      title: '能源安全绝不用一种依赖替代另一种依赖',
      detail: '在从化石能源迈向清洁技术的转型过程中，必须同步推动关键矿产、光伏、电池与电网供应链的多元化。',
      frequency: '核心信条 · 2021-2026',
    },
    {
      title: '迈入以电网与清洁电力为核心的“电力时代”',
      detail: 'AI 数据中心、电动车与工业电气化共同拉动电力需求激增，电网扩容与灵活性改造已成能源转型最大瓶颈。',
      frequency: '高频信条 · 2024-2026',
    },
    {
      title: '兼顾油气底线安全与净零路径的务实转型',
      detail: '基于客观能源数据制定政策建议，在稳步提升核电、可再生能源比重的同时保障传统能源过渡期稳定供应。',
      frequency: '一贯信条 · 2015-2026',
    },
  ],
  'Howard Marks': [
    {
      title: '第二层次思维与逆向赔率判断',
      detail: '仅得出“好公司”的共识结论无法创造超额收益，必须思考市场预期是否已过度定价并寻找非对称赔率。',
      frequency: '底层基因 · 1990-2026',
    },
    {
      title: '敬畏周期摆动，不预测宏观但感知温度',
      detail: '市场情绪永远在过度乐观与过度恐慌之间摆动，投资人的核心任务是识别当前所处周期位置并动态调整攻守。',
      frequency: '核心信条 · 1995-2026',
    },
    {
      title: '以控制下行风险替代盲目追逐弹性',
      detail: '无论是信用债还是 AI 数据中心重资产融资，安全边际、现金流覆盖与融资成本约束永远决定长期胜率。',
      frequency: '一贯信条 · 1985-2026',
    },
  ],
  'Jack Ma': [
    {
      title: '让天下没有难做的生意与中小企业普惠',
      detail: '坚持通过数字基础设施降低普通创业者与小微企业的交易、支付与出海门槛，以生态繁荣带动平台成长。',
      frequency: '底层基因 · 1999-2026',
    },
    {
      title: 'AI 时代教育重在好奇心、想象力与同理心',
      detail: '不要让孩子与机器比拼记忆和计算速度，而要保护提出独特问题、独立判断和团队协作的人类核心能力。',
      frequency: '高频信条 · 2018-2026',
    },
    {
      title: '高科技最终要呵护人间烟火',
      detail: '技术变革再宏大，落脚点仍是解决普通人的日常痛点，让世界更温暖、更有温度，而非制造冰冷壁垒。',
      frequency: '核心信条 · 2024-2026',
    },
  ],
  'John Ternus': [
    {
      title: '芯片、硬件结构与软件系统的深度协同',
      detail: '苹果产品的代差体验来自自研芯片架构、精密工业设计与操作系统从第一天起的联合定义，而非堆砌参数。',
      frequency: '底层基因 · 2001-2026',
    },
    {
      title: '以极致可靠性与工艺细节兑现大规模交付',
      detail: '前沿形态创新必须经历严苛的耐用性、散热、续航与量产一致性打磨，成熟后才交付给全球亿级用户。',
      frequency: '核心信条 · 2021-2026',
    },
    {
      title: '协作谦逊与跨专业工程团队共创',
      detail: '复杂硬件与端侧智能没有单点英雄，依赖材料、硅工程、算法与工业设计团队长期相互学习与紧密咬合。',
      frequency: '管理原则 · 2021-2026',
    },
  ],
  'Larry Ellison': [
    {
      title: '企业核心数据与专业软件不可替代',
      detail: '驳斥“AI 终结 SaaS”论调，认为企业级核心业务系统必须把私有数据、安全合规与 AI 智能体深度融合并做完整。',
      frequency: '高频信条 · 2024-2026',
    },
    {
      title: '开放多云数据库与高性能算力集群战略',
      detail: '打破单一云厂商锁定，让 Oracle 数据库原生运行在各大公有云之上，同时集中资本押注超大规模 AI 算力底座。',
      frequency: '核心战略 · 2023-2026',
    },
    {
      title: '聚焦核心优势、果断战略取舍',
      detail: '不追求面面俱到，果断剥离非核心硬件包袱，把资本与工程密度集中于数据库、企业应用与高性价比云基建。',
      frequency: '底层基因 · 1977-2026',
    },
  ],
  'Larry Page': [
    {
      title: '追求 10 倍改进而非 10% 渐进修补',
      detail: '设定看似不可能的“登月式（Moonshot）”目标往往比小步改良竞争更少、更能激发真正的技术范式突破。',
      frequency: '底层基因 · 1998-2026',
    },
    {
      title: '牙刷测试：打造每天高频改善生活的产品',
      detail: '真正伟大的科技产品应像牙刷一样每天被全球数十亿人自然使用，并持续减少人机交互的摩擦感。',
      frequency: '核心信条 · 2011-2026',
    },
    {
      title: '用清晰组织边界释放长期研发潜能',
      detail: '通过 Alphabet 式的架构分工，让成熟核心业务与高风险前沿探索各自拥有独立负责人与长期耐心资本。',
      frequency: '管理原则 · 2015-2026',
    },
  ],
  'Marc Raibert': [
    {
      title: '动态平衡是具身机器人走进现实世界的根基',
      detail: '机器人在非结构化真实环境中必须具备抗扰动、跑跳与瞬时恢复平衡的物理本能，而非只停留在静态实验室。',
      frequency: '底层基因 · 1980-2026',
    },
    {
      title: '智能感知与运动控制融合，而非仅追求外形拟人',
      detail: '机器人是否真正“像人”取决于理解环境、灵巧操作和解决日常实际任务的能力，外观只是服务于功能的维度。',
      frequency: '核心信条 · 2022-2026',
    },
    {
      title: '以长期基础科研攻克通用机器人“最后一公里”',
      detail: '跳出短期商业交付压力，围绕认知、灵巧操作与运动智能开展跨学科基础研究，推动下一代实用机器人诞生。',
      frequency: '高频信条 · 2022-2026',
    },
  ],
  'Mary Barra': [
    {
      title: '零事故、零排放、零拥堵的长期愿景',
      detail: '即使短期市场增速波动，仍坚定把纯电平台与智能辅助驾驶视作汽车产业不可逆转的终极方向。',
      frequency: '核心信条 · 2017-2026',
    },
    {
      title: '以模块化平台与资本纪律平衡转型节奏',
      detail: '在推进电动化与软件定义汽车的同时，依据消费者需求灵活调配燃油与电动产能，确保现金流与盈利质量。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '安全优先与渐进规模化的自动驾驶落地',
      detail: '围绕 Super Cruise 等高可靠场景逐步扩展脱眼驾驶能力，把工程安全冗余与用户体验放在激进宣传之前。',
      frequency: '核心战略 · 2020-2026',
    },
  ],
  'Masayoshi Son': [
    {
      title: '以三十年视野重仓“信息革命”与 ASI',
      detail: '坚信人工超级智能（ASI）将在未来十年重塑全部人类产业，宁可承担剧烈周期波动也要抢占时代基础设施制高点。',
      frequency: '核心信条 · 1981-2026',
    },
    {
      title: '芯片架构、算力、电力与机器人四位一体布局',
      detail: '以 Arm 架构为枢纽，联动数据中心、绿色电力与企业级 AI 应用，构建下一代智能社会的底层资源网络。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '先自用验证、再规模复制的组织进化观',
      detail: '要求软银集团内部率先全面部署 AI 智能体以检验真实生产率，再向日本与全球企业输出可落地方案。',
      frequency: '管理原则 · 2024-2026',
    },
  ],
  'Olivier Blum': [
    {
      title: '电气化、自动化与数字化的三元融合',
      detail: '算力增长离不开配电、液冷与能效管理等实体底座，数字软件只有与工业电气硬件耦合才能释放真实节能价值。',
      frequency: '核心信条 · 2022-2026',
    },
    {
      title: '能源转型与 AI 数据中心双轮驱动',
      detail: '将中低压配电、微电网与数据中心全链路热电方案作为核心增长引擎，助力客户在扩容算力同时达成脱碳目标。',
      frequency: '高频信条 · 2024-2026',
    },
    {
      title: '全球化技术底座叠加多中心本地化运营',
      detail: '在欧美、中国、印度等主要区域建立本土研发与供应链闭环，以贴近客户的方式提升工业韧性。',
      frequency: '管理原则 · 2015-2026',
    },
  ],
  'Pan Gongsheng': [
    {
      title: '稳健灵活的逆周期宏观审慎调控',
      detail: '兼顾稳增长、稳物价与防风险，综合运用利率、流动性工具与结构性政策引导金融资源流向实体经济。',
      frequency: '核心信条 · 2012-2026',
    },
    {
      title: '坚决守住不发生系统性金融风险底线',
      detail: '针对非银机构赎回负反馈、债市波动与跨境资本流动提前创设规则化流动性支持工具，完善金融稳定安全网。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '推进高水平金融开放与现代央行框架建设',
      detail: '完善跨境支付、本币结算与外资机构准入机制，在开放环境中同步评估 AI 等新技术对通胀和就业的结构性影响。',
      frequency: '核心战略 · 2023-2026',
    },
  ],
  'Sanjay Mehrotra': [
    {
      title: '没有高带宽内存，就没有现代 AI 算力',
      detail: 'AI 大模型正从纯算力受限转向内存带宽与容量受限，HBM 与先进 DRAM 已从周期大宗品跃升为战略核心部件。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '以制程领先与能效比定义存储价值公式',
      detail: '同时攻克更大容量、更高带宽与更低功耗三大指标，帮助数据中心客户在有限电力预算内榨取最高推理吞吐。',
      frequency: '核心信条 · 2017-2026',
    },
    {
      title: '强化供应链韧性与跨周期纪律扩张',
      detail: '在美日欧亚均衡布局先进存储制造基地，以技术节点领先和产品组合升级穿越半导体传统库存周期。',
      frequency: '管理原则 · 2017-2026',
    },
  ],
  'Scott Strazik': [
    {
      title: '电气化与脱碳并重的全球电力底座建设',
      detail: '面对 AI 数据中心与工业回流带来的数十年一遇电力超级周期，必须同步扩充燃气轮机、核电与高压电网设备供给。',
      frequency: '核心信条 · 2024-2026',
    },
    {
      title: '精益运营与高质量长周期订单履约',
      detail: '坚持精益制造原则，严格把控长交期燃气与电网设备利润率与交付确定性，把在手巨额积压订单转化为持续现金流。',
      frequency: '高频信条 · 2022-2026',
    },
    {
      title: '以可靠可负担电力服务社区与实体经济',
      detail: '能源政策与工程决策不能脱离普通家庭和社区承受力，必须在供电可靠性、成本可负担与减排之间找到务实解。',
      frequency: '核心原则 · 2024-2026',
    },
  ],
  'Sergey Brin': [
    {
      title: '前沿科研直觉与一线工程实践紧密结合',
      detail: '重返模型研发一线写代码与调实验，坚信技术突破来自高密度小团队对底层算法与数据规律的直接洞察。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '跨任务泛化与递归自我改进（RSI）飞轮',
      detail: '观察到编程、数学与推理之间存在强正迁移，未来最强模型将通过与研究员协同迭代显著加速自身进化。',
      frequency: '核心信条 · 2025-2026',
    },
    {
      title: '诚实复盘时机与成本，让硬科技真正成熟落地',
      detail: '反思 Google Glass 等早期探索的经验，强调前沿硬件与 AI 产品必须跨过成本、功耗与日常体验门槛再全面铺开。',
      frequency: '底层基因 · 2012-2026',
    },
  ],
  'Tekedra Mawakana': [
    {
      title: '安全可验证是自动驾驶规模化的唯一通行证',
      detail: '坚持公开碰撞与安全里程数据、与监管机构及急救部门深度协同，用透明记录而非激进承诺赢得公众信任。',
      frequency: '核心信条 · 2017-2026',
    },
    {
      title: '先建图验证、再本地化稳健复制的扩张节奏',
      detail: '每进入一座新城市都坚持先人工测绘、分阶段测试、融入本地公共交通与就业生态，确保无人驾驶服务高可靠运行。',
      frequency: '高频信条 · 2021-2026',
    },
    {
      title: '以车端全栈智能决策打造可信赖出行体验',
      detail: '围绕定位、感知、预测与行动四大环节持续打磨 Waymo Driver，让无人车成为城市日常安全出行的基础设施。',
      frequency: '核心战略 · 2021-2026',
    },
  ],
  'Tobias Meyer': [
    {
      title: '全球贸易韧性优先于短期关税噪音',
      detail: '纵然贸易摩擦频发，数据中心硬件、生命科学与跨境电商仍持续重塑并拉动高附加值全球物流网络需求。',
      frequency: '高频信条 · 2024-2026',
    },
    {
      title: '以网络效率与运营纪律放大盈利弹性',
      detail: '通过自动化分拣、AI 路由优化与资产精细定价，将庞大的全球快递与货运网络转化为可持续的自由现金流。',
      frequency: '核心信条 · 2023-2026',
    },
    {
      title: '聚焦高增长垂直赛道与可持续绿色物流',
      detail: '围绕 2030 战略重点深耕医药冷链、新能源供应链与低碳航空/海运方案，构筑差异化壁垒。',
      frequency: '核心战略 · 2024-2026',
    },
  ],
  'Wang Xing': [
    {
      title: '帮大家吃得更好，生活更好（本地履约闭环）',
      detail: '无论前端 AI 入口如何变化，真实的高频需求、线下供给密度与即时配送履约闭环才是本地生活不可替代的护城河。',
      frequency: '底层基因 · 2010-2026',
    },
    {
      title: '克制投入、拒绝低质价格内卷',
      detail: '反对低于成本价的补贴消耗战，也不盲目卷入纯“Token 工厂”军备竞赛，坚持把算力与资本花在产生正向回报的业务闭环。',
      frequency: '高频信条 · 2024-2026',
    },
    {
      title: '科技赋能实体零售与全球化长期拓荒',
      detail: '持续投入无人机配送、自动配送车、自研大模型与海外本地服务（Keeta），以长期耐心拓展业务边界。',
      frequency: '核心战略 · 2021-2026',
    },
  ],
  'Zhang Yiming': [
    {
      title: '延迟满足与十年尺度的长期探索',
      detail: '不追求短期财务数据最大化，愿意为大模型基础科研、全球化内容生态与长期人才储备让渡阶段性收益。',
      frequency: '底层基因 · 2012-2026',
    },
    {
      title: '警惕“过拟合”，保持跨领域好奇心与务实浪漫',
      detail: '借用机器学习“过拟合”警示组织与个人：过往专业经验可能成为陌生创新问题的盲区，必须始终保持开放学习与第一性思考。',
      frequency: '核心信条 · 2019-2026',
    },
    {
      title: 'Context, not Control：用信息透明驱动高密度人才协同',
      detail: '反对层层审批官僚化，通过共享充分上下文、扁平沟通与清晰目标让优秀团队自主做出高质量判断。',
      frequency: '管理原则 · 2015-2026',
    },
  ],
  'Zhou Jian': [
    {
      title: '先攻工业制造刚需，再渐进走入家庭服务',
      detail: '清晰区分工业场景明确的生产力需求与消费级家庭生态的漫长拐点，优先让全尺寸人形机器人在汽车与物流产线实训交付。',
      frequency: '高频信条 · 2023-2026',
    },
    {
      title: '全栈自研伺服驱动与端侧多模态理解',
      detail: '坚持核心关节舵机、运动控制算法与真实产线场景数据双轮积累，构建人形机器人软硬件一体化工程壁垒。',
      frequency: '底层基因 · 2012-2026',
    },
    {
      title: '十年长跑心态看待人形机器人产业重构',
      detail: '不急于用炫技短片透支行业预期，着眼未来 20-30 年柔性制造与劳动力结构变迁扎实推进商业化放量。',
      frequency: '核心信条 · 2024-2026',
    },
  ],

  // === 14 Leaders Upgraded from 2 -> 3 Core Values for Balanced 3-Column Display ===
  'Robin Zeng': [
    {
      title: '把极限制造做到 PPB 级缺陷控制',
      detail: '在 TWh 时代，唯有将电芯安全缺陷率从百万分之一压缩至十亿分之一，才能同时赢得全球头部车企与电网储能信任。',
      frequency: '底层基因 · 2018-2026',
    },
  ],
  'Wang Chuanfu': [
    {
      title: '技术鱼池战略：随时捞出下一代颠覆方案',
      detail: '保持庞大的工程师团队与超前基础研发储备，在刀片电池、DM 混动、易四方与全民智驾关键节点迅速规模化量产。',
      frequency: '核心战略 · 2019-2026',
    },
  ],
  'Pony Ma': [
    {
      title: '科技向善与生态共生底线',
      detail: '在推进大模型、云与社交内容演进时，强调合规安全、用户体验克制以及与开发者和实体产业的长期共赢。',
      frequency: '底层基因 · 2019-2026',
    },
  ],
  'Ren Zhengfei': [
    {
      title: '以客户为中心、力出一孔的压强投入',
      detail: '绝不分散资源做机会主义扩张，把长期利润持续压向通信、计算、鸿蒙与智能网联等核心主航道，直到形成决定性突破。',
      frequency: '底层基因 · 1987-2026',
    },
  ],
  'Wang Xingxing': [
    {
      title: '全球开源开发者生态加速具身智能进化',
      detail: '通过开放 SDK、运动控制接口与高性价比平台让全球高校和开发者参与训练，用社区合力缩短通用机器人到来时间。',
      frequency: '核心战略 · 2023-2026',
    },
  ],
  'Robin Li': [
    {
      title: '以芯片-框架-模型-应用四层全栈协同提效',
      detail: '坚持端到端优化全栈 AI 体系，通过自研算力、飞桨框架与文心大模型协同压缩推理成本并放大应用层效果涌现。',
      frequency: '核心战略 · 2023-2026',
    },
  ],
  'Eddie Wu': [
    {
      title: '聚焦核心业务、重塑创业者敏捷组织',
      detail: '果断剥离非核心资产、启用年轻一线管理者，让庞大平台重新围绕电商体验与 AI 云计算两大主战线轻装上阵。',
      frequency: '管理原则 · 2023-2026',
    },
  ],
  'Warren Buffett': [
    {
      title: '管理层品格与股东利益高度一致',
      detail: '高度看重企业掌舵者的诚信、理性资本配置能力以及长期经营视野，绝不与缺乏品格底线的管理者共事。',
      frequency: '一贯信条 · 1970-2026',
    },
  ],
  'Ray Dalio': [
    {
      title: '创意择优（Idea Meritocracy）与可信度加权',
      detail: '让最合理的逻辑而非职级高低赢得争论，通过系统记录历史判断准确率对不同意见赋予动态可信度权重。',
      frequency: '管理原则 · 2010-2026',
    },
  ],
  'Jamie Dimon': [
    {
      title: '以最高治理标准与一线实干穿越周期',
      detail: '反对纸面官僚主义，强调深入业务细节、直面坏消息并保持坦诚透明，确保大型机构在动荡环境下保持执行力。',
      frequency: '管理原则 · 2006-2026',
    },
  ],
  'Larry Fink': [
    {
      title: '以统一风控科技（Aladdin）度量全组合风险',
      detail: '相信透明、实时的数据与风险建模是管理数万亿美元跨资产组合的基石，用技术能力连接全球机构与个人投资者。',
      frequency: '底层基因 · 1988-2026',
    },
  ],
  'Tim Cook': [
    {
      title: '将环保碳中和与供应链韧性融入经营底座',
      detail: '把清洁能源制造、循环材料与多元化全球供应链作为长期竞争优势，而非短期合规成本。',
      frequency: '核心信条 · 2015-2026',
    },
  ],
  'Andy Jassy': [
    {
      title: '以客户至上倒推基础设施原语（Primitives）',
      detail: '不替客户预设单一开发方式，而是提供高可靠、可自由组合的云、存储、安全与模型原语，释放开发者创造力。',
      frequency: '底层基因 · 2006-2026',
    },
  ],
  'Lisa Su': [
    {
      title: '用高目标工程执行力赢得长期信任',
      detail: '半导体翻盘没有捷径，唯有按季度稳扎稳打兑现架构承诺、提升执行可靠性，才能让超大规模客户放心交付核心负载。',
      frequency: '管理原则 · 2014-2026',
    },
  ],
};

/**
 * Idempotently backfills missing core values (0 -> 3) and tops up 2-item leaders to 3 items,
 * and upgrades any generic fallback `skillConfig.coreValues` to use the leader's real core beliefs.
 */
export async function syncLeaderCoreValuesAndSkills(): Promise<void> {
  const allLeaders = await db.select().from(leaders);

  for (const row of allLeaders) {
    const enrichment = LEADER_CORE_VALUES_ENRICHMENT[row.name];
    if (!enrichment || enrichment.length === 0) continue;

    const existing = Array.isArray(row.coreValues) ? row.coreValues : [];
    const existingTitles = new Set(existing.map((item) => item.title.trim()));

    const merged: CoreValueItem[] = [...existing];
    for (const item of enrichment) {
      if (merged.length >= 3) break;
      if (!existingTitles.has(item.title.trim())) {
        merged.push(item);
        existingTitles.add(item.title.trim());
      }
    }

    const coreValuesChanged = merged.length !== existing.length;

    let updatedSkill = row.skillConfig;
    let skillChanged = false;
    if (updatedSkill && Array.isArray(updatedSkill.coreValues)) {
      const hasGenericFallback = updatedSkill.coreValues.some(
        (v) => v.includes('一线产业规律') || v.includes('坚持可验证的长期复利')
      );
      if (hasGenericFallback && merged.length > 0) {
        updatedSkill = {
          ...updatedSkill,
          coreValues: merged.map((cv) => `${cv.title}：${cv.detail}`),
          updatedAt: new Date().toISOString(),
        };
        skillChanged = true;
      }
    }

    if (coreValuesChanged || skillChanged) {
      await db
        .update(leaders)
        .set({
          ...(coreValuesChanged ? { coreValues: merged } : {}),
          ...(skillChanged && updatedSkill ? { skillConfig: updatedSkill } : {}),
        })
        .where(eq(leaders.id, row.id));
    }
  }
}
