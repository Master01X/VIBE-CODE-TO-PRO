import type { SummaryCase, ReviewCase } from './spec-review-cases.js';

export type PracticeFirstChecks = Readonly<Record<string, { right: number; total: number }>>;

export const readPracticeObject = (raw: string | undefined): Record<string, string> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, item]) => typeof item === 'string')
            .map(([key, item]) => [key, String(item)]),
        )
      : {};
  } catch {
    return {};
  }
};

export const readPracticeArray = (raw: string | undefined): string[] => {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
};

export const readPracticeFirstChecks = (
  raw: string | undefined,
): Record<string, { right: number; total: number }> => {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).flatMap(([key, item]) => {
        if (!item || typeof item !== 'object') return [];
        const candidate = item as { right?: unknown; total?: unknown };
        return typeof candidate.right === 'number' &&
          typeof candidate.total === 'number' &&
          candidate.total > 0
          ? [[key, { right: candidate.right, total: candidate.total }]]
          : [];
      }),
    );
  } catch {
    return {};
  }
};

export const recordPracticeFirstCheck = (
  raw: string | undefined,
  step: string,
  right: number,
  total: number,
): Record<string, { right: number; total: number }> => {
  const checks = readPracticeFirstChecks(raw);
  if (checks[step]) return checks;
  return { ...checks, [step]: { right, total } };
};

export const practiceScore = (checks: PracticeFirstChecks): number => {
  const entries = Object.values(checks);
  if (!entries.length) return 0;
  const right = entries.reduce((sum, entry) => sum + entry.right, 0);
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  return total ? Math.round((right / total) * 100) : 0;
};

export const summaryFirstCheckCount = (
  item: SummaryCase,
  session: Readonly<Record<string, string>>,
): number => {
  const lines = readPracticeObject(session.practiceLines);
  const sources = readPracticeObject(session.practiceSources);
  const cited = item.lines.filter(
    (line) => line.check === 'confirmed' || line.check === 'contradicts',
  );
  return (
    item.lines.filter((line) => lines[line.id] === line.check).length +
    cited.filter((line) => line.sources.includes(sources[line.id] as never)).length
  );
};

export const reviewFirstCheckCount = (
  item: ReviewCase,
  session: Readonly<Record<string, string>>,
): number => {
  const checks = readPracticeObject(session.practiceChecks);
  const findings = readPracticeObject(session.practiceFindings);
  return (
    item.checks.filter((row) => checks[row.id] === row.result).length +
    item.findings.filter((finding) => findings[finding.id] === finding.verdict).length
  );
};
