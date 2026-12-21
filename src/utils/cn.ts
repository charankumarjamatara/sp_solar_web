/**
 * Utility helper to merge class names cleanly
 */
export function cn(...classes: (string | number | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
