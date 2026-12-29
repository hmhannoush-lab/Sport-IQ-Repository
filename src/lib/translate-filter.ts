// Decides which UI strings are worth sending to the translator.
// Shared by the DOM translator; kept out of the component file so it can be tested directly.

// Strings we never bother sending to the model.
export const isTranslatable = (s: string) => {
  const trimmed = s.trim();
  if (trimmed.length < 2) return false;

  // Pure numbers / units / symbols.
  if (/^[\d\s.,:/+\-%°]+$/.test(trimmed)) return false;

  // Must contain at least one letter.
  if (!/[A-Za-z\u00C0-\u024F]/.test(trimmed)) return false;

  // Skip code-like content: operators, brackets, semicolons, backticks, etc.
  if (/[{}[\]();=<>!&|]+\s*[{}[\]();=<>!&|]+/.test(trimmed)) return false;
  if (/`[^`]+`/.test(trimmed)) return false; // backtick code
  if (/^\$[\w_]+/.test(trimmed)) return false; // $variable
  // Real code only: a keyword followed by code punctuation or a `const x =` assignment. Plain words like "for" or "if" are translated.
  if (/\b(function|const|let|var|return|import|export)\s*[(){};=]|\b(const|let|var)\s+\w+\s*=/.test(trimmed)) return false;

  // Skip standalone measurement units and short metric abbreviations.
  if (/^(bpm|kg|ml|kcal|cal|g|mg|min|mins|h|hr|hrs|hours?|steps|%|°[CF]|oz|lb|lbs|ft|in|cm|mm|m|km|mi|yd|lb|reps?|sets?| laps?)$/i.test(trimmed)) return false;

  // Skip strings that look like measurement values (number + unit).
  // e.g., "120 bpm", "8,432 steps", "72.5 kg", "2,000 kcal", "7.5 h", "65 %"
  if (/^\d[\d\s.,]*\s*(bpm|kg|ml|kcal|cal|g|mg|min|mins|h|hr|hrs|hours?|steps|%|°[CF]|oz|lb|lbs|ft|in|cm|mm|m|km|mi|yd|reps?|sets?|laps?)\b/i.test(trimmed)) return false;

  // Skip if string is dominated by non-letters (more than 3× non-letters vs letters).
  const letters = (trimmed.match(/[A-Za-z\u00C0-\u024F]/g) || []).length;
  if (letters === 0) return false;
  const nonLetters = trimmed.length - letters;
  if (nonLetters > letters * 3) return false;

  return true;
};
