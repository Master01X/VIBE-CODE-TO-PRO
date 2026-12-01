import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent } from './MarkdownContent.js';

const renderMarkdown = (source: string): string =>
  renderToStaticMarkup(<MarkdownContent source={source} />);

describe('MarkdownContent', () => {
  it('renders GitHub-flavored tables', () => {
    const markup = renderMarkdown(`
| Step | Tool |
| --- | --- |
| 1 | Editor |
| 2 | Terminal |
`);

    expect(markup).toContain('<table>');
    expect(markup).toContain('<thead>');
    expect(markup).toContain('<th>Step</th>');
    expect(markup).toContain('<td>Editor</td>');
  });

  it('renders fenced code with a language class and escaped content', () => {
    const markup = renderMarkdown(`
\`\`\`ts
const tag = '<div>';
\`\`\`
`);

    expect(markup).toContain('<pre>');
    expect(markup).toContain('<code class="language-ts">');
    expect(markup).toContain('const tag = &#x27;&lt;div&gt;&#x27;;');
    expect(markup).not.toContain('<div>');
  });

  it.each([
    ['raw tag text', 'Use <button> for actions.', 'Use &lt;button&gt; for actions.'],
    [
      'entity-encoded tag text',
      'Use &lt;div class="x"&gt; for layout.',
      'Use &lt;div class=&quot;x&quot;&gt; for layout.',
    ],
  ])('renders %s literally without leaving empty paragraphs', (_label, source, expected) => {
    const markup = renderMarkdown(source);

    expect(markup).toContain(expected);
    expect(markup).not.toMatch(/<p>\s*<\/p>/);
    expect(markup).not.toContain('<button>');
    expect(markup).not.toContain('<div class="x">');
  });

  it('keeps inline code literal and renders unsafe-looking tags as escaped text', () => {
    const markup = renderMarkdown('Use `<button>` and <img onerror="alert(1)"> as examples.');

    expect(markup).toContain('<code>&lt;button&gt;</code>');
    expect(markup).toContain('&lt;img onerror=');
    expect(markup).not.toMatch(/<img(?:\s|>)/);
  });

  it('renders paired inline HTML examples as escaped text', () => {
    const markup = renderMarkdown('Use <button type="button">Save</button> for actions.');

    expect(markup).toContain(
      'Use &lt;button type=&quot;button&quot;&gt;Save&lt;/button&gt; for actions.',
    );
    expect(markup).not.toContain('<button');
  });

  it('renders blockquotes', () => {
    const markup = renderMarkdown('> Ask the Tutor for a hint.');

    expect(markup).toContain('<blockquote>');
    expect(markup).toContain('<p>Ask the Tutor for a hint.</p>');
  });

  it('renders safe details/summary blocks, including the open attribute', () => {
    const markup = renderMarkdown(`<details open>
<summary>Reveal the hint</summary>

The **answer** is 42.

</details>`);

    expect(markup).toContain('<details open="">');
    expect(markup).toContain('<summary>Reveal the hint</summary>');
    expect(markup).toContain('<strong>answer</strong>');
  });

  it('keeps unsafe HTML-looking input as escaped text and sanitizes actual allowed markup', () => {
    const markup = renderMarkdown(`
<script>alert('xss')</script>

<img src="x" onerror="alert('xss')" />

<source srcset="https://example.com/image.png" />

<div onclick="alert('xss')">click me</div>

<iframe src="https://example.com"></iframe>
`);

    expect(markup).not.toContain('<script');
    expect(markup).not.toContain('<img');
    expect(markup).not.toContain('<source');
    expect(markup).not.toContain('<iframe');
    expect(markup).toContain('&lt;img');
    expect(markup).toContain('onerror');
    expect(markup).not.toContain('onclick');
    expect(markup).toContain('click me');
  });

  it('drops unsafe URL schemes while keeping safe links', () => {
    const markup = renderMarkdown(`
[script](javascript:alert('xss'))

[data](data:text/html,<script>alert('xss')</script>)

[safe](https://example.com/lesson)
`);

    expect(markup).not.toContain('javascript:');
    expect(markup).not.toContain('data:text/html');
    expect(markup).toContain('href="https://example.com/lesson"');
  });
});
