import type { TopicCandidate, TopicSourceKind } from '../types/topicWatch.ts';
import { agentReachConfigured } from './agentReachBridge.ts';
import { diverseTopicCandidates, discoverTopicCandidates, searchTopicPublicSources, type TopicSearchInput } from './topicWatchDiscovery.ts';
import { discoverConnectedTopicCandidates } from './topicWatchConnectors.ts';
import { isXPostUrl, publicCrawlCitationUrl } from './sourceEvidence.ts';

type TopicDiscovery = { searched: boolean; candidates: TopicCandidate[] };
type CompletedTopicDiscovery = { searched: true; candidates: TopicCandidate[] };

function aiCandidateAllowed(candidate: TopicCandidate, kind: TopicSourceKind) {
  const url = publicCrawlCitationUrl(candidate.url);
  if (!url) return false;
  if (kind === 'x') return isXPostUrl(url.href);
  if (kind === 'transcript') {
    return url.hostname.toLowerCase() === 'podcasts.apple.com' && /\/id\d+(?:\/|$)/u.test(url.pathname)
      && /^\d{1,20}$/u.test(url.searchParams.get('i') ?? '');
  }
  if (kind === 'social') {
    const host = url.hostname.toLowerCase();
    const agentReachLink = agentReachConfigured() && (
      ((host === 'github.com' || host === 'www.github.com') && /^\/[\w.-]+\/[\w.-]+\/(?:issues|pull)\/\d{1,20}\/?$/u.test(url.pathname))
      || ((host === 'v2ex.com' || host === 'www.v2ex.com') && /^\/t\/\d{1,20}\/?$/u.test(url.pathname)));
    return (host === 'news.ycombinator.com' && url.pathname === '/item' && /^\d{1,20}$/u.test(url.searchParams.get('id') ?? ''))
      || (host === 'lemmy.world' && /^\/(?:comment|post)\/\d+\/?$/u.test(url.pathname))
      || agentReachLink;
  }
  return true;
}

/**
 * Core publisher discovery and source-specific public APIs run independently.
 * A provider's text search must never be treated as proof that a forum post,
 * X status, or transcript was read. Its candidates still pass the same strict
 * source reader as candidates returned by a dedicated connector.
 */
export async function discoverTopicCandidatesFromAllSources(
  input: TopicSearchInput,
  dependencies: { connected?: (input: TopicSearchInput) => Promise<TopicDiscovery>; ai?: (input: TopicSearchInput) => Promise<CompletedTopicDiscovery> } = {},
): Promise<CompletedTopicDiscovery> {
  const aiSearch = dependencies.ai ?? (value => discoverTopicCandidates(value, searchTopicPublicSources));
  if (input.kind === 'official' || input.kind === 'media') return aiSearch(input);
  // Source APIs are the primary index. A normal zero-result is still a valid
  // search result, but web search may discover a supported exact public link
  // that the source API has not indexed. Any such link still has to pass the
  // source-specific reader and the full original-text verification below.
  const connected = dependencies.connected ?? discoverConnectedTopicCandidates;
  const connectedResult = await connected(input).catch(() => ({ searched: false, candidates: [] as TopicCandidate[] }));
  if (connectedResult.searched && connectedResult.candidates.length) {
    return { searched: true, candidates: diverseTopicCandidates(connectedResult.candidates) };
  }
  const ai = await aiSearch(input);
  return { searched: true, candidates: diverseTopicCandidates(ai.candidates.filter(candidate => aiCandidateAllowed(candidate, input.kind))) };
}
