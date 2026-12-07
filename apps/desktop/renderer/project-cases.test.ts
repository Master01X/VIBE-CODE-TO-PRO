import { describe, expect, it } from 'vitest';
import { projectFiles, projectNode, PROJECT_CASES } from './project-cases.js';

describe('Project Structure Explorer cases', () => {
  it('has the eight required levels and valid evidence', () => {
    expect(PROJECT_CASES.map((item) => item.tier)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);

    for (const item of PROJECT_CASES) {
      const files = new Map(projectFiles(item.tree).map(({ path, file }) => [path, file]));
      for (const ticket of [...item.tickets, item.key.twist]) {
        for (const path of ticket.answerFiles) {
          expect(files.has(path), `${item.id}: ${path}`).toBe(true);
        }
        if (ticket.answerFiles.length === 1) {
          const content = files.get(ticket.answerFiles[0]!)?.content ?? '';
          const proof = content.split('\n')[ticket.evidenceLine - 1] ?? '';
          expect(proof).toContain(ticket.evidenceText);
        }
      }
      for (const path of Object.keys(item.key.labels)) {
        expect(projectNode(item.tree, path) !== undefined, `${item.id}: label ${path}`).toBe(true);
      }
      expect(item.key.twist.id).toBeTruthy();
      expect(item.answerKey).toContain(item.key.twist.prompt);
    }
  });

  it('answerKey mentions every ticket and twist', () => {
    for (const item of PROJECT_CASES) {
      for (const ticket of [...item.tickets, item.key.twist]) {
        expect(item.answerKey).toContain(
          ticket.id === item.key.twist.id ? ticket.prompt : ticket.id,
        );
      }
    }
  });

  it('searches find the exact proof text in each case', () => {
    for (const item of PROJECT_CASES) {
      for (const ticket of [...item.tickets, item.key.twist]) {
        if (!ticket.answerFiles.length) continue;
        const found = projectFiles(item.tree).filter(({ file }) =>
          file.content.includes(ticket.evidenceText),
        );
        expect(found.length, `${item.id}: ${ticket.evidenceText}`).toBeGreaterThan(0);
      }
    }
  });
});
