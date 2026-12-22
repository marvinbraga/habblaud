// Temas de sala (puros): paletas claras e bem distintas. Sementes consecutivas (slots vizinhos)
// recebem temas diferentes; a ordem da lista alterna famílias de cor de propósito.
import type { RoomTheme, ThemeAmbience } from './api';

const THEMES: readonly RoomTheme[] = [
  { carpet: '#c9d1dc', carpet2: '#bdc6d3', wall: { base: '#eef1f4', trim: '#9fb0c4', pattern: 'plain' }, accent: '#3f7fd8', deskVariant: 'white', chairVariant: 'blue' },
  { carpet: '#dbcfba', carpet2: '#d0c2ab', wall: { base: '#f6f0e5', trim: '#b99f7a', pattern: 'stripes' }, accent: '#ec8a3c', deskVariant: 'wood', chairVariant: 'black' },
  { carpet: '#c4cfbb', carpet2: '#b8c5af', wall: { base: '#f1f3ea', trim: '#93a487', pattern: 'wood_panel' }, accent: '#4cae6a', deskVariant: 'wood', chairVariant: 'green' },
  { carpet: '#cdc8de', carpet2: '#c2bbd5', wall: { base: '#f3f1f8', trim: '#a59cc4', pattern: 'plain' }, accent: '#8d66cf', deskVariant: 'white', chairVariant: 'gray' },
  { carpet: '#e4cdbe', carpet2: '#dbc1b0', wall: { base: '#f8f1eb', trim: '#c99a83', pattern: 'plain' }, accent: '#e2604f', deskVariant: 'wood', chairVariant: 'red' },
  { carpet: '#bfd9d2', carpet2: '#b2cfc7', wall: { base: '#eef6f4', trim: '#7fb3a6', pattern: 'stripes' }, accent: '#36b0b0', deskVariant: 'white', chairVariant: 'green' },
  { carpet: '#aab1bd', carpet2: '#9fa7b4', wall: { base: '#e8eaee', trim: '#6d7583', pattern: 'brick' }, accent: '#f2c14e', deskVariant: 'dark', chairVariant: 'black' },
  { carpet: '#e0cad2', carpet2: '#d6bdc6', wall: { base: '#f9f2f4', trim: '#c08ea0', pattern: 'stripes' }, accent: '#e47aa8', deskVariant: 'white', chairVariant: 'black' },
  { carpet: '#c0d2e7', carpet2: '#b3c7e0', wall: { base: '#eef4fa', trim: '#8aa6c8', pattern: 'wood_panel' }, accent: '#5b8fe0', deskVariant: 'wood', chairVariant: 'blue' },
  { carpet: '#d1c5b8', carpet2: '#c5b8aa', wall: { base: '#f4efe8', trim: '#8a6a52', pattern: 'wood_panel' }, accent: '#c9713f', deskVariant: 'dark', chairVariant: 'gray' },
];

/**
 * Paletas de Lisboa. O tapete e o piso ficam em pastel (gente e etiquetas legíveis); a cor cheia vai no acento, no
 * rodapé e nos móveis. Cores parecidas ficam a 3 casas ou mais, porque a sala em frente e a ao lado são as seguintes.
 */
const LISBON_THEMES: readonly RoomTheme[] = [
  // azul-marinho (#00396a some na barra lateral escura: o acento é um azul mais claro)
  { carpet: '#a9c0dd', carpet2: '#9ab3d3', wall: { base: '#eef3f8', trim: '#00396a', pattern: 'plain' }, accent: '#4a90dc', deskVariant: 'navy', chairVariant: 'orange' },
  // laranja
  { carpet: '#f3d2a8', carpet2: '#eac493', wall: { base: '#fdf5e9', trim: '#fc8901', pattern: 'stripes' }, accent: '#fc8901', deskVariant: 'orange', chairVariant: 'navy' },
  // verde-garrafa
  { carpet: '#b7d0be', carpet2: '#a8c3b0', wall: { base: '#eff5ef', trim: '#2f6b4f', pattern: 'wood_panel' }, accent: '#35a873', deskVariant: 'wood', chairVariant: 'green' },
  // jacarandá
  { carpet: '#d0c4e6', carpet2: '#c4b6dd', wall: { base: '#f5f1fa', trim: '#7e5fb5', pattern: 'plain' }, accent: '#a57ce8', deskVariant: 'white', chairVariant: 'navy' },
  // amarelo-bonde
  { carpet: '#f1e1a4', carpet2: '#e7d58e', wall: { base: '#fdf8e6', trim: '#dba617', pattern: 'stripes' }, accent: '#ffd43a', deskVariant: 'wood', chairVariant: 'black' },
  // rosa-casario
  { carpet: '#efc9cf', carpet2: '#e5b9c1', wall: { base: '#fdf2f3', trim: '#cf7f8e', pattern: 'plain' }, accent: '#f78fae', deskVariant: 'white', chairVariant: 'gray' },
  // azulejo
  { carpet: '#d3e8f3', carpet2: '#c1dbea', wall: { base: '#f5f8fb', trim: '#2f62a8', pattern: 'azulejo' }, accent: '#86d0f7', deskVariant: 'white', chairVariant: 'blue' },
  // areia
  { carpet: '#e6dabf', carpet2: '#dacca9', wall: { base: '#faf5e8', trim: '#b99a63', pattern: 'wood_panel' }, accent: '#dfc79a', deskVariant: 'wood', chairVariant: 'orange' },
  // terracota
  { carpet: '#e4bda8', carpet2: '#d9ad95', wall: { base: '#f6e6db', trim: '#b5573a', pattern: 'brick' }, accent: '#dc6547', deskVariant: 'orange', chairVariant: 'black' },
  // cinza-calçada
  { carpet: '#c8c8c4', carpet2: '#bababa', wall: { base: '#f3f3f1', trim: '#4a4d52', pattern: 'stripes' }, accent: '#a7afba', deskVariant: 'dark', chairVariant: 'orange' },
];

export const THEME_COUNT = THEMES.length;

export function roomTheme(seed: number, ambience: ThemeAmbience = 'default'): RoomTheme {
  const themes = ambience === 'lisbon' ? LISBON_THEMES : THEMES;
  const n = themes.length;
  const t = themes[((Math.floor(seed) % n) + n) % n];
  return { ...t, wall: { ...t.wall } };
}
