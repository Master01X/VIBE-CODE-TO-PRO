import { z } from 'zod';

export const RELEASE_SUMMARY_LIMITS = {
  sections: 4,
  itemsPerSection: 5,
  itemLength: 160,
  titleLength: 40,
} as const;

export const ReleaseSummarySectionSchema = z
  .object({
    title: z.string().min(1).max(RELEASE_SUMMARY_LIMITS.titleLength),
    items: z
      .array(z.string().min(1).max(RELEASE_SUMMARY_LIMITS.itemLength))
      .min(1)
      .max(RELEASE_SUMMARY_LIMITS.itemsPerSection),
  })
  .strict();

export const ReleaseSummarySchema = z
  .array(ReleaseSummarySectionSchema)
  .max(RELEASE_SUMMARY_LIMITS.sections);

export type ReleaseSummarySection = z.infer<typeof ReleaseSummarySectionSchema>;

/** Sections about installing, not about what changed in the app. */
const SKIPPED_SECTION = /phone|android|install|download|how to|before you|checksum/i;
const BULLET = /^\s*[-*+]\s+(.+)$/;
const HEADING = /^\s*#{2,6}\s+(.+?)\s*#*\s*$/;

/** Markdown to plain text: no emphasis, links, code marks or HTML. */
const plain = (markdown: string): string =>
  markdown
    .replace(/<[^>]*>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|\*|_|`)(\S(?:.*?\S)?)\1/g, '$2')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const shorten = (text: string, limit: number): string => {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.–-]+$/, '')}…`;
};

/** The first sentence of a note, so each line stays short. */
const firstSentence = (text: string): string => /^.+?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;

/**
 * A short summary of release notes written in Markdown: each "### New", "### Fixed" and so on with
 * the first sentence of its points. Sections about installing are left out. The text stays plain,
 * so nothing from the notes is ever shown as HTML.
 */
export const summarizeReleaseNotes = (
  markdown: string | null | undefined,
): ReleaseSummarySection[] => {
  const sections: { title: string; items: string[] }[] = [];
  let current: { title: string; items: string[] } | null = { title: 'What changed', items: [] };
  for (const line of (markdown ?? '').split(/\r?\n/)) {
    const heading = HEADING.exec(line);
    if (heading) {
      if (current && current.items.length > 0) sections.push(current);
      const title = plain(heading[1]!);
      // "## Vibely 0.9.0" is the title of the whole notes: points under it are what changed.
      current = /^#{2}\s/.test(line.trim())
        ? { title: 'What changed', items: [] }
        : SKIPPED_SECTION.test(title)
          ? null
          : { title: shorten(title, RELEASE_SUMMARY_LIMITS.titleLength), items: [] };
      continue;
    }
    const bullet = BULLET.exec(line);
    if (!bullet || !current || current.items.length >= RELEASE_SUMMARY_LIMITS.itemsPerSection) {
      continue;
    }
    const text = shorten(firstSentence(plain(bullet[1]!)), RELEASE_SUMMARY_LIMITS.itemLength);
    if (text) current.items.push(text);
  }
  if (current && current.items.length > 0) sections.push(current);
  return sections.slice(0, RELEASE_SUMMARY_LIMITS.sections);
};
