import { afterAll, afterEach, beforeAll } from "vitest";

// Global test setup
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = "test";
  process.env.CORS_ORIGIN = "*";
  process.env.GITHUB_TOKEN = "test-token";
});

afterEach(() => {
  // Clean up after each test
  // Reset any global state if needed
});

afterAll(() => {
  // Clean up after all tests
});
