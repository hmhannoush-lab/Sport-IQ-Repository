/**
 * Age safety: users under UNDERAGE_BELOW never get suggestions about alcohol,
 * drugs, nicotine or similar substances. Applied to every place the app
 * generates or displays advice text.
 */
export const UNDERAGE_BELOW = 18;

export const isUnderage = (age: number | null | undefined): boolean =>
  typeof age === "number" && Number.isFinite(age) && age < UNDERAGE_BELOW;

/** Substances and products that are off-limits for minors. Plain caffeine, food and sleep advice is not matched. */
const RESTRICTED_RE =
  /\b(alcohol|alcoholic|beer|wine|liquor|spirits?|cocktails?|hangover|cannabis|marijuana|weed|cbd|drugs?|steroids?|anabolic|nicotine|vaping|vapes?|cigarettes?|smoking|tobacco|energy drinks?|pre-?workout (?:supplements?|drinks?|powders?|stacks?)|ephedra|stimulants?)\b/i;

export const containsRestricted = (text: string): boolean => RESTRICTED_RE.test(text);

/** Returns the text, or null when the user is a minor and the text mentions a restricted substance. */
export const safeText = (text: string | null | undefined, age: number | null | undefined): string | null => {
  if (!text) return null;
  return isUnderage(age) && containsRestricted(text) ? null : text;
};

/** Picks the minor-safe wording for users under the threshold, the full wording otherwise. */
export const byAge = <T,>(age: number | null | undefined, adult: T, minor: T): T => (isUnderage(age) ? minor : adult);

/** Keeps only the lines that are safe for this user's age. */
export const safeLines = <T extends string>(lines: readonly T[] | undefined, age: number | null | undefined): T[] =>
  (lines ?? []).filter((l) => safeText(l, age) !== null);
