import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('Tutor panel styles', () => {
  it('keeps rendered Tutor paragraphs and lists compact', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const paragraphRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+p\s*\{([^}]*)\}/,
    );
    const listRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+ul,\s*\.tutor-messages\s+\.tutor-message-content\s+ol\s*\{([^}]*)\}/,
    );
    const listParagraphRule = appStyles.match(
      /\.tutor-messages\s+\.tutor-message-content\s+li\s*>\s*p\s*\{([^}]*)\}/,
    );

    expect(paragraphRule?.[1] ?? '').toMatch(/margin\s*:\s*4px\s+0/);
    expect(listRule?.[1] ?? '').toMatch(/margin\s*:\s*4px\s+0/);
    expect(listParagraphRule?.[1] ?? '').toMatch(/margin\s*:\s*0\s*;/);
  });

  it('does not let the bubble pre-wrap turn newlines between rendered blocks into blank lines', () => {
    const appStyles = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
    const contentRule = appStyles.match(/\.tutor-messages\s+\.tutor-message-content\s*\{([^}]*)\}/);

    expect(contentRule?.[1] ?? '').toMatch(/white-space\s*:\s*normal\s*;/);
  });
});
