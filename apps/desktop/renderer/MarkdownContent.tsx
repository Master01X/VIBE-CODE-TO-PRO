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

type MarkdownAstNode = {
  type: string;
  value?: string;
  children?: unknown[];
};

const isMarkdownAstNode = (value: unknown): value is MarkdownAstNode =>
  typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string';

const isStandaloneHtmlTag = (value: string): boolean =>
  /^\s*<\/?[A-Za-z][A-Za-z0-9:-]*(?:\s+[^<>]*?)?\s*\/?>\s*$/.test(value);

const escapeStandaloneHtmlTags: NonNullable<MarkdownProps['remarkPlugins']>[number] =
  () => (tree) => {
    const visit = (value: unknown): void => {
      if (!isMarkdownAstNode(value)) return;
      if (value.type === 'html' && value.value !== undefined && isStandaloneHtmlTag(value.value)) {
        value.type = 'text';
      }
      value.children?.forEach(visit);
    };
    visit(tree);
  };

const remarkPlugins: MarkdownProps['remarkPlugins'] = [remarkGfm, escapeStandaloneHtmlTags];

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
