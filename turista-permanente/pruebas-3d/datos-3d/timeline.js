// Whistler en tres números — única fuente de tiempos (segundos). 120 BPM: un pulso = 0,5 s.
export const BPM = 120, BEAT = .5;
export const DUR = 16.5;
export const VO = [
  { id: 'l1', t: .35, text: 'Whistler, en tres números.' },
  { id: 'l2', t: 2.5, text: '3.307 hectáreas para esquiar.' },
  { id: 'l3', t: 5.4, text: 'Unos 10 metros de nieve al año en la cima.' },
  { id: 'l4', t: 8.2, text: 'Y una góndola que cuelga a 436 metros sobre el valle.' },
  { id: 'l5', t: 13.0, text: '¿Te animas? Te espero aquí.' },
];
// apilado de cada pila: [inicio, fin] (la primera losa de aluminio se coloca sola en macro)
export const T = {
  first: .55, firstLand: 1.05,
  alu: [2.65, 4.35],
  acr: [5.5, 7.35],
  wal: [8.2, 9.45],
  suck: 9.62, puck: 10.04,          // silencio breve → el disco rojo cae con el "436"
  crane: 11.4, ask: 13.0, end: 16.5,
};
export const LABELS = {
  t1: 'WHISTLER', t2: 'EN 3 NÚMEROS',
  aluV: '3.307', aluU: 'HA', aluT: 'esquiables · Whistler + Blackcomb', aluR: '1 losa = 100 ha',
  acrV: '10,4', acrU: 'M', acrT: 'de nieve al año (promedio, cima)', acrR: '1 losa = 10 cm',
  walV: '436', walU: 'M', walT: 'PEAK 2 PEAK sobre el valle', walR: '1 losa = 10 m',
  pW: 'WHISTLER', pB: 'BLACKCOMB',
  ask: '¿TE ANIMAS?', brand: 'TURISTA PERMANENTE',
  source: 'Datos: Whistler Blackcomb / Tourism Whistler (2026) · Relieve: AWS Terrain Tiles',
};
