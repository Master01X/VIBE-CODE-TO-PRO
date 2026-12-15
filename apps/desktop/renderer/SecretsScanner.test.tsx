// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALLOW_MARKER, scanForSecrets, SECRET_RULES } from './secret-scan.js';
import { SecretsScanner } from './SecretsScanner.js';
import { sampleText } from './tool-examples.js';

afterEach(cleanup);

const token = ['gh', 'p_', 'Q7wR2tY9uP4zL6mN8vB3cK5hJ1gF0dSQ7wR2t'].join('');
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const press = (name: RegExp | string) => fireEvent.click(button(name));
const region = (name: string) => screen.getByRole('region', { name });
const verdict = () => screen.getByRole('status', { name: 'Scan result' }).textContent;
const startBox = () => screen.getByRole('textbox', { name: 'Text to check' });
const check = async (value: string) => {
  fireEvent.change(startBox(), { target: { value } });
  press('Check it');
  await waitFor(() => expect(verdict()).not.toContain('Checking'));
};
const openSample = async () => {
  render(<SecretsScanner />);
  press('Try a sample');
  await waitFor(() => expect(verdict()).toContain('4 secrets found'));
};

describe('SecretsScanner start page', () => {
  it('asks one question and says nothing leaves the PC', () => {
    render(<SecretsScanner />);
    expect(screen.getByRole('heading', { name: 'Is it safe to share?' })).toBeTruthy();
    expect(screen.getByText('Checked on this PC. Nothing is sent or saved.')).toBeTruthy();
    expect(button('Check it')).toHaveProperty('disabled', true);
    expect(screen.queryByRole('status', { name: 'Scan result' })).toBeNull();
  });

  it('lists every rule it checks', () => {
    render(<SecretsScanner />);
    const rules = screen
      .getByText(`What it checks: ${SECRET_RULES.length} kinds of secret`)
      .closest('details')!;
    expect(within(rules).getAllByRole('listitem')).toHaveLength(SECRET_RULES.length);
  });

  it('waits for the button while typing, and checks a paste at once', async () => {
    render(<SecretsScanner />);
    fireEvent.change(startBox(), { target: { value: 'h' } });
    expect(startBox()).toHaveProperty('value', 'h');
    fireEvent.change(startBox(), { target: { value: '' } });
    fireEvent.input(startBox(), {
      target: { value: `TOKEN=${token}` },
      inputType: 'insertFromPaste',
    });
    await waitFor(() => expect(verdict()).toContain('1 secret found. Do not share this.'));
    expect(document.activeElement).toBe(region('Find'));
  });

  it('opens a text file, and refuses one that is too big, empty or not text', async () => {
    render(<SecretsScanner />);
    const pick = (file: File) =>
      fireEvent.change(screen.getByLabelText('Choose a file to check'), {
        target: { files: [file] },
      });
    const big = new File(['x'], 'huge.log');
    Object.defineProperty(big, 'size', { value: 2_000_000 });
    pick(big);
    expect(screen.getByRole('alert').textContent).toBe(
      'huge.log is larger than 1 MB. Check the part you mean to share.',
    );
    pick(new File(['PK\0\0binary'], 'archive.zip'));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'archive.zip is not a text file, so it was not loaded.',
      ),
    );
    pick(new File([''], 'blank.txt'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('blank.txt is empty.'));
    pick(new File([`TOKEN=${token}`], '.env'));
    await waitFor(() => expect(verdict()).toContain('.env · 1 line · 1 critical'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('takes a dropped file', async () => {
    const { container } = render(<SecretsScanner />);
    const root = container.querySelector('.sc-scan')!;
    fireEvent.dragOver(root, { dataTransfer: { types: ['Files'] } });
    expect(root.className).toContain('dragging');
    fireEvent.drop(root, {
      dataTransfer: { files: [new File([`TOKEN=${token}`], 'app.log')] },
    });
    expect(root.className).not.toContain('dragging');
    await waitFor(() => expect(verdict()).toContain('app.log'));
  });
});

describe('SecretsScanner: Find', () => {
  it('lists the secrets, the most serious first, and marks them in the text', async () => {
    await openSample();
    expect(verdict()).toContain('Sample · 10 lines · 3 critical');
    const items = within(region('What was found')).getAllByRole('button');
    expect(items.map((item) => item.querySelector('strong')!.textContent)).toEqual([
      'Stripe live secret key',
      'GitHub token',
      'Database URL with a password',
      'Secret-looking setting',
    ]);
    expect(items[3]!.textContent).toContain('ADMIN_PASSWORD = Su•••••• (11 characters)');
    expect(items[3]!.textContent).toContain('High · Line 5');

    const text = region('Checked text');
    const marks = [...text.querySelectorAll('mark')].map((mark) => mark.textContent);
    expect(marks).toEqual(
      scanForSecrets(sampleText()).findings.map(({ start, end }) => sampleText().slice(start, end)),
    );
    expect(
      [...text.querySelectorAll('.sc-line > span')].map((line) => line.textContent).join('\n'),
    ).toBe(sampleText());
  });

  it('never shows a whole secret in the list', async () => {
    await openSample();
    const list = region('What was found').textContent;
    for (const { start, end } of scanForSecrets(sampleText()).findings)
      expect(list).not.toContain(sampleText().slice(start, end));
  });

  it('links the list and the text both ways', async () => {
    await openSample();
    press(/^GitHub token/);
    const on = () => region('Checked text').querySelector('mark.on')!;
    expect(on().textContent).toMatch(/^ghp_/);
    fireEvent.click(region('Checked text').querySelectorAll('mark')[3]!);
    expect(on().textContent).toBe('Summer2026!');
    expect(button(/^Secret-looking setting/).getAttribute('aria-current')).toBe('true');
  });

  it('marks every line of a key that spans lines', async () => {
    render(<SecretsScanner />);
    const edge = (word: string) => ['-----', word, ' PRIVATE', ' KEY-----'].join('');
    const key = [edge('BEGIN'), 'abc123', edge('END')].join('\n');
    await check(`before\n${key}\nafter`);
    const marks = [...region('Checked text').querySelectorAll('mark')];
    expect(marks.map((mark) => mark.textContent).join('\n')).toBe(key);
  });

  it('shows only the lines near a secret in a long text', async () => {
    render(<SecretsScanner />);
    const lines = Array.from({ length: 4_000 }, (_, index) => `line ${index + 1}`);
    lines[2_999] = `TOKEN=${token}`;
    await check(lines.join('\n'));
    const text = region('Checked text');
    expect(text.querySelectorAll('.sc-line')).toHaveLength(7);
    expect(text.textContent).toContain('2996 lines not shown, all checked');
    expect(text.textContent).toContain('997 lines not shown, all checked');
    expect(text.querySelector('mark')!.textContent).toBe(token);
  });

  it('ignores examples and lines the learner allowed', async () => {
    await openSample();
    const ignored = screen.getByText('2 example or allowed values ignored').closest('details')!;
    expect(
      within(ignored).getByText('Line 6: AWS access key ID, looks like an example'),
    ).toBeTruthy();
    expect(
      within(ignored).getByText('Line 10: Stripe test secret key, allowed by you'),
    ).toBeTruthy();
  });

  it('checks again while the text is edited, and keeps focus', async () => {
    render(<SecretsScanner />);
    await check(`TOKEN=${token}`);
    press('Edit text');
    const box = screen.getByRole('textbox', { name: 'Edit the text' });
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: `TOKEN=${token} # ${ALLOW_MARKER}` } });
    await waitFor(() => expect(verdict()).toContain('No secrets found'));
    press('Done editing');
    expect(document.activeElement).toBe(button('Edit text'));
    expect(screen.getByText('1 example or allowed value ignored')).toBeTruthy();
  });

  it('gives clean text a clean answer, without the other steps', async () => {
    render(<SecretsScanner />);
    await check('const apiKey = process.env.API_KEY;\nconsole.log("ready");');
    expect(verdict()).toContain('No secrets found');
    expect(verdict()).toContain('Pasted text · 2 lines');
    expect(screen.getByText(/Read it once yourself/)).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Steps' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Next/ })).toBeNull();
  });

  it('starts again with an empty box', async () => {
    await openSample();
    press('Check something else');
    expect(startBox()).toHaveProperty('value', '');
    expect(document.activeElement).toBe(startBox());
  });
});

describe('SecretsScanner: Fix and Share', () => {
  it('ticks off each replaced key', async () => {
    await openSample();
    press('Next: Fix →');
    expect(document.activeElement).toBe(region('Fix'));
    const ready = () => screen.getByRole('status', { name: 'Replaced' }).textContent;
    expect(ready()).toBe('0 of 4 replaced');
    expect(screen.getByText(/Roll it in the Stripe dashboard/)).toBeTruthy();
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
    expect(ready()).toBe('4 of 4 replaced');
    expect(button('Fix: done')).toBeTruthy();
    press('Find: done');
    press('Fix: done');
    expect(ready()).toBe('4 of 4 replaced');
    fireEvent.click(screen.getAllByRole('checkbox')[0]!);
    expect(button('Fix: not done')).toBeTruthy();
  });

  it('asks once for a key that is in two places', async () => {
    render(<SecretsScanner />);
    await check(`TOKEN=${token}\nAGAIN=${token}`);
    expect(verdict()).toContain('2 secrets found');
    press('Next: Fix →');
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByText('It is in 2 places. Change all of them.')).toBeTruthy();
  });

  it('writes a .env.example with the names only, and gives the git checks', async () => {
    await openSample();
    press('Next: Fix →');
    expect(screen.getByLabelText('.env.example').textContent).toBe(
      '# .env.example: commit this file. Put real values in .env, which git must ignore.\nSTRIPE_SECRET_KEY=\nGITHUB_TOKEN=\nDATABASE_URL=\nADMIN_PASSWORD=\n',
    );
    expect(screen.getByText('git check-ignore .env')).toBeTruthy();
    expect(screen.getByText('git log --all --oneline -- .env')).toBeTruthy();
  });

  it('copies a safe copy that hides every secret and keeps the rest', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    await openSample();
    press('Share: not done');
    expect(verdict()).toContain('4 secrets hidden. Share this copy.');
    const safe = scanForSecrets(sampleText()).redactedText;
    const shown = screen.getByLabelText('Safe copy text');
    expect(shown.textContent).toBe(safe);
    expect(shown.querySelectorAll('ins')).toHaveLength(4);
    press('Copy safe copy');
    await waitFor(() => expect(button('Share: done')).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(safe);
  });

  it('says so when the clipboard refuses, and does not tick the step', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
    });
    await openSample();
    press('Share: not done');
    press('Copy safe copy');
    await waitFor(() => expect(screen.getByText(/Clipboard access was denied/)).toBeTruthy());
    expect(button('Share: not done')).toBeTruthy();
  });
});
