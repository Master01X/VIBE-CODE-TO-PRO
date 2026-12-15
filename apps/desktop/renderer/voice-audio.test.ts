import { describe, expect, it } from 'vitest';
import { splitSpeech } from './voice-audio.js';

describe('a long recording', () => {
  it('is cut at quiet moments, and nothing is lost', () => {
    const samples = new Float32Array(16_000 * 70).fill(0.3);
    samples.fill(0, 16_000 * 20, 16_000 * 20 + 3_200);
    const parts = splitSpeech(samples);
    expect(parts.length).toBe(3);
    expect(parts.every(({ length }) => length <= 16_000 * 29)).toBe(true);
    expect(parts.reduce((sum, { length }) => sum + length, 0)).toBe(samples.length);
    expect(Math.abs(parts[0]!.length / 16_000 - 20)).toBeLessThan(0.3);
  });

  it('is left alone when it is short', () => {
    const samples = new Float32Array(16_000);
    expect(splitSpeech(samples)).toEqual([samples]);
  });
});
