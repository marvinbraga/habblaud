import { describe, expect, it } from 'vitest';
import { NATIVITY_DIMS, renderNativityScene } from '../../art/nativity';
import type { AreaKind, AreaLayout } from './types';
import { nativitySpot, seasonalCostume, seasonalPropKind } from '../render/seasonal';
import { CORRIDOR_Y, TILE } from '../constants';
import { entrancePath } from '../sim/street';
import { layoutExterior, streetGeometry } from './exterior';
import { layoutLisbonExterior, lisbonPropRect } from './exterior-lisbon';
import { nativityRect, withNativity } from './nativity';

const area = (kind: AreaKind) => ({ kind, furniture: [] }) as unknown as AreaLayout;

describe('Natal: o presépio', () => {
  it('a cena grande cabe na folha, com margem', () => {
    const { buf } = renderNativityScene();
    const b = buf.bounds()!;
    expect([buf.w, buf.h]).toEqual([NATIVITY_DIMS.w, NATIVITY_DIMS.h]);
    expect(b.x >= 0 && b.y > 0 && b.x + b.w <= buf.w && b.y + b.h <= buf.h).toBe(true);
  });

  it.each([2, 3, 5, 8])('fica fora do prédio e do caminho da entrada, com o lugar livre (%i colunas)', (cols) => {
    const r = nativityRect();
    expect(r.x + r.w).toBeLessThanOrEqual(0);
    expect(r.y + r.h).toBeLessThanOrEqual(CORRIDOR_Y * TILE);
    for (const p of entrancePath(-24, streetGeometry(cols))) expect(p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y - 30 < r.y + r.h && p.y < CORRIDOR_Y * TILE).toBe(false);
    for (const base of [layoutExterior(cols), layoutLisbonExterior(cols)]) {
      const ext = withNativity(base);
      expect(ext.props.filter((p) => p.kind === 'nativity')).toHaveLength(1);
      expect([ext.bounds, ext.floors, ext.lanes]).toEqual([base.bounds, base.floors, base.lanes]);
      for (const kind of ['totem', 'bench', 'lamp', 'hedge'] as const) expect(ext.props.filter((p) => p.kind === kind)).toEqual(base.props.filter((p) => p.kind === kind));
      for (const p of ext.props) {
        const q = lisbonPropRect(p);
        if (q) expect(q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y, `${p.kind} em ${p.x},${p.y}`).toBe(false);
      }
    }
  });

  it('o presépio da sala fica no vaso com a frente mais livre', () => {
    const f = (id: string, kind: string, tx: number, ty: number) => ({ id, kind, tx, ty, order: 0 });
    const a = { kind: 'room', furniture: [f('a', 'plant_tall', 1, 2), f('b', 'binder_shelf', 1, 4), f('c', 'plant_tall', 9, 2)] } as unknown as AreaLayout;
    expect(nativitySpot(a)?.id).toBe('c');
    expect(nativitySpot({ ...a, furniture: a.furniture.slice(0, 2) })?.id).toBe('a');
    expect(nativitySpot(area('room'))).toBeUndefined();
  });

  it('ninguém usa fantasia, e os enfeites são só do presépio, velas, flores e árvore', () => {
    for (let seed = 0; seed < 12; seed++) {
      expect(seasonalCostume('christmas', seed)).toBeUndefined();
      expect(seasonalPropKind('christmas', 'plant_small', area('room'), seed)).toMatch(/^(candle|poinsettia)$/);
      expect(seasonalPropKind('christmas', 'plant_tall', area('room'), seed)).toBe('nativity');
      expect(seasonalPropKind('christmas', 'plant_tall', area('reception'), seed)).toBe('nativity');
      expect(seasonalPropKind('christmas', 'plant_tall', area('cafe'), seed)).toBe('tree');
    }
  });
});
