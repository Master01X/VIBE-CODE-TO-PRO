import { describe, expect, it } from 'vitest';
import {
  bonusCourseLessons,
  bonusCourseUnits,
  getBonusCssEntries,
  getBonusHtmlEntries,
} from './bonus-course-plan.js';
import { CSS_PROPERTIES, HTML_ELEMENTS } from './frontend-reference-content.js';

describe('bonus course plan', () => {
  it('defines three units and eleven uniquely identified lessons', () => {
    expect(bonusCourseUnits).toHaveLength(3);
    expect(bonusCourseLessons).toHaveLength(11);
    expect(new Set(bonusCourseLessons.map((lesson) => lesson.id)).size).toBe(11);
  });

  it('covers every practical HTML element exactly once', () => {
    const owners = HTML_ELEMENTS.map((entry) => {
      const lessons = bonusCourseLessons.filter((lesson) =>
        getBonusHtmlEntries(lesson).some((owned) => owned.id === entry.id),
      );
      return { id: entry.id, lessons };
    });
    expect(owners.every(({ lessons }) => lessons.length === 1)).toBe(true);
  });

  it('covers every CSS property exactly once', () => {
    const owners = CSS_PROPERTIES.map((entry) => {
      const lessons = bonusCourseLessons.filter((lesson) =>
        getBonusCssEntries(lesson).some((owned) => owned.id === entry.id),
      );
      return { id: entry.id, lessons };
    });
    expect(owners.every(({ lessons }) => lessons.length === 1)).toBe(true);
  });

  it('maps every HTML and CSS category without unmapped categories', () => {
    const htmlCategories = new Set(HTML_ELEMENTS.map((entry) => entry.category));
    const mappedHtmlCategories = new Set(
      bonusCourseLessons.flatMap((lesson) => lesson.htmlCategories ?? []),
    );
    expect([...htmlCategories].every((category) => mappedHtmlCategories.has(category))).toBe(true);

    const cssCategories = new Set(CSS_PROPERTIES.map((entry) => entry.category));
    const mappedCssCategories = new Set(
      bonusCourseLessons.flatMap((lesson) => lesson.cssCategories ?? []),
    );
    expect([...cssCategories].every((category) => mappedCssCategories.has(category))).toBe(true);
  });
});
