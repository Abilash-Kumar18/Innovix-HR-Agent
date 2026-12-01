/**
 * Minimal className joiner.
 *
 * `clsx`/`tailwind-merge` are not available in this project, so this covers
 * the only two cases we actually use: conditional strings and nesting.
 * Later values win for identical keys only in the sense that they appear later
 * in the output — use the component API (variant/size props) when a value must
 * reliably override a base class.
 */
export type ClassValue = string | number | null | undefined | false | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];

  for (const input of inputs) {
    if (!input && input !== 0) continue;

    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) out.push(nested);
    } else {
      out.push(String(input));
    }
  }

  return out.join(' ');
}
