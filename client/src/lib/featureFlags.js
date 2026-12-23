/* Features that are built but not out yet. */

/** Sharing programs with other users: the Community tab, "Make public", the Public checkboxes and the
 *  Private / Public filter. While off, a program that is already public keeps "Make private". */
export const PUBLIC_PROGRAMS = false;

/** AI that LogChamp pays for: "Have AI fix this file" on import. Off since Dec 23, 2026, when the Cursor
 *  plan behind the server's key ended. While off it works only with the user's own Anthropic key, and
 *  import points to connecting an assistant instead. */
export const HOSTED_AI = false;
