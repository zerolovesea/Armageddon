// Keep the original keys for embedded blobs. Web builds may live under a subpath.
export function asset(path) {
  return globalThis.__media?.[path] ?? import.meta.env.BASE_URL + path.slice(1)
}
