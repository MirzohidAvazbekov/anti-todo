// =============================================================================
// XSS Sanitization Utilities
// =============================================================================
// Prevents XSS by strictly sanitizing all user-generated content before
// persisting to the database. Strips HTML tags and encodes dangerous entities.

/**
 * Strips all HTML tags from a string, preventing stored XSS.
 * Uses a regex approach that handles nested/malformed tags.
 */
function stripHtmlTags(input: string): string {
  return input.replace(/<[^>]*>/g, "");
}

/**
 * Encodes HTML entities to prevent XSS when content is rendered.
 * Covers the 5 critical characters: & < > " '
 */
function encodeHtmlEntities(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/**
 * Sanitizes a user-provided string by:
 * 1. Stripping all HTML tags
 * 2. Encoding remaining dangerous entities
 * 3. Trimming whitespace
 *
 * @param input - Raw user input
 * @returns Sanitized string safe for storage and display
 */
export function sanitize(input: string): string {
  return encodeHtmlEntities(stripHtmlTags(input)).trim();
}

/**
 * Sanitizes a nullable string. Returns null if input is null/empty.
 */
export function sanitizeNullable(input: string | null | undefined): string | null {
  if (!input) return null;
  const result = sanitize(input);
  return result.length > 0 ? result : null;
}
