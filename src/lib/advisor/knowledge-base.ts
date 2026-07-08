export interface AdvisorTopic {
  id: string;
  keywords: string[];
  question: string;
  answer: string;
}

export const ADVISOR_TOPICS: AdvisorTopic[] = [
  {
    id: "password-manager",
    keywords: ["manager", "vault", "1password", "bitwarden", "dashlane", "store passwords"],
    question: "Should I use a password manager?",
    answer:
      "Yes — a reputable password manager (Bitwarden, 1Password, or your OS/browser's built-in manager with sync encryption) is the single highest-leverage security upgrade most people can make. It lets you use a unique, random 20+ character password for every account without memorizing any of them, removes the temptation to reuse passwords, and can auto-fill only on the legitimate domain, which also blocks many phishing attempts.",
  },
  {
    id: "best-practices",
    keywords: ["best practice", "tips", "how to create", "strong password", "improve"],
    question: "What makes a strong password in 2026?",
    answer:
      "Prioritize length over cleverness: a random 16-20 character password or a 5-6 word passphrase beats any 'clever' substitution pattern. Never reuse a password across sites. Enable MFA everywhere it's offered, prefer passkeys/authenticator apps over SMS. Avoid personal information (names, birthdays, pets) and predictable structures like Word+Year+!. Let a password manager generate and store your passwords instead of trying to memorize them.",
  },
  {
    id: "enterprise",
    keywords: ["enterprise", "company", "organization", "policy", "employees", "compliance"],
    question: "What password policy should an enterprise adopt?",
    answer:
      "Follow NIST SP 800-63B: require a minimum of 8 (ideally 12-15+) characters, screen new passwords against breached-password corpora, drop forced periodic rotation (it encourages weak incremental changes) unless there's evidence of compromise, and eliminate arbitrary complexity rules that push users toward predictable patterns. Pair this with mandatory MFA (preferably phishing-resistant methods like FIDO2 security keys or passkeys), centralized SSO, and a corporate password manager rollout to reduce shadow reuse.",
  },
  {
    id: "threats",
    keywords: ["threat", "attack", "hacker", "phishing", "credential stuffing", "brute force"],
    question: "What are the most common ways passwords get compromised?",
    answer:
      "The top vectors are: (1) credential stuffing — reused passwords from one breach tried against other sites automatically; (2) phishing — fake login pages harvesting credentials directly; (3) data breaches — plaintext or weakly-hashed databases stolen and cracked offline; (4) keyloggers/malware on compromised devices; and (5) simple guessing of weak, predictable passwords. Unique passwords plus MFA neutralize almost all of these, because a leaked password alone becomes useless without the second factor and can't be reused elsewhere.",
  },
  {
    id: "mfa",
    keywords: ["mfa", "2fa", "multi-factor", "authenticator", "passkey", "otp", "yubikey"],
    question: "Which MFA method should I use?",
    answer:
      "In order of strength: Passkeys/FIDO2 security keys (phishing-resistant, no shared secret) > authenticator app TOTP codes > push notifications > SMS/email OTP (vulnerable to SIM-swap and interception) as a last resort. Always generate and safely store backup/recovery codes when you enable MFA, and register at least two independent factors so you're never locked out.",
  },
  {
    id: "breach",
    keywords: ["breach", "pwned", "leaked", "hacked", "data leak", "hibp"],
    question: "My password or email showed up in a breach — what should I do?",
    answer:
      "Immediately change the password on the breached site to a new, unique one, and change it anywhere else you reused it (assume you did — most people do). Enable MFA on the account if you haven't. If financial or identity data was exposed, monitor statements and consider a credit freeze. Going forward, use a password manager so no single breach can cascade into other accounts.",
  },
  {
    id: "entropy",
    keywords: ["entropy", "bits", "randomness", "keyspace"],
    question: "What is password entropy and why does it matter?",
    answer:
      "Entropy measures how unpredictable a password is, in bits. Each additional bit doubles the number of guesses an attacker needs. A random lowercase 8-character password has about 38 bits of entropy (crackable in hours on modern GPUs); a random 16-character password with mixed case, digits and symbols exceeds 100 bits, effectively uncrackable by brute force in any practical timeframe. Predictable structure (dictionary words, dates, patterns) reduces *effective* entropy far below the theoretical maximum, which is why pattern-aware tools like this platform's strength engine matter more than raw character-set math.",
  },
  {
    id: "hashing",
    keywords: ["hash", "bcrypt", "argon2", "pbkdf2", "sha256", "md5", "how are passwords stored"],
    question: "How should passwords be stored on the backend?",
    answer:
      "Never store passwords in plaintext or with fast general-purpose digests (MD5, SHA-1, SHA-256) alone — GPUs compute billions of those per second. Use a purpose-built, deliberately slow password hash: Argon2id is the current best practice (memory-hard, GPU/ASIC resistant), with bcrypt and PBKDF2-SHA256 as solid, widely-supported alternatives. Always use a unique random salt per password and tune cost parameters to take roughly 250ms-1s per hash on your hardware.",
  },
];

export const DEFAULT_ADVISOR_RESPONSE =
  "I can help with password strength, entropy, hashing, breach response, MFA, enterprise policy, and password manager guidance. Try asking about one of those topics, or use the quick-topic chips above.";
