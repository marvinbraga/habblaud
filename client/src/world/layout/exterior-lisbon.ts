// Área externa do ambiente Lisboa (puro, sem DOM): casario, largos com jacarandás e oliveiras e, ao sul da rua, a
// margem do Tejo com a ponte. Limites, rua, faixas, calçadas, caminho da entrada e o que fica junto dele vêm do
// layout original: só muda o que está em volta. O desenho fica em render/lisbon-exterior.ts e render/lisbon-props.ts.
import { mulberry32 } from '../../../../shared/hash';
import { BUILDING_H, COL_W, TILE } from '../constants';
import { layoutExterior, type ExteriorLayout, type SlotShell } from './exterior';
import type { ExteriorProp } from './types';

export interface PxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Margem do rio (y em px): calçadão, guarda-corpo, muro do cais e água até o fim da área desenhada. */
export interface RiverGeometry {
  quayY: number;
  railY: number;
  wallY: number;
  waterY: number;
  bottomY: number;
}

/** Ponte pênsil vista de lado (px). Fora das ancoragens, o tabuleiro segue sobre pilares até a borda. */
export interface BridgeGeometry {
  x0: number;
  x1: number;
  towers: [number, number];
  anchors: [number, number];
  topY: number;
  deckY: number;
  baseY: number;
}

export interface Boat {
  /** Posição inicial, linha d'água e velocidade (px/s, com sinal). */
  x: number;
  y: number;
  speed: number;
  /** Cor da vela (índice). */
  sail: number;
  /** Ao sul da ponte: passa na frente dela. */
  front: boolean;
}

export interface LisbonExterior extends ExteriorLayout {
  gardens: PxRect[];
  river: RiverGeometry;
  bridge: BridgeGeometry;
  boats: Boat[];
}

export type HouseFacade = 'plaster' | 'azulejo';

export interface HouseSpec {
  w: number;
  h: number;
  storeys: number;
  roofH: number;
  /** Índice da cor da fachada (reboco) ou do padrão (azulejo). */
  color: number;
  facade: HouseFacade;
  /** Semente dos detalhes: portas, varandas, roupa no varal. */
  seed: number;
}

export const STOREY_H = 21;
/** Fachadas diferentes: cada uma vira um sprite em cache. */
export const HOUSE_VARIANTS = 32;

export function houseSpec(seed: number): HouseSpec {
  const v = seed % HOUSE_VARIANTS;
  const rng = mulberry32(0x115b0a + v * 977);
  const storeys = v % 4 === 0 ? 1 : v % 4 === 1 ? 3 : 2;
  const w = [40, 52, 64, 52][Math.floor(rng() * 4)];
  const roofH = 13 + Math.floor(rng() * 4);
  return { w, h: storeys * STOREY_H + roofH + 4, storeys, roofH, color: v % 7, facade: v % 5 === 2 ? 'azulejo' : 'plaster', seed: 0x51 + v * 131 };
}

/** Sprite (px) dos outros elementos de Lisboa: tamanho e âncora no pé. */
export const LISBON_DIMS = {
  jacaranda: { w: 46, h: 54, ax: 23, ay: 50 },
  olive: { w: 38, h: 40, ax: 19, ay: 37 },
  kiosk: { w: 40, h: 50, ax: 20, ay: 47 },
} as const;

/** Retângulo do sprite no mundo (null para os tipos do layout original). */
export function lisbonPropRect(p: ExteriorProp): PxRect | null {
  if (p.kind === 'house') {
    const s = houseSpec(p.seed);
    return { x: p.x - s.w / 2, y: p.y - s.h, w: s.w, h: s.h + 2 };
  }
  if (p.kind !== 'jacaranda' && p.kind !== 'olive' && p.kind !== 'kiosk') return null;
  const d = LISBON_DIMS[p.kind];
  return { x: p.x - d.ax, y: p.y - d.ay, w: d.w, h: d.h };
}

/** Do layout original ficam a cerca viva e as flores da fachada, os postes, o banco e o totem. */
const KEEP: ReadonlySet<ExteriorProp['kind']> = new Set(['hedge', 'flowers', 'lamp', 'bench', 'totem']);

export function riverGeometry(): RiverGeometry {
  const quayY = (BUILDING_H + 11) * TILE;
  return { quayY, railY: quayY + 25, wallY: quayY + 28, waterY: quayY + 42, bottomY: (BUILDING_H + 24) * TILE };
}

export function bridgeGeometry(cols: number): BridgeGeometry {
  const { bounds } = layoutExterior(cols);
  const x0 = bounds.x * TILE;
  const x1 = x0 + bounds.w * TILE;
  const cx = (x0 + x1) / 2;
  // vão central perto da metade da cena, com torres sempre na proporção da altura
  const half = Math.round(Math.max(240, Math.min(430, (x1 - x0) * 0.25)) / 8) * 8;
  const side = Math.round((half * 0.8) / 8) * 8;
  const { quayY } = riverGeometry();
  return { x0, x1, towers: [cx - half, cx + half], anchors: [cx - half - side, cx + half + side], topY: quayY + 34, deckY: quayY + 116, baseY: quayY + 164 };
}

export function layoutLisbonExterior(cols: number): LisbonExterior {
  const base = layoutExterior(cols);
  const W = cols * COL_W * TILE;
  const bx0 = base.bounds.x * TILE;
  const bx1 = bx0 + base.bounds.w * TILE;
  const rng = mulberry32(0x11b0a + cols);
  const props: ExteriorProp[] = base.props.filter((p) => KEEP.has(p.kind));
  const lights: NonNullable<ExteriorLayout['lights']> = [];
  const gardens: PxRect[] = [];
  const seed = () => Math.floor(rng() * 1e9);
  const tree = (x: number, y: number, olive = rng() < 0.4) => props.push({ kind: olive ? 'olive' : 'jacaranda', x: Math.round(x), y: Math.round(y), seed: seed() });

  /** Fileira de casas geminadas de x0 a x1 (px), pé em `y`, com vãos arborizados. */
  const row = (x0: number, x1: number, y: number, maxH: number, trees: number) => {
    let x = x0;
    let last = -1;
    let run = 0;
    while (x < x1 - 20) {
      if (run >= 2 && rng() < trees && x + 46 <= x1) {
        tree(x + 23, y + 4 + Math.floor(rng() * 5));
        x += 46;
        run = 0;
        continue;
      }
      const left = x1 - x;
      const fits: number[] = [];
      for (let v = 0; v < HOUSE_VARIANTS; v++) {
        const s = houseSpec(v);
        if (s.w <= left && s.h <= maxH && (last < 0 || (v !== last && s.color !== houseSpec(last).color))) fits.push(v);
      }
      if (!fits.length) {
        if (left >= 38) tree(x + left / 2, y + 4, true);
        return;
      }
      const v = fits[Math.floor(rng() * fits.length)];
      const s = houseSpec(v);
      props.push({ kind: 'house', x: x + s.w / 2, y, seed: v });
      lights.push({ x: x + s.w / 2, y: y + 2, w: s.w + 26, h: 34, a: 0.45 });
      x += s.w;
      last = v;
      run++;
    }
  };

  // colina ao norte: três ruas em degraus, a de trás mais baixa para caber na área desenhada
  row(bx0, bx1, -190, 62, 0.12);
  row(bx0 + 14, bx1 - 10, -116, 72, 0.16);
  row(bx0 + 4, bx1 - 4, -40, 84, 0.3);
  for (let x = 40; x < W - 20; x += 72 + Math.floor(rng() * 60)) props.push({ kind: 'bush', x, y: -5, seed: seed() });

  // laterais: duas ruas em cima, um largo na altura do corredor e duas ruas embaixo
  for (const side of [-1, 1] as const) {
    const near = (gap: number): [number, number] => (side < 0 ? [bx0 + 4, -gap] : [W + gap, bx1 - 4]);
    row(...near(34), 42, 80, 0.2);
    row(...near(34), 122, 82, 0.2);
    row(...near(82), 384, 82, 0.2);
    row(...near(82), 460, 74, 0.2);
    const cx = side < 0 ? -204 : W + 170;
    for (const dx of [-76, 0, 76]) {
      if (dx === 0 && side < 0) continue;
      gardens.push({ x: cx + dx - 34, y: 186, w: 68, h: 62 });
      tree(cx + dx - 12, 226, dx > 0);
      tree(cx + dx + 14, 243, dx <= 0);
      props.push({ kind: 'bush', x: cx + dx - 20, y: 244, seed: seed() });
    }
    if (side < 0) {
      props.push({ kind: 'kiosk', x: cx, y: 236, seed: 3 });
      lights.push({ x: cx, y: 228, w: 90, h: 60, a: 0.9 });
    }
  }
  // faixa verde sob a cerca viva da fachada sul
  gardens.push({ x: 0, y: BUILDING_H * TILE, w: W, h: 2 * TILE });

  const river = riverGeometry();
  for (let x = bx0 + 5 * TILE; x < bx1 - 4 * TILE; x += 10 * TILE) props.push({ kind: 'lamp', x, y: river.quayY + 16, seed: x });

  const bridge = bridgeGeometry(cols);
  for (const x of bridge.towers) lights.push({ x, y: bridge.deckY - 12, w: 80, h: 160, a: 0.5 });
  for (let x = bridge.anchors[0]; x <= bridge.anchors[1]; x += 32) lights.push({ x, y: bridge.deckY + 4, w: 64, h: 18, a: 0.45 });

  const boats: Boat[] = [];
  const n = 4 + Math.floor((bx1 - bx0) / 700);
  for (let i = 0; i < n; i++) {
    const front = i % 3 !== 1;
    boats.push({
      x: bx0 + ((i + 0.3 + rng() * 0.4) / n) * (bx1 - bx0),
      y: front ? bridge.baseY + 12 + Math.floor(rng() * 24) : bridge.deckY - 12 - Math.floor(rng() * 14),
      speed: (rng() < 0.5 ? -1 : 1) * (2 + rng() * 2.5),
      sail: i % 4,
      front,
    });
  }
  boats.sort((a, b) => a.y - b.y);
  return { ...base, props, lights, fireflies: false, gardens, river, bridge, boats };
}

/** Pátio de um slot vazio: o mesmo desenho, num quintal verde e com as árvores de Lisboa. */
export function lisbonShell(sh: SlotShell): SlotShell {
  const north = sh.rect.y === 0;
  const y = north ? 0 : (sh.rect.y + 1) * TILE;
  const h = (sh.rect.h - (north ? 2 : 1)) * TILE;
  return {
    ...sh,
    floors: [{ kind: 'grass', x: sh.rect.x * TILE, y, w: sh.rect.w * TILE, h, seed: sh.slot }, ...sh.floors],
    props: sh.props.map((p) => (p.kind === 'tree' ? { ...p, kind: 'jacaranda' } : p.kind === 'pine' ? { ...p, kind: 'olive' } : p)),
  };
}
