interface Turning { lock?: (way: string) => Promise<void> }
export const canFill = (): boolean => typeof document.documentElement.requestFullscreen === "function" && document.fullscreenEnabled;
/** The whole screen for the game, lying on its side. An iPhone allows neither: there it is the icon on the home screen that does it. */
export async function fillScreen(): Promise<void> {
  try {
    if (!document.fullscreenElement && canFill()) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (screen.orientation as unknown as Turning | undefined)?.lock?.("landscape");
  } catch { /* not every browser allows it */ }
}
/** Opened from the home screen, without the bars of the browser. */
export const isInstalled = (): boolean => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
