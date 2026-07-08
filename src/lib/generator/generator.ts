import { DICEWARE_WORDS } from "../security/diceware-words";

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) return 0;
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
  let value: number;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);
  return value % maxExclusive;
}

function pick<T>(arr: T[]): T {
  return arr[secureRandomInt(arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{}<>?/";
const AMBIGUOUS = "il1LoO0";

export type GeneratorMode = "random" | "pronounceable" | "memorable" | "diceware" | "passphrase" | "pin";

export interface GeneratorOptions {
  mode: GeneratorMode;
  length: number; // chars for random/pronounceable; words for diceware/passphrase; digits for pin
  useUpper: boolean;
  useLower: boolean;
  useDigits: boolean;
  useSymbols: boolean;
  excludeAmbiguous: boolean;
  separator: string; // used for diceware/passphrase
  capitalize: boolean; // diceware/passphrase/memorable
  includeNumberSuffix: boolean; // diceware/passphrase
}

export const DEFAULT_GENERATOR_OPTIONS: GeneratorOptions = {
  mode: "random",
  length: 20,
  useUpper: true,
  useLower: true,
  useDigits: true,
  useSymbols: true,
  excludeAmbiguous: false,
  separator: "-",
  capitalize: true,
  includeNumberSuffix: true,
};

function buildPool(opts: GeneratorOptions): string {
  let pool = "";
  if (opts.useLower) pool += LOWER;
  if (opts.useUpper) pool += UPPER;
  if (opts.useDigits) pool += DIGITS;
  if (opts.useSymbols) pool += SYMBOLS;
  if (opts.excludeAmbiguous) {
    pool = pool
      .split("")
      .filter((c) => !AMBIGUOUS.includes(c))
      .join("");
  }
  return pool || LOWER;
}

function generateRandom(opts: GeneratorOptions): string {
  const pool = buildPool(opts);
  const required: string[] = [];
  if (opts.useLower) required.push(pick(LOWER.split("")));
  if (opts.useUpper) required.push(pick(UPPER.split("")));
  if (opts.useDigits) required.push(pick(DIGITS.split("")));
  if (opts.useSymbols) required.push(pick(SYMBOLS.split("")));

  const remaining = Math.max(0, opts.length - required.length);
  const chars = [...required];
  for (let i = 0; i < remaining; i++) chars.push(pool[secureRandomInt(pool.length)]);
  return shuffle(chars).slice(0, opts.length).join("");
}

const CONSONANTS = "bcdfghjklmnpqrstvwxyz";
const VOWELS = "aeiou";

function generatePronounceable(opts: GeneratorOptions): string {
  let result = "";
  let useConsonant = secureRandomInt(2) === 0;
  while (result.length < opts.length) {
    result += useConsonant ? pick(CONSONANTS.split("")) : pick(VOWELS.split(""));
    useConsonant = !useConsonant;
  }
  result = result.slice(0, opts.length);
  if (opts.capitalize) result = result.charAt(0).toUpperCase() + result.slice(1);
  if (opts.useDigits) result += pick(DIGITS.split(""));
  if (opts.useSymbols) result += pick(SYMBOLS.split(""));
  return result;
}

function generateMemorable(opts: GeneratorOptions): string {
  const wordCount = Math.max(2, Math.round(opts.length / 5));
  const words = Array.from({ length: wordCount }, () => pick(DICEWARE_WORDS));
  const cased = words.map((w) => (opts.capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w));
  let result = cased.join(opts.separator || "-");
  if (opts.useDigits) result += secureRandomInt(90) + 10;
  if (opts.useSymbols) result += pick(SYMBOLS.split(""));
  return result;
}

function generateDiceware(opts: GeneratorOptions, wordCount: number): string {
  const words = Array.from({ length: wordCount }, () => pick(DICEWARE_WORDS));
  const cased = words.map((w) => (opts.capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w));
  let result = cased.join(opts.separator || "-");
  if (opts.includeNumberSuffix) result += (opts.separator || "-") + (secureRandomInt(9000) + 1000);
  return result;
}

function generatePin(length: number): string {
  return Array.from({ length }, () => DIGITS[secureRandomInt(10)]).join("");
}

export interface GeneratedPassword {
  value: string;
  mode: GeneratorMode;
}

export function generatePassword(opts: GeneratorOptions): GeneratedPassword {
  switch (opts.mode) {
    case "random":
      return { value: generateRandom(opts), mode: opts.mode };
    case "pronounceable":
      return { value: generatePronounceable(opts), mode: opts.mode };
    case "memorable":
      return { value: generateMemorable(opts), mode: opts.mode };
    case "diceware":
      return { value: generateDiceware(opts, Math.max(3, opts.length)), mode: opts.mode };
    case "passphrase":
      return { value: generateDiceware({ ...opts, includeNumberSuffix: false }, Math.max(4, opts.length)), mode: opts.mode };
    case "pin":
      return { value: generatePin(Math.max(4, opts.length)), mode: opts.mode };
    default:
      return { value: generateRandom(opts), mode: "random" };
  }
}

export const POLICY_TEMPLATES: Record<string, Partial<GeneratorOptions>> = {
  nist: { mode: "passphrase", length: 5, useSymbols: false, useDigits: false },
  owasp: { mode: "random", length: 16, useUpper: true, useLower: true, useDigits: true, useSymbols: true },
  enterprise: { mode: "random", length: 20, useUpper: true, useLower: true, useDigits: true, useSymbols: true, excludeAmbiguous: true },
  banking: { mode: "random", length: 24, useUpper: true, useLower: true, useDigits: true, useSymbols: true },
  wifi: { mode: "diceware", length: 6, includeNumberSuffix: true },
};
