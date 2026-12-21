import type { TopicCoverageStatus, TopicFailureReason, TopicHighlightKind, TopicSourceKind, TopicSyncSummary } from '../types/topicWatch.ts';

export const topicSourceLabel: Record<TopicSourceKind, string> = {
  official: '官网与机构', media: '新闻与媒体专访', transcript: '播客 / 视频逐字稿', x: 'X 原帖', social: '公开社媒与论坛',
};
export const topicCoverageLabel: Record<TopicCoverageStatus, string> = {
  pending: '待检索', searched: '已检索', search_failed: '检索失败', unavailable: '未接入', read_limited: '原文读取或核验受限', deferred: '已延后',
};
export const topicSyncLabel: Record<TopicSyncSummary['state'], string> = {
  waiting_first: '等待首采', waiting_daily: '等待日更', running: '处理中', verifying: '核验原文中', completed: '已完成', partial: '部分完成', failed: '失败', paused: '暂停', cancelled: '已中断', not_run: '该日未运行',
};
export const topicFailureLabel: Partial<Record<TopicFailureReason, string>> = {
  search_failed: '未能完成联网检索', budget: '本日话题采集额度已用完，将继续排队',
  people_active: '人物采集正在运行，话题任务稍后执行', deadline: '本轮处理时间达到上限',
  source_unreadable: '原文不可读取', wrong_source_kind: '信源类型不符', invalid_link: '无有效原文链接',
  quote_unverified: '原话未核实', speaker_unverified: '发言人未核实', date_unverified: '发布日期未核实',
  outside_window: '不在本轮采集日期内', relevance_unavailable: '相关性分析暂不可用',
  excluded: '命中排除条件', not_relevant: '与关注话题无关',
  timeout: '原文读取超时', dns: '无法解析信源域名', network: '信源连接失败', access_denied: '原文访问受限',
  rate_limited: '信源限流', not_found: '原文不存在', unsupported_format: '暂不支持此原文格式', too_large: '原文超过大小限制',
  empty_content: '未获取到原文内容', http_error: '信源响应异常', redirect: '原文跳转受限', unknown: '其他读取异常',
};
export const topicHighlightLabel: Record<TopicHighlightKind, string> = {
  judgment: '主要判断', change: '新变化', support: '支持理由', disagreement: '分歧线索', unknown: '未确定问题',
};

const beijingClock = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export const topicTime = (value: string) => beijingClock.format(new Date(value));
