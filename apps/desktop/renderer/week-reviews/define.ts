/**
 * The review that closes a week: a recap, a quiz and a self-check. It holds no lesson work, and
 * lessons hold no review. `day` is the day of the same week that teaches it.
 */
export interface WeekReviewDay {
  readonly day: number;
  readonly title: string;
  readonly text: string;
}

export interface WeekReviewQuestion {
  /** Undefined when the question is about the learner, not about one day. */
  readonly day?: number;
  readonly ask: string;
  readonly answer: string;
}

export interface WeekReview {
  readonly recap: readonly WeekReviewDay[];
  readonly ideas: readonly string[];
  readonly quiz: readonly WeekReviewQuestion[];
  /** Right answers for a solid week, and the fewest for rereading only the missed days. */
  readonly solid: number;
  readonly reread: number;
  readonly checks: readonly { readonly day: number; readonly text: string }[];
}
