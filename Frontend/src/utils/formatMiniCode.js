/**
 * Safe indentation formatter for .mini source code.
 * Normalizes leading whitespace based on brace depth while preserving
 * all tokens, comments, and blank lines.
 */
export function formatMiniCode(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  let indentLevel = 0;
  const indentUnit = '    ';

  const formatted = lines.map((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      return '';
    }

    if (trimmed.startsWith('}')) {
      indentLevel = Math.max(0, indentLevel - 1);
    }

    const resultLine = `${indentUnit.repeat(indentLevel)}${trimmed}`;

    // Count net braces outside single-line comments
    const codePart = trimmed.replace(/\/\/.*$/, '');
    const opens = (codePart.match(/\{/g) || []).length;
    const closes = (codePart.match(/\}/g) || []).length;
    const startsWithClose = trimmed.startsWith('}') ? 1 : 0;

    indentLevel = Math.max(0, indentLevel + opens - Math.max(0, closes - startsWithClose));
    return resultLine;
  });

  return formatted.join('\n');
}
