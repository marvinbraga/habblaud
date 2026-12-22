// O presépio grande do tema de Natal, na área externa, logo acima do caminho da entrada. Puro: abre o espaço dele
// (tira só o que ficaria por baixo) e não muda caminhos, rua nem colisões.
import { NATIVITY_DIMS } from '../../art/nativity';
import { CORRIDOR_Y, TILE } from '../constants';
import type { ExteriorLayout } from './exterior';
import { lisbonPropRect, type PxRect } from './exterior-lisbon';
import type { ExteriorProp } from './types';

/** Centro da base (px de mundo): encostado no prédio, para aparecer na visão geral. */
export const NATIVITY_AT = { x: -58, y: CORRIDOR_Y * TILE - 30 } as const;

export function nativityRect(): PxRect {
  const { w, h, ax, ay } = NATIVITY_DIMS;
  return { x: NATIVITY_AT.x - ax, y: NATIVITY_AT.y - ay, w, h };
}

/** Árvores e arbustos do ambiente original (as medidas dos sprites, com folga). */
function propRect(p: ExteriorProp): PxRect | null {
  const lisbon = lisbonPropRect(p);
  if (lisbon) return lisbon;
  if (p.kind === 'tree' || p.kind === 'pine') return { x: p.x - 18, y: p.y - 46, w: 36, h: 48 };
  if (p.kind === 'bush' || p.kind === 'rock') return { x: p.x - 11, y: p.y - 14, w: 22, h: 16 };
  return null;
}

export function withNativity<T extends ExteriorLayout>(ext: T): T {
  const r = nativityRect();
  const removed = new Set<ExteriorProp>();
  for (const p of ext.props) {
    const q = propRect(p);
    if (q && q.x < r.x + r.w && q.x + q.w > r.x && q.y < r.y + r.h && q.y + q.h > r.y) removed.add(p);
  }
  // a luz da fachada sai junto com a casa dela
  const gone = [...removed].filter((p) => p.kind === 'house');
  const lights = (ext.lights ?? []).filter((l) => !gone.some((p) => l.x === p.x && l.y === p.y + 2));
  lights.push({ x: NATIVITY_AT.x, y: NATIVITY_AT.y - 18, w: 150, h: 96, a: 1 }, { x: NATIVITY_AT.x, y: NATIVITY_AT.y - 66, w: 56, h: 48, a: 0.9 });
  return { ...ext, lights, props: [...ext.props.filter((p) => !removed.has(p)), { kind: 'nativity', x: NATIVITY_AT.x, y: NATIVITY_AT.y, seed: 0 }] };
}
