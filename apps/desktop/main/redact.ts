/**
 * Helpers for M0-06 loggers and future backup/export code. Nothing here adds a
 * logger or an export feature, and no function returns a secret value.
 */

export const REDACTION_MARKER = '[REDACTED]';

/** Matches recognizable NVIDIA key tokens such as `nvapi-TEST-000`. */
const NVAPI_TOKEN_SOURCE = String.raw`\bnvapi-[A-Za-z0-9][A-Za-z0-9._-]*`;

const orderedConfiguredKeys = (configuredKeys: Iterable<string>): string[] => {
  const uniqueKeys = new Set<string>();
  for (const key of configuredKeys) {
    const trimmed = key.trim();
    if (trimmed.length > 0) uniqueKeys.add(trimmed);
  }

  return [...uniqueKeys].sort((left, right) => right.length - left.length);
};

/**
 * Replaces configured key values and any recognizable `nvapi-` token with a
 * fixed marker. Placeholder text for a missing key remains readable.
 */
export const redact = (value: string, configuredKeys: Iterable<string> = []): string => {
  let result = value;
  for (const key of orderedConfiguredKeys(configuredKeys)) {
    result = result.split(key).join(REDACTION_MARKER);
  }

  return result.replace(new RegExp(NVAPI_TOKEN_SOURCE, 'g'), REDACTION_MARKER);
};

export interface SecretScanResult {
  readonly found: boolean;
}

/**
 * Reports only whether a secret is present. The result carries no matched
 * text, position, length, or key value.
 */
export const scanForSecrets = (
  value: string,
  configuredKeys: Iterable<string> = [],
): SecretScanResult => {
  const hasConfiguredKey = orderedConfiguredKeys(configuredKeys).some((key) => value.includes(key));
  const hasNvapiToken = new RegExp(NVAPI_TOKEN_SOURCE).test(value);

  return { found: hasConfiguredKey || hasNvapiToken };
};
