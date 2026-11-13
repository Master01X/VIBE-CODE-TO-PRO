import type { ComponentProps, ReactElement } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

/**
 * The sanitizer keeps every safe default from `hast-util-sanitize` (including
 * its URL-protocol allowlist) and adds only the `open` attribute needed by the
 * lesson `<details>/<summary>` collapsibles. `details` and `summary` are already
 * part of the default tag allowlist.
 */
export const markdownSanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    details: [...(defaultSchema.attributes?.details ?? []), 'open'],
  },
};

type MarkdownProps = ComponentProps<typeof ReactMarkdown>;

const remarkPlugins: MarkdownProps['remarkPlugins'] = [remarkGfm];
const rehypePlugins: MarkdownProps['rehypePlugins'] = [
  rehypeRaw,
  [rehypeSanitize, markdownSanitizeSchema],
];

export interface MarkdownContentProps {
  /** Local lesson Markdown. Treated as untrusted content and sanitized. */
  source: string;
  /** Optional extra class names for the themed container. */
  className?: string;
}

/**
 * Renders local lesson Markdown with GitHub-flavored syntax and safe embedded
 * HTML. Raw HTML is parsed only so `<details>/<summary>` works, then filtered by
 * the sanitizer; there is no raw HTML injection path in this component.
 */
export const MarkdownContent = ({ source, className }: MarkdownContentProps): ReactElement => (
  <div className={className ? `doc markdown-content ${className}` : 'doc markdown-content'}>
    <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins}>
      {source}
    </ReactMarkdown>
  </div>
);
