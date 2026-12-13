export interface AppEnv {
  DATABASE_URL?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  NOTIFICATION_EMAIL?: string;
  APP_URL?: string;
  ADMIN_BOOTSTRAP_PASSWORD?: string;
}

export function blankToUndefined(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function envFromProcess(): AppEnv {
  return normalizeEnv(process.env);
}

export function normalizeEnv(source: object | undefined): AppEnv {
  const record = (source ?? {}) as Record<string, unknown>;
  const read = (key: string) => (typeof record[key] === 'string' ? blankToUndefined(record[key]) : undefined);
  return {
    DATABASE_URL: read('DATABASE_URL'),
    SESSION_SECRET: read('SESSION_SECRET'),
    RESEND_API_KEY: read('RESEND_API_KEY'),
    EMAIL_FROM: read('EMAIL_FROM'),
    NOTIFICATION_EMAIL: read('NOTIFICATION_EMAIL'),
    APP_URL: read('APP_URL'),
    ADMIN_BOOTSTRAP_PASSWORD: read('ADMIN_BOOTSTRAP_PASSWORD'),
  };
}

export function resolveAppUrl(env: AppEnv, request: Request): string {
  if (env.APP_URL) return env.APP_URL.replace(/\/$/, '');
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export function scrubSecrets(message: string, env: AppEnv): string {
  let text = message;
  for (const secret of [env.DATABASE_URL, env.RESEND_API_KEY, env.SESSION_SECRET, env.ADMIN_BOOTSTRAP_PASSWORD]) {
    if (secret && secret.length > 4) text = text.split(secret).join('[redacted]');
  }
  return text.slice(0, 300);
}
