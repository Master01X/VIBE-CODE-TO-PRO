import { Fragment, type ReactNode } from 'react';

/** `code` and **bold**, the only inline marks lesson headings use. */
const INLINE_MARK = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;

/**
 * One line of lesson text (a step or section title) with its inline Markdown shown as formatting,
 * never as literal backticks or asterisks. Builds React elements only, so no HTML is ever parsed.
 */
export const InlineMarkdown = ({ text }: { text: string }) => (
  <>
    {text.split(INLINE_MARK).map((part, index): ReactNode => {
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
        return <code key={index}>{part.slice(1, -1)}</code>;
      }
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index}>{part.slice(2, -2)}</strong>;
      }
      return <Fragment key={index}>{part}</Fragment>;
    })}
  </>
);
