export function allowAdminBootstrap(env: NodeJS.ProcessEnv): boolean {
  return env.NODE_ENV !== 'production' && env.ENABLE_LOCAL_ADMIN_SETUP === 'true'
    && ['127.0.0.1', '::1'].includes(env.HOST ?? '');
}

export function assertDeploymentConfig(env: NodeJS.ProcessEnv): void {
  if (env.NODE_ENV === 'production' && (env.AUTH_SESSION_SECRET?.trim().length ?? 0) < 32) {
    throw new Error('Production requires a stable AUTH_SESSION_SECRET of at least 32 characters.');
  }
}
