/**
 * Loads the jsdom setup (tests/setup/dom.ts) only where a DOM exists. A test file that declares
 * `// @vitest-environment node` (needed for code that uses `jose`, which fails its cross-realm Uint8Array check inside
 * jsdom) has no `window`, and dom.ts would throw at import. In jsdom nothing changes: dom.ts is loaded as before.
 */
if (typeof window !== "undefined") {
  await import("./dom");
}

export {};
