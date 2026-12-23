/**
 * Which legal texts the site shows. 'today': the words in this folder, the same as on the site before its redesign, character
 * for character (scripts/compare-legal.mjs proves it). 'new': the texts in legal-drafts/. Change this one word, build, done;
 * the build stops as long as one of the new texts has an open point in it.
 */
export const TEXTS: 'today' | 'new' = 'today';
