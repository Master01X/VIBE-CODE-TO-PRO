import './reading-note.css';

/**
 * A closed-by-default "How to read this" note for raw tool output.
 * Earlier lessons teach the `git diff` command but never show its output,
 * and never show `npm run dev`, so the labs that grade reading them explain both here.
 */
export function ReadingNote({ commands = false }: { readonly commands?: boolean }) {
  return (
    <details className="reading-note">
      <summary>How to read this</summary>
      <dl>
        <dt>
          <code>diff --git a/app.js b/app.js</code>
        </dt>
        <dd>
          The file that changed: <code>a/</code> is the file before, <code>b/</code> after.
        </dd>
        <dt>
          <code>@@ -12,4 +12,6 @@</code>
        </dt>
        <dd>Where the change sits: before, 4 lines from line 12; after, 6 lines from line 12.</dd>
        <dt>
          <code>+</code> and <code>-</code> lines
        </dt>
        <dd>
          <span className="reading-note-added">+</span> is a line added,{' '}
          <span className="reading-note-removed">-</span> a line removed. Lines with no sign are
          unchanged context, shown so you can place the change.
        </dd>
        {commands && (
          <>
            <dt>
              <code>$ npm run dev</code>
            </dt>
            <dd>
              <code>$</code> marks a command typed in the terminal; the lines under it are what it
              printed. <code>npm run dev</code> starts the app on your own machine, at the{' '}
              <code>Local:</code> address, so you can try it in the browser.
            </dd>
          </>
        )}
      </dl>
    </details>
  );
}
