import { onRequest } from './functions/api/[[path]]';

interface WorkerAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

type WorkerEnv = Parameters<typeof onRequest>[0]['env'] & {
  ASSETS?: WorkerAssetsBinding;
};

interface PublicRuntimeConfig {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

let cachedPublicRuntime: PublicRuntimeConfig | null | undefined;

async function readPublicRuntime(request: Request, env: WorkerEnv): Promise<PublicRuntimeConfig | null> {
  if (cachedPublicRuntime !== undefined) return cachedPublicRuntime;
  if (!env.ASSETS) {
    cachedPublicRuntime = null;
    return null;
  }
  try {
    const assetUrl = new URL('/__public_runtime.json', request.url);
    const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      cachedPublicRuntime = null;
      return null;
    }
    const parsed = (await res.json()) as PublicRuntimeConfig;
    cachedPublicRuntime = parsed && typeof parsed === 'object' ? parsed : null;
    return cachedPublicRuntime;
  } catch {
    cachedPublicRuntime = null;
    return null;
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      let effectiveEnv = env;
      const hasUrl = Boolean(env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL);
      const hasAnon = Boolean(
        env.SUPABASE_ANON_KEY ||
          env.SUPABASE_PUBLISHABLE_KEY ||
          env.VITE_SUPABASE_ANON_KEY ||
          env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      );
      if ((!hasUrl || !hasAnon) && env.ASSETS) {
        const pub = await readPublicRuntime(request, env);
        if (pub && (pub.supabaseUrl || pub.supabaseAnonKey)) {
          effectiveEnv = {
            ...env,
            ...(hasUrl || !pub.supabaseUrl ? {} : { SUPABASE_URL: pub.supabaseUrl }),
            ...(hasAnon || !pub.supabaseAnonKey ? {} : { SUPABASE_ANON_KEY: pub.supabaseAnonKey }),
          };
        }
      }
      return onRequest({ request, env: effectiveEnv });
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Static assets binding is missing.', { status: 500 });
  },
};
