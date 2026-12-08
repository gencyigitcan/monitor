import fs from 'node:fs/promises';
import path from 'node:path';
import { hashPassword, verifyPassword } from './password';

interface StoredAdmin {
  email: string;
  passwordHash: string;
  createdAt: string;
}

const LOCAL_FILE_PATH = path.join(process.cwd(), '.pulse-admin.json');
const TMP_FILE_PATH = '/tmp/.pulse-admin.json';

async function readLocalAdmin(): Promise<StoredAdmin | null> {
  for (const filePath of [LOCAL_FILE_PATH, TMP_FILE_PATH]) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(content) as StoredAdmin;
      if (parsed.email && parsed.passwordHash) {
        return parsed;
      }
    } catch {
      // Try next location
    }
  }
  return null;
}

async function writeLocalAdmin(record: StoredAdmin): Promise<void> {
  const payload = JSON.stringify(record, null, 2);
  try {
    await fs.writeFile(LOCAL_FILE_PATH, payload, { encoding: 'utf8', mode: 0o600 });
  } catch {
    await fs.writeFile(TMP_FILE_PATH, payload, { encoding: 'utf8', mode: 0o600 });
  }
}

export async function isAdminSetupComplete(): Promise<boolean> {
  if (process.env.ADMIN_EMAIL && (process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD)) {
    return true;
  }
  const local = await readLocalAdmin();
  return local !== null;
}

export async function verifyAdminCredentials(email: string, password: string): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();

  // Priority 1: Environment variables (recommended for production)
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envHash = process.env.ADMIN_PASSWORD_HASH;
  const envPlain = process.env.ADMIN_PASSWORD;

  if (envEmail && (envHash || envPlain)) {
    if (envEmail !== normalizedEmail) return false;
    if (envHash) {
      return verifyPassword(password, envHash);
    }
    if (envPlain) {
      // Hash-compare fallback if user set plain ADMIN_PASSWORD env var
      const derived = await hashPassword(envPlain);
      return verifyPassword(password, derived);
    }
  }

  // Priority 2: Server-side local setup file
  const local = await readLocalAdmin();
  if (!local) return false;
  if (local.email.trim().toLowerCase() !== normalizedEmail) return false;

  return verifyPassword(password, local.passwordHash);
}

export async function createInitialAdmin(email: string, password: string): Promise<void> {
  const alreadySetup = await isAdminSetupComplete();
  if (alreadySetup) {
    throw new Error('Admin account is already configured');
  }

  const passwordHash = await hashPassword(password);
  await writeLocalAdmin({
    email: email.trim().toLowerCase(),
    passwordHash,
    createdAt: new Date().toISOString(),
  });
}
