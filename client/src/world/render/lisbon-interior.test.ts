import { afterEach, describe, expect, it } from 'vitest';
import { setCoreLayout } from '../constants';
import { layoutBreakRoom, layoutCafe, layoutLounge, layoutReception, layoutRestroom } from '../layout/core';
import { layoutCorridor } from '../layout/corridor';
import type { AreaLayout } from '../layout/types';
import { areaLook } from './lisbon-interior';
import { seasonalRugColor, seasonalWallStyle } from './seasonal';

const areas = (): AreaLayout[] => [layoutReception(), layoutRestroom(), layoutCafe(), layoutLounge(), layoutBreakRoom(), layoutCorridor(4)];
/** Só o que não é cor. */
const geometry = (a: Pick<AreaLayout, 'walls' | 'rugs'> & { furniture: AreaLayout['furniture'] }) => ({
  walls: a.walls.map((w) => ({ ...w, style: w.style.exterior })),
  rugs: a.rugs.map((r) => ({ ...r, color: '' })),
  furniture: a.furniture.map(({ id, kind, tx, ty, dx, dy, order }) => ({ id, kind, tx, ty, dx, dy, order })),
});

describe('interior de Lisboa', () => {
  afterEach(() => setCoreLayout('full'));

  it('no ambiente original devolve o próprio layout (o desenho é o de sempre)', () => {
    for (const a of areas()) expect(areaLook('default', a)).toBe(a);
  });

  it('muda só cores, e nunca o layout em cache (que também serve à Visita)', () => {
    for (const a of areas()) {
      const before = structuredClone(a);
      const look = areaLook('lisbon', a);
      expect(a).toEqual(before);
      expect(geometry(look)).toEqual(geometry(a));
      expect(look.rugs).not.toEqual(a.rugs);
    }
  });

  it('copa e banheiros com azulejo; o vidro do lounge continua vidro', () => {
    const patterns = (a: AreaLayout) => areaLook('lisbon', a).walls.filter((w) => w.kind === 'face').map((w) => w.style.pattern);
    expect(new Set(patterns(layoutRestroom()))).toEqual(new Set(['azulejo']));
    expect(new Set(patterns(layoutCafe()))).toEqual(new Set(['azulejo']));
    expect(patterns(layoutLounge())).toEqual(['painted_panel', 'glass']);
    // compacto: a copa fica dentro do lounge
    expect(patterns(layoutBreakRoom())).toEqual(['azulejo', 'painted_panel']);
  });

  it('o tema sazonal vale por cima', () => {
    const look = areaLook('lisbon', layoutReception());
    expect(seasonalRugColor('christmas', look.rugs[0].color)).toBe(seasonalRugColor('christmas', '#000000'));
    const wall = look.walls[0].style;
    expect(seasonalWallStyle('christmas', wall)).toMatchObject({ pattern: wall.pattern, trim: '#4e7756' });
    expect(seasonalWallStyle('none', wall)).toBe(wall);
  });
});
