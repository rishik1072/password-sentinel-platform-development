// Shared pattern-detection primitives used by both the lightweight client
// heuristics and the deep server-side analysis engine.

export const KEYBOARD_ROWS = [
  "`1234567890-=",
  "qwertyuiop[]\\",
  "asdfghjkl;'",
  "zxcvbnm,./",
  "1qaz2wsx3edc",
];

export const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "!": "i",
  "3": "e",
  "4": "a",
  "@": "a",
  "5": "s",
  "$": "s",
  "7": "t",
  "+": "t",
  "8": "b",
  "9": "g",
};

export function deleetify(input: string): string {
  return input
    .toLowerCase()
    .split("")
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join("");
}

export function hasSequentialChars(input: string, minRun = 4): boolean {
  const lower = input.toLowerCase();
  let ascRun = 1;
  let descRun = 1;
  for (let i = 1; i < lower.length; i++) {
    const prev = lower.charCodeAt(i - 1);
    const cur = lower.charCodeAt(i);
    ascRun = cur === prev + 1 ? ascRun + 1 : 1;
    descRun = cur === prev - 1 ? descRun + 1 : 1;
    if (ascRun >= minRun || descRun >= minRun) return true;
  }
  return false;
}

export function hasRepeatedChars(input: string, minRun = 3): boolean {
  let run = 1;
  for (let i = 1; i < input.length; i++) {
    run = input[i] === input[i - 1] ? run + 1 : 1;
    if (run >= minRun) return true;
  }
  return false;
}

export function hasKeyboardPattern(input: string, minRun = 4): boolean {
  const lower = input.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i <= row.length - minRun; i++) {
      const forward = row.slice(i, i + minRun);
      const backward = forward.split("").reverse().join("");
      if (lower.includes(forward) || lower.includes(backward)) return true;
    }
  }
  return false;
}

const DATE_PATTERNS = [
  /(19|20)\d{2}[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])/, // yyyy-mm-dd
  /(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](19|20)?\d{2}/, // dd-mm-yyyy
  /(0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])[-/.](19|20)?\d{2}/, // mm-dd-yyyy
  /\b(19|20)\d{2}\b/, // bare year
];

export function hasDatePattern(input: string): boolean {
  return DATE_PATTERNS.some((re) => re.test(input));
}

const PHONE_PATTERNS = [
  /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/, // US style
  /\b\+?\d{1,3}[-.\s]?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b/,
  /\b\d{10,12}\b/,
];

export function hasPhonePattern(input: string): boolean {
  return PHONE_PATTERNS.some((re) => re.test(input));
}

export function containsToken(password: string, token?: string | null, minLen = 3): boolean {
  if (!token) return false;
  const clean = token.trim().toLowerCase();
  if (clean.length < minLen) return false;
  return password.toLowerCase().includes(clean);
}

export function extractEmailLocalPart(email?: string | null): string | undefined {
  if (!email) return undefined;
  return email.split("@")[0];
}

export interface CharsetInfo {
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  unicode: boolean;
  poolSize: number;
}

export function analyzeCharset(password: string): CharsetInfo {
  const lower = /[a-z]/.test(password);
  const upper = /[A-Z]/.test(password);
  const digits = /[0-9]/.test(password);
  const symbols = /[^a-zA-Z0-9]/.test(password);
  const unicode = /[^\x00-\x7F]/.test(password);

  let poolSize = 0;
  if (lower) poolSize += 26;
  if (upper) poolSize += 26;
  if (digits) poolSize += 10;
  if (symbols) poolSize += 33;
  if (unicode) poolSize += 100; // conservative estimate for extended/unicode ranges

  return { lower, upper, digits, symbols, unicode, poolSize: poolSize || 1 };
}

export function poolEntropyBits(password: string): number {
  const { poolSize } = analyzeCharset(password);
  if (password.length === 0) return 0;
  return password.length * Math.log2(poolSize);
}
