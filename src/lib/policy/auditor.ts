import Papa from "papaparse";
import { COMMON_PASSWORDS_FULL } from "../security/common-passwords-full";
import { hasKeyboardPattern, hasSequentialChars, analyzeCharset } from "../security/patterns";
import { analyzePasswordStrength } from "../security/strength-engine";
import { getPolicy, type PolicyDefinition } from "./policies";

const COMMON_SET = new Set(COMMON_PASSWORDS_FULL.map((p) => p.toLowerCase()));

export function extractPasswordsFromFile(fileName: string, content: string): string[] {
  const ext = fileName.split(".").pop()?.toLowerCase();

  if (ext === "json") {
    const data = JSON.parse(content);
    const arr = Array.isArray(data) ? data : Object.values(data);
    return arr
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          return (obj.password ?? obj.Password ?? obj.pwd ?? "") as string;
        }
        return "";
      })
      .filter((v): v is string => typeof v === "string" && v.length > 0);
  }

  if (ext === "csv") {
    const parsed = Papa.parse<Record<string, string>>(content, { header: true, skipEmptyLines: true });
    if (parsed.meta.fields && parsed.meta.fields.some((f) => /pass/i.test(f))) {
      const field = parsed.meta.fields.find((f) => /pass/i.test(f))!;
      return parsed.data.map((row) => row[field]).filter((v): v is string => Boolean(v));
    }
    // Fallback: no header row detected, parse as plain lines / single column
    return content
      .split(/\r?\n/)
      .map((l) => l.split(",")[0]?.trim())
      .filter((v): v is string => Boolean(v));
  }

  // txt or unknown: one password per line
  return content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export interface PasswordAuditEntry {
  index: number;
  masked: string;
  score: number;
  label: string;
  violations: { id: string; label: string; severity: "critical" | "warning" }[];
  isCommon: boolean;
  isDuplicate: boolean;
  compliant: boolean;
}

export interface AuditReport {
  policy: PolicyDefinition;
  totalCount: number;
  uniqueCount: number;
  weakCount: number;
  reusedCount: number;
  compromisedCount: number;
  compliantCount: number;
  avgScore: number;
  scoreDistribution: { bucket: string; count: number }[];
  entries: PasswordAuditEntry[];
}

function mask(pw: string): string {
  if (pw.length <= 2) return "•".repeat(pw.length);
  return `${pw[0]}${"•".repeat(Math.max(1, pw.length - 2))}${pw[pw.length - 1]}`;
}

export function runPolicyAudit(passwords: string[], policyId: string): AuditReport {
  const policy = getPolicy(policyId);
  const counts = new Map<string, number>();
  for (const pw of passwords) counts.set(pw, (counts.get(pw) ?? 0) + 1);

  let weakCount = 0;
  let reusedCount = 0;
  let compromisedCount = 0;
  let compliantCount = 0;
  let scoreSum = 0;
  const buckets = { "0-19": 0, "20-39": 0, "40-59": 0, "60-79": 0, "80-100": 0 };

  const entries: PasswordAuditEntry[] = passwords.map((pw, index) => {
    const charset = analyzeCharset(pw);
    const isCommon = COMMON_SET.has(pw.toLowerCase());
    const isDuplicate = (counts.get(pw) ?? 0) > 1;
    const strength = analyzePasswordStrength(pw);

    const ctx = {
      password: pw,
      length: pw.length,
      hasUpper: charset.upper,
      hasLower: charset.lower,
      hasDigit: charset.digits,
      hasSymbol: charset.symbols,
      isCommon,
      hasSequential: hasSequentialChars(pw),
      hasKeyboardPattern: hasKeyboardPattern(pw),
      isDuplicateInSet: isDuplicate,
    };

    const violations = policy.rules.filter((rule) => !rule.check(ctx)).map((r) => ({ id: r.id, label: r.label, severity: r.severity }));
    const compliant = violations.every((v) => v.severity !== "critical") && violations.length === 0;

    if (strength.score < 40) weakCount += 1;
    if (isDuplicate) reusedCount += 1;
    if (isCommon) compromisedCount += 1;
    if (compliant) compliantCount += 1;
    scoreSum += strength.score;

    if (strength.score < 20) buckets["0-19"] += 1;
    else if (strength.score < 40) buckets["20-39"] += 1;
    else if (strength.score < 60) buckets["40-59"] += 1;
    else if (strength.score < 80) buckets["60-79"] += 1;
    else buckets["80-100"] += 1;

    return {
      index,
      masked: mask(pw),
      score: strength.score,
      label: strength.label,
      violations,
      isCommon,
      isDuplicate,
      compliant,
    };
  });

  return {
    policy,
    totalCount: passwords.length,
    uniqueCount: counts.size,
    weakCount,
    reusedCount,
    compromisedCount,
    compliantCount,
    avgScore: passwords.length ? Math.round(scoreSum / passwords.length) : 0,
    scoreDistribution: Object.entries(buckets).map(([bucket, count]) => ({ bucket, count })),
    entries,
  };
}
