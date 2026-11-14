import { createSafeAiError, type AiRole } from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import type { AiStatePort, TokenReservation } from './ai-state.js';
import type { NvidiaMessage, NvidiaUsage } from './nvidia.js';

const estimateTokens = (charCount: number): number => Math.ceil(charCount / 4);

export const ESTIMATED_IMAGE_TOKENS = 1_000;

export const estimateMessageTokens = (messages: readonly NvidiaMessage[]): number => {
  let textChars = 0;
  let imageCount = 0;

  for (const message of messages) {
    if (typeof message.content === 'string') {
      textChars += message.content.length;
      continue;
    }
    for (const part of message.content) {
      if (part.type === 'text') textChars += part.text.length;
      else imageCount += 1;
    }
  }

  return estimateTokens(textChars) + imageCount * ESTIMATED_IMAGE_TOKENS;
};

export const recordUsage = async (
  state: AiStatePort,
  role: AiRole,
  usage: NvidiaUsage | undefined,
  promptChars: number,
  outputChars: number,
  reservation: TokenReservation,
): Promise<void> => {
  const exactUsage =
    usage !== undefined && (usage.promptTokens > 0 || usage.completionTokens > 0)
      ? usage
      : undefined;

  if (exactUsage !== undefined) {
    await state.recordTokens(
      role,
      {
        inputTokens: exactUsage.promptTokens,
        outputTokens: exactUsage.completionTokens,
        estimated: false,
      },
      reservation,
    );
    return;
  }

  await state.recordTokens(
    role,
    {
      inputTokens: estimateTokens(promptChars),
      outputTokens: estimateTokens(outputChars),
      estimated: true,
    },
    reservation,
  );
};

export const recordReservedUsage = async (
  state: AiStatePort,
  role: AiRole,
  reservation: TokenReservation,
): Promise<void> => {
  await state.recordTokens(
    role,
    {
      inputTokens: reservation.inputTokens,
      outputTokens: reservation.outputTokens,
      estimated: true,
    },
    reservation,
  );
};

export const readKey = async (vault: KeyVaultPort, role: AiRole): Promise<string | undefined> => {
  try {
    return await vault.getKey(role);
  } catch {
    throw new Error(createSafeAiError('provider_error').message);
  }
};
