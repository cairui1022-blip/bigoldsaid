import React from 'react';
import { ArrowUpRight, BookOpen, Globe, MessageCircle, PlaySquare } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  getLeaderSocialLinks,
  type LeaderSocialLink,
  type SocialPlatform,
} from '../lib/leaderSocials.ts';

interface LeaderSocialLinksProps {
  leader: {
    name: string;
    xHandle?: string | null;
  };
  variant?: 'compact' | 'full';
  maxItems?: number;
  className?: string;
}

function PlatformIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'x':
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="w-3 h-3 fill-current shrink-0"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return <PlaySquare className="w-3 h-3 shrink-0" aria-hidden="true" />;
    case 'substack':
    case 'blog':
      return <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />;
    case 'weibo':
    case 'threads':
    case 'truthsocial':
    case 'binance_square':
      return <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />;
    default:
      return <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />;
  }
}

function platformAccentClass(platform: SocialPlatform): string {
  switch (platform) {
    case 'x':
      return 'hover:border-slate-400 dark:hover:border-slate-500 hover:text-slate-950 dark:hover:text-white';
    case 'binance_square':
      return 'hover:border-amber-500/70 hover:text-amber-700 dark:hover:text-amber-300';
    case 'weibo':
      return 'hover:border-rose-400/70 hover:text-rose-700 dark:hover:text-rose-300';
    case 'youtube':
      return 'hover:border-red-400/70 hover:text-red-700 dark:hover:text-red-300';
    case 'linkedin':
      return 'hover:border-sky-500/70 hover:text-sky-700 dark:hover:text-sky-300';
    case 'substack':
      return 'hover:border-orange-400/70 hover:text-orange-700 dark:hover:text-orange-300';
    default:
      return 'hover:border-blue-500/70 hover:text-blue-700 dark:hover:text-blue-300';
  }
}

function renderLinkLabel(link: LeaderSocialLink, lang: 'zh' | 'en', variant: 'compact' | 'full'): string {
  const base = lang === 'en' ? (link.labelEn ?? link.label) : link.label;
  if (variant === 'compact') {
    if (link.platform === 'x' && link.handle) return link.handle;
    return base;
  }
  if (link.handle && link.platform === 'x') return `${base} (${link.handle})`;
  if (link.handle && link.platform !== 'x') return `${base} · ${link.handle}`;
  return base;
}

export function LeaderSocialLinks({
  leader,
  variant = 'full',
  maxItems,
  className = '',
}: LeaderSocialLinksProps) {
  const { lang } = useLanguage();
  const allLinks = getLeaderSocialLinks(leader);
  if (allLinks.length === 0) return null;

  const links = maxItems ? allLinks.slice(0, maxItems) : allLinks;

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {links.map((link) => {
        const displayLabel = renderLinkLabel(link, lang, variant);
        const title =
          lang === 'en'
            ? `Open ${leader.name} on ${link.labelEn ?? link.label}`
            : `前往 ${leader.name} 的 ${link.label} 主页`;
        return (
          <a
            key={`${link.platform}-${link.url}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title={title}
            className={`inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700/90 bg-slate-50/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap ${platformAccentClass(
              link.platform
            )} ${
              variant === 'compact'
                ? 'px-1.5 py-0.5 text-[11px] font-medium'
                : 'px-2.5 py-1 text-xs font-medium'
            }`}
          >
            <PlatformIcon platform={link.platform} />
            <span className={link.platform === 'x' ? 'font-mono text-[11px]' : ''}>
              {displayLabel}
            </span>
            <ArrowUpRight className="w-3 h-3 opacity-60 shrink-0" aria-hidden="true" />
          </a>
        );
      })}
    </div>
  );
}
