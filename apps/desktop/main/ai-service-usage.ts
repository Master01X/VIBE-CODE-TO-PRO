import { createSafeAiError, type AiRole } from '@learn-to-vibe-code/shared';
import type { KeyVaultPort } from './key-vault.js';
import type { AiStatePort, TokenReservation } from './ai-state.js';
import type { NvidiaMessage, NvidiaUsage } from './nvidia.js';

const estimateTokens = (text: string): number => new TextEncoder().encode(text).byteLength;

export const estimateMessageTokens = (messages: readonly NvidiaMessage[]): number => {
  return estimateTokens(JSON.stringify(messages));
};

export const recordUsage = async (
  state: AiStatePort,
  role: AiRole,
  usage: NvidiaUsage | undefined,
  estimatedPromptTokens: number,
  output: string,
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
      inputTokens: estimatedPromptTokens,
      outputTokens: estimateTokens(output),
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
