import type { Repositories } from '@learn-to-vibe-code/db';

export const LOCAL_USER_ID = 'learn-to-vibe-code-local-user';
export const LOCAL_COURSE_ID = 'learn-to-vibe-code-course';

export interface LocalLearnerRepositories {
  readonly users: Pick<Repositories['users'], 'create' | 'getById'>;
  readonly courses: Pick<Repositories['courses'], 'create' | 'getById'>;
}

/**
 * The desktop app is single-user. Every stored record hangs off these two local
 * rows instead of exposing a local identity in the interface.
 */
export const ensureLocalLearner = (repositories: LocalLearnerRepositories): void => {
  if (!repositories.users.getById(LOCAL_USER_ID)) {
    repositories.users.create({
      id: LOCAL_USER_ID,
      displayName: 'Local learner',
    });
  }
  if (!repositories.courses.getById(LOCAL_COURSE_ID)) {
    repositories.courses.create({
      id: LOCAL_COURSE_ID,
      title: 'Learn to Vibe Code',
      version: '1',
    });
  }
};
