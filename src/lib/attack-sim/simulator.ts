import { md5 } from "hash-wasm";
import zxcvbn from "zxcvbn";
import { COMMON_PASSWORDS_FULL } from "../security/common-passwords-full";
import { analyzeCharset, deleetify } from "../security/patterns";
import { ATTACK_SCENARIOS, humanizeDuration } from "../security/crack-times";

export type AttackId = "dictionary" | "rainbow" | "bruteforce" | "mask" | "hybrid";

export interface AttackResult {
  id: AttackId;
  label: string;
  description: string;
  recovered: boolean;
  attempts: number;
  searchSpace: number;
  seconds: number;
  humanizedTime: string;
  rate: number;
  notes: string;
}

// GPU-class rate used for all offline simulations (single high-end rig, hashcat-style benchmark order of magnitude).
const SIM_RATE = 2.1e10; // ~21 billion guesses/sec, representative of MD5 on an 8x RTX-class rig

let rainbowTablePromise: Promise<Map<string, string>> | null = null;

/** Lazily builds an in-memory MD5 lookup table from the common-password corpus (educational rainbow-table stand-in). */
function getRainbowTable(): Promise<Map<string, string>> {
  if (!rainbowTablePromise) {
    rainbowTablePromise = (async () => {
      const map = new Map<string, string>();
      for (const pw of COMMON_PASSWORDS_FULL) {
        map.set(await md5(pw), pw);
      }
      return map;
    })();
  }
  return rainbowTablePromise;
}

function compressToMask(password: string): { mask: string; keyspace: number } {
  if (password.length === 0) return { mask: "", keyspace: 1 };
  const classOf = (ch: string) => {
    if (/[a-z]/.test(ch)) return { token: "?l", size: 26 };
    if (/[A-Z]/.test(ch)) return { token: "?u", size: 26 };
    if (/[0-9]/.test(ch)) return { token: "?d", size: 10 };
    return { token: "?s", size: 33 };
  };
  let mask = "";
  let keyspace = 1;
  for (const ch of password) {
    const { token, size } = classOf(ch);
    mask += token;
    keyspace *= size;
  }
  return { mask, keyspace };
}

async function simulateDictionary(password: string): Promise<AttackResult> {
  const lower = password.toLowerCase();
  const deleeted = deleetify(password);
  const idx = COMMON_PASSWORDS_FULL.findIndex((p) => p === lower || p === deleeted);
  const rate = 5e6; // dictionary attacks are typically bottlenecked by list size, not raw hash rate
  const recovered = idx !== -1;
  const attempts = recovered ? idx + 1 : COMMON_PASSWORDS_FULL.length;
  const seconds = attempts / rate;
  return {
    id: "dictionary",
    label: "Dictionary Attack",
    description: "Tries every entry from a curated list of real-world breached and common passwords, in popularity order.",
    recovered,
    attempts,
    searchSpace: COMMON_PASSWORDS_FULL.length,
    seconds,
    humanizedTime: humanizeDuration(seconds),
    rate,
    notes: recovered
      ? `Matched entry #${attempts} in a ${COMMON_PASSWORDS_FULL.length.toLocaleString()}-word corpus.`
      : `Exhausted the ${COMMON_PASSWORDS_FULL.length.toLocaleString()}-word corpus without a match.`,
  };
}

async function simulateRainbow(password: string): Promise<AttackResult> {
  const table = await getRainbowTable();
  const hash = await md5(password);
  const recovered = table.has(hash);
  const rate = 5e8; // table lookups are near-instant once precomputed; dominated by hash+lookup cost
  const attempts = table.size;
  const seconds = recovered ? 0.02 : attempts / rate;
  return {
    id: "rainbow",
    label: "Rainbow Table Lookup",
    description: "Looks up the password's unsalted MD5 digest inside a precomputed hash → plaintext table (effective only against unsalted, fast-hashed databases).",
    recovered,
    attempts,
    searchSpace: table.size,
    seconds,
    humanizedTime: humanizeDuration(seconds),
    rate,
    notes: recovered
      ? "Instant recovery — precomputed tables defeat unsalted fast hashes regardless of password complexity."
      : "No precomputed entry found. Proper salting (as used by bcrypt/Argon2/PBKDF2) makes this entire attack class ineffective.",
  };
}

function simulateBruteForce(password: string): AttackResult {
  const { poolSize } = analyzeCharset(password);
  const length = password.length || 1;
  const searchSpace = Math.pow(poolSize, length);
  const rate = SIM_RATE;
  const seconds = searchSpace / rate / 2;
  return {
    id: "bruteforce",
    label: "Brute Force",
    description: "Exhaustively tries every possible character combination for the detected charset and length — the attacker's last resort.",
    recovered: seconds < 60 * 60 * 24 * 365 * 5,
    attempts: searchSpace,
    searchSpace,
    seconds,
    humanizedTime: humanizeDuration(seconds),
    rate,
    notes: `Charset size ${poolSize}, length ${length} → keyspace of ${searchSpace.toExponential(2)} combinations.`,
  };
}

function simulateMask(password: string): AttackResult {
  const { mask, keyspace } = compressToMask(password);
  const rate = SIM_RATE;
  const seconds = keyspace / rate / 2;
  return {
    id: "mask",
    label: "Mask Attack",
    description: "Assumes the attacker has guessed the structural pattern of the password (e.g. Capital + lowercase + digits) via OSINT or policy knowledge, drastically shrinking the keyspace.",
    recovered: seconds < 60 * 60 * 24 * 365 * 5,
    attempts: keyspace,
    searchSpace: keyspace,
    seconds,
    humanizedTime: humanizeDuration(seconds),
    rate,
    notes: `Inferred mask: ${mask || "n/a"} — a targeted mask can be orders of magnitude faster than blind brute force.`,
  };
}

function simulateHybrid(password: string): AttackResult {
  const match = password.match(/^([A-Za-z]+)([0-9]*)([^A-Za-z0-9]*)$/);
  const rate = SIM_RATE;
  if (!match || !match[1]) {
    const seconds = Math.pow(analyzeCharset(password).poolSize, password.length || 1) / rate / 2;
    return {
      id: "hybrid",
      label: "Hybrid Attack",
      description: "Combines a dictionary word with appended digits/symbols — the most common human password pattern (Word + Year, Word + !).",
      recovered: false,
      attempts: Number.MAX_SAFE_INTEGER,
      searchSpace: Number.MAX_SAFE_INTEGER,
      seconds,
      humanizedTime: humanizeDuration(seconds),
      rate,
      notes: "No clean word+suffix structure detected — hybrid strategy does not apply cleanly.",
    };
  }
  const [, word, digits, symbols] = match;
  const lowerWord = word.toLowerCase();
  const deleetedWord = deleetify(word);
  const wordRank = COMMON_PASSWORDS_FULL.findIndex((p) => p === lowerWord || p === deleetedWord);
  const dictSize = wordRank === -1 ? 50000 : wordRank + 1;
  const digitSpace = digits ? Math.pow(10, digits.length) : 1;
  const symbolSpace = symbols ? Math.pow(33, symbols.length) : 1;
  const attempts = dictSize * digitSpace * symbolSpace;
  const seconds = attempts / rate / 2;
  const recovered = wordRank !== -1 && attempts < 1e13;
  return {
    id: "hybrid",
    label: "Hybrid Attack",
    description: "Combines a dictionary word with appended digits/symbols — the most common human password pattern (Word + Year, Word + !).",
    recovered,
    attempts,
    searchSpace: attempts,
    seconds,
    humanizedTime: humanizeDuration(seconds),
    rate,
    notes:
      wordRank !== -1
        ? `Base word "${word}" ranked #${wordRank + 1} in the common corpus, combined with a ${digitSpace * symbolSpace}-value suffix space.`
        : `Base word "${word}" not found in the corpus — treated as a generic ${dictSize.toLocaleString()}-word estimate.`,
  };
}

export async function runAttackSimulations(password: string) {
  const [dictionary, rainbow] = await Promise.all([simulateDictionary(password), simulateRainbow(password)]);
  const bruteforce = simulateBruteForce(password);
  const mask = simulateMask(password);
  const hybrid = simulateHybrid(password);
  const zx = zxcvbn(password);

  return {
    results: [dictionary, rainbow, mask, hybrid, bruteforce] as AttackResult[],
    fastestSuccessful: [dictionary, rainbow, mask, hybrid, bruteforce]
      .filter((r) => r.recovered)
      .sort((a, b) => a.seconds - b.seconds)[0]?.id ?? null,
    referenceScenarios: ATTACK_SCENARIOS,
    zxcvbnScore: zx.score,
  };
}
