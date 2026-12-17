import { onRequest } from './functions/api/[[path]]';

interface WorkerAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

type WorkerEnv = Parameters<typeof onRequest>[0]['env'] & {
  ASSETS?: WorkerAssetsBinding;
};

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return onRequest({ request, env });
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Static assets binding is missing.', { status: 500 });
  },
};
