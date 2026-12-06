import { Fragment } from 'react';

// Renders the small amount of markup tutorial content uses: "## heading",
// "1. numbered", "- bullets", blank-line paragraphs and **bold**. Everything is
// rendered as React text, never as HTML, so tutorial content can't inject markup.

function parse(text = '') {
  const blocks = [];
  let current = null;
  const flush = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    let m;
    if ((m = line.match(/^#{1,3}\s+(.*)/))) {
      flush();
      blocks.push({ type: 'h', text: m[1] });
    } else if ((m = line.match(/^\d+[.)]\s+(.*)/))) {
      if (current?.type !== 'ol') {
        flush();
        current = { type: 'ol', items: [] };
      }
      current.items.push(m[1]);
    } else if ((m = line.match(/^[-*]\s+(.*)/))) {
      if (current?.type !== 'ul') {
        flush();
        current = { type: 'ul', items: [] };
      }
      current.items.push(m[1]);
    } else {
      if (current?.type !== 'p') {
        flush();
        current = { type: 'p', items: [] };
      }
      current.items.push(line);
    }
  }
  flush();
  return blocks;
}

function inline(text) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
  );
}

export default function RichText({ text }) {
  return (
    <div className="space-y-4 text-[1.0625rem] leading-[1.75]">
      {parse(text).map((b, i) => {
        if (b.type === 'h') {
          return (
            <h2 key={i} className="!mt-8 text-xl font-semibold">
              {b.text}
            </h2>
          );
        }
        if (b.type === 'ol') {
          return (
            <ol key={i} className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-tide-600">
              {b.items.map((t, j) => (
                <li key={j}>{inline(t)}</li>
              ))}
            </ol>
          );
        }
        if (b.type === 'ul') {
          return (
            <ul key={i} className="list-disc space-y-2 pl-6 marker:text-moss-600">
              {b.items.map((t, j) => (
                <li key={j}>{inline(t)}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{inline(b.items.join(' '))}</p>;
      })}
    </div>
  );
}
