export type SocialPlatform =
  | 'x'
  | 'linkedin'
  | 'substack'
  | 'weibo'
  | 'truthsocial'
  | 'binance_square'
  | 'threads'
  | 'youtube'
  | 'blog';

export interface LeaderSocialLink {
  platform: SocialPlatform;
  label: string;
  labelEn?: string;
  handle?: string;
  url: string;
}

/**
 * Verified official X handles to backfill into leaders.x_handle during startup sync
 * for leaders whose seeded record originally left x_handle as null.
 */
export const BACKFILL_X_HANDLES: Record<string, string> = {
  'Bill Gates': '@BillGates',
  'Donald Trump': '@realDonaldTrump',
  'Christine Lagarde': '@Lagarde',
  'Fatih Birol': '@fbirol',
  'Mary Barra': '@mtbarra',
  'Masayoshi Son': '@masason',
  'Changpeng Zhao': '@cz_binance',
  'Justin Sun': '@justinsuntron',
  'Vitalik Buterin': '@VitalikButerin',
  'Tobi Lütke': '@tobi',
  'Scott Wu': '@scottwu46',
  'Cathie Wood': '@CathieDWood',
  'Jared Isaacman': '@rookisaacman',
  'Kristalina Georgieva': '@KGeorgieva',
  'Ed Yardeni': '@yardeni',
  'Marc Andreessen': '@pmarca',
  'Michael Saylor': '@saylor',
  'Brian Armstrong': '@brian_armstrong',
  'Jeff Bezos': '@JeffBezos',
  'Jennifer Doudna': '@doudna_lab',
  'Albert Bourla': '@AlbertBourla',
  'Roland Busch': '@BuschRo',
  'Bill Ackman': '@BillAckman',
  'Palmer Luckey': '@PalmerLuckey',
  'Aravind Srinivas': '@AravSrinivas',
  'Alexandr Wang': '@alexandr_wang',
};

function cleanHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '');
}

function xLink(handle: string): LeaderSocialLink {
  const clean = cleanHandle(handle);
  return {
    platform: 'x',
    label: 'X',
    labelEn: 'X',
    handle: `@${clean}`,
    url: `https://x.com/${clean}`,
  };
}

const CURATED_LEADER_SOCIALS: Record<string, LeaderSocialLink[]> = {
  'Changpeng Zhao': [
    xLink('@cz_binance'),
    {
      platform: 'binance_square',
      label: '币安广场',
      labelEn: 'Binance Square',
      handle: 'CZ',
      url: 'https://www.binance.com/en/square/profile/cz',
    },
  ],
  'Justin Sun': [
    xLink('@justinsuntron'),
    {
      platform: 'youtube',
      label: 'YouTube',
      labelEn: 'YouTube',
      handle: '@justinsuntron',
      url: 'https://www.youtube.com/@justinsuntron',
    },
    {
      platform: 'blog',
      label: '个人官网',
      labelEn: 'Official Site',
      url: 'https://hejustinsun.com/',
    },
  ],
  'Elon Musk': [xLink('@elonmusk')],
  'Sam Altman': [
    xLink('@sama'),
    {
      platform: 'blog',
      label: '个人博客',
      labelEn: 'Blog',
      url: 'https://blog.samaltman.com/',
    },
  ],
  'Dario Amodei': [
    xLink('@DarioAmodei'),
    {
      platform: 'blog',
      label: '个人专栏',
      labelEn: 'Essays',
      url: 'https://darioamodei.com/',
    },
  ],
  'Demis Hassabis': [xLink('@demishassabis')],
  'Fei-Fei Li': [
    xLink('@drfeifei'),
    {
      platform: 'substack',
      label: 'Substack',
      labelEn: 'Substack',
      url: 'https://drfeifei.substack.com/',
    },
  ],
  'Yann LeCun': [
    xLink('@ylecun'),
    {
      platform: 'threads',
      label: 'Threads',
      labelEn: 'Threads',
      handle: '@yannlecun',
      url: 'https://www.threads.net/@yannlecun',
    },
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/yann-lecun/',
    },
  ],
  'Geoffrey Hinton': [xLink('@geoffreyhinton')],
  'Yoshua Bengio': [
    xLink('@Yoshua_Bengio'),
    {
      platform: 'blog',
      label: '学术博客',
      labelEn: 'Blog',
      url: 'https://yoshuabengio.org/',
    },
  ],
  'Ilya Sutskever': [xLink('@ilyasut')],
  'Andrej Karpathy': [
    xLink('@karpathy'),
    {
      platform: 'youtube',
      label: 'YouTube',
      labelEn: 'YouTube',
      handle: '@AndrejKarpathy',
      url: 'https://www.youtube.com/@AndrejKarpathy',
    },
    {
      platform: 'blog',
      label: '个人主页',
      labelEn: 'Website',
      url: 'https://karpathy.ai/',
    },
  ],
  'Satya Nadella': [
    xLink('@satyanadella'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/satyanadella/',
    },
  ],
  'Mark Zuckerberg': [
    {
      platform: 'threads',
      label: 'Threads',
      labelEn: 'Threads',
      handle: '@zuck',
      url: 'https://www.threads.net/@zuck',
    },
    xLink('@finkd'),
  ],
  'Sundar Pichai': [
    xLink('@sundarpichai'),
    {
      platform: 'blog',
      label: 'Google 博客',
      labelEn: 'Google Blog',
      url: 'https://blog.google/',
    },
  ],
  'Tim Cook': [
    xLink('@tim_cook'),
    {
      platform: 'weibo',
      label: '微博',
      labelEn: 'Weibo',
      url: 'https://weibo.com/timcook',
    },
  ],
  'Andy Jassy': [
    xLink('@ajassy'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/andy-jassy-8b1615/',
    },
  ],
  'Lisa Su': [xLink('@LisaSu')],
  'Jensen Huang': [
    xLink('@nvidia'),
    {
      platform: 'blog',
      label: 'NVIDIA 博客',
      labelEn: 'NVIDIA Blog',
      url: 'https://blogs.nvidia.com/blog/author/jen-hsun-huang/',
    },
  ],
  'John Ternus': [
    {
      platform: 'blog',
      label: 'Apple 新闻中心',
      labelEn: 'Apple Newsroom',
      url: 'https://www.apple.com/newsroom/',
    },
  ],
  'Brett Adcock': [
    xLink('@adcock_brett'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/brettadcock/',
    },
  ],
  'Bill Gates': [
    xLink('@BillGates'),
    {
      platform: 'blog',
      label: 'GatesNotes',
      labelEn: 'GatesNotes',
      url: 'https://www.gatesnotes.com/',
    },
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/williamhgates/',
    },
  ],
  'Donald Trump': [
    {
      platform: 'truthsocial',
      label: 'Truth Social',
      labelEn: 'Truth Social',
      handle: '@realDonaldTrump',
      url: 'https://truthsocial.com/@realDonaldTrump',
    },
    xLink('@realDonaldTrump'),
  ],
  'Ray Dalio': [
    xLink('@RayDalio'),
    {
      platform: 'substack',
      label: 'Substack',
      labelEn: 'Substack',
      url: 'https://raydalio.substack.com/',
    },
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/raydalio/',
    },
  ],
  'Christine Lagarde': [
    xLink('@Lagarde'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/christinelagarde/',
    },
  ],
  'Fatih Birol': [
    xLink('@fbirol'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/fatih-birol/',
    },
  ],
  'Mary Barra': [
    xLink('@mtbarra'),
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      labelEn: 'LinkedIn',
      url: 'https://www.linkedin.com/in/mary-barra/',
    },
  ],
  'Masayoshi Son': [xLink('@masason')],
  'Lei Jun': [
    xLink('@leijun'),
    {
      platform: 'weibo',
      label: '微博',
      labelEn: 'Weibo',
      handle: '@雷军',
      url: 'https://weibo.com/leijun',
    },
  ],
  'Patrick Pouyanné': [xLink('@PPouyanne')],
  'Amin Nasser': [xLink('@aramco')],
  'Liang Wenfeng': [xLink('@deepseek_ai')],
  'Wang Xingxing': [xLink('@UnitreeRobotics')],
  'Howard Marks': [
    {
      platform: 'blog',
      label: '橡树备忘录',
      labelEn: 'Oaktree Memos',
      url: 'https://www.oaktreecapital.com/insights/memos',
    },
  ],
  'Warren Buffett': [
    {
      platform: 'blog',
      label: '致股东信',
      labelEn: 'Shareholder Letters',
      url: 'https://www.berkshirehathaway.com/letters/letters.html',
    },
  ],
  'Larry Fink': [
    {
      platform: 'blog',
      label: '致股东信',
      labelEn: 'Annual Letter',
      url: 'https://www.blackrock.com/corporate/investor-relations/larry-fink-annual-chairmans-letter',
    },
  ],
  'Jamie Dimon': [
    {
      platform: 'blog',
      label: '致股东信',
      labelEn: 'Annual Letter',
      url: 'https://www.jpmorganchase.com/ir/annual-report',
    },
  ],
  'Kaiming He': [
    {
      platform: 'blog',
      label: 'MIT 主页',
      labelEn: 'MIT Page',
      url: 'https://people.csail.mit.edu/kaiming/',
    },
  ],
  'Richard Sutton': [
    {
      platform: 'blog',
      label: '个人主页',
      labelEn: 'Homepage',
      url: 'http://incompleteideas.net/',
    },
  ],
  'Vitalik Buterin': [
    xLink('@VitalikButerin'),
    {
      platform: 'blog',
      label: '个人博客',
      labelEn: 'Blog',
      url: 'https://vitalik.eth.limo/',
    },
  ],
  'Tobi Lütke': [
    xLink('@tobi'),
    {
      platform: 'blog',
      label: 'Shopify 新闻',
      labelEn: 'Shopify News',
      url: 'https://www.shopify.com/news',
    },
  ],
  'Scott Wu': [
    xLink('@scottwu46'),
    {
      platform: 'blog',
      label: 'Cognition 博客',
      labelEn: 'Cognition Blog',
      url: 'https://cognition.com/blog',
    },
  ],
  'Cathie Wood': [
    xLink('@CathieDWood'),
    {
      platform: 'blog',
      label: 'ARK Big Ideas',
      labelEn: 'ARK Big Ideas',
      url: 'https://www.ark-invest.com/big-ideas-2026',
    },
  ],
  'Hock Tan': [
    {
      platform: 'blog',
      label: 'Broadcom IR',
      labelEn: 'Broadcom IR',
      url: 'https://investors.broadcom.com/',
    },
  ],
  'Lip-Bu Tan': [
    {
      platform: 'blog',
      label: 'Intel IR',
      labelEn: 'Intel IR',
      url: 'https://www.intc.com/',
    },
  ],
  'He Xiaopeng': [
    {
      platform: 'weibo',
      label: '微博',
      labelEn: 'Weibo',
      handle: '@XP-何小鹏',
      url: 'https://weibo.com/u/1700648435',
    },
    {
      platform: 'blog',
      label: '小鹏汽车官网',
      labelEn: 'XPeng News',
      url: 'https://www.xpeng.com/news',
    },
  ],
  'Li Xiang': [
    {
      platform: 'weibo',
      label: '微博',
      labelEn: 'Weibo',
      handle: '@李想',
      url: 'https://weibo.com/lixiang',
    },
    {
      platform: 'blog',
      label: '理想汽车 IR',
      labelEn: 'Li Auto IR',
      url: 'https://ir.lixiang.com/',
    },
  ],
  'Yu Chengdong': [
    {
      platform: 'weibo',
      label: '微博',
      labelEn: 'Weibo',
      handle: '@余承东',
      url: 'https://weibo.com/yuchengdong',
    },
    {
      platform: 'blog',
      label: '华为新闻',
      labelEn: 'Huawei News',
      url: 'https://www.huawei.com/en/news',
    },
  ],
  'TM Roh': [
    {
      platform: 'blog',
      label: 'Samsung Newsroom',
      labelEn: 'Samsung Newsroom',
      url: 'https://news.samsung.com/global/',
    },
  ],
  'Jared Isaacman': [
    xLink('@rookisaacman'),
    {
      platform: 'blog',
      label: 'NASA 官网',
      labelEn: 'NASA',
      url: 'https://www.nasa.gov/',
    },
  ],
  'Kristalina Georgieva': [
    xLink('@KGeorgieva'),
    {
      platform: 'blog',
      label: 'IMF 博客',
      labelEn: 'IMF Blog',
      url: 'https://www.imf.org/en/Blogs',
    },
  ],
  'Mike Wilson': [
    {
      platform: 'blog',
      label: 'Morgan Stanley',
      labelEn: 'Morgan Stanley',
      url: 'https://www.morganstanley.com/insights',
    },
  ],
  'Savita Subramanian': [
    {
      platform: 'blog',
      label: 'BofA Insights',
      labelEn: 'BofA Insights',
      url: 'https://newsroom.bankofamerica.com/',
    },
  ],
  'Kevin Warsh': [
    {
      platform: 'blog',
      label: '美联储讲话',
      labelEn: 'Fed Speeches',
      url: 'https://www.federalreserve.gov/newsevents/speeches-testimony.htm',
    },
  ],
  'Ed Yardeni': [
    xLink('@yardeni'),
    {
      platform: 'blog',
      label: 'Yardeni QuickTakes',
      labelEn: 'Yardeni QuickTakes',
      url: 'https://www.yardeniquicktakes.com/',
    },
  ],
  'Ben Snider': [
    {
      platform: 'blog',
      label: 'Goldman Insights',
      labelEn: 'Goldman Insights',
      url: 'https://www.goldmansachs.com/insights',
    },
  ],
  'Dubravko Lakos-Bujas': [
    {
      platform: 'blog',
      label: 'J.P. Morgan',
      labelEn: 'J.P. Morgan',
      url: 'https://www.jpmorgan.com/insights',
    },
  ],
  'Christophe Fouquet': [
    {
      platform: 'blog',
      label: 'ASML 新闻',
      labelEn: 'ASML News',
      url: 'https://www.asml.com/en/news',
    },
  ],
  'C.C. Wei': [
    {
      platform: 'blog',
      label: '台积电新闻',
      labelEn: 'TSMC News',
      url: 'https://pr.tsmc.com/english',
    },
  ],
  'Larry Ellison': [
    {
      platform: 'blog',
      label: 'Oracle 新闻',
      labelEn: 'Oracle News',
      url: 'https://www.oracle.com/news/',
    },
  ],
  'Sanjay Mehrotra': [
    {
      platform: 'blog',
      label: 'Micron 新闻',
      labelEn: 'Micron News',
      url: 'https://investors.micron.com/',
    },
  ],
  'David Ricks': [
    {
      platform: 'blog',
      label: 'Eli Lilly 新闻',
      labelEn: 'Eli Lilly News',
      url: 'https://investor.lilly.com/',
    },
  ],
  'Tekedra Mawakana': [
    {
      platform: 'blog',
      label: 'Waymo 博客',
      labelEn: 'Waymo Blog',
      url: 'https://waymo.com/blog/',
    },
  ],
  'Tobias Meyer': [
    {
      platform: 'blog',
      label: 'DHL 新闻中心',
      labelEn: 'DHL Press',
      url: 'https://group.dhl.com/en/media-relations/press-releases.html',
    },
  ],
  'Marc Raibert': [
    {
      platform: 'blog',
      label: 'RAI Institute',
      labelEn: 'RAI Institute',
      url: 'https://rai-inst.com/',
    },
  ],
  'Pony Ma': [
    {
      platform: 'blog',
      label: '腾讯官方新闻',
      labelEn: 'Tencent News',
      url: 'https://www.tencent.com/en-us/media.html',
    },
  ],
  'Robin Li': [
    {
      platform: 'blog',
      label: '百度官网',
      labelEn: 'Baidu IR',
      url: 'https://ir.baidu.com/',
    },
  ],
  'Wang Chuanfu': [
    {
      platform: 'blog',
      label: '比亚迪新闻',
      labelEn: 'BYD News',
      url: 'https://www.bydglobal.com/en/news.html',
    },
  ],
  'Ren Zhengfei': [
    {
      platform: 'blog',
      label: '华为心声社区/新闻',
      labelEn: 'Huawei News',
      url: 'https://www.huawei.com/en/news',
    },
  ],
  'Duan Yongping': [
    {
      platform: 'blog',
      label: '雪球访谈专栏',
      labelEn: 'Xueqiu Profile',
      url: 'https://xueqiu.com/',
    },
  ],
  'Marc Andreessen': [
    xLink('@pmarca'),
    {
      platform: 'blog',
      label: 'a16z 专栏',
      labelEn: 'a16z Essays',
      url: 'https://a16z.com/author/marc-andreessen/',
    },
  ],
  'Alex Karp': [
    {
      platform: 'blog',
      label: 'Palantir 股东信',
      labelEn: 'Palantir Letters',
      url: 'https://www.palantir.com/q2-2026-letter/en/',
    },
  ],
  'Michael Saylor': [
    xLink('@saylor'),
    {
      platform: 'blog',
      label: 'Strategy 官网',
      labelEn: 'Strategy',
      url: 'https://www.strategy.com/',
    },
  ],
  'Stanley Druckenmiller': [
    {
      platform: 'blog',
      label: 'Duquesne 公开洞察',
      labelEn: 'Macro Insights',
      url: 'https://www.bloomberg.com/search?query=Stanley%20Druckenmiller',
    },
  ],
  'Brian Armstrong': [
    xLink('@brian_armstrong'),
    {
      platform: 'blog',
      label: 'Coinbase 博客',
      labelEn: 'Coinbase Blog',
      url: 'https://www.coinbase.com/blog',
    },
  ],
  'Peter Thiel': [
    {
      platform: 'blog',
      label: 'Founders Fund',
      labelEn: 'Founders Fund',
      url: 'https://foundersfund.com/',
    },
  ],
  'Jeff Bezos': [
    xLink('@JeffBezos'),
    {
      platform: 'blog',
      label: 'Blue Origin',
      labelEn: 'Blue Origin',
      url: 'https://www.blueorigin.com/news',
    },
  ],
  'Jennifer Doudna': [
    xLink('@doudna_lab'),
    {
      platform: 'blog',
      label: 'IGI 基因组研究所',
      labelEn: 'Innovative Genomics Institute',
      url: 'https://innovativegenomics.org/news/',
    },
  ],
  'Larry Culp': [
    {
      platform: 'blog',
      label: 'GE Aerospace 新闻',
      labelEn: 'GE Aerospace News',
      url: 'https://www.geaerospace.com/news',
    },
  ],
  'Albert Bourla': [
    xLink('@AlbertBourla'),
    {
      platform: 'blog',
      label: 'Pfizer 新闻中心',
      labelEn: 'Pfizer News',
      url: 'https://www.pfizer.com/news',
    },
  ],
  'Joe Dominguez': [
    {
      platform: 'blog',
      label: 'Constellation 新闻',
      labelEn: 'Constellation News',
      url: 'https://www.constellationenergy.com/newsroom.html',
    },
  ],
  'Roland Busch': [
    xLink('@BuschRo'),
    {
      platform: 'blog',
      label: 'Siemens 新闻中心',
      labelEn: 'Siemens Press',
      url: 'https://press.siemens.com/global/en',
    },
  ],
  'Li Lu': [
    {
      platform: 'blog',
      label: 'Himalaya Capital',
      labelEn: 'Himalaya Capital',
      url: 'https://www.himcap.com/',
    },
  ],
  'Yang Zhilin': [
    {
      platform: 'blog',
      label: '月之暗面 / Kimi',
      labelEn: 'Moonshot AI',
      url: 'https://www.moonshot.cn/',
    },
  ],
  'Ken Griffin': [
    {
      platform: 'blog',
      label: 'Citadel 新闻与洞察',
      labelEn: 'Citadel News',
      url: 'https://www.citadel.com/news-and-insights/',
    },
  ],
  'Bill Ackman': [
    xLink('@BillAckman'),
    {
      platform: 'blog',
      label: 'Pershing Square',
      labelEn: 'Pershing Square',
      url: 'https://pershingsquareholdings.com/',
    },
  ],
  'Palmer Luckey': [
    xLink('@PalmerLuckey'),
    {
      platform: 'blog',
      label: 'Anduril 新闻中心',
      labelEn: 'Anduril Newsroom',
      url: 'https://www.anduril.com/newsroom/',
    },
  ],
  'Aravind Srinivas': [
    xLink('@AravSrinivas'),
    {
      platform: 'blog',
      label: 'Perplexity 博客',
      labelEn: 'Perplexity Hub',
      url: 'https://www.perplexity.ai/hub',
    },
  ],
  'Alexandr Wang': [
    xLink('@alexandr_wang'),
    {
      platform: 'blog',
      label: 'Scale AI 博客',
      labelEn: 'Scale AI Blog',
      url: 'https://scale.com/blog',
    },
  ],
};

/**
 * Returns verified clickable social media / official channel links for a leader.
 * Combines curated multi-platform profiles with any database xHandle so newly added
 * leaders automatically get clickable X jump links too.
 */
export function getLeaderSocialLinks(leader: {
  name: string;
  xHandle?: string | null;
}): LeaderSocialLink[] {
  const curated = CURATED_LEADER_SOCIALS[leader.name] ?? [];
  const links = [...curated];

  if (leader.xHandle && cleanHandle(leader.xHandle)) {
    const hasX = links.some((item) => item.platform === 'x');
    if (!hasX) {
      links.unshift(xLink(leader.xHandle));
    }
  }

  return links;
}
