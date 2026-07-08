export type SecurityLevel = "insecure" | "legacy" | "acceptable" | "recommended" | "best";

export interface AlgorithmMeta {
  id: string;
  name: string;
  category: "fast-digest" | "password-hash";
  outputBits: number | "variable";
  securityLevel: SecurityLevel;
  description: string;
  useCase: string;
  yearIntroduced: number;
}

export const HASH_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: "md5",
    name: "MD5",
    category: "fast-digest",
    outputBits: 128,
    securityLevel: "insecure",
    description: "Cryptographically broken. Collision attacks are practical and it hashes billions of guesses per second on a single GPU.",
    useCase: "Legacy checksums only. Never use for passwords.",
    yearIntroduced: 1992,
  },
  {
    id: "sha1",
    name: "SHA-1",
    category: "fast-digest",
    outputBits: 160,
    securityLevel: "insecure",
    description: "Deprecated by NIST since 2011. Practical collision attacks (SHAttered, 2017) exist. Extremely fast, unsuitable for passwords.",
    useCase: "Legacy Git object hashing. Not for security.",
    yearIntroduced: 1995,
  },
  {
    id: "sha224",
    name: "SHA-224",
    category: "fast-digest",
    outputBits: 224,
    securityLevel: "legacy",
    description: "Truncated SHA-256 variant. No known practical break, but still a fast general-purpose digest unsuitable for password storage.",
    useCase: "Certificates, checksums.",
    yearIntroduced: 2004,
  },
  {
    id: "sha256",
    name: "SHA-256",
    category: "fast-digest",
    outputBits: 256,
    securityLevel: "acceptable",
    description: "Part of SHA-2, widely used and secure as a general digest. Still far too fast for direct password hashing — GPUs compute tens of billions per second.",
    useCase: "TLS certificates, blockchain, HMAC, file integrity.",
    yearIntroduced: 2001,
  },
  {
    id: "sha384",
    name: "SHA-384",
    category: "fast-digest",
    outputBits: 384,
    securityLevel: "acceptable",
    description: "Truncated SHA-512 with a larger security margin than SHA-256. Same speed concerns for password storage.",
    useCase: "TLS, certificate fingerprints.",
    yearIntroduced: 2001,
  },
  {
    id: "sha512",
    name: "SHA-512",
    category: "fast-digest",
    outputBits: 512,
    securityLevel: "acceptable",
    description: "Larger digest, performs faster than SHA-256 on 64-bit hardware. Still unsuitable alone for password storage.",
    useCase: "Digital signatures, integrity verification.",
    yearIntroduced: 2001,
  },
  {
    id: "sha3",
    name: "SHA3-256",
    category: "fast-digest",
    outputBits: 256,
    securityLevel: "acceptable",
    description: "Keccak-based, structurally different from SHA-2, adding defense-in-depth. Still a fast digest — not suitable for password storage.",
    useCase: "Modern protocols wanting SHA-2 algorithm diversity.",
    yearIntroduced: 2015,
  },
  {
    id: "bcrypt",
    name: "bcrypt",
    category: "password-hash",
    outputBits: 184,
    securityLevel: "recommended",
    description: "Purpose-built password hash based on Blowfish with a tunable cost factor. Deliberately slow to resist brute-force and GPU attacks.",
    useCase: "General-purpose password storage (cost factor 10-12+).",
    yearIntroduced: 1999,
  },
  {
    id: "pbkdf2",
    name: "PBKDF2-SHA256",
    category: "password-hash",
    outputBits: "variable",
    securityLevel: "recommended",
    description: "NIST-approved key derivation via repeated HMAC iterations. Widely supported and FIPS-compliant, but less GPU-resistant than Argon2.",
    useCase: "FIPS-regulated environments, mobile keychains.",
    yearIntroduced: 2000,
  },
  {
    id: "argon2id",
    name: "Argon2id",
    category: "password-hash",
    outputBits: "variable",
    securityLevel: "best",
    description: "Winner of the 2015 Password Hashing Competition. Memory-hard, tunable across time/memory/parallelism, resists GPU and ASIC attacks best.",
    useCase: "OWASP's top recommendation for new applications.",
    yearIntroduced: 2015,
  },
];

export function getAlgorithm(id: string): AlgorithmMeta | undefined {
  return HASH_ALGORITHMS.find((a) => a.id === id);
}
