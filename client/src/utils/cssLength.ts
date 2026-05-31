export const cssLength = (value: number | string | undefined) =>
    value === undefined ? undefined : typeof value === 'number' ? `${value}px` : value;
