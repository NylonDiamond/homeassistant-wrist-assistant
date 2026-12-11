import { defineConfig } from "vitest/config";

// The tests pin One Look's original look, as the app's tests do
// (`PhoneTileLookStore.isTesting`); the glass tests turn glass on themselves.
export default defineConfig({
  test: {
    setupFiles: ["./test/setup-original-look.ts"],
  },
});
