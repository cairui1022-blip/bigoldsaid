export const LEADER_SEARCH_ALIASES: Record<string, readonly string[]> = {
  'Cathie Wood': ['木头姐', '方舟', 'ark'],
  'Vitalik Buterin': ['v神', '以太坊', 'eth'],
  'Jensen Huang': ['老黄', '黄教主', '皮衣黄', '英伟达', 'nvda'],
  'Lisa Su': ['苏妈', '苏姿丰', 'amd'],
  'Elon Musk': ['马斯克', '老马', '特斯拉', 'spacex', 'xai'],
  'Sam Altman': ['奥特曼', '山姆', 'openai', 'chatgpt'],
  'Mark Zuckerberg': ['小扎', '扎克伯格', 'meta'],
  'Satya Nadella': ['纳德拉', '微软'],
  'Sundar Pichai': ['皮查伊', '劈柴', '谷歌'],
  'Demis Hassabis': ['哈萨比斯', 'deepmind'],
  'Dario Amodei': ['阿莫代', '阿莫迪', 'anthropic', 'claude'],
  'Yann LeCun': ['杨立昆', '勒昆', '世界模型'],
  'Geoffrey Hinton': ['辛顿', 'ai教父'],
  'Yoshua Bengio': ['本吉奥', 'lawzero'],
  'Ilya Sutskever': ['苏茨克维', '伊利亚', 'ssi'],
  'Fei-Fei Li': ['李飞飞', '空间智能', 'world labs'],
  'Andrej Karpathy': ['卡帕西', 'vibe coding'],
  'Tim Cook': ['库克', '苹果'],
  'John Ternus': ['特努斯', '苹果硬件'],
  'Jeff Bezos': ['贝索斯', '亚马逊', '蓝色起源'],
  'Andy Jassy': ['贾西', 'aws'],
  'Bill Gates': ['比尔盖茨', '盖茨', 'gatesnotes'],
  'Larry Ellison': ['埃里森', '甲骨文', 'oracle'],
  'Sergey Brin': ['布林', '谢尔盖'],
  'Hock Tan': ['陈福阳', '博通', 'broadcom'],
  'Lip-Bu Tan': ['陈立武', '英特尔', 'intel'],
  'C.C. Wei': ['魏哲家', '台积电', 'tsmc'],
  'Christophe Fouquet': ['傅恪礼', '阿斯麦', 'asml'],
  'Sanjay Mehrotra': ['梅赫罗特拉', '美光', 'micron'],
  'TM Roh': ['卢泰文', '三星', 'galaxy ai'],
  'Tobi Lütke': ['托比', 'shopify'],
  'Scott Wu': ['吴斯科特', 'devin', 'cognition'],
  'Jared Isaacman': ['艾萨克曼', 'nasa', '北极星'],
  'Warren Buffett': ['巴菲特', '股神', '伯克希尔'],
  'Ray Dalio': ['达利欧', '桥水'],
  'Howard Marks': ['霍华德马克斯', '橡树资本', '备忘录'],
  'Jamie Dimon': ['戴蒙', '摩根大通'],
  'Larry Fink': ['芬克', '贝莱德', 'blackrock'],
  'Ed Yardeni': ['亚德尼', '咆哮的2020年代'],
  'Mike Wilson': ['迈克威尔逊', '大摩', '摩根士丹利'],
  'Ben Snider': ['斯奈德', '高盛'],
  'Dubravko Lakos-Bujas': ['拉科斯', '小摩', '摩根大通'],
  'Savita Subramanian': ['萨维塔', '美银', 'bofa'],
  'Jerome Powell': ['鲍威尔', '美联储'],
  'Kevin Warsh': ['沃什', '凯文沃什', '美联储'],
  'Christine Lagarde': ['拉加德', '欧央行', 'ecb'],
  'Kristalina Georgieva': ['格奥尔基耶娃', 'imf'],
  'Pan Gongsheng': ['潘功胜', '央行'],
  'Donald Trump': ['特朗普', '川普', '懂王'],
  'Fatih Birol': ['比罗尔', 'iea', '国际能源署'],
  'Amin Nasser': ['纳赛尔', '沙特阿美'],
  'Patrick Pouyanné': ['潘彦磊', '道达尔'],
  'Scott Strazik': ['斯特拉齐克', 'ge vernova'],
  'Olivier Blum': ['施耐德'],
  'Mary Barra': ['玛丽博拉', '通用汽车', 'gm'],
  'Tekedra Mawakana': ['waymo'],
  'Tobias Meyer': ['dhl'],
  'David Ricks': ['戴文睿', '礼来', 'glp-1'],
  'Masayoshi Son': ['孙正义', '软银', 'softbank', 'asi'],
  'Marc Raibert': ['雷伯特', '波士顿动力', 'rai'],
  'Brett Adcock': ['阿德科克', 'figure'],
  'Ren Zhengfei': ['任正非', '华为'],
  'Yu Chengdong': ['余承东', '余大嘴', '鸿蒙智行'],
  'Lei Jun': ['雷军', '小米'],
  'Pony Ma': ['马化腾', '小马哥', '腾讯'],
  'Jack Ma': ['马云', '阿里'],
  'Eddie Wu': ['吴泳铭', '吴妈', '阿里云'],
  'Robin Li': ['李彦宏', '百度', '萝卜快跑'],
  'Wang Xing': ['王兴', '美团'],
  'Zhang Yiming': ['张一鸣', '字节', '豆包'],
  'Liang Wenfeng': ['梁文锋', 'deepseek', '深度求索'],
  'Wang Chuanfu': ['王传福', '比亚迪', 'byd'],
  'Robin Zeng': ['曾毓群', '宁德时代', 'catl'],
  'He Xiaopeng': ['何小鹏', '小鹏'],
  'Li Xiang': ['李想', '理想汽车'],
  'Wang Xingxing': ['王兴兴', '宇树', 'unitree'],
  'Zhou Jian': ['周剑', '优必选', 'walker'],
  'Kaiming He': ['何恺明', 'mit', 'resnet'],
  'Richard Sutton': ['萨顿', '强化学习'],
  'Changpeng Zhao': ['赵长鹏', 'cz', '币安', 'binance', 'yzi'],
  'Justin Sun': ['孙宇晨', '孙哥', '波场', 'tron', 'htx'],
  'Larry Page': ['拉里佩奇', '佩奇', '谷歌联合创始人'],
};

/**
 * Resolve popular Chinese/English nicknames to canonical leader names for search expansion.
 */
export function resolveLeaderAliasTargets(rawQuery: string): string[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const matched = new Set<string>();
  for (const [leaderName, aliases] of Object.entries(LEADER_SEARCH_ALIASES)) {
    if (
      leaderName.toLowerCase().includes(q) ||
      aliases.some((alias) => alias.includes(q) || q.includes(alias))
    ) {
      matched.add(leaderName.toLowerCase());
    }
  }
  return Array.from(matched);
}

/**
 * Extract canonical leader names mentioned via full name or nickname inside a longer natural-language question.
 */
export function extractMentionedLeaderNames(sentence: string): Set<string> {
  const normalized = sentence.trim().toLowerCase().replace(/[\s·・\-]+/g, '');
  const matched = new Set<string>();
  if (!normalized) return matched;
  for (const [leaderName, aliases] of Object.entries(LEADER_SEARCH_ALIASES)) {
    const compactName = leaderName.toLowerCase().replace(/[\s·・\-]+/g, '');
    if (
      (compactName.length >= 3 && normalized.includes(compactName)) ||
      aliases.some((alias) => {
        const compactAlias = alias.toLowerCase().replace(/[\s·・\-]+/g, '');
        return compactAlias.length >= 2 && normalized.includes(compactAlias);
      })
    ) {
      matched.add(leaderName.toLowerCase());
    }
  }
  return matched;
}

/**
 * Unified client-side matcher for leader pickers across Chat, Roundtable, Watchlist, and Notebook Tracking.
 */
export function matchesLeaderQuery(
  leader: { name: string; nameCn?: string | null; company?: string | null; title?: string | null; skillConfig?: { skillName?: string | null } },
  rawQuery: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (
    leader.name.toLowerCase().includes(q) ||
    (leader.nameCn ?? '').toLowerCase().includes(q) ||
    (leader.company ?? '').toLowerCase().includes(q) ||
    (leader.title ?? '').toLowerCase().includes(q) ||
    (leader.skillConfig?.skillName ?? '').toLowerCase().includes(q)
  ) {
    return true;
  }
  const aliases = LEADER_SEARCH_ALIASES[leader.name];
  if (aliases?.some((alias) => alias.includes(q) || q.includes(alias))) {
    return true;
  }
  return false;
}
