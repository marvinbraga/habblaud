// A paleta da sala segue o ambiente desta página; na Visita (prédio de outra pessoa) é sempre a original.
import { afterEach, describe, expect, it } from 'vitest';
import type { OfficeSnapshot } from '../../../../shared/types';
import type { ArtModule } from '../../art/api';
import { roomTheme } from '../../art/theme';
import { DEFAULT_WORLD_OPTIONS } from '../api';
import { setAmbience } from '../constants';
import { Sim } from './sim';

const art = { roomTheme } as unknown as ArtModule;
const T0 = 1_700_000_000_000;

function themeOf(visit: boolean) {
  const snap: OfficeSnapshot = {
    rev: 1,
    serverTime: T0,
    rooms: [{ id: '/a', name: 'a', path: '/a', slot: 0, seed: 3, createdAt: T0 }],
    agents: [],
    accounts: [],
    meta: { demo: true, sources: [], startedAt: T0, version: 't' },
  };
  const sim = new Sim(art, () => DEFAULT_WORLD_OPTIONS, null, { visit });
  sim.applySnapshot(snap, T0);
  return sim.rooms.get('/a')!.theme;
}

describe('ambiente das salas', () => {
  afterEach(() => setAmbience('default'));

  it('padrão: a paleta original', () => {
    expect(themeOf(false)).toEqual(roomTheme(3));
  });

  it('Lisboa: a paleta de Lisboa no meu escritório e a original na Visita', () => {
    setAmbience('lisbon');
    expect(themeOf(false)).toEqual(roomTheme(3, 'lisbon'));
    expect(themeOf(true)).toEqual(roomTheme(3));
    expect(roomTheme(3, 'lisbon')).not.toEqual(roomTheme(3));
  });
});
