import { defineConfig } from '@playwright/test';
import { execFileSync } from 'child_process';

interface SupabaseStatus {
  API_URL: string;
  ANON_KEY: string;
  SERVICE_ROLE_KEY: string;
}

function getSupabaseStatus(): SupabaseStatus {
  try {
    return JSON.parse(
      execFileSync('npx', ['--yes', 'supabase@3.4.0', 'status', '--workdir', 'e2e', '-o', 'json'], {
        encoding: 'utf8',
      })
    ) as SupabaseStatus;
  } catch {
    throw new Error('Start the local Supabase stack first: npm run e2e:supabase');
  }
}

const status = getSupabaseStatus();

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: 'http://localhost:3000',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
      NEXT_PUBLIC_MOCK_OAUTH: 'true',
    },
  },
});
