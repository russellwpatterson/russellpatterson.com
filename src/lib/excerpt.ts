import { HTMLElement, NodeType, parse, type Node } from 'node-html-parser';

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

const WRAPPERS = new Set(['ul', 'ol', 'blockquote', 'div', 'section']);
const BLOCKS_IN_ITEM = new Set(['p', 'ul', 'ol', 'pre', 'blockquote', 'div', 'table']);

const tagOf = (el: HTMLElement) => el.rawTagName.toLowerCase();
const isElement = (node: Node): node is HTMLElement => node.nodeType === NodeType.ELEMENT_NODE;
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;
const hasContent = (node: Node) => isElement(node) || node.text.trim() !== '';

/** Lists, quotes and multi-paragraph list items are cut between their children. */
function isContainer(el: HTMLElement): boolean {
  const tag = tagOf(el);
  if (WRAPPERS.has(tag)) return true;
  return tag === 'li' && el.childNodes.some((child) => isElement(child) && BLOCKS_IN_ITEM.has(tagOf(child)));
}

/**
 * Cuts rendered post HTML down to its opening blocks.
 *
 * Blocks are taken in reading order until the word budget is reached; the
 * first is always taken. A code block is cut to `codeLines` lines and ends
 * the excerpt. Cuts fall between blocks, so the result is always well-formed.
 */
export function makeExcerpt(html: string, { words = 80, codeLines = 6 }: ExcerptOptions = {}): Excerpt {
  let wordCount = 0;
  let taken = 0;
  let done = false;
  let truncated = false;

  const budgetSpent = () => taken > 0 && wordCount >= words;

  function walk(nodes: Node[]): string {
    let out = '';
    for (const node of nodes) {
      if (done || (isElement(node) && budgetSpent())) {
        done = true;
        truncated ||= hasContent(node);
        continue;
      }
      if (!isElement(node)) {
        out += node.toString();
        wordCount += countWords(node.text);
        continue;
      }
      if (isContainer(node)) {
        node.set_content(walk(node.childNodes));
        out += node.outerHTML;
        continue;
      }
      taken++;
      if (tagOf(node) === 'pre') {
        const code = node.querySelector('code') ?? node;
        const lines = code.innerHTML.split('\n');
        if (lines.length > codeLines) {
          code.set_content(lines.slice(0, codeLines).join('\n'));
          truncated = true;
        }
        done = true;
      } else {
        wordCount += countWords(node.text);
      }
      out += node.outerHTML;
    }
    return out;
  }

  // Parse inside <pre> too; the parser treats it as raw text by default.
  const root = parse(html, { blockTextElements: { script: true, style: true } });
  return { html: walk(root.childNodes).trimEnd(), truncated };
}
