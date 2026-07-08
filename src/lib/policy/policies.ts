export interface PolicyRule {
  id: string;
  label: string;
  check: (ctx: PolicyCheckContext) => boolean;
  severity: "critical" | "warning";
}

export interface PolicyCheckContext {
  password: string;
  length: number;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  isCommon: boolean;
  hasSequential: boolean;
  hasKeyboardPattern: boolean;
  isDuplicateInSet: boolean;
}

export interface PolicyDefinition {
  id: string;
  name: string;
  authority: string;
  summary: string;
  minLength: number;
  rotationDays: number | null;
  reuseHistory: number;
  requiredClasses: number;
  rules: PolicyRule[];
}

const minLengthRule = (min: number): PolicyRule => ({
  id: "min-length",
  label: `Minimum length of ${min} characters`,
  severity: "critical",
  check: (ctx) => ctx.length >= min,
});

const classesRule = (count: number): PolicyRule => ({
  id: "char-classes",
  label: `Uses at least ${count} of 4 character classes`,
  severity: "warning",
  check: (ctx) => [ctx.hasUpper, ctx.hasLower, ctx.hasDigit, ctx.hasSymbol].filter(Boolean).length >= count,
});

const noCommonRule: PolicyRule = {
  id: "no-common",
  label: "Not present in known breached/common password corpus",
  severity: "critical",
  check: (ctx) => !ctx.isCommon,
};

const noSequentialRule: PolicyRule = {
  id: "no-sequential",
  label: "No sequential character runs (abcd, 1234)",
  severity: "warning",
  check: (ctx) => !ctx.hasSequential,
};

const noKeyboardRule: PolicyRule = {
  id: "no-keyboard",
  label: "No keyboard-walk patterns (qwerty, asdf)",
  severity: "warning",
  check: (ctx) => !ctx.hasKeyboardPattern,
};

const noDuplicateRule: PolicyRule = {
  id: "no-duplicate",
  label: "Not reused elsewhere in the uploaded dataset",
  severity: "warning",
  check: (ctx) => !ctx.isDuplicateInSet,
};

export const POLICIES: PolicyDefinition[] = [
  {
    id: "nist",
    name: "NIST SP 800-63B",
    authority: "NIST Digital Identity Guidelines",
    summary: "Modern federal guidance: prioritizes length and breach-list screening over forced complexity or periodic rotation.",
    minLength: 8,
    rotationDays: null,
    reuseHistory: 0,
    requiredClasses: 1,
    rules: [minLengthRule(8), noCommonRule, noSequentialRule],
  },
  {
    id: "owasp",
    name: "OWASP ASVS 4.0",
    authority: "OWASP Application Security Verification Standard",
    summary: "Application security baseline: 12+ character minimum, breach-list checks, no mandatory rotation.",
    minLength: 12,
    rotationDays: null,
    reuseHistory: 0,
    requiredClasses: 2,
    rules: [minLengthRule(12), classesRule(2), noCommonRule, noSequentialRule, noKeyboardRule],
  },
  {
    id: "enterprise",
    name: "Enterprise Strict Policy",
    authority: "Password Sentinel — Enterprise Template",
    summary: "Conservative internal policy for regulated environments: long minimum length, full complexity, rotation and reuse controls.",
    minLength: 14,
    rotationDays: 90,
    reuseHistory: 5,
    requiredClasses: 3,
    rules: [minLengthRule(14), classesRule(3), noCommonRule, noSequentialRule, noKeyboardRule, noDuplicateRule],
  },
];

export function getPolicy(id: string): PolicyDefinition {
  return POLICIES.find((p) => p.id === id) ?? POLICIES[0];
}
