const SAVE_KEY_PREFIX = "monopoly-engine:save:";

export function getSaveKey(slot = 1): string {
  return `${SAVE_KEY_PREFIX}${slot}`;
}

export function saveToLocalStorage(
  slot: number,
  data: unknown
): void {
  localStorage.setItem(getSaveKey(slot), JSON.stringify(data));
}

export function loadFromLocalStorage<T>(slot: number): T | null {
  const raw = localStorage.getItem(getSaveKey(slot));

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function hasSave(slot = 1): boolean {
  return localStorage.getItem(getSaveKey(slot)) !== null;
}

export function clearSave(slot = 1): void {
  localStorage.removeItem(getSaveKey(slot));
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(url);
}
