import { describe, expect, it } from 'vitest';
import { stagesReady } from './own-flows.js';
import {
  COMPONENT_FIELDS,
  COMPONENT_STAGES,
  componentFlow,
  componentNames,
  componentResult,
  markPreviewed,
  previewedPairs,
  stateLine,
} from './component-own-checks.js';

const GOOD = {
  screen: 'Recipes: browse saved recipes and open one.',
  regions:
    'Header: title and New recipe button\nSearch box: narrows the list\nRecipe list: shows the cards\nEmpty message: says there are none yet',
  components:
    'RecipesPage: owns the recipes and search text (to confirm)\nSearchBar: takes the search text\nRecipeCard: one recipe’s title, time and tags (repeated)',
  trace:
    'RecipesPage gives SearchBar the text; SearchBar reports the new text, and the list shows only matches.\nRecipeCard gets title and minutes; it reports a click, and the recipe opens.',
  name: 'RecipeCard',
  stateNotes:
    'Loaded: title, time and tags\nLoading: grey placeholder cards\nError: “Could not load your recipes. Try again.” with Retry\nEmpty: “No recipes yet. Add your first one.”',
  previewed: JSON.stringify(['Loaded@390', 'Error@1280']),
  form: 'No form on this screen.',
  confirm:
    '- package.json: confirm which router and state library it uses\n- src/components/: check how existing cards are named\n- A similar screen (Tags): see how it fetches and shows errors (to confirm)',
};

const warns = (session: Record<string, string>) =>
  componentFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

describe('Component Playground own flow', () => {
  it('has seven stages, each with a saved field', () => {
    expect(COMPONENT_STAGES.map((stage) => stage.id)).toEqual([
      'screen',
      'regions',
      'components',
      'trace',
      'states',
      'form',
      'confirm',
    ]);
    for (const stage of COMPONENT_STAGES) expect(COMPONENT_FIELDS[stage.id]).toBeTruthy();
  });

  it('starts with every check to do', () => {
    const flow = componentFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies every stage for a full, careful plan', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(componentFlow(GOOD))).toBe(7);
  });

  it('opens an old save (name, state, viewport only) without warnings', () => {
    const old = { name: 'HabitCard', state: 'Error', viewport: '1280' };
    expect(warns(old)).toEqual([]);
    expect(componentResult(old)).toContain('Preview: HabitCard · Error · 1280 px');
  });

  it('wants four to six regions, each with a job', () => {
    expect(warns({ ...GOOD, regions: 'Header: title\nList: shows cards' })).toContain(
      'regions-count',
    );
    expect(
      warns({ ...GOOD, regions: 'Header\nSearch: narrows\nList: shows\nFooter: links' }),
    ).toContain('regions-job');
  });

  it('wants PascalCase components with a job, one repeated, and not too many', () => {
    expect(warns({ ...GOOD, components: 'recipe card: shows one recipe' })).toContain(
      'components-named',
    );
    expect(
      warns({ ...GOOD, components: 'RecipeCard\nSearchBar: takes text (repeated)' }),
    ).toContain('components-job');
    expect(
      warns({ ...GOOD, components: 'RecipesPage: owns the list\nSearchBar: takes the text' }),
    ).toContain('components-repeated');
    const many = Array.from({ length: 12 }, (_, i) => `Part${i}: shows a thing (repeated)`).join(
      '\n',
    );
    expect(warns({ ...GOOD, components: many })).toContain('components-size');
    expect(
      componentNames({ components: '- `RecipeCard`: one\n2. SearchBar: two\nRecipeCard: again' }),
    ).toEqual(['RecipeCard', 'SearchBar']);
  });

  it('wants three components traced with data in, events out and a result', () => {
    expect(
      warns({ ...GOOD, trace: 'RecipeCard gets title; reports a click; the recipe opens.' }),
    ).toContain('trace-three');
    expect(
      warns({ ...GOOD, trace: 'RecipesPage, SearchBar and RecipeCard are all there.' }),
    ).toEqual(expect.arrayContaining(['trace-in', 'trace-out', 'trace-result']));
  });

  it('wants a planned component, all four states, a helpful safe error, both widths', () => {
    expect(warns({ ...GOOD, name: 'BookCard' })).toContain('states-name');
    expect(warns({ ...GOOD, name: 'recipeCard' })).toContain('states-name');
    expect(warns({ ...GOOD, stateNotes: 'Loaded: cards\nError: “Could not load.”' })).toContain(
      'states-four',
    );
    expect(
      warns({
        ...GOOD,
        stateNotes: GOOD.stateNotes.replace(/Error: .*/, 'Error: “Something went wrong.”'),
      }),
    ).toContain('states-error');
    expect(
      warns({
        ...GOOD,
        stateNotes: GOOD.stateNotes.replace(/Error: .*/, 'Error: TypeError at list.js:14'),
      }),
    ).toContain('states-error');
    expect(warns({ ...GOOD, previewed: JSON.stringify(['Loaded@390', 'Empty@390']) })).toContain(
      'states-widths',
    );
  });

  it('wants form messages and safe input, unless there is no form', () => {
    expect(warns({ ...GOOD, form: 'Fields: title and time.' })).toEqual(
      expect.arrayContaining(['form-messages', 'form-safe']),
    );
    expect(
      warns({
        ...GOOD,
        form: 'Title (required, up to 80 characters), checked again on the server. Invalid: “Give the recipe a title”. Success: “Recipe saved”.',
      }),
    ).toEqual([]);
  });

  it('wants three real places to read, what each confirms, and two labelled guesses', () => {
    expect(warns({ ...GOOD, confirm: '- the code: confirm stuff' })).toContain('confirm-three');
    expect(
      warns({ ...GOOD, confirm: 'package.json\nsrc/components/\nthe router setup' }),
    ).toContain('confirm-what');
    // Saying what a file shows, or which pattern to copy, also says what it will confirm.
    const shows = [
      'package.json: confirms React',
      'src/App.jsx: shows how the routes are set up',
      'src/pages/List.jsx: a similar screen to copy the pattern from',
    ].join('\n');
    expect(warns({ ...GOOD, confirm: shows })).not.toContain('confirm-what');
    const unlabelled = {
      ...GOOD,
      components: GOOD.components.replace(' (to confirm)', ''),
      confirm: GOOD.confirm.replace(' (to confirm)', ''),
    };
    expect(warns(unlabelled)).toContain('confirm-guesses');
  });

  it('flags a key or personal data anywhere, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, trace: `${GOOD.trace} Calls the API with ${key}.` })).toContain(
      'confirm-safe',
    );
  });
});

describe('Component Playground preview helpers', () => {
  it('records each state and width once, and reads bad data as none', () => {
    const once = markPreviewed({}, 'Loaded', '390');
    const twice = markPreviewed({ previewed: once }, 'Loaded', '390');
    expect(previewedPairs({ previewed: twice })).toEqual(['Loaded@390']);
    expect(
      previewedPairs({ previewed: markPreviewed({ previewed: once }, 'Error', '1280') }),
    ).toEqual(['Loaded@390', 'Error@1280']);
    expect(previewedPairs({ previewed: '{bad' })).toEqual([]);
    expect(previewedPairs({ previewed: '[1,"Empty@390"]' })).toEqual(['Empty@390']);
  });

  it('reads the learner’s line for a state, with any dash or colon', () => {
    expect(stateLine(GOOD, 'Loading')).toBe('grey placeholder cards');
    expect(stateLine({ stateNotes: '- empty — nothing yet' }, 'Empty')).toBe('nothing yet');
    expect(stateLine({}, 'Error')).toBe('');
  });
});

describe('Component Playground export', () => {
  it('exports the plan by section, then the preview', () => {
    const result = componentResult({ ...GOOD, state: 'Error', viewport: '1280' });
    expect(result).toMatch(/^Component plan · Recipes: browse saved recipes/);
    for (const heading of [
      'Regions',
      'Components',
      'Data and events',
      'States of RecipeCard',
      'Form',
      'Read before editing',
    ])
      expect(result).toContain(`${heading}\n`);
    expect(result).toContain(
      'Preview: RecipeCard · Error · 1280 px\nPreviewed: Loaded@390, Error@1280',
    );
    expect(componentResult({})).toBe('Component plan · screen not named yet');
  });
});
