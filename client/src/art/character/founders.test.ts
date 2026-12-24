import { describe, expect, it } from 'vitest';
import { dressFounder, founderByName } from '../../../../shared/founders';
import { appearanceFromSeed } from './appearance';
import { renderCharacter } from './render';

function topRow(buf: { h: number; w: number; data: Uint8ClampedArray }): number {
  for (let y = 0; y < buf.h; y++) {
    for (let x = 0; x < buf.w; x++) if (buf.data[(y * buf.w + x) * 4 + 3] > 10) return y;
  }
  return buf.h;
}

function goldCount(buf: { h: number; w: number; data: Uint8ClampedArray }): number {
  let n = 0;
  for (let i = 0; i < buf.data.length; i += 4) {
    const [r, g, b, a] = [buf.data[i], buf.data[i + 1], buf.data[i + 2], buf.data[i + 3]];
    if (a > 200 && r > 180 && g > 120 && b < 80) n++;
  }
  return n;
}

describe('fundadores da ZNTECH', () => {
  const draw = (name: string) => {
    const appearance = dressFounder(name, appearanceFromSeed(3, { look: 'm' }));
    return renderCharacter({ appearance, dir: 'down', pose: 'stand', frame: 0 }).buf;
  };

  it('veste a camisa com o Z e o biotipo de cada fundador', () => {
    const emerson = draw('Emerson');
    const kasem = draw('Kasem');
    const marcelo = draw('Marcelo');
    expect(goldCount(emerson)).toBeGreaterThan(4);
    expect(goldCount(kasem)).toBeGreaterThan(4);
    expect(topRow(kasem)).toBeGreaterThan(topRow(emerson));
    expect(topRow(marcelo)).toBe(topRow(emerson));
    expect(founderByName('Victor')?.parts.hairStyle).toBe('buzz');
    expect(founderByName('Marcus')?.parts).toMatchObject({ hair: '#8f929b', hairStyle: 'short' });
    expect(founderByName('Kasem')?.beard).toBe('#c0392b');
    const joao = draw('João');
    expect(founderByName('João')?.parts).toMatchObject({ hairStyle: 'side_part', top: '#7ed4d0' });
    expect(founderByName('João')?.braces).toBe(true);
    expect(founderByName('João')?.badge).toBeUndefined();
    let silver = 0;
    for (let i = 0; i < joao.data.length; i += 4) {
      const [r, g, b, a] = [joao.data[i], joao.data[i + 1], joao.data[i + 2], joao.data[i + 3]];
      if (a > 200 && r > 200 && g > 200 && b > 210) silver++;
    }
    expect(silver).toBeGreaterThan(2);
  });

  it('não troca quem já foi escolhido no editor', () => {
    const base = appearanceFromSeed(3, { look: 'f' });
    expect(dressFounder('Emerson', base, true)).toBe(base);
  });
});
