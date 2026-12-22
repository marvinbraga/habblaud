import { FURNITURE } from '../../art/api';
import type { CharacterFrameRequest, FurnitureKind, Sprite, WallStyle } from '../../art/api';
import { mix } from '../../art/core/color';
import { hash32 } from '../../../../shared/hash';
import { renderSeasonalProp, type SeasonalProp } from '../../art/seasonal';
import { FLAG_COLORS } from '../../art/saojoao';
import type { SeasonalTheme } from '../api';
import type { AreaLayout, FurniturePlacement, WallSegment } from '../layout/types';

/** O que muda de um tema para o outro: tema novo sem uma destas partes não compila. */
interface Look {
  rug: string;
  rugMotif: string;
  wallTint: string;
  wallTrim: string;
  elevator: SeasonalProp;
  glow: string;
  bulb: string;
}

const LOOKS: Readonly<Record<Exclude<SeasonalTheme, 'none'>, Look>> = {
  christmas: { rug: '#2c4a7c', rugMotif: '#ddb66e', wallTint: '#ffe3b4', wallTrim: '#4e7756', elevator: 'wreath', glow: '#ffd58b', bulb: '#ffe4a9' },
  saojoao: { rug: '#b4532f', rugMotif: '#f7d774', wallTint: '#ffd9a0', wallTrim: '#a5602f', elevator: 'balloon', glow: '#ffbd6b', bulb: '#ffe0a0' },
};

const sprites = new Map<SeasonalProp, Sprite>();
function prop(kind: SeasonalProp): Sprite {
  let sprite = sprites.get(kind);
  if (!sprite) {
    const { buf, ax, ay } = renderSeasonalProp(kind);
    const canvas = document.createElement('canvas');
    canvas.width = buf.w;
    canvas.height = buf.h;
    canvas.getContext('2d')!.putImageData(new ImageData(buf.data, buf.w, buf.h), 0, 0);
    sprites.set(kind, sprite = { canvas, ax, ay });
  }
  return sprite;
}

export function seasonalCostume(theme: SeasonalTheme, seed: number): CharacterFrameRequest['costume'] {
  if (theme === 'saojoao') return (['straw_hat', 'vaqueiro'] as const)[(seed >>> 0) % 2];
  return undefined;
}

/** Reutiliza footprints de plantas: nenhuma nova colisão ou mudança de caminhos. */
export function seasonalFurniture(theme: SeasonalTheme, kind: FurnitureKind, area: AreaLayout, seed: number): Sprite | null {
  if (theme === 'none' || area.kind === 'restroom') return null;
  if (kind === 'plant_tall') {
    const spot = clearSpot(area);
    if (!spot || hash32(spot.id) !== seed) return null;
  }
  const k = seasonalPropKind(theme, kind, area, seed);
  return k && prop(k);
}

/** O vaso alto com menos móveis na frente (até 2 tiles ao sul): nada deve tapar o Menino Jesus nem a bandeira de São João. Empate: o primeiro. */
export function clearSpot(area: AreaLayout): FurniturePlacement | undefined {
  let best: FurniturePlacement | undefined;
  let least = Infinity;
  for (const p of area.furniture) {
    if (p.kind !== 'plant_tall') continue;
    const n = area.furniture.filter((f) => f.ty > p.ty && f.ty <= p.ty + 2 && f.tx <= p.tx + 1 && f.tx + FURNITURE[f.kind].footprint.w > p.tx - 1).length;
    if (n < least) [best, least] = [p, n];
  }
  return best;
}

/** Enfeite que entra no lugar de um vaso. No Natal: presépio (na copa e no corredor, a árvore), velas e flores. No São João: o mastro
 * do santo (na copa e no lounge, a barraca; no corredor, a fogueira), milho e manjerico. */
export function seasonalPropKind(theme: SeasonalTheme, kind: FurnitureKind, area: AreaLayout, seed: number): SeasonalProp | null {
  if (theme === 'none') return null;
  if (kind === 'plant_tall') {
    if (theme === 'christmas') return area.kind === 'cafe' || area.kind === 'corridor' ? 'tree' : 'nativity';
    if (area.kind === 'cafe' || area.kind === 'lounge') return 'stall';
    return area.kind === 'corridor' ? 'bonfire' : 'mast';
  }
  if (kind === 'plant_small') {
    const pair = theme === 'christmas' ? (['candle', 'poinsettia'] as const) : (['corn', 'manjerico'] as const);
    return pair[seed % 2 === 0 ? 0 : 1];
  }
  return null;
}

export function seasonalRugColor(theme: SeasonalTheme, original: string): string {
  return theme === 'none' ? original : LOOKS[theme].rug;
}

export function seasonalWallStyle(theme: SeasonalTheme, original: WallStyle): WallStyle {
  if (theme === 'none' || original.pattern === 'glass') return original;
  return { ...original, base: mix(original.base, LOOKS[theme].wallTint, 0.18), trim: LOOKS[theme].wallTrim };
}

/** Motivos de tapete (cacheados junto com o piso). */
export function decorateSeasonalRug(ctx: CanvasRenderingContext2D, theme: SeasonalTheme, rug: { x: number; y: number; w: number; h: number }): void {
  if (theme === 'none') return;
  const x = Math.round(rug.x), y = Math.round(rug.y), w = Math.floor(rug.w), h = Math.floor(rug.h);
  if (w < 25 || h < 16) return;
  ctx.save();
  ctx.fillStyle = LOOKS[theme].rugMotif;
  ctx.fillRect(x + 4, y + 4, w - 8, 1);
  ctx.fillRect(x + 4, y + h - 5, w - 8, 1);
  for (let cx = x + 14; cx < x + w - 10; cx += 28) {
    const cy = Math.round(y + h / 2);
    if (theme === 'christmas') {
      ctx.fillRect(cx - 4, cy, 9, 1);
      ctx.fillRect(cx, cy - 4, 1, 9);
      for (const d of [-2, 2]) {
        ctx.fillRect(cx + d, cy + d, 1, 1);
        ctx.fillRect(cx + d, cy - d, 1, 1);
      }
    } else {
      // fogueirinha: a chama sobre a lenha cruzada
      ctx.fillRect(cx, cy - 5, 1, 2);
      ctx.fillRect(cx - 1, cy - 3, 3, 2);
      ctx.fillRect(cx - 2, cy - 1, 5, 2);
      ctx.fillRect(cx - 4, cy + 2, 9, 1);
      ctx.fillRect(cx - 3, cy + 4, 7, 1);
    }
  }
  ctx.restore();
}

/** Enfeites no alto da parede, longe das telas e placas. Os vãos ficam livres. */
export function decorateSeasonalWall(ctx: CanvasRenderingContext2D, theme: SeasonalTheme, wall: WallSegment): void {
  if (theme === 'none' || wall.kind !== 'face') return;
  ctx.save();
  const x0 = Math.round(wall.x + 3), end = Math.floor(wall.x + wall.w - 3), y = Math.round(wall.y + 5);
  for (let x = x0; x < end; x++) {
    if (wall.doorways?.some((d) => x >= d.x - 1 && x < d.x + d.w + 1)) continue;
    const sag = Math.round(Math.sin(((x - x0) % 48) / 48 * Math.PI) * 3);
    if (theme === 'saojoao') {
      // cordão de bandeirinhas (5 px, com o corte em V) a cada 7 px
      const i = (x - x0) % 7;
      ctx.fillStyle = '#f3ead6';
      ctx.fillRect(x, y + sag, 1, 1);
      if (i < 5) {
        ctx.fillStyle = FLAG_COLORS[Math.floor((x - x0) / 7) % FLAG_COLORS.length]!;
        ctx.fillRect(x, y + sag + 1, 1, 6 - (i === 2 ? 2 : i === 1 || i === 3 ? 1 : 0));
      }
      continue;
    }
    ctx.fillStyle = '#347653';
    ctx.fillRect(x, y + sag, 1, 3);
    if ((x - x0) % 12 === 6) {
      ctx.fillStyle = '#f5d491';
      ctx.fillRect(x, y + sag + 3, 2, 3);
      ctx.fillStyle = '#fff0be';
      ctx.fillRect(x, y + sag + 3, 1, 1);
    }
  }
  ctx.restore();
}

/** Guirlandas (Natal) ou balões (São João) nas molduras dos elevadores (sem cobrir a porta animada). */
export function decorateElevator(ctx: CanvasRenderingContext2D, theme: SeasonalTheme, x: number, y: number): void {
  if (theme === 'none') return;
  const sprite = prop(LOOKS[theme].elevator);
  ctx.drawImage(sprite.canvas, Math.round(x - sprite.ax), Math.round(y - 19 - sprite.ay));
}

const glows = new Map<SeasonalTheme, HTMLCanvasElement>();
function glowSprite(theme: Exclude<SeasonalTheme, 'none'>): HTMLCanvasElement {
  let canvas = glows.get(theme);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = 34;
    const ctx = canvas.getContext('2d')!;
    const glow = ctx.createRadialGradient(17, 17, 1, 17, 17, 17);
    glow.addColorStop(0, LOOKS[theme].glow);
    glow.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 34, 34);
    glows.set(theme, canvas);
  }
  return canvas;
}

/** Luz decorativa suave, limitada à face da parede. Não interfere com salas apagadas. */
export function drawSeasonalLights(ctx: CanvasRenderingContext2D, theme: SeasonalTheme, layout: AreaLayout, light: number): void {
  if (theme === 'none' || light <= 0.01) return;
  ctx.save();
  for (const wall of layout.walls) {
    if (wall.kind !== 'face') continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(wall.x, wall.y + 4, wall.w, 27);
    ctx.clip();
    for (let x = wall.x + 14; x < wall.x + wall.w - 6; x += 24) {
      if (wall.doorways?.some((d) => x >= d.x - 10 && x <= d.x + d.w + 10)) continue;
      ctx.globalAlpha = light * 0.3;
      ctx.drawImage(glowSprite(theme), Math.round(x - 17), wall.y - 8);
      ctx.globalAlpha = light * 0.85;
      ctx.fillStyle = LOOKS[theme].bulb;
      ctx.fillRect(Math.round(x), wall.y + 9, 2, 2);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawSeasonalWindow(ctx: CanvasRenderingContext2D, theme: SeasonalTheme, glass: { x: number; y: number; w: number; h: number }, now: number, seed: number): void {
  if (theme !== 'christmas') return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(glass.x, glass.y, glass.w, glass.h);
  ctx.clip();
  ctx.fillStyle = '#edf3f3';
  ctx.globalAlpha *= 0.7;
  ctx.fillRect(glass.x, glass.y + glass.h - 2, glass.w, 2);
  for (let i = 0; i < 12; i++) {
    const x = ((seed >>> 0) + i * 17) % Math.max(1, Math.floor(glass.w));
    const y = (Math.floor(now / 180) + i * 11) % Math.max(1, Math.floor(glass.h));
    ctx.fillRect(Math.floor(glass.x + x), Math.floor(glass.y + y), 1, 1);
  }
  // a estrela de Belém no céu
  const sx = Math.round(glass.x + glass.w * 0.3), sy = Math.round(glass.y + 5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd66b';
  ctx.fillRect(sx - 3, sy, 7, 1);
  ctx.fillRect(sx, sy - 3, 1, 8);
  ctx.fillStyle = '#fff1b8';
  ctx.fillRect(sx - 1, sy - 1, 3, 3);
  ctx.restore();
}
