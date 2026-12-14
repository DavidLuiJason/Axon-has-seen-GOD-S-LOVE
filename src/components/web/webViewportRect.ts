/**
 * Where the native web page may be drawn (pure, no React).
 *
 * The page is drawn by the phone BEHIND the app's see-through layer, so it must sit only in the free band
 * between the fixed top bar and the fixed bottom composer. If it spans the whole screen it is hidden under them
 * and the touch guard (which samples the area for covering controls) never lets the page be touched.
 */
import type { WebViewportRect } from '../../web/ui/webUiTypes';

export interface WebAreaBox { left: number; top: number; width: number; height: number }

/**
 * @param box              the Web screen's own box (CSS pixels, window coordinates)
 * @param topChromeBottom  bottom edge of the fixed top bar, or null if there is none
 * @param bottomChromeTop  top edge of the fixed bottom composer, or null if there is none
 * @returns the rectangle for the native page, or null when no usable area is left
 */
export function computeWebViewportRect(
  box: WebAreaBox,
  topChromeBottom: number | null,
  bottomChromeTop: number | null,
): WebViewportRect | null {
  const boxBottom = box.top + box.height;
  let top = box.top;
  let bottom = boxBottom;
  if (topChromeBottom !== null && topChromeBottom > top) top = Math.min(topChromeBottom, boxBottom);
  if (bottomChromeTop !== null && bottomChromeTop < bottom) bottom = Math.max(bottomChromeTop, top);
  const width = Math.round(box.width);
  const height = Math.round(bottom - top);
  if (width <= 0 || height <= 0) return null;
  return { x: Math.round(box.left), y: Math.round(top), width, height };
}
