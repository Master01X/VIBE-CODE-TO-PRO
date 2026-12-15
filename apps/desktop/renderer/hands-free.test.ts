import { describe, expect, it, vi } from 'vitest';
import { createHandsFree, isEcho, readInterruption, type Attention } from './hands-free.js';

/** 32 ms of sound whose only content is how much it sounds like speech. */
const sound = (score: number, count: number) => new Float32Array(512 * count).fill(score);
const settle = () => new Promise((resolve) => setTimeout(resolve));

const setup = (finished = 0.9, attention: Attention = 'open', patient = false) => {
  const state = { attention, finished };
  const options = {
    attention: () => state.attention,
    hear: vi.fn(async (samples: Float32Array) =>
      Array.from({ length: samples.length / 512 }, (_, index) => samples[index * 512]!),
    ),
    finished: vi.fn(async () => state.finished),
    transcribe: vi.fn(async (samples: Float32Array) => `${samples.length / 512} frames`),
    onStir: vi.fn(),
    onSpeech: vi.fn(),
    onTurn: vi.fn(),
    onError: vi.fn(),
    patient,
  };
  const handsFree = createHandsFree(options);
  const play = async (score: number, count: number) => {
    for (let index = 0; index < count; index += 1) {
      handsFree.push(sound(score, 1));
      await settle();
    }
  };
  return { ...options, state, handsFree, play };
};

describe('hands-free turns', () => {
  it('ends the turn soon after a finished sentence, with its first word whole', async () => {
    const test = setup();
    await test.play(0, 40);
    expect(test.onSpeech).not.toHaveBeenCalled();
    await test.play(1, 20);
    expect(test.onSpeech).toHaveBeenCalledOnce();
    await test.play(0, 5);
    expect(test.onTurn).not.toHaveBeenCalled();
    await test.play(0, 3);
    // 6 frames of quiet before it, 20 of speech, 6 of quiet after it.
    expect(test.onTurn).toHaveBeenCalledExactlyOnceWith('32 frames');
  });

  it('waits while the learner only pauses, and takes both parts as one turn', async () => {
    const test = setup(0.1);
    await test.play(1, 20);
    await test.play(0, 20);
    expect(test.onTurn).not.toHaveBeenCalled();
    await test.play(1, 20);
    await test.play(0, 46);
    expect(test.onTurn).not.toHaveBeenCalled();
    await test.play(0, 1);
    expect(test.onTurn).toHaveBeenCalledOnce();
    expect(test.onSpeech).toHaveBeenCalledOnce();
    expect(test.transcribe).toHaveBeenCalledTimes(2);
  });

  it('needs longer speech to interrupt, and hears nothing when it is off', async () => {
    const test = setup(0.9, 'interrupting');
    await test.play(1, 8);
    await test.play(0, 10);
    expect(test.onSpeech).not.toHaveBeenCalled();
    await test.play(0, 10);
    expect(test.onStir.mock.calls).toEqual([[true], [false]]);
    await test.play(1, 10);
    expect(test.onSpeech).toHaveBeenCalledOnce();

    const off = setup(0.9, 'off');
    await off.play(1, 30);
    expect(off.onSpeech).not.toHaveBeenCalled();
  });

  it('ends a turn that reaches the longest recording', async () => {
    const test = setup(0.1);
    test.handsFree.push(sound(1, 1_000));
    await settle();
    await test.play(1, 2);
    expect(test.onTurn).toHaveBeenCalled();
    expect(test.transcribe.mock.calls[0]![0].length).toBeLessThanOrEqual(16_000 * 30);
  });

  it('waits longer in an interview, most of all when the sentence is not finished', async () => {
    const done = setup(0.9, 'open', true);
    await done.play(1, 20);
    await done.play(0, 60);
    expect(done.onTurn).not.toHaveBeenCalled();
    await done.play(0, 4);
    expect(done.onTurn).toHaveBeenCalledOnce();

    const thinking = setup(0.1, 'open', true);
    await thinking.play(1, 20);
    await thinking.play(0, 150);
    expect(thinking.onTurn).not.toHaveBeenCalled();
    await thinking.play(0, 10);
    expect(thinking.onTurn).toHaveBeenCalledOnce();
  });

  it('takes a long interview answer whole, in pieces the listening model can take', async () => {
    const test = setup(0.9, 'open', true);
    let piece = 0;
    test.transcribe.mockImplementation(async () => `piece ${(piece += 1)}`);
    // 13 seconds, a breath, 60 seconds without one, then the end.
    test.handsFree.push(sound(1, 410));
    await settle();
    await test.play(0, 10);
    test.handsFree.push(sound(1, 1_875));
    await settle();
    await test.play(0, 70);
    expect(test.onTurn).toHaveBeenCalledOnce();
    const text = test.onTurn.mock.calls[0]![0] as string;
    expect(text).toMatch(/^piece 1 piece 2 piece 3/);
    for (const [samples] of test.transcribe.mock.calls)
      expect(samples.length).toBeLessThanOrEqual(16_000 * 30);
    const heard = test.transcribe.mock.calls.reduce((sum, [samples]) => sum + samples.length, 0);
    expect(heard / 16_000).toBeGreaterThan(72);
  });

  it('stops for good when it is closed or the model fails', async () => {
    const test = setup();
    await test.play(1, 10);
    test.handsFree.close();
    await test.play(0, 60);
    expect(test.onTurn).not.toHaveBeenCalled();

    const broken = setup();
    broken.hear.mockRejectedValue(new Error('gone'));
    await broken.play(1, 5);
    expect(broken.onError).toHaveBeenCalledOnce();
  });
});

describe('talking over the Tutor', () => {
  const said = 'A prompt is specific enough when two people would build the same thing.';

  it('knows the Tutor’s own voice from the speakers', () => {
    expect(isEcho('specific enough when two', said)).toBe(true);
    expect(isEcho('A prompt is specific enough when people would build it.', said)).toBe(true);
    expect(isEcho('What if two people disagree about it?', said)).toBe(false);
  });

  it('carries on, stops, or takes the new question', () => {
    for (const text of ['', 'Mm-hmm.', 'Yeah.', 'Okay.', 'when two people'])
      expect(readInterruption(text, said)).toBe('carry-on');
    for (const text of ['Stop.', 'Wait!', 'Hold on a second.', 'Please stop talking'])
      expect(readInterruption(text, said)).toBe('stop');
    for (const text of ['Wait, what does specific mean?', 'Give me an example.'])
      expect(readInterruption(text, said)).toBe('ask');
  });
});
