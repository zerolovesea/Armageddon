// The self-contained edition resolves the same asset paths to embedded blobs.
export function asset(path) {
  return globalThis.__media?.[path] || path
}
