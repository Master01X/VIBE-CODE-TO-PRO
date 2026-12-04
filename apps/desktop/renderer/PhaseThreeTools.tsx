import { useState } from 'react';
import { SPEC_PACK_ARTIFACTS, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import { readSavedConversation, SpecPackAiConversation } from './SpecPackAiConversation.js';
import {
  buildInterviewScoreSubmission,
  CLIENT_INTERVIEW_RUBRIC,
  hasPassingInterviewScore,
  SpecPackInterviewScoring,
  TUTOR_INTERVIEW_RUBRIC,
} from './SpecPackInterviewScoring.js';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import type { TutorTestApi } from './tutor-test.js';
import type { ScorerTestApi } from './scorer-test.js';
import './phase-three-tools.css';
import { SpecPackTool } from './SpecPackToolFrame.js';

const artifactTitles = {
  pipelineSheet: 'Pipeline sheet',
  prd: 'PRD',
  storiesAndFlow: 'Stories and flow',
  mvpList: 'MVP list',
  schemaSql: 'Schema',
  architecture: 'Architecture one-pager',
  wireframes: 'Wireframes',
  interview: 'Interview and summary',
} as const;

const artifactGuidance = {
  pipelineSheet: 'Problem, audience, core feature, scope, and success criteria.',
  prd: 'Summary, users, must-haves, nice-to-haves, out of scope, and risks.',
  storiesAndFlow: 'User stories, screens, primary actions, and the flow between them.',
  mvpList: 'Prioritized features, what stays in the MVP, and why the rest is cut.',
  schemaSql: 'Entities, relationships, key fields, and draft SQL schema.',
  architecture: 'Chosen stack, major parts, how they connect, and why they fit.',
  wireframes: 'Screen-by-screen wireframe notes and the actions each screen supports.',
  interview: 'Interview answers, discovered gaps, decisions, and the final spec summary.',
} as const;

const readField = (
  content: SpecPackToolScreenProps['content'],
  toolId: SpecPackToolId,
  field: string,
): string => content.toolSessions[toolId]?.[field] ?? '';

const updateField = (
  props: SpecPackToolScreenProps,
  toolId: SpecPackToolId,
  field: string,
  value: string,
): void => props.onChangeToolField(toolId, field, value);

const saveResult = (props: SpecPackToolScreenProps, toolId: SpecPackToolId, result: string): void =>
  props.onChangeToolField(toolId, 'result', result);

const pipelineFields = [
  { id: 'problem', label: 'Problem', question: 'Who exactly has this problem?' },
  { id: 'audience', label: 'Audience', question: 'Name one person you could talk to.' },
  { id: 'coreFeature', label: 'Core feature', question: 'What is the smallest useful action?' },
  { id: 'scope', label: 'Scope', question: 'What is explicitly out of scope?' },
  { id: 'success', label: 'Success', question: 'How will you know it worked?' },
] as const;

const buildPipelineResult = (values: Record<string, string>): string =>
  pipelineFields
    .flatMap(({ id, label }) => (values[id]?.trim() ? [`${label}: ${values[id].trim()}`] : []))
    .join('\n');

const prdFields = [
  { id: 'summary', label: 'Product summary', seed: 'coreFeature' },
  { id: 'users', label: 'Target users', seed: 'audience' },
  { id: 'problem', label: 'User problem', seed: 'problem' },
  { id: 'mustHave', label: 'Must-have behavior', seed: 'coreFeature' },
  { id: 'niceToHave', label: 'Nice-to-have behavior' },
  { id: 'outOfScope', label: 'Explicitly out of scope', seed: 'scope' },
  { id: 'risks', label: 'Risks and open questions' },
  { id: 'success', label: 'Measurable success criteria', seed: 'success' },
] as const;

const prdValue = (
  session: Record<string, string>,
  pipeline: Record<string, string>,
  field: { id: string; label: string; seed?: string },
): string => session[field.id] ?? (field.seed ? (pipeline[field.seed] ?? '') : '');

export const buildSpecPackPrd = (
  projectName: string,
  session: Record<string, string>,
  pipeline: Record<string, string>,
): string =>
  [
    `# ${projectName.trim() || 'Product requirements'}`,
    ...prdFields.flatMap((field) => {
      const value = prdValue(session, pipeline, field).trim();
      return value ? ['', `## ${field.label}`, '', value] : [];
    }),
  ].join('\n');

interface MvpFeature {
  id: string;
  name: string;
  value: string;
  effort: string;
  keep: boolean;
  reason: string;
}

const parseMvpFeatures = (raw: string): MvpFeature[] | null => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.every(
      (item): item is MvpFeature =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.value === 'string' &&
        typeof item.effort === 'string' &&
        typeof item.keep === 'boolean' &&
        typeof item.reason === 'string',
    )
      ? parsed
      : null;
  } catch {
    return null;
  }
};

export const buildMvpArtifact = (features: readonly MvpFeature[]): string => {
  const maximumKept = Math.ceil(features.length / 2);
  const kept = features.filter((feature) => feature.keep);
  const cut = features.filter((feature) => !feature.keep);
  const valid =
    features.length >= 2 &&
    kept.length > 0 &&
    kept.length <= maximumKept &&
    cut.every((feature) => feature.reason.trim());

  return [
    `# Minimum viable scope`,
    '',
    `Selection check: ${valid ? 'Ready for review' : 'Needs decisions'}`,
    `${kept.length} of ${features.length} features kept (maximum ${maximumKept}).`,
    '',
    '## Included',
    '',
    ...(kept.length
      ? kept.map(
          (feature) => `- ${feature.name} (value: ${feature.value}; effort: ${feature.effort})`,
        )
      : ['- No features selected.']),
    '',
    '## Deferred',
    '',
    ...(cut.length
      ? cut.map(
          (feature) =>
            `- ${feature.name} (value: ${feature.value}; effort: ${feature.effort}) — ${feature.reason.trim() || 'Reason required.'}`,
        )
      : ['- No features deferred.']),
  ].join('\n');
};

export const buildStoryFlowArtifact = (
  storyText: string,
  flowText: string,
  terminalText: string,
): string => {
  const stories = storyText
    .split('\n')
    .map((story) => story.trim())
    .filter(Boolean);
  const storyIssues = stories.filter((story) => !/^as a .+,?\s+i can .+ so that .+$/i.test(story));
  const rawTransitions = flowText
    .split('\n')
    .map((transition) => transition.trim())
    .filter(Boolean);
  const transitions = rawTransitions.flatMap((line) => {
    const parts = line.split('->').map((part) => part.trim());
    return parts.length === 3 && parts.every(Boolean)
      ? [{ from: parts[0]!, action: parts[1]!, to: parts[2]! }]
      : [];
  });
  const screens = new Set(transitions.flatMap(({ from, to }) => [from, to]));
  const outgoing = new Map<string, string[]>();
  for (const { from, to } of transitions) {
    outgoing.set(from, [...(outgoing.get(from) ?? []), to]);
  }
  const reachable = new Set<string>();
  const start = transitions[0]?.from;
  if (start) {
    const queue = [start];
    while (queue.length) {
      const current = queue.shift()!;
      if (reachable.has(current)) continue;
      reachable.add(current);
      queue.push(...(outgoing.get(current) ?? []));
    }
  }
  const terminals = new Set(
    terminalText
      .split(',')
      .map((screen) => screen.trim())
      .filter(Boolean),
  );
  const disconnected = [...screens].filter((screen) => !reachable.has(screen));
  const unmarkedEnds = [...screens].filter(
    (screen) => !outgoing.get(screen)?.length && !terminals.has(screen),
  );
  const unusedTerminals = [...terminals].filter((screen) => !screens.has(screen));
  const checks = [
    stories.length > 0 && storyIssues.length === 0
      ? 'Stories use the requested format.'
      : `${storyIssues.length || 'No'} user stories need the “As a…, I can…, so that…” format.`,
    rawTransitions.length > 0 && rawTransitions.length === transitions.length
      ? 'Every flow row has a source, action, and destination.'
      : 'Add transitions as “Screen A -> action -> Screen B”.',
    screens.size > 0 && disconnected.length === 0
      ? 'Every screen is reachable from the first flow screen.'
      : `Connect these screens to the start: ${disconnected.join(', ') || 'add a flow'}.`,
    unmarkedEnds.length === 0
      ? 'Every end screen is explicitly marked.'
      : `Mark end screens or add a next step: ${unmarkedEnds.join(', ')}.`,
    unusedTerminals.length === 0
      ? 'All marked end screens appear in the flow.'
      : `These marked end screens are not in the flow: ${unusedTerminals.join(', ')}.`,
  ];

  return [
    '# User stories and flow',
    '',
    '## User stories',
    '',
    ...(stories.length ? stories.map((story) => `- ${story}`) : ['- No stories drafted.']),
    '',
    '## Screen transitions',
    '',
    ...(transitions.length
      ? transitions.map(({ from, action, to }) => `- ${from} — ${action} → ${to}`)
      : ['- No transitions drafted.']),
    '',
    `End screens: ${[...terminals].join(', ') || 'none marked'}`,
    '',
    '## Coverage checks',
    '',
    ...checks.map((check) => `- ${check}`),
  ].join('\n');
};

export const PhaseThreePipelineTools = (props: SpecPackToolScreenProps) => {
  const toolId = 'idea-to-spec';
  const [activeStep, setActiveStep] = useState(0);
  const values = props.content.toolSessions[toolId] ?? {};
  const prdSession = props.content.toolSessions['prd-builder'] ?? {};
  const mvpSession = props.content.toolSessions['mvp-cutter'] ?? {};
  const currentStep = pipelineFields[activeStep] ?? pipelineFields[0];
  const savedMvpFeatures = parseMvpFeatures(mvpSession.features ?? '');
  const seededMvpFeatures = [
    ...prdValue(prdSession, values, prdFields[3]!).split('\n'),
    ...prdValue(prdSession, values, prdFields[4]!).split('\n'),
  ]
    .map((name) => name.replace(/^\s*[-*]\s*/, '').trim())
    .filter(Boolean)
    .map((name, index): MvpFeature => ({
      id: `feature-${index + 1}`,
      name,
      value: index === 0 ? 'High' : 'Medium',
      effort: 'Medium',
      keep: false,
      reason: '',
    }));
  const features = savedMvpFeatures ?? seededMvpFeatures;
  const selectedCount = features.filter((feature) => feature.keep).length;

  const updatePipeline = (field: (typeof pipelineFields)[number]['id'], value: string): void => {
    const nextValues = { ...values, [field]: value };
    updateField(props, toolId, field, value);
    saveResult(props, toolId, buildPipelineResult(nextValues));
    props.onChangeOutput('pipelineSheet', buildPipelineResult(nextValues));
  };

  const updatePrd = (field: (typeof prdFields)[number]['id'], value: string): void => {
    const nextSession = { ...prdSession, [field]: value };
    const result = buildSpecPackPrd(props.content.projectName, nextSession, values);
    updateField(props, 'prd-builder', field, value);
    saveResult(props, 'prd-builder', result);
    props.onChangeOutput('prd', result);
  };

  const saveMvpFeatures = (nextFeatures: MvpFeature[]): void => {
    const result = buildMvpArtifact(nextFeatures);
    updateField(props, 'mvp-cutter', 'features', JSON.stringify(nextFeatures));
    saveResult(props, 'mvp-cutter', result);
    props.onChangeOutput('mvpList', result);
  };

  const updateMvpFeature = (id: string, patch: Partial<MvpFeature>): void => {
    saveMvpFeatures(
      features.map((feature) => (feature.id === id ? { ...feature, ...patch } : feature)),
    );
  };

  const [featureDraft, setFeatureDraft] = useState('');
  const addMvpFeature = (): void => {
    const name = featureDraft.trim();
    if (!name) return;
    const nextFeatures = [
      ...features,
      {
        id: `feature-${Date.now()}`,
        name,
        value: 'Medium',
        effort: 'Medium',
        keep: false,
        reason: '',
      },
    ];
    saveMvpFeatures(nextFeatures);
    setFeatureDraft('');
  };

  const storySession = props.content.toolSessions['user-stories-flow'] ?? {};
  const story = storySession.story ?? '';
  const flow = storySession.flow ?? '';
  const terminalScreens = storySession.terminalScreens ?? '';
  const storyResult = buildStoryFlowArtifact(story, flow, terminalScreens);
  const updateStoryField = (field: 'story' | 'flow' | 'terminalScreens', value: string): void => {
    const next = { ...storySession, [field]: value };
    const result = buildStoryFlowArtifact(
      next.story ?? '',
      next.flow ?? '',
      next.terminalScreens ?? '',
    );
    updateField(props, 'user-stories-flow', field, value);
    saveResult(props, 'user-stories-flow', result);
    props.onChangeOutput('storiesAndFlow', result);
  };

  return (
    <div className="spec-pack-phase-content">
      <div className="g2 p3-pipeline-row">
        <SpecPackTool toolId="idea-to-spec">
          <section className="pn" aria-labelledby="p3-pipeline-heading">
            <header className="ph">
              <h2 className="h2" id="p3-pipeline-heading">
                Idea to Spec Pipeline
              </h2>
              <span className="tag">Output: Pipeline sheet</span>
            </header>
            <div className="pb">
              <div className="r wr" aria-label="Pipeline steps">
                {pipelineFields.map((step, index) => (
                  <button
                    className={`tag p3-step${index === activeStep ? ' ac' : ''}`}
                    type="button"
                    key={step.id}
                    aria-pressed={index === activeStep}
                    onClick={() => setActiveStep(index)}
                  >
                    {index + 1} {step.label}
                  </button>
                ))}
              </div>
              <label className="c">
                <span className="lbl">{currentStep.question}</span>
                <textarea
                  className="in"
                  rows={3}
                  maxLength={8_000}
                  value={values[currentStep.id] ?? ''}
                  onChange={(event) => updatePipeline(currentStep.id, event.currentTarget.value)}
                  aria-label={currentStep.question}
                  placeholder="Write a specific answer…"
                />
              </label>
              <p className="msg tu">
                Narrow the idea before adding features. Your answers are saved in the Pipeline
                sheet.
              </p>
              <div className="g2 p3-clarity">
                <div className="card c">
                  <span className="lbl">Problem clarity</span>
                  <span className="sm mu">
                    {values.problem?.trim() ? 'Captured' : 'Not answered'}
                  </span>
                </div>
                <div className="card c">
                  <span className="lbl">Audience specificity</span>
                  <span className="sm mu">
                    {values.audience?.trim() ? 'Captured' : 'Not answered'}
                  </span>
                </div>
              </div>
            </div>
            <footer className="ft">
              <span>Seeds every later tool this week</span>
              <span className="tag">Step {activeStep + 1} of 5</span>
            </footer>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="prd-builder">
          <section className="pn" aria-labelledby="p3-prd-heading">
            <header className="ph">
              <h2 className="h2" id="p3-prd-heading">
                One-page PRD Builder
              </h2>
              <span className="tag">Output: Product requirements</span>
            </header>
            <div className="pb">
              <p className="msg tu">
                Pipeline decisions seed this document. Refine them into a buildable, one-page brief;
                each edit updates the Spec Pack output.
              </p>
              <div className="g2">
                {prdFields.map((field) => (
                  <label className="c" key={field.id}>
                    <span className="lbl">{field.label}</span>
                    <textarea
                      className="in"
                      rows={field.id === 'summary' || field.id === 'problem' ? 2 : 3}
                      maxLength={1_500}
                      value={prdValue(prdSession, values, field)}
                      onChange={(event) => updatePrd(field.id, event.currentTarget.value)}
                      aria-label={field.label}
                      placeholder={`Describe ${field.label.toLowerCase()} for this project…`}
                    />
                  </label>
                ))}
              </div>
              <div className="p3-prd-preview">
                <span className="lbl">Live PRD output</span>
                <pre className="code p3-sql-preview">
                  {buildSpecPackPrd(props.content.projectName, prdSession, values)}
                </pre>
              </div>
            </div>
          </section>
        </SpecPackTool>
      </div>

      <SpecPackTool toolId="user-stories-flow">
        <section className="pn" aria-labelledby="p3-stories-heading">
          <header className="ph">
            <h2 className="h2" id="p3-stories-heading">
              User Stories and Flow Mapper
            </h2>
            <span className="tag">Output: Stories and flow</span>
          </header>
          <div className="pb p3-story-layout">
            <div className="c p3-story-list">
              <label className="c">
                <span className="lbl">User stories · one per line</span>
                <span className="sm mu">As a [user], I can [action] so that [outcome].</span>
                <textarea
                  className="in"
                  rows={6}
                  maxLength={8_000}
                  value={story}
                  onChange={(event) => updateStoryField('story', event.currentTarget.value)}
                  aria-label="User stories"
                  placeholder="As a gardener, I can record watering so that I know which plants need care."
                />
              </label>
              <label className="c">
                <span className="lbl">Screen flow · one transition per line</span>
                <span className="sm mu">Format: Screen A -&gt; action -&gt; Screen B</span>
                <textarea
                  className="in"
                  rows={5}
                  maxLength={8_000}
                  value={flow}
                  onChange={(event) => updateStoryField('flow', event.currentTarget.value)}
                  aria-label="Screen transitions"
                  placeholder={
                    'Plant list -> select plant -> Plant detail\nPlant detail -> mark watered -> Confirmation'
                  }
                />
              </label>
              <label className="c">
                <span className="lbl">End screens</span>
                <span className="sm mu">Comma-separated screens where a journey can finish.</span>
                <input
                  className="in"
                  value={terminalScreens}
                  onChange={(event) =>
                    updateStoryField('terminalScreens', event.currentTarget.value)
                  }
                  aria-label="End screens"
                  placeholder="Confirmation"
                />
              </label>
              <pre className="code p3-sql-preview" aria-live="polite">
                {storyResult}
              </pre>
            </div>
            <div className="c">
              <span className="lbl">Flow validation</span>
              <p className="msg tu">
                Every row is parsed as a source screen, an action, and a destination. The first
                source is the entry point; disconnected screens and unmarked endings are reported.
              </p>
              <span className={`tag${story.trim() ? ' ok' : ' ac'}`} aria-live="polite">
                {story.trim() ? 'Stories drafted' : 'Stories required'}
              </span>
              <span className="sm mu">
                Add user stories that cover each must-have behavior in the PRD.
              </span>
            </div>
          </div>
        </section>
      </SpecPackTool>

      <SpecPackTool toolId="mvp-cutter">
        <section className="pn" aria-labelledby="p3-mvp-heading">
          <header className="ph">
            <h2 className="h2" id="p3-mvp-heading">
              MVP Cutter
            </h2>
            <span className="tag">Output: Prioritized MVP</span>
          </header>
          <div className="pb c">
            <p className="msg tu">
              Features start from the PRD. Rank value and effort, keep no more than half, and
              explain why each deferred feature can wait.
            </p>
            <div className="r wr">
              <span
                className={`tag${selectedCount <= Math.ceil(features.length / 2) ? ' ok' : ' er'}`}
              >
                Keep {selectedCount} of {features.length} · maximum {Math.ceil(features.length / 2)}
              </span>
              <span className="tag">
                {features.filter((feature) => !feature.keep && feature.reason.trim()).length} cuts
                justified
              </span>
            </div>
            {features.length === 0 ? (
              <p className="msg">
                Add must-have and nice-to-have behavior to the PRD before prioritizing features.
              </p>
            ) : (
              <div className="c">
                {features.map((feature) => (
                  <article className="card c" key={feature.id}>
                    <div className="r wr">
                      <strong className="sp">{feature.name}</strong>
                      <label className="c">
                        <span className="sm mu">Value</span>
                        <select
                          className="in"
                          aria-label={`Value of ${feature.name}`}
                          value={feature.value}
                          onChange={(event) =>
                            updateMvpFeature(feature.id, { value: event.currentTarget.value })
                          }
                        >
                          {['High', 'Medium', 'Low'].map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                      <label className="c">
                        <span className="sm mu">Effort</span>
                        <select
                          className="in"
                          aria-label={`Effort for ${feature.name}`}
                          value={feature.effort}
                          onChange={(event) =>
                            updateMvpFeature(feature.id, { effort: event.currentTarget.value })
                          }
                        >
                          {['Low', 'Medium', 'High'].map((effort) => (
                            <option key={effort}>{effort}</option>
                          ))}
                        </select>
                      </label>
                      <label className="r">
                        <input
                          type="checkbox"
                          checked={feature.keep}
                          aria-label={`Keep ${feature.name} in the MVP`}
                          onChange={(event) =>
                            updateMvpFeature(feature.id, { keep: event.currentTarget.checked })
                          }
                        />
                        Keep
                      </label>
                      <button
                        className="bt sm"
                        type="button"
                        aria-label={`Remove ${feature.name}`}
                        onClick={() =>
                          saveMvpFeatures(features.filter((item) => item.id !== feature.id))
                        }
                      >
                        Remove
                      </button>
                    </div>
                    {!feature.keep && (
                      <label className="c">
                        <span className="sm mu">Why can this wait?</span>
                        <input
                          className="in"
                          value={feature.reason}
                          aria-label={`Reason for deferring ${feature.name}`}
                          onChange={(event) =>
                            updateMvpFeature(feature.id, { reason: event.currentTarget.value })
                          }
                          placeholder="Explain what is lost and why the core product still works…"
                        />
                      </label>
                    )}
                  </article>
                ))}
              </div>
            )}
            <form
              className="r"
              onSubmit={(event) => {
                event.preventDefault();
                addMvpFeature();
              }}
            >
              <input
                className="in"
                aria-label="New MVP feature"
                value={featureDraft}
                onChange={(event) => setFeatureDraft(event.currentTarget.value)}
                placeholder="Add a feature from the PRD…"
              />
              <button className="bt" type="submit" disabled={!featureDraft.trim()}>
                Add feature
              </button>
            </form>
            <pre className="code p3-sql-preview">{buildMvpArtifact(features)}</pre>
          </div>
        </section>
      </SpecPackTool>
    </div>
  );
};

const defaultBlocks = ['Header', 'List', 'Card', 'Form', 'Button'];

const flowScreenNames = (flow: string): string[] => {
  const screens = new Set<string>();
  for (const line of flow.split('\n')) {
    const parts = line.split('->').map((part) => part.trim());
    if (parts.length !== 3 || !parts.every(Boolean)) continue;
    screens.add(parts[0]!);
    screens.add(parts[2]!);
  }
  return [...screens];
};

interface ModelField {
  name: string;
  type: string;
  primaryKey: boolean;
  notNull: boolean;
  unique: boolean;
  reference: { table: string; field: string } | null;
}

interface ModelEntity {
  name: string;
  fields: ModelField[];
}

export const parseDataModel = (
  source: string,
): { entities: ModelEntity[]; errors: string[]; sql: string } => {
  const identifier = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  const allowedTypes = new Set(['TEXT', 'INTEGER', 'REAL', 'BOOLEAN', 'DATE', 'DATETIME']);
  const entities: ModelEntity[] = [];
  const errors: string[] = [];
  const tableNames = new Set<string>();

  source.split('\n').forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const separator = line.indexOf(':');
    const tableName = separator < 0 ? '' : line.slice(0, separator).trim();
    const rawFields = separator < 0 ? '' : line.slice(separator + 1).trim();
    if (!identifier.test(tableName)) {
      errors.push(`Line ${index + 1}: use a valid table name before “:”.`);
      return;
    }
    if (tableNames.has(tableName.toLowerCase())) {
      errors.push(`Line ${index + 1}: table “${tableName}” is defined more than once.`);
      return;
    }
    tableNames.add(tableName.toLowerCase());
    const fields: ModelField[] = [];
    for (const rawField of rawFields.split(',')) {
      const field = rawField.trim();
      if (!field) continue;
      const match = /^([a-zA-Z_][a-zA-Z0-9_]*)\s+([a-zA-Z]+)(.*)$/.exec(field);
      if (!match) {
        errors.push(`Line ${index + 1}: “${field}” needs a name and a supported data type.`);
        continue;
      }
      const [, name, rawType, rawConstraints] = match;
      const type = rawType!.toUpperCase();
      if (!allowedTypes.has(type)) {
        errors.push(`Line ${index + 1}: “${rawType}” is not a supported SQLite field type.`);
        continue;
      }
      let constraints = rawConstraints!.trim();
      const primaryKey = /\bPRIMARY\s+KEY\b/i.test(constraints);
      const notNull = /\bNOT\s+NULL\b/i.test(constraints);
      const unique = /\bUNIQUE\b/i.test(constraints);
      const referencesMatch =
        /\bREFERENCES\s+([a-zA-Z_][a-zA-Z0-9_]*)\(([a-zA-Z_][a-zA-Z0-9_]*)\)/i.exec(constraints);
      constraints = constraints
        .replace(/\bPRIMARY\s+KEY\b/i, '')
        .replace(/\bNOT\s+NULL\b/i, '')
        .replace(/\bUNIQUE\b/i, '')
        .replace(/\bREFERENCES\s+[a-zA-Z_][a-zA-Z0-9_]*\([a-zA-Z_][a-zA-Z0-9_]*\)/i, '')
        .trim();
      if (constraints) {
        errors.push(`Line ${index + 1}: unsupported constraint “${constraints}”.`);
        continue;
      }
      fields.push({
        name: name!,
        type,
        primaryKey,
        notNull,
        unique,
        reference: referencesMatch
          ? { table: referencesMatch[1]!, field: referencesMatch[2]! }
          : null,
      });
    }
    if (!fields.length)
      errors.push(`Line ${index + 1}: add at least one valid field to “${tableName}”.`);
    if (fields.filter((field) => field.primaryKey).length !== 1) {
      errors.push(`Line ${index + 1}: “${tableName}” needs exactly one PRIMARY KEY.`);
    }
    const fieldNames = new Set<string>();
    for (const field of fields) {
      if (fieldNames.has(field.name.toLowerCase())) {
        errors.push(`Line ${index + 1}: duplicate field “${field.name}” in “${tableName}”.`);
      }
      fieldNames.add(field.name.toLowerCase());
    }
    entities.push({ name: tableName, fields });
  });

  const entityByName = new Map(entities.map((entity) => [entity.name.toLowerCase(), entity]));
  for (const entity of entities) {
    for (const field of entity.fields) {
      if (!field.reference) continue;
      const target = entityByName.get(field.reference.table.toLowerCase());
      const targetField = target?.fields.find(
        (candidate) => candidate.name.toLowerCase() === field.reference?.field.toLowerCase(),
      );
      if (!targetField || (!targetField.primaryKey && !targetField.unique)) {
        errors.push(
          `${entity.name}.${field.name}: reference ${field.reference.table}(${field.reference.field}) must point to a primary key or unique field.`,
        );
      }
    }
  }

  const sql =
    entities.length && errors.length === 0
      ? [
          'PRAGMA foreign_keys = ON;',
          ...entities.map(
            (entity) =>
              `CREATE TABLE ${entity.name} (\n${entity.fields
                .map((field) => {
                  const constraints = [
                    field.primaryKey ? 'PRIMARY KEY' : '',
                    field.notNull ? 'NOT NULL' : '',
                    field.unique ? 'UNIQUE' : '',
                    field.reference
                      ? `REFERENCES ${field.reference.table}(${field.reference.field})`
                      : '',
                  ].filter(Boolean);
                  return `  ${field.name} ${field.type}${constraints.length ? ` ${constraints.join(' ')}` : ''}`;
                })
                .join(',\n')}\n);`,
          ),
        ].join('\n\n')
      : '';
  return { entities, errors, sql };
};

export const PhaseThreeDataTools = (props: SpecPackToolScreenProps) => {
  const entities = readField(props.content, 'data-modeler', 'entities');
  const [blockDraft, setBlockDraft] = useState('');
  const [screenDraft, setScreenDraft] = useState('');
  const savedActiveScreen = readField(props.content, 'wireframe-board', 'activeScreen');
  const wireframeSession = props.content.toolSessions['wireframe-board'] ?? {};
  const storyFlow = readField(props.content, 'user-stories-flow', 'flow');
  const savedScreens = (wireframeSession.screens ?? '')
    .split('\n')
    .map((screen) => screen.trim())
    .filter(Boolean);
  const screens = [...new Set([...savedScreens, ...flowScreenNames(storyFlow)])];
  const activeScreen = screens.includes(savedActiveScreen) ? savedActiveScreen : (screens[0] ?? '');
  const storedBlocks = readField(props.content, 'wireframe-board', `blocks-${activeScreen}`);
  const blocks = storedBlocks.split('\n').filter(Boolean);
  const model = parseDataModel(entities);
  const schemaResult = model.sql;

  const buildWireframeResult = (
    screenNames: string[],
    currentScreen = activeScreen,
    currentBlocks = blocks,
  ): string =>
    screenNames.length
      ? screenNames
          .map((screen) => {
            const screenBlocks =
              screen === currentScreen
                ? currentBlocks
                : (readField(props.content, 'wireframe-board', `blocks-${screen}`) || '')
                    .split('\n')
                    .filter(Boolean);
            return `${screen}:\n${screenBlocks.length ? screenBlocks.map((block) => `- ${block}`).join('\n') : '- No blocks added yet.'}`;
          })
          .join('\n\n')
      : 'Add screens in the flow mapper or create a screen below.';

  const updateEntities = (value: string): void => {
    updateField(props, 'data-modeler', 'entities', value);
    const nextModel = parseDataModel(value);
    const result = nextModel.errors.length
      ? nextModel.errors.map((error) => `- ${error}`).join('\n')
      : nextModel.sql || 'Add at least one entity to generate SQL.';
    saveResult(props, 'data-modeler', result);
    props.onChangeOutput('schemaSql', nextModel.sql);
  };

  const updateBlocks = (nextBlocks: string[]): void => {
    const value = nextBlocks.join('\n');
    updateField(props, 'wireframe-board', `blocks-${activeScreen}`, value);
    const result = buildWireframeResult(screens, activeScreen, nextBlocks);
    saveResult(props, 'wireframe-board', result);
    props.onChangeOutput('wireframes', result);
  };

  const selectWireframeScreen = (screen: string): void => {
    updateField(props, 'wireframe-board', 'activeScreen', screen);
  };

  const addWireframeScreen = (): void => {
    const screen = screenDraft.trim();
    if (!screen || screens.some((existing) => existing.toLowerCase() === screen.toLowerCase())) {
      return;
    }
    const nextScreens = [...screens, screen];
    updateField(props, 'wireframe-board', 'screens', nextScreens.join('\n'));
    updateField(props, 'wireframe-board', 'activeScreen', screen);
    const result = buildWireframeResult(nextScreens, screen, []);
    saveResult(props, 'wireframe-board', result);
    props.onChangeOutput('wireframes', result);
    setScreenDraft('');
  };

  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="data-modeler">
        <section className="pn" aria-labelledby="p3-modeler-heading">
          <header className="ph">
            <h2 className="h2" id="p3-modeler-heading">
              Data Modeler
            </h2>
            <div className="r wr">
              <span className="tag">Output: Relational schema</span>
              <span className={`tag${model.errors.length ? ' er' : model.sql ? ' ok' : ' ac'}`}>
                {model.sql
                  ? `${model.entities.length} valid tables`
                  : model.errors.length
                    ? `${model.errors.length} model issues`
                    : 'Define entities'}
              </span>
            </div>
          </header>
          <div className="pb p3-data-layout">
            <div className="p3-entity-board" aria-label="Entity relationship model">
              {model.entities.map((entity) => (
                <article className="p3-entity" key={entity.name}>
                  <strong>{entity.name}</strong>
                  {entity.fields.map((field) => (
                    <code key={field.name}>
                      {field.name} · {field.type}
                      {field.primaryKey ? ' · primary key' : ''}
                      {field.reference
                        ? ` · → ${field.reference.table}.${field.reference.field}`
                        : ''}
                    </code>
                  ))}
                </article>
              ))}
              {!model.entities.length && (
                <p className="mu">Your defined entities and relationships appear here.</p>
              )}
            </div>
            <div className="c">
              <span className="lbl">Entity definitions</span>
              <p className="sm mu">
                One table per line:{' '}
                <code>table: field TYPE PRIMARY KEY, ref_id TEXT REFERENCES parent(id)</code>.
                Allowed types: TEXT, INTEGER, REAL, BOOLEAN, DATE, DATETIME.
              </p>
              <label className="c">
                <span className="sm mu">Tables, fields, types, keys, and relationships</span>
                <textarea
                  className="in"
                  rows={8}
                  maxLength={8_000}
                  value={entities}
                  onChange={(event) => updateEntities(event.currentTarget.value)}
                  aria-label="Entity definitions"
                  placeholder={
                    'users: id TEXT PRIMARY KEY, email TEXT UNIQUE\norders: id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id)'
                  }
                />
              </label>
              {model.errors.length > 0 && (
                <div role="alert" className="c">
                  {model.errors.map((error) => (
                    <p className="msg er" key={error}>
                      {error}
                    </p>
                  ))}
                </div>
              )}
              <pre className="code p3-sql-preview">
                {schemaResult ||
                  'Valid SQL appears after each table and relationship passes checks.'}
              </pre>
            </div>
          </div>
        </section>
      </SpecPackTool>

      <SpecPackTool toolId="wireframe-board">
        <section className="pn" aria-labelledby="p3-wireframe-heading">
          <header className="ph">
            <h2 className="h2" id="p3-wireframe-heading">
              Wireframe Board
            </h2>
            <span className="tag">Output: Wireframe set</span>
          </header>
          <div className="pb p3-wireframe-layout">
            <div className="c p3-wireframe-blocks">
              <span className="lbl">Screens and blocks</span>
              <div className="r wr" role="group" aria-label="Wireframe screen">
                {screens.map((screen) => (
                  <button
                    className={`tag${screen === activeScreen ? ' ac' : ''}`}
                    type="button"
                    aria-pressed={screen === activeScreen}
                    key={screen}
                    onClick={() => selectWireframeScreen(screen)}
                  >
                    {screen}
                  </button>
                ))}
              </div>
              <form
                className="r"
                onSubmit={(event) => {
                  event.preventDefault();
                  addWireframeScreen();
                }}
              >
                <input
                  className="in"
                  value={screenDraft}
                  onChange={(event) => setScreenDraft(event.currentTarget.value)}
                  aria-label="New wireframe screen"
                  placeholder="Add a screen from your project"
                />
                <button
                  className="bt"
                  type="submit"
                  disabled={
                    !screenDraft.trim() ||
                    screens.some(
                      (screen) => screen.toLowerCase() === screenDraft.trim().toLowerCase(),
                    )
                  }
                >
                  Add screen
                </button>
              </form>
              <span className="sm mu">
                Add flow-mapped screens automatically or define another.
              </span>
              <span className="lbl">UI blocks for {activeScreen || 'the selected screen'}</span>
              {defaultBlocks.map((block) => (
                <button
                  className="card p3-block-button"
                  type="button"
                  key={block}
                  disabled={!activeScreen}
                  onClick={() => updateBlocks([...blocks, block])}
                >
                  {block}
                </button>
              ))}
              {!activeScreen && <p className="msg tu">Create a screen before adding UI blocks.</p>}
              <form
                className="r"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!blockDraft.trim() || !activeScreen) return;
                  updateBlocks([...blocks, blockDraft.trim()]);
                  setBlockDraft('');
                }}
              >
                <input
                  className="in"
                  value={blockDraft}
                  onChange={(event) => setBlockDraft(event.currentTarget.value)}
                  aria-label="New wireframe block"
                  placeholder="Name a project-specific UI block"
                />
                <button className="bt" type="submit" disabled={!blockDraft.trim() || !activeScreen}>
                  Add
                </button>
              </form>
            </div>
            <div className="p3-wireframe-canvas" aria-label="Wireframe screens">
              {screens.map((screen) => {
                const screenBlocks = (
                  readField(props.content, 'wireframe-board', `blocks-${screen}`) || ''
                )
                  .split('\n')
                  .filter(Boolean);
                return (
                  <div className="p3-wireframe-screen" key={screen}>
                    <span className="lbl">{screen}</span>
                    {screenBlocks.slice(0, 7).map((block, index) => (
                      <div className="p3-wireframe-element" key={`${block}-${index}`}>
                        <span>{block}</span>
                        {screen === activeScreen && (
                          <button
                            className="bt sm"
                            type="button"
                            aria-label={`Remove ${block} from ${screen}`}
                            onClick={() =>
                              updateBlocks(blocks.filter((_, blockIndex) => blockIndex !== index))
                            }
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    {!screenBlocks.length && <span className="sm mu">No blocks added.</span>}
                  </div>
                );
              })}
              {!screens.length && (
                <p className="msg tu">Create a screen or add transitions in the flow mapper.</p>
              )}
            </div>
            <div className="c">
              <span className="lbl">Checks</span>
              <span className="r">
                <span className={`cb${screens.length > 0 ? ' on' : ''}`} aria-hidden="true">
                  {screens.length > 0 ? '✓' : ''}
                </span>
                Project screens defined
              </span>
              <span className="r">
                <span
                  className={`cb${
                    screens.length > 0 &&
                    screens.every((screen) => {
                      const screenBlocks =
                        screen === activeScreen
                          ? blocks
                          : (readField(props.content, 'wireframe-board', `blocks-${screen}`) || '')
                              .split('\n')
                              .filter(Boolean);
                      return screenBlocks.length > 0;
                    })
                      ? ' on'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  {screens.length > 0 &&
                  screens.every((screen) => {
                    const screenBlocks =
                      screen === activeScreen
                        ? blocks
                        : (readField(props.content, 'wireframe-board', `blocks-${screen}`) || '')
                            .split('\n')
                            .filter(Boolean);
                    return screenBlocks.length > 0;
                  })
                    ? '✓'
                    : ''}
                </span>
                Every project screen has a block
              </span>
              <pre className="code p3-sql-preview">{buildWireframeResult(screens)}</pre>
            </div>
          </div>
        </section>
      </SpecPackTool>
    </div>
  );
};

const stackLayers = {
  Frontend: [
    { name: 'Plain HTML, CSS, JS', does: 'Pages with no build step', learning: 'Low', ai: 'High' },
    { name: 'React', does: 'Component-based UIs', learning: 'Medium', ai: 'Very high' },
    { name: 'Next.js', does: 'React plus routing and server code', learning: 'Medium', ai: 'High' },
    { name: 'Vue', does: 'Approachable component UIs', learning: 'Low to medium', ai: 'High' },
  ],
  Backend: [
    { name: 'Node.js', does: 'JavaScript server code', learning: 'Medium', ai: 'High' },
    {
      name: 'Python API',
      does: 'A separate service for data and rules',
      learning: 'Medium',
      ai: 'High',
    },
    {
      name: 'Hosted backend',
      does: 'Managed data and auth services',
      learning: 'Low to medium',
      ai: 'High',
    },
  ],
  Database: [
    { name: 'SQLite', does: 'A local relational database', learning: 'Low', ai: 'High' },
    {
      name: 'Postgres',
      does: 'A relational database for deployed apps',
      learning: 'Medium',
      ai: 'Very high',
    },
    {
      name: 'Document store',
      does: 'Flexible document-shaped records',
      learning: 'Medium',
      ai: 'High',
    },
  ],
  Auth: [
    { name: 'Managed provider', does: 'Sign-in and account recovery', learning: 'Low', ai: 'High' },
    { name: 'Custom auth', does: 'Your app owns identity security', learning: 'High', ai: 'High' },
  ],
  Hosting: [
    { name: 'Static hosting', does: 'Serves frontend files', learning: 'Low', ai: 'High' },
    { name: 'App platform', does: 'Runs server and frontend code', learning: 'Medium', ai: 'High' },
  ],
  Extras: [
    { name: 'Queue', does: 'Schedules work outside a request', learning: 'High', ai: 'Medium' },
    {
      name: 'Payments',
      does: 'Processes checkout through a provider',
      learning: 'High',
      ai: 'High',
    },
  ],
} as const;

const layerNames = Object.keys(stackLayers) as (keyof typeof stackLayers)[];

const stackDecisionCategories = [
  'Frontend',
  'Backend',
  'Database',
  'Auth',
  'Hosting',
  'Payments',
] as const;

type StackDecisionCategory = (typeof stackDecisionCategories)[number];
type StackDecision = { category: StackDecisionCategory; choice: string; why: string };

export const buildArchitectureOnePager = (
  projectName: string,
  productSummary: string,
  dataFlow: string,
  decisions: readonly StackDecision[],
): string =>
  [
    `# ${projectName.trim() || 'Architecture one-pager'}`,
    '',
    '## Product goal',
    productSummary.trim() || 'Complete the project PRD before finalizing architecture.',
    '',
    '## Stack decisions',
    ...decisions.flatMap(({ category, choice, why }) => [
      `### ${category}`,
      choice.trim() ? choice.trim() : 'Decision needed.',
      why.trim() ? `Why this, not an alternative: ${why.trim()}` : 'Trade-off rationale needed.',
      '',
    ]),
    '## Data and request flow',
    dataFlow.trim() || 'Describe how a user action travels through the UI, services, and storage.',
  ].join('\n');

export const PhaseThreeStackTools = (props: SpecPackToolScreenProps) => {
  const savedLayer = readField(props.content, 'stack-explorer', 'layer');
  const [activeLayer, setActiveLayer] = useState<keyof typeof stackLayers>(
    layerNames.find((layer) => layer === savedLayer) ?? 'Frontend',
  );
  const [quizAnswer, setQuizAnswer] = useState(
    readField(props.content, 'stack-explorer', 'quizAnswer'),
  );
  const [dataFlow, setDataFlow] = useState(readField(props.content, 'stack-chooser', 'dataFlow'));
  const decisions = stackDecisionCategories.map((category) => ({
    category,
    choice: readField(props.content, 'stack-chooser', `choice-${category.toLowerCase()}`),
    why: readField(props.content, 'stack-chooser', `why-${category.toLowerCase()}`),
  }));
  const productSummary =
    readField(props.content, 'prd-builder', 'summary') || props.content.outputs.prd;
  const architecture = buildArchitectureOnePager(
    props.content.projectName,
    productSummary,
    dataFlow,
    decisions,
  );
  const saveArchitecture = (
    nextDecisions: readonly StackDecision[] = decisions,
    nextDataFlow = dataFlow,
  ): void => {
    const result = buildArchitectureOnePager(
      props.content.projectName,
      productSummary,
      nextDataFlow,
      nextDecisions,
    );
    saveResult(props, 'stack-chooser', result);
    props.onChangeOutput('architecture', result);
  };

  const updateQuiz = (answer: string): void => {
    setQuizAnswer(answer);
    updateField(props, 'stack-explorer', 'quizAnswer', answer);
    saveResult(
      props,
      'stack-explorer',
      answer === 'Database'
        ? 'Quick check: correct — the database stores persistent application data.'
        : `Quick check: ${answer} is not the layer responsible for persistent application data.`,
    );
  };

  const updateLayer = (nextLayer: keyof typeof stackLayers): void => {
    setActiveLayer(nextLayer);
    updateField(props, 'stack-explorer', 'layer', nextLayer);
    const result = `Selected layer: ${nextLayer}`;
    saveResult(props, 'stack-explorer', result);
  };

  const updateStackChoice = (category: StackDecisionCategory, value: string): void => {
    const field = `choice-${category.toLowerCase()}`;
    updateField(props, 'stack-chooser', field, value);
    saveArchitecture(
      decisions.map((decision) =>
        decision.category === category ? { ...decision, choice: value } : decision,
      ),
    );
  };

  const updateStackReason = (category: StackDecisionCategory, value: string): void => {
    const field = `why-${category.toLowerCase()}`;
    updateField(props, 'stack-chooser', field, value);
    saveArchitecture(
      decisions.map((decision) =>
        decision.category === category ? { ...decision, why: value } : decision,
      ),
    );
  };

  const updateDataFlow = (value: string): void => {
    setDataFlow(value);
    updateField(props, 'stack-chooser', 'dataFlow', value);
    saveArchitecture(decisions, value);
  };

  return (
    <div className="spec-pack-phase-content">
      <SpecPackTool toolId="stack-explorer">
        <>
          <section className="pn" aria-labelledby="p3-stack-explorer-heading">
            <header className="ph">
              <h2 className="h2" id="p3-stack-explorer-heading">
                Layer cards
              </h2>
              <div className="r wr" role="group" aria-label="Technology layer">
                {layerNames.map((layer) => (
                  <button
                    className={`tag${activeLayer === layer ? ' ac' : ''}`}
                    type="button"
                    aria-pressed={activeLayer === layer}
                    key={layer}
                    onClick={() => updateLayer(layer)}
                  >
                    {layer}
                  </button>
                ))}
              </div>
            </header>
            <div className="pb">
              <div className="g4 p3-stack-cards">
                {stackLayers[activeLayer].map(({ name, does, learning, ai }) => (
                  <article className="card c" key={name}>
                    <strong>{name}</strong>
                    <span className="sm mu">Does: {does}</span>
                    <span className="sm">
                      Learning curve: {learning} · AI familiarity: {ai}
                    </span>
                    <span className="sm mu">Research current costs and docs before choosing.</span>
                  </article>
                ))}
              </div>
            </div>
          </section>
          <section className="pn">
            <header className="ph">
              <h2 className="h2">Knowledge check</h2>
              <span className="tag">Local practice</span>
            </header>
            <div className="pb">
              <p className="b">Which layer stores data permanently?</p>
              {['Frontend', 'Database', 'Auth'].map((answer) => (
                <button
                  className={`card p3-answer${quizAnswer === answer ? ' on' : ''}`}
                  type="button"
                  aria-pressed={quizAnswer === answer}
                  key={answer}
                  onClick={() => updateQuiz(answer)}
                >
                  {answer}
                </button>
              ))}
              {quizAnswer && (
                <p className={`msg${quizAnswer === 'Database' ? ' ok' : ' tu'}`} role="status">
                  {quizAnswer === 'Database'
                    ? 'Correct: the database stores persistent application data.'
                    : 'Not quite: the database stores persistent application data.'}
                </p>
              )}
            </div>
          </section>
        </>
      </SpecPackTool>

      <SpecPackTool toolId="stack-chooser">
        <>
          <div className="g2 p3-stack-comparison">
            <section className="pn">
              <header className="ph">
                <h2 className="h2">Project requirements</h2>
              </header>
              <div className="pb c">
                <p className="sm mu">
                  These decisions should fit the PRD rather than a preset recipe.
                </p>
                <pre className="code p3-sql-preview">
                  {productSummary || 'Write the product summary in the PRD Builder first.'}
                </pre>
              </div>
            </section>
            <section className="pn">
              <header className="ph">
                <h2 className="h2">Decision readiness</h2>
                <span className="tag">
                  {
                    decisions.filter((decision) => decision.choice.trim() && decision.why.trim())
                      .length
                  }{' '}
                  of {decisions.length} justified
                </span>
              </header>
              <div className="pb c">
                <p className="msg tu">
                  Each layer needs a concrete choice and a reason that reflects the project's needs,
                  complexity, and alternatives.
                </p>
                <span className="sm mu">
                  A decision is ready when both its technology and trade-off rationale are recorded.
                </span>
              </div>
            </section>
          </div>
          <section className="pn" aria-labelledby="p3-stack-chooser-heading">
            <header className="ph">
              <h2 className="h2" id="p3-stack-chooser-heading">
                Stack decisions and architecture
              </h2>
              <div className="r wr">
                <span className="tag">Output: Architecture one-pager</span>
                <span className="tag">
                  {
                    decisions.filter((decision) => decision.choice.trim() && decision.why.trim())
                      .length
                  }{' '}
                  of 6 decisions justified
                </span>
              </div>
            </header>
            <div className="pb">
              <div className="p3-table-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Choice</th>
                      <th>Why this, why not the alternative</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stackDecisionCategories.map((category) => (
                      <tr key={category}>
                        <td>{category}</td>
                        <td>
                          <input
                            className="in p3-choice-input"
                            aria-label={`${category} choice`}
                            value={readField(
                              props.content,
                              'stack-chooser',
                              `choice-${category.toLowerCase()}`,
                            )}
                            placeholder="Choose a technology or service"
                            maxLength={300}
                            onChange={(event) =>
                              updateStackChoice(category, event.currentTarget.value)
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="in p3-choice-input"
                            aria-label={`Why ${category}`}
                            value={readField(
                              props.content,
                              'stack-chooser',
                              `why-${category.toLowerCase()}`,
                            )}
                            placeholder="Explain the trade-off"
                            maxLength={1_000}
                            onChange={(event) => {
                              updateStackReason(category, event.currentTarget.value);
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="sm mu">
                Do not choose a service just because it is familiar. Check current documentation,
                cost, maintenance, security, and how the decision supports this PRD.
              </p>
              <label className="c">
                <span className="lbl">End-to-end data flow</span>
                <span className="sm mu">
                  Describe the path from a primary user action through the interface, application
                  logic, external services, and stored data.
                </span>
                <textarea
                  className="in"
                  rows={4}
                  maxLength={4_000}
                  value={dataFlow}
                  onChange={(event) => updateDataFlow(event.currentTarget.value)}
                  aria-label="End-to-end data flow"
                  placeholder="User action → UI → application/API → data store; note external services and response."
                />
              </label>
              <pre className="code p3-sql-preview">{architecture}</pre>
            </div>
          </section>
        </>
      </SpecPackTool>
    </div>
  );
};

export const PhaseThreeInterviewTools = (
  props: SpecPackToolScreenProps & {
    onExport: () => void;
    onPass: () => void;
    readyToPass: boolean;
    tutorApi: TutorTestApi;
    scorerApi: ScorerTestApi;
  },
) => {
  const projectName = props.content.projectName;
  const summary = props.content.outputs.interview;
  const completedOutputs = Object.values(props.content.outputs).filter((value) =>
    value.trim(),
  ).length;
  const clientProfile = readField(props.content, 'client-interview', 'profile');
  const tutorInterview = props.content.toolSessions['tutor-interview'];
  const clientInterview = props.content.toolSessions['client-interview'];
  const tutorMessages = readSavedConversation(tutorInterview?.conversation);
  const clientMessages = readSavedConversation(clientInterview?.conversation);
  const firstTutorQuestionIndex = tutorMessages.findIndex(
    (message) => message.role === 'assistant',
  );
  const tutorAnswers =
    firstTutorQuestionIndex < 0
      ? []
      : tutorMessages
          .slice(firstTutorQuestionIndex + 1)
          .filter((message) => message.role === 'user');
  const tutorSubmission = buildInterviewScoreSubmission(tutorMessages, 'interviewer');
  const clientSubmission = buildInterviewScoreSubmission(
    clientMessages,
    'interviewee',
    clientProfile,
  );
  const tutorPassed = hasPassingInterviewScore(
    tutorInterview,
    TUTOR_INTERVIEW_RUBRIC,
    tutorSubmission,
  );
  const clientPassed = hasPassingInterviewScore(
    clientInterview,
    CLIENT_INTERVIEW_RUBRIC,
    clientSubmission,
  );
  const clientInterviewDisabledReason = !tutorPassed
    ? 'Pass the Tutor interview and make any requested corrections before continuing.'
    : !clientProfile.trim()
      ? 'Add a client profile before starting the interview.'
      : '';
  const review = readSavedConversation(
    props.content.toolSessions['spec-pack-review']?.conversation,
  );
  const generatedSummary = readSavedConversation(
    props.content.toolSessions['final-spec-summary']?.conversation,
  );
  const hasReview = review.some((message) => message.role === 'assistant');
  const hasGeneratedSummary = generatedSummary.some((message) => message.role === 'assistant');
  const passedAt = readField(props.content, 'spec-pack-review', 'passedAt');
  const allOutputsComplete = completedOutputs === SPEC_PACK_ARTIFACTS.length;

  return (
    <div className="spec-pack-phase-content">
      <div className="g2 p3-interview-row">
        <SpecPackTool toolId="tutor-interview">
          <section className="pn" aria-labelledby="p3-tutor-interview-heading">
            <header className="ph">
              <h2 className="h2" id="p3-tutor-interview-heading">
                Part A · The Tutor interviews you
              </h2>
              <span className="tag tu">Live Tutor</span>
            </header>
            <div className="pb">
              <p className="mu sm">
                The Tutor asks one discovery question at a time and saves the interview with this
                Spec Pack.
              </p>
              <SpecPackAiConversation
                api={props.tutorApi}
                content={props.content}
                toolId="tutor-interview"
                mode="interviewer"
                heading="Tutor discovery interview"
                submitLabel="Ask the Tutor"
                initialPrompt="Start by asking me one focused question about the problem this product should solve."
                onChangeToolField={props.onChangeToolField}
              />
              <SpecPackInterviewScoring
                api={props.scorerApi}
                content={props.content}
                onChangeToolField={props.onChangeToolField}
                toolId="tutor-interview"
                rubric={TUTOR_INTERVIEW_RUBRIC}
                mode="interviewer"
                submission={tutorSubmission}
                canScore={tutorAnswers.length > 0 && tutorMessages.at(-1)?.role === 'assistant'}
                disabledReason="Complete at least one Tutor question and answer before scoring."
                submitLabel="Finish interview and score"
              />
            </div>
          </section>
        </SpecPackTool>

        <SpecPackTool toolId="client-interview">
          <section className="pn" aria-labelledby="p3-client-interview-heading">
            <header className="ph">
              <h2 className="h2" id="p3-client-interview-heading">
                Part B · You interview a client
              </h2>
              <span className={`tag${tutorPassed ? ' tu' : ' ac'}`}>
                {tutorPassed ? 'Client simulation' : 'Complete Part A first'}
              </span>
            </header>
            <div className="pb">
              <label className="c">
                <span className="lbl">Client profile</span>
                <span className="sm mu">
                  Describe the fictional client and known needs. The simulation will not invent
                  unspecified facts.
                </span>
                <textarea
                  className="in"
                  rows={4}
                  maxLength={8_000}
                  aria-label="Client profile for interview simulation"
                  value={clientProfile}
                  disabled={!tutorPassed}
                  onChange={(event) =>
                    props.onChangeToolField(
                      'client-interview',
                      'profile',
                      event.currentTarget.value,
                    )
                  }
                  placeholder="Role, situation, goals, constraints, and facts the client knows…"
                />
              </label>
              <SpecPackAiConversation
                api={props.tutorApi}
                content={props.content}
                toolId="client-interview"
                mode="interviewee"
                heading="Client interview"
                submitLabel="Ask the client"
                initialPrompt=""
                inputPlaceholder="Ask the client a discovery question…"
                clientProfile={clientProfile}
                {...(clientInterviewDisabledReason && {
                  disabledReason: clientInterviewDisabledReason,
                })}
                onChangeToolField={props.onChangeToolField}
              />
              <SpecPackInterviewScoring
                api={props.scorerApi}
                content={props.content}
                onChangeToolField={props.onChangeToolField}
                toolId="client-interview"
                rubric={CLIENT_INTERVIEW_RUBRIC}
                mode="interviewee"
                submission={clientSubmission}
                canScore={
                  tutorPassed &&
                  clientProfile.trim().length > 0 &&
                  clientMessages.some((message) => message.role === 'user') &&
                  clientMessages.at(-1)?.role === 'assistant'
                }
                disabledReason="Ask the client at least one question and receive a response before scoring."
                submitLabel="Finish interview and score"
              />
            </div>
          </section>
        </SpecPackTool>
      </div>

      <SpecPackTool toolId="final-spec-summary">
        <section className="pn" aria-labelledby="p3-summary-heading">
          <header className="ph">
            <h2 className="h2" id="p3-summary-heading">
              Part C · Final spec summary
            </h2>
            <span className="tag">Output: Transcript and spec summary</span>
          </header>
          {!clientPassed && (
            <div className="msg tu" role="status">
              Pass the client interview and make any requested corrections to continue to the final
              summary and project review.
            </div>
          )}
          <fieldset className="pb p3-interview-gate" disabled={!clientPassed}>
            <div className="p3-summary-columns">
              <div className="c sp">
                <label className="c">
                  <span className="lbl">Yours</span>
                  <span className="sm mu">Project name</span>
                  <input
                    className="in"
                    maxLength={200}
                    value={projectName}
                    onChange={(event) => props.onChangeProjectName(event.currentTarget.value)}
                    aria-label="Project name"
                  />
                </label>
                <textarea
                  className="in p3-summary-input"
                  aria-label="Your final spec summary"
                  maxLength={32_000}
                  rows={5}
                  value={summary}
                  onChange={(event) => {
                    const nextSummary = event.currentTarget.value;
                    props.onChangeOutput('interview', nextSummary);
                    props.onChangeToolField('final-spec-summary', 'result', nextSummary);
                  }}
                  placeholder="Summarize what you learned, decisions made, and open questions."
                />
              </div>
              <div className="c sp">
                <SpecPackAiConversation
                  api={props.tutorApi}
                  content={props.content}
                  toolId="final-spec-summary"
                  mode="summarizer"
                  heading="AI-generated summary"
                  submitLabel="Generate AI summary"
                  initialPrompt="Draft a concise final product summary from the Spec Pack and saved interviews. Separate confirmed decisions from open questions and use only facts in the provided materials."
                  onChangeToolField={props.onChangeToolField}
                />
                <SpecPackAiConversation
                  api={props.tutorApi}
                  content={props.content}
                  toolId="spec-pack-review"
                  mode="critic"
                  heading="AI cross-artifact review"
                  submitLabel="Run review"
                  initialPrompt="Review the Spec Pack artifacts for gaps and contradictions. Cite the artifact and evidence for each finding. Do not rewrite anything or assign a score."
                  onChangeToolField={props.onChangeToolField}
                />
              </div>
            </div>
          </fieldset>
        </section>
      </SpecPackTool>

      <SpecPackTool toolId="spec-pack-review">
        <section className="pn" aria-labelledby="p3-spec-pack-heading">
          <header className="ph">
            <h2 className="h2" id="p3-spec-pack-heading">
              Project readiness review
            </h2>
            <div className="r wr">
              <span className={`tag${hasReview ? ' ok' : ''}`}>
                {hasReview ? 'Review completed' : 'Review required'}
              </span>
              <span className={`tag${hasGeneratedSummary ? ' ok' : ''}`}>
                {hasGeneratedSummary ? 'AI summary ready' : 'AI summary required'}
              </span>
              <span className="tag ac">{completedOutputs} of 8 outputs</span>
            </div>
          </header>
          <div className="pb p3-milestone-body">
            <div className="g2 p3-output-list" aria-label="Spec Pack outputs">
              {SPEC_PACK_ARTIFACTS.map(({ id }) => {
                const isComplete = props.content.outputs[id].trim().length > 0;
                return (
                  <details className="p3-output" key={id}>
                    <summary className="r p3-output-summary">
                      <span className={`cb${isComplete ? ' on' : ''}`} aria-hidden="true">
                        {isComplete ? '✓' : ''}
                      </span>
                      <span className="sp">{artifactTitles[id]}</span>
                      <span className="tag">{isComplete ? 'Draft added' : 'Not started'}</span>
                    </summary>
                    <div className="p3-output-editor">
                      <label className="c">
                        <span className="sm mu">{artifactGuidance[id]}</span>
                        <textarea
                          className="in"
                          aria-label={artifactTitles[id]}
                          maxLength={32_000}
                          rows={5}
                          value={props.content.outputs[id]}
                          onChange={(event) => props.onChangeOutput(id, event.currentTarget.value)}
                        />
                      </label>
                    </div>
                  </details>
                );
              })}
            </div>
            <aside className="c p3-review-actions" aria-label="Spec Pack review and export">
              <div className="card p3-review-card">
                <span className="lbl tu">Cross-artifact review</span>
                <p className="sm">
                  Use the AI review above to find gaps and contradictions across the saved
                  artifacts. Findings are conversational and do not produce a numeric mastery score.
                </p>
              </div>
              <div className="r wr">
                <button className="bt" type="button" onClick={props.onExport}>
                  Export Markdown
                </button>
                <button
                  className="bt pr"
                  type="button"
                  disabled={
                    !allOutputsComplete ||
                    !hasReview ||
                    !props.readyToPass ||
                    Boolean(passedAt) ||
                    !hasGeneratedSummary
                  }
                  onClick={props.onPass}
                >
                  {passedAt
                    ? 'Project review passed · Next module unlocked'
                    : 'Complete project review'}
                </button>
              </div>
              {!passedAt && !allOutputsComplete && (
                <p className="sm mu" role="status">
                  Complete all eight project outputs to finish the review.
                </p>
              )}
              {!passedAt && allOutputsComplete && !hasReview && (
                <p className="sm mu" role="status">
                  Run the cross-artifact review before finishing the project review.
                </p>
              )}
              {!passedAt && allOutputsComplete && hasReview && !hasGeneratedSummary && (
                <p className="sm mu" role="status">
                  Generate the AI summary and compare it with your final summary before finishing.
                </p>
              )}
              {!passedAt && allOutputsComplete && hasReview && !props.readyToPass && (
                <p className="sm mu" role="status">
                  Wait for all changes to save before finishing the project review.
                </p>
              )}
              {passedAt && (
                <p className="sm ok" role="status">
                  Project review completion is saved with this Spec Pack.
                </p>
              )}
              <div className="r p3-format">
                <span className="mu">Format</span>
                <span className="tag ac">Markdown</span>
              </div>
            </aside>
          </div>
        </section>
      </SpecPackTool>
    </div>
  );
};
