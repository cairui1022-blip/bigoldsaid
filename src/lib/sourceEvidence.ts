export function publicEvidenceUrl(value: string | null | undefined): URL | null {
  if (!value || !/^https?:\/\//i.test(value.trim())) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

// Manual source URLs can be read by the server, so restrict them to standard web hostnames.
export function manualPublicSourceUrl(value: string | null | undefined): URL | null {
  const url = publicEvidenceUrl(value);
  if (!url || url.port) return null;
  const host = url.hostname.replace(/\.$/, '');
  return host.includes('.') && !/^(?:\[|[\d.]+$)|\.(localhost|local|internal|test|invalid|example)$/i.test(host)
    ? url : null;
}

// Cite the same public link that the crawler verifies. Keep common resource identifiers, not
// arbitrary query parameters or fragments that may carry access credentials.
export function publicCrawlCitationUrl(value: string | null | undefined): URL | null {
  const url = manualPublicSourceUrl(value);
  if (!url) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const isYouTube = ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host);
  for (const [key, identifier] of [...url.searchParams]) {
    const videoId = isYouTube && key === 'v' && /^[\w-]{11}$/.test(identifier);
    const publicId = /^(id|p|article_?id|story_?id|post_?id|item_?id)$/i.test(key) && /^(\d{1,20}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(identifier);
    if (!videoId && !publicId) url.searchParams.delete(key);
  }
  url.hash = '';
  return url;
}

export function sourceKey(value: string) {
  const url = publicEvidenceUrl(value);
  if (!url) return value;
  const host = url.hostname.replace(/^www\./, '');
  const videoId = host === 'youtu.be' ? url.pathname.split('/')[1]
    : ['youtube.com', 'm.youtube.com'].includes(host)
      ? url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1]
      : null;
  if (videoId) return `youtube:${videoId}`;
  const biliId = ['bilibili.com', 'm.bilibili.com'].includes(host)
    ? url.pathname.match(/^\/video\/((?:BV|av)[\w]+)\/?$/i)?.[1] : null;
  if (biliId) return `bilibili:${biliId}:${url.searchParams.get('p') ?? '1'}`;

  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return `${host}${url.port ? `:${url.port}` : ''}${url.pathname.replace(/\/+$/, '')}${url.search}`;
}
