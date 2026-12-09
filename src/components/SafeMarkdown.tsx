import React from 'react';
import type { ViewpointRecord } from '../types/research.ts';

interface SafeMarkdownProps {
  content?: string | null;
  citations?: Array<{ index: number; viewpoint: ViewpointRecord }>;
  onSelectEvidence?: (vp: ViewpointRecord) => void;
  className?: string;
}

/**
 * Zero-XSS Markdown renderer for AI leader replies & RAG answers.
 * Renders headings, bullet/numbered lists, bold, italic, inline code,
 * and clickable [N] citation buttons without ever using dangerouslySetInnerHTML.
 */
export function SafeMarkdown({
  content,
  citations = [],
  onSelectEvidence,
  className = '',
}: SafeMarkdownProps) {
  const byIdx = new Map(citations.map((c) => [c.index, c.viewpoint]));

  const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
    // Tokenize inline markdown: **bold**, `code`, *italic*, and [N] citations
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\[\d+\])/g;
    const parts = text.split(tokenRegex);

    return parts.map((part, i) => {
      const key = `${keyPrefix}-${i}`;
      if (!part) return null;

      // Citation marker [N]
      const citeMatch = part.match(/^\[(\d+)\]$/);
      if (citeMatch) {
        const idx = Number(citeMatch[1]);
        const vp = byIdx.get(idx);
        if (vp && onSelectEvidence) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectEvidence(vp)}
              className="inline-flex items-center font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 px-1 py-0.5 rounded mx-0.5 transition-colors align-baseline"
              title={`点击溯源原声：${vp.summary}`}
            >
              [{idx}]
            </button>
          );
        }
        return (
          <span
            key={key}
            className="font-mono text-[11px] text-slate-400 mx-0.5"
          >
            {part}
          </span>
        );
      }

      // Bold **...**
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={key} className="font-semibold text-slate-900 dark:text-slate-50">
            {renderInline(part.slice(2, -2), `${key}-b`)}
          </strong>
        );
      }

      // Inline code `...`
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={key}
            className="px-1 py-0.5 text-[12px] font-mono rounded bg-slate-200/70 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      // Italic *...*
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={key} className="italic">
            {renderInline(part.slice(1, -1), `${key}-i`)}
          </em>
        );
      }

      return <React.Fragment key={key}>{part}</React.Fragment>;
    });
  };

  const safeContent = typeof content === 'string' ? content : '';
  if (!safeContent) {
    return null;
  }

  const lines = safeContent.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Headings (# / ## / ### / ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingClass =
        level <= 2
          ? 'text-sm font-semibold text-slate-900 dark:text-slate-50 pt-1.5'
          : 'text-[13px] font-semibold text-slate-800 dark:text-slate-100 pt-1';
      blocks.push(
        <div key={`h-${i}`} className={headingClass}>
          {renderInline(headingMatch[2], `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    // Unordered list (- / * / •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      const start = i;
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${start}`} className="list-disc pl-5 space-y-1">
          {items.map((item, idx) => (
            <li key={`li-${start}-${idx}`}>
              {renderInline(item, `ul-${start}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. / 2. ...)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      const start = i;
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${start}`} className="list-decimal pl-5 space-y-1">
          {items.map((item, idx) => (
            <li key={`oli-${start}-${idx}`}>
              {renderInline(item, `ol-${start}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blockquote (> ...)
    if (/^>\s*/.test(trimmed)) {
      const quoteLines: string[] = [];
      const start = i;
      while (i < lines.length && /^>\s*/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${start}`}
          className="pl-3 border-l-2 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 italic space-y-1"
        >
          {quoteLines.map((ql, idx) => (
            <p key={`bql-${start}-${idx}`}>{renderInline(ql, `bq-${start}-${idx}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Regular paragraph (merge consecutive plain text lines)
    const paraLines: string[] = [];
    const start = i;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*•]\s+|\d+[.)]\s+|>\s*)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p-${start}`}>
        {paraLines.map((line, idx) => (
          <React.Fragment key={`pl-${start}-${idx}`}>
            {idx > 0 && <br />}
            {renderInline(line, `p-${start}-${idx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`space-y-2.5 ${className}`}>{blocks}</div>;
}
