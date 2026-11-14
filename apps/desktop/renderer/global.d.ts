import type { PreloadApi } from '@learn-to-vibe-code/shared';

declare global {
  interface Window {
    learnToVibeCode: PreloadApi;
  }
}

export {};
