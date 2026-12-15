import type { PreloadApi } from '@learn-to-vibe-code/shared';

declare global {
  /** Set by the preload script. See `course-open.ts`. */
  var vibelyCourseOpen: boolean | undefined;

  interface Window {
    learnToVibeCode: PreloadApi;
  }
}

export {};
