import { useState } from 'react';
import { SPEC_PACK_ARTIFACTS, type SpecPackToolId } from '@learn-to-vibe-code/shared';
import type { SpecPackToolScreenProps } from './spec-pack-tool-types.js';
import './phase-three-tools.css';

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

export const PhaseThreePipelineTools = (props: SpecPackToolScreenProps) => {
  const toolId = 'idea-to-spec';
  const [activeStep, setActiveStep] = useState(0);
  const values = props.content.toolSessions[toolId] ?? {};
  const currentStep = pipelineFields[activeStep] ?? pipelineFields[0];
  const features = [
    { id: 'add-habit', name: 'Add habit', value: 'High', effort: 'Low' },
    { id: 'one-tap-check-in', name: 'One-tap check-in', value: 'High', effort: 'Low' },
    { id: 'streak-count', name: 'Streak count', value: 'High', effort: 'Med' },
    { id: 'reminders', name: 'Reminders', value: 'Med', effort: 'Med' },
    { id: 'weekly-summary', name: 'Weekly summary', value: 'Low', effort: 'Med' },
    { id: 'social-sharing', name: 'Social sharing', value: 'Low', effort: 'High' },
  ];
  const selectedCount = features.filter(
    ({ id }, index) => values[`keep-${id}`] === 'true' || (!values[`keep-${id}`] && index < 3),
  ).length;

  const updatePipeline = (field: (typeof pipelineFields)[number]['id'], value: string): void => {
    const nextValues = { ...values, [field]: value };
    updateField(props, toolId, field, value);
    saveResult(props, toolId, buildPipelineResult(nextValues));
    props.onChangeOutput('pipelineSheet', buildPipelineResult(nextValues));
  };

  const updateMvp = (id: string, value: boolean): void => {
    const field = `keep-${id}`;
    const nextValues = { ...values, [field]: String(value) };
    updateField(props, 'mvp-cutter', field, String(value));
    const result = features
      .filter(
        (feature, index) =>
          nextValues[`keep-${feature.id}`] === 'true' ||
          (!nextValues[`keep-${feature.id}`] && index < 3),
      )
      .map(({ name }) => `- ${name}`)
      .join('\n');
    saveResult(props, 'mvp-cutter', `Keep in MVP:\n${result}`);
    props.onChangeOutput('mvpList', `Keep in MVP:\n${result}`);
  };

  const story = readField(props.content, 'user-stories-flow', 'story');

  return (
    <div className="spec-pack-phase-content">
      <div className="g2 p3-pipeline-row">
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
              Narrow the idea before adding features. Your answers are saved in the Pipeline sheet.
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

        <section className="pn" aria-labelledby="p3-mvp-heading">
          <header className="ph">
            <h2 className="h2" id="p3-mvp-heading">
              MVP Cutter
            </h2>
            <span className="tag">Output: Scoped MVP</span>
          </header>
          <div className="pb">
            <div className="r wr">
              <span className="tag er">Cut the list in half</span>
              <strong>
                Keep {selectedCount} of {features.length}
              </strong>
            </div>
            <div className="p3-table-scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Value</th>
                    <th>Effort</th>
                    <th>Keep</th>
                  </tr>
                </thead>
                <tbody>
                  {features.map(({ id, name, value, effort }, index) => {
                    const checked = values[`keep-${id}`]
                      ? values[`keep-${id}`] === 'true'
                      : index < 3;
                    return (
                      <tr key={id}>
                        <td>{name}</td>
                        <td>{value}</td>
                        <td>{effort}</td>
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            aria-label={`Keep ${name}`}
                            onChange={(event) => updateMvp(id, event.currentTarget.checked)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="msg tu">
              Keep the smallest core loop. These feature examples are a practice scenario.
            </p>
          </div>
        </section>
      </div>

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
              <span className="lbl">Stories</span>
              <textarea
                className="in"
                rows={5}
                maxLength={8_000}
                value={story}
                onChange={(event) => {
                  const nextStory = event.currentTarget.value;
                  updateField(props, 'user-stories-flow', 'story', nextStory);
                  saveResult(props, 'user-stories-flow', nextStory);
                  props.onChangeOutput('storiesAndFlow', nextStory);
                }}
                aria-label="User stories"
                placeholder="As a [person], I can [action] so that [outcome]."
              />
            </label>
            <span className="tag">{story.trim() ? 'Draft captured' : 'No stories drafted'}</span>
          </div>
          <div className="p3-flow-map" role="img" aria-label="Example flow map">
            <span className="p3-flow-node p3-flow-start">Home</span>
            <span className="p3-flow-link">add habit</span>
            <span className="p3-flow-node">Habit detail</span>
            <span className="p3-flow-link p3-flow-dead">history screen not mapped</span>
            <span className="p3-flow-node p3-flow-missing">History</span>
            <p className="sm mu">Practice map · connect each story to a screen and a next step.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

const defaultEntities = `users: id, email, created_at
habits: id, user_id, name, daily_target
check_ins: id, habit_id, day
tags: label`;

const defaultBlocks = ['Header', 'List', 'Card', 'Form', 'Button'];

const createSqlPreview = (entities: string): string => {
  const identifier = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  const typeForField = (field: string): string => {
    if (field === 'id') return 'TEXT PRIMARY KEY';
    if (field === 'daily_target') return 'INTEGER';
    if (field.endsWith('_id')) return 'TEXT NOT NULL';
    return 'TEXT';
  };
  const tables = entities.split('\n').flatMap((line) => {
    const [tableName, rawFields] = line.split(':', 2);
    if (!tableName || !rawFields || !identifier.test(tableName.trim())) return [];
    const fields = rawFields
      .split(',')
      .map((field) => field.trim())
      .filter((field) => identifier.test(field));
    if (fields.length === 0) return [];
    return [
      `CREATE TABLE ${tableName.trim()} (\n${fields
        .map((field) => `  ${field} ${typeForField(field)}`)
        .join(',\n')}\n);`,
    ];
  });
  return tables.join('\n\n');
};

export const PhaseThreeDataTools = (props: SpecPackToolScreenProps) => {
  const entities = readField(props.content, 'data-modeler', 'entities') || defaultEntities;
  const [blockDraft, setBlockDraft] = useState('');
  const savedActiveScreen = readField(props.content, 'wireframe-board', 'activeScreen');
  const [activeScreen, setActiveScreen] = useState(
    ['Home', 'Add habit', 'History'].find((screen) => screen === savedActiveScreen) ?? 'Home',
  );
  const storedBlocks = readField(props.content, 'wireframe-board', `blocks-${activeScreen}`);
  const blocks = storedBlocks
    ? storedBlocks.split('\n').filter(Boolean)
    : activeScreen === 'Home'
      ? defaultBlocks
      : [];
  const schemaResult = createSqlPreview(entities);

  const updateEntities = (value: string): void => {
    updateField(props, 'data-modeler', 'entities', value);
    const sql = createSqlPreview(value);
    saveResult(props, 'data-modeler', sql);
    props.onChangeOutput('schemaSql', sql);
  };

  const updateBlocks = (nextBlocks: string[]): void => {
    const value = nextBlocks.join('\n');
    updateField(props, 'wireframe-board', `blocks-${activeScreen}`, value);
    const result = ['Home', 'Add habit', 'History']
      .map((screen) => {
        const screenBlocks =
          screen === activeScreen
            ? nextBlocks
            : (readField(props.content, 'wireframe-board', `blocks-${screen}`) || '')
                .split('\n')
                .filter(Boolean);
        return `${screen}:\n${screenBlocks.map((block) => `- ${block}`).join('\n')}`;
      })
      .join('\n\n');
    saveResult(props, 'wireframe-board', result);
    props.onChangeOutput('wireframes', result);
  };

  const selectWireframeScreen = (screen: string): void => {
    setActiveScreen(screen);
    updateField(props, 'wireframe-board', 'activeScreen', screen);
  };

  return (
    <div className="spec-pack-phase-content">
      <section className="pn" aria-labelledby="p3-modeler-heading">
        <header className="ph">
          <h2 className="h2" id="p3-modeler-heading">
            Data Modeler
          </h2>
          <div className="r wr">
            <span className="tag">Output: Schema</span>
            <span className="tag">Practice model</span>
          </div>
        </header>
        <div className="pb p3-data-layout">
          <div className="p3-entity-board" aria-label="Entity relationship practice model">
            {entities
              .split('\n')
              .filter(Boolean)
              .map((entity) => (
                <div className="p3-entity" key={entity}>
                  <span>{entity.split(':')[0]}</span>
                  <code>
                    {entity.split(':').slice(1).join(':').trim() || 'Add fields after the colon'}
                  </code>
                </div>
              ))}
          </div>
          <div className="c">
            <span className="lbl">Automatic checks</span>
            <p className="sm mu">Checks update from the model text below; no schema is executed.</p>
            <div className="r">
              <span className={`cb${/\bid\b/i.test(entities) ? ' on' : ''}`} aria-hidden="true">
                {/\bid\b/i.test(entities) ? '✓' : ''}
              </span>
              Primary key field named
            </div>
            <div className="r">
              <span
                className={`cb${/user_id|habit_id/i.test(entities) ? ' on' : ''}`}
                aria-hidden="true"
              >
                {/user_id|habit_id/i.test(entities) ? '✓' : ''}
              </span>
              A relationship field is present
            </div>
            <label className="c">
              <span className="sm mu">Entities and fields · one per line</span>
              <textarea
                className="in"
                rows={7}
                maxLength={8_000}
                value={entities}
                onChange={(event) => updateEntities(event.currentTarget.value)}
                aria-label="Entities and fields"
              />
            </label>
            <pre className="code p3-sql-preview">
              {schemaResult || 'Add a valid table and field to preview SQL.'}
            </pre>
          </div>
        </div>
      </section>

      <section className="pn" aria-labelledby="p3-wireframe-heading">
        <header className="ph">
          <h2 className="h2" id="p3-wireframe-heading">
            Wireframe Board
          </h2>
          <span className="tag">Output: Wireframe set</span>
        </header>
        <div className="pb p3-wireframe-layout">
          <div className="c p3-wireframe-blocks">
            <span className="lbl">Blocks</span>
            <div className="r wr" role="group" aria-label="Wireframe screen">
              {['Home', 'Add habit', 'History'].map((screen) => (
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
            {['Header', 'List', 'Card', 'Form', 'Button'].map((block) => (
              <button
                className="card p3-block-button"
                type="button"
                key={block}
                onClick={() => updateBlocks([...blocks, block])}
              >
                {block}
              </button>
            ))}
            <form
              className="r"
              onSubmit={(event) => {
                event.preventDefault();
                if (!blockDraft.trim()) return;
                updateBlocks([...blocks, blockDraft.trim()]);
                setBlockDraft('');
              }}
            >
              <input
                className="in"
                value={blockDraft}
                onChange={(event) => setBlockDraft(event.currentTarget.value)}
                aria-label="New wireframe block"
                placeholder="Add a block"
              />
              <button className="bt" type="submit" disabled={!blockDraft.trim()}>
                Add
              </button>
            </form>
          </div>
          <div className="p3-wireframe-canvas" aria-label="Wireframe screens">
            {['Home', 'Add habit', 'History'].map((screen) => {
              const screenBlocks =
                screen === activeScreen
                  ? blocks
                  : (readField(props.content, 'wireframe-board', `blocks-${screen}`) || '')
                      .split('\n')
                      .filter(Boolean);
              return (
                <div className="p3-wireframe-screen" key={screen}>
                  <span className="lbl">{screen}</span>
                  {screenBlocks.slice(0, 7).map((block, index) => (
                    <span className="p3-wireframe-element" key={`${block}-${index}`}>
                      {block}
                      {index === 0 ? ': title' : ''}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="c">
            <span className="lbl">Checks</span>
            <span className="r">
              <span className={`cb${blocks.length > 0 ? ' on' : ''}`} aria-hidden="true">
                {blocks.length > 0 ? '✓' : ''}
              </span>
              Screen has content blocks
            </span>
            <span className="msg tu">Which screen is missing from the flow map?</span>
          </div>
        </div>
      </section>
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

export const PhaseThreeStackTools = (props: SpecPackToolScreenProps) => {
  const savedLayer = readField(props.content, 'stack-explorer', 'layer');
  const [activeLayer, setActiveLayer] = useState<keyof typeof stackLayers>(
    layerNames.find((layer) => layer === savedLayer) ?? 'Frontend',
  );
  const [scenario, setScenario] = useState(
    readField(props.content, 'stack-explorer', 'scenario') || 'Online store',
  );
  const [quizAnswer, setQuizAnswer] = useState(
    readField(props.content, 'stack-explorer', 'quizAnswer'),
  );
  const categories = ['Frontend', 'Database', 'Auth', 'Hosting'] as const;
  const choices = {
    Frontend: 'React',
    Database: 'Postgres',
    Auth: 'Managed provider',
    Hosting: 'Pick one…',
  } as const;
  const architecture = categories.map((category) => `${category}: ${choices[category]}`).join('\n');

  const updateQuiz = (answer: string): void => {
    setQuizAnswer(answer);
    updateField(props, 'stack-explorer', 'quizAnswer', answer);
    saveResult(props, 'stack-explorer', `Quick check: ${answer || 'Not answered'}`);
  };

  const updateScenario = (nextScenario: string): void => {
    setScenario(nextScenario);
    updateField(props, 'stack-explorer', 'scenario', nextScenario);
    saveResult(props, 'stack-explorer', `Scenario: ${nextScenario}`);
  };

  const updateLayer = (nextLayer: keyof typeof stackLayers): void => {
    setActiveLayer(nextLayer);
    updateField(props, 'stack-explorer', 'layer', nextLayer);
    const result = `Selected layer: ${nextLayer}`;
    saveResult(props, 'stack-explorer', result);
  };

  const updateStackChoice = (category: (typeof categories)[number], value: string): void => {
    const field = `choice-${category.toLowerCase()}`;
    updateField(props, 'stack-chooser', field, value);
    const currentChoices = categories.map(
      (item) =>
        `${item}: ${
          item === category
            ? value
            : readField(props.content, 'stack-chooser', `choice-${item.toLowerCase()}`) ||
              choices[item]
        }`,
    );
    const result = currentChoices.join('\n');
    saveResult(props, 'stack-chooser', result);
    props.onChangeOutput('architecture', result);
  };

  return (
    <div className="spec-pack-phase-content">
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

      <div className="g3 p3-stack-comparison">
        <section className="pn">
          <header className="ph">
            <h2 className="h2">Ready-made combos</h2>
          </header>
          <div className="pb">
            {[
              ['All-JS', 'Next.js · Postgres · managed auth'],
              ['Split', 'React + Node API'],
              ['Python API', '+ React frontend'],
              ['Static + hosted backend', ''],
            ].map(([name, description]) => (
              <div className="card" key={name}>
                <strong>{name}</strong> <span className="sm mu">{description}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="pn">
          <header className="ph">
            <h2 className="h2">Which stack fits?</h2>
            <span className="tag">{scenario}</span>
          </header>
          <div className="pb">
            <div className="r wr">
              {['Blog', 'Online store', 'Chat app', 'Dashboard', 'Simple game', 'Booking site'].map(
                (item) => (
                  <button
                    className={`tag${scenario === item ? ' ac' : ''}`}
                    type="button"
                    aria-pressed={scenario === item}
                    key={item}
                    onClick={() => updateScenario(item)}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>
            <p className="msg tu">
              Think about what the app needs today and what will change as it grows.
            </p>
            <span className="sm mu">Scenario selection is saved in this session.</span>
          </div>
        </section>
        <section className="pn">
          <header className="ph">
            <h2 className="h2">Quick check to unlock Part B</h2>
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
          </div>
        </section>
      </div>

      <section className="pn" aria-labelledby="p3-stack-chooser-heading">
        <header className="ph">
          <h2 className="h2" id="p3-stack-chooser-heading">
            Part B · Stack Chooser
          </h2>
          <div className="r wr">
            <span className="tag">Output: Architecture one-pager</span>
            <span className="tag">Practice choices</span>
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
                {categories.map((category) => (
                  <tr key={category}>
                    <td>{category}</td>
                    <td>
                      <input
                        className="in p3-choice-input"
                        aria-label={`${category} choice`}
                        value={
                          readField(
                            props.content,
                            'stack-chooser',
                            `choice-${category.toLowerCase()}`,
                          ) || choices[category]
                        }
                        onChange={(event) => updateStackChoice(category, event.currentTarget.value)}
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
                        onChange={(event) => {
                          const field = `why-${category.toLowerCase()}`;
                          const value = event.currentTarget.value;
                          updateField(props, 'stack-chooser', field, value);
                          const result = categories
                            .map((item) => {
                              const choice =
                                readField(
                                  props.content,
                                  'stack-chooser',
                                  `choice-${item.toLowerCase()}`,
                                ) || choices[item];
                              const why =
                                item === category
                                  ? value
                                  : readField(
                                      props.content,
                                      'stack-chooser',
                                      `why-${item.toLowerCase()}`,
                                    );
                              return `${item}: ${choice}${why ? ` — ${why}` : ''}`;
                            })
                            .join('\n');
                          saveResult(props, 'stack-chooser', result);
                          props.onChangeOutput('architecture', result);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="sm mu">
            The choices above are examples. Verify provider docs, pricing, and security before
            adopting a stack.
          </p>
          <pre className="code p3-sql-preview">{architecture}</pre>
        </div>
      </section>
    </div>
  );
};

export const PhaseThreeInterviewTools = (
  props: SpecPackToolScreenProps & { onExport: () => void },
) => {
  const projectName = props.content.projectName;
  const summary = props.content.outputs.interview;
  const completedOutputs = Object.values(props.content.outputs).filter((value) =>
    value.trim(),
  ).length;

  return (
    <div className="spec-pack-phase-content">
      <div className="g2 p3-interview-row">
        <section className="pn" aria-labelledby="p3-tutor-interview-heading">
          <header className="ph">
            <h2 className="h2" id="p3-tutor-interview-heading">
              Part A · The Tutor interviews you
            </h2>
            <span className="tag tu">Coming later</span>
          </header>
          <div className="pb">
            <p className="msg tu">
              Tutor-led interviews are not available in this build. Your transcript will appear here
              when the Week 4 interview tool is connected.
            </p>
            <textarea
              className="in p3-disabled-input"
              rows={2}
              disabled
              aria-label="Answer the Tutor interview"
              placeholder="Answer the next question…"
            />
          </div>
          <footer className="ft">
            <span>Transcript not started</span>
            <span className="mono">Interview unavailable</span>
          </footer>
        </section>

        <section className="pn" aria-labelledby="p3-client-interview-heading">
          <header className="ph">
            <h2 className="h2" id="p3-client-interview-heading">
              Part B · You interview a client
            </h2>
            <span className="tag tu">Coming later</span>
          </header>
          <div className="pb">
            <p className="msg tu">
              Client interview prompts and hidden-needs review will be available when this course
              tool is connected.
            </p>
            <input
              className="in p3-disabled-input"
              disabled
              aria-label="Ask the client a follow-up"
              placeholder="Ask a follow-up…"
            />
            <span className="lbl">Hidden needs found</span>
            <p className="sm mu">No interview findings have been captured.</p>
          </div>
        </section>
      </div>

      <section className="pn" aria-labelledby="p3-summary-heading">
        <header className="ph">
          <h2 className="h2" id="p3-summary-heading">
            Part C · Final spec summary
          </h2>
          <span className="tag">Output: Transcript and spec summary</span>
        </header>
        <div className="pb p3-summary-columns">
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
            <div className="r">
              <span className="lbl">AI-generated (for comparison)</span>
              <span className="tag tu">Coming later</span>
            </div>
            <div className="card p3-ai-comparison">
              An AI-generated comparison will appear here when the interview and review tools are
              available. Nothing has been generated for this draft.
            </div>
          </div>
        </div>
      </section>

      <section className="pn" aria-labelledby="p3-spec-pack-heading">
        <header className="ph">
          <h2 className="h2" id="p3-spec-pack-heading">
            Week 4 final milestone · Spec Pack
          </h2>
          <div className="r wr">
            <span className="tag tu">Review coming later</span>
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
                Contradiction checks and mastery scoring are unavailable in this build. No findings
                or score have been generated.
              </p>
            </div>
            <div className="r wr">
              <button className="bt" type="button" onClick={props.onExport}>
                Export Spec Pack
              </button>
              <button className="bt pr" type="button" disabled>
                Pass Week 4 and unlock Week 5
              </button>
            </div>
            <div className="r p3-format">
              <span className="mu">Format</span>
              <span className="tag ac">Markdown</span>
              <span className="tag" aria-disabled="true">
                PDF · Coming later
              </span>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
