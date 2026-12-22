// O presépio do tema de Natal: a Sagrada Família no estábulo, a estrela de Belém, o anjo, o pastor e os três reis magos
// (cena grande, na entrada do prédio) e a versão pequena, que cabe no lugar de um vaso alto.
import { PixelBuf } from './core/pixbuf';
import type { BufSprite } from './core/sprite';

const GOLD = '#ffd66b';
const GOLD_LIGHT = '#fff1b8';
const SKIN = '#e3b08c';
const HAY = ['#d9ab4e', '#f0cb70', '#b98a38'] as const;
const WOOD = ['#5b3b28', '#7d5337', '#9c6c48'] as const;

/** Medidas da cena grande (px de mundo); a âncora é o centro da base. */
export const NATIVITY_DIMS = { w: 110, h: 78, ax: 55, ay: 75 } as const;

/** Estrela de Belém: quatro pontas longas, miolo claro e a cauda descendo para um lado. */
function star(b: PixelBuf, x: number, y: number, r: number): void {
  b.hline(x - r, x + r, y, GOLD);
  b.vline(x, y - r, y + r + 1, GOLD);
  const d = Math.max(1, r - 2);
  for (let i = 1; i < d; i++) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.set(x + sx! * i, y + sy! * i, GOLD);
  b.rect(x - 1, y - 1, 3, 3, GOLD_LIGHT);
}

/** Auréola: um aro dourado em volta da cabeça de 4 px que começa em (x, y). */
export function halo(b: PixelBuf, x: number, y: number): void {
  b.hline(x, x + 3, y - 3, GOLD);
  b.set(x - 1, y - 2, GOLD);
  b.set(x + 4, y - 2, GOLD);
  b.vline(x - 2, y - 1, y + 1, GOLD);
  b.vline(x + 5, y - 1, y + 1, GOLD);
}

interface Robe {
  robe: string;
  shade: string;
  /** Manto sobre a cabeça e os ombros. */
  veil?: string;
  skin?: string;
  hair?: string;
  beard?: string;
  crown?: string;
  halo?: boolean;
  /** Altura do corpo abaixo da cabeça. */
  body?: number;
  /** O que leva nas mãos. */
  holds?: string;
}

/** Figura de pé (ou ajoelhada, com `body` menor), com a base em `y` e o centro em `cx`. */
export function figure(b: PixelBuf, cx: number, y: number, o: Robe): void {
  const h = o.body ?? 14;
  const top = y - h;
  const skin = o.skin ?? SKIN;
  // túnica, que abre para baixo
  for (let i = 0; i < h; i++) {
    const half = i < 2 ? 3 : i < h / 2 ? 4 : 5;
    b.hline(cx - half, cx + half - 1, top + i, o.robe);
    b.set(cx + half - 1, top + i, o.shade);
    if (i > h / 2) b.set(cx - 1, top + i, o.shade);
  }
  // cabeça de 6×6
  const hy = top - 6;
  b.rect(cx - 3, hy, 6, 6, skin);
  b.rect(cx - 3, hy, 6, 2, o.hair ?? '#5a3a26');
  b.set(cx - 3, hy + 2, o.hair ?? '#5a3a26');
  b.set(cx + 2, hy + 2, o.hair ?? '#5a3a26');
  b.set(cx - 2, hy + 3, '#2b2430');
  b.set(cx + 1, hy + 3, '#2b2430');
  if (o.beard) {
    b.rect(cx - 2, hy + 5, 4, 2, o.beard);
    b.set(cx - 3, hy + 4, o.beard);
    b.set(cx + 2, hy + 4, o.beard);
  }
  if (o.veil) {
    b.hline(cx - 2, cx + 1, hy - 1, o.veil);
    b.rect(cx - 3, hy, 6, 2, o.veil);
    b.vline(cx - 4, hy + 1, top + 5, o.veil);
    b.vline(cx + 3, hy + 1, top + 5, o.veil);
  }
  if (o.crown) {
    b.hline(cx - 3, cx + 2, hy - 1, o.crown);
    for (const dx of [-3, -1, 0, 2]) b.set(cx + dx, hy - 2, o.crown);
    b.set(cx - 1, hy - 1, '#d9534a');
  }
  if (o.halo) halo(b, cx - 2, hy);
  // mãos à frente
  b.hline(cx - 2, cx + 1, top + 5, skin);
  if (o.holds) {
    b.rect(cx - 2, top + 3, 4, 3, o.holds);
    b.hline(cx - 2, cx + 1, top + 3, GOLD_LIGHT);
  }
}

/** Jesus na manjedoura: palha, faixas brancas e a auréola. `x` = centro, `y` = base. */
function manger(b: PixelBuf, x: number, y: number): void {
  b.line(x - 6, y, x - 3, y - 4, WOOD[0]);
  b.line(x + 6, y, x + 3, y - 4, WOOD[0]);
  b.rect(x - 7, y - 6, 15, 3, WOOD[2]);
  b.hline(x - 7, x + 7, y - 4, WOOD[1]);
  b.hline(x - 8, x + 8, y - 7, HAY[1]);
  b.hline(x - 7, x + 7, y - 8, HAY[0]);
  for (const dx of [-8, -5, 6, 8]) b.set(x + dx, y - 6, HAY[1]);
  // o Menino, deitado, com a cabeça à esquerda
  b.rect(x - 1, y - 10, 7, 3, '#ffffff');
  b.hline(x, x + 5, y - 8, '#d9e2ee');
  b.set(x + 2, y - 10, '#d9e2ee');
  b.set(x + 4, y - 10, '#d9e2ee');
  b.rect(x - 5, y - 11, 4, 4, '#f3c6a2');
  b.hline(x - 5, x - 2, y - 11, '#8a5a36');
  b.set(x - 4, y - 9, '#2b2430');
  b.hline(x - 5, x - 2, y - 13, GOLD);
  b.vline(x - 7, y - 11, y - 9, GOLD);
  b.set(x - 6, y - 12, GOLD);
  b.set(x - 1, y - 12, GOLD);
}

export function sheep(b: PixelBuf, x: number, y: number, dir: 1 | -1): void {
  b.rect(x - 4, y - 7, 8, 5, '#f6f1e6');
  b.hline(x - 3, x + 2, y - 8, '#ffffff');
  b.hline(x - 4, x + 3, y - 3, '#d8d0c0');
  for (const dx of [-3, 2]) b.vline(x + dx, y - 2, y - 1, '#4a4048');
  b.rect(dir === 1 ? x + 3 : x - 6, y - 8, 3, 4, '#5b4e54');
  b.set(dir === 1 ? x + 4 : x - 5, y - 7, '#ffffff');
}

/** Cabeça do boi ou do jumento, olhando por trás da Família. */
function animal(b: PixelBuf, x: number, y: number, kind: 'ox' | 'donkey'): void {
  const [c, dark, muzzle] = kind === 'ox' ? ['#a06a42', '#7a4c2e', '#e2c1a0'] : ['#8d8791', '#69636f', '#d9d3d6'];
  b.rect(x - 4, y, 8, 7, c);
  b.rect(x - 3, y + 7, 6, 4, muzzle);
  b.set(x - 2, y + 9, dark);
  b.set(x + 1, y + 9, dark);
  b.set(x - 3, y + 3, '#201a20');
  b.set(x + 2, y + 3, '#201a20');
  if (kind === 'ox') {
    b.hline(x - 6, x - 5, y + 1, dark);
    b.hline(x + 4, x + 5, y + 1, dark);
    for (const s of [-5, 4]) b.vline(x + s, y - 2, y, '#f0e6cf');
  } else {
    b.vline(x - 4, y - 5, y, c);
    b.vline(x - 3, y - 4, y, dark);
    b.vline(x + 3, y - 5, y, c);
    b.vline(x + 2, y - 4, y, dark);
  }
}

function angel(b: PixelBuf, cx: number, y: number): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.vline(cx + s * (4 + i) - (s < 0 ? 1 : 0), y - 13 - Math.min(i, 3), y - 5 - i, i % 2 ? '#e3eaf6' : '#ffffff');
  }
  figure(b, cx, y, { robe: '#fffaf0', shade: '#d8dcec', hair: '#c98f4a', halo: true, body: 11 });
  b.hline(cx - 3, cx + 2, y - 6, GOLD);
}

/** Estábulo de madeira com telhado de palha: de x0 a x1, cumeeira em `top`, base em `y`. */
function stable(b: PixelBuf, x0: number, x1: number, top: number, eave: number, y: number, over = 4): void {
  const cx = (x0 + x1) / 2;
  b.rect(x0 + 2, eave, x1 - x0 - 3, y - eave, '#4a3226');
  for (let x = x0 + 6; x < x1 - 2; x += 6) b.vline(x, eave, y - 1, '#3a271f');
  for (let i = 0; i <= eave - top; i++) {
    const half = ((x1 - x0) / 2) * (i / (eave - top));
    b.hline(Math.round(cx - half), Math.round(cx + half), top + i, '#4a3226');
  }
  // luz quente no fundo, atrás do Menino
  b.ellipse(cx, y - 14, (x1 - x0) * 0.32, (y - eave) * 0.4, '#7a5231');
  b.ellipse(cx, y - 12, (x1 - x0) * 0.2, (y - eave) * 0.27, '#a87440');
  for (const x of [x0 + 1, x1 - 3]) {
    b.rect(x, eave, 3, y - eave, WOOD[1]);
    b.vline(x, eave, y - 1, WOOD[2]);
  }
  // telhado
  const rise = eave - top;
  for (let t = 0; t < 5; t++) {
    b.line(Math.round(cx), top - 2 + t, x0 - over, top - 2 + t + rise, t === 0 ? HAY[1] : t === 4 ? HAY[2] : HAY[0]);
    b.line(Math.round(cx), top - 2 + t, x1 + over, top - 2 + t + rise, t === 0 ? HAY[1] : t === 4 ? HAY[2] : HAY[0]);
  }
  // palha no chão
  b.rect(x0 + 1, y - 2, x1 - x0 - 1, 3, HAY[0]);
  for (let x = x0 + 2; x < x1; x += 5) b.set(x, y - 3, HAY[1]);
}

/** A cena grande, ao lado da entrada do prédio. */
export function renderNativityScene(): BufSprite {
  const { w, h, ax, ay } = NATIVITY_DIMS;
  const b = new PixelBuf(w, h);
  const g = h - 6;
  // chão de areia e palha
  b.ellipse(w / 2, g, w / 2 - 2, 4, '#c9a566');
  b.ellipse(w / 2, g - 1, w / 2 - 5, 3, '#dcbc7c');
  stable(b, 30, 80, 17, 34, g - 2);
  animal(b, 39, g - 28, 'ox');
  animal(b, 71, g - 28, 'donkey');
  figure(b, 41, g, { robe: '#e8eef8', shade: '#b9c6dc', veil: '#3f74c8', halo: true, body: 11 });
  figure(b, 69, g, { robe: '#8a5b3a', shade: '#67412a', hair: '#4a2f20', beard: '#4a2f20', halo: true, body: 14 });
  b.vline(76, g - 19, g, '#c79a5e');
  manger(b, 55, g + 1);
  star(b, 55, 9, 7);
  angel(b, 21, 32);
  // pastor com o cajado e as ovelhas
  figure(b, 17, g, { robe: '#7c8b4a', shade: '#5d6a36', veil: '#c9b48a', skin: '#c98f68', body: 13 });
  b.vline(24, g - 17, g, '#a5794a');
  b.hline(22, 24, g - 18, '#a5794a');
  sheep(b, 8, g + 1, 1);
  sheep(b, 27, g + 3, 1);
  // os três reis magos, com ouro, incenso e mirra
  figure(b, 86, g, { robe: '#8a3fa0', shade: '#662b78', beard: '#e9e4dc', hair: '#e9e4dc', crown: GOLD, holds: '#f2b632' });
  figure(b, 94, g + 1, { robe: '#2f8f7a', shade: '#1f6a5a', skin: '#8a5a3c', hair: '#2a1c18', crown: GOLD, holds: '#c8d2de' });
  figure(b, 102, g, { robe: '#d07a2c', shade: '#a2591a', skin: '#c98f68', beard: '#3a2620', crown: GOLD, holds: '#a4553f' });
  b.outline();
  return { buf: b, ax, ay };
}

/** Presépio pequeno (folha de 40×64, como os outros enfeites): só a Sagrada Família e a estrela. */
export function drawSmallNativity(b: PixelBuf): void {
  b.shadow(20, 60, 17, 2, '#252c39', 0.22);
  stable(b, 6, 34, 21, 32, 59, 3);
  figure(b, 12, 59, { robe: '#e8eef8', shade: '#b9c6dc', veil: '#3f74c8', halo: true, body: 9 });
  figure(b, 29, 59, { robe: '#8a5b3a', shade: '#67412a', hair: '#4a2f20', beard: '#4a2f20', halo: true, body: 11 });
  manger(b, 20, 60);
  star(b, 20, 13, 5);
}
