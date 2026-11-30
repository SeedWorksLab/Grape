const listeners = new Set<() => void>();
export function subscribeLocalReload(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function notifyLocalReload(): void {
  for (const listener of listeners) listener();
}
