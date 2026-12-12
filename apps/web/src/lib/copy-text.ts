interface CopyWays {
  /** The async Clipboard API, if the browser has it. It refuses when the page isn't focused or isn't allowed. */
  write: ((text: string) => Promise<void>) | undefined;
  /** The older way: select the text and copy it. True when it worked. */
  fallback: (text: string) => boolean;
}

/** Copies text, trying the clipboard first, then the older way. Never throws: false means it couldn't copy. */
export async function copyText(text: string, ways: CopyWays = browserCopyWays()): Promise<boolean> {
  try {
    if (ways.write) {
      await ways.write(text);
      return true;
    }
  } catch {
    // Refused: try the older way below.
  }
  try {
    return ways.fallback(text);
  } catch {
    return false;
  }
}

function browserCopyWays(): CopyWays {
  const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  return { write: clipboard ? (text) => clipboard.writeText(text) : undefined, fallback: copyBySelecting };
}

/** Puts the text in a hidden text area, selects it and copies it; focus goes back where it was. */
function copyBySelecting(text: string): boolean {
  const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  before?.focus();
  return copied;
}
