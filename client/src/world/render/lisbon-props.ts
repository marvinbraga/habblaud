// Sprites do ambiente Lisboa: casario (reboco pastel ou azulejo, telhado de terracota, varandas de ferro), jacarandá,
// oliveira, quiosque, candeeiro, o bonde amarelo (o "ônibus" do trânsito) e os veleiros. Cada sprite pode ter uma
// segunda imagem só com o que fica aceso à noite.
import { mulberry32 } from '../../../../shared/hash';
import { houseSpec, HOUSE_VARIANTS, LISBON_DIMS, STOREY_H } from '../layout/exterior-lisbon';
import type { ExteriorProp } from '../layout/types';
import { canopy, carLamps, makeCanvas, Painter, shadowEllipse, WHEEL_FRAMES, type PropSprite } from './props';
import { CAR_DIMS } from './traffic';

export interface LisbonSprite extends PropSprite {
  /** Mesmo tamanho e âncora: janelas e lâmpadas acesas. */
  lights?: HTMLCanvasElement;
}

const cache = new Map<string, LisbonSprite>();

function cached(key: string, make: () => LisbonSprite): LisbonSprite {
  let s = cache.get(key);
  if (!s) cache.set(key, (s = make()));
  return s;
}

/** Pincel de retângulos: `r(cor, x, y, w, h)`. */
type Brush = (c: string, x: number, y: number, w: number, h: number) => void;
const brush = (ctx: CanvasRenderingContext2D): Brush => (c, x, y, w, h) => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};

const OUT = '#4b4148';
const LIT = ['#ffd98c', '#ffcb70', '#ffe6ab'];

// ------------------------------------------------------------------ casario

/** [base, luz, sombra] do reboco. */
const PLASTER: readonly (readonly [string, string, string])[] = [
  ['#ecc4bb', '#f6d8d0', '#d3a298'], // rosa
  ['#efd79a', '#f8e7b9', '#d5b873'], // amarelo
  ['#b9d3dd', '#d2e5ec', '#97b5c1'], // azul
  ['#f0ebdf', '#fbf8f0', '#d3cbbb'], // branco
  ['#c3d5b8', '#d8e5cf', '#a2b797'], // verde
  ['#e9b48e', '#f4cbad', '#cc9470'], // salmão
  ['#cdc1dc', '#dfd6ea', '#ac9fbe'], // lilás
];
/** Azulejo: [fundo, desenho, rejunte]. */
const TILES: readonly (readonly [string, string, string])[] = [
  ['#e4edf2', '#6f9cc4', '#c5d5df'],
  ['#e8eee0', '#74a487', '#c9d6c2'],
  ['#f0ead2', '#c9a548', '#dbd0ac'],
];
const DOORS = ['#8c3b32', '#2f6650', '#2f5480', '#7a5a35'];

function houseSprite(variant: number): LisbonSprite {
  const s = houseSpec(variant);
  const { w, h, roofH, storeys } = s;
  const rng = mulberry32(s.seed);
  const [c, ctx] = makeCanvas(w, h + 2);
  const [lc, lctx] = makeCanvas(w, h + 2);
  const r = brush(ctx);
  const glow = brush(lctx);
  const [base, hi, lo] = PLASTER[s.color];
  const top = roofH + 4;
  // sombra no chão e fachada
  r('rgba(28,32,48,0.22)', 1, h, w - 1, 2);
  r(OUT, 0, top - 2, w, h - top + 2);
  r(base, 1, top - 2, w - 2, h - top + 1);
  if (s.facade === 'azulejo') {
    const [bg, fig, grout] = TILES[s.color % TILES.length];
    r(bg, 1, top - 2, w - 2, h - top + 1);
    for (let y = top; y < h - 4; y += 6) {
      for (let x = 2; x < w - 3; x += 6) {
        r(grout, x + 5, y, 1, 6);
        r(grout, x, y + 5, 6, 1);
        r(fig, x + 2, y, 1, 5);
        r(fig, x, y + 2, 5, 1);
        r(bg, x + 2, y + 2, 1, 1);
      }
    }
  } else {
    r(hi, 1, top, 1, h - top - 1);
    r(lo, w - 3, top, 2, h - top - 1);
  }
  // cunhais e rodapé de pedra
  r('#ded6c6', 1, top, 2, h - top - 1);
  r('#c3b9a7', w - 3, top, 2, h - top - 1);
  r('#b9ae9c', 1, h - 4, w - 2, 3);
  r('#d2c8b6', 1, h - 4, w - 2, 1);
  // cornija e sombra do beiral
  r('#f1ebdf', 0, top - 2, w, 2);
  r('rgba(50,34,46,0.28)', 1, top, w - 2, 2);
  // telhado: águas em trapézio, telhas em colunas
  const inset = 6;
  for (let y = 0; y < roofH + 2; y++) {
    const k = Math.round(inset * (1 - y / (roofH + 1)));
    r('#7c3727', k, y, w - 2 * k, 1);
    if (y === roofH + 1) break;
    for (let x = k + 1; x < w - k - 1; x++) {
      const col = (x + (y % 4 === 3 ? 1 : 0)) % 4;
      r(y < 2 ? '#e39a72' : y % 4 === 3 ? '#a94e33' : col === 0 ? '#b1573a' : col === 1 ? '#db8259' : '#c96a45', x, y, 1, 1);
    }
  }
  if (rng() < 0.65) {
    const cx = 9 + Math.floor(rng() * (w - 24));
    r(OUT, cx, 0, 7, 7);
    r('#eee6d8', cx + 1, 1, 5, 5);
    r('#c9bfae', cx + 4, 1, 2, 5);
    r('#b1573a', cx, 0, 7, 1);
  } else {
    // água-furtada
    const cx = Math.round(w / 2) - 6;
    r(OUT, cx, 2, 12, 11);
    r(hi, cx + 1, 4, 10, 9);
    r('#c96a45', cx - 1, 2, 14, 2);
    r('#4d6b88', cx + 3, 6, 6, 5);
    r('#a9c8dc', cx + 3, 6, 2, 2);
    if (rng() < 0.6) glow(LIT[0], cx + 3, 6, 6, 5);
  }
  const n = w >= 60 ? 4 : w >= 50 ? 3 : 2;
  const pitch = (w - 8) / n;
  const shutters = rng() < 0.4 ? DOORS[1 + (s.color % 2)] : null;
  const wx = (i: number) => Math.round(4 + pitch * (i + 0.5)) - 3;
  const win = (x: number, y: number, hh: number) => {
    r('#f7f3e9', x - 1, y - 1, 9, hh + 2);
    r('#cfc6b6', x - 1, y + hh, 9, 1);
    r('#476581', x, y, 7, hh);
    r('#9dc0d6', x, y, 2, 3);
    r('#f7f3e9', x + 3, y, 1, hh);
    r('#f7f3e9', x, y + 4, 7, 1);
    if (shutters) {
      r(shutters, x - 3, y, 2, hh);
      r(shutters, x + 8, y, 2, hh);
    }
    if (rng() < 0.6) {
      const col = LIT[Math.floor(rng() * LIT.length)];
      glow(col, x, y, 3, 4);
      glow(col, x + 4, y, 3, 4);
      glow(col, x, y + 5, 3, hh - 5);
      glow(col, x + 4, y + 5, 3, hh - 5);
    }
  };
  for (let f = 0; f < storeys - 1; f++) {
    const y = top + 4 + f * STOREY_H;
    for (let i = 0; i < n; i++) win(wx(i), y, 12);
    const mode = rng();
    if (mode < 0.6) {
      // varanda corrida de ferro, ou uma por janela
      const spans = mode < 0.22 ? [[5, w - 10]] : Array.from({ length: n }, (_, i) => [wx(i) - 2, 11]);
      for (const [x, ww] of spans) {
        r('#cfc6b6', x, y + 13, ww, 2);
        r('#33313b', x, y + 7, ww, 1);
        lctx.clearRect(x, y + 7, ww, 1);
        for (let bx = x; bx < x + ww; bx += 2) {
          r('#33313b', bx, y + 8, 1, 5);
          lctx.clearRect(bx, y + 8, 1, 5);
        }
        r('#33313b', x + ww - 1, y + 7, 1, 6);
        if (rng() < 0.5) r(['#d8527a', '#e2703f', '#f0c94a'][Math.floor(rng() * 3)], x + 2, y + 11, 3, 1);
      }
    } else if (mode < 0.8) {
      // roupa no varal
      r('#6b6470', 5, y + 14, w - 10, 1);
      const cols = ['#ffffff', '#e2574c', '#4f86c6', '#f2c94c', '#8fc4a4'];
      for (let x = 7; x < w - 10; x += 5 + Math.floor(rng() * 3)) r(cols[Math.floor(rng() * cols.length)], x, y + 15, 3, 3 + Math.floor(rng() * 2));
    }
  }
  // térreo: porta com moldura de pedra, janelas e, às vezes, toldo de loja
  const gy = h - STOREY_H + 2;
  const door = Math.floor(rng() * n);
  const shop = rng() < 0.4;
  for (let i = 0; i < n; i++) {
    const x = wx(i);
    if (i === door) {
      const col = DOORS[Math.floor(rng() * DOORS.length)];
      r('#f1ebdf', x - 2, gy + 1, 11, 17);
      r(col, x, gy + 3, 7, 15);
      r('rgba(0,0,0,0.25)', x + 3, gy + 6, 1, 12);
      r('#9dc0d6', x + 1, gy + 3, 5, 2);
      r('#e8cf8a', x + 5, gy + 11, 1, 1);
      glow(LIT[2], x + 1, gy + 3, 5, 2);
    } else win(x, gy + 4, 10);
  }
  if (shop && n > 2) {
    const a = door === 0 ? 1 : 0;
    const x = wx(a) - 3;
    const ww = Math.min(w - 4 - x, Math.round(pitch * (door === n - 1 ? 2 : 1)) + 6);
    const col = ['#c8473c', '#2f7a63', '#e0912f'][s.seed % 3];
    for (let i = 0; i < ww; i++) r(Math.floor(i / 3) % 2 ? '#f7f1e3' : col, x + i, gy + 1, 1, 5);
    r('rgba(40,30,40,0.3)', x, gy + 6, ww, 1);
    lctx.clearRect(x, gy + 1, ww, 5);
  }
  return { canvas: c, ax: w / 2, ay: h, lights: lc };
}

// ------------------------------------------------------------------ árvores e quiosque

function jacarandaSprite(seed: number): LisbonSprite {
  const { w, h, ax, ay } = LISBON_DIMS.jacaranda;
  const rng = mulberry32(0xac4 + seed);
  const [c, ctx] = makeCanvas(w, h);
  shadowEllipse(ctx, ax, ay, 15, 3, 0.22);
  const p = new Painter(ctx, w, h);
  // flores caídas em volta do pé
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    p.set(Math.round(ax + Math.cos(a) * d * 19), Math.round(ay + Math.sin(a) * d * 3), rng() < 0.5 ? '#a68bdc' : '#8468c2');
  }
  for (let y = 26; y < ay; y++) {
    const lean = Math.round(Math.sin(y / 6 + seed) * 0.8);
    for (let x = 0; x < 4; x++) p.set(ax - 2 + lean + x, y, x === 0 ? '#94745c' : x === 3 ? '#4d382f' : '#6f5444');
  }
  canopy(p, rng, ax, 19, 13, ['#7257ad', '#8b70c8', '#a78cdd', '#cbb6f1'], '#4c3b7a');
  p.flush();
  return { canvas: c, ax, ay };
}

function oliveSprite(seed: number): LisbonSprite {
  const { w, h, ax, ay } = LISBON_DIMS.olive;
  const rng = mulberry32(0x011e + seed);
  const [c, ctx] = makeCanvas(w, h);
  shadowEllipse(ctx, ax, ay, 11, 2, 0.22);
  const p = new Painter(ctx, w, h);
  // tronco retorcido, aberto em dois galhos
  for (let y = 19; y < ay; y++) {
    const k = y < 27 ? 27 - y : 0;
    const lean = Math.round(Math.sin(y / 3 + seed) * 1);
    for (const s of k ? [-1, 1] : [0]) for (let x = 0; x < (k ? 2 : 5); x++) p.set(ax - 2 + lean + x + Math.round(s * k * 0.7), y, x === 0 ? '#a29786' : x === 4 ? '#554c43' : '#7c7164');
  }
  canopy(p, rng, ax, 14, 10, ['#5a6b50', '#71845f', '#8f9f7b', '#b6c2a2'], '#3f4b3b');
  p.flush();
  return { canvas: c, ax, ay };
}

/** Quiosque de largo: ferro verde, cúpula e balcão com toldo. */
function kioskSprite(): LisbonSprite {
  const { w, h, ax, ay } = LISBON_DIMS.kiosk;
  const [c, ctx] = makeCanvas(w, h);
  const [lc, lctx] = makeCanvas(w, h);
  shadowEllipse(ctx, ax, ay, 17, 3, 0.25);
  const r = brush(ctx);
  const DK = '#1f4236';
  const MD = '#2f6650';
  const LT = '#4d8d70';
  // corpo e balcão
  r(DK, 7, 20, 26, 27);
  r(MD, 8, 21, 24, 25);
  r('#33291f', 10, 23, 20, 11);
  r('#7a5b3a', 10, 28, 20, 1);
  for (let i = 0; i < 6; i++) r(['#d8574a', '#e9c052', '#f3eee0', '#6da4c9', '#8cbf7e', '#e08b3e'][i], 11 + i * 3, 25, 2, 3);
  r('#e9dfca', 7, 34, 26, 2);
  r('#a8997c', 7, 36, 26, 1);
  for (let x = 10; x < 31; x += 7) {
    r(LT, x, 39, 5, 6);
    r(MD, x + 1, 40, 3, 4);
  }
  // toldo listrado, cúpula e pináculo
  for (let i = 0; i < 34; i++) r(Math.floor(i / 4) % 2 ? '#f6f0e0' : '#c94c40', 3 + i, 17, 1, 5);
  r('rgba(20,30,30,0.35)', 8, 22, 24, 1);
  r(DK, 2, 15, 36, 2);
  for (let y = 0; y < 10; y++) {
    const k = Math.round(16 * Math.sqrt(1 - ((9 - y) / 10) ** 2));
    r(DK, ax - k - 1, 5 + y, 2 * k + 2, 1);
    r(y < 3 ? LT : MD, ax - k, 5 + y, 2 * k, 1);
    r(LT, ax - Math.round(k * 0.6), 5 + y, 2, 1);
  }
  r(DK, ax - 1, 0, 2, 5);
  r('#e8cf8a', ax - 1, 1, 2, 2);
  const g = brush(lctx);
  g('#ffd98c', 10, 23, 20, 2);
  g('rgba(255,217,140,0.55)', 10, 25, 20, 9);
  return { canvas: c, ax, ay, lights: lc };
}

/** Candeeiro de ferro: mesma caixa e mesma altura de lâmpada do poste original (os halos servem aos dois). */
function lampSprite(): LisbonSprite {
  const [c, ctx] = makeCanvas(12, 36);
  shadowEllipse(ctx, 6, 34, 4, 1, 0.25);
  const r = brush(ctx);
  r('#22372f', 5, 9, 2, 25);
  r('#41604f', 5, 9, 1, 25);
  r('#22372f', 3, 31, 6, 3);
  r('#41604f', 3, 31, 6, 1);
  r('#22372f', 3, 13, 6, 1);
  r('#22372f', 4, 0, 4, 2);
  r('#22372f', 2, 2, 8, 1);
  r('#22372f', 3, 3, 6, 6);
  r('#ffe9a8', 4, 3, 4, 5);
  r('#fff6d6', 4, 3, 2, 3);
  return { canvas: c, ax: 6, ay: 34 };
}

/** Sprite próprio de Lisboa, ou null para usar o original. */
export function lisbonPropSprite(p: Pick<ExteriorProp, 'kind' | 'seed'>): LisbonSprite | null {
  switch (p.kind) {
    case 'house':
      return cached(`house:${p.seed % HOUSE_VARIANTS}`, () => houseSprite(p.seed % HOUSE_VARIANTS));
    case 'jacaranda':
      return cached(`jac:${p.seed % 6}`, () => jacarandaSprite(p.seed % 6));
    case 'olive':
      return cached(`oli:${p.seed % 6}`, () => oliveSprite(p.seed % 6));
    case 'kiosk':
      return cached('kiosk', kioskSprite);
    case 'lamp':
      return cached('lamp', lampSprite);
    default:
      return null;
  }
}

// ------------------------------------------------------------------ bonde

const DIGITS: Record<string, string> = { '2': '111001111100111', '8': '111101111101111' };

function number28(r: Brush, col: string, x: number, y: number): void {
  [...'28'].forEach((d, i) => [...DIGITS[d]].forEach((b, k) => b === '1' && r(col, x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1)));
}

/** Janelas do bonde (x, largura) no sprite virado para a direita. */
const TRAM_WINDOWS: readonly (readonly [number, number])[] = [[17, 6], [25, 6], [33, 6], [41, 6], [49, 6], [57, 5]];

/**
 * Bonde "Remodelado" amarelo da linha 28, no mesmo retângulo, chão e lâmpadas do ônibus (`CAR_DIMS`/`carLamps`):
 * trânsito, faróis e lanternas não mudam. O número não é espelhado.
 */
export function tramSprite(flip: boolean, wheel = 0): LisbonSprite {
  const frame = wheel % WHEEL_FRAMES;
  return cached(`tram:${flip ? 1 : 0}:${frame}`, () => {
    const { w, h } = CAR_DIMS.bus;
    const g = h - 3;
    const [c, ctx] = makeCanvas(w, h);
    const [lc, lctx] = makeCanvas(w, h);
    shadowEllipse(ctx, w / 2, g, w / 2 - 4, 2, 0.32);
    const X = (x: number, ww: number) => (flip ? w - x - ww : x);
    const plain = brush(ctx);
    const r: Brush = (col, x, y, ww, hh) => plain(col, X(x, ww), y, ww, hh);
    const lit = brush(lctx);
    const glow: Brush = (col, x, y, ww, hh) => lit(col, X(x, ww), y, ww, hh);
    const DK = '#3a3038';
    // vara do trole, inclinada para trás
    for (let x = 8; x < 36; x++) r('#aaa6b2', x, Math.floor((x - 8) / 10), 1, 1);
    // teto claro com lanternim
    r(DK, 5, 5, 68, 4);
    r('#e7e0cf', 6, 5, 66, 2);
    r('#c4bba7', 6, 7, 66, 1);
    r(DK, 16, 3, 46, 2);
    r('#f3eddd', 17, 3, 44, 1);
    // caixa: faixa creme das janelas em cima, amarelo embaixo
    r(DK, 3, 8, 73, 17);
    r('#f6edd6', 4, 8, 71, 8);
    r('#f7c71f', 4, 16, 71, 8);
    r('#ffe06a', 4, 16, 71, 1);
    r('#ffffff', 4, 18, 71, 1);
    r('#d49b12', 4, 22, 71, 2);
    for (const [x, ww] of TRAM_WINDOWS) {
      r('#8a5a33', x - 1, 8, ww + 2, 8);
      r('#38546f', x, 9, ww, 6);
      r('#a5cbe2', x, 9, 2, 2);
      glow('#ffdf9a', x, 9, ww, 6);
    }
    // plataformas das pontas: portas de madeira e vidro
    for (const x of [6, 65]) {
      r('#7a4a28', x, 8, 8, 16);
      r('#38546f', x + 1, 9, 3, 7);
      r('#38546f', x + 5, 9, 2, 7);
      r('#a5cbe2', x + 1, 9, 1, 2);
      r('#a06a3c', x + 1, 17, 6, 1);
      glow('#ffdf9a', x + 1, 9, 3, 7);
      glow('#ffdf9a', x + 5, 9, 2, 7);
    }
    // saia, truque central e rodas próximas
    r('#5a4030', 5, 24, 69, 1);
    r('#33303a', 18, 25, 42, 3);
    r('#33303a', 1, 23, 3, 2);
    r('#33303a', 75, 23, 2, 2);
    for (const x of [24, 47]) {
      r('#2d2b34', x + 1, g - 6, 5, 7);
      r('#2d2b34', x, g - 5, 7, 5);
      r('#7f8796', x + 1, g - 5, 5, 5);
      r('#4a5266', x + 2, g - 4, 3, 3);
      const [sx, sy] = [[2, -5], [5, -3], [3, -1], [1, -3]][frame];
      r('#dfe4ec', x + sx, g + sy, 1, 1);
    }
    const { head, tail } = carLamps('bus');
    r('#fff3c4', ...head);
    r('#e04a3a', ...tail);
    // letreiro no teto e número na lateral, legíveis nos dois sentidos
    const bx = X(61, 11);
    plain(DK, bx, 0, 11, 7);
    number28(plain, '#ffd76a', bx + 2, 1);
    number28(lit, '#ffe6a0', bx + 2, 1);
    number28(plain, DK, X(36, 7), 18);
    return { canvas: c, ax: Math.round(w / 2), ay: g, lights: lc };
  });
}

// ------------------------------------------------------------------ veleiros

const SAILS: readonly (readonly [string, string])[] = [
  ['#ffffff', '#d5dde6'],
  ['#fff3dc', '#dccbaa'],
  ['#ffffff', '#d5dde6'],
  ['#e08a4a', '#b86532'],
];

/** Veleiro de lado; âncora no meio da linha d'água. `flip` = navegando para oeste. */
export function boatSprite(sail: number, flip: boolean): LisbonSprite {
  const k = sail % SAILS.length;
  return cached(`boat:${k}:${flip ? 1 : 0}`, () => {
    const [w, h] = [30, 34];
    const [c, ctx] = makeCanvas(w, h);
    if (flip) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const r = brush(ctx);
    const [a, b] = SAILS[k];
    // reflexo e esteira
    r('rgba(20,48,72,0.35)', 4, 30, 22, 2);
    r('rgba(240,250,255,0.6)', 0, 30, 5, 1);
    r('rgba(240,250,255,0.45)', 5, 32, 9, 1);
    r('#5b4634', 14, 1, 1, 24);
    for (let y = 2; y < 23; y++) {
      const m = Math.round((y - 2) * 0.5);
      r(b, 13 - m, y, m + 1, 1);
      if (m > 1) r(a, 13 - m + 1, y, m - 1, 1);
      const j = Math.round((y - 4) * 0.5);
      if (y > 4) {
        r(a, 16, y, j, 1);
        r(b, 15 + j, y, 1, 1);
      }
    }
    r(k === 3 ? '#2f5480' : '#f5f2ea', 3, 25, 24, 2);
    r(k === 3 ? '#24405f' : '#c8513f', 4, 27, 21, 1);
    r('#3b3540', 5, 28, 19, 2);
    return { canvas: c, ax: 15, ay: 29 };
  });
}
