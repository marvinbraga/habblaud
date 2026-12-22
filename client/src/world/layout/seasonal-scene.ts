// A cena grande do tema, na área externa (o presépio no Natal, o arraial no São João), logo acima do caminho da entrada. Puro: abre o espaço dele
// (tira só o que ficaria por baixo) e não muda caminhos, rua nem colisões.
import { NATIVITY_DIMS } from '../../art/nativity';
import { CORRIDOR_Y, TILE } from '../constants';
import type { ExteriorLayout } from './exterior';
import { lisbonPropRect, type PxRect } from './exterior-lisbon';
import type { ExteriorProp } from './types';

/** Centro da base (px de mundo): encostado no prédio, para aparecer na visão geral. */
export const SCENE_AT = { x: -58, y: CORRIDOR_Y * TILE - 30 } as const;

export function sceneRect(): PxRect {
  const { w, h, ax, ay } = NATIVITY_DIMS;
  return { x: SCENE_AT.x - ax, y: SCENE_AT.y - ay, w, h };
}

/** Árvores e arbustos do ambiente original (as medidas dos sprites, com folga). */
function propRect(p: ExteriorProp): PxRect | null {
  const lisbon = lisbonPropRect(p);
  if (lisbon) return lisbon;
  if (p.kind === 'tree' || p.kind === 'pine') return { x: p.x - 18, y: p.y - 46, w: 36, h: 48 };
  if (p.kind === 'bush' || p.kind === 'rock') return { x: p.x - 11, y: p.y - 14, w: 22, h: 16 };
  return null;
}

export type SceneKind = 'nativity' | 'arraial';

/** Luzes da noite: o estábulo e a estrela; a fogueira, a bandeira do santo e a barraca. */
const LIGHTS: Readonly<Record<SceneKind, ReadonlyArray<{ dx: number; dy: number; w: number; h: number; a: number }>>> = {
  nativity: [{ dx: 0, dy: -18, w: 150, h: 96, a: 1 }, { dx: 0, dy: -66, w: 56, h: 48, a: 0.9 }],
  arraial: [{ dx: -1, dy: -16, w: 160, h: 104, a: 1 }, { dx: -41, dy: -56, w: 52, h: 48, a: 0.9 }, { dx: 33, dy: -26, w: 60, h: 56, a: 0.7 }],
};

export function withScene<T extends ExteriorLayout>(ext: T, kind: SceneKind): T {
  const r = sceneRect();
  const removed = new Set<ExteriorProp>();
  for (const p of ext.props) {
    const q = propRect(p);
    if (q && q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y) removed.add(p);
  }
  // a luz da fachada sai junto com a casa dela
  const gone = [...removed].filter((p) => p.kind === 'house');
  const lights = (ext.lights ?? []).filter((l) => !gone.some((p) => l.x === p.x && l.y === p.y + 2));
  for (const { dx, dy, ...l } of LIGHTS[kind]) lights.push({ x: SCENE_AT.x + dx, y: SCENE_AT.y + dy, ...l });
  return { ...ext, lights, props: [...ext.props.filter((p) => !removed.has(p)), { kind, x: SCENE_AT.x, y: SCENE_AT.y, seed: 0 }] };
}
