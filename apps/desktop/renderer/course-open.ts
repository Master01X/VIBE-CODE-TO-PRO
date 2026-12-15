/**
 * True only in the dev app, where every lesson and tool is open for testing. The main process
 * decides from `app.isPackaged`, so the installed app always keeps its locks.
 */
export const isWholeCourseOpen = (): boolean => globalThis.vibelyCourseOpen === true;
