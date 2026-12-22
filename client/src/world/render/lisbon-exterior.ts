// Desenho da área externa do ambiente Lisboa. O chão (calçada portuguesa, paralelepípedos com trilhos, cais e água) é
// pintado uma vez na camada base do renderer; por quadro ficam só a cintilação do Tejo, os veleiros e a ponte (um
// recorte de canvas pronto) e, à noite, uma camada em cache com o que está aceso. Nada aqui pede mais quadros por
// segundo: com a economia de energia tudo segue no ritmo dela, e com "reduzir movimento" água e barcos param.
import { TILE, type ArtModule } from '../../art/api';
import { layoutLisbonExterior, type LisbonExterior, type PxRect } from '../layout/exterior-lisbon';
import type { ExteriorProp, FloorPatch, WallSegment } from '../layout/types';
import { reducedMotion } from './github-fx';
import { boatSprite, lisbonPropSprite, tramSprite, type LisbonSprite } from './lisbon-props';
import { makeCanvas } from './props';
import { paintShell } from './scene';

export interface ViewRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Tom da vinheta: azul-noite, neutro sobre pedra e água. */
export const LISBON_VIGNETTE = [26, 34, 56] as const;

/** Fundo antes de tudo (nunca à vista): a pedra do largo já no tom da vinheta. */
export const LISBON_CLEAR = '#a8a092';

/** Período horizontal (px) de tudo o que se repete além da área desenhada. */
const PERIOD = 256;
const GLINT_MS = 700;

type Rgb = readonly [number, number, number];
const rgb = (c: string): Rgb => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Ruído inteiro determinístico 0..1. */
function rnd(x: number, y: number, s: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Ladrilho pintado pixel a pixel. As larguras dividem PERIOD, e o padrão fica ancorado na origem do mundo. */
function tile(w: number, h: number, at: (x: number, y: number) => readonly [number, number, number, number?] | null): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      if (!p) continue;
      const i = (y * w + x) * 4;
      img.data[i] = p[0];
      img.data[i + 1] = p[1];
      img.data[i + 2] = p[2];
      img.data[i + 3] = p[3] ?? 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

const lift = (c: Rgb, d: number): [number, number, number] => [c[0] + d, c[1] + d, c[2] + d];

/** Pedrinhas de calçada de 4 px em fiadas desencontradas: variação de tom e junta de 1 px. */
function stones(x: number, y: number, c: Rgb, w: number, h: number, seed: number, joint = -13): [number, number, number] {
  const row = Math.floor(y / 4);
  const sx = mod(x + (row % 2) * 2, w);
  const edge = sx % 4 === 3 || y % 4 === 3;
  return lift(c, (rnd(Math.floor(sx / 4), row % (h / 4), seed) - 0.5) * 13 + (edge ? joint : 0));
}

const LIGHT = rgb('#e0d8c7');
const BASALT = rgb('#898684');
const SQUARE = rgb('#cbbfa9');
const SQUARE_LINE = rgb('#b7ab97');

interface Tiles {
  square: HTMLCanvasElement;
  plain: HTMLCanvasElement;
  waves: HTMLCanvasElement;
  cobble: HTMLCanvasElement;
  garden: HTMLCanvasElement;
  quay: HTMLCanvasElement;
  wall: HTMLCanvasElement;
  water: HTMLCanvasElement;
  glints: HTMLCanvasElement[];
}

let tiles: Tiles | null = null;

function lisbonTiles(): Tiles {
  if (tiles) return tiles;
  const WATER = rgb('#4b93ad');
  // ondulação: tracinhos horizontais, alguns claros e outros escuros
  const dashes = (seed: number, density: number) => (x: number, y: number): number => {
    const row = Math.floor(y / 4);
    if (y % 4 !== Math.floor(rnd(row, 7, seed) * 4)) return 0;
    const cell = Math.floor(mod(x + Math.floor(rnd(row, 3, seed) * 32), PERIOD) / 16);
    const v = rnd(cell, row, seed);
    if (v > density) return 0;
    const start = Math.floor(rnd(cell, row, seed + 1) * 8);
    const px = mod(x + Math.floor(rnd(row, 3, seed) * 32), PERIOD) % 16;
    return px >= start && px < start + 4 + Math.floor(rnd(cell, row, seed + 2) * 5) ? (v < density * 0.45 ? 1 : -1) : 0;
  };
  const swell = dashes(5, 0.5);
  tiles = {
    // largo: calçada clara com uma malha em losango quase apagada
    square: tile(128, 128, (x, y) => {
      const line = mod(x + y, 64) < 3 || mod(x - y, 64) < 3;
      return stones(x, y, line ? SQUARE_LINE : SQUARE, 128, 128, 1, -9);
    }),
    plain: tile(64, 64, (x, y) => stones(x, y, LIGHT, 64, 64, 2)),
    // "mar largo": ondas em basalto sobre calcário
    waves: tile(64, 16, (x, y) => {
      const u = (x / 64) * Math.PI * 2;
      const v = mod(y + 5 * Math.sin(u), 16);
      return stones(x, y, v < 6.5 + 1.5 * Math.cos(u) ? BASALT : LIGHT, 64, 16, 3, -8);
    }),
    cobble: tile(128, 80, (x, y) => {
      const row = Math.floor(y / 5);
      const sx = mod(x + (row % 2) * 4, 128);
      const edge = sx % 8 === 7 || y % 5 === 4;
      const c = lift(rgb('#77747a'), (rnd(Math.floor(sx / 8), row, 4) - 0.5) * 22);
      return edge ? lift(rgb('#5f5d64'), 0) : y % 5 === 0 ? lift(c, 9) : c;
    }),
    garden: tile(64, 64, (x, y) => {
      const v = rnd(x, y, 6);
      return lift(rgb('#8aa866'), v > 0.93 ? 20 : v < 0.09 ? -20 : (rnd(x >> 3, y >> 3, 8) - 0.5) * 10);
    }),
    quay: tile(64, 14, (x, y) => {
      const edge = x % 32 === 31 || y === 13;
      return lift(rgb('#d3cab8'), edge ? -28 : (rnd(x >> 5, 1, 9) - 0.5) * 12 + (rnd(x, y, 10) > 0.94 ? -9 : 0));
    }),
    wall: tile(64, 14, (x, y) => {
      const row = Math.floor(y / 5);
      const sx = mod(x + (row % 2) * 8, 64);
      const edge = sx % 16 === 15 || y % 5 === 4;
      return lift(rgb('#94897a'), (edge ? -24 : (rnd(sx >> 4, row, 11) - 0.5) * 18) - y * 2);
    }),
    water: tile(PERIOD, 128, (x, y) => {
      const d = swell(x, y);
      return lift(WATER, d > 0 ? 16 : d < 0 ? -13 : 0);
    }),
    glints: [21, 34, 55].map((s) => {
      const g = dashes(s, 0.09);
      return tile(PERIOD, 128, (x, y) => (g(x, y) ? [226, 243, 246, 150] : null));
    }),
  };
  return tiles;
}

const RED = '#c4452f';
const RED_HI = '#e2694a';
const RED_DK = '#8a2b20';

/** O que é próprio de Lisboa no renderer; um por renderer, refeito quando o prédio muda de largura. */
export class LisbonExteriorView {
  ext: LisbonExterior;
  private bridge: HTMLCanvasElement | null = null;
  private bridgeY = 0;
  private night: HTMLCanvasElement | null = null;
  /** Faixa de PERIOD px com o mesmo chão, para além das bordas leste e oeste. */
  private side: HTMLCanvasElement | null = null;
  private patterns = new Map<HTMLCanvasElement, CanvasPattern>();

  constructor(
    private readonly art: ArtModule,
    cols: number,
  ) {
    this.ext = layoutLisbonExterior(cols);
  }

  private get origin(): { x: number; y: number; w: number; h: number } {
    const b = this.ext.bounds;
    return { x: b.x * TILE, y: b.y * TILE, w: b.w * TILE, h: b.h * TILE };
  }

  // ----------------------------------------------------------------- camada base

  /** Chão de toda a área; `ctx` em coordenadas de mundo. */
  paintGround(ctx: CanvasRenderingContext2D): void {
    const o = this.origin;
    this.paintBands(ctx, o.x, o.w);
    for (const g of this.ext.gardens) this.garden(ctx, g);
    const full = this.ext.bounds.w * TILE;
    this.paintFloors(ctx, this.ext.floors.filter((f) => f.kind === 'sidewalk' && f.w < full));
  }

  /** Pátio de um slot vazio: pisos de Lisboa e as paredes originais. */
  paintShell(ctx: CanvasRenderingContext2D, floors: readonly FloorPatch[], walls: WallSegment[]): void {
    this.paintFloors(ctx, floors);
    paintShell(this.art, ctx, [], walls);
  }

  private paintFloors(ctx: CanvasRenderingContext2D, floors: readonly FloorPatch[]): void {
    for (const f of floors) {
      if (f.kind === 'grass') this.garden(ctx, f);
      else if (f.kind === 'sidewalk') this.path(ctx, f);
      else paintShell(this.art, ctx, [f], []);
    }
  }

  private fill(ctx: CanvasRenderingContext2D, t: HTMLCanvasElement, x: number, y: number, w: number, h: number): void {
    let p = this.patterns.get(t);
    if (!p) {
      const made = ctx.createPattern(t, 'repeat');
      if (!made) return;
      this.patterns.set(t, (p = made));
    }
    ctx.fillStyle = p;
    ctx.fillRect(x, y, w, h);
  }

  private garden(ctx: CanvasRenderingContext2D, g: PxRect): void {
    ctx.fillStyle = '#a89c88';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = '#ece4d3';
    ctx.fillRect(g.x, g.y, g.w - 1, g.h - 1);
    this.fill(ctx, lisbonTiles().garden, g.x + 3, g.y + 3, g.w - 6, g.h - 6);
    ctx.fillStyle = 'rgba(40,56,36,0.25)';
    ctx.fillRect(g.x + 3, g.y + 3, g.w - 6, 1);
  }

  /** Caminho em calcário claro com debrum de basalto. */
  path(ctx: CanvasRenderingContext2D, f: PxRect): void {
    this.fill(ctx, lisbonTiles().plain, f.x, f.y, f.w, f.h);
    ctx.fillStyle = 'rgba(92,88,90,0.6)';
    ctx.fillRect(f.x + 2, f.y, 2, f.h);
    ctx.fillRect(f.x + f.w - 4, f.y, 2, f.h);
  }

  /** Faixas horizontais (largo, calçadas, rua, cais, água) entre x e x + w. */
  private paintBands(ctx: CanvasRenderingContext2D, x: number, w: number): void {
    const t = lisbonTiles();
    const o = this.origin;
    const full = this.ext.bounds.w * TILE;
    const { river, bridge, lanes, streetY, streetH } = this.ext;
    const line = (c: string, y: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    this.fill(ctx, t.square, x, o.y, w, river.quayY - o.y);
    for (const f of this.ext.floors) if (f.kind === 'sidewalk' && f.w === full) this.fill(ctx, t.waves, x, f.y, w, f.h);
    this.fill(ctx, t.cobble, x, streetY, w, streetH);
    // meio-fio de lioz e a sarjeta
    line('#d8d0bf', streetY - 3, 3);
    line('#4f4d55', streetY, 1);
    line('#4f4d55', streetY + streetH - 1, 1);
    line('#efe8d9', streetY + streetH, 3);
    line('#a99f8e', streetY + streetH + 3, 1);
    // remate das ondas junto ao cais
    line('#898684', river.quayY - 4, 1);
    line('#e0d8c7', river.quayY - 3, 3);
    // trilhos: um par por faixa, sob as rodas do bonde
    for (const l of lanes) {
      for (const y of [l.y - 9, l.y]) {
        line('#48464e', y - 1, 3);
        line('#c3c7cf', y - 1, 1);
        line('#8b8f99', y, 1);
      }
    }
    // cais: lajes, guarda-corpo de ferro e o muro que desce para a água
    this.fill(ctx, t.quay, x, river.quayY, w, river.wallY - river.quayY);
    this.fill(ctx, t.wall, x, river.wallY, w, river.waterY - river.wallY);
    line('#efe7d6', river.wallY - 2, 2);
    ctx.fillStyle = 'rgba(40,40,52,0.2)';
    ctx.fillRect(x, river.railY - 1, w, 1);
    line('#2c3b45', river.railY - 10, 1);
    line('#2c3b45', river.railY - 3, 1);
    ctx.fillStyle = '#2c3b45';
    for (let k = Math.ceil(x / 4) * 4; k < x + w; k += 4) ctx.fillRect(k, river.railY - 10, 1, 8);
    for (let k = Math.ceil(x / 32) * 32; k < x + w; k += 32) {
      ctx.fillRect(k - 1, river.railY - 12, 3, 13);
      ctx.fillStyle = '#6a7f88';
      ctx.fillRect(k, river.railY - 12, 1, 1);
      ctx.fillStyle = '#2c3b45';
    }
    this.fill(ctx, t.water, x, river.waterY, w, river.bottomY - river.waterY);
    for (const [y, h, a] of [[0, 4, 0.3], [4, 6, 0.18], [10, 10, 0.08]] as const) line(`rgba(18,44,62,${a})`, river.waterY + y, h);
    // sombra da ponte na água
    line('rgba(18,44,62,0.16)', bridge.baseY - 4, 7);
  }

  /** Refaz as camadas prontas: a ponte, o chão além das bordas e o que acende à noite. `props` = os da camada de trás, por y. */
  buildLayers(props: readonly ExteriorProp[]): void {
    const o = this.origin;
    const { bridge } = this.ext;
    this.bridgeY = bridge.topY - 8;
    const [bc, bctx] = makeCanvas(o.w, bridge.baseY + 10 - this.bridgeY);
    bctx.translate(-o.x, -this.bridgeY);
    this.paintDeck(bctx, o.x, o.w);
    this.paintSpan(bctx);
    // a mesma vinheta lateral da base, só sobre o que foi pintado: sem degrau de brilho na borda da cena
    bctx.globalCompositeOperation = 'source-atop';
    const from = 6 * TILE;
    const margin = -o.x;
    for (let d = 0; d < margin - from; d += 4) {
      const u = 1 - d / (margin - from);
      bctx.fillStyle = `rgba(${LISBON_VIGNETTE.join(',')},${0.2 * u * u * (3 - 2 * u)})`;
      bctx.fillRect(o.x + d, this.bridgeY, 4, bc.height);
      bctx.fillRect(o.x + o.w - d - 4, this.bridgeY, 4, bc.height);
    }
    this.bridge = bc;

    const [sc, sctx] = makeCanvas(PERIOD, o.h);
    sctx.translate(0, -o.y);
    this.paintBands(sctx, 0, PERIOD);
    this.paintDeck(sctx, 0, PERIOD);
    sctx.fillStyle = `rgba(${LISBON_VIGNETTE.join(',')},0.2)`;
    sctx.fillRect(0, o.y, PERIOD, o.h);
    this.side = sc;
    this.night = this.buildNight(props);
  }

  /** Tabuleiro em treliça e pilares de aproximação (fora das ancoragens), em qualquer trecho. */
  private paintDeck(ctx: CanvasRenderingContext2D, x: number, w: number): void {
    const { deckY, baseY, anchors } = this.ext.bridge;
    const r = (c: string, rx: number, y: number, rw: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(rx, y, rw, h);
    };
    const inside = w > PERIOD;
    for (let k = Math.ceil((x - 9) / 64) * 64; k < x + w + 9; k += 64) {
      if (inside && k > anchors[0] - 12 && k < anchors[1] + 12) continue;
      r('#6f6a70', k - 4, deckY + 11, 9, baseY - deckY - 9);
      r('#b9b1a6', k - 3, deckY + 11, 7, baseY - deckY - 10);
      r('#938b83', k + 1, deckY + 11, 3, baseY - deckY - 10);
      r('#7d766f', k - 6, baseY - 3, 13, 5);
      r('rgba(230,244,248,0.6)', k - 8, baseY + 2, 17, 1);
    }
    r(RED_DK, x, deckY, w, 12);
    r('#e9e2d6', x, deckY - 2, w, 1);
    r('#57525c', x, deckY - 1, w, 2);
    r(RED_HI, x, deckY + 1, w, 1);
    r(RED, x, deckY + 2, w, 1);
    r(RED, x, deckY + 10, w, 2);
    // treliça em W
    for (let k = x; k < x + w; k++) {
      const m = mod(k, 16);
      const y = m < 8 ? m : 15 - m;
      r(RED_HI, k, deckY + 3 + Math.min(6, y), 1, 1);
      r(RED, k, deckY + 4 + Math.min(5, y), 1, 1);
      if (m === 0) r(RED, k, deckY + 3, 1, 7);
    }
  }

  /** Altura do cabo principal em x (px). */
  private cableY(x: number): number {
    const { towers, anchors, topY, deckY } = this.ext.bridge;
    const y0 = topY + 3;
    const low = deckY - 7;
    if (x >= towers[0] && x <= towers[1]) {
      const u = (2 * (x - towers[0])) / (towers[1] - towers[0]) - 1;
      return low - (low - y0) * u * u;
    }
    const left = x < towers[0];
    const u = left ? (x - anchors[0]) / (towers[0] - anchors[0]) : (anchors[1] - x) / (anchors[1] - towers[1]);
    // vão lateral: quase reto, com uma barriga leve
    return deckY - 2 - (deckY - 2 - y0) * (0.72 * u + 0.28 * u * u);
  }

  /** Torres, cabos e pendurais. */
  private paintSpan(ctx: CanvasRenderingContext2D): void {
    const { towers, anchors, topY, deckY, baseY } = this.ext.bridge;
    const r = (c: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    for (let x = anchors[0] + 8; x < anchors[1]; x += 8) {
      const y = Math.round(this.cableY(x));
      if (deckY - y > 3) r('rgba(150,62,46,0.75)', x, y, 1, deckY - 2 - y);
    }
    for (let x = anchors[0]; x <= anchors[1]; x++) {
      const y = Math.round(this.cableY(x));
      const next = Math.round(this.cableY(Math.min(anchors[1], x + 1)));
      r(RED_DK, x, Math.min(y, next) + 1, 1, Math.abs(next - y) + 2);
      r(RED_HI, x, Math.min(y, next), 1, Math.max(1, Math.abs(next - y)));
    }
    // ancoragens de concreto
    for (const x of anchors) {
      r('#6f6a70', x - 12, deckY - 6, 25, baseY - deckY + 8);
      r('#c8c0b3', x - 11, deckY - 5, 23, baseY - deckY + 6);
      r('#9d958b', x + 4, deckY - 5, 8, baseY - deckY + 6);
      r('#e4dccd', x - 11, deckY - 5, 23, 2);
      r('rgba(230,244,248,0.6)', x - 15, baseY + 2, 31, 1);
    }
    for (const cx of towers) {
      // base no rio
      r('#6f6a70', cx - 17, baseY - 10, 35, 13);
      r('#c8c0b3', cx - 16, baseY - 9, 33, 11);
      r('#9d958b', cx + 6, baseY - 9, 11, 11);
      r('#e4dccd', cx - 16, baseY - 9, 33, 2);
      r('rgba(230,244,248,0.7)', cx - 21, baseY + 3, 43, 1);
      const foot = baseY - 10;
      const half = (y: number) => Math.round(8 + (4 * (y - topY)) / (foot - topY));
      // contraventamento em X, entre travessas
      const levels = [topY + 4, topY + 28, topY + 54, deckY - 4, deckY + 13, foot - 2];
      for (let i = 0; i + 1 < levels.length; i++) {
        const [a, b] = [levels[i], levels[i + 1]];
        if (i !== 3) {
          for (let y = a; y <= b; y++) {
            const h = half(y) - 1;
            const u = (y - a) / (b - a);
            r(RED_DK, cx - h + 2 * h * u, y, 2, 1);
            r(RED, cx + h - 2 * h * u, y, 2, 1);
          }
        }
        r(RED_DK, cx - half(a), a - 1, 2 * half(a) + 1, 4);
        r(RED_HI, cx - half(a), a - 1, 2 * half(a) + 1, 1);
        r(RED, cx - half(a), a, 2 * half(a) + 1, 2);
      }
      for (let y = topY; y < foot; y++) {
        const h = half(y);
        for (const s of [-1, 1]) {
          const x = cx + s * h - 2;
          r(RED_DK, x - 1, y, 6, 1);
          r(RED, x, y, 4, 1);
          r(RED_HI, x, y, 1, 1);
        }
      }
      for (const s of [-1, 1]) r(RED_DK, cx + s * 8 - 4, topY - 2, 8, 3);
    }
  }

  // ----------------------------------------------------------------- noite

  /** Tudo o que fica aceso, na ordem de profundidade: o que está na frente apaga o que cobre. */
  private buildNight(props: readonly ExteriorProp[]): HTMLCanvasElement {
    const o = this.origin;
    const [c, ctx] = makeCanvas(o.w, o.h);
    ctx.translate(-o.x, -o.y);
    for (const p of props) {
      const s = lisbonPropSprite(p);
      if (!s) continue;
      const x = Math.round(p.x - s.ax);
      const y = Math.round(p.y - s.ay);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(s.canvas, x, y);
      ctx.globalCompositeOperation = 'source-over';
      if (s.lights) ctx.drawImage(s.lights, x, y);
    }
    const { bridge, river } = this.ext;
    /** Reflexo partido na água: traços que se alargam e somem para baixo. */
    const reflect = (x: number, y: number, len: number, col: string, a: number, seed: number) => {
      ctx.fillStyle = col;
      for (let d = 0; d < len; d += 3) {
        if (y + d > river.bottomY - 2) break;
        const w = 2 + Math.floor(rnd(x + 4000, d, seed) * (3 + d / 9));
        ctx.globalAlpha = a * (1 - d / len);
        ctx.fillRect(Math.round(x - w / 2 + (rnd(d, x + 4000, seed) - 0.5) * 4), y + d, w, 1);
      }
      ctx.globalAlpha = 1;
    };
    for (const p of this.ext.props) if (p.kind === 'lamp' && p.y > river.quayY) reflect(p.x, river.waterY + 2, 54, '#ffd48a', 0.75, 1);
    const bulb = (x: number, y: number, col: string) => {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.globalAlpha = 1;
      ctx.fillRect(x, y, 1, 1);
    };
    for (let x = bridge.anchors[0]; x <= bridge.anchors[1]; x += 16) bulb(x, Math.round(this.cableY(x)), '#fff0c4');
    for (let x = Math.ceil(bridge.anchors[0] / 16) * 16; x <= bridge.anchors[1]; x += 16) {
      bulb(x, bridge.deckY - 3, '#ffcf7a');
      if (mod(x, 32) === 0) reflect(x, bridge.baseY + 4, 36, '#ffc36a', 0.5, 2);
    }
    for (const x of bridge.towers) {
      // faróis vermelhos no alto e as torres refletidas
      for (const dx of [-8, 8]) {
        ctx.fillStyle = 'rgba(255,70,50,0.35)';
        ctx.fillRect(x + dx - 2, bridge.topY - 5, 5, 5);
        ctx.fillStyle = '#ff7a5c';
        ctx.fillRect(x + dx - 1, bridge.topY - 4, 2, 2);
        reflect(x + dx, bridge.baseY + 5, 40, '#ff8a62', 0.7, 3);
      }
    }
    return c;
  }

  /** Luzes da cidade por cima do mapa de luz: camada pronta × noite, mais as janelas dos bondes. */
  drawNight(ctx: CanvasRenderingContext2D, view: ViewRect, night: number, cars: readonly { kind: string; dir: 1 | -1; x: number; y: number; dy: number }[]): void {
    if (night <= 0.15 || !this.night) return;
    const o = this.origin;
    ctx.globalAlpha = Math.min(1, (night - 0.15) / 0.55);
    this.blit(ctx, this.night, o.x, o.y, view);
    for (const car of cars) {
      if (car.kind !== 'bus') continue;
      const s = tramSprite(car.dir < 0);
      if (!s.lights || car.x + s.ax < view.x0 || car.x - s.ax > view.x1) continue;
      ctx.drawImage(s.lights, Math.round(car.x - s.ax), Math.round(car.y + car.dy - s.ay));
    }
    ctx.globalAlpha = 1;
  }

  // ----------------------------------------------------------------- por quadro

  private blit(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, y: number, v: ViewRect): void {
    const sx = Math.max(0, Math.floor(v.x0 - x) - 1);
    const sy = Math.max(0, Math.floor(v.y0 - y) - 1);
    const sw = Math.min(c.width - sx, Math.ceil(v.x1 - x) + 1 - sx);
    const sh = Math.min(c.height - sy, Math.ceil(v.y1 - y) + 1 - sy);
    if (sw > 0 && sh > 0) ctx.drawImage(c, sx, sy, sw, sh, x + sx, y + sy, sw, sh);
  }

  /** Além da área desenhada: o largo segue ao norte, as faixas seguem para os lados e o rio para o sul. */
  drawOutside(ctx: CanvasRenderingContext2D, v: ViewRect): void {
    const o = this.origin;
    const x1 = o.x + o.w;
    const y1 = o.y + o.h;
    if (v.x0 >= o.x && v.x1 <= x1 && v.y0 >= o.y && v.y1 <= y1) return;
    const t = lisbonTiles();
    const wash = (x: number, y: number, w: number, h: number, img: HTMLCanvasElement) => {
      this.fill(ctx, img, x, y, w, h);
      ctx.fillStyle = `rgba(${LISBON_VIGNETTE.join(',')},0.2)`;
      ctx.fillRect(x, y, w, h);
    };
    const w = v.x1 - v.x0 + 4;
    // 1 px por baixo da camada base: em zoom fracionário não sobra fresta entre as partes
    if (v.y0 < o.y) wash(v.x0 - 2, v.y0 - 2, w, o.y - v.y0 + 3, t.square);
    if (v.y1 > y1) wash(v.x0 - 2, y1 - 1, w, v.y1 - y1 + 3, t.water);
    if (!this.side) return;
    ctx.save();
    ctx.translate(0, o.y);
    if (v.x0 < o.x) this.fill(ctx, this.side, v.x0 - 2, 0, o.x - v.x0 + 3, o.h);
    if (v.x1 > x1) this.fill(ctx, this.side, x1 - 1, 0, v.x1 - x1 + 3, o.h);
    ctx.restore();
  }

  /** Água cintilando, veleiros e a ponte (barcos ao norte dela passam por trás). Só com o rio à vista. */
  drawRiver(ctx: CanvasRenderingContext2D, v: ViewRect, now: number): void {
    const { river, bridge, boats } = this.ext;
    if (v.y1 < bridge.topY - 8) return;
    const o = this.origin;
    const still = reducedMotion();
    const t = still ? 0 : now;
    const x0 = Math.max(o.x, Math.floor(v.x0));
    const x1 = Math.min(o.x + o.w, Math.ceil(v.x1));
    if (x1 <= x0) return;
    const g = lisbonTiles().glints;
    const y0 = river.waterY + 6;
    this.fill(ctx, g[Math.floor(t / GLINT_MS) % g.length], x0, y0, x1 - x0, river.bottomY - y0);
    const lane = o.w + 60;
    const sail = (front: boolean) => {
      boats.forEach((b, i) => {
        if (b.front !== front) return;
        const x = o.x - 30 + mod(b.x - o.x + 30 + (b.speed * t) / 1000, lane);
        // some aos poucos nas bordas da cena
        const a = Math.min(1, Math.min(x - o.x, o.x + o.w - x) / 40);
        if (a <= 0 || x + 16 < v.x0 || x - 16 > v.x1) return;
        const s: LisbonSprite = boatSprite(b.sail, b.speed < 0);
        const bob = Math.floor(t / 1100 + i * 0.37) % 2;
        ctx.globalAlpha = a;
        ctx.drawImage(s.canvas, Math.round(x - s.ax), b.y - s.ay + bob);
        ctx.globalAlpha = 1;
      });
    };
    sail(false);
    if (this.bridge) this.blit(ctx, this.bridge, o.x, this.bridgeY, v);
    sail(true);
  }
}
