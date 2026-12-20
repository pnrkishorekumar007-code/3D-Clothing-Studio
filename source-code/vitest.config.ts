import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const DEFAULT_TEST_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:55432/clothing_studio_test?schema=public";

function databaseName(url: string): string | null {
  try {
    const name = decodeURIComponent(new URL(url).pathname.replace(/^\/+/u, ""));
    return name.length > 0 ? name : null;
  } catch {
    return null;
  }
}

// Fail closed unless tests resolve to the dedicated test database. An explicit
// TEST_DATABASE_URL (CI/local override) must name clothing_studio_test; runtime DATABASE_URL is
// reused only when it already names that database, otherwise the local Docker default applies.
function resolveTestDatabaseUrl(): string {
  const explicit = process.env.TEST_DATABASE_URL;
  if (explicit !== undefined) {
    if (databaseName(explicit) !== "clothing_studio_test") {
      throw new Error(
        "Refusing to run tests: TEST_DATABASE_URL must target the clothing_studio_test database.",
      );
    }
    return explicit;
  }
  const runtime = process.env.DATABASE_URL;
  if (runtime !== undefined && databaseName(runtime) === "clothing_studio_test") {
    return runtime;
  }
  return DEFAULT_TEST_DATABASE_URL;
}

const TEST_DATABASE_URL = resolveTestDatabaseUrl();

/** Test-only values. CSRF keys are throwaway 32-byte base64 strings, never used outside tests. */
const TEST_CSRF_CURRENT = Buffer.from("0123456789abcdef0123456789abcdef", "utf8").toString(
  "base64",
);
const TEST_CSRF_PREVIOUS = Buffer.from("fedcba9876543210fedcba9876543210", "utf8").toString(
  "base64",
);

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      DIRECT_URL: TEST_DATABASE_URL,
      APP_ORIGIN: "http://localhost:3000",
      CSRF_KEY_CURRENT_ID: "test-current",
      CSRF_KEY_CURRENT: TEST_CSRF_CURRENT,
      CSRF_KEY_PREVIOUS_ID: "test-previous",
      CSRF_KEY_PREVIOUS: TEST_CSRF_PREVIOUS,
      PASSWORD_BCRYPT_COST: "10",
      RATE_LIMIT_WINDOW_SECONDS: "60",
      RATE_LIMIT_REGISTER_MAX: "4",
      RATE_LIMIT_LOGIN_MAX: "5",
      RATE_LIMIT_PASSWORD_CHANGE_MAX: "3",
      UPLOAD_MAX_BYTES: "10485760",
      UPLOAD_MAX_DIMENSION_PX: "4096",
    },
  },
});
