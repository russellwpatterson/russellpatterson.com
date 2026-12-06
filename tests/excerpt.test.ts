import { describe, expect, it } from 'vitest';
import { makeExcerpt } from '../src/lib/excerpt';
import { parseHtml } from './dist';

const p = (n: number) => `<p>${Array(n).fill('word').join(' ')}</p>`;
const pre = (lines: number) =>
  `<pre><code>${Array(lines).fill('<span class="line">x</span>').join('\n')}</code></pre>`;

describe('makeExcerpt', () => {
  it('returns a short post whole and untruncated', () =>
    expect(makeExcerpt(p(20) + p(5))).toEqual({ html: p(20) + p(5), truncated: false }));

  it('stops once the word budget is reached', () => {
    const r = makeExcerpt(p(50) + p(50) + p(50));
    expect(r.html).toBe(p(50) + p(50));
    expect(r.truncated).toBe(true);
  });

  it('always includes a long first block', () =>
    expect(makeExcerpt(p(300) + p(10)).html).toBe(p(300)));

  it('cuts a code block to six lines and stops', () => {
    const r = makeExcerpt(p(5) + pre(10) + p(5));
    expect(r.html.match(/class="line"/g)).toHaveLength(6);
    expect(r.html.endsWith('</code></pre>')).toBe(true);
    expect(r.html.match(/<p>/g)).toHaveLength(1);
    expect(r.truncated).toBe(true);
  });

  it('does not mark a short code block as truncated', () =>
    expect(makeExcerpt(pre(1)).truncated).toBe(false));

  it('cuts code without line spans on newlines', () => {
    const r = makeExcerpt(`<pre><code>${Array(10).fill('x').join('\n')}</code></pre>`);
    expect(parseHtml(r.html).text.trim().split('\n')).toHaveLength(6);
    expect(r.truncated).toBe(true);
  });

  it('never splits a list', () => {
    const ul = `<ul>${Array(30).fill('<li>one two three four</li>').join('')}</ul>`;
    expect(makeExcerpt(p(10) + ul + p(10)).html).toBe(p(10) + ul);
  });

  it('honours custom budgets', () => {
    expect(makeExcerpt(p(5) + p(5) + p(5), { words: 10 }).html).toBe(p(5) + p(5));
    expect(makeExcerpt(pre(10), { codeLines: 2 }).html.match(/class="line"/g)).toHaveLength(2);
  });

  it('handles an empty body', () =>
    expect(makeExcerpt('')).toEqual({ html: '', truncated: false }));

  it('ignores whitespace between blocks when deciding truncation', () =>
    expect(makeExcerpt(`${p(3)}\n${p(3)}\n`).truncated).toBe(false));
});
