export interface AttackScenario {
  id: string;
  label: string;
  guessesPerSecond: number;
  description: string;
}

// Rates are conservative, published-benchmark-informed approximations used for
// EDUCATIONAL modeling only (not a real cracking tool).
export const ATTACK_SCENARIOS: AttackScenario[] = [
  {
    id: "online_throttled",
    label: "Online — rate limited",
    guessesPerSecond: 100 / 3600,
    description: "A login form with lockouts/CAPTCHA allowing ~100 guesses/hour.",
  },
  {
    id: "online_unthrottled",
    label: "Online — unthrottled",
    guessesPerSecond: 10,
    description: "A poorly protected login endpoint with no rate limiting.",
  },
  {
    id: "offline_slow",
    label: "Offline — slow hash (bcrypt/Argon2)",
    guessesPerSecond: 1e4,
    description: "Stolen database hashed with a memory-hard KDF, cracked on a GPU rig.",
  },
  {
    id: "offline_fast",
    label: "Offline — fast hash (MD5/SHA-1/NTLM)",
    guessesPerSecond: 1e10,
    description: "Stolen database hashed with a fast general-purpose digest on a modern GPU cluster.",
  },
  {
    id: "offline_cluster",
    label: "Offline — nation-state GPU cluster",
    guessesPerSecond: 1e12,
    description: "A large, well-funded adversary running thousands of GPUs / ASICs in parallel.",
  },
];

export function humanizeDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds > 1e17) return "effectively uncrackable";
  if (seconds < 1) return "instantly";

  const units: [number, string][] = [
    [60, "seconds"],
    [60, "minutes"],
    [24, "hours"],
    [30, "days"],
    [12, "months"],
    [Number.POSITIVE_INFINITY, "years"],
  ];

  let value = seconds;
  let label = "seconds";
  for (const [factor, unitLabel] of units) {
    if (value < factor) {
      label = unitLabel;
      break;
    }
    value /= factor;
    label = unitLabel;
  }

  if (label === "years" && value > 1e12) {
    return `${value.toExponential(2)} years`;
  }

  return `${value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString()} ${label}`;
}

export interface CrackEstimate extends AttackScenario {
  seconds: number;
  humanized: string;
}

export function estimateCrackTimes(guesses: number): CrackEstimate[] {
  return ATTACK_SCENARIOS.map((scenario) => {
    const seconds = guesses / scenario.guessesPerSecond / 2; // average-case (half the keyspace)
    return { ...scenario, seconds, humanized: humanizeDuration(seconds) };
  });
}
