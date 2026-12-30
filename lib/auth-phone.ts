/** Normalize South African local numbers and explicitly international numbers to E.164. */
export function normalizePhone(input: string): string | null {
  let value = input.trim().replace(/[\s()-]/g, "");
  if (/^0[1-9]\d{8}$/.test(value)) value = "+27" + value.slice(1);
  else if (/^27[1-9]\d{8}$/.test(value)) value = "+" + value;
  else if (value.startsWith("00")) value = "+" + value.slice(2);
  if (!/^\+[1-9]\d{7,14}$/.test(value)) return null;
  if (value.startsWith("+27") && !/^\+27[1-9]\d{8}$/.test(value)) return null;
  return value;
}

export function isSmsCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}
