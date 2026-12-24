import { useState } from 'react';

// Graphics and boxes used inside articles, written as fenced blocks:
//
//   :::steps Title          a timeline or process
//   Label | Heading | text
//   :::
//
//   :::bars Title           horizontal bars; value sets the length
//   Label | 40 | shown text
//   :::
//
//   :::sample Title         an example document (resume, email, brief)
//   …article text…
//   :::
//
//   :::checklist Title      tick list with a Copy button
//   ## Group
//   - item
//   :::
const parts = (line) => line.split('|').map((s) => s.trim());

function Steps({ title, lines, inline }) {
  return (
    <figure className="blog-fig">
      <figcaption>{title}</figcaption>
      <ol className="blog-steps">
        {lines.map((l) => {
          const [label, heading, text] = parts(l);
          return (
            <li key={l}>
              <span className="blog-steps-label">{label}</span>
              <span className="blog-steps-text"><strong>{heading}</strong>{text && <span>{inline(text)}</span>}</span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

function Bars({ title, lines }) {
  const rows = lines.map((l) => { const [label, value, shown] = parts(l); return { label, value: Number(value), shown: shown || value }; });
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <figure className="blog-fig">
      <figcaption>{title}</figcaption>
      <ul className="blog-bars">
        {rows.map((r) => (
          <li key={r.label}>
            <span className="blog-bars-label">{r.label}</span>
            <span className="blog-bars-value">{r.shown}</span>
            <span className="blog-bars-track" aria-hidden="true"><span style={{ width: `${(r.value / max) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function CopyButton({ text }) {
  const [state, setState] = useState('Copy');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied'); } catch { setState('Select the text to copy'); }
    setTimeout(() => setState('Copy'), 2500);
  };
  return <button type="button" className="blog-copy" onClick={copy} aria-live="polite">{state}</button>;
}

function Checklist({ title, lines }) {
  const text = `${title}\n\n${lines.map((l) => (l.startsWith('## ') ? `\n${l.slice(3)}` : l.replace(/^- /, '[ ] '))).join('\n').trim()}\n`;
  const groups = [];
  for (const l of lines) {
    if (l.startsWith('## ')) groups.push({ name: l.slice(3), items: [] });
    else { if (!groups.length) groups.push({ name: '', items: [] }); groups.at(-1).items.push(l.replace(/^- /, '')); }
  }
  return (
    <figure className="blog-fig blog-checklist">
      <figcaption>{title}<CopyButton text={text} /></figcaption>
      {groups.map((g) => (
        <div key={g.name}>
          {g.name && <p className="blog-checklist-group">{g.name}</p>}
          <ul>{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
        </div>
      ))}
    </figure>
  );
}

export function FencedBlock({ type, title, content, inline, renderBody }) {
  const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
  if (type === 'steps') return <Steps title={title} lines={lines} inline={inline} />;
  if (type === 'bars') return <Bars title={title} lines={lines} />;
  if (type === 'checklist') return <Checklist title={title} lines={lines} />;
  return (
    <figure className="blog-fig blog-sample">
      <figcaption>{title}</figcaption>
      {renderBody(content.trim())}
    </figure>
  );
}
