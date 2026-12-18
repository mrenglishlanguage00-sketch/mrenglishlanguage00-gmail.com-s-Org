import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

function normalizePublicSupabaseOrigin(raw: string): string {
  let cleaned = raw.trim().replace(/^["']|["']$/g, '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned) && /^[a-z0-9.-]+\.supabase\.(co|in|net)$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  try {
    const parsed = new URL(cleaned);
    if (
      parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))
    ) {
      return parsed.origin;
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizePublicSupabaseKey(raw: string): string {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned || cleaned.startsWith('sb_secret_')) return '';
  const parts = cleaned.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { role?: string };
      if (payload.role === 'service_role') return '';
    } catch {
      return '';
    }
  }
  return cleaned;
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and writes non-secret public runtime origin if configured in Build env.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            const publicUrl = normalizePublicSupabaseOrigin(
              env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || ''
            );
            const publicKey = sanitizePublicSupabaseKey(
              env.VITE_SUPABASE_ANON_KEY ||
                env.SUPABASE_PUBLISHABLE_KEY ||
                env.VITE_SUPABASE_PUBLISHABLE_KEY ||
                env.SUPABASE_ANON_KEY ||
                env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
                ''
            );
            if (publicUrl || publicKey) {
              fs.writeFileSync(
                path.join(distDir, '__public_runtime.json'),
                JSON.stringify({
                  ...(publicUrl ? {supabaseUrl: publicUrl} : {}),
                  ...(publicKey ? {supabaseAnonKey: publicKey} : {}),
                }),
                'utf8'
              );
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
