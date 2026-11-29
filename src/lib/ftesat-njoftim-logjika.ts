export function uRritNumriIFtesave(ruajtur: string | null, tani: number): boolean {
  if (ruajtur === null || !/^\d+$/.test(ruajtur)) return false;
  return tani > Number(ruajtur);
}
