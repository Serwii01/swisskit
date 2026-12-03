type Key = 'favorites' | 'recent';
export function getStored(key: Key): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('swisskit.' + key) || '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch { return []; }
}
export function setStored(key: Key, items: string[]) {
  try { localStorage.setItem('swisskit.' + key, JSON.stringify(items)); return true; } catch { return false; }
}
