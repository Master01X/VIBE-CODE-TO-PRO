/**
 * A local guard for text the learner is about to send to an AI: keys, passwords, shared
 * logins, .env lines, emails and phone numbers. Placeholders pass. It cannot spot every name
 * or private detail, and the screens that use it say so.
 */

/** A secret or personal data, unless it is clearly a placeholder. */
const SENSITIVE: readonly (readonly [RegExp, string])[] = [
  [/\b(sk|pk|rk|ghp|gho|xox[abp]|nvapi|AKIA)[-_][A-Za-z0-9-]{8,}/, 'looks like an API key'],
  [
    /\b(here is|here[’']s|this is|i pasted|pasting|i[’']ve added) (my|our|the) ([\w-]+ ){0,3}(key|password|login|token|secret|credentials)\b/i,
    'shares a key or login',
  ],
  [
    /\b(here is|here[’']s|this is|i pasted|pasting|i[’']ve added|attached) (my|our|the) \.env\b/i,
    'shares a .env file',
  ],
  [/\breal (api )?(key|password|token|secret) (pasted|is|goes)\b/i, 'says it holds a real key'],
  [/\b(password|passwd|pwd)\s*[:=]\s*\S+/i, 'holds a password'],
  [/\b(api[_ -]?key|secret|token)\s*[:=]\s*\S+/i, 'holds a key or token'],
  [/^[A-Z][A-Z0-9_]{2,}=\S+/m, 'looks like a line from a .env file'],
  [/[\w.+-]+@[\w-]+\.[A-Za-z][\w.-]*/, 'holds an email address'],
  [/(\+\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}\b/, 'holds a phone number'],
  [/\b[A-Za-z0-9]{32,}\b/, 'holds a long code that may be a key'],
];

/** `<API_KEY>`, `[your key]`, `your_api_key_here`, `x@example.com` and the like are fine. */
const PLACEHOLDER =
  /<[^>]*>|\[[^\]]*\]|\byour[_ ]\w+|\bexample\.(com|org)\b|\bxxx+\b|_here\b|-TEST-/i;

/** Why the text looks like it holds a secret or personal data, or null. */
export const sensitiveReason = (text: string): string | null => {
  // A bracket is normally a placeholder, but not one that says it holds the real thing.
  if (/\[(?:the |an? )?real [^\]]*\b(key|password|login|token|secret|email|username)/i.test(text))
    return 'says it holds a real login or key';
  for (const [pattern, reason] of SENSITIVE) {
    const match = text.match(pattern);
    if (match && !PLACEHOLDER.test(match[0])) return reason;
  }
  return null;
};
