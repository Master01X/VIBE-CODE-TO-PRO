import {
  CSS_PROPERTIES,
  HTML_ELEMENTS,
  STYLE_PROMPT_TEMPLATE,
  type CssPropertyGuide,
  type HtmlElementGuide,
} from './frontend-reference-content.js';

export interface BonusCourseLesson {
  readonly id: string;
  readonly title: string;
  readonly htmlCategories?: readonly string[];
  readonly cssCategories?: readonly string[];
  readonly promptSection?: number;
}

export interface BonusCourseUnit {
  readonly number: number;
  readonly title: string;
  readonly lessons: readonly BonusCourseLesson[];
}

export const bonusCourseUnits: readonly BonusCourseUnit[] = [
  {
    number: 1,
    title: 'HTML building blocks',
    lessons: [
      { id: 'bonus-html-1', title: 'Page layout', htmlCategories: ['Page layout'] },
      {
        id: 'bonus-html-2',
        title: 'Content, media and links',
        htmlCategories: ['Blog & content', 'Media & links'],
      },
      {
        id: 'bonus-html-3',
        title: 'Interactive features',
        htmlCategories: ['Interactive features'],
      },
    ],
  },
  {
    number: 2,
    title: 'CSS styling',
    lessons: [
      {
        id: 'bonus-css-4',
        title: 'Layout and box model',
        cssCategories: ['Layout', 'Box model'],
      },
      {
        id: 'bonus-css-5',
        title: 'Flexbox and Grid',
        cssCategories: ['Flexbox', 'Flexbox and Grid', 'Grid'],
      },
      { id: 'bonus-css-6', title: 'Typography', cssCategories: ['Typography'] },
      {
        id: 'bonus-css-7',
        title: 'Surface, media and interaction',
        cssCategories: ['Surface and media', 'Interaction'],
      },
    ],
  },
  {
    number: 3,
    title: 'Prompting styling agents',
    lessons: [
      { id: 'bonus-prompt-8', title: 'Name the visible outcome', promptSection: 0 },
      { id: 'bonus-prompt-9', title: 'Point to the exact target', promptSection: 1 },
      { id: 'bonus-prompt-10', title: 'Set boundaries', promptSection: 2 },
      {
        id: 'bonus-prompt-11',
        title: 'Define “done” and the copy-ready template',
        promptSection: 3,
      },
    ],
  },
];

export const bonusCourseLessons: readonly BonusCourseLesson[] = bonusCourseUnits.flatMap(
  (unit) => unit.lessons,
);

export interface BonusPromptSection {
  readonly title: string;
  readonly body: string;
}

export const bonusPromptSections: readonly BonusPromptSection[] = [
  {
    title: 'Name the visible outcome',
    body: 'Describe what should be seen and where: “Keep the action beside the title on wide screens; stack it below the title on phones.”',
  },
  {
    title: 'Point to the exact target',
    body: 'Identify the page, component, selector, and state. Ask the agent to inspect its existing styles before editing.',
  },
  {
    title: 'Set boundaries',
    body: 'Name the tokens and files to reuse, plus what must not change. This prevents a local style request from turning into a redesign.',
  },
  {
    title: 'Define “done”',
    body: 'Include a narrow viewport, keyboard focus, readable contrast, and a visible result that can be checked.',
  },
];

export const getBonusHtmlEntries = (lesson: BonusCourseLesson): readonly HtmlElementGuide[] =>
  HTML_ELEMENTS.filter((entry) => lesson.htmlCategories?.includes(entry.category) === true);

export const getBonusCssEntries = (lesson: BonusCourseLesson): readonly CssPropertyGuide[] =>
  CSS_PROPERTIES.filter((entry) => lesson.cssCategories?.includes(entry.category) === true);

export const getBonusPromptTemplate = (): string => STYLE_PROMPT_TEMPLATE;
