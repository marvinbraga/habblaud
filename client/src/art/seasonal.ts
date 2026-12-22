// Decorações procedurais em pixel art. Mesma escala dos móveis do escritório.
import { PixelBuf } from './core/pixbuf';
import type { BufSprite } from './core/sprite';
import { drawSmallNativity } from './nativity';

export type SeasonalProp = 'tree' | 'nativity' | 'candle' | 'poinsettia' | 'gift' | 'pumpkin' | 'ghost' | 'wreath' | 'bat';

const SHEET = { w: 40, h: 64 } as const;

/** No Natal, só `tree`, `nativity`, `candle`, `poinsettia` e `wreath`; `gift` é da praça em festa no resto do ano. */
export function renderSeasonalProp(kind: SeasonalProp): BufSprite {
  const b = new PixelBuf(SHEET.w, SHEET.h);
  const rect = (x: number, y: number, w: number, h: number, c: string) => b.rect(x, y, w, h, c);
  if (kind === 'tree') {
    b.shadow(20, 59, 17, 3, '#252c39', 0.22);
    rect(17, 49, 6, 9, '#80573d');
    for (let row = 0; row < 4; row++) {
      const y = 13 + row * 8;
      const half = 6 + row * 3;
      rect(20 - half, y, half * 2 + 1, 9, '#245644');
      rect(22 - half, y, half * 2 - 4, 6, '#387956');
      rect(22 - half, y + 1, half - 1, 3, '#4d9361');
    }
    b.vline(20, 5, 13, '#ffe0a0');
    b.hline(16, 24, 9, '#ffe0a0');
    rect(18, 7, 5, 5, '#ffc45d');
    for (const [x, y] of [[16, 20], [24, 24], [13, 31], [25, 36], [9, 42], [20, 43], [31, 44]]) {
      rect(x, y, 3, 3, '#e05250');
      b.set(x, y, '#ffb27b');
    }
    for (const [x, y] of [[21, 17], [15, 26], [23, 30], [15, 38], [26, 42]]) {
      rect(x, y, 2, 2, '#ffe8b2');
    }
    // vaso de barro
    rect(13, 53, 14, 3, '#c9713f');
    rect(14, 56, 12, 4, '#a85a30');
  } else if (kind === 'gift') {
    b.shadow(20, 59, 9, 2, '#252c39', 0.2);
    rect(11, 49, 17, 11, '#bf3849');
    rect(11, 49, 17, 3, '#e35a58');
    rect(18, 49, 3, 11, '#efd1a0');
    rect(11, 54, 17, 2, '#efd1a0');
    rect(14, 46, 5, 3, '#e8b860');
    rect(21, 46, 5, 3, '#e8b860');
  } else if (kind === 'nativity') {
    drawSmallNativity(b);
  } else if (kind === 'candle') {
    // coroa do Advento: ramos e quatro velas acesas
    b.shadow(20, 60, 12, 2, '#252c39', 0.2);
    rect(9, 54, 22, 5, '#245644');
    rect(11, 53, 18, 4, '#387956');
    for (const x of [12, 19, 26]) rect(x, 55, 2, 2, '#ffd66b');
    for (const [x, y] of [[11, 46], [16, 43], [21, 43], [26, 46]]) {
      rect(x, y, 3, 54 - y, '#fff4dc');
      b.vline(x + 2, y, 53, '#e0cfa8');
      rect(x + 1, y - 3, 1, 3, '#ffb648');
      b.set(x + 1, y - 2, '#fff1b8');
    }
  } else if (kind === 'poinsettia') {
    // flor-do-natal no vaso de barro
    b.shadow(20, 60, 9, 2, '#252c39', 0.2);
    rect(14, 52, 12, 8, '#c9713f');
    rect(13, 51, 14, 2, '#dc8a57');
    rect(11, 45, 18, 6, '#387956');
    for (const [x, y] of [[14, 45], [24, 44], [19, 40], [19, 48]]) {
      rect(x - 3, y, 7, 2, '#d23b45');
      rect(x - 1, y - 2, 3, 6, '#d23b45');
      b.set(x - 2, y - 1, '#ee6a62');
      b.set(x + 2, y + 2, '#a82a38');
      rect(x, y, 1, 2, '#ffd66b');
    }
  } else if (kind === 'pumpkin') {
    b.shadow(20, 59, 11, 2, '#252c39', 0.2);
    rect(18, 41, 3, 6, '#557342');
    rect(11, 46, 18, 14, '#c56832');
    rect(8, 49, 24, 8, '#e18b39');
    rect(13, 46, 4, 13, '#f0a647');
    rect(23, 47, 3, 12, '#f0a647');
    rect(12, 50, 4, 3, '#523347');
    rect(24, 50, 4, 3, '#523347');
    rect(17, 56, 7, 2, '#523347');
    b.set(13, 51, '#ffd680');
    b.set(25, 51, '#ffd680');
    b.hline(18, 22, 56, '#ffd680');
  } else if (kind === 'ghost') {
    rect(15, 39, 10, 3, '#e0dae9');
    rect(12, 42, 16, 15, '#e0dae9');
    rect(14, 41, 11, 15, '#fff4ed');
    rect(10, 47, 4, 4, '#e0dae9');
    rect(26, 47, 4, 4, '#e0dae9');
    for (const x of [12, 18, 24]) rect(x, 56, 4, 3, '#e0dae9');
    rect(16, 46, 2, 3, '#574563');
    rect(23, 46, 2, 3, '#574563');
    rect(19, 51, 3, 2, '#574563');
  } else if (kind === 'wreath') {
    rect(12, 39, 16, 4, '#347653');
    rect(10, 43, 5, 10, '#245644');
    rect(25, 43, 5, 10, '#347653');
    rect(13, 53, 15, 4, '#245644');
    for (const [x, y] of [[14, 41], [26, 47], [12, 50], [23, 54]]) rect(x, y, 2, 2, '#e45c58');
    rect(15, 55, 4, 4, '#c93945');
    rect(21, 55, 4, 4, '#c93945');
    rect(19, 54, 2, 4, '#f07368');
  } else {
    rect(18, 51, 5, 6, '#47344f');
    rect(10, 50, 9, 4, '#47344f');
    rect(22, 50, 9, 4, '#47344f');
    rect(7, 48, 4, 4, '#47344f');
    rect(30, 48, 4, 4, '#47344f');
    rect(13, 53, 3, 3, '#47344f');
    rect(25, 53, 3, 3, '#47344f');
    b.set(19, 52, '#f5b95f');
    b.set(21, 52, '#f5b95f');
  }
  b.outline();
  return { buf: b, ax: 20, ay: 60 };
}
