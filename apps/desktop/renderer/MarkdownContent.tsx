import type { ComponentProps, ReactElement } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

export const markdownSanitizeSchema = {
  ...defaultSchema,
  tagNames: defaultSchema.tagNames?.filter((tag) => tag !== 'img' && tag !== 'source'),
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
  source: string;
  className?: string;
}

export const MarkdownContent = ({ source, className }: MarkdownContentProps): ReactElement => (
  <div className={className ? `doc markdown-content ${className}` : 'doc markdown-content'}>
    <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins}>
      {source}
    </ReactMarkdown>
  </div>
);
