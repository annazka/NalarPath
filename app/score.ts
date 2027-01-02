export function sameAnswer(actual: string, expected: string) {
  const normalize = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
  const a = normalize(actual),
    b = normalize(expected);
  if (/^\d+\.\d{1,2}$/.test(b) && /^\d+([.,]\d{1,2})?$/.test(a))
    return Number(a.replace(",", ".")) === Number(b);
  return a === b;
}
