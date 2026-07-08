import crypto from "node:crypto";

const USER_AGENT = "PasswordSentinel/1.0 (+breach-intelligence-module)";

export interface PasswordBreachResult {
  pwned: boolean;
  count: number;
  hashPrefix: string;
  riskLevel: "critical" | "high" | "low" | "none";
}

/**
 * Checks a password against the Have I Been Pwned Pwned Passwords range API
 * using k-Anonymity: only the first 5 hex characters of the SHA-1 hash are
 * ever transmitted. The plaintext password NEVER leaves the server process,
 * and is never persisted anywhere.
 */
export async function checkPasswordBreach(password: string): Promise<PasswordBreachResult> {
  const sha1 = crypto.createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);

  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "User-Agent": USER_AGENT, "Add-Padding": "true" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`HIBP range lookup failed with status ${res.status}`);
  }

  const body = await res.text();
  const match = body
    .split("\n")
    .map((line) => line.trim().split(":"))
    .find(([lineSuffix]) => lineSuffix === suffix);

  const count = match ? Number(match[1]) : 0;
  let riskLevel: PasswordBreachResult["riskLevel"] = "none";
  if (count > 100000) riskLevel = "critical";
  else if (count > 100) riskLevel = "high";
  else if (count > 0) riskLevel = "low";

  return { pwned: count > 0, count, hashPrefix: prefix, riskLevel };
}

export interface AccountBreach {
  name: string;
  title: string;
  domain: string;
  breachDate: string;
  addedDate: string;
  pwnCount: number;
  dataClasses: string[];
  isSensitive: boolean;
  isVerified: boolean;
}

export interface AccountBreachResult {
  available: boolean;
  reason?: string;
  breachCount: number;
  breaches: AccountBreach[];
  riskLevel: "critical" | "high" | "medium" | "low" | "none" | "unknown";
}

export async function checkAccountBreaches(email: string): Promise<AccountBreachResult> {
  const apiKey = process.env.HIBP_API_KEY;
  if (!apiKey) {
    return {
      available: false,
      reason: "HIBP_API_KEY is not configured. Add a Have I Been Pwned API key to enable live account breach lookups.",
      breachCount: 0,
      breaches: [],
      riskLevel: "unknown",
    };
  }

  const res = await fetch(
    `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
    {
      headers: { "hibp-api-key": apiKey, "User-Agent": USER_AGENT },
      cache: "no-store",
    },
  );

  if (res.status === 404) {
    return { available: true, breachCount: 0, breaches: [], riskLevel: "none" };
  }
  if (res.status === 429) {
    throw Object.assign(new Error("Rate limited by Have I Been Pwned. Try again shortly."), { status: 429 });
  }
  if (!res.ok) {
    throw new Error(`HIBP account lookup failed with status ${res.status}`);
  }

  const raw = (await res.json()) as Array<{
    Name: string;
    Title: string;
    Domain: string;
    BreachDate: string;
    AddedDate: string;
    PwnCount: number;
    DataClasses: string[];
    IsSensitive: boolean;
    IsVerified: boolean;
  }>;

  const breaches: AccountBreach[] = raw.map((b) => ({
    name: b.Name,
    title: b.Title,
    domain: b.Domain,
    breachDate: b.BreachDate,
    addedDate: b.AddedDate,
    pwnCount: b.PwnCount,
    dataClasses: b.DataClasses,
    isSensitive: b.IsSensitive,
    isVerified: b.IsVerified,
  }));

  const hasSensitive = breaches.some((b) => b.isSensitive || b.dataClasses.some((d) => /password|credit|ssn|social security/i.test(d)));
  let riskLevel: AccountBreachResult["riskLevel"] = "none";
  if (breaches.length > 5 || hasSensitive) riskLevel = "critical";
  else if (breaches.length > 2) riskLevel = "high";
  else if (breaches.length > 0) riskLevel = "medium";

  return { available: true, breachCount: breaches.length, breaches, riskLevel };
}
