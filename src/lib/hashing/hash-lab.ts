import {
  md5,
  sha1,
  createSHA224,
  sha256,
  sha384,
  sha512,
  sha3,
  bcrypt as hashWasmBcrypt,
  argon2id as hashWasmArgon2id,
  pbkdf2 as hashWasmPbkdf2,
  createSHA256,
} from "hash-wasm";
import crypto from "node:crypto";
import { getAlgorithm, HASH_ALGORITHMS } from "./algorithms";

export interface HashComputeResult {
  algorithmId: string;
  name: string;
  hash: string;
  timeMs: number;
  securityLevel: string;
  description: string;
}

async function computeOne(algorithmId: string, input: string): Promise<HashComputeResult> {
  const meta = getAlgorithm(algorithmId);
  if (!meta) throw new Error(`Unknown algorithm: ${algorithmId}`);
  const start = performance.now();
  let hash: string;

  switch (algorithmId) {
    case "md5":
      hash = await md5(input);
      break;
    case "sha1":
      hash = await sha1(input);
      break;
    case "sha224": {
      const hasher = await createSHA224();
      hasher.init();
      hasher.update(input);
      hash = hasher.digest("hex");
      break;
    }
    case "sha256":
      hash = await sha256(input);
      break;
    case "sha384":
      hash = await sha384(input);
      break;
    case "sha512":
      hash = await sha512(input);
      break;
    case "sha3":
      hash = await sha3(input, 256);
      break;
    case "bcrypt": {
      const salt = crypto.randomBytes(16);
      hash = await hashWasmBcrypt({ password: input, salt, costFactor: 10, outputType: "encoded" });
      break;
    }
    case "pbkdf2": {
      const salt = crypto.randomBytes(16);
      const derived = await hashWasmPbkdf2({
        password: input,
        salt,
        iterations: 100_000,
        hashLength: 32,
        hashFunction: createSHA256(),
        outputType: "hex",
      });
      hash = `pbkdf2-sha256$i=100000$${salt.toString("hex")}$${derived}`;
      break;
    }
    case "argon2id": {
      const salt = crypto.randomBytes(16);
      hash = await hashWasmArgon2id({
        password: input,
        salt,
        iterations: 3,
        parallelism: 1,
        memorySize: 19456,
        hashLength: 32,
        outputType: "encoded",
      });
      break;
    }
    default:
      throw new Error(`Unsupported algorithm: ${algorithmId}`);
  }

  return {
    algorithmId,
    name: meta.name,
    hash,
    timeMs: performance.now() - start,
    securityLevel: meta.securityLevel,
    description: meta.description,
  };
}

export async function computeAllHashes(input: string, algorithmIds?: string[]): Promise<HashComputeResult[]> {
  const ids = algorithmIds && algorithmIds.length > 0 ? algorithmIds : HASH_ALGORITHMS.map((a) => a.id);
  const results: HashComputeResult[] = [];
  for (const id of ids) {
    // Sequential to keep relative timing measurements meaningful and avoid WASM re-entrancy issues.
    results.push(await computeOne(id, input));
  }
  return results;
}
