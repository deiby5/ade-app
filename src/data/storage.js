export function createBrowserStorage() {
  if (!globalThis.window?.localStorage) {
    throw new Error('Browser storage is unavailable.');
  }

  const probeKey = 'ade-fitness:storage-probe';
  globalThis.window.localStorage.setItem(probeKey, 'ok');
  globalThis.window.localStorage.removeItem(probeKey);
  return globalThis.window.localStorage;
}

export function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}
