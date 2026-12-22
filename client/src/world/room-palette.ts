// Paleta de cada sala no ambiente Lisboa: a seed do projeto dá a preferida e, se outra sala aberta já a usa, vale a
// próxima livre. O mundo, a barra lateral e a gaveta perguntam aqui, para a cor ser a mesma nos três.
import { THEME_COUNT } from '../art/theme';
import type { Ambience } from './constants';

const claimed = new Map<string, number>();

/** Seed a passar para `roomTheme`. No ambiente padrão é a própria seed, como sempre foi. */
export function paletteSeed(roomId: string, seed: number, ambience: Ambience): number {
  if (ambience === 'default') return seed;
  const mine = claimed.get(roomId);
  if (mine !== undefined) return mine;
  const preferred = ((Math.floor(seed) % THEME_COUNT) + THEME_COUNT) % THEME_COUNT;
  const used = new Set(claimed.values());
  let pick = preferred;
  // com mais salas do que paletas, repete a preferida
  for (let i = 0; i < THEME_COUNT; i++) {
    const k = (preferred + i) % THEME_COUNT;
    if (!used.has(k)) {
      pick = k;
      break;
    }
  }
  claimed.set(roomId, pick);
  return pick;
}

/** A sala saiu do prédio: a paleta dela fica livre. */
export function releasePalette(roomId: string): void {
  claimed.delete(roomId);
}
