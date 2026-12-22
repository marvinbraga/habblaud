import { describe, expect, it } from 'vitest';
import { BUILDING_H, COL_W, CORRIDOR_Y, TILE } from '../constants';
import { layerProps } from '../render/furn-layer';
import { entrancePath } from '../sim/street';
import { layoutExterior, slotShell, streetGeometry } from './exterior';
import { bridgeGeometry, houseSpec, HOUSE_VARIANTS, layoutLisbonExterior, lisbonPropRect, lisbonShell, type PxRect } from './exterior-lisbon';

const COLS = [2, 3, 4, 5, 6, 8, 12];
const hits = (a: PxRect, b: PxRect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

describe.each(COLS)('área externa de Lisboa com %i colunas', (cols) => {
  const def = layoutExterior(cols);
  const lx = layoutLisbonExterior(cols);
  const bounds = { x: def.bounds.x * TILE, y: def.bounds.y * TILE, w: def.bounds.w * TILE, h: def.bounds.h * TILE };
  const own = lx.props.flatMap((p) => {
    const r = lisbonPropRect(p);
    return r ? [{ p, r }] : [];
  });

  it('mantém limites, rua, faixas e pisos do ambiente original', () => {
    expect(lx.bounds).toEqual(def.bounds);
    expect(lx.lanes).toEqual(def.lanes);
    expect(lx.lanes).toEqual(streetGeometry(cols).lanes);
    expect([lx.streetY, lx.streetH]).toEqual([def.streetY, def.streetH]);
    expect(lx.floors).toEqual(def.floors);
  });

  it('mantém o banco, o totem, os postes e a cerca viva com as passagens do jardim', () => {
    for (const kind of ['bench', 'totem', 'hedge', 'flowers'] as const) {
      expect(lx.props.filter((p) => p.kind === kind)).toEqual(def.props.filter((p) => p.kind === kind));
    }
    for (const lamp of def.props.filter((p) => p.kind === 'lamp')) expect(lx.props).toContainEqual(lamp);
    const gates = def.props.filter((p) => p.whenRoom !== undefined);
    expect(lx.props.filter((p) => p.whenRoom !== undefined)).toEqual(gates);
  });

  it('nada de Lisboa invade o prédio, a rua, as calçadas ou o caminho da entrada', () => {
    const w = cols * COL_W * TILE;
    const keepOut: Record<string, PxRect> = {
      prédio: { x: 0, y: 0, w, h: BUILDING_H * TILE },
      'calçadas e rua': { x: bounds.x, y: (BUILDING_H + 2) * TILE, w: bounds.w, h: 9 * TILE },
      entrada: { x: -3 * TILE, y: CORRIDOR_Y * TILE, w: 3 * TILE, h: (BUILDING_H + 2 - CORRIDOR_Y) * TILE },
    };
    expect(own.length).toBeGreaterThan(40);
    for (const { p, r } of own) {
      for (const [name, k] of Object.entries(keepOut)) expect(hits(r, k), `${p.kind} em ${p.x},${p.y} sobre ${name}`).toBe(false);
      expect(r.x >= bounds.x && r.x + r.w <= bounds.x + bounds.w && r.y >= bounds.y, `${p.kind} em ${p.x},${p.y} fora da área`).toBe(true);
    }
    for (const p of lx.props.filter((q) => q.kind === 'bush')) {
      for (const k of Object.values(keepOut)) expect(hits({ x: p.x - 11, y: p.y - 14, w: 22, h: 16 }, k)).toBe(false);
    }
    for (const pt of entrancePath(-24, streetGeometry(cols))) expect(own.some(({ r }) => hits(r, { x: pt.x - 7, y: pt.y - 28, w: 14, h: 30 }))).toBe(false);
  });

  it('casas e árvores vão todas para a camada pronta (não cruzam poste, banco nem totem)', () => {
    const layered = layerProps(lx.props, (p) => lisbonPropRect(p) ?? { x: p.x - 13, y: p.y - 34, w: 26, h: 36 });
    for (const { p } of own) expect(layered.has(p), `${p.kind} em ${p.x},${p.y}`).toBe(true);
  });

  it('casas da mesma rua não se sobrepõem', () => {
    const houses = own.filter(({ p }) => p.kind === 'house');
    for (const a of houses) for (const b of houses) if (a !== b && a.p.y === b.p.y) expect(hits(a.r, b.r)).toBe(false);
  });

  it('o rio fica ao sul da calçada e a ponte cabe nele, com as ancoragens dentro da cena', () => {
    const { river, bridge, boats } = lx;
    expect(river.quayY).toBe((BUILDING_H + 11) * TILE);
    expect(river.quayY < river.railY && river.railY < river.wallY && river.wallY < river.waterY && river.waterY < river.bottomY).toBe(true);
    expect(river.bottomY).toBe(bounds.y + bounds.h);
    expect(bridge).toEqual(bridgeGeometry(cols));
    expect(bridge.topY).toBeGreaterThan(river.railY);
    expect(bridge.topY < bridge.deckY && bridge.deckY < bridge.baseY && bridge.baseY < river.bottomY).toBe(true);
    const xs = [bounds.x, bridge.anchors[0], bridge.towers[0], bridge.towers[1], bridge.anchors[1], bounds.x + bounds.w];
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(boats.length).toBeGreaterThanOrEqual(4);
    for (const b of boats) {
      expect(b.speed).not.toBe(0);
      expect(b.y).toBeLessThan(river.bottomY);
      // casco ao norte do tabuleiro ou ao sul dos pilares
      if (b.front) expect(b.y).toBeGreaterThan(bridge.baseY);
      else expect(b.y).toBeLessThan(bridge.deckY);
    }
  });

  it('é determinística', () => {
    expect(layoutLisbonExterior(cols)).toEqual(lx);
  });
});

describe('casario e pátios', () => {
  it('toda casa tem medidas inteiras e coerentes', () => {
    for (let v = 0; v < HOUSE_VARIANTS; v++) {
      const s = houseSpec(v);
      expect(Number.isInteger(s.w / 2) && Number.isInteger(s.h)).toBe(true);
      expect(s).toEqual(houseSpec(v + HOUSE_VARIANTS));
    }
  });

  it('o pátio de um slot vazio só ganha o gramado e troca as árvores', () => {
    for (const slot of [0, 1, 4, 5]) {
      const a = slotShell(slot, true);
      const b = lisbonShell(a);
      expect(b.walls).toBe(a.walls);
      expect(b.windows).toBe(a.windows);
      expect(b.floors.slice(1)).toEqual(a.floors);
      expect(b.props.map(({ x, y, slot: s }) => [x, y, s])).toEqual(a.props.map(({ x, y, slot: s }) => [x, y, s]));
      expect(b.props.some((p) => p.kind === 'tree' || p.kind === 'pine')).toBe(false);
      expect(b.props.find((p) => p.kind === 'paving')).toEqual(a.props.find((p) => p.kind === 'paving'));
    }
  });
});
