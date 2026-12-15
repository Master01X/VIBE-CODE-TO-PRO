import type { GraveyardFeature } from './tool-storage.js';

/**
 * The Build Graveyard's rules: retire a feature on evidence. Search for every mention first,
 * decide with a way back, remove, then run the same search again. The app never touches the
 * learner's project: they run the commands and paste what came back.
 */

export const FEATURE_NAME_MAX = 120;
export const SCAN_MAX = 60_000;

export type ReferenceArea = 'data' | 'config' | 'screen' | 'code' | 'style' | 'test' | 'docs';

/** Riskiest first: the order the files are shown in. */
export const REFERENCE_AREAS: readonly { id: ReferenceArea; label: string; risk: string }[] = [
  {
    id: 'data',
    label: 'Database and data',
    risk: 'Git cannot bring stored data back. Back it up before you remove anything.',
  },
  {
    id: 'config',
    label: 'Config and packages',
    risk: 'Check that nothing else uses the package, script or environment variable.',
  },
  { id: 'screen', label: 'Screens and routes', risk: 'Links and bookmarks may still lead here.' },
  { id: 'code', label: 'Other code', risk: 'Check who else calls it.' },
  { id: 'style', label: 'Styles', risk: 'A class may be shared with another screen.' },
  {
    id: 'test',
    label: 'Tests',
    risk: 'Remove only the tests of this feature. Keep the tests of what stays.',
  },
  { id: 'docs', label: 'Docs', risk: 'Update them so nobody looks for it.' },
];

export const areaOf = (path: string): ReferenceArea => {
  const file = path.replace(/\\/g, '/').toLowerCase();
  const name = file.split('/').at(-1)!;
  if (/[._](test|spec)\.|^test_/.test(name) || /(^|\/)(tests?|__tests__|e2e)\//.test(file))
    return 'test';
  if (/\.(sql|prisma)$/.test(name) || /(^|\/)(migrations?|seeds?|db|database)\//.test(file))
    return 'data';
  if (/\.(css|scss|sass|less)$/.test(name)) return 'style';
  if (/\.(md|mdx|txt|rst)$/.test(name)) return 'docs';
  if (/^\.env|\.(json|ya?ml|toml|ini|lock)$|config\.|^dockerfile/.test(name)) return 'config';
  if (
    /\.(html|tsx|jsx|vue|svelte)$/.test(name) ||
    /(^|\/)(pages|routes?|screens|components|views)\//.test(file)
  )
    return 'screen';
  return 'code';
};

const wordsOf = (name: string): string[] =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];

/** The ways a feature's name is usually written in code. The search ignores case. */
export const defaultTerms = (name: string): string[] => {
  const words = wordsOf(name);
  if (words.length) return [...new Set([' ', '-', '_', ''].map((join) => words.join(join)))];
  // A name without Latin letters is searched for as it is.
  return /[\p{L}\p{N}]/u.test(name) ? [name.trim()] : [];
};

/** The names searched for: the learner's own, or the ones made from the feature's name. */
export const searchTerms = (feature: GraveyardFeature): string[] => {
  const own = (feature.terms ?? []).map((term) => term.trim()).filter(Boolean);
  return own.length ? [...new Set(own)] : defaultTerms(feature.name);
};

/** Drops the characters a shell would act on inside double quotes. */
const shellSafe = (text: string): string => text.replace(/["`$\\!%\r\n]/g, '').trim();

/** Finds every mention in tracked files. It works in PowerShell, cmd and Bash. */
export const searchCommand = (feature: GraveyardFeature): string => {
  const terms = searchTerms(feature).map(shellSafe).filter(Boolean);
  return terms.length ? `git grep -n -i -F ${terms.map((term) => `-e "${term}"`).join(' ')}` : '';
};

/** A tag on the last commit that still has the feature: the way back. */
export const restoreTag = (feature: GraveyardFeature): string =>
  `before-removing-${wordsOf(feature.name).join('-') || 'feature'}`;

export interface ReferenceFile {
  readonly path: string;
  readonly area: ReferenceArea;
  readonly lines: readonly { readonly line: number; readonly text: string }[];
}

export interface ReferenceScan {
  readonly files: readonly ReferenceFile[];
  readonly mentions: number;
  /** Pasted lines that are not search results, such as the command itself. */
  readonly unread: number;
}

/** Reads `git grep -n` output: one `path:line:text` per line. */
export const parseScan = (output: string): ReferenceScan => {
  const files = new Map<string, { line: number; text: string }[]>();
  let unread = 0;
  let mentions = 0;
  for (const raw of output.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const match = /^\s*((?:[A-Za-z]:[\\/])?[^:]+):(\d+):(.*)$/.exec(raw);
    if (!match) {
      unread += 1;
      continue;
    }
    const path = match[1]!.replace(/\\/g, '/');
    const lines = files.get(path) ?? [];
    lines.push({ line: Number(match[2]), text: match[3]!.trim().slice(0, 200) });
    files.set(path, lines);
    mentions += 1;
  }
  const order = REFERENCE_AREAS.map(({ id }) => id);
  return {
    files: [...files]
      .map(([path, lines]) => ({ path, lines, area: areaOf(path) }))
      .sort(
        (left, right) =>
          order.indexOf(left.area) - order.indexOf(right.area) || (left.path < right.path ? -1 : 1),
      ),
    mentions,
    unread,
  };
};

/** The removal checklist. The ids are saved, so they never change. */
export const REMOVAL_CHECKS: readonly { id: string; label: string }[] = [
  { id: 'references', label: 'Routes, imports and references are removed, or kept on purpose.' },
  { id: 'styles-dependencies', label: 'Styles, packages and build settings are checked.' },
  {
    id: 'data-secrets',
    label: 'Database tables, stored data and environment variables are checked.',
  },
];
export const VERIFY_CHECK = {
  id: 'verify',
  label: 'The app runs, tests pass, the diff is reviewed, and the removal is its own commit.',
} as const;

const splitFinalScan = (feature: GraveyardFeature) => {
  const kept = new Set(feature.keptFiles ?? []);
  const { files } = parseScan(feature.finalScan ?? '');
  return {
    kept: files.filter((file) => kept.has(file.path)),
    left: files.filter((file) => !kept.has(file.path)),
  };
};

/** Files still mentioning the feature after the removal, except those kept on purpose. */
export const leftovers = (feature: GraveyardFeature): ReferenceFile[] =>
  splitFinalScan(feature).left;

export type GraveyardStageId = 'find' | 'decide' | 'remove' | 'verify';

export interface GraveyardStage {
  readonly id: GraveyardStageId;
  readonly label: string;
  readonly ready: boolean;
  /** What is still missing, as instructions; empty when ready. */
  readonly todo: readonly string[];
}

const has = (text: string | undefined): boolean => Boolean(text?.trim());

/** A search counts when it was run, and what was pasted (if anything) reads as results. */
const isSearched = (done: boolean | undefined, output: string | undefined): boolean =>
  done === true && (!has(output) || parseScan(output!).mentions > 0);

/** What the second search proves; null until it was run and can be read. */
export const removalVerdict = (
  feature: GraveyardFeature,
): { readonly clean: boolean; readonly text: string } | null => {
  if (!isSearched(feature.finalScanDone, feature.finalScan)) return null;
  const { kept, left } = splitFinalScan(feature);
  if (left.length)
    return {
      clean: false,
      text:
        left.length === 1 ? '1 file still mentions it.' : `${left.length} files still mention it.`,
    };
  return {
    clean: true,
    text: kept.length
      ? `Clean, apart from ${kept.length} ${kept.length === 1 ? 'file' : 'files'} you kept on purpose.`
      : 'Clean: nothing mentions it any more.',
  };
};

/** Plans saved before searches existed, with every box ticked, stay finished. */
const isOldRetired = (feature: GraveyardFeature): boolean =>
  feature.scanDone === undefined &&
  feature.reason === undefined &&
  [...REMOVAL_CHECKS, VERIFY_CHECK].every(({ id }) => feature.checks.includes(id));

export const graveyardStages = (feature: GraveyardFeature): GraveyardStage[] => {
  const old = isOldRetired(feature);
  const keep = feature.decision === 'keep';
  const stage = (
    id: GraveyardStageId,
    label: string,
    checks: readonly (readonly [boolean, string])[],
  ): GraveyardStage => {
    const todo = old ? [] : checks.filter(([ok]) => !ok).map(([, text]) => text);
    return { id, label, ready: todo.length === 0, todo };
  };
  const planning = [
    stage('find', 'Find it', [
      [
        isSearched(feature.scanDone, feature.scan),
        'Run the search and paste the result, or say it found nothing.',
      ],
    ]),
    stage(
      'decide',
      'Decide',
      keep
        ? [[has(feature.reason), 'Write why it stays.']]
        : [
            [has(feature.reason), 'Write why it goes, so nobody wonders later.'],
            [has(feature.mustKeep), 'Write what must still work afterwards.'],
            [has(feature.restorePoint), 'Record the commit or tag that brings it back.'],
            [
              feature.decision !== 'archive' || has(feature.archivePath),
              'Say where the archive copy goes.',
            ],
          ],
    ),
  ];
  if (keep) return planning;
  const left = leftovers(feature).length;
  return [
    ...planning,
    stage(
      'remove',
      'Remove',
      REMOVAL_CHECKS.map(({ id, label }) => [feature.checks.includes(id), label] as const),
    ),
    stage('verify', 'Verify', [
      [
        isSearched(feature.finalScanDone, feature.finalScan),
        'Run the same search again and paste the result, or say it found nothing.',
      ],
      [
        left === 0,
        `${left} ${left === 1 ? 'file still mentions' : 'files still mention'} it. Remove the mention, or mark the file as kept on purpose.`,
      ],
      [feature.checks.includes(VERIFY_CHECK.id), VERIFY_CHECK.label],
    ]),
  ];
};

export type GraveyardStatus = 'planning' | 'removing' | 'retired' | 'kept';

export const GRAVEYARD_STATUS: Record<GraveyardStatus, { label: string; tag: string }> = {
  planning: { label: 'Planning', tag: 'ac' },
  removing: { label: 'Ready to remove', tag: 'tu' },
  retired: { label: 'Retired', tag: 'ok' },
  kept: { label: 'Kept', tag: 'ok' },
};

export const graveyardStatus = (feature: GraveyardFeature): GraveyardStatus => {
  const stages = graveyardStages(feature);
  if (stages.every(({ ready }) => ready)) return feature.decision === 'keep' ? 'kept' : 'retired';
  return stages[0]!.ready && stages[1]!.ready ? 'removing' : 'planning';
};

/** The first stage still to do, or the last one. */
export const currentStage = (feature: GraveyardFeature): GraveyardStageId => {
  const stages = graveyardStages(feature);
  return (stages.find(({ ready }) => !ready) ?? stages.at(-1)!).id;
};

/** The request for the learner's AI tool; '' for a feature that stays. */
export const retirementPrompt = (feature: GraveyardFeature): string => {
  if (feature.decision === 'keep') return '';
  const { files } = parseScan(feature.scan ?? '');
  return [
    `Retire the "${feature.name}" feature from this project.`,
    ...(has(feature.reason) ? [`Reason: ${feature.reason!.trim()}`] : []),
    ...(has(feature.mustKeep) ? [`Must still work afterwards: ${feature.mustKeep!.trim()}`] : []),
    `Restore point: ${feature.restorePoint?.trim() || '[commit or tag]'}`,
    '',
    ...(files.length
      ? [
          'My search found it in these files:',
          ...files.map(
            (file) =>
              `- ${file.path} (${file.lines.length === 1 ? 'line' : 'lines'} ${file.lines.map(({ line }) => line).join(', ')})`,
          ),
          '',
        ]
      : []),
    feature.decision === 'archive'
      ? `First copy its files to ${feature.archivePath.trim() || '[archive folder outside the project]'}, then remove them from the project.`
      : 'Remove it completely. There is no archive copy, so the restore point is the only way back.',
    '',
    'Work in this order:',
    '1. Before changing anything, check my list and add what a text search misses: imports, routes, styles, tests, database tables, packages and environment variables.',
    '2. Show me the plan: what you will delete, what you will edit, and what is shared and must stay. Wait for my approval.',
    '3. Make the change. Do not touch unrelated code. Do not drop a database table or delete stored data: list those steps for me.',
    '4. Run the tests and the build, and show me the output.',
    `5. Run this and explain every line it still finds: ${searchCommand(feature) || 'a search for the feature name'}`,
  ].join('\n');
};

/** The record of a retired (or kept) feature, for the project's notes. */
export const retirementRecord = (feature: GraveyardFeature): string => {
  const kept = splitFinalScan(feature).kept.map(({ path }) => path);
  const removed = feature.decision !== 'keep';
  const line = (label: string, text: string | undefined, show = true): string[] =>
    show && has(text) ? [`- ${label}: ${text!.trim()}`] : [];
  return [
    `## ${feature.name}`,
    '',
    `- Decision: ${{ archive: 'Archived', delete: 'Deleted', keep: 'Kept' }[feature.decision]}`,
    ...line('Why', feature.reason),
    ...line('Must still work', feature.mustKeep, removed),
    ...line('Bring it back from', feature.restorePoint, removed),
    ...line('Archive copy', feature.archivePath, feature.decision === 'archive'),
    ...line('Still mentioned on purpose in', kept.join(', '), removed),
    '',
  ].join('\n');
};
