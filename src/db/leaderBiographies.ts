import type { LeaderBiography, LeaderBiographyItem } from '../types/research.ts';

type Source = [label: string, url: string];
type Milestone = [period: string, description: string, sourceIndex?: number];

function biography(sources: Source[], career: Milestone[], achievements: Milestone[]): LeaderBiography {
  const toItem = ([period, description, sourceIndex = 0]: Milestone): LeaderBiographyItem => {
    const [label, url] = sources[sourceIndex];
    return { period, description, source: { label, url } };
  };
  return { career: career.map(toItem), achievements: achievements.map(toItem) };
}

const biographies = new Map<string, LeaderBiography>(Object.entries({
  'Amin Nasser': biography([
    ['沙特阿美人物档案', 'https://www.aramco.com/en/about-us/our-leadership/amin-h-nasser'],
    ['沙特阿美上市公告', 'https://www.aramco.com/-/media/images/investors/saudi-aramco-listed-on-tadawul.pdf'],
  ], [
    ['1982', '毕业于法赫德国王石油与矿产大学石油工程专业，并以石油工程师身份加入沙特阿美。'],
    ['2008–2015', '出任沙特阿美上游业务高级副总裁，主管全球油气勘探开发与产能扩张。'],
    ['2015 至今', '出任沙特阿美总裁兼首席执行官，并担任公司董事会成员。'],
  ], [
    ['2019', '任内沙特阿美完成全球史上最大规模首次公开募股，在沙特证券交易所（Tadawul）挂牌。', 1],
    ['2020–2026', '主导下游炼化一体化并购（如 SABIC）以及低碳制氢、碳捕集与人工智能油气运营数字化转型。'],
  ]),
  'Andrej Karpathy': biography([
    ['Karpathy 个人主页', 'https://karpathy.ai/'],
    ['斯坦福 CS231n 课程档案', 'https://cs231n.stanford.edu/2016/'],
    ['Software 2.0 署名文章', 'https://karpathy.medium.com/software-2-0-a64152b37c35'],
  ], [
    ['2011–2015', '在斯坦福大学师从李飞飞获计算机科学博士学位，主攻计算机视觉与深度学习。'],
    ['2015–2017', '作为创始成员加入 OpenAI，参与早期深度学习与强化学习研究。'],
    ['2017–2022', '出任特斯拉人工智能与自动驾驶视觉高级总监，领导 Autopilot 神经网络团队。'],
    ['2023–2024', '重返 OpenAI 参与前沿大语言模型研发，随后创立 AI 原生教育机构 Eureka Labs。'],
  ], [
    ['2015', '共同创立斯坦福 CS231n 课程，成为全球深度学习与计算机视觉最具影响力的公开课程之一。', 1],
    ['2017', '发表《Software 2.0》系统提出“神经网络权重即新软件栈”范式，后续开源 nanoGPT/llm.c 等高影响教学项目。', 2],
  ]),
  'Andy Jassy': biography([
    ['亚马逊管理层履历', 'https://ir.aboutamazon.com/officers-and-directors/default.aspx'],
    ['AWS 创立回顾', 'https://aws.amazon.com/about-aws/our-origins/'],
  ], [
    ['1997', '从哈佛商学院毕业后加入亚马逊，先后担任营销经理及杰夫·贝索斯技术幕僚（Shadow）。'],
    ['2003–2021', '联合构想并创立亚马逊云科技（AWS），长期担任 AWS 首席执行官。', 1],
    ['2021 至今', '接替杰夫·贝索斯出任亚马逊总裁兼首席执行官。'],
  ], [
    ['2006', '带领 AWS 团队推出 S3 对象存储与 EC2 弹性计算服务，开创全球公有云基础设施行业。', 1],
    ['2023–2026', '主导亚马逊自研 AI 芯片 Trainium/Inferentia、Bedrock 多模型平台建设及全公司 AI 提效转型。'],
  ]),
  'Bernt Børnich': biography([
    ['1X 官方公司沿革', 'https://www.1x.tech/about'],
    ['1X 官方 NEO 发布公告', 'https://www.1x.tech/discover/neo-home-robot'],
  ], [
    ['2014', '创立 1X 的前身 Halodi Robotics，探索能在人类工作环境中使用的通用机器人。'],
  ], [
    ['2022', '1X 开始在客户设施部署轮式工业机器人 EVE。'],
    ['2025-10-28', '1X 发布家用机器人 NEO 并开放预订；发布和预订不等同于大规模交付。', 1],
  ]),
  'Bill Gates': biography([
    ['微软历史档案：1975 年', 'https://learn.microsoft.com/en-us/shows/history/history-of-microsoft-1975'],
    ['盖茨基金会人物档案', 'https://www.gatesfoundation.org/about/leadership/bill-gates'],
    ['微软管理交接公告', 'https://news.microsoft.com/source/2006/06/15/microsoft-announces-plans-for-july-2008-transition-for-bill-gates/'],
    ['微软历史档案：1981 年', 'https://learn.microsoft.com/en-us/shows/history/history-of-microsoft-1981'],
    ['盖茨基金会：The Next Chapter', 'https://www.gatesfoundation.org/ideas/articles/next-chapter'],
  ], [
    ['1975', '从哈佛大学辍学，与保罗·艾伦共同创立微软，开启个人计算机软件时代。'],
    ['2000', '卸任微软首席执行官，转任董事长兼首席软件架构师，并联合创立盖茨基金会。', 2],
    ['2008', '结束在微软的全职工作，将精力转向全球健康、扶贫与清洁能源硬科技投资。', 2],
    ['2025–2026', '公布盖茨基金会未来二十年加速投入路线图，聚焦全球医疗、教育与普惠 AI 治理。', 4],
  ], [
    ['1981–1995', '推动 MS-DOS 与 Windows 操作系统普及，奠定全球个人电脑软件生态标准。', 3],
    ['2000 至今', '通过盖茨基金会与突破能源（Breakthrough Energy）累计资助全球疫苗接种、传染病防治及第四代核电等零碳创新。', 1],
  ]),
  'Brett Adcock': biography([
    ['Adcock 本人履历', 'https://www.brettadcock.com/bio'],
    ['宝马工厂试验公告', 'https://www.bmwgroup.com/en/news/general/2024/humanoid-robots.html'],
  ], [
    ['2012–2018', '创立在线人才招聘平台 Vettery，后被德科集团（Adecco Group）收购。'],
    ['2018–2022', '联合创办电动垂直起降飞行器（eVTOL）公司 Archer Aviation 并推动其登陆纽交所。'],
    ['2022 至今', '创立通用人形机器人公司 Figure AI，担任创始人兼首席执行官。'],
  ], [
    ['2024', '带领团队推出 Figure 02 并进入宝马斯帕坦堡汽车工厂开展钣金搬运产线实测。', 1],
    ['2025–2026', '推出自主研发的端到端视觉-语言-动作模型 Helix，加速通用双足机器人在工业与物流场景落地。'],
  ]),
  'C.C. Wei': biography([
    ['台积电管理层履历', 'https://www.tsmc.com/english/aboutTSMC/executives'],
    ['台积电 2024 年报', 'https://investor.tsmc.com/static/annualReports/2024/english/index.html'],
    ['台积电 2022 年报', 'https://investor.tsmc.com/static/annualReports/2022/english/index.html'],
  ], [
    ['1985–1998', '获耶鲁大学电机工程博士学位，先后任职德州仪器、意法半导体与新加坡特许半导体。'],
    ['1998', '加入台积电，历任主流技术事业群资深副总、业务开发及共同营运长。', 1],
    ['2018', '接任台积电首席执行官，全面统筹全球晶圆代工技术研发与产能运营。'],
    ['2024 至今', '当选台积电董事长并兼任首席执行官，领导全球 AI 先进制程与封装产能扩张。'],
  ], [
    ['2022', '任内推动台积电 3 纳米（N3）先进制程率先量产，并持续主导 2 纳米与 A16 路线图推进。', 2],
    ['2023–2026', '带领台积电大幅扩充 CoWoS 先进封装产能及美日欧海外晶圆厂，成为全球 AI 算力供应链核心枢纽。', 1],
  ]),
  'Charlie Munger': biography([
    ['伯克希尔·哈撒韦 2023 年致股东信', 'https://www.berkshirehathaway.com/letters/2023ltr.pdf'],
    ['伯克希尔·哈撒韦讣告', 'https://www.berkshirehathaway.com/news/nov2823.pdf'],
  ], [
    ['1962', '从法律工作转向投资管理。'],
    ['2023-11-28', '逝世；生前长期与巴菲特共同管理伯克希尔·哈撒韦。', 1],
  ], [
    ['1965', '建议巴菲特以合理价格买优质企业，而不是单纯寻找低价的普通企业。'],
    ['2023 年致股东信', '巴菲特回顾芒格对公司转型的贡献，称他是现代伯克希尔的“建筑师”。'],
  ]),
  'Christine Lagarde': biography([
    ['欧洲央行个人履历', 'https://www.ecb.europa.eu/ecb/decisions/html/cvlagarde.en.html'],
    ['拉加德发布的欧洲央行声明', 'https://www.ecb.europa.eu/press/blog/date/2020/html/ecb.blog200319~11f421e25e.en.html'],
  ], [
    ['1981–2005', '任职贝克·麦坚时（Baker McKenzie）国际律师事务所，成为该所首位女性全球主席。'],
    ['2007–2011', '出任法国经济、财政与工业部长，系七国集团（G7）历史上首位女性财政部长。'],
    ['2011–2019', '出任国际货币基金组织（IMF）总裁，连续两届领导全球多边金融救助与协调。'],
    ['2019 至今', '出任欧洲中央银行（ECB）首位女性行长，主导欧元区货币政策与金融稳定框架。'],
  ], [
    ['2020', '疫情冲击期间迅速推出紧急抗疫购债计划（PEPP），稳住欧元区主权债市场与信贷传导。', 1],
    ['2022–2026', '带领欧元区应对历史性通胀周期，同时推动数字欧元筹备及欧洲统一资本市场改革。'],
  ]),
  'Christophe Fouquet': biography([
    ['ASML 首席执行官履历', 'https://www.asml.com/news/stories/2024/christophe-fouquet-asml-ceo'],
    ['ASML 2019 年第四季度报告', 'https://ml-eu.globenewswire.com/Resource/Download/2427926c-c2d3-4e78-8348-0a16413a5eb4'],
  ], [
    ['1990 年代–2008', '获格勒诺布尔理工学院物理学硕士学位，先后在应用材料（Applied Materials）与科磊（KLA）担任半导体设备高管。'],
    ['2008', '加入 ASML，深度参与深紫外（DUV）与极紫外（EUV）光刻产品管理。'],
    ['2018–2024', '进入 ASML 管理委员会并升任首席商务官，长期负责 EUV 业务与全线产品战略。'],
    ['2024 至今', '接任 ASML 总裁兼首席执行官，领导下一代 High-NA EUV 商业化部署。'],
  ], [
    ['2019', '主导 EUV 光刻业务迈过关键工程拐点，正式进入客户大批量晶圆量产（HVM）阶段。', 1],
    ['2024–2026', '推动 High-NA EUV（EXE:5000/5200）系统交付头部晶圆厂，支撑 2 纳米以下 AI 芯片演进。'],
  ]),
  'Dario Amodei': biography([
    ['Anthropic 创始人及管理层资料', 'https://investor.anthropic.com/leadership-governance/co-founders-executives/default.aspx'],
    ['Anthropic 发布 Claude', 'https://www.anthropic.com/news/introducing-claude'],
    ['Machines of Loving Grace 署名长文', 'https://darioamodei.com/machines-of-loving-grace'],
  ], [
    ['2011–2016', '获普林斯顿大学计算神经科学博士学位，先后在百度硅谷人工智能实验室与 Google Brain 从事深度学习研究。'],
    ['2016–2020', '加入 OpenAI 并升任研究副总裁，主导 GPT-2、GPT-3 与基于人类反馈的强化学习（RLHF）路线。'],
    ['2021 至今', '与丹妮拉·阿莫代伊等联合创立 Anthropic 并担任首席执行官，专注前沿大模型与 AI 安全对齐。'],
  ], [
    ['2023–2026', '带领团队发布 Claude 系列大模型、宪法 AI（Constitutional AI）及机制可解释性研究，成为企业级编程与推理主力模型之一。', 1],
    ['2024', '发表长文《Machines of Loving Grace》，系统阐述强大 AI 在生物医学、经济与科学发现中的十年加速蓝图。', 2],
  ]),
  'David Ricks': biography([
    ['礼来管理层履历', 'https://www.lilly.com/about/leadership/david-ricks'],
    ['美国 FDA 批准 Zepbound 公告', 'https://www.fda.gov/news-events/press-announcements/fda-approves-new-medication-chronic-weight-management'],
    ['FDA 批准 Orforglipron 报道', 'https://www.pharmtech.com/view/fda-s-50-day-nme-approval-changes-drug-development-rules'],
  ], [
    ['1996', '加入礼来（Eli Lilly），从业务开发起步，先后出任礼来加拿大总裁、礼来中国总裁及礼来美国总裁。'],
    ['2012–2016', '领导礼来生物医药事业部，推动阿尔茨海默病、免疫与代谢管线布局。'],
    ['2017 至今', '出任礼来首席执行官兼董事长，推动公司成为全球市值领先的创新药企。'],
  ], [
    ['2022–2023', '任内双靶点创新药替尔泊肽（Mounjaro / Zepbound）先后获 FDA 批准用于糖尿病与慢性体重管理，重塑全球代谢药格局。', 1],
    ['2026', '推动礼来每日一次口服小分子 GLP-1 药物 Orforglipron 获 FDA 优先审评批准，并持续推进三靶点新药 Retatrutide。', 2],
  ]),
  'Demis Hassabis': biography([
    ['诺贝尔奖个人档案', 'https://www.nobelprize.org/prizes/chemistry/2024/hassabis/facts/'],
    ['Google DeepMind AlphaGo 项目回顾', 'https://deepmind.google/research/alphago/'],
    ['Nature：AlphaFold 3 论文', 'https://www.nature.com/articles/s41586-024-07487-w'],
    ['Isomorphic Labs C 轮公告', 'https://www.prnewswire.com/news-releases/isomorphic-labs-announces-5-billion-series-c-funding-302942093.html'],
  ], [
    ['1997–2009', '毕业于剑桥大学计算机科学系，早年参与游戏开发并创立 Elixir Studios，后获伦敦大学学院（UCL）认知神经科学博士学位。'],
    ['2010–2014', '联合创立 DeepMind 并担任首席执行官；2014 年 DeepMind 并入 Google。'],
    ['2021–2023', '创立 AI 制药公司 Isomorphic Labs；2023 年统筹合并 Google Brain 与 DeepMind，出任 Google DeepMind 首席执行官。', 3],
  ], [
    ['2016', '带领团队开发 AlphaGo 击败世界围棋冠军李世石，验证深度强化学习与树搜索结合的突破潜力。', 1],
    ['2024', '凭借 AlphaFold 在蛋白质结构预测领域的颠覆性贡献，与约翰·江珀共同荣获 2024 年诺贝尔化学奖。'],
    ['2024–2026', '发布 AlphaFold 3 扩展至全生命分子相互作用预测，并领导 Gemini 模型演进与 Isomorphic Labs 规模化 AI 制药。', 2],
  ]),
  'Donald Trump': biography([
    ['美国白宫总统档案', 'https://www.whitehouse.gov/administration/donald-j-trump/'],
    ['美国总统档案项目：USMCA 立法', 'https://www.presidency.ucsb.edu/documents/bill-announcement-55'],
    ['美国政府档案：Stargate 发布会', 'https://www.govinfo.gov/content/pkg/DCPD-202500157/html/DCPD-202500157.htm'],
  ], [
    ['1971–2016', '毕业于宾夕法尼亚大学沃顿商学院，长期掌舵特朗普集团，涉足房地产、酒店与媒体产业。'],
    ['2017–2021', '就任美国第 45 任总统，推行减税法案、贸易关税重塑与联邦监管松绑政策。'],
    ['2025 至今', '宣誓就任美国第 47 任总统，将 AI 算力基建、能源供应松绑与制造业回流列为核心议程。'],
  ], [
    ['2020', '签署《美国－墨西哥－加拿大协定实施法》（USMCA），重塑北美区域贸易规则。', 1],
    ['2025–2026', '签署多项 AI 监管松绑与科研平台行政令，在白宫推动 Stargate 超大规模 AI 基础设施计划落地。', 2],
  ]),
  'Eddie Wu': biography([
    ['阿里巴巴集团管理层履历', 'https://www.alibabagroup.com/en-US/about-alibaba-leadership-1637927598568767488'],
    ['阿里巴巴 3800 亿 AI 投入公告', 'https://www.alibabagroup.com/document-1830678592242057216'],
  ], [
    ['1999', '毕业于浙江工业大学计算机系，作为“十八罗汉”之一参与创立阿里巴巴并担任早期技术负责人。'],
    ['2004–2015', '先后出任支付宝首席技术官、阿里妈妈总经理、淘宝网首席技术官及阿里健康董事长，后创办元璟资本。'],
    ['2023 至今', '出任阿里巴巴集团首席执行官兼阿里云智能集团董事长与首席执行官，确立“用户为先、AI 驱动”战略。'],
  ], [
    ['2004–2011', '深度主导支付宝、淘宝及手机淘宝的早期底层技术与商业化架构搭建。'],
    ['2025–2026', '宣布未来三年投入至少 3800 亿元建设云与 AI 基础设施，推动通义千问（Qwen）开源生态与云算力全面放量。', 1],
  ]),
  'Elon Musk': biography([
    ['特斯拉投资者关系人物档案', 'https://ir.tesla.com/corporate/elon-musk'],
    ['NASA：Crew Dragon 试飞任务', 'https://www.nasa.gov/news-release/nasa-astronauts-launch-from-america-in-historic-test-flight-of-spacex-crew-dragon/'],
    ['Tesla Master Plan Part Deux', 'https://www.tesla.com/master-plan-part-deux'],
    ['X 原帖：Neuralink Blindsight', 'https://x.com/elonmusk/status/1770579793882517633'],
  ], [
    ['1995–2002', '获宾夕法尼亚大学物理学与经济学双学士学位，先后创办 Zip2 与 X.com（后合并为 PayPal 并被 eBay 收购）。'],
    ['2002 至今', '创立 SpaceX 并任首席执行官兼首席工程师，推进可重复使用火箭、星链（Starlink）与星舰研发。'],
    ['2004 至今', '投资并加入特斯拉董事会，2008 年起担任首席执行官，引领全球电动汽车、储能与端到端自动驾驶浪潮。'],
    ['2016–2026', '先后创立脑机接口公司 Neuralink、隧道公司 The Boring Company、收购并改造 X 平台，并于 2023 年创立人工智能公司 xAI。', 3],
  ], [
    ['2015–2020', '带领 SpaceX 实现猎鹰 9 号一级火箭常态化回收，并于 2020 年通过载人龙飞船 Demo-2 恢复美国本土载人航天能力。', 1],
    ['2017–2026', '推动特斯拉 Model 3/Y 全球规模化量产、Megapack 储能扩张、FSD 端到端智驾与 Optimus 人形机器人研发。', 2],
  ]),
  'Fatih Birol': biography([
    ['国际能源署人物档案', 'https://www.iea.org/contributors/fatih-birol'],
    ['国际能源署净零路线图', 'https://www.iea.org/reports/net-zero-by-2050'],
  ], [
    ['1989–1995', '获维也纳工业大学能源经济学博士学位，在石油输出国组织（OPEC）维也纳秘书处担任能源分析师。'],
    ['1995–2015', '加入国际能源署（IEA），长期担任首席经济学家并主导撰写年度旗舰报告《世界能源展望》（WEO）。'],
    ['2015 至今', '当选国际能源署执行干事，成为全球能源安全、电力转型与关键矿产政策核心协调人。'],
  ], [
    ['2021', '带领 IEA 发布具有里程碑意义的《2050 净零排放》路线图，被各国政府广泛用作脱碳情景基准。', 1],
    ['2022–2026', '在全球能源危机中协调成员国战略石油储备释放，并前瞻提出 AI 算力驱动的“电力时代”电网投资预警。'],
  ]),
  'Fei-Fei Li': biography([
    ['斯坦福 HAI 人物档案', 'https://hai.stanford.edu/people/fei-fei-li'],
    ['斯坦福教师履历', 'https://profiles.stanford.edu/fei-fei-li'],
    ['World Labs 官网', 'https://www.worldlabs.ai/'],
  ], [
    ['2005–2009', '获加州理工学院电子工程博士学位，先后在伊利诺伊大学厄巴纳-香槟分校与普林斯顿大学任教。'],
    ['2009 至今', '加入斯坦福大学计算机科学系，历任斯坦福人工智能实验室（SAIL）主任，2019 年共同创立以人为本人工智能研究院（HAI）。', 1],
    ['2017–2018', '学术休假期间出任 Google Cloud 副总裁暨人工智能与机器学习首席科学家。', 1],
    ['2024 至今', '联合创立空间智能公司 World Labs 并担任首席执行官，专注大型世界模型（LWMs）研发。', 2],
  ], [
    ['2009', '发起并领导构建 ImageNet 大规模视觉数据集与竞赛，直接催化 2012 年以来的现代深度学习革命。', 1],
    ['2024–2026', '系统定义“空间智能（Spatial Intelligence）”研究方向，推动 AI 从二维语言文本迈向三维物理世界理解与生成。', 2],
  ]),
  'Geoffrey Hinton': biography([
    ['诺贝尔奖个人档案', 'https://www.nobelprize.org/prizes/physics/2024/hinton/facts/'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
  ], [
    ['1978–1987', '获爱丁堡大学人工智能博士学位，先后在加州大学圣迭戈分校与卡内基梅隆大学从事神经网络基础研究。'],
    ['1987 至今', '加入多伦多大学任教（现为荣誉教授），深度培养了包括伊利亚·苏茨克维、亚历克斯·克里热夫斯基在内的多位核心学者。'],
    ['2013–2023', '其团队创办的 DNNresearch 被 Google 收购，他随后兼任 Google 副总裁兼工程研究员；2023 年离任以自由发声警示 AI 生存风险。', 1],
  ], [
    ['1986–2012', '共同推广反向传播算法、提出玻尔兹曼机与深度置信网络，并指导团队于 2012 年以 AlexNet 引爆深度学习浪潮。', 1],
    ['2018', '因深度学习概念与工程突破，与约书亚·本吉奥、杨立昆共同荣获 ACM 图灵奖。', 1],
    ['2024', '因人工神经网络基础发现，与约翰·霍普菲尔德共同荣获 2024 年诺贝尔物理学奖。'],
  ]),
  'Howard Marks': biography([
    ['橡树资本人物档案', 'https://www.oaktreecapital.com/about/leadership/bio/howard-marks'],
    ['橡树资本备忘录回顾', 'https://www.oaktreecapital.com/docs/default-source/memos/35-years-of-memos---transcript.pdf'],
  ], [
    ['1969–1985', '先后获宾大沃顿商学院金融学士与芝加哥大学商学院 MBA，任职花旗投资管理公司并开启高收益债与可转债投资生涯。'],
    ['1985–1995', '加入西部资产管理集团（TCW），开创并主导困境债务与高收益信用资产投资业务。'],
    ['1995 至今', '联合创立橡树资本（Oaktree Capital Management）并担任联席董事长，打造全球领先的另类信用与困境资产管理机构。'],
  ], [
    ['1990 至今', '坚持撰写《橡树资本备忘录》逾三十五年，系统沉淀“第二层次思维”“周期摆动”与风险控制方法论，广受机构投资人推崇。', 1],
    ['2008–2026', '多次在信用危机与利率拐点期逆向部署困境债务与私募信贷基金，出版《投资最重要的事》《周期》等经典著作。'],
  ]),
  'Ilya Sutskever': biography([
    ['OpenAI 创立公告', 'https://openai.com/index/introducing-openai/'],
    ['Safe Superintelligence 创立声明', 'https://ssi.inc/'],
    ['AlexNet 原始论文', 'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html'],
  ], [
    ['2012–2015', '在多伦多大学师从杰弗里·辛顿获博士学位，参与创立 DNNresearch 并加入 Google Brain 担任研究科学家。', 2],
    ['2015–2024', '作为联合创始人兼首席科学家创立 OpenAI，主导序列到序列、无监督语言建模、GPT 系列与超级对齐研究。'],
    ['2024 至今', '联合创办 Safe Superintelligence（SSI），以纯粹聚焦安全超级智能的单一目标开展前沿研发。', 1],
  ], [
    ['2012', '与克里热夫斯基、辛顿合著 AlexNet 论文，以 GPU 深度卷积网络大幅刷新 ImageNet 纪录，开启现代深度学习时代。', 2],
    ['2014–2023', '共同提出 Sequence-to-Sequence 架构，并在 OpenAI 确立大规模预训练（Scaling）与推理范式，直接推动 ChatGPT 问世。'],
  ]),
  'Jack Ma': biography([
    ['香港大学经管学院个人档案', 'https://www.hkubs.hku.hk/sc/people/jack-ma/'],
    ['阿里巴巴董事长交接公告', 'https://home.alibabagroup.com/en-US/document-1491240918374678528'],
    ['阿里巴巴美国上市招股书', 'https://www.sec.gov/Archives/edgar/data/1577552/000119312514347620/d709111d424b4.htm'],
  ], [
    ['1988–1998', '毕业于杭州师范学院外语系，曾任高校英语教师并创办海博翻译社与中国黄页。'],
    ['1999–2019', '在杭州与团队共同创立阿里巴巴，长期担任董事局主席，构建电商、支付、物流与云计算数字商业生态。'],
    ['2019 至今', '卸任阿里巴巴董事局主席后专注乡村教育公益（马云公益基金会）、农业科技探索，并受聘香港大学经管学院荣誉教授。', 1],
  ], [
    ['2003–2014', '主导创建淘宝网、支付宝与阿里云，并于 2014 年带领阿里巴巴在纽约证券交易所完成当时全球最大规模 IPO。', 2],
    ['2015 至今', '发起“乡村教师计划”与云谷学校，持续围绕 AI 时代的教育变革与中小微企业普惠发声。'],
  ]),
  'Jamie Dimon': biography([
    ['摩根大通管理层履历', 'https://www.jpmorganchase.com/content/dam/jpmc/jpmorgan-chase-and-co/investor-relations/documents/events/2015/2015-investor-day/2015_Senior_Management_Biographies.pdf'],
    ['摩根大通历史档案', 'https://www.jpmorganchase.com/about/our-history'],
  ], [
    ['1982–1998', '获哈佛商学院 MBA，追随桑迪·韦尔参与组建商业信贷、旅行者集团与花旗集团并出任总裁。'],
    ['2000–2004', '出任美一银行（Bank One）董事长兼首席执行官，成功扭转其经营困境并主导与摩根大通合并。'],
    ['2005 至今', '出任摩根大通（JPMorgan Chase）首席执行官并于 2006 年兼任董事长，成为华尔街在任时间最长的大型银行掌舵人。'],
  ], [
    ['2008', '在次贷危机期间凭借“堡垒式资产负债表”稳健度过风暴，并收购贝尔斯登与华盛顿互惠银行业务。', 1],
    ['2023–2026', '收购第一共和银行巩固美国零售与财富管理龙头地位，同时每年投入百亿美元级预算推进全行 AI 平台转型。', 1],
  ]),
  'Jensen Huang': biography([
    ['英伟达人物档案', 'https://nvidianews.nvidia.com/bios/jensen-huang'],
    ['英伟达公司历史', 'https://www.nvidia.com/en-us/about-nvidia/corporate-timeline/'],
    ['NVIDIA 官方新闻稿：Rubin 平台', 'https://nvidianews.nvidia.com/news/rubin-platform-ai-supercomputer'],
  ], [
    ['1984–1993', '先后获俄勒冈州立大学电机工程学士与斯坦福大学硕士学位，曾任职 AMD 芯片设计师与 LSI Logic 核心技术总监。'],
    ['1993 至今', '与克里斯·马拉科夫斯基、柯蒂斯·普里姆共同创立英伟达（NVIDIA）并长期担任总裁兼首席执行官。'],
    ['1999', '带领英伟达登陆纳斯达克，随后推动公司从图形显卡厂商全面转型为全球加速计算与 AI 基础设施领导者。', 1],
  ], [
    ['1999–2006', '先后推出首款 GPU（GeForce 256）与 CUDA 并行计算架构，奠定现代深度学习与通用 GPU 计算软硬件生态基石。', 1],
    ['2022–2026', '接连推出 Hopper、Blackwell 与 Vera Rubin 全栈 AI 超级计算平台及 Omniverse 物理 AI 体系，引领全球 AI 工厂建设浪潮。', 2],
  ]),
  'John Ternus': biography([
    ['苹果管理层履历', 'https://www.apple.com/leadership/john-ternus/'],
    ['苹果硬件工程任命公告', 'https://www.apple.com/uk/newsroom/2021/01/dan-riccio-begins-a-new-chapter-at-apple/'],
    ['苹果首席执行官交接公告', 'https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/'],
  ], [
    ['2001', '毕业于宾夕法尼亚大学机械工程系，早年任职虚拟研究系统公司后加入苹果产品设计团队。'],
    ['2013–2021', '升任苹果硬件工程副总裁，先后负责各代 iPad、Mac、AirPods 及 iPhone 核心硬件研发。', 1],
    ['2021–2026', '出任苹果硬件工程高级副总裁，全面统领苹果全部硬件产品线工程落地。', 1],
    ['2026 至今', '接替转任执行董事长的蒂姆·库克，正式出任苹果公司首席执行官。', 2],
  ], [
    ['2020–2024', '作为核心硬件领袖推动全线 Mac 从英特尔架构平稳迁移至苹果自研芯片（Apple Silicon），大幅跃升能效与性能。'],
    ['2024–2026', '主导新一代 iPhone、可折叠形态探索及面向端侧智能优化的硬件系统协同设计。', 2],
  ]),
  'Kaiming He': biography([
    ['何恺明 MIT 学术主页', 'https://people.csail.mit.edu/kaiming/'],
    ['MIT 人物报道', 'https://news.mit.edu/2025/creating-common-language-kaiming-he-0207'],
  ], [
    ['2007–2016', '本科毕业于清华大学基础科学班、获香港中文大学博士学位，随后加入微软亚洲研究院（MSRA）担任首席研究员。'],
    ['2016–2024', '加入 Facebook 人工智能研究院（FAIR）担任研究科学家，持续产出计算机视觉与表征学习奠基性工作。', 1],
    ['2024 至今', '加入麻省理工学院（MIT）电气工程与计算机科学系任教，深耕视觉表征、生成建模与科学计算交叉研究。', 1],
  ], [
    ['2015–2016', '作为第一作者提出深度残差网络（ResNet），彻底解决超深神经网络退化难题，成为人工智能史上被引用最广泛的里程碑论文之一。'],
    ['2017–2021', '先后主导 Mask R-CNN 实例分割、MoCo 对比学习与 MAE 掩码自编码器，多次斩获 CVPR/ICCV 最佳论文奖。'],
  ]),
  'Larry Ellison': biography([
    ['甲骨文管理层履历', 'https://www.oracle.com/corporate/executives/larry-ellison/'],
    ['甲骨文 SQL 历史', 'https://docs.oracle.com/en/database/oracle/oracle-database/21/sqlrf/History-of-SQL.html'],
    ['Oracle 多云数据库业绩公告', 'https://www.oracle.com/news/announcement/q1fy26-earnings-release-2025-09-09/'],
  ], [
    ['1977', '与鲍勃·迈纳、埃德·奥茨联合创办软件开发实验室（SDL），后更名为甲骨文公司（Oracle）并长期担任首席执行官。'],
    ['1986–2014', '带领甲骨文登陆纳斯达克，并通过并购 PeopleSoft、Siebel、Sun Microsystems（含 Java）成为企业软件巨头。'],
    ['2014 至今', '卸任首席执行官并转任执行董事长兼首席技术官，亲自掌舵自治数据库、OCI 云计算与 AI 算力基础设施战略。'],
  ], [
    ['1979', '率先推出商用 SQL 关系型数据库，确立全球企业级核心交易与数据管理标准。', 1],
    ['2023–2026', '推动 Oracle 数据库原生落地多云生态，并将甲骨文云（OCI）打造为全球超大规模 AI 训练与推理算力核心供给方之一。', 2],
  ]),
  'Larry Fink': biography([
    ['贝莱德人物档案', 'https://www.blackrock.com/corporate/about-us/who-we-are/leadership/larry-fink'],
    ['贝莱德公司历史', 'https://www.blackrock.com/corporate/about-us/who-we-are/history'],
  ], [
    ['1976–1988', '获加州大学洛杉矶分校（UCLA）MBA，任职第一波士顿（First Boston）并成为抵押贷款支持证券市场早期开拓者。'],
    ['1988 至今', '与七位合伙人联合创立贝莱德（BlackRock），并长期担任董事长兼首席执行官。'],
    ['1999', '带领贝莱德在纽约证券交易所上市，逐步发展为全球资产管理规模最大的投资机构。', 1],
  ], [
    ['2009', '主导收购巴克莱国际投资管理公司（BGI），将 iShares 指数基金（ETF）与阿拉丁（Aladdin）风控系统打造成全球资管核心基础设施。', 1],
    ['2024–2026', '通过并购 GIP 及发起 AI 基础设施合作计划，将资本市场长期资金引入全球电网、能源转型与超大规模数据中心建设。'],
  ]),
  'Larry Page': biography([
    ['斯坦福工程学院人物档案', 'https://engineering.stanford.edu/about/history/heroes/2014-heroes/larry-page'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
    ['Google 创立历史', 'https://about.google/company-info/our-story/'],
  ], [
    ['1995–1998', '毕业于密歇根大学计算机工程系，在斯坦福大学攻读博士期间与谢尔盖·布林开展网页链接分析研究。'],
    ['1998–2015', '联合创立 Google，先后担任首任首席执行官、产品总裁并于 2011 年再度出任 Google 首席执行官。', 2],
    ['2015–2019', '推动成立母公司 Alphabet 并出任首任首席执行官；2019 年卸任日常管理职务，保留董事与控股股东身份。', 1],
  ], [
    ['1998', '与布林共同发明 PageRank 算法并推出 Google 搜索，彻底改变人类获取全球互联网信息的方式。', 2],
    ['2005–2015', '主导收购 Android、YouTube 及 DeepMind，并创立 Alphabet 架构孵化 Waymo 等长期“登月式”前沿业务。', 1],
  ]),
  'Lei Jun': biography([
    ['小米董事会履历', 'https://ir.mi.com/corporate-information/board-of-directors'],
    ['小米公司发展历程', 'https://www.mi.com/global/about/'],
  ], [
    ['1992–2007', '毕业于武汉大学计算机系，加入金山软件并一路升任总裁兼首席执行官，2007 年带领金山在香港联交所上市。'],
    ['2007–2010', '转型知名天使投资人，创办顺为资本，早期投资布局多家移动互联网与硬科技企业。'],
    ['2010 至今', '联合创立小米集团并担任董事长兼首席执行官，2018 年带领小米在香港联交所上市。'],
  ], [
    ['2011–2023', '推出首款小米智能手机并构建全球领先的消费级 AIoT 硬件生态，推动“人车家全生态”与澎湃 OS 战略升级。', 1],
    ['2024–2026', '跨界三年推出并规模化交付首款纯电动轿车小米 SU7 及后续车型，成功完成消费电子巨头向智能电动汽车的跨越。', 1],
  ]),
  'Liang Wenfeng': biography([
    ['MIT 学术档案：DeepSeek 发展史', 'https://dspace.mit.edu/entities/publication/2a8ebe93-318d-42a6-8e12-f946e5ff4297'],
    ['DeepSeek-R1 原始论文', 'https://arxiv.org/abs/2501.12948'],
    ['DeepSeek-V3 技术报告', 'https://arxiv.org/abs/2412.19437v1'],
  ], [
    ['2002–2010', '先后获浙江大学电子信息工程学士与信息与通信工程硕士学位，求学期间即探索机器学习与全自动量化交易。'],
    ['2015', '与校友联合创办幻方量化，率先在境内大规模建设深度学习超算集群“萤火一号/二号”。'],
    ['2023 至今', '发起创立通用人工智能研究公司深度求索（DeepSeek），坚持原生基础架构创新与开源路线。'],
  ], [
    ['2024', '带领团队发布 DeepSeek-V2 与 DeepSeek-V3，凭借 MLA 注意力与 MoE 稀疏架构将大模型训练和推理成本压降一个数量级。', 2],
    ['2025–2026', '开源推理模型 DeepSeek-R1 及完整纯强化学习训练报告，引发全球开源模型与算力效率范式震动。', 1],
  ]),
  'Lisa Su': biography([
    ['AMD 首席执行官任命公告', 'https://ir.amd.com/news-events/press-releases/detail/568/amd-appoints-dr-lisa-su-as-president-and-chief-executive-officer'],
    ['AMD Ryzen 首发公告', 'https://ir.amd.com/news-events/press-releases/detail/753/amd-ryzentm-7-desktop-processors-featuring-record-breaking-overclocking-performance-available-worldwide-today'],
  ], [
    ['1994–2011', '获麻省理工学院（MIT）电机工程博士学位，先后在德州仪器、IBM（主导铜互连与 SOI 芯片技术）及飞思卡尔担任技术高管。'],
    ['2012–2014', '加入 AMD 担任高级副总裁兼全球业务总经理，2014 年升任首席运营官。'],
    ['2014 至今', '出任 AMD 总裁兼首席执行官（2022 年兼任董事长），带领公司走出濒危低谷并实现市值百倍级跃升。'],
  ], [
    ['2017', '主导推出基于全新 Zen 架构与芯粒（Chiplet）设计的 Ryzen 桌面与 EPYC 服务器处理器，成功重夺 x86 高性能计算市场份额。', 1],
    ['2022–2026', '完成收购赛灵思（Xilinx）并持续迭代 Instinct MI 系列数据中心 AI 加速器与 ROCm 开放软件生态。'],
  ]),
  'Marc Raibert': biography([
    ['RAI Institute 创始人档案', 'https://rai-inst.com/about/leadership/marc-raibert/'],
  ], [
    ['1977–1995', '获麻省理工学院博士学位，先后在卡内基梅隆大学与 MIT 任教，创办著名的 Leg Laboratory 研究足式运动力学。'],
    ['1992–2022', '创立波士顿动力（Boston Dynamics），长期担任首席执行官及董事长，把高动态平衡机器人推向全球公众视野。'],
    ['2022 至今', '创立波士顿动力人工智能研究所（后更名为 RAI Institute），聚焦下一代智能机器人的认知与灵巧操作基础研究。'],
  ], [
    ['1980 年代', '在 Leg Laboratory 奠定单足、双足与四足机器人动态平衡控制理论，成为现代足式机器人学科奠基人之一。'],
    ['2005–2022', '带领波士顿动力接连打造 BigDog、Spot 四足机器人与 Atlas 人形机器人，树立全球高动态运动控制标杆。'],
  ]),
  'Mark Zuckerberg': biography([
    ['提交美国国会的人物履历', 'https://docs.house.gov/meetings/IF/IF16/20210325/111407/HHRG-117-IF16-Bio-ZuckerbergM-20210325.pdf'],
    ['Facebook 上市公告', 'https://investor.atmeta.com/investor-news/press-release-details/2012/Facebook-Announces-Pricing-of-Initial-Public-Offering/default.aspx'],
    ['Meta 更名创始人信', 'https://about.fb.com/news/2021/10/founders-letter/'],
  ], [
    ['2004', '在哈佛大学就读期间联合创立 Facebook，随后辍学迁往硅谷担任首席执行官。'],
    ['2012–2014', '带领 Facebook 上市并相继收购 Instagram、WhatsApp 与 Oculus，成功完成移动社交转型。', 1],
    ['2021 至今', '将母公司更名为 Meta Platforms，同步押注开源大语言模型（Llama）、AI 智能眼镜与下一代计算平台。', 2],
  ], [
    ['2012', '任内 Facebook 登陆纳斯达克并成长为覆盖全球逾三十亿月活用户的社交与广告网络。', 1],
    ['2023–2026', '力推 Llama 开放权重模型与 Ray-Ban Meta 智能眼镜，把开源 AI 生态与端侧多模态穿戴设备深度绑定。', 2],
  ]),
  'Mary Barra': biography([
    ['通用汽车向 SEC 提交的董事履历', 'https://investor.gm.com/node/28366/ixbrl-viewer'],
    ['通用汽车董事长任命公告', 'https://investor.gm.com/news-releases/news-release-details/barra-named-chairman-gm-board-directors-solso-stay-lead'],
    ['通用汽车发布 Ultium 平台', 'https://investor.gm.com/news-releases/news-release-details/gm-reveals-new-ultium-batteries-and-flexible-global-platform/'],
  ], [
    ['1980–2008', '以工学交替学生身份进入通用汽车庞蒂亚克工厂，获凯特林大学电气工程学士与斯坦福商学院 MBA，历任制造工程与工厂管理要职。', 1],
    ['2011–2014', '出任通用汽车全球产品开发、采购与供应链执行副总裁，重塑全系车型研发体系。'],
    ['2014 至今', '成为全球大型车企首位女性首席执行官，2016 年起兼任通用汽车董事长。', 1],
  ], [
    ['2017–2020', '推动剥离欧洲亏损业务并公布基于 Ultium 电池架构的纯电模块化平台，确立“零事故、零排放、零拥堵”长期愿景。', 2],
    ['2023–2026', '稳健平衡燃油皮卡盈利与北美纯电份额增长，并持续扩展 Super Cruise 高速脱眼辅助驾驶路线图。'],
  ]),
  'Masayoshi Son': biography([
    ['软银集团创始人履历', 'https://group.softbank/en/about/officer/son'],
    ['软银集团发展历程', 'https://group.softbank/en/philosophy/history'],
    ['软银完成收购 Arm 的公告', 'https://group.softbank/en/news/press/20160905'],
  ], [
    ['1981', '毕业于加州大学伯克利分校经济学系，返回日本创立软银（SoftBank），起步于 PC 软件发行与出版。'],
    ['1995–2006', '先后投资雅虎、阿里巴巴，并于 2006 年收购沃达丰日本业务切入移动通信市场，后率先将 iPhone 引入日本。', 1],
    ['2017 至今', '发起千亿美元级软银愿景基金（Vision Fund），近年聚焦 Arm 与人工超级智能（ASI）全球算力及能源基建布局。'],
  ], [
    ['2000', '在早期果断投资阿里巴巴，成为全球科技风险投资史上回报最经典的案例之一。', 1],
    ['2016–2023', '主导收购英国芯片架构巨头 Arm 并于 2023 年成功推动其在纳斯达克上市，奠定软银 AI 时代核心筹码。', 2],
  ]),
  'Olivier Blum': biography([
    ['施耐德电气管理层履历', 'https://www.se.com/ww/en/about-us/newsroom/experts/details/olivier-blum-5dd4174280564a0fdb063900/'],
    ['施耐德电气高管任命公告', 'https://live.euronext.com/sites/default/files/company_press_releases/attachments/2024/11/04/cpr03_lesechos_16165_1294697_20241104_PR_LeadershipUpdate_EN.pdf'],
  ], [
    ['1993–2014', '毕业于法国格勒诺布尔高等商学院并加入施耐德电气，先后常驻法国、中国与印度担任区域总裁及零售业务负责人。'],
    ['2014–2022', '进入施耐德电气执行委员会，先后出任首席人力资源官与首席战略及可持续发展官。'],
    ['2022–2024', '执掌集团核心板块能源管理业务，紧抓数据中心与电网电气化爆发周期。', 1],
    ['2024 至今', '正式出任施耐德电气首席执行官，推进电气化、自动化与数字化深度融合。', 1],
  ], [
    ['2022–2024', '在执掌能源管理业务期间，大幅拓展面向超大规模 AI 数据中心与智能电网的配电、液冷与能效软件方案。', 1],
    ['2024–2026', '带领施耐德电气持续提升工业与楼宇脱碳解决方案全球市占率，强化多区域本地化供应韧性。'],
  ]),
  'Pan Gongsheng': biography([
    ['三十人小组个人履历', 'https://group30.org/members/bio_current/pangongsheng'],
    ['国家外汇管理局管理层资料', 'https://www.safe.gov.cn/safe/file/file/20241015/88b4ecad8155440292e907f444712d4e.pdf'],
  ], [
    ['1993–2012', '获中国人民大学经济学博士学位并曾在剑桥大学、哈佛大学访学，先后担任中国工商银行董秘与中国农业银行副行长。'],
    ['2012–2023', '出任中国人民银行副行长，并于 2016 至 2023 年兼任国家外汇管理局局长。', 1],
    ['2023 至今', '出任中国人民银行行长，统筹货币政策框架转型、宏观审慎管理与高水平金融开放。'],
  ], [
    ['2005–2010', '深度参与并推动中国工商银行与中国农业银行股份制改革及境内外整体上市。'],
    ['2023–2026', '推动完善利率走廊机制与债券市场、非银机构流动性支持工具，持续推进跨境支付互联与金融稳定安全网建设。'],
  ]),
  'Patrick Pouyanné': biography([
    ['道达尔能源管理层履历', 'https://totalenergies.com/company/identity/governance/patrick-pouyanne'],
    ['道达尔能源股东大会公告', 'https://totalenergies.com/newsroom/totalenergies-ordinary-and-extraordinary-shareholders-meeting-may-28-2021/?lang=eng'],
  ], [
    ['1989–1997', '毕业于法国巴黎综合理工学院与国立巴黎高等矿业学院，曾在法国工业部及总理府任职。'],
    ['1997–2014', '加入道达尔前身企业，先后在安哥拉、卡塔尔等油气核心产区及集团炼化化工板块担任高管。'],
    ['2014 至今', '出任道达尔首席执行官并于 2015 年兼任董事长，主导集团多能源转型与全球 LNG 扩张。'],
  ], [
    ['2021', '推动股东大会批准集团更名为 TotalEnergies，确立油气、液化天然气（LNG）与综合电力并重的多能源战略。', 1],
    ['2022–2026', '将公司打造为全球领先的 LNG 贸易与可再生电力综合供应商，积极布局面向数据中心的灵活基荷供电方案。'],
  ]),
  'Pony Ma': biography([
    ['腾讯创始人履历', 'https://www.tencent.com/team/ma-huateng-pony-ma/'],
    ['腾讯发展历程', 'https://www.tencent.com/zh-cn/who-we-are/our-story/'],
    ['腾讯投资者关系', 'https://www.tencent.com/en-us/investors.html'],
  ], [
    ['1993–1998', '毕业于深圳大学计算机及应用专业，毕业后在润迅通信担任软件工程师并负责寻呼系统研发。'],
    ['1998 至今', '与四位联合创始人在深圳共同创立腾讯，长期担任董事会主席兼首席执行官。'],
    ['2004', '带领腾讯在香港联交所主板上市，后续推动公司从即时通讯成长为综合数字内容、支付与云服务巨头。', 1],
  ], [
    ['1999–2011', '先后推出 QQ 与微信（WeChat），成功穿越 PC 到移动互联网代际更迭，构建覆盖十亿级用户的国民社交与支付基础设施。', 1],
    ['2023–2026', '确立实用主义 AI 路线，推动混元大模型、元宝及 AI 搜索深度融入微信生态、广告、游戏与云业务。', 2],
  ]),
  'Ray Dalio': biography([
    ['桥水基金创始人档案', 'https://www.bridgewater.com/our-founder'],
    ['桥水基金管理交接公告', 'https://www.bridgewater.com/people/bridgewaters-completed-transition'],
  ], [
    ['1973–1975', '获哈佛商学院 MBA，早年曾在纽约证券交易所交易大厅与商品期货经纪部门积累宏观对冲经验。'],
    ['1975–2022', '在纽约公寓创立桥水基金（Bridgewater Associates），将其发展为全球管理规模领先的宏观对冲基金。'],
    ['2022 至今', '完成桥水控制权与治理交接，转任创始人兼首席投资官导师，专注全球宏观周期研究与著述。', 1],
  ], [
    ['1991–1996', '开创纯阿尔法（Pure Alpha）与全天候（All Weather）风险平价配置策略，深刻影响全球主权基金与养老金资产配置。'],
    ['2017–2026', '出版《原则》《应对变化中的世界秩序》等畅销著作，普及“大债务周期”与“极度求真、极度透明”的决策体系。'],
  ]),
  'Ren Zhengfei': biography([
    ['华为创始人履历', 'https://www.huawei.com/en/executives/board-of-directors/ren-zhengfei'],
    ['华为创新与知识产权白皮书', 'https://www.huawei.com/en/ipr'],
    ['华为官方新闻中心', 'https://www.huawei.com/en/news'],
  ], [
    ['1963–1987', '毕业于重庆建筑工程学院，曾服役于基建工程兵部队并参与辽阳化纤厂建设，转业后任职深圳南海石油集团。'],
    ['1987–1988', '在深圳以 2.1 万元集资创立华为技术有限公司，1988 年起担任总裁并确立长期高强度研发投入机制。'],
    ['2019 至今', '面对外部极限供应链制裁，带领华为发起根技术突围，持续布局算力芯片、鸿蒙操作系统、云与智能汽车解决方案。', 2],
  ], [
    ['1990 年代–2010 年代', '带领华为从 C&C08 数字程控交换机起步，一路成长为全球领先的 5G 通信设备与智能终端供应商。', 1],
    ['2020–2026', '推动昇腾（Ascend）AI 算力集群、鲲鹏计算与纯血鸿蒙生态落地，并倡议“用数学补物理、用群计算补单芯片”。', 2],
  ]),
  'Richard Sutton': biography([
    ['阿尔伯塔大学人物报道', 'https://www.ualberta.ca/en/news/news-releases-and-statements/news-releases/2025/mar/u-of-a-computing-science-professor-amii-fellow-wins-nobel-prize-in-computing.html'],
    ['阿尔伯塔大学：2024 图灵奖', 'https://cloudfront.ualberta.ca/en/computing-science/news-and-events/news/2025/march/rich-sutton-receives-the-2024-acm-am-turing-award.html'],
  ], [
    ['1984–2002', '获马萨诸塞大学阿默斯特分校计算机科学博士学位，先后任职 GTE 实验室与 AT&T 实验室首席研究员。', 1],
    ['2003 至今', '加入加拿大阿尔伯塔大学任计算机科学教授，并成为阿尔伯塔机器智能研究所（Amii）核心科学家；曾创立 DeepMind 埃德蒙顿实验室。'],
    ['2023 至今', '加入卡马克创办的 Keen Technologies 担任研究科学家，持续探索持续学习与通用智能架构。'],
  ], [
    ['1988–1998', '提出时序差分（TD）学习等核心算法，并与安德鲁·巴托合著奠基教材《强化学习导论》（Reinforcement Learning: An Introduction）。', 1],
    ['2019–2024', '发表名篇《苦涩的教训》（The Bitter Lesson）深刻影响大模型扩展路线；2024 年与巴托共同荣获 ACM 图灵奖。', 1],
  ]),
  'Robin Li': biography([
    ['百度投资者关系人物档案', 'https://ir.baidu.com/management/robin-li/'],
    ['百度 Apollo 官网', 'https://www.apollo.auto/'],
    ['百度官网：百度世界大会', 'https://home.baidu.com/home/index/news_detail/id/18045'],
  ], [
    ['1991–1999', '本科毕业于北京大学信息管理系、获纽约州立大学布法罗分校计算机硕士学位，先后任职道琼斯子公司与搜索引擎 Infoseek。'],
    ['2000 至今', '与徐勇在北京中关村联合创立百度，长期担任董事长兼首席执行官。'],
    ['2013 至今', '前瞻布局深度学习研究院、Apollo 自动驾驶与文心大模型，推动百度全面向 AI 生态公司转型。', 1],
  ], [
    ['1996–2005', '发明超链分析技术 RankDex，创立中国最大中文搜索引擎并于 2005 年带领百度登陆纳斯达克。'],
    ['2023–2026', '率先推出中文大语言模型文心一言，同时推动萝卜快跑（Apollo Go）无人驾驶出租车在全球多城实现全无人商业化运营。', 2],
  ]),
  'Robin Zeng': biography([
    ['宁德时代发展历程', 'https://www.catl.com/about/profile/'],
    ['宁德时代上市文件：公司历史', 'https://www.catl.com/en/uploads/1/file/public/202505/20250512071033_9of2dqw816.pdf'],
  ], [
    ['1989–1999', '本科毕业于上海交通大学船舶工程系，后获中科院物理所凝聚态物理博士学位，早年任职东莞新科磁电厂。', 1],
    ['1999–2011', '参与创立新能源科技有限公司（ATL），将其打造为全球领先的消费电子聚合物锂电池供应商。', 1],
    ['2011 至今', '在福建宁德创立宁德时代（CATL）并担任董事长兼首席执行官，2018 年在深交所创业板上市，2025 年推进港股上市。', 1],
  ], [
    ['2019–2024', '先后主导推出 CTP 无模组技术、麒麟电池、神行超充电池及天恒储能系统，连续多年稳居全球动力与储能电池装机量第一。'],
    ['2024–2026', '布局换电网络、零碳微电网与凝聚态/固态电池前沿研发，输出全球化技术授权与海外建厂模式。', 1],
  ]),
  'Sam Altman': biography([
    ['Y Combinator 负责人任命公告', 'https://www.ycombinator.com/blog/sam-altman-for-president'],
    ['OpenAI 创立公告', 'https://openai.com/index/introducing-openai/'],
    ['OpenAI 发布 ChatGPT', 'https://openai.com/index/chatgpt/'],
    ['Y Combinator 交接公告', 'https://www.ycombinator.com/blog/geoff-ralston-for-president'],
    ['TechRadar：OpenAI 自动化研究实习生', 'https://www.techradar.com/pro/openai-says-it-has-built-an-automated-research-intern-to-carry-out-menial-tasks-and-its-only-just-getting-started'],
  ], [
    ['2005–2012', '从斯坦福大学计算机系辍学，联合创立位置社交应用 Loopt（Y Combinator 首期孵化项目）并于 2012 年出售。'],
    ['2014–2019', '出任硅谷顶级孵化器 Y Combinator 总裁，大幅扩展创业投资生态并孵化众多独角兽企业。'],
    ['2015 至今', '作为联合主席参与创立 OpenAI；2019 年起全职出任 OpenAI 首席执行官，主导前沿 AGI 研发与全球算力基础设施联盟。', 3],
  ], [
    ['2022', '任内 OpenAI 发布 ChatGPT，引发全球生成式人工智能消费与企业应用爆发潮。', 2],
    ['2024–2026', '推动推理模型（o1/o3/GPT-5）、Sora 视频生成、自动化研究实习生智能体及 Stargate 超大规模算力集群建设。', 4],
  ]),
  'Sanjay Mehrotra': biography([
    ['美光管理层履历', 'https://in.micron.com/about/company/leadership/sanjay-mehrotra'],
    ['美光 HBM3E 量产公告', 'https://investors.micron.com/news/press-release/2024/Micron-Commences-Volume-Production-of-Industry-Leading-HBM3E-Solution-to-Accelerate-the-Growth-of-AI-02-26-2024/default.aspx'],
  ], [
    ['1980–1988', '获加州大学伯克利分校电子工程与计算机科学本硕学位，先后在英特尔、SEEQ 与 IDT 从事非易失性存储器设计，持有逾 70 项专利。'],
    ['1988–2016', '联合创立闪存巨头 SanDisk（闪迪）并担任总裁兼首席执行官，直至 2016 年以 190 亿美元被西部数据收购。'],
    ['2017 至今', '出任美光科技（Micron Technology）总裁兼首席执行官（后兼任董事长），带领公司实现 DRAM 与 NAND 技术节点领先。'],
  ], [
    ['1988–2016', '推动闪存卡与固态存储（SSD）从细分市场成长为消费电子与数据中心标配存储形态。'],
    ['2024–2026', '主导美光率先量产低功耗 HBM3E 及下一代 HBM4 高带宽内存，使美光成为全球 AI 训练与推理 GPU 核心存储供应商。', 1],
  ]),
  'Satya Nadella': biography([
    ['微软管理层履历', 'https://news.microsoft.com/source/exec/satya-nadella/'],
    ['微软任命公告', 'https://blogs.microsoft.com/blog/2014/02/04/introducing-microsofts-new-ceo-satya-nadella/'],
  ], [
    ['1992–2011', '获威斯康星大学密尔沃基分校计算机硕士与芝加哥大学布斯商学院 MBA，早年任职 Sun Microsystems，1992 年加入微软。'],
    ['2011–2014', '出任微软服务器与工具事业部总裁，随后执掌云计算与企业级事业部，成功孵化并壮大 Azure 云业务。'],
    ['2014 至今', '接替史蒂夫·鲍尔默出任微软第三任首席执行官，2021 年起兼任董事会主席。', 1],
  ], [
    ['2014–2020', '以“成长型思维（Growth Mindset）”重塑微软开放文化，完成向云优先（Azure）与订阅制（Microsoft 365）的成功转型，并主导收购 LinkedIn 与 GitHub。'],
    ['2023–2026', '战略投资并深度绑定 OpenAI，将 Copilot 与自主智能体全面嵌入企业软件与全球超大规模云基础设施。'],
  ]),
  'Scott Strazik': biography([
    ['GE Vernova 管理层履历', 'https://www.gevernova.com/company/leadership/scott-strazik'],
    ['GE Vernova 分拆完成公告', 'https://www.gevernova.com/news/press-releases/ge-vernova-completes-spin-off-begins-trading-new-york-stock-exchange'],
  ], [
    ['2000–2018', '毕业于康奈尔大学与哥伦比亚大学商学院，加入通用电气（GE）后历任金融、航空发动机与燃气发电核心管理及 CFO 职务。'],
    ['2019–2024', '出任 GE Gas Power 及 GE 能源业务首席执行官，推行精益制造成功扭转发电业务盈利能力。'],
    ['2024 至今', '出任独立上市后的 GE Vernova 首任首席执行官，执掌燃气发电、风电与高压电网电气化三大板块。', 1],
  ], [
    ['2024', '领导 GE Vernova 顺利完成从通用电气分拆并在纽约证券交易所独立上市，迅速成为北美电力基础设施标杆企业。', 1],
    ['2025–2026', '抓住 AI 数据中心拉动的全球电力超级周期，推动燃气轮机订单排产延伸至 2031 年并加速核电 SMR 与电网扩容交付。'],
  ]),
  'Sergey Brin': biography([
    ['Google 创立历史', 'https://about.google/company-info/our-story/'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
    ['Google Research：原始搜索引擎论文', 'https://research.google/pubs/the-anatomy-of-a-large-scale-hypertextual-web-search-engine/'],
    ['Business Insider：布林谈 Gemini 与 RSI', 'https://www.businessinsider.com/sergey-brin-google-gemini-ai-argon-recursive-self-improvement-rsi-2026-10'],
  ], [
    ['1995–1998', '毕业于马里兰大学数学与计算机双专业，赴斯坦福大学攻读计算机博士期间与拉里·佩奇结识。'],
    ['1998–2019', '联合创立 Google 并担任技术总裁，后主导前沿创新实验室 Google X，2015 至 2019 年担任母公司 Alphabet 总裁。', 1],
    ['2023 至今', '重返 Google 研发一线，深度参与 Gemini 多模态大模型代码、后训练与递归自我改进（RSI）攻关。', 3],
  ], [
    ['1998', '与拉里·佩奇共同发表大规模超文本搜索引擎论文并创立 Google，奠定现代信息检索基石。', 2],
    ['2010–2026', '早期孵化 Google X（衍生 Waymo 无人车、Google Glass 等登月项目），近年深度助推 Gemini 成为全球顶尖基础模型之一。', 3],
  ]),
  'Sundar Pichai': biography([
    ['皮查伊提交美国国会的人物履历', 'https://docs.house.gov/meetings/IF/IF16/20210325/111407/HHRG-117-IF16-Bio-PichaiS-20210325.pdf'],
    ['Alphabet 管理层交接公告', 'https://abc.xyz/investor/news/news-details/2019/Alphabet-management-change-12-03-2019/default.aspx'],
  ], [
    ['1993–2004', '毕业于印度理工学院克勒格布尔分校，后获斯坦福大学硕士与宾大沃顿商学院 MBA，曾在应用材料与麦肯锡任职。'],
    ['2004–2015', '加入 Google，从工具栏与浏览器产品经理做起，逐步接管 Chrome、Android、搜索与全部核心产品线。'],
    ['2015 至今', '出任重组后的 Google 首席执行官，2019 年起接替拉里·佩奇兼任母公司 Alphabet 首席执行官。', 1],
  ], [
    ['2008–2014', '力排众议主导推出 Google Chrome 浏览器并成长为全球市占率第一浏览器，随后稳健执掌 Android 全球移动生态。'],
    ['2016–2026', '率先提出“AI First”公司战略，持续推进自研 TPU 算力芯片、Google Cloud 盈利跃升、Gemini 模型与 Waymo 商业化扩张。', 1],
  ]),
  'Tekedra Mawakana': biography([
    ['Waymo 管理层履历', 'https://waymo.com/intl/fil/company/tekedra-mawakana/'],
    ['Waymo 首席执行官交接公告', 'https://waymo.com/blog/2021/04/capstone-of-my-career-email-from-john-krafcik-to-waymonauts/'],
    ['Waymo 旧金山服务公告', 'https://waymo.com/blog/2024/06/waymo-one-is-now-open-to-everyone-in-san-francisco/'],
  ], [
    ['2001–2017', '获哥伦比亚大学法学院法学博士（J.D.），先后在 AOL、雅虎与 eBay 担任全球公共政策与政府关系高管。'],
    ['2017–2021', '加入 Alphabet 旗下自动驾驶公司 Waymo，历任全球外部事务负责人与首席运营官。'],
    ['2021 至今', '与德米特里·多尔戈夫共同出任 Waymo 联席首席执行官，统筹商业化运营、政策合规与全球城市扩张。', 1],
  ], [
    ['2024', '任内 Waymo One 在旧金山、凤凰城与洛杉矶全面取消候补名单，向公众规模化提供全无人付费出行服务。', 2],
    ['2025–2026', '推动 Waymo 无人驾驶车队周订单突破数十万单，并稳步扩展至奥斯汀、迈阿密及多伦多、新加坡等国际试点。'],
  ]),
  'Tim Cook': biography([
    ['苹果管理层履历', 'https://www.apple.com/leadership/tim-cook/'],
    ['苹果首席执行官交接公告', 'https://www.apple.com/newsroom/2026/04/tim-cook-to-become-apple-executive-chairman-john-ternus-to-become-apple-ceo/'],
    ['苹果 M1 Mac 发布公告', 'https://www.apple.com/newsroom/2020/11/introducing-the-next-generation-of-mac/'],
  ], [
    ['1982–1998', '获奥本大学工业工程学士与杜克大学 MBA，先后任职 IBM 十二年、智能电子与康柏电脑高管。'],
    ['1998–2011', '受史蒂夫·乔布斯延揽加入苹果主管全球运营，2005 年起出任首席运营官，打造全球顶尖供应链体系。'],
    ['2011–2026', '接任苹果首席执行官长达十五年，带领苹果成长为全球首家市值突破三万亿美元的科技公司；2026 年转任执行董事长。', 1],
  ], [
    ['2011–2025', '成功推出 Apple Watch、AirPods 与 Apple Services 服务生态，大幅拓展苹果全球活跃终端基数与高毛利经常性收入。'],
    ['2020–2026', '力推全线 Mac 切换至苹果自研 M 系列芯片并布局隐私优先的 Apple Intelligence 端侧智能架构。', 2],
  ]),
  'Tobias Meyer': biography([
    ['DHL 董事会履历', 'https://group.dhl.com/en/about-us/management/board-of-management/tobias-meyer.html'],
    ['DHL 邮政与包裹业务任命公告', 'https://group.dhl.com/en/media-relations/press-releases/2019/tobias-meyer-board-of-management-dpdhl-group.html'],
    ['DHL 管理层交接公告', 'https://group.dhl.com/de/presse/pressemitteilungen/2021/deutsche-post-dhl-group-leitet-fuehrungswechsel-ein.html'],
    ['DHL 2030 战略发布公告', 'https://group.dhl.com/en/media-relations/press-releases/2024/strategy-2030-dhl-group-to-accelerate-sustainable-growth-with-new-strategy-2030.html'],
  ], [
    ['2001–2013', '获法兰克福大学工业工程博士学位，在麦肯锡咨询工作逾十年并晋升合伙人，专注物流与全球供应链。'],
    ['2013–2019', '加入德国邮政 DHL 集团，先后负责企业发展、全球货运运营转型与 IT 数字化升级。'],
    ['2019–2023', '进入集团管理董事会，先后执掌德国邮政及包裹业务与全球货运转发（Global Forwarding, Freight）板块。', 1],
    ['2023 至今', '接任 DHL 集团首席执行官，统筹覆盖 220 多个国家和地区的全球物流网络。', 2],
  ], [
    ['2023–2026', '在全球贸易摩擦与运价波动周期中强化网络自动化与定价纪律，并承接 AI 硬件及数据中心全球供应链货运增量。'],
    ['2024', '发布 DHL《2030 战略》，聚焦生命科学冷链、新能源物流、跨境电商与可持续航空燃料低碳运输。', 3],
  ]),
  'Wang Chuanfu': biography([
    ['比亚迪创始人档案', 'https://media.byd.com/wang-chuanfu/?lang=eng'],
    ['比亚迪发展历程', 'https://www.byd.com/eu/blog/Hello-we-are-BYD'],
    ['比亚迪 2022 年报', 'https://static.cninfo.com.cn/finalpage/2023-03-28/1216247477.PDF'],
  ], [
    ['1987–1995', '本科毕业于中南工业大学冶金物理化学系、获北京有色金属研究总院硕士学位，曾任该院最年轻副主任。'],
    ['1995', '在深圳创办比亚迪（BYD），从镍镉与锂离子二次电池起步，快速打破日企垄断。'],
    ['2003 至今', '收购秦川汽车正式切入整车制造，持续担任比亚迪董事长兼总裁，构建垂直整合新能源帝国。', 1],
  ], [
    ['2008–2022', '推出全球首款量产插混车型 F3DM、刀片电池与 DM-i 超级混动；2022 年率先在全球传统车企中宣布停产纯燃油车。', 2],
    ['2023–2026', '带领比亚迪登顶全球新能源汽车销量冠军，并推进“璇玑架构”、海外建厂与“天神之眼”全民高阶智驾普及。', 1],
  ]),
  'Wang Xing': biography([
    ['美团上市招股书', 'https://www1.hkexnews.hk/listedco/listconews/sehk/2018/0907/ltn20180907011.pdf'],
    ['美团财报与 AI 战略报道', 'https://www.cls.cn/detail/2547010'],
  ], [
    ['2003–2009', '本科毕业于清华大学电子工程系、赴美攻读特拉华大学博士期间辍学回国创业，先后创办校内网（人人网）与微博鼻祖饭否网。'],
    ['2010–2015', '创办美团网，在“千团大战”中胜出并于 2015 年主导美团与大众点评合并，出任新公司董事长兼首席执行官。'],
    ['2018 至今', '带领美团登陆香港联交所，持续拓展即时零售、无人机配送、海外业务 Keeta 与本地生活 AI 闭环应用。', 1],
  ], [
    ['2013–2018', '从零建成覆盖全国的实时分钟级外卖配送调度网络，并于 2018 年推动美团成为港交所重要科技龙头。'],
    ['2023–2026', '推动小象超市、美团闪购与中东/香港 Keeta 海外扩张，在“外卖价格战”与 AI 投资中强调克制纪律与履约闭环价值。', 1],
  ]),
  'Wang Xingxing': biography([
    ['宇树科技招股说明书', 'https://static.sse.com.cn/stock/disclosure/announcement/c/202605/002178_20260525_7RVL.pdf'],
    ['宇树科技发展历程', 'https://www.unitree-robot.com/cn/about/'],
    ['宇树 G1 人形机器人官方页', 'https://www.unitree.com/g1'],
  ], [
    ['2013–2016', '本科毕业于浙江理工大学、获上海大学机械工程硕士学位；在校期间独立研制低成本外转子无刷电机驱动四足机器人 XDog，毕业后短暂任职大疆创新。'],
    ['2016 至今', '创立杭州宇树科技（Unitree Robotics）并担任首席执行官，率先推动消费级与工业级高性能四足机器人全球普及。'],
    ['2023–2026', '全面切入通用人形机器人与具身智能赛道，2026 年带领宇树科技推进科创板上市进程。'],
  ], [
    ['2017–2022', '推出 Laikago、Go1/Go2 等系列四足机器狗，凭借全栈自研关节电机与极致成本控制占据全球主流出货份额。', 1],
    ['2023–2026', '接连发布全尺寸人形机器人 H1 与起售价 9.9 万元的 G1，登上春晚舞台并成为全球具身大模型研发主流硬件底座。', 2],
  ]),
  'Warren Buffett': biography([
    ['伯克希尔股东大会材料', 'https://www.berkshirehathaway.com/meet01/book1.html'],
    ['伯克希尔 2025 年股东信', 'https://www.berkshirehathaway.com/letters/2025ltr.pdf'],
    ['伯克希尔 2000 年股东信', 'https://berkshirehathaway.com/2000ar/2000letter.html'],
  ], [
    ['1951–1965', '毕业于哥伦比亚大学商学院师从本杰明·格雷厄姆，1956 年创办巴菲特合伙企业，1965 年取得伯克希尔·哈撒韦控制权。'],
    ['1965–2025', '与查理·芒格携手执掌伯克希尔长达六十年，将其从传统纺织厂改造为横跨保险、铁路、能源与消费品牌的万亿美元控股集团。'],
    ['2026', '正式将首席执行官职权平稳交棒给格雷格·阿贝尔，继续留任伯克希尔董事长。', 1],
  ], [
    ['1967 至今', '开创“保险浮存金 + 长期价值股权复利”经典资本配置模式，创造现代投资史上最持久的年化超额回报纪录。', 2],
    ['1965–2025', '坚持撰写《致股东信》六十年，系统确立“能力圈”“护城河”“安全边际”与理性资本配置准则，影响全球数代投资人。', 1],
  ]),
  'Yann LeCun': biography([
    ['法兰西公学院学术履历', 'https://www.college-de-france.fr/en/chair/yann-lecun-computer-sciences-and-digital-technologies-annual-chair/biography'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
    ['WIRED：勒昆创立 AMI Labs', 'https://www.wired.com/story/yann-lecun-raises-dollar1-billion-to-build-ai-that-understands-the-physical-world/'],
    ['arXiv：V-JEPA 2 论文', 'https://arxiv.org/abs/2506.09985'],
  ], [
    ['1987–2003', '获巴黎第六大学博士学位并赴多伦多大学师从辛顿做博士后；1988 年加入贝尔实验室主导神经网络与图像识别研究。'],
    ['2003 至今', '出任纽约大学（NYU）西尔弗教授，创立 NYU 数据科学中心。'],
    ['2013–2025', '受邀联合创立 Facebook 人工智能研究院（FAIR），长期担任 Meta 副总裁兼首席人工智能科学家。', 1],
    ['2025–2026', '发起创立 AMI Labs 并担任核心科学家，专注于超越纯自回归语言模型的物理世界模型（JEPA）研发。', 2],
  ], [
    ['1989–1998', '发明卷积神经网络（CNN / LeNet）并成功落地美国银行支票手写数字识别，成为现代计算机视觉基石。', 1],
    ['2018', '因深度学习基础研究贡献，与杰弗里·辛顿、约书亚·本吉奥共同荣获 ACM 图灵奖。', 1],
    ['2022–2026', '系统提出联合嵌入预测架构（JEPA / V-JEPA 2）与开源模型生态主张，推动非生成式物理世界模型路线发展。', 3],
  ]),
  'Yoshua Bengio': biography([
    ['IEEE 信号处理学会人物访谈', 'https://signalprocessingsociety.org/our-story/news-updates/2021/08/industry-leaders-signal-processing-and-machine-learning-yoshua-bengio'],
    ['ACM 人工智能专委会：2018 图灵奖', 'https://sigai.acm.org/aimatters/blog/2019/04/01/472/'],
  ], [
    ['1991–1993', '获麦吉尔大学计算机科学博士学位，先后在麻省理工学院（MIT）与 AT&T 贝尔实验室从事博士后研究。'],
    ['1993 至今', '加入加拿大蒙特利尔大学任教，并一手创建与壮大全球领先的魁北克人工智能研究所（Mila）担任科学主任。'],
    ['2023 至今', '深度投身全球 AI 安全治理，担任国际 AI 安全报告主席，倡导基于科学验证的前沿模型护栏与非智能体安全架构。'],
  ], [
    ['2003–2014', '率先提出神经概率语言模型与神经机器翻译注意力机制（Attention），为后来的 Transformer 与大语言模型奠定核心算法基础。', 1],
    ['2018', '因深度学习概念与工程突破，与辛顿、杨立昆共同荣获 ACM 图灵奖。', 1],
  ]),
  'Zhang Yiming': biography([
    ['字节跳动发展历程', 'https://www.bytedance.com/about?locale=en'],
    ['TechCrunch：管理交接及张一鸣员工信', 'https://techcrunch.com/2021/05/19/zhang-yiming-steps-down-bytedance-ceo/'],
    ['每日经济新闻：知春创新中心开业发言', 'https://www.nbd.com.cn/articles/2025-10-13/4089015.html'],
  ], [
    ['2005–2011', '毕业于南开大学软件工程专业，先后任职酷讯（升任技术委员会主席）、微软及饭否，2009 年创办房产搜索平台九九房。'],
    ['2012–2021', '在北京创办字节跳动并长期担任首席执行官，以推荐算法引擎重塑全球移动内容分发格局。'],
    ['2021 至今', '卸任字节跳动首席执行官交棒梁汝波，转向十年尺度的长期战略思考、大模型前沿人才探索与知春创新中心等青年科研培养。', 2],
  ], [
    ['2012–2016', '推出今日头条与抖音，通过大规模机器学习信息流推荐引擎实现内容分发范式跃迁。'],
    ['2017–2021', '推动 TikTok 全球化并整合 Musical.ly，使字节跳动成为罕见在全球主流市场全面成功的中国消费级科技巨头。'],
  ]),
  'Zhou Jian': biography([
    ['优必选上市后首份年报', 'https://www.hkexnews.hk/listedco/listconews/sehk/2024/0430/2024043000999.pdf'],
    ['优必选投资方启明创投上市公告', 'https://www.qimingvc.com/en/news/qiming-venture-partners-portfolio-company-ubtech-listed-hong-kong-stock-exchange'],
  ], [
    ['2000–2012', '毕业于南京林业大学，早年任职德国迈克威力集团并自主创业积累资金，2008 年起历时四年重金攻关机器人核心伺服舵机。'],
    ['2012 至今', '在深圳创立优必选科技（UBTECH Robotics），长期担任董事会主席、执行董事兼首席执行官。'],
    ['2023', '带领优必选登陆香港联交所主板，成为港股“人形机器人第一股”。', 1],
  ], [
    ['2018–2022', '自主研发全栈伺服驱动器与运动控制算法，推出大型仿人服务机器人 Walker 并多次亮相国际科技展会。'],
    ['2023–2026', '推出面向汽车制造与仓储物流产线的工业人形机器人 Walker S 系列，率先推进 B 端工厂实训与批量商业交付。'],
  ]),
  'Changpeng Zhao': biography([
    ['X 平台公开卸任声明', 'https://x.com/cz_binance/status/1727063503125766367'],
    ['Giggle Academy 官方启动公告', 'https://x.com/cz_binance/status/1769877743607448029'],
  ], [
    ['2001–2016', '毕业于麦吉尔大学计算机科学系，早年在东京证券交易所与彭博（Bloomberg）开发高频撮合交易系统，后创办 Fusion Systems 并曾任 Blockchain.info 及 OKCoin 技术高管。'],
    ['2017–2023', '创立加密货币交易平台币安（Binance）并担任首席执行官，2023 年宣布卸任由 Richard Teng 接任。'],
    ['2024 至今', '发起非营利基础教育项目 Giggle Academy，并活跃于加密支付、AI 智能体经济与早期科技投资生态。', 1],
  ], [
    ['2017–2023', '用不到一年时间将币安打造为全球交易量领先的数字资产交易平台，并推动 BNB Chain 生态及全球加密基础设施发展。'],
    ['2024–2026', '推出面向全球免费基础教育的游戏化自适应平台 Giggle Academy，同时就 AI 智能体原生加密支付等议题持续发声。', 1],
  ]),
  'Justin Sun': biography([
    ['孙宇晨个人官网履历', 'https://www.hejustinsun.com/'],
    ['ForkLog：蓝色起源 NS-34 飞行报道', 'https://forklog.com/en/justin-suns-suborbital-journey-with-blue-origin/'],
  ], [
    ['2011–2017', '本科毕业于北京大学历史系、获宾夕法尼亚大学硕士学位，早年任职 Ripple 大中华区首席代表并创办社交应用陪我。'],
    ['2017 至今', '创立公链项目波场（TRON），2018 年主导收购 BitTorrent，后续出任火币 HTX 全球顾问。'],
    ['2021–2025', '2021 至 2023 年担任格林纳达常驻世界贸易组织（WTO）代表及特命全权大使；2025 年担任 Tron Inc. 全球顾问。'],
  ], [
    ['2020–2026', '推动波场 TRON 成为全球 USDT 等美元稳定币核心低成本结算网络之一，并推出免 Gas 费稳定币转账功能。'],
    ['2025', '搭乘蓝色起源（Blue Origin）NS-34 任务完成亚轨道太空飞行，成为首位进入太空的华人加密行业创业者之一。', 1],
  ]),
  'Vitalik Buterin': biography([
    ['Vitalik Buterin 个人博客', 'https://vitalik.eth.limo/'],
    ['以太坊官方网站', 'https://ethereum.org/en/'],
  ], [
    ['2011–2013', '少年时期接触比特币并联合创办《比特币杂志》（Bitcoin Magazine），2013 年末发表《以太坊白皮书》，提出通用可编程区块链与智能合约架构。'],
    ['2014–2022', '从滑铁卢大学辍学并获 Thiel Fellowship 资助，联合创立以太坊（Ethereum），主导网络于 2015 年上线并在 2022 年完成“合并”（The Merge）全面转向权益证明（PoS）。', 1],
    ['2023–2026', '持续牵头以太坊底层协议演进，推动 Proto-Danksharding、零知识证明扩容，并于 2026 年提出面向抗量子与极简验证的“Lean Ethereum”架构路线。'],
  ], [
    ['2015 至今', '开创智能合约与去中心化应用生态，奠定全球 DeFi、稳定币与链上结算的核心基础设施地位。', 1],
    ['2022–2026', '完成以太坊能耗降幅超 99% 的 PoS 转型，并持续推进递归零知识证明、账户抽象与抗量子密码学升级。'],
  ]),
  'Tobi Lütke': biography([
    ['Shopify 官方新闻中心', 'https://www.shopify.com/news'],
    ['X 平台公开备忘录：AI 成为基础工作方式', 'https://x.com/tobi/status/1909251946235437514'],
  ], [
    ['2004–2006', '早年在德国接受软件开发学徒训练并移居加拿大，2004 年因自建滑雪板电商网站 Snowdevil 而打造出开源电商框架，于 2006 年正式创立 Shopify 并出任首席执行官。'],
    ['2015–2024', '带领 Shopify 登陆纽交所上市，将其发展为服务全球数百万独立商户的云端商业操作系统，涵盖支付、履约与跨渠道零售基础设施。'],
    ['2025–2026', '率先在大型科技公司推行“反射式 AI 使用（Reflexive AI Usage）”组织变革，要求团队在申请新增人手前先验证 AI 智能体能否胜任。', 1],
  ], [
    ['2015–2026', '把 Shopify 打造成对抗单一中心化电商平台的全球独立站基础设施标杆，长期位居北美电商交易份额前列。'],
    ['2025–2026', '通过公开全员信将 AI 工具熟练度纳入组织绩效与招聘门槛，成为全球企业 AI 原生组织改造的代表性案例。', 1],
  ]),
  'Scott Wu': biography([
    ['Cognition 官方博客', 'https://cognition.com/blog'],
  ], [
    ['2012–2017', '高中时期连续三次夺得国际信息学奥林匹克竞赛（IOI）金牌，后毕业于哈佛大学经济学与计算机科学相关方向，并曾联合创立社交产品 Lunchclub。'],
    ['2023 至今', '与 Steven Hao、Walden Yan 联合创立 Cognition Labs 并出任首席执行官，专注打造面向软件工程的自主 AI 智能体。'],
    ['2025–2026', '推动 Devin 在大型企业研发流程规模化落地，并主导收购 AI 编程工具 Windsurf 以整合 IDE 与自主代理工作流。'],
  ], [
    ['2024', '发布全球首个引发广泛关注的自主 AI 软件工程师 Devin，验证端到端规划、编码、调试与部署闭环。'],
    ['2025–2026', '推动多智能体协同编程从“单行补全”演进为“异步任务委托”，重塑工程团队人机协作范式。'],
  ]),
  'Cathie Wood': biography([
    ['ARK Invest Big Ideas 年度报告', 'https://www.ark-invest.com/big-ideas-2026'],
  ], [
    ['1977–2013', '毕业于南加州大学经济与金融系，先后任职 Capital Group、Jennison Associates、Tupelo Capital，并于 2001 至 2013 年在联博（AllianceBernstein）担任全球主题策略首席投资官。'],
    ['2014 至今', '创立并出任方舟投资（ARK Invest）创始人、首席执行官兼首席投资官，专注以公开透明研究投资颠覆式创新技术。'],
  ], [
    ['2014–2026', '围绕人工智能、机器人、储能、多组学测序与区块链五大创新平台建立主动管理 ETF 体系，并连续发布极具市场影响力的《Big Ideas》年度前瞻报告。'],
    ['2018–2026', '早期重仓并长期研究电动车、自动驾驶与生成式 AI 带来的成本曲线坍塌效应，成为全球科技成长股投资的代表性旗手。'],
  ]),
  'Hock Tan': biography([
    ['博通（Broadcom）投资者关系', 'https://investors.broadcom.com/'],
  ], [
    ['1975–2005', '生于马来西亚槟城，获麻省理工学院（MIT）机械工程学士及硕士、哈佛商学院 MBA；早年任职通用汽车与百事，后历任 Commodore、ICS 总裁兼首席执行官。'],
    ['2006 至今', '出任安华高科技（Avago Technologies）首席执行官，2016 年主导 370 亿美元收购原博通并更名为博通（Broadcom Inc.），连任总裁兼首席执行官至今。'],
    ['2023–2026', '完成 610 亿美元收购 VMware，并将博通定制 AI 加速器（XPU）与高速以太网交换芯片打造成全球超大规模云厂商核心算力底座。'],
  ], [
    ['2016–2026', '以高纪律性并购整合与细分垄断策略将博通市值推升至万亿美元级别，构建“半导体 + 企业基础软件”双轮现金流引擎。'],
    ['2024–2026', '抓住超大规模云厂商自研推理与训练定制芯片浪潮，推动博通 AI ASIC 与高速互连业务实现爆发式增长。'],
  ]),
  'Lip-Bu Tan': biography([
    ['英特尔（Intel）投资者关系', 'https://www.intc.com/'],
  ], [
    ['1978–2008', '毕业于新加坡南洋大学、麻省理工学院（MIT）核工程硕士及旧金山大学 MBA；1987 年创立华登国际（Walden International），长期深耕中美及亚洲半导体早期风险投资。'],
    ['2009–2021', '出任全球 EDA 巨头楷登电子（Cadence Design Systems）首席执行官长达十二年（后任执行董事长），带领公司实现市值数十倍增长并确立系统级芯片设计领导地位。'],
    ['2025 至今', '于 2025 年 3 月受命出任英特尔（Intel）首席执行官，主导企业瘦身重组、重塑工程师文化、严控晶圆代工资本开支并攻坚 18A 先进制程外部客户落地。'],
  ], [
    ['2009–2021', '把 Cadence 从低谷带向全球 EDA 与芯片 IP 双寡头之首，并凭借深厚产业人脉获颁半导体行业最高荣誉罗伯特·诺伊斯奖。'],
    ['2025–2026', '临危受命执掌英特尔，推动组织扁平化、18A 代工外部客户突破以及面向 AI 推理时代的 x86 与定制芯片战略重整。'],
  ]),
  'He Xiaopeng': biography([
    ['小鹏汽车官方新闻中心', 'https://www.xpeng.com/news'],
  ], [
    ['1999–2017', '毕业于华南理工大学计算机系，2004 年联合创立 UC 优视并打造全球领先的手机浏览器，2014 年随 UC 并入阿里巴巴后出任阿里移动事业群总裁。'],
    ['2014–2017', '作为早期联合创始人投资小鹏汽车，并于 2017 年正式全职出任小鹏汽车董事长兼首席执行官。'],
    ['2024–2026', '将公司战略升级为“面向全球的 AI 汽车与物理 AI 科技公司”，同步推进自研图灵芯片、VLA 智驾大模型、Robotaxi、飞行汽车与人形机器人 IRON。'],
  ], [
    ['2020–2025', '带领小鹏汽车登陆纽交所与港交所双重上市，率先在中国市场推进城市 NGP 与端到端高阶智能驾驶规模化上车。'],
    ['2025–2026', '发布自研图灵 AI 芯片与物理世界大模型，打通智能汽车、飞行汽车与人形机器人共用同一套 AI 算力与大脑架构。'],
  ]),
  'Li Xiang': biography([
    ['理想汽车投资者关系', 'https://ir.lixiang.com/'],
  ], [
    ['2000–2015', '早年创办泡泡网，2005 年创立汽车之家（Autohome）并带领公司于 2013 年登陆纽交所，是中国互联网垂直媒体连续创业代表人物。'],
    ['2015 至今', '创立理想汽车（Li Auto）并担任董事长兼首席执行官，以增程式电动与家庭场景精准定义率先跑通中国新势力规模盈利路径。'],
    ['2025–2026', '明确提出理想汽车全面转型为“人工智能终端企业”，重仓自研 MindVLA 视觉-语言-行动大模型，推动智能汽车向通用物理智能体演进。'],
  ], [
    ['2020–2024', '带领理想汽车在纳斯达克与港交所上市，凭借理想 ONE 与 L 系列成为首个实现全年规模盈利并突破百万交付的中国新势力车企。'],
    ['2025–2026', '推动“端到端 + VLM”向 MindVLA 架构跃迁，将智能驾驶重新定义为物理世界 AI 终端的首个大规模商业化入口。'],
  ]),
  'Yu Chengdong': biography([
    ['华为官方新闻中心', 'https://www.huawei.com/en/news'],
  ], [
    ['1993–2010', '毕业于西北工业大学、获清华大学硕士学位；1993 年加入华为，历任 3G 产品线总裁、无线产品线总裁及欧洲片区总裁，主导华为无线业务跻身全球前列。'],
    ['2011–2024', '执掌华为消费者业务（现终端 BG），将华为手机从白牌贴牌转型为全球高端智能手机与全场景硬件领导品牌。'],
    ['2021–2026', '兼任华为智能汽车解决方案 BU 董事长并主导鸿蒙智行（HIMA）生态，2025–2026 年全面推进纯血鸿蒙原生 AI 操作系统与乾崑智驾规模落地。'],
  ], [
    ['2014–2020', '打造 Mate 与 P（现 Pura）旗舰系列并自研麒麟芯片，打破海外巨头长期垄断的中国高端手机市场格局。'],
    ['2023–2026', '主导纯血鸿蒙（HarmonyOS NEXT 及后续版本）独立生态崛起，并推动问界、享界、尊界等鸿蒙智行车型领跑中国高端新能源智驾市场。'],
  ]),
  'TM Roh': biography([
    ['三星电子全球新闻中心', 'https://news.samsung.com/global/'],
  ], [
    ['1997–2019', '毕业于延世大学并获浦项科技大学（POSTECH）电子工程博士学位；1997 年加入三星电子，长期深耕移动研发体系并成长为三星最年轻的高管之一。'],
    ['2020 至今', '出任三星电子移动体验（MX）事业部总裁兼负责人，全面掌舵 Galaxy 智能手机、折叠屏、穿戴设备与生态产品战略，并主导设备体验（DX）板块 AI 化转型。'],
  ], [
    ['2020–2025', '将 Galaxy Z Fold / Flip 折叠屏打造成全球主流高端形态，稳固三星在全球智能手机出货量领先地位。'],
    ['2024–2026', '率先推出 Galaxy AI 并确立“端云协同混合 AI”战略，推动 Galaxy AI 覆盖终端规模向数亿乃至 8 亿台设备迈进，向跨设备智能体体验演进。'],
  ]),
  'Jared Isaacman': biography([
    ['NASA 官方人物履历', 'https://www.nasa.gov/people/jared-isaacman/'],
  ], [
    ['1999–2024', '16 岁辍学创办支付处理公司 Shift4 Payments 并长期担任首席执行官（2020 年登陆纽交所），2012 年联合创立全球最大民营战术航空训练公司 Draken International。'],
    ['2021–2024', '作为任务指挥官先后主导人类首次全平民轨道飞行 Inspiration4（2021）及“北极星黎明”（Polaris Dawn，2024），完成商业航天史上首次民营太空行走。'],
    ['2025 至今', '获提名并出任美国国家航空航天局（NASA）局长，主导重构阿尔忒弥斯（Artemis）登月节奏、整合载人航天司并深化商业航天协同。'],
  ], [
    ['2021–2024', '通过 Inspiration4 与 Polaris Dawn 任务推动商业载人航天跨越轨道飞行与舱外行走里程碑，并为圣裘德儿童研究医院筹集逾 2.5 亿美元善款。'],
    ['2025–2026', '在 NASA 推行以工程交付与商业效率为导向的太空任务改革，加快重返月球与深空探索基础设施建设。'],
  ]),
  'Kristalina Georgieva': biography([
    ['国际货币基金组织（IMF）AI 专题博客', 'https://www.imf.org/en/Blogs/Articles/2024/01/14/ai-will-transform-the-global-economy-lets-make-sure-it-benefits-humanity'],
  ], [
    ['1993–2019', '保加利亚经济学家，获索非亚国立世界经济大学博士学位；先后任职世界银行集团副行长、欧盟委员会副主席及世界银行首席执行官。'],
    ['2019 至今', '出任国际货币基金组织（IMF）总裁并于 2024 年获连任第二个五年任期，主导全球主权债务协调、宏观金融稳定与新兴市场危机救助。'],
  ], [
    ['2020–2026', '带领 IMF 应对疫情冲击、全球高通胀紧缩周期与地缘贸易碎片化，推动特别提款权（SDR）历史最大规模增发。'],
    ['2024–2026', '系统发布 IMF 关于人工智能冲击全球近 40% 就业岗位的研究框架，持续呼吁各国以财政缓冲、技能重塑与数字基建把握 AI 生产力红利。'],
  ]),
  'Mike Wilson': biography([
    ['摩根士丹利研究洞察', 'https://www.morganstanley.com/insights'],
  ], [
    ['1989–2016', '毕业于密歇根大学商学院，1989 年加入摩根士丹利投资银行部，历任机构股票与财富管理首席投资官等核心岗位。'],
    ['2017 至今', '担任摩根士丹利首席美国股票策略师兼首席投资官（CIO），以深度结合盈利周期、流动性与广度指标的自上而下框架闻名华尔街。'],
  ], [
    ['2022', '精准预判 2022 年美股盈利衰退与熊市回撤，位居《机构投资者》全美股票策略师榜首。'],
    ['2025–2026', '在中周期回调后敏锐转向看多美股盈利扩张，强调 AI 采用红利正从少数算力巨头向优质周期股与企业盈利广度扩散。'],
  ]),
  'Savita Subramanian': biography([
    ['美国银行（Bank of America）官方新闻中心', 'https://newsroom.bankofamerica.com/content/newsroom/home'],
  ], [
    ['1998–2011', '毕业于加州大学伯克利分校（数学与哲学学士）并获哥伦比亚大学商学院 MBA；早年任职美林证券量化策略团队。'],
    ['2011 至今', '长期担任美国银行证券（BofA Securities）美国股票与量化策略主管，负责美股指数目标、因子配置及企业盈利质量研究。'],
  ], [
    ['2011–2026', '多年位列华尔街顶尖量化与股票策略师行列，创立广受机构追踪的美银卖方情绪指标（SSI）与企业指引比率模型。'],
    ['2025–2026', '率先警示超大规模科技巨头巨额 AI 资本开支挤压自由现金流所带来的阶段性“气穴（Air Pocket）”风险，倡导关注估值纪律与“收银台”硬件受益方。'],
  ]),
  'Kevin Warsh': biography([
    ['美联储委员会官方成员页', 'https://www.federalreserve.gov/aboutthefed/bios/board/default.htm'],
    ['美联储官方演讲与证词档案', 'https://www.federalreserve.gov/newsevents/speeches-testimony.htm'],
  ], [
    ['1995–2006', '毕业于斯坦福大学与哈佛法学院；早年任职摩根士丹利并购部执行董事，2002 至 2006 年担任白宫国家经济委员会特别助理。'],
    ['2006–2011', '35 岁出任美联储理事，成为美联储历史上最年轻的理事之一，在 2008 年全球金融危机期间担任美联储与华尔街市场的核心联络人。'],
    ['2011–2026', '卸任后任斯坦福胡佛研究所访问学者、斯坦福商学院讲师及 Duquesne 家族办公室合伙人；2025–2026 年出任美联储主席，推动缩表纪律与 AI 生产力专项评估。'],
  ], [
    ['2008–2011', '在次贷危机应急流动性安排中发挥关键作用，并较早警示超长期量化宽松（QE）对资产价格与通胀预期的扭曲。'],
    ['2025–2026', '提出人工智能是极具通缩效应的正向供给冲击，在美联储内部启动 AI 与生产率专项研究以重构后疫情时代货币政策框架。'],
  ]),
  'Ed Yardeni': biography([
    ['Yardeni Research 官方网站', 'https://www.yardeni.com/'],
    ['Yardeni QuickTakes 宏观专栏', 'https://www.yardeniquicktakes.com/'],
  ], [
    ['1976–2006', '获耶鲁大学经济学博士学位（师从诺奖得主詹姆斯·托宾），早年任职纽约联储，后长期担任普天寿证券、德意志银行及橡树投资首席投资策略师。'],
    ['2007 至今', '创立独立宏观与市场研究机构 Yardeni Research 并担任总裁兼首席投资策略师，服务全球机构投资者逾四十年。'],
  ], [
    ['1983', '首创金融术语“债券义警（Bond Vigilantes）”，成为全球宏观债市分析最经典概念之一。'],
    ['2020–2026', '前瞻性提出“咆哮的 2020 年代（Roaring 2020s）”生产力繁荣框架，持续预判 AI 与自动化驱动美国生产率跃升并推动牛市向“Impressive 493”广泛扩散。'],
  ]),
  'Ben Snider': biography([
    ['高盛（Goldman Sachs）全球研究洞察', 'https://www.goldmansachs.com/insights'],
  ], [
    ['2010–2025', '深耕高盛全球投资研究部（Global Investment Research）美股投资组合策略团队十余年，担任高级策略师并主导对冲基金持仓、企业盈利分解与 AI 盈利归因研究。'],
    ['2025–2026', '出任高盛首席美国股票策略师，接棒主导标普 500 目标价、盈利周期及 AI 资本开支回报率研究。'],
  ], [
    ['2023–2026', '建立华尔街广泛引用的高盛 AI 受益股四阶段框架与盈利归因模型，精准量化 AI 资本开支对标普 500 盈利增长的结构性拉动。'],
    ['2025–2026', '明确区分“盈利超常兑现（Over-earning）”与无基本面支撑的估值泡沫，为机构配置 AI 基础设施与下游应用提供核心锚点。'],
  ]),
  'Dubravko Lakos-Bujas': biography([
    ['摩根大通（J.P. Morgan）全球研究洞察', 'https://www.jpmorgan.com/insights'],
  ], [
    ['2008–2024', '加入摩根大通全球研究部，长期领导美国股票策略与全球量化及衍生品策略研究，以机构资金流、因子轮动与盈利动能研究见长。'],
    ['2024 至今', '出任摩根大通首席全球市场策略师，统领全球跨资产与美股市场年度展望及周期判断。'],
  ], [
    ['2020–2026', '构建摩根大通机构仓位与波动率框架，多次前瞻捕捉美股拥挤交易逆转与风格切换窗口。'],
    ['2025–2026', '系统论证 AI 资本开支超级周期的持久性，强调市场长期低估算力芯片与配套电力基础设施的复合需求增长。'],
  ]),
  'Duan Yongping': biography([
    ['雪球《方略》独家深度访谈', 'https://news.qq.com/rain/a/20251111A05SQ100'],
  ], [
    ['1989–2001', '毕业于浙江大学无线电系并获中国人民大学经济学硕士；先后掌舵小霸王并创办步步高（BBK），孵化出 OPPO、vivo、小天才等核心消费电子生态企业。'],
    ['2001 至今', '移居美国并创立 H&H International Investment，转型全职价值投资者，以长期深度持有少数伟大商业模式闻名华人投资界。'],
  ], [
    ['2001–2026', '早期重仓网易实现百倍回报，随后长期重仓苹果、腾讯、贵州茅台与伯克希尔，被公认为中国价值投资体系的代表性实践者。'],
    ['2025–2026', '在雪球深度访谈中系统总结“买股票就是买公司”与“不为清单”原则，并前瞻重估 AI 浪潮与英伟达作为底层算力基建的长期壁垒。'],
  ]),
  'Marc Andreessen': biography([
    ['Andreessen Horowitz (a16z) 官方团队主页', 'https://a16z.com/author/marc-andreessen/'],
  ], [
    ['1993–1999', '就读于伊利诺伊大学厄巴纳-香槟分校期间联合开发首个主流图形网页浏览器 Mosaic，随后联合创立网景公司（Netscape），开启消费级互联网时代。'],
    ['2009 至今', '与本·霍洛维茨共同创立硅谷顶级风投机构 Andreessen Horowitz（a16z），长期押注软件、AI、加密网络、国防科技与生物计算。'],
  ], [
    ['2011', '发表影响深远的行业宣言《为什么软件正在吞噬世界》，精准定义此后十余年全球科技产业与资本配置主线。'],
    ['2023–2026', '发表《技术乐观主义宣言》并持续倡导开源 AI 与“监管应用而非研发”政策主张，在 2026 年力挺 AI 扩张企业级应用软件市场边界。'],
  ]),
  'Alex Karp': biography([
    ['Palantir 季度股东信官方档案', 'https://www.palantir.com/q2-2026-letter/en/'],
  ], [
    ['1995–2003', '毕业于哈弗福德学院、获斯坦福大学法学博士及德国歌德大学新古典社会理论博士学位，早年从事独立资产管理与欧洲科技投资。'],
    ['2003 至今', '与彼得·蒂尔等人联合创立 Palantir Technologies 并长期担任首席执行官，带领公司深耕国防情报软件与企业级数据操作系统。'],
  ], [
    ['2020–2026', '主导 Palantir 登陆资本市场并入选标普 500 指数，推出人工智能平台（AIP）与企业本体论（Ontology）架构实现商用业务爆发式增长。'],
    ['2025–2026', '在季度股东信中系统提出“AI 主权”与抵御“AI 垃圾内容”的工程纲领，强调大模型必须依托真实业务架构才能转化为组织生产率。'],
  ]),
  'Michael Saylor': biography([
    ['Strategy (MicroStrategy) 投资者关系', 'https://www.strategy.com/'],
  ], [
    ['1989–2022', '毕业于麻省理工学院（航空航天与科学史双学位），1989 年联合创立商业智能软件公司 MicroStrategy 并长期出任董事长兼首席执行官。'],
    ['2022 至今', '转任公司执行董事长（现品牌升级为 Strategy），全面主导全球企业级比特币金库战略与数字资本市场融资架构。'],
  ], [
    ['2020–2026', '率先将比特币作为上市公司主要财资储备资产，通过股权与可转债工具构建全球规模最大的上市公司比特币持仓体系。'],
    ['2025–2026', '提出“比特币即全球数字资本”的跨周期估值模型，并在 2026 年底量子安全争议期间推动稳健的跨年度后量子迁移路线图。'],
  ]),
  'Stanley Druckenmiller': biography([
    ['Duquesne Family Office 公开访谈与演讲记录', 'https://www.bestanchorstocks.com/p/adobe-oracle-and-druckenmiller-notw107'],
  ], [
    ['1981–2010', '创办 Duquesne Capital Management，并在 1988 至 2000 年间担任索罗斯量子基金首席策略师，管理资金近三十年实现约 30% 年化回报且无亏损年份。'],
    ['2010 至今', '将对冲基金转型为 Duquesne Family Office 并担任董事长兼首席执行官，持续活跃于全球宏观利率、汇率与科技成长投资前沿。'],
  ], [
    ['1992', '主导狙击英镑战役并精准捕捉多轮全球汇率与宏观周期大拐点，被公认为华尔街最具传奇色彩的宏观对冲基金大师之一。'],
    ['2024–2026', '持续警示美国巨额财政赤字与货币政策错配风险，并在 2026 年 9 月前瞻性削减 AI 仓位、提醒市场警惕 AI 基建“盈利泡沫”。'],
  ]),
  'Brian Armstrong': biography([
    ['Coinbase 官方博客与高管简介', 'https://www.coinbase.com/about'],
  ], [
    ['2005–2012', '毕业于莱斯大学（计算机科学与经济学学士及计算机科学硕士），曾担任 Airbnb 软件工程师，深度接触全球跨境支付痛点。'],
    ['2012 至今', '联合创立 Coinbase 并一直担任首席执行官，带领公司于 2021 年成为首家登陆纳斯达克的大型合规加密货币交易所。'],
  ], [
    ['2021–2026', '构建涵盖现货交易、机构托管、Base 二层网络与 USDC 稳定币生态的综合链上金融基础设施，服务全球机构与散户用户。'],
    ['2025–2026', '积极推动美国联邦级数字资产监管明晰与稳定币用户收益权，并于 2026 年 12 月率先启动 Coinbase 后量子密码学“红色警戒”升级计划。'],
  ]),
  'Peter Thiel': biography([
    ['Founders Fund 官方团队页', 'https://foundersfund.com/'],
  ], [
    ['1998–2004', '毕业于斯坦福大学与斯坦福法学院；1998 年联合创立 PayPal 并任 CEO（2002 年被 eBay 收购），2003 年联合创立 Palantir，2004 年成为 Facebook 首位外部天使投资人。'],
    ['2005 至今', '联合创立风险投资机构 Founders Fund 并担任合伙人，同时作为 Palantir 董事长与逆向宏观投资者深度影响硅谷科技与资本版图。'],
  ], [
    ['2014', '出版科技创业经典著作《从 0 到 1》，提出垂直技术垄断与逆向思考方法论，深刻影响全球一代创业者与风险投资人。'],
    ['2025–2026', '公开表达对硅谷 AI 过度狂热与资本开支周期的逆向审慎，并在 2025 年三季度清仓英伟达股票，同时剖析华尔街 ETF 化后比特币的结构性波动。'],
  ]),
  'Jeff Bezos': biography([
    ['Amazon 官方领导层简介', 'https://www.aboutamazon.com/about-us/leadership'],
    ['Blue Origin 官方网站', 'https://www.blueorigin.com/'],
  ], [
    ['1994–2021', '毕业于普林斯顿大学电子工程与计算机科学系；1994 年创立亚马逊（Amazon）并出任 CEO 长达 27 年，将其从网上书店发展为全球电商与 AWS 云计算巨头。'],
    ['2000 至今', '创立商业航天公司蓝色起源（Blue Origin），并于 2021 年转任亚马逊执行董事长，将精力聚焦于太空基础设施、New Glenn 重型火箭与前沿 AI 工业应用。'],
  ], [
    ['1997–2021', '以“Day 1”哲学与年度致股东信重塑现代互联网零售与云计算商业范式，开创全球云基础设施服务（AWS）产业。'],
    ['2025–2026', '提出当前 AI 热潮是“产业泡沫而非金融泡沫”的经典框架，并力推近地轨道太空 AI 数据中心构想以突破地球能源瓶颈。'],
  ]),
  'Jennifer Doudna': biography([
    ['Innovative Genomics Institute (IGI) 官方人物页', 'https://innovativegenomics.org/people/jennifer-doudna/'],
    ['诺贝尔奖官方履历', 'https://www.nobelprize.org/prizes/chemistry/2020/doudna/facts/'],
  ], [
    ['1994–2012', '获哈佛医学院生物化学博士学位，历任耶鲁大学与加州大学伯克利分校教授及霍华德·休斯医学研究所研究员，深耕 RNA 结构与分子机制研究。'],
    ['2012 至今', '与埃马纽埃尔·夏彭蒂耶共同开创 CRISPR-Cas9 可编程基因编辑技术，随后创立创新基因组学研究所（IGI）推动基因编辑在临床医疗与可持续农业落地。'],
  ], [
    ['2020', '因开创 CRISPR-Cas9 基因编辑技术荣获诺贝尔化学奖，开启现代生命科学可编程基因组时代。'],
    ['2025–2026', '推动全球首例 6 个月按需定制体内 CRISPR 罕见病婴儿疗法落地，并在《Science》发表 AI 蛋白模型从头设计非天然基因编辑酶的重大突破。'],
  ]),
  'Larry Culp': biography([
    ['GE Aerospace 官方高管简介', 'https://www.geaerospace.com/company/leadership'],
  ], [
    ['2001–2014', '获哈佛商学院 MBA，担任丹纳赫（Danaher）总裁兼首席执行官长达 14 年，将丹纳赫商业系统（DBS）打造为全球制造业精益运营标杆。'],
    ['2018 至今', '临危受命出任通用电气（GE）董事长兼 CEO，主导完成 GE 百年来最大规模债务去杠杆与三拆分，2024 年起执掌独立上市的全球航空动力龙头 GE Aerospace。'],
  ], [
    ['2018–2024', '带领 GE 成功剥离医疗（GE HealthCare）与能源（GE Vernova），重塑资产负债表并释放数千亿美元股东价值。'],
    ['2024–2026', '在 GE Aerospace 全面推行精益体系 FLIGHT DECK，坚守“安全、质量、交付、成本”铁律，实现商用航空服务与发动机交付量强劲增长。'],
  ]),
  'Albert Bourla': biography([
    ['Pfizer 官方高管简介', 'https://www.pfizer.com/people/leadership/executives/albert_bourla-dvm-phd'],
  ], [
    ['1993–2018', '获希腊塞萨洛尼基亚里士多德大学兽医学博士学位；1993 年加入辉瑞（Pfizer），历任疫苗、肿瘤与消费者保健业务全球总裁及首席运营官。'],
    ['2019 至今', '出任辉瑞首席执行官并于 2020 年起兼任董事长，带领辉瑞推进 mRNA 疫苗研发及后疫情时代战略转型。'],
  ], [
    ['2020–2023', '主导辉瑞与 BioNTech 联合推出全球首款获批 mRNA 新冠疫苗与口服抗病毒药物 Paxlovid，将辉瑞推向百年营收峰值。'],
    ['2023–2026', '先后完成对 Seagen（430 亿美元）与 Metsera（100 亿美元）的重磅并购，全面重构以肿瘤 ADC、GLP-1 代谢药与 AI 药物研发为核心的新管线。'],
  ]),
  'Joe Dominguez': biography([
    ['Constellation Energy 官方领导层简介', 'https://www.constellationenergy.com/about-us/leadership.html'],
  ], [
    ['2002–2021', '获罗格斯大学法学博士学位，曾任联邦检察官；2002 年加入 Exelon，历任公共政策执行副总裁及 ComEd 首席执行官。'],
    ['2022 至今', '随 Constellation Energy 从 Exelon 独立拆分上市出任总裁兼首席执行官，执掌全美规模最大的零碳核电资产集群。'],
  ], [
    ['2024–2026', '与微软、谷歌等超大规模云巨头签署长期清洁核电采购协议，主导三里岛（Crane Clean Energy Center）重启与存量核电大规模增容。'],
    ['2026', '推动“核电基荷 + 储能与需求响应”一体化方案，成为美国 AI 数据中心供电与电网容量议题最具话语权的能源领袖之一。'],
  ]),
  'Rodney Brooks': biography([
    ['MIT CSAIL 人物档案', 'https://www.csail.mit.edu/person/rodney-brooks'],
  ], [
    ['1981', '获斯坦福大学计算机科学博士学位。'],
    ['1984', '加入麻省理工学院，研究机器人如何在非结构化环境中工作。'],
    ['1997–2007', '先后担任 MIT 人工智能实验室主任（1997–2003）和计算机科学与人工智能实验室主任（2003–2007）。'],
  ], [
    ['产业经历', '联合创立机器人公司 iRobot，曾任首席技术官。'],
  ]),
  'Roland Busch': biography([
    ['Siemens 官方管理委员会简介', 'https://press.siemens.com/global/en/feature/roland-busch'],
  ], [
    ['1994–2020', '获德国埃尔朗根-纽伦堡大学物理学博士学位；1994 年加入西门子研发体系，历任基础设施与城市业务负责人、首席技术官及副首席执行官。'],
    ['2021 至今', '出任西门子股份公司总裁兼首席执行官，全面推动西门子向高毛利工业软件、自动化与数字孪生科技公司转型。'],
  ], [
    ['2022–2026', '推出开放式数字商业平台 Siemens Xcelerator，将工业软件、物联网与制造业数据资产全面模块化。'],
    ['2025–2026', '携手英伟达共同打造“工业 AI 操作系统”，推动生成式 AI 与物理仿真计算在智能工厂与能源基础设施大规模落地。'],
  ]),
  'Li Lu': biography([
    ['Himalaya Capital 官方简介', 'https://www.himcap.com/'],
  ], [
    ['1989–1997', '同时获得哥伦比亚大学经济学学士、法学博士（JD）及商学院 MBA 学位；1997 年创立喜马拉雅资本（Himalaya Capital）并担任董事长。'],
    ['2003 至今', '长期担任查理·芒格家族核心外部资产管理人，横跨中美与亚洲资本市场深耕基本面价值投资近三十年。'],
  ], [
    ['2008–2026', '早年发掘并向芒格与巴菲特引荐比亚迪，成为跨国价值投资经典案例；著有《文明、现代化、价值投资与中国》。'],
    ['2026', '重返哥伦比亚大学商学院格雷厄姆-多德论坛，系统剖析 AI 物理世界边界、“人不能离开回路”红线及中国全球竞争力制造龙头的长期价值。'],
  ]),
  'Yang Zhilin': biography([
    ['月之暗面（Moonshot AI）官方主页', 'https://www.moonshot.cn/'],
  ], [
    ['2011–2019', '本科毕业于清华大学计算机系，获卡内基梅隆大学（CMU）语言技术研究所博士学位，师从图灵奖得主相关前沿 NLP 学者，一作发表 Transformer-XL 与 XLNet 等里程碑论文。'],
    ['2023 至今', '创立月之暗面（Moonshot AI）并担任 CEO，推出消费级 AI 助手 Kimi，率先打响中国长上下文与推理大模型技术竞赛。'],
  ], [
    ['2024–2026', '先后发布 Kimi 长文本、K2 Thinking 与 K3 超大规模稀疏开源模型，以高效率量化与原生 Agent 工具调用能力屡次跻身全球前沿榜单。'],
    ['2025–2026', '在行业投流内卷中果断回归底层模型研发与强化学习推理路线，成为中国新一代大模型创业领军人物代表。'],
  ]),
  'Ken Griffin': biography([
    ['Citadel 官方领导层简介', 'https://www.citadel.com/leadership/kenneth-c-griffin/'],
  ], [
    ['1987–1990', '就读哈佛大学期间在宿舍交易可转债起步，1990 年创立多策略对冲基金城堡投资（Citadel）并长期出任 CEO。'],
    ['2002 至今', '创立全球顶级电子做市商 Citadel Securities，构建横跨股票、期权、固收与大宗商品的全球流动性与多策略投研帝国。'],
  ], [
    ['1990–2026', '带领 Citadel 成为全球历史上累计为投资者创造净收益最高的对冲基金，以严苛风控与数理工程体系闻名华尔街。'],
    ['2025–2026', '在米尔肯峰会与 Citadel 全球市场大会上频频警示粘性通胀、美联储政策约束以及 AI 资本开支泡沫化风险。'],
  ]),
  'Bill Ackman': biography([
    ['Pershing Square 官方网站', 'https://pershingsquareholdings.com/'],
  ], [
    ['1992–2004', '毕业于哈佛大学并获哈佛商学院 MBA；1992 年联合创立 Gotham Partners，2004 年创立潘兴广场资本管理公司（Pershing Square）并担任 CEO。'],
    ['2004 至今', '以高集中度长线价值投资与精准非对称宏观利率/信用对冲著称，近年深度聚焦 AI 科技巨头与宏观货币政策研判。'],
  ], [
    ['2020–2023', '先后在疫情初期信用对冲及 2022–2023 年利率飙升周期中通过宏观看空债市斩获数十亿美元非对称回报。'],
    ['2026', '提出“AI 时代打破传统央行加息剧本”的宏观新框架，并于 2026 年底公开预判去杠杆对冲基金回补将催化美股年末牛市冲刺。'],
  ]),
  'Palmer Luckey': biography([
    ['Anduril Industries 官方网站', 'https://www.anduril.com/'],
  ], [
    ['2012–2017', '19 岁在车库打造现代消费级虚拟现实头显原型并创立 Oculus VR，2014 年以逾 20 亿美元出售给 Facebook，引爆全球 VR 产业浪潮。'],
    ['2017 至今', '联合创立自主国防科技独角兽 Anduril Industries，以软件定义、低成本量产的无人自主系统重塑现代防务工业。'],
  ], [
    ['2017–2026', '打造 Lattice 自主操作系统与 Fury、Roadrunner 等无人装备平台，推动 Anduril 跻身全球最具影响力的前沿硬件独角兽。'],
    ['2025–2026', '公开倡导在生死攸关场景应用最先进自主识别 AI，建设 Arsenal 超级工厂提升软件定义防务硬件的规模化制造能力。'],
  ]),
  'Aravind Srinivas': biography([
    ['Perplexity AI 官方主页', 'https://www.perplexity.ai/'],
  ], [
    ['2017–2022', '本科毕业于印度理工学院马德拉斯分校，获加州大学伯克利分校计算机科学博士学位，曾先后任职 OpenAI、Google Brain 与 DeepMind 担任研究科学家。'],
    ['2022 至今', '联合创立 AI 答案引擎 Perplexity AI 并担任首席执行官，挑战传统搜索引擎商业模式。'],
  ], [
    ['2024–2026', '带领 Perplexity 年化营收突破 7.5 亿美元，推出 Comet AI 原生浏览器与企业级多模型动态编排平台。'],
    ['2026', '发布“Perplexity Time Machine”互联网历史切片 API，探索后训练具备真实未来事件预测能力的 AI 智能体。'],
  ]),
  'Alexandr Wang': biography([
    ['Scale AI 官方主页', 'https://scale.com/'],
  ], [
    ['2016–2025', '19 岁从麻省理工学院（MIT）辍学创立 Scale AI 并出任 CEO，将其打造为全球大模型高质量标注数据、RLHF 后训练与安全评估的核心基础设施提供商。'],
    ['2025 至今', '出任 Meta 首席 AI 官并掌舵 Meta Superintelligence Labs，全面领导超大规模前沿模型与超智能研发战略。'],
  ], [
    ['2016–2025', '率先确立“数据与后训练质量是 AI 时代核心护城河”的行业共识，成为全球最年轻的白手起家科技亿万富翁之一。'],
    ['2026', '发表重磅长文《超智能正在到来》，指出未来 12 个月是人类塑造超智能未来的关键窗口，并警示无约束递归自我改进的失控风险。'],
  ]),
}));

export function getLeaderBiography(name: string): LeaderBiography | null {
  return biographies.get(name) ?? null;
}
