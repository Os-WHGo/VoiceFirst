// Inserto 3D del v01 (líneas 11–13 de la narración). Tiempo 0 = segundo 42,3 del v01; dura 8,7 s.
export const MODE = 'insert', OFFSET = 42.3;
export const BPM = 120, BEAT = .5;
export const DUR = 8.7;
export const VO = [];
export const T = {
  first: .05, firstLand: .3,
  alu: [.32, 1.9],                   // "hectáreas" a 1,85
  acr: [2.95, 4.65],                 // "nieve" a 4,74
  wal: [5.55, 6.95],
  suck: 7.2, puck: 7.6,              // "metros" a 7,60
  crane: 99, ask: 99, end: 8.7,
};
export const LABELS = {
  aluV: '3.307', aluU: 'HA', aluT: 'esquiables · Whistler + Blackcomb', aluR: '1 losa = 100 ha',
  acrV: '10,4', acrU: 'M', acrT: 'de nieve al año (promedio, cima)', acrR: '1 losa = 10 cm',
  walV: '436', walU: 'M', walT: 'PEAK 2 PEAK sobre el valle', walR: '1 losa = 10 m',
  source: 'Datos: Whistler Blackcomb / Tourism Whistler (2026) · Relieve: AWS Terrain Tiles',
};
