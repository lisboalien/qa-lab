import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export interface Credentials {
  email: string;
  password: string;
}

// Credentials are never in the code: they come from .env (git-ignored) or from the environment.
const envFile = resolve(__dirname, '../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in (see the README).`);
  return value;
}

/** The customer used by the suite. playwright.config.ts imports it, so a missing variable stops the run at once. */
export const customer: Credentials = {
  email: requireEnv('TOOLSHOP_EMAIL'),
  password: requireEnv('TOOLSHOP_PASSWORD'),
};

/** A user that does not exist: the site locks real accounts after a few failed logins. */
export const unknownUser: Credentials = {
  email: `nobody-${randomUUID()}@example.com`,
  password: randomUUID(),
};
