import { defineConfig } from "vitest/config";

// The tests pin One Look's original look, as the app's tests do
// (`PhoneTileLookStore.isTesting`); the glass tests turn glass on themselves.
export default defineConfig({
  test: {
    // The longest test takes 1 s on a Mac and over 5 s on GitHub's machines.
    testTimeout: 30_000,
    setupFiles: ["./test/setup-original-look.ts"],
  },
});
