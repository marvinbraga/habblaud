// Fundadores da ZNTECH no escritório local. O nome vem daqui; o cliente veste o biotipo e a camisa
// por cima da aparência sorteada. Não entra no protocolo do Habblaud World.
import { nameKey, type AppearanceParts } from './appearance';

export type BuildHeight = 'short' | 'mid' | 'tall';
export type BuildWeight = 'mid' | 'heavy';

export interface Founder {
  name: string;
  look: 'm';
  parts: AppearanceParts;
  buildHeight: BuildHeight;
  buildWeight: BuildWeight;
  /** Cor da barba quando ela não é a do cabelo. */
  beard?: string;
  /** Aparelho nos dentes. */
  braces?: boolean;
  /** Ausente = sem marca no peito. */
  badge?: 'zntech';
}

const NAVY = '#1a365d';
const GOLD = '#f5b301';
const BLACK = '#2b2530';
const WHITE = '#ffe2cc';
const BROWN = '#5f3c28';
const MORENO = '#bd8560';
const GRAY = '#8f929b';
const RED = '#c0392b';

const SHIRT: AppearanceParts = {
  topStyle: 'tshirt',
  top: NAVY,
  topAccent: GOLD,
  bottomStyle: 'pants',
  bottom: '#2c2c35',
  shoes: '#2b2b33',
  accessory: 'none',
  eyes: '#4a2f22',
};

function founder(
  name: string,
  parts: AppearanceParts,
  buildHeight: BuildHeight,
  buildWeight: BuildWeight,
  options?: { beard?: string; braces?: boolean; badge?: boolean },
): Founder {
  const marked = options?.badge !== false;
  return {
    name,
    look: 'm',
    parts: { ...SHIRT, ...parts },
    buildHeight,
    buildWeight,
    ...(options?.beard ? { beard: options.beard } : {}),
    ...(options?.braces ? { braces: true } : {}),
    ...(marked ? { badge: 'zntech' as const } : {}),
  };
}

/** Ordem em que os agentes sem nome próprio recebem um fundador. */
export const FOUNDERS: readonly Founder[] = [
  founder('Emerson', { skin: WHITE, hair: BLACK, hairStyle: 'short', facialHair: 'none' }, 'tall', 'mid'),
  founder('Kasem', { skin: WHITE, hair: BLACK, hairStyle: 'short', facialHair: 'beard' }, 'short', 'heavy', { beard: RED }),
  founder('Marcelo', { skin: MORENO, hair: BLACK, hairStyle: 'short', facialHair: 'beard' }, 'tall', 'mid'),
  founder('Marcus', { skin: WHITE, hair: GRAY, hairStyle: 'short', facialHair: 'none' }, 'mid', 'heavy'),
  founder('Victor', { skin: WHITE, hair: BROWN, hairStyle: 'buzz', facialHair: 'stubble' }, 'tall', 'mid'),
  founder(
    'João',
    { skin: '#f6cfb0', hair: '#3f2c22', hairStyle: 'side_part', facialHair: 'none', top: '#7ed4d0', topAccent: '#d7f4f1', eyes: '#2b2236' },
    'short',
    'mid',
    { braces: true, badge: false },
  ),
];

export const ZNTECH_MARK = GOLD;

const BY_NAME = new Map(FOUNDERS.map((f) => [nameKey(f.name), f]));

export function founderByName(name: string): Founder | undefined {
  return BY_NAME.get(nameKey(name));
}

/** Primeiro fundador cujo nome ainda não está no escritório. */
export function nextFounder(used: ReadonlySet<string>): Founder | undefined {
  return FOUNDERS.find((f) => !used.has(f.name));
}

/**
 * Veste o fundador por cima da aparência sorteada. `custom` = o editor já escolheu o personagem,
 * e aí o visual salvo fica como está.
 */
export function dressFounder<T extends object>(name: string | undefined, appearance: T, custom?: boolean): T {
  if (custom || !name) return appearance;
  const f = founderByName(name);
  if (!f) return appearance;
  return {
    ...appearance,
    ...f.parts,
    look: 'm' as const,
    buildHeight: f.buildHeight,
    buildWeight: f.buildWeight,
    beard: f.beard,
    braces: f.braces,
    badge: f.badge,
  };
}
