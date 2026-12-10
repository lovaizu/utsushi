// The regular expressions that a test builds from text it doesn't control, such as a file path,
// which holds backslashes on Windows.

/** Gives `text` with each character that a regular expression reads as syntax escaped, so that the expression matches `text` as it is. */
export const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
