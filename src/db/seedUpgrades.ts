import { and, eq, isNull } from 'drizzle-orm';
import { db } from './index.ts';
import {
  atomicViewpoints,
  leaders,
  paperProductBridges,
  rawContents,
} from './schema.ts';
import type { BridgeStage, DomainTag, VerificationStatus } from '../lib/constants.ts';

interface TrackRecordCalibrationSeed {
  leaderName: string;
  matchSubstring: string; // matches summary or evidenceQuote
  status: VerificationStatus;
  note: string;
  evidenceUrl?: string;
  verifiedAt: string;
}

/**
 * Curated, fact-based historical/near-term prediction track record calibrations
 * so users can evaluate each leader's real-world pacing accuracy (short-term vs long-term).
 */
export const TRACK_RECORD_CALIBRATION_SEEDS: TrackRecordCalibrationSeed[] = [
  {
    leaderName: 'Sam Altman',
    matchSubstring: 'persistent memory',
    status: 'fulfilled',
    note: '2026 Q4 进展复盘：跨会话持久记忆与后台深度研究代理已面向 Pro/Team 席位全量推送，短期产品节奏基本按期兑现。',
    evidenceUrl: 'https://openai.com/news/',
    verifiedAt: '2026-11-26T00:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    matchSubstring: '能源',
    status: 'partially_met',
    note: '2026 复盘：北美超大规模数据中心确实全面转向绑定核电/燃气长协，但聚变商业供电仍远未兑现，核心瓶颈如期从芯片转向并网电力。',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: 'Blackwell Ultra',
    status: 'fulfilled',
    note: '2026 Q4 供应链核验：液冷机柜良率与产能爬坡在 Q4 明显提速，头部云厂商 Blackwell Ultra 机架交付已进入规模放量期。',
    evidenceUrl: 'https://nvidianews.nvidia.com/',
    verifiedAt: '2026-11-25T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: '物理 AI',
    status: 'partially_met',
    note: '2026 复盘：汽车与 3C 头部工厂已广泛引入数字孪生仿真与机械臂闭环，但全厂级通用人形部署仍处于小批量试点阶段。',
    verifiedAt: '2026-11-18T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: 'Optimus',
    status: 'delayed',
    note: '2026 Q4 客观复盘：Optimus 在特斯拉自有工厂的电池分拣与搬运测试持续推进，但对外大规模量产与灵巧手良率较早年激进时间表延后约 6-9 个月。',
    verifiedAt: '2026-11-22T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: '电力',
    status: 'fulfilled',
    note: '2026 复盘：2024 年预言“芯片短缺之后紧接着是变压器与电力短缺”已全面应验，北美变电设备交付周期延长至 2-3 年。',
    verifiedAt: '2026-11-15T00:00:00Z',
  },
  {
    leaderName: 'Satya Nadella',
    matchSubstring: 'SaaS',
    status: 'fulfilled',
    note: '2026 企业软件复盘：多家头部 SaaS 厂商已将商业模式从“按人头席位”转向“按智能体任务量/结果计费”，业务逻辑向 Agent 编排层迁移趋势确立。',
    verifiedAt: '2026-11-19T00:00:00Z',
  },
  {
    leaderName: 'Dario Amodei',
    matchSubstring: '软件工程',
    status: 'partially_met',
    note: '2026 复盘：在单元测试、代码审查与脚手架重构中 AI 代码占比已超 60%，但复杂存量分布式系统的架构级重构仍高度依赖资深工程师把关。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
  {
    leaderName: 'Andrej Karpathy',
    matchSubstring: '人类在环',
    status: 'fulfilled',
    note: '2026 工业界实证：纯无人值守长程 Coding Agent 仍频现幻觉与状态漂移，“可控自主滑块 + 人类在环验收”已成为主流工程团队共识。',
    verifiedAt: '2026-11-23T00:00:00Z',
  },
  {
    leaderName: 'Yann LeCun',
    matchSubstring: 'LLM',
    status: 'partially_met',
    note: '2026 复盘：纯自回归语言模型在物理操作与空间规划上的局限性得到广泛证实，但结合推理强化学习的 LLM 在数学与代码上仍大幅超越其早期悲观预期。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
  {
    leaderName: 'Liang Wenfeng',
    matchSubstring: '推理成本',
    status: 'fulfilled',
    note: '2026 市场核验：开源推理蒸馏与稀疏 MoE 架构确实在 6 个月内把企业级复杂推理 API 单位成本压降了一个数量级，打破高价闭源垄断。',
    evidenceUrl: 'https://arxiv.org/abs/2501.12948',
    verifiedAt: '2026-11-24T00:00:00Z',
  },
  {
    leaderName: 'Demis Hassabis',
    matchSubstring: 'AlphaFold',
    status: 'fulfilled',
    note: '2026 临床进展：基于 AlphaFold 3 与生成式分子建模的多个肿瘤与免疫管线已推进至 IND 申报及首批人体临床阶段。',
    evidenceUrl: 'https://www.nature.com/articles/s41586-024-07487-w',
    verifiedAt: '2026-11-19T00:00:00Z',
  },
  {
    leaderName: 'Fei-Fei Li',
    matchSubstring: '空间',
    status: 'fulfilled',
    note: '2026 产业复盘：3D 空间智能与可交互世界模型在机器人仿真数据合成与工业设计领域迅速成为新融资与研发主航道。',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'David Ricks',
    matchSubstring: 'orforglipron',
    status: 'fulfilled',
    note: '2026 年 4 月 1 日，美国 FDA 通过快速优先通道正式批准礼来每日一次口服 GLP-1 减重药 Orforglipron（商品名 Foundayo）上市，如期在 2026 年二季度兑现。',
    evidenceUrl: 'https://www.pharmtech.com/view/fda-s-50-day-nme-approval-changes-drug-development-rules',
    verifiedAt: '2026-04-01T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: 'first Starships to Mars',
    status: 'delayed',
    note: '2026 年秋冬季地火转移发射窗口未执行无人星舰赴火星发射，SpaceX 将近期重心转向星舰轨道回收与 NASA 阿尔忒弥斯登月任务，火星货运发射顺延至不早于 2028 年窗口。',
    evidenceUrl: 'https://www.spacex.com/humanspaceflight/mars',
    verifiedAt: '2026-11-25T00:00:00Z',
  },
  {
    leaderName: 'Mark Zuckerberg',
    matchSubstring: 'most of the code',
    status: 'partially_met',
    note: '2026 年 3 月公开披露显示，Meta 内部已将工程师 AI 辅助编码采用率目标提至 75% 并与绩效挂钩，但公司尚未披露经审计的“核心 AI 研发代码过半由 AI 编写”最终占比。',
    evidenceUrl: 'https://enterpriseai.economictimes.indiatimes.com/news/industry/meta-targets-75-ai-assisted-coding-for-engineers-amid-job-cuts/129903037',
    verifiedAt: '2026-03-30T00:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    matchSubstring: 'intern-level AI research assistant',
    status: 'fulfilled',
    note: 'OpenAI 于 2026 年 9 月公开宣布已建成内部“自动化研究实习生”智能体，可承接需人工数日完成的明确科研任务，如期达成第一阶段目标。',
    evidenceUrl: 'https://www.techradar.com/pro/openai-says-it-has-built-an-automated-research-intern-to-carry-out-menial-tasks-and-its-only-just-getting-started',
    verifiedAt: '2026-09-10T00:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    matchSubstring: 'call-center',
    status: 'fulfilled',
    note: '2026 就业数据核验：多模态低延迟语音代理在北美客服中心与初级外包支持岗位已带来可观测的岗位缩编。',
    verifiedAt: '2026-11-24T00:00:00Z',
  },
  {
    leaderName: 'Yoshua Bengio',
    matchSubstring: 'RLHF',
    status: 'fulfilled',
    note: '2026 红队测试核验：多项独立评测证实传统 RLHF 易被多轮越狱与长程推理绕过，前沿实验室正转向形式化验证与可解释安全护栏。',
    evidenceUrl: 'https://www.science.org/doi/10.1126/science.adn0117',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Richard Sutton',
    matchSubstring: 'Era of Experience',
    status: 'fulfilled',
    note: '2026 范式核验：代码、数学与工具调用领域的纯环境奖励强化学习已全面取代静态人类标注微调，成为前沿模型性能提升主引擎。',
    verifiedAt: '2026-11-22T00:00:00Z',
  },
  {
    leaderName: 'Patrick Pouyanné',
    matchSubstring: '天然气',
    status: 'fulfilled',
    note: '2026 能源复盘：因核电审批周期长于数据中心建设速度，2026 年美国与中东 AI 园区新增基荷电力中燃气轮机+储能占比显著超预期。',
    verifiedAt: '2026-11-17T00:00:00Z',
  },
  {
    leaderName: 'Brett Adcock',
    matchSubstring: '工厂',
    status: 'delayed',
    note: '2026 Q4 核验：人形机器人在汽车总装线已完成特定工位闭环作业，但跨工位通用泛化与单机成本降至 2 万美元以内仍晚于此前预期。',
    verifiedAt: '2026-11-21T00:00:00Z',
  },
  // === Audited 2025–2026 Track Record Expansion ===
  {
    leaderName: 'Michael Saylor',
    matchSubstring: '比特币价格将在 2025 年底升至约 15 万美元',
    status: 'falsified',
    note: '比特币在 2025 年 10 月冲高至约 12.6 万美元后回落，2025 年 12 月 31 日收盘价约 8.75 万美元，远低于 15 万美元的年底预测目标。',
    evidenceUrl: 'https://www.statmuse.com/money/ask/bitcoin-price-dec-31.-2025',
    verifiedAt: '2026-01-02T00:00:00Z',
  },
  {
    leaderName: 'Changpeng Zhao',
    matchSubstring: '演化为一场由美国监管转向驱动的超级周期',
    status: 'falsified',
    note: '比特币在 2025 年 10 月创下约 12.6 万美元高点后，2026 年未演化为持续单边上行的“超级周期”，反而大幅回撤并在 2026 年底明显走弱，渣打银行等机构亦下调目标价，该年度超级周期预测证伪。',
    evidenceUrl: 'https://cryptobriefing.com/standard-chartered-cuts-bitcoin-target-60000/',
    verifiedAt: '2026-12-06T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: '2025 年 6 月于奥斯汀推出付费自动驾驶服务',
    status: 'fulfilled',
    note: '特斯拉 2025 年二季度 10-Q 正式确认于 2025 年 6 月在奥斯汀推出付费 Robotaxi 自动驾驶服务，按期兑现上线时间与地点承诺；截至 2026 年底奥斯汀地理围栏已扩展至 690 平方英里。',
    evidenceUrl: 'https://ir.tesla.com/_flysystem/s3/sec/000162828025035806/tsla-20250630-gen.pdf',
    verifiedAt: '2025-07-23T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: '将在 2026 年底前在美国范围内实现高度普及',
    status: 'partially_met',
    note: '截至 2026 年 12 月，特斯拉 Robotaxi 已将奥斯汀运营围栏扩展至 690 平方英里并覆盖得州主要城市及佛州部分试点，但尚未实现全美范围内的高度普及。',
    evidenceUrl: 'https://www.teslarati.com/tesla-expands-austin-robotaxi-geofence-to-include-major-suburbs/',
    verifiedAt: '2026-12-05T00:00:00Z',
  },
  {
    leaderName: 'Elon Musk',
    matchSubstring: '向第三方客户销售无方向盘无人出租车 Cybercab',
    status: 'partially_met',
    note: '2026 年 11 月中旬特斯拉开始向首批受邀个人买家开放 29,990 美元 Cybercab 订购并启动 12 月首批交付，但现阶段受限于指定地理围栏与每月 299 美元自动驾驶订阅，尚未全面开放无限制销售。',
    evidenceUrl: 'https://www.forbes.com/sites/kellyfleming/2026/12/03/teslas-cybercab-tests-us-regulatory-structure-honor-system-on-wheels/',
    verifiedAt: '2026-12-04T00:00:00Z',
  },
  {
    leaderName: 'Mark Zuckerberg',
    matchSubstring: '1 吉瓦级 AI 超算集群 Prometheus 投入运行',
    status: 'fulfilled',
    note: 'Meta 位于俄亥俄州 New Albany 的 1 吉瓦级 AI 超算集群 Prometheus 已于 2026 年 10 月正式上线投入前沿大模型训练，如期兑现 2026 年投运目标。',
    evidenceUrl: 'https://cryptobriefing.com/meta-prometheus-supercluster-ohio-ai-training/',
    verifiedAt: '2026-10-30T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: 'Vera Rubin 平台定档 2026 年下半年启动出货',
    status: 'fulfilled',
    note: '兑现 2025 年 GTC 确立的「一年一代」架构节奏，Vera Rubin 平台于 2026 年下半年如期启动规模出货，年底整机柜月交付量已突破 1,000 台关口。',
    evidenceUrl: 'https://www.tradingkey.com/analysis/stocks/us-stocks/262331728-nvidia-rubin-rack-shipments-top-1k-monthly-cloud-ai-roi-tradingkey',
    verifiedAt: '2026-11-30T00:00:00Z',
  },
  {
    leaderName: 'Jensen Huang',
    matchSubstring: 'Vera Rubin 六芯片协同 AI 超级计算平台进入全面量产',
    status: 'fulfilled',
    note: '英伟达 Vera Rubin 平台于 2026 年下半年如期进入大规模交付与云厂商部署阶段，年底整机柜月出货量已突破 1,000 台。',
    evidenceUrl: 'https://www.tradingkey.com/analysis/stocks/us-stocks/262331728-nvidia-rubin-rack-shipments-top-1k-monthly-cloud-ai-roi-tradingkey',
    verifiedAt: '2026-12-01T00:00:00Z',
  },
  {
    leaderName: 'C.C. Wei',
    matchSubstring: 'A16（1.6nm 级）先进制程路线图',
    status: 'partially_met',
    note: '台积电引入背面供电网络（Super Power Rail）的 A16 制程已按计划在 2026 年下半年达成量产就绪，但客户终端芯片大规模放量与出货主要落在 2027 年。',
    evidenceUrl: 'https://www.tsmc.com/english/dedicatedFoundry/technology/logic/l_A16',
    verifiedAt: '2026-11-28T00:00:00Z',
  },
  {
    leaderName: 'Ren Zhengfei',
    matchSubstring: '把寒气传递给每个人',
    status: 'fulfilled',
    note: '华为 2025 年年报显示全年营收 8,809 亿元、净利润 680 亿元（同比增长 8.7%）、经营现金流净额大增 44.1% 至 1,273.84 亿元，2023—2025 年“利润与现金流为中心”战略全面兑现。',
    evidenceUrl: 'https://www.huawei.com/cn/annual-report/2025',
    verifiedAt: '2026-03-31T00:00:00Z',
  },
  {
    leaderName: 'Wang Chuanfu',
    matchSubstring: '匈牙利塞格德工厂规划于 2026 年第四季度',
    status: 'delayed',
    note: '根据比亚迪及匈牙利方面 2026 年 12 月最新披露，塞格德乘用车工厂大规模投产与产能爬坡已顺延至 2027 年，未能按原规划在 2026 年第四季度启动大批量生产。',
    evidenceUrl: 'https://www.zaobao.com.sg/news/china/story20261203-10099492',
    verifiedAt: '2026-12-04T00:00:00Z',
  },
  {
    leaderName: 'Lei Jun',
    matchSubstring: '小米汽车 2026 年全年 55 万辆交付目标',
    status: 'partially_met',
    note: '小米汽车 2026 年 1—11 月累计交付 38.67 万辆，10 月与 11 月连续单月突破 5 万辆，全年预计收官约 44 万辆，增长强劲但未触及年初定下的 55 万辆交付目标。',
    evidenceUrl: 'https://www.moomoo.com/hans/news/post/1006210432',
    verifiedAt: '2026-12-02T00:00:00Z',
  },
  {
    leaderName: 'Demis Hassabis',
    matchSubstring: 'Isomorphic Labs 由 AI 设计的首批新药',
    status: 'delayed',
    note: 'Isomorphic Labs 于 2026 年 11 月完成 50 亿美元 C 轮融资并披露肿瘤与免疫方向积极临床前数据，但首批自研候选药物仍处于向人体临床试验推进的冲刺阶段，未能在 2026 年底前正式进入临床。',
    evidenceUrl: 'https://techcrunch.com/2026/11/17/isomorphic-labs-raises-5b-as-it-looks-to-take-drug-candidates-to-clinical-trials/',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Zhou Jian',
    matchSubstring: 'U1 系列，首发订单突破 13,361 台',
    status: 'fulfilled',
    note: '优必选 U1 系列发布后斩获超 1.33 万台首发订单并按期推进交付，弗若斯特沙利文 2026 报告同时确认优必选在全尺寸人形机器人营收与出货市占率上位居全球第一。',
    evidenceUrl: 'https://www.humanoidsdaily.com/news/ubtech-reports-104-revenue-surge-in-h1-2026-as-full-size-humanoids-drive-growth',
    verifiedAt: '2026-11-25T00:00:00Z',
  },
  {
    leaderName: 'Zhou Jian',
    matchSubstring: 'Walker S 系列正从新能源车厂实训迈向多机协同产线交付',
    status: 'fulfilled',
    note: '优必选 Walker S2 已启动批量工业交付并累计收获超 8 亿元企业级订单，同时启用年规划产能超万台的人形机器人超级智造工厂，兑现 2026 年工业规模交付拐点。',
    evidenceUrl: 'https://www.prnewswire.com/news-releases/ubtech-humanoid-robot-walker-s2-begins-mass-production-and-delivery-with-orders-exceeding-800-million-yuan-302616978.html',
    verifiedAt: '2026-11-20T00:00:00Z',
  },
  {
    leaderName: 'Bernt Børnich',
    matchSubstring: '家用人形机器人 NEO 开放预订',
    status: 'partially_met',
    note: '1X 已于 2026 年 4 月启用加州 Hayward 工厂并在年底面向开发者与早期客户启动 NEO 运行时交付，但目前家庭实操仍高度依赖远程“专家模式”遥操作，大规模自主家用交付尚处早期阶段。',
    evidenceUrl: 'https://www.humanoidsdaily.com/news/1x-neo-developers-december-runtime-2026-bornich',
    verifiedAt: '2026-12-04T00:00:00Z',
  },
  {
    leaderName: 'Charlie Munger',
    matchSubstring: '预警美国商业地产已陷入普遍困境',
    status: 'fulfilled',
    note: 'Trepp 商业地产抵押贷款（CMBS）统计显示，美国写字楼违约率于 2026 年初飙升至 12.34% 历史高位、11 月仍维持近 11.9%，全面印证“商业地产普遍承压但烈度不及 2008 年金融危机”的判断。',
    evidenceUrl: 'https://www.trepp.com/trepptalk/cmbs-delinquency-rate-falls-14-basis-points-to-7.73-in-november-2026',
    verifiedAt: '2026-11-30T00:00:00Z',
  },
  {
    leaderName: 'Tekedra Mawakana',
    matchSubstring: '每周提供 100 万次全无人驾驶出行服务',
    status: 'partially_met',
    note: '截至 2026 年 11 月底，Waymo 付费全无人驾驶服务已扩展至全美 14–15 个都会区、每周付费订单突破 50 万次，保持高速放量，但距 2026 年底每周 100 万次目标仍有约一半差距。',
    evidenceUrl: 'https://www.carc.com/news/waymo-paid-robotaxis-denver-san-diego-tampa-14-cities-november-2026',
    verifiedAt: '2026-11-30T00:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    matchSubstring: '进入职场并显著改变企业产出的首批 AI 智能体',
    status: 'fulfilled',
    note: 'OpenAI 企业报告及麦肯锡《The State of AI》全球调研均证实，首批 AI 智能体已进入编程、客服、法务核验与研发工作流并带来可观测效率提升，约四成大型企业迈入规模化扩展阶段。',
    evidenceUrl: 'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai',
    verifiedAt: '2026-01-15T00:00:00Z',
  },
  {
    leaderName: 'Sam Altman',
    matchSubstring: '能够独立得出新见解的系统',
    status: 'partially_met',
    note: '2026 年 OpenAI 内部前沿模型已产出离散几何反例及多篇附带 Lean 形式化验证的数学预印本，并引入外部学者协同审查；但大规模复杂科学猜想的同行评议与通用发现能力仍在持续验证中。',
    evidenceUrl: 'https://openai.com/index/building-scientific-understanding-with-academic-communities/',
    verifiedAt: '2026-10-20T00:00:00Z',
  },
  {
    leaderName: 'Andy Jassy',
    matchSubstring: '突破 100 万台机器人并上线 DeepFleet',
    status: 'fulfilled',
    note: '亚马逊确认全球履约中心部署机器人突破 100 万台，生成式 AI 调度基础模型 DeepFleet 落地后实测缩短机器人行进时间约 10%，持续拉高全链路履约效率。',
    evidenceUrl: 'https://www.aboutamazon.com/news/operations/amazon-million-robots-ai-foundation-model',
    verifiedAt: '2026-06-30T00:00:00Z',
  },
  {
    leaderName: 'Sundar Pichai',
    matchSubstring: '自 2026 年 12 月 1 日起扩大自助短信验证适用范围',
    status: 'fulfilled',
    note: '谷歌已按承诺自 2026 年 12 月 1 日起扩大自助短信验证适用范围，为受自动风控误封影响的账号提供快速自助解封通道。',
    evidenceUrl: 'https://techcrunch.com/2026/11/30/google-to-roll-out-sms-verification-to-resolve-automated-account-locks/',
    verifiedAt: '2026-12-02T00:00:00Z',
  },
  {
    leaderName: 'Geoffrey Hinton',
    matchSubstring: '2026 年起软件工程与常规白领岗位的替代速度',
    status: 'partially_met',
    note: '2026 年企业软件与就业监测显示，北美初级软件工程师与常规白领岗位招聘收缩已明显加速，AI 正在重塑脑力劳动结构，但资深技术与复杂决策岗位尚未出现全面替代潮。',
    evidenceUrl: 'https://fortune.com/2026/12/07/workday-ceo-aneel-bhusri-ai-replace-human-brain-labor-disruptor-saaspocalypse-brainstorm-ai/',
    verifiedAt: '2026-12-07T00:00:00Z',
  },
  {
    leaderName: 'He Xiaopeng',
    matchSubstring: '自动驾驶的“DeepSeek 时刻”正在到来',
    status: 'fulfilled',
    note: '2026 年小鹏将第二代视觉-语言-动作（VLA）端到端大模型与自研图灵 AI 芯片规模化装车，推动智驾与智舱架构合流，并已明确 2027 年全球高阶智驾订阅商业化路线。',
    evidenceUrl: 'https://www.xiaopeng.com/news/company_news/5511.html',
    verifiedAt: '2026-11-26T00:00:00Z',
  },
  {
    leaderName: 'Justin Sun',
    matchSubstring: '后量子抗破解升级计划并设定 2026 年测试网与主网推进时间表',
    status: 'partially_met',
    note: '波场已于 2026 年下半年在 Nile 测试网部署 NIST 标准的 Falcon-512 与 ML-DSA-44 抗量子签名算法，但完整生产级主网切换方案已延至 2027 年第一季度交付。',
    evidenceUrl: 'https://cryptobriefing.com/tron-post-quantum-cryptography-mainnet-ready/',
    verifiedAt: '2026-11-28T00:00:00Z',
  },
  {
    leaderName: 'Satya Nadella',
    matchSubstring: '模型与超大规模云基础设施的耦合关系将长期延续',
    status: 'fulfilled',
    note: '2025—2026 年前沿模型实验室与超大规模云商的算力及运行时绑定持续加深，AWS、Azure 与谷歌云资本开支连创新高，智能体工作流对云端状态存储与算力基建的强耦合全面应验。',
    evidenceUrl: 'https://fortune.com/2026/07/30/andy-jassy-amazon-capex-demand-aws-pga-tour/',
    verifiedAt: '2026-10-30T00:00:00Z',
  },
];

interface BridgeSeed {
  themeTitle: string;
  domainTag: DomainTag;
  stage: BridgeStage;
  estimatedLagMonths: number;
  paperLeaderName: string;
  paperUrlSubstring: string;
  industryTargets: Array<{ leaderName: string; domainTag?: DomainTag }>;
  translationMechanism: string;
  commercialSignal: string;
}

export const PAPER_PRODUCT_BRIDGE_SEEDS: BridgeSeed[] = [
  {
    themeTitle: '纯强化学习激发长程推理 → 推理算力厂架构与 Token 成本坍塌',
    domainTag: 'AI与世界模型',
    stage: 'mass_deployment',
    estimatedLagMonths: 6,
    paperLeaderName: 'Liang Wenfeng',
    paperUrlSubstring: '2501.12948',
    industryTargets: [
      { leaderName: 'Jensen Huang' },
      { leaderName: 'Sam Altman' },
      { leaderName: 'Dario Amodei' },
    ],
    translationMechanism:
      'DeepSeek-R1 论文验证基座模型经纯 RL 即可涌现反思与长思维链，迅速倒逼产业资本开支从“纯堆预训练集群”转向“高吞吐测试时推理（Test-Time Compute）专用架构与开源蒸馏”。',
    commercialSignal:
      '关键观测指标：Vera Rubin / Blackwell Ultra 推理每瓦特 Token 吞吐量，以及企业复杂任务 API 单价是否再降 5-10 倍。',
  },
  {
    themeTitle: '经验时代持续强化学习 → 自主编排企业软件与科研智能体',
    domainTag: '软件',
    stage: 'early_capex',
    estimatedLagMonths: 14,
    paperLeaderName: 'Richard Sutton',
    paperUrlSubstring: 'Era-of-Experience',
    industryTargets: [
      { leaderName: 'Satya Nadella' },
      { leaderName: 'Sam Altman' },
      { leaderName: 'Andrej Karpathy' },
    ],
    translationMechanism:
      'Silver & Sutton 提出静态人类数据边际递减、智能体须在真实环境奖励流中持续学习，直接对应微软与 OpenAI 将企业 SaaS 界面重构为带反馈闭环的自主 Agent 编排层。',
    commercialSignal:
      '关键观测指标：企业软件中“可自动验证结果”的编程、财务对账与运维工单闭环率突破 60% 的拐点。',
  },
  {
    themeTitle: '隐空间视频世界模型（V-JEPA 2）→ 具身智能与工厂机器人零样本规划',
    domainTag: '具身智能',
    stage: 'prototype',
    estimatedLagMonths: 18,
    paperLeaderName: 'Yann LeCun',
    paperUrlSubstring: '2506.09985',
    industryTargets: [
      { leaderName: 'Elon Musk' },
      { leaderName: 'Brett Adcock' },
      { leaderName: 'Jensen Huang' },
    ],
    translationMechanism:
      'V-JEPA 2 证明在抽象隐空间而非像素空间预测物理未来状态可大幅提升样本效率，正在与工业数字孪生仿真融合，解决人形机器人在非结构化工厂工位的长尾泛化瓶颈。',
    commercialSignal:
      '关键观测指标：无需大量人类遥操作示范即可完成新工位抓取与装配的灵巧手成功率与单机部署周期。',
  },
  {
    themeTitle: '极简表征与去噪生成统一架构 → 工业视觉与 3D 物理仿真管线降本',
    domainTag: 'AI与世界模型',
    stage: 'early_capex',
    estimatedLagMonths: 12,
    paperLeaderName: 'Kaiming He',
    paperUrlSubstring: '2511.13720',
    industryTargets: [
      { leaderName: 'Fei-Fei Li' },
      { leaderName: 'Mark Zuckerberg' },
      { leaderName: 'Jensen Huang' },
    ],
    translationMechanism:
      '何恺明团队剥离臃肿多阶段隐空间编码器、回归极简统一表征与生成缩放律，大幅降低 3D 空间世界模型与端侧视觉模型的训练与部署复杂度。',
    commercialSignal:
      '关键观测指标：空间世界模型实时渲染延迟降至 50ms 以内，并进入 AR 眼镜与工业质检边缘端芯片。',
  },
  {
    themeTitle: '非智能体“科学家 AI”与形式化安全护栏 → 高风险行业合规准入',
    domainTag: '公共政策与治理',
    stage: 'prototype',
    estimatedLagMonths: 15,
    paperLeaderName: 'Yoshua Bengio',
    paperUrlSubstring: '2502.15657',
    industryTargets: [
      { leaderName: 'Dario Amodei' },
      { leaderName: 'Geoffrey Hinton' },
      { leaderName: 'Demis Hassabis' },
    ],
    translationMechanism:
      'Bengio 论文警示黑盒自主代理的失控风险并主张可校准概率边界的 Scientist AI，正转化为前沿实验室的 RSP 安全分级协议与金融/医疗/电网等监管行业的上线硬门槛。',
    commercialSignal:
      '关键观测指标：主流云厂商与监管机构将“形式化安全验证与不确定性量化”纳入高危行业 AI 采购强制标准。',
  },
  {
    themeTitle: 'AlphaFold 3 生物分子统一扩散模型 → 湿实验自动化与 AI 制药临床转化',
    domainTag: '医药与生命科学',
    stage: 'early_capex',
    estimatedLagMonths: 24,
    paperLeaderName: 'Demis Hassabis',
    paperUrlSubstring: 's41586-024-07487-w',
    industryTargets: [
      { leaderName: 'Dario Amodei' },
      { leaderName: 'Sundar Pichai' },
      { leaderName: 'Sam Altman' },
    ],
    translationMechanism:
      'AlphaFold 3 将蛋白、核酸与小分子相互作用转化为可编程计算问题，结合云端机器人湿实验平台，使药企将早期苗头化合物筛选周期从数年压缩至数月。',
    commercialSignal:
      '关键观测指标：Isomorphic Labs 及头部 Biotech 的首批 AI 设计管线进入 I/II 期人体临床并公布客观缓解率数据。',
  },
  {
    themeTitle: '前向-前向算法与“必死计算”模拟硬件 → 打破 AI 数据中心兆瓦级能耗墙',
    domainTag: '能源',
    stage: 'theoretical',
    estimatedLagMonths: 48,
    paperLeaderName: 'Geoffrey Hinton',
    paperUrlSubstring: '2212.13345',
    industryTargets: [
      { leaderName: 'Patrick Pouyanné' },
      { leaderName: 'Elon Musk' },
      { leaderName: 'Sundar Pichai' },
    ],
    translationMechanism:
      'Hinton 指出软硬分离的数字反向传播已触及物理能耗极限，若转向软硬耦合的模拟计算可降耗数个数量级；在该路线成熟前的 3-5 年过渡期，能源巨头与科技公司被迫重金押注燃气轮机与 SMR 核电补齐基荷缺口。',
    commercialSignal:
      '关键观测指标：短期盯北美数据中心并网电力缺口与 SMR 批文节奏，中长期盯存算一体与光子/模拟推理芯片商用流片。',
  },
  {
    themeTitle: 'Willow 低于阈值量子纠错 & Quantum Echoes → 容错量子计算与新材料/药物模拟',
    domainTag: '半导体与算力基础设施',
    stage: 'prototype',
    estimatedLagMonths: 36,
    paperLeaderName: 'Sundar Pichai',
    paperUrlSubstring: 's41586-024-08449-y',
    industryTargets: [
      { leaderName: 'Sundar Pichai', domainTag: '半导体与算力基础设施' },
      { leaderName: 'Jensen Huang', domainTag: '半导体与算力基础设施' },
      { leaderName: 'Demis Hassabis', domainTag: '医药与生命科学' },
    ],
    translationMechanism:
      'Google Quantum AI 在 Willow 上首次实证扩大量子比特规模后逻辑错误率减半，并借 Quantum Echoes 跑通可验证量子优势，使容错量子计算从“理论纠错猜想”迈向量子化学、电池电解质与核磁共振分子建模的工程化路线。',
    commercialSignal:
      '关键观测指标：逻辑量子比特错误率突破 10⁻⁶ 商用门槛、量子-经典混合超算在电池材料与催化分子仿真上首次产出商业专利。',
  },
  {
    themeTitle: 'AlphaEvolve 自主算法发现（打破 56 年 Strassen 纪录）→ 芯片电路设计与数据中心调度优化',
    domainTag: 'AI与世界模型',
    stage: 'early_capex',
    estimatedLagMonths: 10,
    paperLeaderName: 'Demis Hassabis',
    paperUrlSubstring: '2506.13131',
    industryTargets: [
      { leaderName: 'Sundar Pichai', domainTag: 'AI与世界模型' },
      { leaderName: 'Jensen Huang', domainTag: '半导体与算力基础设施' },
      { leaderName: 'Hock Tan', domainTag: '半导体与算力基础设施' },
    ],
    translationMechanism:
      'AlphaEvolve 将大模型代码生成与自动化验证器结合，不仅攻克 4×4 复矩阵乘法等数学难题，更已直接优化 Google Borg 数据中心集群调度、TPU 算术电路与 Gemini 底层内核，开启“AI 自主优化 AI 基础设施”的自举飞轮。',
    commercialSignal:
      '关键观测指标：EDA 工具链、云数据中心调度器与 AI 编译器中由进化式代码智能体自动生成的生产级内核占比与能效提升幅度。',
  },
  {
    themeTitle: 'Anthropic 机制可解释性回路追踪（Circuit Tracing）→ 企业级高风险 AI 安全审计防线',
    domainTag: '软件',
    stage: 'prototype',
    estimatedLagMonths: 12,
    paperLeaderName: 'Dario Amodei',
    paperUrlSubstring: 'attribution-graphs/biology.html',
    industryTargets: [
      { leaderName: 'Dario Amodei', domainTag: '公共政策与治理' },
      { leaderName: 'Satya Nadella', domainTag: '软件' },
      { leaderName: 'Jamie Dimon', domainTag: '就业' },
    ],
    translationMechanism:
      'Anthropic 借跨层转码器与归因图首次观测到大模型内部多步规划与拒答幻觉回路，让 AI 安全对齐从“盲测提示词红队”升级为“白盒回路审计与特征干预”，直接服务金融、国防与医疗等强监管行业准入。',
    commercialSignal:
      '关键观测指标：头部银行与合规云平台是否将机制可解释性特征监控与自动熔断纳入高自主性 Agent 生产上线强制标准。',
  },
  {
    themeTitle: '空间 3D 世界模型（World Labs Marble & NVIDIA Cosmos）→ 具身机器人仿真与工业数字孪生',
    domainTag: '具身智能',
    stage: 'early_capex',
    estimatedLagMonths: 14,
    paperLeaderName: 'Fei-Fei Li',
    paperUrlSubstring: 'marble-world-model',
    industryTargets: [
      { leaderName: 'Jensen Huang', domainTag: '具身智能' },
      { leaderName: 'He Xiaopeng', domainTag: '具身智能' },
      { leaderName: 'Li Xiang', domainTag: '具身智能' },
    ],
    translationMechanism:
      'World Labs Marble、DeepMind Genie 3 与 NVIDIA Cosmos 攻克了持久三维几何一致性与物理感知合成轨迹难题，极大缓解了人形机器人与自动驾驶采集真实长尾数据的成本瓶颈，加速 VLA 具身大脑规模化训练。',
    commercialSignal:
      '关键观测指标：车企与人形机器人厂商在仿真合成数据上训练的策略直接零样本迁移至真机（Sim-to-Real）的成功率突破 85%。',
  },
  {
    themeTitle: '原生稀疏注意力（NSA）与单步平均流（MeanFlow）→ 长上下文与实时多模态推理降本',
    domainTag: 'AI与世界模型',
    stage: 'early_capex',
    estimatedLagMonths: 9,
    paperLeaderName: 'Liang Wenfeng',
    paperUrlSubstring: '2502.11089',
    industryTargets: [
      { leaderName: 'Sam Altman', domainTag: 'AI与世界模型' },
      { leaderName: 'Andy Jassy', domainTag: '软件' },
      { leaderName: 'Eddie Wu', domainTag: 'AI与世界模型' },
    ],
    translationMechanism:
      'DeepSeek NSA 硬件对齐稀疏注意力打破长上下文 O(N²) 显存墙，叠加何恺明 MeanFlow 单步生成框架免除多步迭代采样，使百万级上下文推理与实时高清视频生成的云端算力单价再次大幅坍塌。',
    commercialSignal:
      '关键观测指标：主流云厂商 128k–1M 长上下文 API 延迟与单价降幅，以及端侧设备本地运行高清实时多模态生成的落地进度。',
  },
  {
    themeTitle: '代谢三靶点（Retatrutide）与口服小分子 GLP-1（Orforglipron）→ 全球代谢慢病医药普惠化',
    domainTag: '医药与生命科学',
    stage: 'mass_deployment',
    estimatedLagMonths: 12,
    paperLeaderName: 'David Ricks',
    paperUrlSubstring: '41275875',
    industryTargets: [
      { leaderName: 'David Ricks', domainTag: '医药与生命科学' },
      { leaderName: 'Demis Hassabis', domainTag: '医药与生命科学' },
    ],
    translationMechanism:
      'Orforglipron 攻克非肽类口服小分子 GLP-1 生物利用度难题彻底摆脱冷链与注射笔产能约束，Retatrutide 三靶点激动剂则进一步拉高减重与关节/呼吸共病获益上限，推动代谢药物从高端减重走向全球基层慢病防治。',
    commercialSignal:
      '关键观测指标：口服小分子 GLP-1 全球医保覆盖进展、产能爬坡速度，以及三靶点药物在心血管与肝病适应症的扩展获批。',
  },
  {
    themeTitle: '端到端多模态智驾大模型（Waymo EMMA）→ 无图城市 NOA 与 Robotaxi 规模化落地',
    domainTag: '汽车与自动驾驶',
    stage: 'early_capex',
    estimatedLagMonths: 18,
    paperLeaderName: 'Sundar Pichai',
    paperUrlSubstring: '2410.23262',
    industryTargets: [
      { leaderName: 'Elon Musk', domainTag: '汽车与自动驾驶' },
      { leaderName: 'He Xiaopeng', domainTag: '汽车与自动驾驶' },
      { leaderName: 'Mary Barra', domainTag: '汽车与自动驾驶' },
    ],
    translationMechanism:
      'EMMA 证明可将预训练多模态大模型的世界常识直接注入端到端驾驶规划，打破传统模块化规则栈在复杂施工、交警手势等长尾城市场景的泛化上限，加速车企从高精地图依赖转向端到端 VLA 智驾架构。',
    commercialSignal:
      '关键观测指标：无安全员 Robotaxi 在多城扩张的每周付费单量、车端端到端模型接管间隔里程（MPI）跃升与硬件 BOM 成本下探。',
  },
  {
    themeTitle: '物理 AI 世界基础模型（NVIDIA Cosmos）→ 百万级仓储物流与具身产线合成训练',
    domainTag: '工业制造与物流',
    stage: 'early_capex',
    estimatedLagMonths: 12,
    paperLeaderName: 'Jensen Huang',
    paperUrlSubstring: '2501.03575',
    industryTargets: [
      { leaderName: 'Andy Jassy', domainTag: '工业制造与物流' },
      { leaderName: 'Wang Xingxing', domainTag: '工业制造与物流' },
      { leaderName: 'Bernt Børnich', domainTag: '具身智能' },
    ],
    translationMechanism:
      'Cosmos 开源物理世界基础模型与视频分词器允许工业和物流企业在数字仿真中大规模合成高保真物理交互轨迹，结合亚马逊 DeepFleet 式群体调度模型与大小脑融合架构，显著压降工厂与仓库机器人的长尾调试周期。',
    commercialSignal:
      '关键观测指标：仓储履约中心机器人车队调度效率提升幅度、工厂精细装配“最后几毫米”一次成功率与新产线导入周期缩短比例。',
  },
  {
    themeTitle: 'IsoDDE 生物分子引擎与药企-算力共创实验室（Lilly–NVIDIA）→ 肿瘤/免疫 AI 新药冲刺临床',
    domainTag: '医药与生命科学',
    stage: 'early_capex',
    estimatedLagMonths: 18,
    paperLeaderName: 'Demis Hassabis',
    paperUrlSubstring: 's41586-024-07487-w',
    industryTargets: [
      { leaderName: 'David Ricks', domainTag: '医药与生命科学' },
      { leaderName: 'Demis Hassabis', domainTag: '医药与生命科学' },
      { leaderName: 'Jensen Huang', domainTag: '医药与生命科学' },
    ],
    translationMechanism:
      '从 AlphaFold 3 结构预测走向 Isomorphic Labs 50 亿美元 C 轮支撑的 IsoDDE 自主分子设计引擎，叠加礼来与英伟达 10 亿美元干湿实验共创实验室，AI 制药正跨越纯计算概念期进入高壁垒肿瘤与免疫管线的临床转化冲刺。',
    commercialSignal:
      '关键观测指标：Isomorphic Labs 首批自研管线正式提交 IND 进入人体 I 期临床的时间节点，以及跨国药企 AI 联合实验室产出的临床前候选分子数量。',
  },
];

/**
 * Idempotently backfills prediction track record calibrations and Paper-to-Product bridges.
 */
export async function syncUpgradesData(): Promise<void> {
  const allLeaders = await db.select().from(leaders);
  const leaderNameById = new Map(allLeaders.map((l) => [l.id, l.name]));
  const leaderIdByName = new Map(allLeaders.map((l) => [l.name, l.id]));

  const allVps = await db
    .select({
      vp: atomicViewpoints,
      raw: rawContents,
    })
    .from(atomicViewpoints)
    .leftJoin(rawContents, eq(atomicViewpoints.rawContentId, rawContents.id));

  // Backfill historical review drafts without publishing them or overwriting editor work.
  for (const seed of TRACK_RECORD_CALIBRATION_SEEDS) {
    if (!seed.evidenceUrl) continue;
    const lid = leaderIdByName.get(seed.leaderName);
    if (!lid) continue;

    // Never stamp the same calibration note onto multiple unrelated viewpoints across restarts
    const alreadyApplied = allVps.some(
      ({ vp }) => vp.leaderId === lid && vp.verificationNote === seed.note
    );
    if (alreadyApplied) continue;

    const match = allVps.find(
      ({ vp }) =>
        vp.leaderId === lid &&
        vp.viewpointType === 'prediction' &&
        vp.verificationStatus === 'pending' &&
        !vp.archivedReviewSuppressed &&
        !vp.verificationNote && !vp.verificationEvidenceUrl &&
        (vp.summary.toLowerCase().includes(seed.matchSubstring.toLowerCase()) ||
          vp.evidenceQuote.toLowerCase().includes(seed.matchSubstring.toLowerCase()))
    );
    if (match) {
      await db
        .update(atomicViewpoints)
        .set({
          verificationStatus: seed.status,
          verificationNote: seed.note,
          verificationEvidenceUrl: seed.evidenceUrl,
          verifiedAt: new Date(seed.verifiedAt),
        })
        .where(and(eq(atomicViewpoints.id, match.vp.id), eq(atomicViewpoints.verificationStatus, 'pending'),
          eq(atomicViewpoints.archivedReviewSuppressed, false), isNull(atomicViewpoints.reviewedByUid),
          isNull(atomicViewpoints.verificationNote), isNull(atomicViewpoints.verificationEvidenceUrl)));
      match.vp.verificationStatus = seed.status;
      match.vp.verificationNote = seed.note;
      match.vp.verificationEvidenceUrl = seed.evidenceUrl;
    }
  }

  // 2. Seed Paper-to-Product Bridges (deduped by themeTitle; sync corrected domain tags)
  const existingBridges = await db
    .select({
      themeTitle: paperProductBridges.themeTitle,
      domainTag: paperProductBridges.domainTag,
    })
    .from(paperProductBridges);
  const existingByTitle = new Map(existingBridges.map((b) => [b.themeTitle, b.domainTag]));

  for (const bridge of PAPER_PRODUCT_BRIDGE_SEEDS) {
    if (existingByTitle.has(bridge.themeTitle)) {
      if (existingByTitle.get(bridge.themeTitle) !== bridge.domainTag) {
        await db
          .update(paperProductBridges)
          .set({ domainTag: bridge.domainTag })
          .where(eq(paperProductBridges.themeTitle, bridge.themeTitle));
      }
      continue;
    }

    const paperLeaderId = leaderIdByName.get(bridge.paperLeaderName);
    if (!paperLeaderId) continue;

    const paperVp =
      allVps.find(
        ({ vp, raw }) =>
          vp.leaderId === paperLeaderId &&
          raw?.platform === 'paper' &&
          raw.sourceUrl.includes(bridge.paperUrlSubstring)
      ) ??
      allVps.find(({ vp, raw }) => vp.leaderId === paperLeaderId && raw?.platform === 'paper');

    if (!paperVp) continue;

    const industryIds: string[] = [];
    for (const target of bridge.industryTargets) {
      const tid = leaderIdByName.get(target.leaderName);
      if (!tid) continue;
      const desiredDomain = target.domainTag ?? bridge.domainTag;
      const found =
        allVps.find(
          ({ vp, raw }) =>
            vp.leaderId === tid &&
            vp.id !== paperVp.vp.id &&
            raw?.platform !== 'paper' &&
            vp.domainTag === desiredDomain
        ) ??
        allVps.find(
          ({ vp, raw }) =>
            vp.leaderId === tid &&
            vp.id !== paperVp.vp.id &&
            raw?.platform !== 'paper'
        ) ??
        allVps.find(({ vp }) => vp.leaderId === tid && vp.id !== paperVp.vp.id);
      if (found && !industryIds.includes(found.vp.id)) {
        industryIds.push(found.vp.id);
      }
    }

    if (industryIds.length === 0) continue;

    await db
      .insert(paperProductBridges)
      .values({
        themeTitle: bridge.themeTitle,
        domainTag: bridge.domainTag,
        stage: bridge.stage,
        estimatedLagMonths: bridge.estimatedLagMonths,
        paperViewpointId: paperVp.vp.id,
        industryViewpointIds: industryIds,
        translationMechanism: bridge.translationMechanism,
        commercialSignal: bridge.commercialSignal,
      })
      .onConflictDoNothing();
  }

  // Keep reference clean
  void leaderNameById;
}
