// Ambiente Lisboa na arte: paletas das salas e móveis de cor nova, sem mudar um pixel do ambiente original.
import { describe, expect, it } from 'vitest';
import { FURNITURE, type FurnitureKind, type FurnitureSkin, type RoomTheme, type WallPattern } from './api';
import { luminance, parseColor } from './core/color';
import { renderFurniture } from './furniture/index';
import { southWallTile, wallFaceTile } from './surfaces/walls';
import { THEME_COUNT, roomTheme } from './theme';

/** Resumo FNV-1a de várias imagens. */
function digest(images: Uint8ClampedArray[]): string {
  let h = 0x811c9dc5;
  for (const d of images) for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193);
  return (h >>> 0).toString(16);
}

const lisbon = Array.from({ length: THEME_COUNT }, (_, i) => roomTheme(i, 'lisbon'));

function distance(a: string, b: string): number {
  const x = parseColor(a);
  const y = parseColor(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/** Razão de contraste da WCAG. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = parseColor(c).slice(0, 3).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('paletas de Lisboa', () => {
  it('são tantas quanto as originais, e a semente dá a volta igual', () => {
    expect(new Set(lisbon.map((t) => t.carpet)).size).toBe(THEME_COUNT);
    expect(roomTheme(THEME_COUNT, 'lisbon')).toEqual(lisbon[0]);
    expect(roomTheme(-1, 'lisbon')).toEqual(lisbon[THEME_COUNT - 1]);
  });

  it('salas vizinhas (a seguinte e a de duas casas adiante) diferem no tapete e no acento', () => {
    for (let i = 0; i < THEME_COUNT; i++) {
      for (const d of [1, 2]) {
        const a = lisbon[i];
        const b = lisbon[(i + d) % THEME_COUNT];
        expect(distance(a.carpet, b.carpet), `tapete ${i}/${i + d}`).toBeGreaterThan(20);
        expect(distance(a.accent, b.accent), `acento ${i}/${i + d}`).toBeGreaterThan(60);
      }
    }
  });

  it('acentos: distintos entre si e legíveis na barra lateral escura', () => {
    lisbon.forEach((a, i) => {
      expect(contrast(a.accent, '#12151d'), `acento ${i}`).toBeGreaterThan(4.5);
      for (const b of lisbon.slice(i + 1)) expect(distance(a.accent, b.accent), `${a.accent}/${b.accent}`).toBeGreaterThan(45);
    });
  });

  it('tapetes e paredes claros, como no original', () => {
    for (const t of lisbon) {
      expect(luminance(t.carpet)).toBeGreaterThan(0.7);
      expect(luminance(t.wall.base)).toBeGreaterThan(0.88);
    }
  });

  it('mesas e cadeiras usam variantes do catálogo', () => {
    for (const t of lisbon) {
      expect(FURNITURE.desk.variants).toContain(t.deskVariant);
      expect(FURNITURE.office_chair.variants).toContain(t.chairVariant);
    }
  });
});

describe('móveis nas cores da marca', () => {
  it('a cor muda o desenho, sem mudar tamanho nem âncora', () => {
    const kinds: [FurnitureKind, string?][] = [['sofa', 'up'], ['sofa', 'down'], ['armchair', 'left'], ['armchair', 'up'], ['cafe_chair', 'up'], ['cafe_chair', 'left'], ['counter', 'drawers'], ['counter_sink'], ['coffee_machine'], ['microwave'], ['reception_desk']];
    for (const [kind, variant] of kinds) {
      const original = renderFurniture(kind, variant);
      const seen = new Set([digest([original.base.buf.data])]);
      for (const skin of ['navy', 'orange'] satisfies FurnitureSkin[]) {
        const f = renderFurniture(kind, variant, 0, 0, skin);
        expect([f.base.buf.w, f.base.buf.h, f.base.ax, f.base.ay], kind).toEqual([original.base.buf.w, original.base.buf.h, original.base.ax, original.base.ay]);
        expect(!!f.front).toBe(!!original.front);
        seen.add(digest([f.base.buf.data]));
      }
      expect(seen.size, kind).toBe(3);
    }
  });

  it('azulejo: branco com desenho azul, e a peça emenda na seguinte', () => {
    const tile = wallFaceTile({ base: '#f4f7fa', trim: '#2f62a8', pattern: 'azulejo' }, 0, 0);
    let blue = 0;
    for (let y = 13; y < 29; y++) {
      for (let x = 0; x < 16; x++) {
        const at = (px: number) => [...tile.data.slice((y * 16 + px) * 4, (y * 16 + px) * 4 + 3)];
        expect(at(x)).toEqual(at(15 - x));
        if (at(x).join() === '47,98,168') blue++;
      }
    }
    expect(blue).toBeGreaterThan(30);
    expect(blue).toBeLessThan(160);
  });
});

describe('o ambiente original não muda', () => {
  it('roomTheme sem ambiente é o original', () => {
    for (let i = 0; i < THEME_COUNT; i++) expect(roomTheme(i, 'default')).toEqual(roomTheme(i));
    // resumo das dez paletas de antes do ambiente Lisboa
    const flat = (t: RoomTheme) => [t.carpet, t.carpet2, t.wall.base, t.wall.trim, t.wall.pattern, t.accent, t.deskVariant, t.chairVariant].join();
    expect(Array.from({ length: THEME_COUNT }, (_, i) => flat(roomTheme(i)))).toEqual([
      '#c9d1dc,#bdc6d3,#eef1f4,#9fb0c4,plain,#3f7fd8,white,blue',
      '#dbcfba,#d0c2ab,#f6f0e5,#b99f7a,stripes,#ec8a3c,wood,black',
      '#c4cfbb,#b8c5af,#f1f3ea,#93a487,wood_panel,#4cae6a,wood,green',
      '#cdc8de,#c2bbd5,#f3f1f8,#a59cc4,plain,#8d66cf,white,gray',
      '#e4cdbe,#dbc1b0,#f8f1eb,#c99a83,plain,#e2604f,wood,red',
      '#bfd9d2,#b2cfc7,#eef6f4,#7fb3a6,stripes,#36b0b0,white,green',
      '#aab1bd,#9fa7b4,#e8eaee,#6d7583,brick,#f2c14e,dark,black',
      '#e0cad2,#d6bdc6,#f9f2f4,#c08ea0,stripes,#e47aa8,white,black',
      '#c0d2e7,#b3c7e0,#eef4fa,#8aa6c8,wood_panel,#5b8fe0,wood,blue',
      '#d1c5b8,#c5b8aa,#f4efe8,#8a6a52,wood_panel,#c9713f,dark,gray',
    ]);
  });

  // Resumos tirados antes do ambiente Lisboa, com as variantes daquela época.
  const FURNITURE_BEFORE: Partial<Record<FurnitureKind, [string, (string | undefined)[]]>> = {
    desk: ['30a4f7df', ['wood', 'white', 'dark']],
    desk_back: ['c451985e', ['wood', 'white', 'dark']],
    office_chair: ['5e2dcd25', ['black', 'blue', 'red', 'green', 'gray']],
    office_chair_front: ['90d3383d', ['black', 'blue', 'red', 'green', 'gray']],
    sofa: ['c63c860d', ['down', 'up']],
    armchair: ['c692dd11', ['up', 'down', 'left', 'right']],
    cafe_chair: ['7f0bb22d', ['up', 'down', 'left', 'right']],
    beanbag: ['91050cad', ['red', 'blue', 'yellow', 'green']],
    counter: ['8ab76cd1', ['plain', 'drawers']],
    counter_sink: ['50914d41', [undefined]],
    coffee_machine: ['6a6a5d0d', [undefined]],
    microwave: ['86e5ddbd', [undefined]],
    reception_desk: ['e91c587d', [undefined]],
  };
  it('móveis que ganharam cores: as variantes antigas ficam idênticas', () => {
    for (const [kind, [hash, variants]] of Object.entries(FURNITURE_BEFORE) as [FurnitureKind, [string, (string | undefined)[]]][]) {
      const images: Uint8ClampedArray[] = [];
      for (const v of variants) {
        for (let st = 0; st < (FURNITURE[kind].states ?? 1); st++) {
          for (let seed = 0; seed < 6; seed++) {
            const f = renderFurniture(kind, v, st, seed);
            images.push(f.base.buf.data);
            if (f.front) images.push(f.front.buf.data);
          }
        }
      }
      expect(digest(images), kind).toBe(hash);
    }
  });

  it('padrões de parede antigos ficam idênticos', () => {
    const before: Partial<Record<WallPattern, string>> = { plain: '9bbe6b6d', stripes: '11f2b05', tiles: '55f2b405', wood_panel: '3b56205', brick: '30cda905', glass: 'c8776ca5', marble: '5edf042d' };
    for (const [pattern, hash] of Object.entries(before) as [WallPattern, string][]) {
      const images: Uint8ClampedArray[] = [];
      for (const exterior of [false, true]) {
        for (let v = 0; v < 4; v++) {
          for (let c = 0; c < 4; c++) {
            const style = { base: '#e9e5dc', trim: '#a88e6c', pattern, exterior };
            images.push(wallFaceTile(style, v, c).data, southWallTile(style, c).data);
          }
        }
      }
      expect(digest(images), pattern).toBe(hash);
    }
  });
});
