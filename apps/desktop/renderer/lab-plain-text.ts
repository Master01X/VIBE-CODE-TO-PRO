import type { ScorerSubmitResponse } from '@learn-to-vibe-code/shared';

/*
 * The tools save their state as JSON. A learner must never meet it: these helpers turn it into
 * plain lines, both in what the Scorer reads (and quotes) and in quotes saved before that.
 */

/** Fields where the learner writes JSON as the work itself: always left exactly as typed. */
const LEARNER_JSON_FIELDS: ReadonlySet<string> = new Set(['body', 'successBody', 'errorBody']);

/** A quoted string (perhaps cut off by the end of the text), a bare value, or punctuation. */
const TOKEN = /"((?:[^"\\]|\\.)*)("|\\?$)(\s*:)?|([[\]{},])|([^\s"[\]{},]+)/gsu;

const unescape = (text: string): string => {
  try {
    return JSON.parse(`"${text.replace(/[\n\r\t]/g, ' ')}"`) as string;
  } catch {
    return text;
  }
};

/**
 * JSON as plain lines, one per entry: `[{"id":"a","text":"Hi","question":"Why?"}]` becomes
 * `- Hi; question: Why?`. Reads token by token, so a quote cut off halfway still works.
 * `keepIds` keeps the ids, for a reader who may need them to match entries to each other.
 */
export const plainJson = (json: string, keepIds = false): string => {
  const lines: string[] = [];
  let parts: string[] = [];
  let key = '';
  let depth = 0;
  const endLine = () => {
    if (parts.length) lines.push(`- ${parts.join('; ')}`);
    parts = [];
  };
  const add = (value: string) => {
    if (key !== 'id' || keepIds) {
      const text = value.trim() || '(empty)';
      parts.push(key && key !== 'text' ? `${key}: ${text}` : text);
    }
    key = '';
  };
  for (const [, quoted, , colon, mark, bare] of json.matchAll(TOKEN)) {
    if (quoted !== undefined) {
      if (!colon) add(unescape(quoted));
      // A key straight after a key names a group, such as an entry saved under its id.
      else key = unescape(quoted);
    } else if (bare !== undefined) add(bare);
    else if (mark === '{' || mark === '[') {
      if (key) parts.push(`${key}:`);
      key = '';
      depth += 1;
    } else if (mark === '}' || mark === ']') {
      depth -= 1;
      if (depth <= 1) endLine();
    } else if (depth <= 1) endLine();
  }
  endLine();
  return lines.join('\n').replace(/:; /g, ': ');
};

/** A saved field as the Scorer reads it: tool data as plain lines, the learner's text untouched. */
export const plainField = (field: string, value: string): string => {
  const trimmed = value.trim();
  if (LEARNER_JSON_FIELDS.has(field) || !/^[[{]/.test(trimmed)) return trimmed;
  try {
    // Tools save compact JSON; anything laid out differently was typed by the learner.
    if (JSON.stringify(JSON.parse(trimmed)) !== trimmed) return trimmed;
  } catch {
    return trimmed;
  }
  return plainJson(trimmed, true) || 'none';
};

/** A Scorer quote without tool data: earlier versions let the Scorer quote the saved JSON. */
export const plainEvidence = (evidence: string): string => {
  const labelled = /^\s*([\w-]+):\s*(?=[[{])/.exec(evidence);
  if (labelled) {
    const rest = evidence.slice(labelled[0].length);
    return LEARNER_JSON_FIELDS.has(labelled[1]!) || !/"[^"]*"/.test(rest)
      ? evidence
      : plainJson(rest) || evidence;
  }
  return /^\s*[[{"]/.test(evidence) && /"(?:id|question)"\s*:/.test(evidence)
    ? // A quote that starts inside an entry still ends its line where that entry ends.
      plainJson(/^\s*\[/.test(evidence) ? evidence : `[${evidence.replace(/^\s*(?=")/, '{')}`) ||
        evidence
    : evidence;
};

export const withPlainEvidence = (response: ScorerSubmitResponse): ScorerSubmitResponse =>
  response.status === 'scored'
    ? {
        ...response,
        score: {
          ...response.score,
          dimensions: response.score.dimensions.map((dimension) => ({
            ...dimension,
            evidence: plainEvidence(dimension.evidence),
          })),
        },
      }
    : response;
