import argon2 from "argon2";

const argon2idOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1
} as const;

/** Hashes a plaintext password with Argon2id using the API's browser-auth settings. */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, argon2idOptions);
}

/** Verifies a plaintext password against a stored Argon2 password hash. */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(passwordHash, password);
  } catch {
    return false;
  }
}
