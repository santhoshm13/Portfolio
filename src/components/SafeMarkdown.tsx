import React from 'react';

interface SafeMarkdownProps {
  content: string;
}

function isSafeHref(raw: string): boolean {
  const url = raw.trim();
  if (url === '/santhosh-m-resume-public.pdf') return true;
  if (url === 'mailto:santhoshmohan1323@gmail.com') return true;
  if (/^#[a-z0-9-]+$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Renders a minimal subset of Markdown strictly as React elements
 * (headings, bullet lists, bold, italic, inline code, safe https/anchor links).
 * Zero dangerouslySetInnerHTML, zero raw HTML interpretation — immune to XSS.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIndex++}`;

    if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const href = linkMatch[2].trim();
        const isExternal = href.startsWith('https://') || href.startsWith('mailto:');
        nodes.push(
          <a
            key={key}
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="text-white underline decoration-zinc-500 underline-offset-4 hover:decoration-white transition-colors"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token);
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic text-zinc-400">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-zinc-900 border border-white/10 font-mono text-[0.88em] text-zinc-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const SafeMarkdown: React.FC<SafeMarkdownProps> = ({ content }) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let blockKey = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const key = `list-${blockKey++}`;
    blocks.push(
      <ul key={key} className="space-y-2 my-3 pl-5 list-disc marker:text-zinc-500">
        {listItems.map((item, idx) => (
          <li key={`${key}-i-${idx}`} className="text-zinc-200 leading-relaxed">
            {renderInline(item, `${key}-i-${idx}`)}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      const k = `h3-${blockKey++}`;
      blocks.push(
        <h3
          key={k}
          className="mt-5 mb-2 text-xs font-mono uppercase tracking-[0.2em] text-zinc-400"
        >
          {renderInline(line.slice(4), k)}
        </h3>,
      );
      continue;
    }

    if (line.startsWith('## ')) {
      flushList();
      const k = `h2-${blockKey++}`;
      blocks.push(
        <h2 key={k} className="mt-5 mb-2 text-base font-semibold text-white">
          {renderInline(line.slice(3), k)}
        </h2>,
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      continue;
    }

    flushList();
    const k = `p-${blockKey++}`;
    blocks.push(
      <p key={k} className="text-zinc-200 leading-relaxed my-2.5 text-[15px] sm:text-base">
        {renderInline(line, k)}
      </p>,
    );
  }

  flushList();

  return <div className="space-y-1 break-words">{blocks}</div>;
};
