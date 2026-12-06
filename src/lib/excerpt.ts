import { HTMLElement, NodeType, parse } from 'node-html-parser';

export interface ExcerptOptions {
  /** Stop adding blocks once this many words are included. */
  words?: number;
  /** A code block is cut to this many lines and ends the excerpt. */
  codeLines?: number;
}

export interface Excerpt {
  html: string;
  /** True when any part of the post was left out. */
  truncated: boolean;
}

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * Cuts rendered post HTML down to its opening blocks. Whole top-level blocks
 * are kept or dropped, so the result is always well-formed.
 */
export function makeExcerpt(html: string, { words = 80, codeLines = 6 }: ExcerptOptions = {}): Excerpt {
  // Parse inside <pre> too; the parser treats it as raw text by default.
  const root = parse(html, { blockTextElements: { script: true, style: true } });
  const nodes = root.childNodes;
  let out = '';
  let wordCount = 0;
  let included = 0;
  let cutInsideBlock = false;
  let index = 0;

  for (; index < nodes.length; index++) {
    const node = nodes[index]!;
    if (node.nodeType !== NodeType.ELEMENT_NODE) {
      out += node.toString();
      continue;
    }
    if (included > 0 && wordCount >= words) break;

    const block = node as HTMLElement;
    included++;
    if (block.rawTagName.toLowerCase() === 'pre') {
      const code = block.querySelector('code') ?? block;
      const lines = code.innerHTML.split('\n');
      if (lines.length > codeLines) {
        code.set_content(lines.slice(0, codeLines).join('\n'));
        cutInsideBlock = true;
      }
      out += block.outerHTML;
      index++;
      break;
    }
    out += block.outerHTML;
    wordCount += countWords(block.text);
  }

  const restHasContent = nodes
    .slice(index)
    .some((node) => node.nodeType === NodeType.ELEMENT_NODE || node.text.trim() !== '');
  return { html: out.trimEnd(), truncated: cutInsideBlock || restHasContent };
}
