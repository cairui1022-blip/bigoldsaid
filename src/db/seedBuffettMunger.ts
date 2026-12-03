import type { CoverageSource } from './seedIndustryCoverage.ts';
import type { CoreValueItem } from './schema.ts';

export interface BuffettMungerLeaderSeed {
  name: string;
  nameCn: string;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
}

/**
 * 巴菲特与查理·芒格近五年（2021–2026）全量核心知识言论与公开发言档案：
 * - 新增人物：查理·芒格（Charlie Munger，伯克希尔·哈撒韦副董事长 1978–2023），完整补齐其生命最后两年的
 *   2022/2023 Daily Journal 股东大会、2022/2023 伯克希尔股东大会、2023 FT 商业地产专访、2023 Acquired 播客长访
 *   及 2023 年 11 月 CNBC 绝唱专访（共 15 条一手核实观点）。
 * - 扩充人物：沃伦·巴菲特（Warren Buffett），在既有 14 条记录基础上新增 23 条一手核实观点（累计 37 条），
 *   系统覆盖 2021–2024 年度致股东信、2022–2025 伯克希尔股东大会、2023 东京 CNBC 专访、2024 感恩节家族信托信
 *   与 2025 告别信。
 * - 所有条目均附带经在线校验可访问的官方/一手出处链接、逐字英文原文、中文精译及准确原始发布日期。
 */
export const BUFFETT_MUNGER_LEADERS: BuffettMungerLeaderSeed[] = [
  {
    name: 'Charlie Munger',
    nameCn: '查理·芒格',
    title: 'Vice Chairman (1978–2023)',
    company: 'Berkshire Hathaway',
    category: '金融投资与宏观',
    avatarInitials: 'CM',
    avatarTone: 'bg-stone-800 text-amber-100',
    xHandle: null,
    youtubeKeywords: [
      'Charlie Munger Daily Journal Annual Meeting',
      'Charlie Munger Berkshire Hathaway Annual Meeting',
      'Charlie Munger Acquired Podcast',
    ],
    coreValues: [
      {
        title: '多元思维模型与逆向思考',
        detail: '坚持跨学科格栅思维与“反过来想”，把避免重大愚蠢置于追求局部聪明之上，在概率和激励机制中寻找确定性。',
        frequency: '终身核心框架 · 2021–2023 高频重申',
      },
      {
        title: '合理价格买入伟大企业',
        detail: '推动伯克希尔从“烟蒂股”转向长期复利的护城河企业，被巴菲特尊为伯克希尔大厦的“总建筑师”。',
        frequency: '资本配置基石 · 1978–2023',
      },
      {
        title: '延迟满足、战胜嫉妒与远离有毒之人',
        detail: '量入为出、终身学习、远离不守信用与试图欺骗你的人，将克服嫉妒视为理性投资与幸福人生的底层前提。',
        frequency: '人生原则 · 2022–2023 股东会与绝唱访谈',
      },
    ],
  },
];

export const BUFFETT_MUNGER_SOURCES: CoverageSource[] = [
  // =========================================================================
  // 第一部分：查理·芒格（Charlie Munger）近五年核心公开发言（2022–2023）
  // =========================================================================
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2022-02-16',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Daily Journal 2022 年度股东大会全程视频实录 · 芒格痛批加密货币与投机泡沫',
    sourceUrl: 'https://www.youtube.com/watch?v=22faKkazye4',
    domainTag: '金融与资本配置',
    summary: '芒格在 2022 年 Daily Journal 股东大会上直言以避开加密货币为荣，将其比作“性病”且令人不齿，并赞赏中国政府全面禁止加密货币的决断。',
    evidenceQuote:
      "I certainly didn't invest in crypto. I'm proud of the fact I've avoided it. It's like some venereal disease or something. I just regard it as beneath contempt.",
    evidenceTranslation:
      '我当然没有投资加密货币。我为自己避开了它感到自豪。它就像某种性病之类的东西，我认为它根本不值一提、令人不齿。',
    platform: 'youtube',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '不具备底层生产性现金流、且容易助长洗钱与过度投机的虚拟代币，违背稳健货币体系与长期资本配置原则。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2022-02-16',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Daily Journal 2022 年度股东大会全程视频实录 · 芒格谈投资中国与全球估值比较',
    sourceUrl: 'https://www.youtube.com/watch?v=22faKkazye4',
    domainTag: '金融与资本配置',
    summary: '芒格在 2022 年 Daily Journal 股东大会上阐明跨市场配置逻辑：中国拥有庞大人口与三十年现代化建设，在企业实力与证券价格之比上提供了比美国更具吸引力的价值。',
    evidenceQuote:
      "China is a big modern nation. It's got this huge population, and huge modernity that's come in the last 30 years. We invested some money in China because we could get more value in terms of the strength of the enterprise and the price of the security than we could get in the United States.",
    evidenceTranslation:
      '中国是一个庞大的现代化国家，拥有巨大的人口规模以及过去三十年建立起的高度现代化成就。我们在中国投入了一部分资金，因为从企业实力与证券价格之比来看，我们在那里能获得比在美国更高的价值。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2027,
    reasoningPremise: '跨国比较核心在于单位价格所对应的企业内生竞争力，当本土市场估值高企时，在具备完整工业与消费纵深的经济体中能发现更高性价比的筹码。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2022-02-16',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Daily Journal 2022 年度股东大会全程视频实录 · 芒格警告通胀难题恐超沃尔克时代',
    sourceUrl: 'https://www.youtube.com/watch?v=22faKkazye4',
    domainTag: '公共政策与治理',
    summary: '芒格在 2022 年 Daily Journal 股东大会上对过度财政刺激拉响警报，指出当代通胀与货币治理面临的结构性困境可能比保罗·沃尔克当年处理的危机更棘手、更难修复。',
    evidenceQuote:
      'The troubles that come to us could be worse than what Volcker was dealing with, and harder to fix.',
    evidenceTranslation:
      '降临到我们面前的麻烦，可能会比沃尔克当年应对的局面更加严峻，而且更难修复。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2027,
    reasoningPremise: '高债务基数叠加长期宽松的财政与货币刺激，使央行在压制通胀与维系金融稳定之间面临比 1980 年代更窄的政策腾挪空间。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-02-15',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 实录 · Daily Journal 2023 股东大会：芒格盛赞比亚迪遥遥领先特斯拉',
    sourceUrl: 'https://www.youtube.com/watch?v=9VVPO3KWj3A',
    domainTag: '汽车与自动驾驶',
    summary: '99 岁的芒格在 2023 年 Daily Journal 股东大会上力赞比亚迪在中国电动车市场的压倒性优势，称其领先特斯拉的幅度“近乎荒谬”，并称推动投资比亚迪是自己在伯克希尔做过的最佳贡献。',
    evidenceQuote:
      "BYD is so much ahead of Tesla in China, it's almost ridiculous. I have never helped do anything at Berkshire that was as good as BYD, and I only did it once.",
    evidenceTranslation:
      '比亚迪在中国市场领先特斯拉的幅度简直令人难以置信。我在伯克希尔从来没有协助做成过像比亚迪这么出色的投资，而且一生只做成过这么一次。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2026,
    reasoningPremise: '比亚迪依托本土垂直整合供应链、规模化制造与电池工程壁垒，在新能源车价格战中仍保持提价与高盈利能力。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-02-15',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 实录 · Daily Journal 2023 股东大会：芒格坦承阿里巴巴是平生最严重失误之一',
    sourceUrl: 'https://www.youtube.com/watch?v=9VVPO3KWj3A',
    domainTag: '金融与资本配置',
    summary: '芒格在 2023 年 Daily Journal 股东大会上坦诚复盘阿里巴巴投资教训，将其定性为平生最严重的失误之一，反思自己被其互联网领先光环所迷惑，却忽略了它本质上依然是一家面临惨烈竞争的零售商。',
    evidenceQuote:
      'I regard Alibaba as one of the worst mistakes I ever made. In thinking about Alibaba, I got charmed by the idea of their position in the Chinese internet. I didn’t stop to realize they’re still a goddamn retailer.',
    evidenceTranslation:
      '我认为阿里巴巴是我这辈子犯过的最严重错误之一。当初评估阿里巴巴时，我被它在中国互联网上的地位冲昏了头脑，没有停下来看清它本质上依然是一家该死的零售商。',
    platform: 'youtube',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '再强大的互联网流量外壳也无法彻底抹平零售业低转换成本与激烈价格竞争的底层商业规律，投资分析必须穿透技术叙事直击行业本质。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Fortune 援引 Financial Times 专访 · 芒格预警美国商业地产低迷与银行不良贷款',
    sourceUrl: 'https://fortune.com/2023/04/30/charlie-munger-warns-trouble-banks-commercial-real-estate/',
    domainTag: '金融与资本配置',
    summary: '在硅谷银行倒闭引发银行业动荡之际，芒格接受《金融时报》专访预警美国商业地产已陷入普遍困境，大量写字楼与购物中心承压且银行业充斥不良贷款，但整体烈度尚不及 2008 年金融危机。',
    evidenceQuote:
      "A lot of real estate isn't so good any more. We have a lot of troubled office buildings, a lot of troubled shopping centers, a lot of troubled other properties. There's a lot of agony out there. It's not nearly as bad as it was in 2008.",
    evidenceTranslation:
      '很多房地产资产已经不再像过去那么优质。我们有大量陷入困境的写字楼、大量陷入困境的购物中心以及其他问题物业，市场里充满煎熬。不过它远没有 2008 年那么糟糕。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2026,
    reasoningPremise: '高利率环境叠加工商业态重构与远程办公趋势，导致商业地产再融资成本飙升、资产估值折价，迫使全美银行全面收紧信贷。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 芒格忠告价值投资者“习惯赚更少”',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '金融与资本配置',
    summary: '芒格在 2023 年伯克希尔股东大会上直言，如今太多聪明资本与价值投资者挤在不断缩小的定价错配机会池里竞争，新一代价值投资者必须做好“习惯赚更少钱”的心理准备。',
    evidenceQuote:
      'I think value investors are going to have a harder time now that there are so many of them competing for a diminished bunch of opportunities. So, my advice to value investors is to get used to making less.',
    evidenceTranslation:
      '我认为价值投资者未来的日子会更难过，因为现在有太多人在争夺一个不断缩小的机会池。因此，我给价值投资者的建议是：习惯赚更少的钱。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2028,
    reasoningPremise: '机构化程度提高、信息透明化与海量专业资金涌入，系统性压缩了传统烟蒂股和显性低估资产的超额收益空间。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 芒格对 AI 炒作保持怀疑并推崇“老派智慧”',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: 'AI与世界模型',
    summary: '面对 2023 年席卷全球的生成式 AI 狂潮，芒格在伯克希尔股东大会上冷静表态，自己对人工智能领域的诸多过度炒作深表怀疑，并认为久经考验的人类“老派智慧”依然相当管用。',
    evidenceQuote:
      'I am personally skeptical of some of the hype that has gone into artificial intelligence. I think old-fashioned intelligence works pretty well.',
    evidenceTranslation:
      '我个人对注入人工智能领域的部分过度炒作持怀疑态度。我认为老派的人类智慧运转得就相当不错。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '技术浪潮初期的资本叙事往往大幅透支现实商业转化速度，商业决策的核心依然依赖人类对人性、激励与常识的清醒判断。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 芒格以比亚迪工厂为例预言全球机器人大潮',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '具身智能',
    summary: '虽然对 AI 概念炒作保持警惕，但芒格在 2023 年股东大会上明确看好实体制造业自动化，指出走进中国比亚迪工厂即可看到机器人正以难以置信的速度进驻产线，全球都将迎来更广泛的机器人部署。',
    evidenceQuote:
      "Well, if you went into BYD's factories in China you would see robotics going in at an unbelievable rate. So, we're going to see a lot more robotics in the world.",
    evidenceTranslation:
      '如果你走进比亚迪在中国的工厂，你会看到机器人正以难以置信的速度投入使用。因此，未来世界将会出现多得多的机器人。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2028,
    reasoningPremise: '制造业精密装配与降本增效的真实 ROI 正在驱动工业机器人加速替代高强度重复劳动，这一物理世界趋势远比纯概念炒作更具确定性。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 芒格总结人生成功的极简原则',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '生活',
    summary: '芒格在最后一次伯克希尔股东大会上用一句话凝练毕生生活与致富法则：量入为出、精明投资、远离有毒之人与有害行为、终身学习并乐于延迟满足，做到这些几乎必然成功。',
    evidenceQuote:
      "It's so simple. You spend less than you earn. Invest shrewdly, avoid toxic people and toxic activities, and try and keep learning all your life, et cetera, et cetera. And do a lot of deferred gratification because you prefer life that way. And if you do all those things you are almost certain to succeed. And if you don't, you're gonna need a lot of luck.",
    evidenceTranslation:
      '其实很简单：量入为出、精明投资、远离有毒的人和有毒的活动、努力终身学习等等，并且大量践行延迟满足，因为你本来就偏爱那样的生活。如果你把这些都做到了，你几乎注定会成功；如果做不到，那你就需要天大的运气了。',
    platform: 'interview',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '绝大多数人生与财富悲剧并非源于不够聪明，而是源于过度消费、短视冲动与糟糕的人际绑定，守住底线纪律即可让复利自然发挥作用。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 芒格告诫“迅速清除生活中的有毒之人”',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '生活',
    summary: '谈及如何避免人生重大失误时，芒格斩钉截铁地指出：对于那些试图糊弄你、对你撒谎或不信守承诺的“有毒之人”，人生最重要的一课就是立刻把他们请出生活，而且动作越快越好。',
    evidenceQuote:
      'Oh yes, the toxic people who are trying to fool you or lie to you or aren’t reliable in meeting their commitments. A great lesson of life is get them the hell out of your life. And do it fast.',
    evidenceTranslation:
      '是的，那些试图愚弄你、对你撒谎或者不信守承诺的有毒之人——人生最重要的一课，就是彻底把他们赶出你的生活，而且要快。',
    platform: 'interview',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '高信任环境能极大降低合作与决策摩擦成本，而容忍失信者只会持续消耗心力并埋下毁灭性道德风险。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-10-29',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Acquired 播客独家专访 · 查理·芒格解密日本五大商社“上帝开箱倒钱”式交易',
    sourceUrl: 'https://www.acquired.fm/episodes/charlie-munger',
    domainTag: '金融与资本配置',
    summary: '在逝世前一个月的 Acquired 播客深度长访中，芒格盛赞伯克希尔以极低利率借入日元并买入高股息日本五大商社的布局，称其为百年一遇的低风险套利，简直“像上帝打开宝箱往里倒钱”。',
    evidenceQuote:
      "It was like God just opening a chest and just pouring money. It's awfully easy money.",
    evidenceTranslation:
      '那简直就像上帝打开一个宝箱，直接往里倒钱一样。那是极其轻松就能赚到的钱。',
    platform: 'podcast',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2033,
    reasoningPremise: '借助伯克希尔顶级信用评级以约 0.5% 成本发行长期日元债，匹配 5% 左右高分红且估值低廉的成熟综合商社股权，天然锁定汇率与息差双重安全垫。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-10-29',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'Acquired 播客独家专访 · 芒格剖析零售业残酷淘汰律与为何唯独推崇 Costco',
    sourceUrl: 'https://www.acquired.fm/episodes/charlie-munger',
    domainTag: '工业制造与物流',
    summary: '芒格在 Acquired 播客中解释为何巴菲特始终回避零售业——昔日如日中天的西尔斯与大型百货公司几乎悉数消亡，零售业实在太过艰难；但 Costco 凭借极致服务顾客的供应链与会员文化成为罕见例外。',
    evidenceQuote:
      "Practically everything that was once mighty in retail is gone. Sears Roebuck is gone, the big department stores are gone. It's just too damn difficult.",
    evidenceTranslation:
      '零售业曾经显赫一时的巨头几乎全都消失了。西尔斯百货没了，各大传统百货公司也没了。零售业实在是太他妈难做了。',
    platform: 'podcast',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '消费习惯迁移与渠道形态迭代使零售业护城河极易侵蚀，唯有将规模效应持续让利给消费者的极简低毛利模型才具备跨周期生命力。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-11-14',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC Becky Quick 绝唱专访视频实录 · 99 岁芒格回望现代科技与工业文明百年跃迁',
    sourceUrl: 'https://www.youtube.com/watch?v=D1Y15aIm8kI',
    domainTag: '生活',
    summary: '在辞世前两周接受 CNBC 贝基·奎克录制的最后一次电视专访中，99 岁的芒格感慨自己活过的这 100 年格外非凡，几乎完整见证了现代生物学、现代医学、现代化学与现代工业文明的全部诞生与飞跃。',
    evidenceQuote:
      "Yes. And the 100 years I've lived has been even more remarkable. That's pretty much all of modern biology, modern medicine, and modern industrial civilization, modern chemistry.",
    evidenceTranslation:
      '是的。而且我生活过的这一百年甚至更加非凡。这几乎涵盖了全部的现代生物学、现代医学、现代工业文明以及现代化学的历程。',
    platform: 'youtube',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '从百年长周期审视人类生产力跃迁，科学进步与工业复利始终是穿越短期政治经济周期的最强顺风。',
  },
  {
    leaderName: 'Charlie Munger',
    publishedAt: '2023-11-14',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC Becky Quick 绝唱专访视频实录 · 芒格直言如今赚钱远比过去难且切忌嫉妒',
    sourceUrl: 'https://www.youtube.com/watch?v=D1Y15aIm8kI',
    domainTag: '金融与资本配置',
    summary: '在生命最后的专访中，芒格坦率回应“现在赚钱是否更难”之问，直言“当然更难，难到你简直不敢相信”，并一再强调理性投资与幸福生活的根基在于克服嫉妒心与保持清醒预期。',
    evidenceQuote:
      "Well, that's a very interesting question. And it's a very important question. And of course it's harder. It's so much harder you can't believe it.",
    evidenceTranslation:
      '这是一个非常有趣且非常重要的问题。当然更难了，难到你简直难以置信。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2028,
    reasoningPremise: '全球金融市场高度机构化与算法化消弭了大量显性套利窗口，投资者必须降低不切实际的收益预期并更加专注长期复利纪律。',
  },

  // =========================================================================
  // 第二部分：沃伦·巴菲特（Warren Buffett）近五年系统扩充（2022–2025）
  // =========================================================================
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2022-02-26',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2021 年度致股东信 · 巴菲特重申“我们是企业挑选者而非选股者”',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2021ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2021 年度致股东信（2022 年 2 月发布）中点明伯克希尔穿越数十年的根本心法：自己和芒格从来不是追逐行情波动的“选股者”，而是着眼于长期护城河与现金流的“企业挑选者”。',
    evidenceQuote:
      'That point is crucial: Charlie and I are not stock-pickers; we are business-pickers.',
    evidenceTranslation:
      '这一点至关重要：查理和我不是选股者，我们是企业挑选者。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '无论是 100% 控股还是在公开市场持有部分股权，投资回报最终都取决于企业本身的长期资本回报率与经济护城河，而非短期股价代码波动。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2022-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2022 年股东大会全程档案 · 巴菲特批华尔街把股市推向“赌场化”',
    sourceUrl: 'https://buffett.cnbc.com/2022-berkshire-hathaway-annual-meeting',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2022 年伯克希尔股东大会上直言，股市有时以投资为导向，但在华尔街的推波助澜下，近两年几乎彻底沦为一座“赌博大厅”；而这种短期狂热反而给了理性资本以荒谬价格收购优质资产的窗口。',
    evidenceQuote:
      "Sometimes the stock market is quite investment-oriented, and other times it's almost totally a casino, a gambling parlor — and that existed to an extraordinary degree in the last couple of years, encouraged by Wall Street.",
    evidenceTranslation:
      '有时候股市是高度偏向投资的，而另一些时候它几乎完全变成了一座赌场、一间赌博大厅——在华尔街的推波助澜下，过去几年这种现象达到了极其惊人的程度。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '金融中介靠高频交易与期权佣金获利，天然有激励放大市场短期博弈情绪，使股价频繁大幅偏离企业内在价值。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2022-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2022 年股东大会全程档案 · 巴菲特称“25 美元买下全部比特币我也不要”',
    sourceUrl: 'https://buffett.cnbc.com/2022-berkshire-hathaway-annual-meeting',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2022 年股东大会上剖析生产性资产与非生产性资产的本质分野：即便有人把全世界的比特币打包以 25 美元卖给他，他也不会接手，因为它不产生任何产品或现金流，只能指望转卖给下家。',
    evidenceQuote:
      "If you told me you owned all of the bitcoin in the world, and you offered it to me for $25, I wouldn't take it because what would I do with it? I would have to sell it back to you one way or another. It isn't going to do anything.",
    evidenceTranslation:
      '如果你告诉我你拥有全世界的比特币，而且只卖给我 25 美元，我也不会要，因为我拿它能干什么呢？我迟早得想办法再卖回给你。它本身不会产出任何东西。',
    platform: 'interview',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '农场产出粮食、公寓产出租金、企业产出自由现金流，而无法创造内生现金流的资产缺乏可锚定的内在估值底线。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2022-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2022 年股东大会全程档案 · 巴菲特称对抗通胀的最佳护城河是个人能力',
    sourceUrl: 'https://buffett.cnbc.com/2022-berkshire-hathaway-annual-meeting',
    domainTag: '就业',
    summary: '面对 2022 年高通胀焦虑，巴菲特在股东大会上给出最朴素却最硬核的个人建议：抵御通胀最好的保护伞始终是你自身的赚钱能力，迄今为止回报率最高的投资永远是投资自己、精进不可替代的技能。',
    evidenceQuote:
      'The best protection against inflation is still your own personal earnings power. The best investment by far is anything that develops yourself.',
    evidenceTranslation:
      '抵御通胀最好的保护伞，依然是你个人的赚钱能力。迄今为止最划算的投资，就是任何能够提升你自己的投入。',
    platform: 'interview',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '无论货币购买力如何波动，顶尖专业技能总能按社会真实产出比例获得定价权，且不会被通胀或资本利得税轻易剥夺。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-02-25',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2022 年度致股东信 · 巴菲特总结“杂草凋零、鲜花盛开”的复利定律',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2022ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2022 年度致股东信（2023 年 2 月发布）中以可口可乐与美国运通为例揭示长期投资秘诀：随着时间拉长，平庸资产会像杂草一样变得无足轻重，只需极少数真正伟大的赢家（鲜花）便足以创造复利奇迹。',
    evidenceQuote:
      'The lesson for investors: The weeds wither away in significance as the flowers bloom. Over time, it takes just a few winners to work wonders. And, yes, it helps to start early and live into your 90s as well.',
    evidenceTranslation:
      '给投资者的启示在于：随着鲜花绽放，杂草的分量会逐渐凋零到微不足道。拉长时间来看，只需要极少数真正的大赢家就能创造奇迹。当然，起步早、活到 90 多岁也很有帮助。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '股票投资的损益结构高度不对称——单笔失误最多亏损本金，而长期复利赢家可增长数十至数百倍，容错率远高于频繁换手。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-02-25',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2022 年度致股东信 · 巴菲特强硬捍卫价值增厚型股票回购',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2022ltr.pdf',
    domainTag: '公共政策与治理',
    summary: '针对美国政界对上市公司回购征税与一刀切抨击，巴菲特在 2022 年度致股东信中罕见措辞强硬：凡是宣称“所有股票回购都损害股东或国家利益”的人，不是经济文盲，就是巧舌如簧的煽动家。',
    evidenceQuote:
      'When you are told that all repurchases are harmful to shareholders or to the country, or particularly beneficial to CEOs, you are listening to either an economic illiterate or a silver-tongued demagogue (characters that are not mutually exclusive).',
    evidenceTranslation:
      '当有人告诉你所有股票回购都对股东或国家有害、或仅仅偏袒 CEO 时，你听到的要么是一位经济文盲，要么是一位巧舌如簧的煽动家（而这两种角色并不互斥）。',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '当股价低于内在价值时实施股票回购，能以折扣价提升每位留守股东对优质企业盈利的持股占比，是最具效率的资本配置手段之一。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-04-12',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 东京专访全程视频实录 · 巴菲特解释减持台积电是重估地缘风险而非业务本身',
    sourceUrl: 'https://www.youtube.com/watch?v=WWheFMRCyNI',
    domainTag: '半导体与算力基础设施',
    summary: '巴菲特在东京接受 CNBC 贝基·奎克专访时回应快进快出清仓台积电：台积电是全球管理最卓越、最重要的半导体企业之一，他从未改变对其经营与护城河的评价，减持纯粹是对地缘位置风险的重新评估。',
    evidenceQuote:
      "I re-evaluated that part of it... I didn't re-evaluate the business, the management, or anything of the sort.",
    evidenceTranslation:
      '我重新评估了地缘位置那一部分风险……但我完全没有重新评估它的业务、管理层或诸如此类的基本面。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2026,
    reasoningPremise: '先进制程代工高度集中于单一地缘敏感区域，即便企业基本面无懈可击，大型长期资金仍须将不可控尾端地缘风险纳入组合约束。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-04-12',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 东京专访全程视频实录 · 巴菲特评美国区域银行危机与储户信心',
    sourceUrl: 'https://www.youtube.com/watch?v=WWheFMRCyNI',
    domainTag: '金融与资本配置',
    summary: '在硅谷银行倒闭余波中，巴菲特在东京 CNBC 专访中明确安抚公众：美国储户完全不必担心银行存款受损，金融监管与舆论不应把个别银行高管的愚蠢决策演变成全民无谓恐慌。',
    evidenceQuote:
      "People shouldn't be worried about losing their money and the deposits they have in an American bank. You don't need to turn a dumb decision by managers into panicking the whole citizenry of the United States about something they don't need to be panicked about.",
    evidenceTranslation:
      '人们不应该担心会损失存在美国银行里的钱和存款。没有必要因为个别管理层做出的愚蠢决定，就让整个美国民众陷入本不必存在的恐慌。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '1y',
    targetYear: 2024,
    reasoningPremise: '美国银行体系由存款保险与央行最后贷款人兜底，惩罚失职银行股东与高管应当与保护普通储户信心严格区隔。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-04-12',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 东京专访全程视频实录 · 巴菲特详解日本五大商社 14% 盈利收益率布局',
    sourceUrl: 'https://www.youtube.com/watch?v=WWheFMRCyNI',
    domainTag: '金融与资本配置',
    summary: '巴菲特在东京专访中解释大举增持日本五大商社的底层动因：令他深感惊讶的是，市场竟然允许伯克希尔以约 14% 的盈利收益率和持续增长的分红买入这些顶级商社，而当时资金借贷利率几乎接近零。',
    evidenceQuote:
      'I was confounded by the fact that we could buy into these companies and, in effect, have an earnings yield of maybe 14% or something like that with dividends that would grow... And the people were investing their money in a quarter of a percent or nothing.',
    evidenceTranslation:
      '令我深感不可思议的是，我们买入这些公司实际上能获得大约 14% 的盈利收益率，而且股息还会持续增长……而当时市场里的人正把钱投向收益只有 0.25% 甚至为零的资产。',
    platform: 'youtube',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2033,
    reasoningPremise: '极端估值错配叠加超低息日元负债融资，使综合商社在能源、大宗商品与全球贸易现金流上的复合回报具备罕见的确定性优势。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 巴菲特将 AI 比作原子弹并指出其改不了人性',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: 'AI与世界模型',
    summary: '巴菲特在 2023 年股东大会上谈及体验 ChatGPT 后的震撼，将人工智能的诞生类比于二战时期发明原子弹——它足以改变世界几乎一切事物，却唯独改变不了人类的思考与行为方式，释放之后影响深远难测。',
    evidenceQuote:
      "We did invent, for very, very good reason, the atom bomb in World War II. And it was enormously important that we did so. But is it good for the next 200 years of the world that the ability to do so has been unleashed? With AI, it can change everything in the world, except how men think and behave, and that's a big step to take.",
    evidenceTranslation:
      '我们在二战期间出于非常充分的理由发明了原子弹，当时这样做极其重要。但把这种能力释放出来，对未来两百年的世界究竟是好事吗？人工智能可以改变世界上的万事万物，唯独改变不了人类如何思考和行事，这是极其重大的一步。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2033,
    reasoningPremise: '指数级演进的通用技术与演化缓慢的人类社会制度和人性弱点之间存在结构性张力，技术释放的外部性远超发明者初衷。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 巴菲特称“投资机会永远来自别人干蠢事”',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '金融与资本配置',
    summary: '在回应“新技术与高竞争是否会终结价值投资”时，巴菲特给出标志性洞见：新技术从不会消灭机会，真正制造超额收益机会的是“其他人做蠢事”，而现代资本的易得性反而让人们做出比 58 年前更多、更大的蠢事。',
    evidenceQuote:
      "What gives you opportunities is other people doing dumb things. And I would say that well, the 58 years we've been running Berkshire, I would say there's been a great increase in the number of people doing dumb things. And they do big dumb things. And the reason they do it to some extent is because they can get money from other people so much easier than when we started.",
    evidenceTranslation:
      '给你带来投资机会的，是其他人在干蠢事。就我们执掌伯克希尔的 58 年来看，干蠢事的人数量大幅增加了，而且他们干的是大蠢事。某种程度上，这是因为如今他们比我们创业时更容易从别人手里筹到钱。',
    platform: 'interview',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '金融市场参与者周期性爆发的贪婪、恐惧与代理风险根植于人性，杠杆和外部募资越容易，系统性定价错误反而越剧烈。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2023-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2023 年股东大会全程档案 · 巴菲特谈美元储备地位与无节制印钞风险',
    sourceUrl: 'https://buffett.cnbc.com/2023-berkshire-hathaway-annual-meeting',
    domainTag: '公共政策与治理',
    summary: '巴菲特在 2023 年股东大会上回应“去美元化”讨论，认为目前尚无其他货币能够取代美元成为全球储备货币，但他严厉警告“不断印钞是一种疯狂”，一旦民众对法币丧失信心，局面极难挽回。',
    evidenceQuote:
      "We are the reserve currency, I see no option for any other currency to be habited as the reserve currency. It's very hard to see how you recover once you let the genie out of the bottle and people lose faith in the currency... It's madness to just keep printing money.",
    evidenceTranslation:
      '美元是全球储备货币，我看不出目前有任何其他货币能够取代这一地位。但一旦你把魔鬼放出瓶子、让民众对货币失去信心，就很难再挽回了……一味不停地印钞简直是疯狂之举。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2033,
    reasoningPremise: '全球储备货币地位虽有强大网络效应惯性，但持续货币超发会侵蚀长期购买力锚，最终动摇主权信用根基。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-02-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2023 年度致股东信 · 巴菲特深情追悼查理·芒格“伯克希尔总建筑师”',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2023ltr.pdf',
    domainTag: '生活',
    summary: '在查理·芒格辞世后的首封年度致股东信开篇，巴菲特以真挚文字定格二人半世纪的默契搭档：世人常把赞誉归于站在台前的自己，但自己不过是长期带领施工队的人，查理·芒格永远应当被铭记为伯克希尔的“总建筑师”。',
    evidenceQuote:
      'In the physical world, great buildings are linked to their architect while those who had poured the concrete or installed the windows are soon forgotten. Berkshire has become a great company. Though I have long been in charge of the construction crew; Charlie should forever be credited with being the architect.',
    evidenceTranslation:
      '在现实世界中，伟大的建筑总是与它的建筑师联系在一起，而浇筑混凝土或安装窗户的人很快就会被遗忘。伯克希尔已成为一家伟大的公司。尽管长期以来一直由我负责带领施工队，但查理永远应当被铭记为它的总建筑师。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '真正顶级的商业合伙关系在于思维互补、彼此坦诚且不争虚名，芒格将伯克希尔从低价烟蒂股轨道重塑为高质量复利帝国。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-02-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2023 年度致股东信 · 巴菲特警示“赌场如今就住在千家万户里”',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2023ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2023 年度致股东信（2024 年 2 月发布）中指出，现代股市规模虽远超早年，但活跃交易者的情绪稳定性与金融素养并未提升，零佣金与移动交易让股市呈现前所未有的赌场化，“赌场如今住进了千家万户，每天都在诱惑屋里的人”。',
    evidenceQuote:
      "Though the stock market is massively larger than it was in our early years, today's active participants are neither more emotionally stable nor better taught than when I was in school. For whatever reasons, markets now exhibit far more casino-like behavior than they did when I was young. The casino now resides in many homes and daily tempts the occupants.",
    evidenceTranslation:
      '尽管如今的股市规模比我们早年庞大得多，但今天活跃的市场参与者既没有比我上学时情绪更稳定，也没有受过更好的投资教育。无论出于何种原因，如今的市场比我年轻时表现出多得多的赌场化特征——这座赌场如今就住在千家万户里，每天都在诱惑屋里的人。',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '交易摩擦趋近于零与社交媒体情绪放大，使散户与短线资金更容易陷入高频博弈，进一步拉大长期基本面与短期报价的背离。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-02-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2023 年度致股东信 · 巴菲特谈气候山火与公用事业电网契约破裂',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2023ltr.pdf',
    domainTag: '电力与电网',
    summary: '巴菲特在 2023 年度致股东信中直言伯克希尔能源（BHE）在西部各州遭遇严峻的山火赔付冲击，指出强对流风暴驱动的森林火灾频率与烈度持续攀升，且部分州打破了“固定合理回报”的公用事业监管契约，迫使资本重新审视脆弱地区电网投资。',
    evidenceQuote:
      "These costs arose from forest fires, whose frequency and intensity have increased – and will likely continue to increase – if convective storms become more frequent. It will be many years until we know the final tally from BHE's forest-fire losses and can intelligently make decisions about the desirability of future investments in vulnerable western states.",
    evidenceTranslation:
      '这些巨额成本源自森林火灾——如果强对流风暴更加频繁，山火的发生频率与烈度已经上升，而且很可能会继续上升。我们还需要很多年才能算清伯克希尔能源山火损失的最终账单，并理智判断未来在脆弱西部各州继续投资是否值得。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '极端气候灾害叠加上限固定但赔付无上限的法律责任结构，正在动摇传统受监管电力公用事业赖以运转的安全边际。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2024 年股东大会全程档案 · 巴菲特预警 AI 魔鬼出瓶与史上最大诈骗产业',
    sourceUrl: 'https://buffett.cnbc.com/2024-berkshire-hathaway-annual-meeting',
    domainTag: 'AI与世界模型',
    summary: '巴菲特在 2024 年股东大会上分享了自己亲眼看到逼真 AI 伪造本人视频的经历，直言 AI 就像核武器一样已半出瓶口且无人知道如何装回，其巨大威力令他心生敬畏，若用于诈骗将成为人类历史上增长最快的行业。',
    evidenceQuote:
      "We let a genie out of the bottle when we developed nuclear weapons... AI is somewhat similar — it's part way out of the bottle. The power of that genie scares the hell out of me. And on the other hand, I don't know any way to get the genie back in the bottle. If I was interested in scamming, it's going to be the growth industry of all time.",
    evidenceTranslation:
      '当年研发核武器时我们把魔鬼放出了瓶子……人工智能某种程度上非常相似——它已经有一半出了瓶口。这个魔鬼的威力着实让我心惊胆战，另一方面，我也不知道有什么办法能把它重新装回瓶子里。如果我打算搞诈骗，这将成为有史以来增长最快的行业。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '3y',
    targetYear: 2027,
    reasoningPremise: '多模态语音与视频克隆门槛骤降，使传统基于视听辨认的身份核验与金融防欺诈体系面临空前冲击。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2024 年股东大会全程档案 · 巴菲特定性苹果是比可口可乐更伟大的企业',
    sourceUrl: 'https://buffett.cnbc.com/2024-berkshire-hathaway-annual-meeting',
    domainTag: '软件',
    summary: '尽管在 2024 年初适度减持了部分苹果仓位，巴菲特在股东大会上仍高度评价苹果生态与消费者黏性，明确指出美国运通和可口可乐都是极佳企业，而苹果是一家“甚至更出色的企业”，在格雷格·阿贝尔接班后仍将是伯克希尔长期持有的核心基石。',
    evidenceQuote:
      'We own American Express, which is a wonderful business. We own Coca-Cola, which is a wonderful business, and we own Apple, which is an even better business. And we will own, unless something really extraordinary happens, we will own Apple and American Express and Coca-Cola when Greg takes over this place.',
    evidenceTranslation:
      '我们持有美国运通，那是一家极佳的企业；我们持有可口可乐，那也是一家极佳的企业；而我们持有的苹果，是一家甚至更出色的企业。除非发生真正非同寻常的变故，否则在格雷格接管伯克希尔之时，我们依然会持有苹果、美国运通和可口可乐。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: 'iPhone 与软件服务生态构成全球罕见的消费硬件+高毛利订阅闭环，拥有极高的用户留存率与自由现金流回报能力。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-11-25',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔官方公告 · 巴菲特 2024 感恩节致股东信：直面“时间老人”与财富公益托付',
    sourceUrl: 'https://www.berkshirehathaway.com/news/nov2524.pdf',
    domainTag: '生活',
    summary: '94 岁的巴菲特在 2024 年感恩节致股东与家族信托公开信中坦然面对生命规律，写下“时间老人终将获胜”，并分享自身遗产与公益安排心得：父母应在生前让子女读懂遗嘱背后的责任与价值观，避免身后产生误解。',
    evidenceQuote:
      "Father time always wins. But he can be fickle – indeed unfair and even cruel – sometimes ending life at birth or soon thereafter while, at other times, waiting a century or so before paying a visit. To date, I've been very lucky, but, before long, he will get around to me.",
    evidenceTranslation:
      '时间老人终究会获胜。但他喜怒无常——甚至不公且残酷——有时在生命伊始便按下终止键，而有时又会等待近一个世纪才登门拜访。迄今为止我非常幸运，但用不了多久，他也会走到我面前。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '清醒承认生命有限并提前完成治理交接与公益制度化设计，是企业家对股东、家人与社会最负责任的长期主义。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-02-22',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2024 年度致股东信 · 巴菲特警告财政愚蠢会让纸币价值蒸发',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2024ltr.pdf',
    domainTag: '公共政策与治理',
    summary: '巴菲特在 2024 年度致股东信（2025 年 2 月发布）中向政府财政纪律发出严肃警示：若财政愚蠢占了上风，纸币价值就会迅速蒸发，固定息票债券面对失控货币毫无保护力，唯有优质生产性企业股权才能抵御法币贬值。',
    evidenceQuote:
      "Paper money can see its value evaporate if fiscal folly prevails. In some countries, this reckless practice has become habitual, and, in our country's short history, the U.S. has come close to the edge. Fixed-coupon bonds provide no protection against runaway currency.",
    evidenceTranslation:
      '如果财政愚蠢占了上风，纸币的价值就可能烟消云散。在一些国家，这种鲁莽行径已成为常态；而在美国短暂的历史中，我们也曾逼近悬崖边缘。固定息票债券面对失控的货币贬值毫无保护能力。',
    platform: 'filing',
    viewpointType: 'judgment',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '主权赤字货币化会系统性稀释固定收益债权的实际购买力，而拥有定价权的实体企业能随名义通胀同步调整收入与现金流。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-02-22',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2024 年度致股东信 · 巴菲特专章坦诚复盘资本配置与识人失误',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2024ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2024 年度致股东信中以“失误——没错，伯克希尔也会犯错”为题自我剖析，直言自己在评估企业未来经济性以及判断管理者能力与忠诚度上都曾看走眼，强调直面错误、及时止损才是顶级资本配置者的基本修养。',
    evidenceQuote:
      "Sometimes I've made mistakes in assessing the future economics of a business I've purchased for Berkshire – each a case of capital allocation gone wrong. At other times, I've made mistakes when assessing the abilities or fidelity of the managers Berkshire is hiring.",
    evidenceTranslation:
      '有时我在评估为伯克希尔收购的企业未来经济前景时犯过错——每一次都是资本配置失误的案例；另一些时候，我在评估伯克希尔所聘用管理者的能力或忠诚度时也看走过眼。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '拒绝粉饰失误、用透明复盘纠正组织盲区，能防止错误在“沉没成本”心理下滚雪球，这正是伯克希尔治理文化的长青密码。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-05-03',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2025 年股东大会全程档案 · 巴菲特预警美国财政赤字长期不可持续',
    sourceUrl: 'https://buffett.cnbc.com/2025-berkshire-hathaway-annual-meeting',
    domainTag: '公共政策与治理',
    summary: '在 2025 年伯克希尔股东大会上，巴菲特直言美国当前正运行在一条“长期不可持续”的财政赤字轨道上，虽然没人能准确预言拐点是在 2 年后还是 20 年后到来，但这种失衡绝不可能永远持续下去。',
    evidenceQuote:
      "We're operating at a fiscal deficit now that is unsustainable over a very long period of time. We don't know whether that means two years or 20 years… because there's never been a country like the United States, but you know, this is something that can't go on forever.",
    evidenceTranslation:
      '我们目前所处的财政赤字水平，从长期来看是不可持续的。我们不知道这意味着还能撑两年还是二十年……因为历史上从未有过像美国这样的国家，但你我都清楚，这种局面不可能永远持续下去。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '财政赤字长期高于经济自然增速将不断推高国债利息负担，最终倒逼货币贬值或剧烈财政紧缩。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-05-03',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2025 年股东大会全程档案 · 巴菲特阐释格雷格·阿贝尔的“自治+纪律”管理哲学',
    sourceUrl: 'https://buffett.cnbc.com/2025-berkshire-hathaway-annual-meeting',
    domainTag: '工业制造与物流',
    summary: '巴菲特在宣布年底交棒 CEO 给格雷格·阿贝尔的 2025 年股东大会上，坦诚对比二人管理风格：旗下实业子公司高管既渴望自主权又难免感到孤单，而阿贝尔既能给予充分自治，又能以更紧密的沟通带来比自己更强的经营纪律。',
    evidenceQuote:
      'Our managers like autonomy, but they also get lonesome... I give them the autonomy, but Greg gives them both, and he gets somewhat more discipline out of the managers than I would get.',
    evidenceTranslation:
      '我们的管理者喜欢自主权，但他们有时也会感到孤单……我给了他们自主权，而格雷格两者都能给到，而且他能从管理者身上带出比我更强的执行纪律。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: '3y',
    targetYear: 2028,
    reasoningPremise: '面对涵盖铁路、电网、制造与保险的庞大实业帝国，保留高度分权基因的同时强化运营协同与资本纪律，是后巴菲特时代伯克希尔持续复利的关键。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-11-10',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔官方公告 · 巴菲特 2025 告别信：伟大源于善意与黄金法则，“清洁女工与董事长同样是人”',
    sourceUrl: 'https://www.berkshirehathaway.com/news/nov1025.pdf',
    domainTag: '生活',
    summary: '在正式交棒淡出公众视野的 2025 年 11 月告别致股东信中，巴菲特写下超越金融市场的终极人生忠告：真正的伟大绝不来自聚敛巨额财富、声望或权力，善意不花分文却价值连城，请永远铭记“清洁女工与董事长同样是人”。',
    evidenceQuote:
      "Greatness does not come about through accumulating great amounts of money, great amounts of publicity or great power in government. When you help someone in any of thousands of ways, you help the world. Kindness is costless but also priceless. Whether you are religious or not, it's hard to beat The Golden Rule as a guide to behavior... Keep in mind that the cleaning lady is as much a human being as the Chairman.",
    evidenceTranslation:
      '伟大绝不会通过积累巨额财富、博取巨大名声或手握显赫权势来实现。当你以千百种方式中的任何一种去帮助他人时，你就在帮助整个世界。善意不花分文，却价值连城。无论你是否信仰宗教，作为行为准则，几乎没有什么能超越“己所不欲，勿施于人”的黄金法则……请始终记住，清洁女工和董事长一样，都是同等尊严的人。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '财富与权势终会随时代流逝，唯有品格、善意与对他人的平等尊重才是衡量一个人一生价值的最终标尺。',
  },

  // =========================================================================
  // 第三部分：巴菲特全网视频与官方文档中的未来推演与长周期预测（2016–2026）
  // =========================================================================
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2026-09-18',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔官方公告 PDF（sep1826.pdf）· 巴菲特转任名誉董事长并对未来表达前所未有信心',
    sourceUrl: 'https://www.berkshirehathaway.com/news/sep1826.pdf',
    domainTag: '金融与资本配置',
    summary: '2026 年 9 月 18 日巴菲特正式转任伯克希尔名誉董事长、霍华德·巴菲特接任董事长。他在官方信件中感慨时间老人虽终将获胜，但已慷慨赐予自己见证伯克希尔站上新高度的机会，称对公司未来前景“比以往任何时候都更有信心”。',
    evidenceQuote:
      'Father Time always wins. He has, however, been generous with me. He has given me the opportunity to see Berkshire reach a point where I am more confident than ever about what lies ahead.',
    evidenceTranslation:
      '时间老人终究会获胜。不过，他对我一直很慷慨，让我有机会亲眼见证伯克希尔走到今天这一步——对于未来的前景，我现在比以往任何时候都更有信心。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '在格雷格·阿贝尔执掌日常运营与霍华德·巴菲特守护文化传承的双轨治理下，伯克希尔的资本配置体系已完成去个人化的百年制度交接。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2026-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 2026 股东大会中场直播视频访谈 · 巴菲特推演伯克希尔未来 50 至 100 年结构演进',
    sourceUrl: 'https://buffett.cnbc.com/video/2026/05/04/warren-buffetts-mid-meeting-live-interview.html',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2026 年 5 月 CNBC 中场独家直播视频中展望伯克希尔未来半个到一个世纪的演进轨迹：部分现有子公司在 50 或 100 年后的经济版图中终将失去生存力，但伯克希尔的资本配置结构能持续吸收新产业，随国家经济共同扩张。',
    evidenceQuote:
      "It'll always be moving somewhat, but it'll be mostly expanding. Occasionally, there will be things that disappear... We will have companies that 50 or 100 years from now will not be viable in the economy of that world. But we'll have a whole lot more that developed over the years. And we can go wherever the country goes.",
    evidenceTranslation:
      '它总会有局部变动，但总体上会持续扩张。偶尔会有一些业务消亡……我们旗下有些公司在 50 年或 100 年后的经济环境里将不再具备生存能力，但随着时间推移还会有更多新业务成长起来，我们可以紧随国家经济演进的方向而行。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2036,
    reasoningPremise: '不绑定单一行业、通过总部自由现金流在跨行业间低摩擦再配置的控股架构，是大型企业穿越产业代际更替的稀缺生存机制。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2026-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 2026 股东大会中场直播视频访谈 · 巴菲特称市场赌博情绪创历史新高且估值无需复杂公式',
    sourceUrl: 'https://buffett.cnbc.com/video/2026/05/04/warren-buffetts-mid-meeting-live-interview.html',
    domainTag: '金融与资本配置',
    summary: '在 2026 年 CNBC 视频访谈中，巴菲特直言如今市场上“人们的赌博情绪比历史上任何时候都更浓烈”，并再次强调判断一家企业究竟值多少钱并不需要天才头脑，更不需要金融衍生品里那些繁复的希腊字母公式。',
    evidenceQuote:
      "We've never had people in a more gambling mood than now. It doesn't take a genius, and it sure doesn't take any Greek symbols or anything like that to figure out what a business is worth.",
    evidenceTranslation:
      '人们现在的赌博心态比历史上任何时候都要强烈。要弄清一家企业究竟值多少钱，并不需要天才，更绝不需要那些希腊字母公式之类的东西。',
    platform: 'interview',
    viewpointType: 'judgment',
    timeHorizon: 'none',
    reasoningPremise: '零日期权与高频叙事交易放大了市场噪音，而企业内在价值的本质依然是未来长期自由现金流的保守折现。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-05-03',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2025 年股东大会档案 · 巴菲特预言未来 20 年必现“令人毛骨悚然”的超级震荡',
    sourceUrl: 'https://buffett.cnbc.com/2025-berkshire-hathaway-annual-meeting',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2025 年股东大会上就未来金融市场做出明确长周期警示：未来 20 年内一定会出现一次远超以往经历的“令人毛骨悚然（hair curler）”式极端剧烈动荡，系统越复杂，来自盲区的意外冲击就越剧烈。',
    evidenceQuote:
      "You will see a period in the next, certainly in the next 20 years, you'll see a period that will be in—somebody in the market described it one time as a 'hair curler' compared to anything you've seen before. The world makes big, big, big mistakes, and surprises happen in dramatic ways. The more sophisticated the system gets, the more the surprises can be out of the right field.",
    evidenceTranslation:
      '在未来——肯定是在未来 20 年内——你们一定会遇到一个与以往所见截然不同、市场人士曾称之为“令人毛骨悚然”的极端时期。世界会犯下非常重大的错误，意外总会以戏剧性的方式降临。金融系统越复杂，来自意想不到方向的冲击就越猛烈。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '高杠杆、程序化联动与全球金融网络深度耦合放大了非线性黑天鹅风险，长期投资者必须时刻保持抵御 50% 市值回撤的资产负债表与心理韧性。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-05-03',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2025 年股东大会档案 · 巴菲特押注未来 10 年顶级保险核保人仍胜过最强 AI',
    sourceUrl: 'https://buffett.cnbc.com/2025-berkshire-hathaway-annual-meeting',
    domainTag: 'AI与世界模型',
    summary: '针对 AI 能否颠覆保险业定价与风控的追问，巴菲特在 2025 年股东大会上给出极具分量的十年判断：哪怕把未来 10 年全人类开发出的所有 AI 产品打包用来交换伯克希尔保险掌门人阿吉特·贾因的决策能力，他也绝不会换。',
    evidenceQuote:
      "I wouldn't trade everything that's developed in AI in the next 10 years for Ajit. So if you gave me a choice of having a hundred billion dollars available to participate in the property casualty insurance business for the next 10 years and a choice of getting the top AI product from whoever's developing it or having Ajit making the decisions, I would take Ajit anytime — and I'm not kidding about that.",
    evidenceTranslation:
      '我绝不会用阿吉特去换未来 10 年人工智能领域研发出的全部成果。如果给我一千亿美元在未来 10 年投身财产意外险业务，让我在全世界最顶尖的 AI 产品和让阿吉特来做决策之间二选一，我任何时候都会选阿吉特——我绝不是在开玩笑。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2035,
    reasoningPremise: '巨灾与特殊风险核保高度依赖对罕见尾端非平稳风险的直觉、激励博弈与纪律克制，历史统计驱动的算法模型在无先例风险前仍存在致命盲区。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2025-02-22',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2024 年度致股东信 PDF · 巴菲特剖析财险浮存金的罕见商业模式优势',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2024ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2024 年度致股东信（2025 年 2 月发布）中重申财产意外险（P/C Insurance）仍是伯克希尔最核心的基石业务，因为“先收保费、后付理赔”并在承保盈利前提下使用巨额低成本浮存金投资的财务模型，在大型企业中极其罕见。',
    evidenceQuote:
      "P/C insurance continues to be Berkshire's core business. The industry follows a financial model that is rare – very rare – among giant businesses.",
    evidenceTranslation:
      '财产与意外险依然是伯克希尔的核心业务。这一行业遵循着一种在大型企业中极为罕见——极其罕见——的财务商业模式。',
    platform: 'filing',
    viewpointType: 'value',
    timeHorizon: 'none',
    reasoningPremise: '严格的承保纪律叠加庞大可自由配置的长期浮存金，使保险业务成为跨越通胀与利率周期的天然低成本资金引擎。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'YouTube 视频实录 · 2024 伯克希尔股东大会：巴菲特预测美国财政赤字必将倒逼税率上行',
    sourceUrl: 'https://www.youtube.com/watch?v=1LjL5--pb_U',
    domainTag: '公共政策与治理',
    summary: '巴菲特在 2024 年股东大会视频实录中解释为何趁 21% 企业所得税低位提前兑现部分苹果浮盈：在当前财政政策下“终究有环节撑不住”，美国政府未来大概率提高企业与个人税率以填补庞大赤字，伯克希尔对此并不介意依法纳税。',
    evidenceQuote:
      "And I would say, with the present fiscal policies, I think that something has to give, and I think that higher taxes are quite likely, and if the government wants to take a greater share of your income, or mine, or Berkshire's, they can do it.",
    evidenceTranslation:
      '我要说的是，在目前的财政政策下，终究会有环节承受不住，我认为未来提高税率是相当有可能的；如果政府决定从你、我或伯克希尔的收入中拿走更大比例，他们完全做得到。',
    platform: 'youtube',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '美国联邦财政赤字高企且削减刚性支出面临巨大政治阻力，长期来看提高企业与高收入群体税率成为最现实的财政再平衡工具。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-05-04',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2024 年股东大会档案 · 巴菲特推演自动驾驶大幅降事故率对车险行业的颠覆',
    sourceUrl: 'https://buffett.cnbc.com/2024-berkshire-hathaway-annual-meeting',
    domainTag: '汽车与自动驾驶',
    summary: '回应特斯拉 FSD 与自动驾驶是否会终结 GEICO 车险业务时，巴菲特在 2024 年股东大会上坦言，真正把事故率大幅压低历来比外界预期的难得多；但一旦自动驾驶将事故减少 50%，虽会显著压缩车险保费规模，却是对全社会的好事。',
    evidenceQuote:
      "Anything that reduces accidents is going to reduce costs. But that's been harder to do than people have expected before. If accidents get reduced 50%, it's going to be good for society and bad for insurance companies' volume. But good for society is what we're looking for.",
    evidenceTranslation:
      '任何能减少事故的技术都会降低赔付成本，但实现这一点一直比人们此前预想的要难得多。如果交通事故真的减少 50%，对社会将是好事，对保险公司的业务规模则是坏事——但造福社会正是我们所乐见的。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '5y',
    targetYear: 2029,
    reasoningPremise: '智能驾驶提升交通安全的同时会拉高单次事故传感器维修成本并重塑责任归属，车险保费总量与定价精算模型面临长期结构演变。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2024-02-24',
    dateDetails: { kind: 'first_published' },
    sourceTitle: '伯克希尔·哈撒韦 2023 年度致股东信 PDF · 巴菲特坦承万亿体量下已无“惊人暴涨”可能',
    sourceUrl: 'https://www.berkshirehathaway.com/letters/2023ltr.pdf',
    domainTag: '金融与资本配置',
    summary: '巴菲特在 2023 年度致股东信（2024 年 2 月发布）中向股东泼了一盆清醒的冷水：由于伯克希尔净资产规模已占标普 500 全部企业净资产近 6%，市场上能真正撬动整体业绩的巨型并购标的寥寥无几，“总体而言，我们已不可能再创造令人惊艳的爆发式业绩”。',
    evidenceQuote:
      'All in all, we have no possibility of eye-popping performance.',
    evidenceTranslation:
      '总而言之，我们已经没有任何可能再创造出令人惊艳的爆发式业绩。',
    platform: 'filing',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2034,
    reasoningPremise: '资本规模是长期复利收益率的天敌，巨型体量决定了伯克希尔未来定位应是略胜普通大盘且极低永久亏损风险的财富压舱石。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2017-05-06',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2017 年股东大会档案 · 巴菲特前瞻无人驾驶卡车对铁路货运与车险的双重冲击',
    sourceUrl: 'https://buffett.cnbc.com/2017-berkshire-hathaway-annual-meeting',
    domainTag: '工业制造与物流',
    summary: '早在 2017 年股东大会上，巴菲特便直面自动驾驶的长期产业颠覆链条：无人驾驶卡车对伯克希尔旗下 BNSF 铁路货运而言“威胁远大于机遇”，而且如果自动驾驶大规模普及并显著提升安全性，还将同步压缩 GEICO 的汽车保险收入。',
    evidenceQuote:
      'I would say that driverless trucks are a lot more of a threat than an opportunity to the Burlington Northern. Autonomous vehicles widespread would hurt us, if they spread to trucks, and they would hurt our auto insurance.',
    evidenceTranslation:
      '我要说的是，无人驾驶卡车对伯灵顿北方铁路而言，威胁远大于机遇。如果自动驾驶汽车广泛普及并延伸到卡车货运领域，将会冲击我们的铁路业务，同时也会冲击我们的汽车保险业务。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2027,
    reasoningPremise: '干线货运自动驾驶一旦消减卡车司机人工与休息时长限制，将缩小公路货运与传统铁路干线的单位里程成本差距。',
  },
  {
    leaderName: 'Warren Buffett',
    publishedAt: '2016-04-30',
    dateDetails: { kind: 'first_published' },
    sourceTitle: 'CNBC 伯克希尔 2016 年股东大会档案 · 巴菲特警示网络、核武与生化（CNBC）攻击是人类头号风险',
    sourceUrl: 'https://buffett.cnbc.com/2016-berkshire-hathaway-annual-meeting',
    domainTag: '公共政策与治理',
    summary: '巴菲特在 2016 年股东大会上提出著名的“CNBC”末日尾部风险框架——网络（Cyber）、核武（Nuclear）、化学（Chemical）与生物（Biological）攻击，断言随着技术扩散至小组织乃至个人，没有任何经济或金融风险能与这一终极威胁相提并论，且此类事件“终将会发生”。',
    evidenceQuote:
      'In my view there is no problem remotely like the problem of what I call CNBC – cyber, nuclear, chemical and biological attacks – that either by role of organisations, even possibly individuals, rogue states, you can think about many things, it will happen.',
    evidenceTranslation:
      '在我看来，没有任何问题能与我称之为“CNBC”的风险相提并论——即网络、核武、化学和生物攻击。无论是通过某些组织、甚至个人还是流氓国家，你可以想到各种可能，这类事件终将会发生。',
    platform: 'interview',
    viewpointType: 'prediction',
    timeHorizon: '10y',
    targetYear: 2026,
    reasoningPremise: '现代科技大幅降低了小群体制造系统性破坏的门槛，高相互依存的金融与基础设施网络面对非传统超级灾难缺乏有效对冲手段。',
  },
];
