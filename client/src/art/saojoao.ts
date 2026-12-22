// As Festas Juninas de São João: o mastro com a bandeira do santo (São João Batista menino, com o cordeiro), a fogueira,
// a barraca de comidas típicas e as bandeirinhas. A cena grande fica na entrada do prédio; as peças pequenas, nas salas.
import { PixelBuf } from './core/pixbuf';
import type { BufSprite } from './core/sprite';
import { figure, halo, NATIVITY_DIMS } from './nativity';

/** Cores das bandeirinhas (as mesmas nas paredes, na fachada e na cena grande). */
export const FLAG_COLORS = ['#e5484d', '#f7c948', '#3d8fd1', '#4caf6d', '#f08a3c'] as const;

const WOOD = ['#5b3b28', '#7d5337', '#a5744a'] as const;
const STRAW = ['#e8c36a', '#c99a3f', '#f6dc94'] as const;

/** Bandeirinha de papel, com o corte em V embaixo (5×6). */
function flag(b: PixelBuf, x: number, y: number, c: string): void {
  b.rect(x, y, 5, 4, c);
  b.rect(x, y + 4, 2, 1, c);
  b.rect(x + 3, y + 4, 2, 1, c);
  b.set(x, y + 5, c);
  b.set(x + 4, y + 5, c);
}

/** Cordão de bandeirinhas de (x0, y0) a (x1, y1), com barriga. */
function bunting(b: PixelBuf, x0: number, y0: number, x1: number, y1: number, sag: number): void {
  const at = (x: number) => Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * sag);
  for (let x = x0; x <= x1; x++) b.set(x, at(x), '#f3ead6');
  for (let x = x0 + 2, i = 0; x + 5 <= x1; x += 7, i++) flag(b, x, at(x + 2) + 1, FLAG_COLORS[i % FLAG_COLORS.length]!);
}

/** Fogueira de São João: lenha cruzada em torre e a chama no alto. `x` = centro, `y` = base. */
function bonfire(b: PixelBuf, x: number, y: number, k: number): void {
  const w = 7 * k;
  const logs = 2 + k;
  const top = y - logs * 3;
  const flame = (half: number, h: number, c: string, dx = 0) => {
    for (let i = 0; i < h; i++) {
      const t = i / h;
      const r = half * (t < 0.3 ? 0.8 + t * 0.67 : ((1 - t) / 0.7) ** 0.85);
      const sway = Math.round(Math.sin(t * 5) * t * 2);
      b.hline(Math.round(x + dx + sway - r), Math.round(x + dx + sway + r), top + 2 - i, c);
    }
  };
  flame(w * 0.72, 11 * k, '#e2502c');
  flame(w * 0.3, 7 * k, '#e2502c', -w * 0.5);
  flame(w * 0.3, 8 * k, '#e2502c', w * 0.5);
  flame(w * 0.52, 8 * k, '#f58b2e');
  flame(w * 0.32, 5 * k, '#ffd04f');
  flame(w * 0.15, 3 * k, '#fff3bd');
  for (let i = 0; i < logs; i++) {
    const ly = y - 3 - i * 3;
    if (i % 2 === 0) {
      b.rect(x - w, ly, w * 2 + 1, 3, WOOD[1]);
      b.hline(x - w, x + w, ly, WOOD[2]);
      for (const s of [x - w, x + w - 1]) b.rect(s, ly, 2, 3, '#d9a873');
    } else {
      for (const s of [x - w + 2, x + w - 5]) {
        b.rect(s, ly, 4, 3, '#d9a873');
        b.rect(s + 1, ly + 1, 2, 1, WOOD[0]);
      }
      b.rect(x - w + 6, ly, w * 2 - 11, 3, '#f58b2e');
    }
  }
}

/** Bandeira de São João Batista menino: auréola, túnica de pele, o cajado com a cruz e o cordeiro (17×21). */
function saintBanner(b: PixelBuf, x: number, y: number): void {
  b.rect(x, y, 17, 21, '#f7c948');
  b.rect(x + 1, y + 1, 15, 19, '#3d8fd1');
  b.rect(x + 1, y + 16, 15, 4, '#4caf6d');
  // cabelo cacheado, rosto e auréola
  halo(b, x + 6, y + 5);
  b.rect(x + 6, y + 4, 4, 2, '#7a4a2a');
  b.rect(x + 5, y + 5, 1, 3, '#7a4a2a');
  b.rect(x + 10, y + 5, 1, 3, '#7a4a2a');
  b.rect(x + 6, y + 6, 4, 3, '#f0c09a');
  b.set(x + 6, y + 7, '#2b2430');
  b.set(x + 9, y + 7, '#2b2430');
  // túnica e manto vermelho
  b.rect(x + 5, y + 9, 6, 7, '#a9743f');
  b.rect(x + 5, y + 9, 2, 6, '#d9434a');
  b.rect(x + 6, y + 16, 1, 2, '#f0c09a');
  b.rect(x + 9, y + 16, 1, 2, '#f0c09a');
  // cajado com a cruz
  b.vline(x + 3, y + 5, y + 17, '#fff1b8');
  b.hline(x + 2, x + 4, y + 7, '#fff1b8');
  // cordeiro
  b.rect(x + 11, y + 13, 4, 3, '#ffffff');
  b.rect(x + 10, y + 12, 2, 2, '#e9e2d4');
  b.set(x + 12, y + 16, '#e9e2d4');
  b.set(x + 14, y + 16, '#e9e2d4');
}

/** Mastro enfeitado, com a bandeira do santo no alto. `x` = centro, `y` = base. */
function mast(b: PixelBuf, x: number, y: number, top: number): void {
  b.rect(x - 1, top, 3, y - top, '#f3ead6');
  for (let i = top + 2, n = 0; i < y - 2; i += 4, n++) b.rect(x - 1, i, 3, 2, FLAG_COLORS[n % 3]!);
  saintBanner(b, x - 8, top + 2);
  b.rect(x - 1, top - 2, 3, 3, '#f7c948');
  b.rect(x - 5, y - 2, 11, 3, WOOD[1]);
  for (const [dx, c] of [[-5, '#e5484d'], [-2, '#f7c948'], [2, '#e5484d'], [5, '#f7c948']] as const) b.rect(x + dx, y - 3, 2, 2, c);
}

/** Espiga de milho na palha. */
function corn(b: PixelBuf, x: number, y: number): void {
  b.rect(x, y - 6, 3, 6, '#f7c948');
  b.set(x + 1, y - 7, '#f7c948');
  b.set(x + 1, y - 4, '#d99a24');
  b.set(x, y - 2, '#d99a24');
  b.vline(x - 1, y - 4, y, '#4caf6d');
  b.vline(x + 3, y - 3, y, '#3b8a54');
}

/** Barraca de comidas típicas: toldo listrado, bandeirinhas e o balcão com milho, bolo e canjica. */
function stall(b: PixelBuf, x: number, y: number, w: number, h: number): void {
  b.rect(x + 2, y - h + 8, w - 4, h - 20, '#6b4530');
  for (const px of [x + 1, x + w - 3]) b.rect(px, y - h + 6, 2, h - 6, WOOD[2]);
  // balcão de madeira
  b.rect(x, y - 13, w, 13, WOOD[1]);
  b.rect(x, y - 14, w, 2, WOOD[2]);
  for (let i = x + 5; i < x + w - 1; i += 6) b.vline(i, y - 11, y - 1, WOOD[0]);
  // comidas
  corn(b, x + 4, y - 14);
  corn(b, x + 9, y - 14);
  b.rect(x + 14, y - 18, 7, 4, '#b8763a');
  b.hline(x + 14, x + 20, y - 18, '#f2d49a');
  if (w > 28) {
    b.rect(x + 24, y - 18, 7, 4, '#d9534a');
    b.hline(x + 24, x + 30, y - 19, '#fff6e0');
  }
  // toldo
  for (let i = 0; i < w + 4; i++) {
    const c = Math.floor(i / 5) % 2 ? '#fff6e0' : '#e5484d';
    b.vline(x - 2 + i, y - h, y - h + 7, c);
    if (i % 5 !== 0 && i % 5 !== 4) b.set(x - 2 + i, y - h + 8, c);
  }
  b.hline(x - 1, x + w, y - h - 1, '#c03840');
}

/** Chapéu de palha para as figuras da cena (a cabeça tem 6 px e começa em `hy`). */
function strawHat(b: PixelBuf, cx: number, hy: number): void {
  b.rect(cx - 2, hy - 2, 4, 3, STRAW[0]);
  b.hline(cx - 2, cx + 1, hy, '#d9434a');
  b.hline(cx - 5, cx + 4, hy + 1, STRAW[1]);
}

/** A cena grande, ao lado da entrada do prédio (do tamanho do presépio, no mesmo lugar). */
export function renderArraialScene(): BufSprite {
  const { w, h, ax, ay } = NATIVITY_DIMS;
  const b = new PixelBuf(w, h);
  const g = h - 6;
  b.ellipse(w / 2, g, w / 2 - 2, 4, '#b98a55');
  b.ellipse(w / 2, g - 1, w / 2 - 5, 3, '#cfa269');
  bunting(b, 15, 10, 88, 26, 5);
  mast(b, 14, g, 7);
  stall(b, 72, g - 1, 32, 45);
  bonfire(b, 54, g + 1, 2);
  // o casal da quadrilha
  figure(b, 28, g + 1, { robe: '#3d8fd1', shade: '#2b6ea6', hair: '#3a2620', body: 13 });
  b.rect(24, g - 5, 8, 6, '#4a4f7a');
  b.vline(28, g - 4, g, '#343858');
  for (const x of [25, 29]) b.rect(x, g - 11, 1, 4, '#f7c948');
  strawHat(b, 28, g - 18);
  figure(b, 37, g + 1, { robe: '#e5484d', shade: '#b23239', skin: '#a8704a', hair: '#2a1c18', body: 13 });
  for (let i = 0; i < 3; i++) b.hline(33 - i, 40 + i, g - 4 + i * 2, i % 2 ? '#fff6e0' : '#f7c948');
  for (const x of [33, 40]) b.rect(x, g - 15, 1, 4, '#2a1c18');
  b.set(33, g - 11, '#f7c948');
  b.set(40, g - 11, '#f7c948');
  b.outline();
  return { buf: b, ax, ay };
}

export type SaoJoaoProp = 'mast' | 'bonfire' | 'stall' | 'corn' | 'manjerico' | 'balloon';

/** As peças pequenas, na folha de 40×64 dos outros enfeites (base em y = 60). */
export function drawSaoJoaoProp(b: PixelBuf, kind: SaoJoaoProp): void {
  if (kind === 'balloon') {
    // balão de papel, só de enfeite (pendurado)
    const rows = [3, 6, 8, 9, 9, 8, 7, 5, 3];
    rows.forEach((r, i) => {
      for (let x = -r; x <= r; x++) b.set(20 + x, 41 + i * 1 + Math.floor(i / 2), FLAG_COLORS[(Math.floor((x + 10) / 4) + 1) % 4]!);
      if (i % 2 === 1) for (let x = -r; x <= r; x++) b.set(20 + x, 41 + i + Math.floor(i / 2) + 1, FLAG_COLORS[(Math.floor((x + 10) / 4) + 1) % 4]!);
    });
    b.rect(18, 54, 5, 2, '#f3ead6');
    b.rect(19, 56, 3, 2, '#ffb648');
    return;
  }
  b.shadow(20, 60, kind === 'corn' || kind === 'manjerico' ? 9 : 14, 2, '#252c39', 0.22);
  if (kind === 'mast') mast(b, 20, 60, 13);
  else if (kind === 'bonfire') bonfire(b, 20, 60, 2);
  else if (kind === 'stall') stall(b, 6, 60, 28, 40);
  else if (kind === 'corn') {
    // cesto de palha com espigas
    for (const [x, y] of [[13, 53], [18, 51], [23, 53]] as const) corn(b, x, y);
    b.rect(11, 52, 18, 8, STRAW[1]);
    b.rect(10, 51, 20, 2, STRAW[2]);
    for (let y = 54; y < 60; y += 2) for (let x = 11 + (y % 4 ? 0 : 2); x < 29; x += 4) b.rect(x, y, 2, 1, STRAW[0]);
  } else {
    // manjerico dos santos populares: a bola verde, o cravo de papel e a bandeirinha
    b.rect(14, 52, 12, 8, '#c9713f');
    b.rect(13, 51, 14, 2, '#dc8a57');
    b.ellipse(20, 45, 8, 6, '#2f7d4a');
    b.ellipse(19, 44, 6, 4, '#4caf6d');
    for (const [x, y] of [[15, 43], [19, 41], [23, 46], [17, 47], [22, 43]] as const) b.set(x, y, '#8fd68f');
    b.rect(23, 38, 4, 4, '#e5484d');
    b.set(24, 39, '#ff8f8f');
    b.vline(15, 33, 41, '#a5744a');
    flag(b, 16, 33, '#f7c948');
  }
}

/** Chapéu de palha ou de vaqueiro nordestino (couro); `x`, `y` = canto da cabeça (14 px de largura). */
export function drawJuninoHat(b: PixelBuf, kind: 'straw_hat' | 'vaqueiro', x: number, y: number): void {
  if (kind === 'straw_hat') {
    b.rect(x + 3, y - 1, 8, 5, STRAW[0]);
    b.hline(x + 4, x + 9, y - 2, STRAW[2]);
    b.rect(x + 3, y + 3, 8, 1, '#d9434a');
    b.rect(x - 2, y + 4, 18, 2, STRAW[1]);
    b.hline(x - 1, x + 14, y + 4, STRAW[0]);
    for (const dx of [-3, 16]) b.set(x + dx, y + 5, STRAW[2]);
  } else {
    // copa redonda de couro, aba curta e as costuras claras
    b.hline(x + 4, x + 9, y - 2, '#b87a45');
    b.rect(x + 2, y - 1, 10, 5, '#9a5f33');
    b.vline(x + 11, y, y + 3, '#74431f');
    b.hline(x + 3, x + 10, y + 3, '#74431f');
    for (const dx of [3, 5, 8, 10]) b.set(x + dx, y + 1, '#f2dcae');
    b.set(x + 6, y, '#f2dcae');
    b.set(x + 7, y, '#f2dcae');
    b.rect(x - 1, y + 4, 16, 2, '#9a5f33');
    b.hline(x - 1, x + 14, y + 5, '#74431f');
    for (let dx = 0; dx < 14; dx += 2) b.set(x + dx, y + 4, '#f2dcae');
  }
}
