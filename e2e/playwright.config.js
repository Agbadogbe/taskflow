import { defineConfig, devices } from '@playwright/test';

// Port réservé aux tests : ne gêne pas « npm run dev » (3000 et 5173).
const PORT = 3100;

export default defineConfig({
  testDir: './tests',
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  // Compile le front puis lance la vraie API, qui le sert sur un seul port (comme « npm start »),
  // avec une base SQLite EN MÉMOIRE : backend/data/taskflow.db n'est jamais touchée.
  webServer: {
    command: 'npm --prefix ../frontend run build && node ../backend/src/server.js',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      PORT: String(PORT),
      DB_FILE: ':memory:',
      JWT_SECRET: 'secret-de-test-uniquement-0123456789abcdef',
      BCRYPT_ROUNDS: '4',
      AUTH_RATE_LIMIT: '1000',
    },
  },
});
