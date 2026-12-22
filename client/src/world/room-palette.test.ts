import { afterEach, describe, expect, it } from 'vitest';
import { THEME_COUNT } from '../art/theme';
import { paletteSeed, releasePalette } from './room-palette';

const ids = Array.from({ length: THEME_COUNT + 1 }, (_, i) => `r${i}`);
afterEach(() => ids.forEach(releasePalette));

describe('paleta das salas em Lisboa', () => {
  it('no ambiente padrão é a seed do projeto', () => {
    expect(paletteSeed('r0', 1234, 'default')).toBe(1234);
  });

  it('salas abertas não repetem a paleta enquanto há uma livre, e cada uma mantém a sua', () => {
    const got = ids.slice(0, THEME_COUNT).map((id) => paletteSeed(id, 7, 'lisbon'));
    expect(got[0]).toBe(7);
    expect(new Set(got).size).toBe(THEME_COUNT);
    expect(paletteSeed('r3', 7, 'lisbon')).toBe(got[3]);
    // todas ocupadas: repete a preferida
    expect(paletteSeed(ids[THEME_COUNT]!, 4, 'lisbon')).toBe(4);
  });

  it('a paleta de quem saiu volta a ficar livre', () => {
    paletteSeed('r0', 2, 'lisbon');
    releasePalette('r0');
    expect(paletteSeed('r1', 2, 'lisbon')).toBe(2);
  });
});
