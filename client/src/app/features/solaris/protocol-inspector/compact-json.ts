/** Pretty JSON that keeps short objects on one line, so it stays readable on a projector. */
export function compactJson(value: unknown, indent = ''): string {
    const flat = JSON.stringify(value);
    if (flat === undefined || flat.length <= 56 || value === null || typeof value !== 'object') return flat ?? '';

    const inner = `${indent}  `;
    const isArray = Array.isArray(value);
    const lines = Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .map(([key, v]) => `${inner}${isArray ? '' : `${JSON.stringify(key)}: `}${compactJson(v, inner)}`);
    const [open, close] = isArray ? ['[', ']'] : ['{', '}'];
    return `${open}\n${lines.join(',\n')}\n${indent}${close}`;
}
