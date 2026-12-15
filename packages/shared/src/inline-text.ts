/** A run of text inside a paragraph, for screens that cannot show Markdown themselves. */
export interface InlineRun {
  readonly text: string;
  readonly style?: 'bold' | 'italic' | 'code';
}

const INLINE =
  /`([^`]+)`|\*\*(.+?)\*\*|(?<![\w*])\*(?!\s)([^*]+?)(?<!\s)\*(?![\w*])|(?<!\w)_(?!\s)([^_]+?)(?<!\s)_(?!\w)|!?\[([^\]]*)\]\([^)]*\)/g;

/** Marks left without their other half, e.g. when a bold phrase spans two sentences. */
const plain = (text: string): string => text.replace(/\*\*/g, '');

/** Splits one line of lesson Markdown into plain, bold, italic and code runs. */
export const inlineRuns = (markdown: string): InlineRun[] => {
  const runs: InlineRun[] = [];
  const add = (text: string, style?: InlineRun['style']): void => {
    if (text) runs.push(style ? { text, style } : { text });
  };
  let end = 0;
  for (const match of markdown.matchAll(INLINE)) {
    add(plain(markdown.slice(end, match.index)));
    end = match.index + match[0].length;
    const [, code, bold, star, underscore, link] = match;
    if (code !== undefined) add(code, 'code');
    else if (bold !== undefined) add(bold.replace(/`/g, ''), 'bold');
    else if (star !== undefined || underscore !== undefined) add((star ?? underscore)!, 'italic');
    else add(link ?? '');
  }
  add(plain(markdown.slice(end)));
  return runs;
};
