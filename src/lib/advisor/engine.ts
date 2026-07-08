import { ADVISOR_TOPICS, DEFAULT_ADVISOR_RESPONSE } from "./knowledge-base";
import type { StrengthReport } from "../security/strength-engine";

export interface AdvisorMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Deterministic, offline security-knowledge engine. Ships with zero external
 * dependencies so the feature works out of the box; if an LLM provider key
 * (e.g. OPENAI_API_KEY) is present in the environment this can be swapped for
 * a live model call without changing the calling API contract.
 */
export function answerQuestion(question: string): string {
  const q = question.toLowerCase();
  let best: { topic: (typeof ADVISOR_TOPICS)[number]; score: number } | null = null;

  for (const topic of ADVISOR_TOPICS) {
    const score = topic.keywords.reduce((acc, kw) => (q.includes(kw) ? acc + kw.length : acc), 0);
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }

  if (!best) return DEFAULT_ADVISOR_RESPONSE;
  return best.topic.answer;
}

export function explainStrengthReport(report: StrengthReport): string {
  const lines: string[] = [];
  lines.push(
    `This password scored ${report.score}/100 (${report.label}), with an effective entropy of about ${report.effectiveEntropyBits.toFixed(1)} bits once real-world patterns are accounted for.`,
  );

  const critical = report.weaknesses.filter((w) => w.severity === "critical");
  const warnings = report.weaknesses.filter((w) => w.severity === "warning");

  if (critical.length > 0) {
    lines.push(
      `Critical issues: ${critical.map((w) => w.title.toLowerCase()).join(", ")}. These are the first things an attacker's tooling checks for, so they should be fixed before anything else.`,
    );
  }
  if (warnings.length > 0) {
    lines.push(`Secondary concerns: ${warnings.map((w) => w.title.toLowerCase()).join(", ")}.`);
  }
  if (critical.length === 0 && warnings.length === 0) {
    lines.push("No structural weaknesses were detected — this password would resist all of the standard automated attack classes.");
  }

  lines.push(
    report.score < 65
      ? "Recommendation: replace this with a password-manager-generated random string of 16+ characters, or a 5-6 word passphrase, and never reuse it elsewhere."
      : "Recommendation: keep this password unique to a single account and store it in a password manager rather than memorizing or reusing it.",
  );

  return lines.join(" ");
}

export function suggestedQuickPrompts(): string[] {
  return ADVISOR_TOPICS.map((t) => t.question);
}
