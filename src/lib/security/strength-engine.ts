import zxcvbn from "zxcvbn";
import { COMMON_PASSWORDS_FULL } from "./common-passwords-full";
import {
  analyzeCharset,
  containsToken,
  deleetify,
  extractEmailLocalPart,
  hasDatePattern,
  hasKeyboardPattern,
  hasPhonePattern,
  hasRepeatedChars,
  hasSequentialChars,
  poolEntropyBits,
} from "./patterns";
import { estimateCrackTimes, type CrackEstimate } from "./crack-times";

const COMMON_SET = new Set(COMMON_PASSWORDS_FULL.map((p) => p.toLowerCase()));

export type Severity = "critical" | "warning" | "info" | "positive";

export interface Weakness {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
}

export interface StrengthContext {
  email?: string;
  username?: string;
  previousPasswords?: string[];
}

export interface StrengthReport {
  score: number; // 0-100
  label: "Very Weak" | "Weak" | "Fair" | "Strong" | "Very Strong";
  color: "critical" | "warning" | "info" | "success";
  entropyBits: number; // theoretical pool entropy
  effectiveEntropyBits: number; // zxcvbn guesses-derived entropy
  guesses: number;
  charset: ReturnType<typeof analyzeCharset>;
  weaknesses: Weakness[];
  crackTimes: CrackEstimate[];
  zxcvbnScore: number;
  suggestions: string[];
}

function scoreLabel(score: number): StrengthReport["label"] {
  if (score < 20) return "Very Weak";
  if (score < 40) return "Weak";
  if (score < 65) return "Fair";
  if (score < 85) return "Strong";
  return "Very Strong";
}

function scoreColor(score: number): StrengthReport["color"] {
  if (score < 20) return "critical";
  if (score < 40) return "critical";
  if (score < 65) return "warning";
  if (score < 85) return "info";
  return "success";
}

export function analyzePasswordStrength(password: string, ctx: StrengthContext = {}): StrengthReport {
  const weaknesses: Weakness[] = [];
  const charset = analyzeCharset(password);
  const entropyBits = poolEntropyBits(password);

  const userInputs = [ctx.email, extractEmailLocalPart(ctx.email), ctx.username].filter(
    (v): v is string => Boolean(v && v.length > 0),
  );

  const result = zxcvbn(password, userInputs);
  const guesses = result.guesses;
  const effectiveEntropyBits = Math.log2(Math.max(guesses, 1));

  // --- Length ---------------------------------------------------------
  if (password.length === 0) {
    weaknesses.push({ id: "empty", severity: "critical", title: "No password entered", detail: "Enter a password to begin analysis." });
  } else if (password.length < 8) {
    weaknesses.push({ id: "length-critical", severity: "critical", title: "Too short", detail: `Only ${password.length} characters. NIST and OWASP recommend a minimum of 8, ideally 12+.` });
  } else if (password.length < 12) {
    weaknesses.push({ id: "length-warning", severity: "warning", title: "Below recommended length", detail: `${password.length} characters. Aim for at least 12–16 characters for durable security.` });
  } else if (password.length >= 16) {
    weaknesses.push({ id: "length-positive", severity: "positive", title: "Excellent length", detail: `${password.length} characters provides strong resistance to brute-force attacks.` });
  }

  // --- Character diversity --------------------------------------------
  const classes = [charset.lower, charset.upper, charset.digits, charset.symbols].filter(Boolean).length;
  if (classes <= 1 && password.length > 0) {
    weaknesses.push({ id: "diversity-critical", severity: "critical", title: "Single character type", detail: "Uses only one character category. Combine upper, lower, digits and symbols." });
  } else if (classes === 2) {
    weaknesses.push({ id: "diversity-warning", severity: "warning", title: "Low character diversity", detail: "Only 2 character categories detected. Add symbols or mixed case to increase entropy." });
  } else if (classes >= 4) {
    weaknesses.push({ id: "diversity-positive", severity: "positive", title: "High character diversity", detail: "Uses uppercase, lowercase, digits and symbols." });
  }

  // --- Common / breached password list ---------------------------------
  const lower = password.toLowerCase();
  if (COMMON_SET.has(lower)) {
    weaknesses.push({ id: "common-password", severity: "critical", title: "Known common password", detail: "This exact password appears in public top-used password lists and would be tried first by attackers." });
  }

  // --- Dictionary / spatial / repeat / sequence via zxcvbn --------------
  const patternTypes = new Set(result.sequence.map((m) => m.pattern));
  if (patternTypes.has("dictionary")) {
    const dictMatch = result.sequence.find((m) => m.pattern === "dictionary");
    weaknesses.push({ id: "dictionary-word", severity: "warning", title: "Contains a dictionary word", detail: `Detected likely dictionary term "${(dictMatch as unknown as { token?: string })?.token ?? ""}" — dictionary attacks try these first.` });
  }
  if (patternTypes.has("spatial") || hasKeyboardPattern(password)) {
    weaknesses.push({ id: "keyboard-pattern", severity: "critical", title: "Keyboard walk pattern", detail: "Contains an adjacent-key pattern (e.g. qwerty, asdf) that is trivial to guess." });
  }
  if (patternTypes.has("repeat") || hasRepeatedChars(password)) {
    weaknesses.push({ id: "repeated-chars", severity: "warning", title: "Repeated characters", detail: "Contains repeated character runs (e.g. aaa, 111) which reduce effective entropy." });
  }
  if (patternTypes.has("sequence") || hasSequentialChars(password)) {
    weaknesses.push({ id: "sequential-chars", severity: "critical", title: "Sequential characters", detail: "Contains an ascending/descending run (e.g. abcd, 4321)." });
  }
  if (patternTypes.has("date") || hasDatePattern(password)) {
    weaknesses.push({ id: "date-pattern", severity: "warning", title: "Date pattern detected", detail: "Looks like it contains a calendar date or year — easily guessed from public data (birthdays, anniversaries)." });
  }

  // --- Leetspeak ---------------------------------------------------------
  const deleeted = deleetify(password);
  if (deleeted !== lower && (COMMON_SET.has(deleeted) || zxcvbn(deleeted).score <= 1)) {
    weaknesses.push({ id: "leetspeak", severity: "warning", title: "Leetspeak substitution", detail: "Simple character substitutions (e.g. @ for a, 0 for o) are well known to cracking tools and provide little real protection." });
  }

  // --- Phone numbers -------------------------------------------------
  if (hasPhonePattern(password)) {
    weaknesses.push({ id: "phone-pattern", severity: "critical", title: "Phone number pattern", detail: "Contains what looks like a phone number sequence." });
  }

  // --- Email / username inclusion --------------------------------------
  if (containsToken(password, ctx.email) || containsToken(password, extractEmailLocalPart(ctx.email))) {
    weaknesses.push({ id: "email-inclusion", severity: "critical", title: "Contains email address", detail: "Including your email (or its local part) makes the password guessable from a data breach or profile." });
  }
  if (containsToken(password, ctx.username)) {
    weaknesses.push({ id: "username-inclusion", severity: "critical", title: "Contains username", detail: "Including your username significantly weakens the password." });
  }

  // --- Reuse -------------------------------------------------------------
  if (ctx.previousPasswords?.some((p) => p.toLowerCase() === lower) && password.length > 0) {
    weaknesses.push({ id: "reused-password", severity: "critical", title: "Password reused", detail: "This password matches one already stored elsewhere in your vault history. Reuse multiplies breach impact." });
  }

  if (weaknesses.every((w) => w.severity !== "critical" && w.severity !== "warning") && password.length > 0) {
    weaknesses.push({ id: "no-major-issues", severity: "positive", title: "No major weaknesses detected", detail: "This password passed all structural and dictionary checks." });
  }

  // --- Scoring -------------------------------------------------------------
  const base = [5, 25, 50, 72, 92][result.score] ?? 0;
  let score = base;
  const criticalCount = weaknesses.filter((w) => w.severity === "critical").length;
  const warningCount = weaknesses.filter((w) => w.severity === "warning").length;
  score -= criticalCount * 9;
  score -= warningCount * 4;
  if (password.length >= 16 && classes >= 3) score += 6;
  if (password.length >= 20) score += 4;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    score,
    label: scoreLabel(score),
    color: scoreColor(score),
    entropyBits,
    effectiveEntropyBits,
    guesses,
    charset,
    weaknesses,
    crackTimes: estimateCrackTimes(guesses),
    zxcvbnScore: result.score,
    suggestions: result.feedback.suggestions.length
      ? result.feedback.suggestions
      : ["Use a unique passphrase of 4+ random words, or a manager-generated 20+ character random string."],
  };
}
