import type { TopicCandidate, TopicSourceKind } from '../types/topicWatch.ts';
import { agentReachConfigured } from './agentReachBridge.ts';
import { diverseTopicCandidates, discoverTopicCandidates, searchTopicPublicSources, type TopicSearchInput } from './topicWatchDiscovery.ts';
import { discoverConnectedTopicCandidates, discoverFeedTopicCandidates } from './topicWatchConnectors.ts';
import { isSearchOrMarketPage, isXPostUrl, publicCrawlCitationUrl } from './sourceEvidence.ts';
import { officialTopicPublisherNames } from './topicWatchSources.ts';

type TopicDiscovery = { searched: boolean; candidates: TopicCandidate[] };
type CompletedTopicDiscovery = { searched: true; candidates: TopicCandidate[] };

function aiCandidateAllowed(candidate: TopicCandidate, kind: TopicSourceKind) {
  const url = publicCrawlCitationUrl(candidate.url);
  if (!url || isSearchOrMarketPage(url)) return false;
  if (kind === 'official') return officialTopicPublisherNames(url).length > 0 ||
    (url.hostname === 'vertexaisearch.cloud.google.com' && url.pathname.startsWith('/grounding-api-redirect/'));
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

function feedCandidateAllowed(candidate: TopicCandidate, kind: TopicSourceKind) {
  const url = publicCrawlCitationUrl(candidate.url);
  if (!url || isSearchOrMarketPage(url)) return false;
  return kind === 'official' ? officialTopicPublisherNames(url).length > 0 : true;
}

/**
 * Core publisher discovery, reviewed publisher feeds, and source-specific public
 * APIs run independently. A provider's text search must never be treated as
 * proof that a forum post, X status, or transcript was read. Its candidates
 * still pass the same strict source reader as candidates from a connector.
 */
export async function discoverTopicCandidatesFromAllSources(
  input: TopicSearchInput,
  dependencies: {
    connected?: (input: TopicSearchInput) => Promise<TopicDiscovery>;
    ai?: (input: TopicSearchInput) => Promise<CompletedTopicDiscovery>;
    feeds?: (input: TopicSearchInput) => Promise<TopicDiscovery>;
  } = {},
): Promise<CompletedTopicDiscovery> {
  const aiSearch = dependencies.ai ?? (value => discoverTopicCandidates(value, searchTopicPublicSources));
  const searchWeb = async () => (await aiSearch(input)).candidates.filter(candidate => aiCandidateAllowed(candidate, input.kind));
  if (input.kind === 'official' || input.kind === 'media') {
    // Publisher feeds are a deterministic fallback for when a model's live
    // search returns nothing usable; each candidate is still re-read.
    const readFeeds = dependencies.feeds ?? (value => discoverFeedTopicCandidates(value));
    const [web, feeds] = await Promise.allSettled([searchWeb(), readFeeds(input)]);
    const webCandidates = web.status === 'fulfilled' ? web.value : [];
    const feedCandidates = feeds.status === 'fulfilled'
      ? feeds.value.candidates.filter(candidate => feedCandidateAllowed(candidate, input.kind)) : [];
    if (web.status === 'rejected' && feeds.status === 'rejected') throw web.reason;
    return { searched: true, candidates: diverseTopicCandidates([...webCandidates, ...feedCandidates]) };
  }
  // Use the dedicated APIs first. For social discovery, one noisy forum must
  // not crowd out the other supported platforms; supplement only when thin.
  const connected = dependencies.connected ?? discoverConnectedTopicCandidates;
  const connectedResult = await connected(input).catch(() => ({ searched: false, candidates: [] as TopicCandidate[] }));
  const direct = connectedResult.searched ? diverseTopicCandidates(connectedResult.candidates) : [];
  const hosts = new Set(direct.map(candidate => new URL(candidate.url).hostname));
  if (direct.length && (input.kind !== 'social' || hosts.size >= 2)) return { searched: true, candidates: direct };
  try {
    return { searched: true, candidates: diverseTopicCandidates([...direct, ...await searchWeb()]) };
  } catch (error) {
    if (!connectedResult.searched) throw error;
    return { searched: true, candidates: direct };
  }
}
