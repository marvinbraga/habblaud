// Interior do ambiente Lisboa: cores de paredes, tapetes e móveis trocadas na hora de desenhar. Os layouts do núcleo
// ficam em cache e também servem à cena Visita (sempre no original): aqui só saem cópias, com a mesma geometria, os
// mesmos ids e a mesma ordem. Os temas sazonais entram depois, por cima. Puro (sem DOM).
import { hash32 } from '../../../../shared/hash';
import type { FurnitureSkin, WallStyle } from '../../art/api';
import type { Ambience } from '../constants';
import type { AreaKind, AreaLayout, FurniturePlacement, RugPatch } from '../layout/types';

/** O que o desenho usa do layout e que muda de cor com o ambiente. */
export type AreaLook = Pick<AreaLayout, 'floors' | 'floorTint' | 'rugs' | 'walls'> & { furniture: (FurniturePlacement & { skin?: FurnitureSkin })[] };

const NAVY = '#00396a';
const ORANGE = '#fc8901';

const AZULEJO: WallStyle = { base: '#f4f7fa', trim: '#2f62a8', pattern: 'azulejo', accent: '#2f62a8' };
const WALLS: Readonly<Partial<Record<AreaKind, WallStyle>>> = {
  reception: { base: '#f3eee3', trim: NAVY, pattern: 'painted_panel', accent: ORANGE },
  restroom: AZULEJO,
  cafe: AZULEJO,
  lounge: { base: '#f3e6cf', trim: '#b5573a', pattern: 'painted_panel', accent: '#e0a070' },
};

/** Tapetes de cada área comum, por ordem no layout. */
const RUGS: Readonly<Partial<Record<AreaKind, readonly string[]>>> = {
  reception: ['#35608f', '#e39a50'],
  restroom: ['#3f74b5', '#7fa8d6'],
  cafe: ['#93b4d4'],
  lounge: ['#c4704e', '#e3cfa2'],
  corridor: ['#557aa3', '#c9925c'],
};

const BEANBAGS: Readonly<Record<string, string>> = { red: 'orange', blue: 'navy', green: 'terracotta' };

function lisbonWall(kind: AreaKind, style: WallStyle): WallStyle {
  // o frontão da copa (mármore) também existe dentro do lounge compacto
  const next = style.pattern === 'glass' ? undefined : style.pattern === 'marble' ? AZULEJO : WALLS[kind];
  return next ? { ...next, exterior: style.exterior } : style;
}

function lisbonRug(kind: AreaKind, rug: RugPatch, i: number): RugPatch {
  const colors = RUGS[kind];
  return colors ? { ...rug, color: colors[i % colors.length] } : rug;
}

function lisbonFurniture(area: AreaLayout, f: FurniturePlacement): AreaLook['furniture'][number] {
  switch (f.kind) {
    case 'reception_desk':
    case 'sofa':
    case 'counter':
    case 'counter_sink':
    case 'coffee_machine':
    case 'microwave':
      return { ...f, skin: 'navy' };
    case 'cafe_chair':
      return { ...f, skin: (f.tx + f.ty) % 2 ? 'navy' : 'orange' };
    case 'armchair':
      // na recepção o tapete já é laranja; numa sala, o par de poltronas tem sempre a mesma cor
      return { ...f, skin: area.kind === 'reception' || (area.kind === 'room' && hash32(area.id) % 2) ? 'navy' : 'orange' };
    case 'beanbag':
      return { ...f, variant: BEANBAGS[f.variant ?? 'red'] ?? f.variant };
    default:
      return f;
  }
}

/** Aparência da área no ambiente. No original devolve o próprio layout. */
export function areaLook(ambience: Ambience, area: AreaLayout): AreaLook {
  if (ambience !== 'lisbon') return area;
  return {
    floors: area.floors,
    floorTint: area.floorTint,
    rugs: area.rugs.map((r, i) => lisbonRug(area.kind, r, i)),
    walls: area.walls.map((w) => ({ ...w, style: lisbonWall(area.kind, w.style) })),
    furniture: area.furniture.map((f) => lisbonFurniture(area, f)),
  };
}
