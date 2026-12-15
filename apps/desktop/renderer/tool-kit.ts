/** For `ref`: moves focus to a part of the screen when it appears. */
export const focusOnMount = (node: HTMLElement | null): void => node?.focus();

export const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
