// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PullRequestDesk } from './PullRequestDesk.js';
import {
  DECISIONS,
  FILE_KINDS,
  PULL_REQUEST_CASES,
  type ChangedFile,
} from './pull-request-cases.js';
import { recordCaseScore, serializeCaseLog } from './lab-engine.js';
import { pullRequestUnfinished } from './lab-unfinished.js';

let saved: Record<string, string> = {};

const Harness = ({ initial = {} }: { initial?: Record<string, string> }) => {
  const [session, setSession] = useState<Record<string, string>>(initial);
  saved = session;
  return (
    <PullRequestDesk
      session={session}
      onChangeField={(field, value) => setSession((current) => ({ ...current, [field]: value }))}
    />
  );
};

const item = PULL_REQUEST_CASES[0]!;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const options = (group: string) =>
  within(screen.getByRole('group', { name: group })).getAllByRole('button') as HTMLButtonElement[];
const expectations = () =>
  item.expect.forEach((q, index) => {
    fireEvent.click(options(q.ask)[q.right]!);
    click(index === item.expect.length - 1 ? 'Open the diff' : 'Next question');
  });
const review = (f: ChangedFile) => {
  fireEvent.click(
    options('Why is this change here?')[FILE_KINDS.findIndex(({ id }) => id === f.kind)]!,
  );
  click(/^(Write a comment|Next file|Finish the review)$/);
  if (!f.issue) return;
  fireEvent.click(options('Pick the line for your comment')[f.issue.lines[0]!]!);
  click('Comment on this line');
  click('Choose the comment');
  fireEvent.click(options('Which comment do you leave?')[f.issue.best]!);
};

afterEach(cleanup);

describe('Pull Request Desk', () => {
  it('keeps the diff closed until the learner has said what to expect', () => {
    render(<Harness />);
    const page = screen.getByLabelText('Pull request');
    expect(page.textContent).not.toContain(item.files[0]!.diff[0]!);
    const [first] = item.expect;
    const wrong = (first!.right + 1) % 3;
    fireEvent.click(options(first!.ask)[wrong]!);
    expect(options(first!.ask)[wrong]!.className).toContain('wrong');
    expect(options(first!.ask)[first!.right]!.className).toContain('right');
    expect(screen.getByRole('status').textContent).toBe(first!.why);
    cleanup();
    render(<Harness />);
    expectations();
    expect(screen.getByLabelText('Pull request').textContent).toContain(item.files[0]!.diff[0]!);
    expect(screen.getByText('File 1 of 4')).toBeTruthy();
  });

  it('a file that belongs goes straight to the next one', () => {
    render(<Harness />);
    expectations();
    review(item.files[0]!);
    expect(screen.getByText('File 2 of 4')).toBeTruthy();
  });

  it('a problem file takes a line, clicked in the diff, and a comment', () => {
    render(<Harness />);
    expectations();
    review(item.files[0]!);
    const file = item.files[1]!;
    fireEvent.click(options('Why is this change here?')[2]!);
    click('Write a comment');
    const confirm = screen.getByRole('button', { name: 'Comment on this line' });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    // A click only selects; the learner can still change it.
    fireEvent.click(options('Pick the line for your comment')[0]!);
    expect(saved.lines).toBeUndefined();
    click('Comment on this line');
    expect(screen.getByText(/^Not this one/)).toBeTruthy();
    expect(JSON.parse(saved.lines!)).toEqual({ [file.id]: 0 });
    click('Choose the comment');
    fireEvent.click(options('Which comment do you leave?')[file.issue!.best]!);
    expect(saved.result).toContain(file.issue!.comments[file.issue!.best]!.text);
    expect(screen.getByText('File 3 of 4')).toBeTruthy();
  });

  it('a reload opens on the first unanswered question', () => {
    const [first, second] = item.files;
    render(
      <Harness
        initial={{
          expect: '{"files":0,"check":0}',
          kinds: JSON.stringify({ [first!.id]: 0, [second!.id]: 2 }),
        }}
      />,
    );
    expect(screen.getByText('File 2 of 4 · Your comment, 1 of 2')).toBeTruthy();
  });

  it('after the last file the second version lands, then the decision and the message', () => {
    render(<Harness />);
    expectations();
    item.files.forEach(review);
    expect(saved.labTwist).toBe(item.id);
    for (const f of item.files.filter(({ issue }) => issue)) {
      expect(screen.getByLabelText(`Second version of ${f.file}`)).toBeTruthy();
      click(f.issue!.reply.fixed ? 'Resolved' : 'Still open');
    }
    click(DECISIONS.find(({ id }) => id === item.decision)!.label);
    expect(pullRequestUnfinished(saved)).toEqual(['your message']);
    fireEvent.change(screen.getByLabelText('Write the message that goes with it'), {
      target: { value: 'Please remove it.skip' },
    });
    expect(pullRequestUnfinished(saved)).toEqual([]);
    expect(saved.result).toContain('“The test for an empty title is back.”: STILL OPEN');
    expect(saved.result).toContain('Decision: Request changes');
    expect(saved.result).toContain('Message with the decision: Please remove it.skip');
    expect(saved.result).not.toContain('not answered');
  });

  it('after the verdict, a debrief shows the judgements, better comments and a message', () => {
    const [, books] = item.files;
    const poor = (books!.issue!.best + 1) % 3;
    render(
      <Harness
        initial={{
          labCase: item.id,
          labTwist: item.id,
          kinds: JSON.stringify({ search: 0, books: 2 }),
          lines: JSON.stringify({ books: 0 }),
          comments: JSON.stringify({ books: poor }),
          decision: '{"decision":0}',
          labCaseLog: serializeCaseLog(recordCaseScore([], item, 40, '2026-12-22T10:00:00.000Z')),
        }}
      />,
    );
    const debrief = screen.getByText('Case closed · debrief').parentElement!;
    expect(debrief.textContent).toContain('files judged right on 2 of 4');
    expect(debrief.textContent).toContain('✓ src/search.js');
    expect(debrief.textContent).toContain('The line to comment on: -   if (!title.trim())');
    expect(debrief.textContent).toContain('You chose: Approve');
    expect(debrief.textContent).toContain('A message that would work');
    expect(screen.queryByRole('group')).toBeNull();
  });
});
