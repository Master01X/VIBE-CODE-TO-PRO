// The tutor sends earlier turns to the model HTML-escaped (`&lt;conversation_history …&gt;`),
// and models sometimes echo that escaped form. Markdown decodes the entities back into
// visible tags, so match the raw, named-entity and numeric-entity forms of `<` and `>`.
const TAG_OPEN = String.raw`(?:<|&lt;|&#0*60;|&#x0*3c;)`;
const TAG_CLOSE = String.raw`(?:>|&gt;|&#0*62;|&#x0*3e;)`;
const TAG_NAME = '(?:lesson_context|learner_message|work_in_progress|conversation_history)';
const envelopeTag = new RegExp(
  String.raw`${TAG_OPEN}\/?${TAG_NAME}\b(?:\s+(?:(?!${TAG_OPEN}|${TAG_CLOSE})[^\n]){0,100})?\s*${TAG_CLOSE}`,
  'gi',
);
/** The end of a reply that may still grow into an envelope tag. */
const unfinishedTag = new RegExp(
  String.raw`(?:${TAG_OPEN}\/?(?:[a-z_]{0,20}|${TAG_NAME}\b[^\n]{0,120})|&[#a-z0-9]{0,6})$`,
  'i',
);

export const removeTutorPromptEnvelopeTags = (content: string): string =>
  content.replace(envelopeTag, '');

/** The same for a reply that is still arriving: a tag that is only half there waits. */
export const arrivedTutorReply = (content: string): string =>
  removeTutorPromptEnvelopeTags(content).replace(unfinishedTag, '');
