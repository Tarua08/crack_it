import { useState, useCallback, useMemo } from 'react';
import { Bot, User, Copy, Check } from 'lucide-react';

/**
 * Render a single chat message bubble.
 *
 * - User messages: right-aligned with a blue bubble.
 * - AI messages: left-aligned with a subtle gray bubble.
 *   Supports rendering fenced code blocks with a dark background
 *   and a copy-to-clipboard button.
 */
export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';

  return (
    <div
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}
    >
      {/* Avatar */}
      <div
        className={`
          flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
          ${isUser
            ? 'bg-primary-600 text-white'
            : 'bg-gradient-to-br from-primary-500 to-accent-500 text-white'
          }
        `}
      >
        {isUser ? (
          <User className="w-4 h-4" />
        ) : (
          <Bot className="w-4 h-4" />
        )}
      </div>

      {/* Bubble */}
      <div
        className={`
          max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
          ${isUser
            ? 'bg-primary-600 text-white rounded-tr-md'
            : 'bg-surface-100 dark:bg-surface-800 text-surface-800 dark:text-surface-200 rounded-tl-md'
          }
        `}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <MarkdownContent content={message.content} />
        )}
      </div>
    </div>
  );
}


// ---------------------------------------------------------------------------
// Lightweight markdown-like renderer
// ---------------------------------------------------------------------------

/**
 * Parses AI message content and renders fenced code blocks with
 * syntax-highlighted backgrounds + copy button, and regular text
 * with basic inline formatting (bold, inline code).
 */
function MarkdownContent({ content }) {
  const blocks = useMemo(() => parseBlocks(content), [content]);

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) =>
        block.type === 'code' ? (
          <CodeBlock key={idx} code={block.content} language={block.language} />
        ) : (
          <TextBlock key={idx} text={block.content} />
        )
      )}
    </div>
  );
}


/**
 * Parse content string into an array of { type: 'text' | 'code', content, language? } blocks.
 */
function parseBlocks(content) {
  const blocks = [];
  const codeBlockRegex = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Text before the code block
    if (match.index > lastIndex) {
      const text = content.slice(lastIndex, match.index).trim();
      if (text) {
        blocks.push({ type: 'text', content: text });
      }
    }

    blocks.push({
      type: 'code',
      language: match[1] || 'text',
      content: match[2].trim(),
    });

    lastIndex = match.index + match[0].length;
  }

  // Remaining text after the last code block
  if (lastIndex < content.length) {
    const text = content.slice(lastIndex).trim();
    if (text) {
      blocks.push({ type: 'text', content: text });
    }
  }

  return blocks;
}


/**
 * Render a fenced code block with dark background and copy button.
 */
function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [code]);

  return (
    <div className="relative group rounded-lg overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-surface-800 dark:bg-surface-950 text-surface-400 text-xs">
        <span className="font-mono">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-surface-200 transition-colors"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-green-400" />
              <span className="text-green-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code body */}
      <pre className="p-4 bg-surface-900 dark:bg-surface-950 text-surface-100 text-xs leading-relaxed overflow-x-auto font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}


/**
 * Render a text block with basic inline markdown formatting:
 * - **bold** text
 * - `inline code`
 * - Bullet/numbered lists
 */
function TextBlock({ text }) {
  // Split into paragraphs on double-newlines
  const paragraphs = text.split(/\n{2,}/);

  return (
    <div className="space-y-2">
      {paragraphs.map((para, i) => (
        <Paragraph key={i} text={para} />
      ))}
    </div>
  );
}


function Paragraph({ text }) {
  // Detect if this is a list (lines starting with - or * or numbers)
  const lines = text.split('\n');
  const isList = lines.every(
    (line) => /^\s*[-*]\s/.test(line) || /^\s*\d+[.)]\s/.test(line) || line.trim() === ''
  );

  if (isList) {
    const items = lines.filter((l) => l.trim() !== '');
    return (
      <ul className="list-disc list-inside space-y-1">
        {items.map((item, idx) => (
          <li key={idx} className="text-sm">
            <InlineFormatted text={item.replace(/^\s*[-*]\s*/, '').replace(/^\s*\d+[.)]\s*/, '')} />
          </li>
        ))}
      </ul>
    );
  }

  // Regular paragraph — support single newlines as <br>
  return (
    <p className="whitespace-pre-wrap text-sm">
      <InlineFormatted text={text} />
    </p>
  );
}


/**
 * Process inline formatting: **bold**, `code`, and plain text.
 */
function InlineFormatted({ text }) {
  // Split on **bold** and `code` patterns
  const parts = [];
  const regex = /(\*\*(.+?)\*\*|`([^`]+)`)/g;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: text.slice(lastIdx, match.index) });
    }

    if (match[2]) {
      parts.push({ type: 'bold', content: match[2] });
    } else if (match[3]) {
      parts.push({ type: 'code', content: match[3] });
    }

    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    parts.push({ type: 'text', content: text.slice(lastIdx) });
  }

  // If no formatting was found, render as plain text
  if (parts.length === 0) {
    return <>{text}</>;
  }

  return (
    <>
      {parts.map((part, idx) => {
        if (part.type === 'bold') {
          return <strong key={idx} className="font-semibold">{part.content}</strong>;
        }
        if (part.type === 'code') {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-surface-200 dark:bg-surface-700 text-primary-700 dark:text-primary-300 text-xs font-mono"
            >
              {part.content}
            </code>
          );
        }
        return <span key={idx}>{part.content}</span>;
      })}
    </>
  );
}
