const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
if (viteEnv?.VITE_API_BASE_URL) {
  const g = globalThis as unknown as { __SCRIBBLE_ENV__?: Record<string, string | undefined> };
  g.__SCRIBBLE_ENV__ = {
    ...g.__SCRIBBLE_ENV__,
    VITE_API_BASE_URL: viteEnv.VITE_API_BASE_URL,
  };
}

export * from '@scribble-it/api-client/http';
export * from '@scribble-it/api-client/storage';
