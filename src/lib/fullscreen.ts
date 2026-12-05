/**
 * Fullscreen + landscape-orientation lock helpers.
 *
 * An orientation lock is only honoured while the document is fullscreen, and
 * fullscreen itself needs a user gesture on most browsers. Safari on iOS has no
 * element fullscreen at all, so every call here fails soft and the controller's
 * portrait gate stays as the fallback.
 */

type FullscreenCapableElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenCapableDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

export type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait" | "any" | "natural") => Promise<void>;
  unlock?: () => void;
};

export function isFullscreen(): boolean {
  const doc = document as FullscreenCapableDocument;
  return Boolean(document.fullscreenElement ?? doc.webkitFullscreenElement);
}

async function requestFullscreen(): Promise<boolean> {
  if (isFullscreen()) return true;
  const root = document.documentElement as FullscreenCapableElement;
  try {
    if (typeof root.requestFullscreen === "function") {
      await root.requestFullscreen({ navigationUI: "hide" });
    } else if (typeof root.webkitRequestFullscreen === "function") {
      await root.webkitRequestFullscreen();
    } else {
      return false;
    }
    return isFullscreen();
  } catch {
    return false;
  }
}

async function exitFullscreen(): Promise<void> {
  if (!isFullscreen()) return;
  const doc = document as FullscreenCapableDocument;
  try {
    if (typeof document.exitFullscreen === "function") {
      await document.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === "function") {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // The browser may have released fullscreen already.
  }
}

function orientation(): LockableOrientation | undefined {
  return window.screen?.orientation as LockableOrientation | undefined;
}

/**
 * Enter fullscreen and lock the device to landscape. Returns whether fullscreen
 * took hold — that is the meaningful "locked" signal, since orientation lock can
 * be refused even inside fullscreen on some browsers.
 */
export async function enterLandscapeLock(): Promise<boolean> {
  const fullscreen = await requestFullscreen();
  if (!fullscreen) return false;
  try {
    await orientation()?.lock?.("landscape");
  } catch {
    // Landscape lock is best-effort; fullscreen alone still counts as locked.
  }
  return true;
}

export async function releaseLandscapeLock(): Promise<void> {
  try {
    orientation()?.unlock?.();
  } catch {
    // Best-effort.
  }
  await exitFullscreen();
}
