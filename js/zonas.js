'use strict';
// Las siete zonas del mundo, repartidas en círculo. Cambia aquí colores, niebla o relieve.
//  suelo / suelo2: colores del terreno   camino: color del sendero   roca: color de las montañas
//  hierba: altura de la hierba (m)       colina: elevación del lugar  muro: altura de las montañas del borde
//  curva: cuánto serpentea el sendero    cielo: [arriba, horizonte]   nube: [luz, sombra]
//  nubes: [cantidad 0-1, escala]         niebla: [inicio, fin]        luz: [sol, ambiente, fuerza sol, fuerza ambiente]
const ZONAS = [
  { id: 'casa', nombre: 'La casa de piedra',
    suelo: '#5f8f3c', suelo2: '#94a552', camino: '#a39a88', roca: '#6f7d55', flor: '#e8dcd0',
    hierba: .5, colina: 9, muro: 9, curva: 3, cielo: ['#1a2cc0', '#7f9be6'], nube: ['#e6e8e0', '#a9b3b4'],
    nubes: [.48, .9], niebla: [90, 420], luz: ['#fff6dc', '#aebde0', .85, .52] },
  { id: 'trigal', nombre: 'El trigal',
    suelo: '#c58a26', suelo2: '#dba23a', camino: '#5d5a44', roca: '#b99a55', flor: '#ffd36a',
    hierba: 1.25, colina: 5, muro: 12, curva: 1.5, cielo: ['#27408f', '#7a8cf0'], nube: ['#b9a6dc', '#7f86cc'],
    nubes: [.40, 1.3], niebla: [110, 440], luz: ['#ffe9b8', '#a8a6d8', .85, .5] },
  { id: 'valle', nombre: 'El valle de los abetos',
    suelo: '#7d8a34', suelo2: '#b3a743', camino: '#a5a294', roca: '#6b8fc4', flor: '#d9604e',
    hierba: .5, colina: 0, muro: 40, curva: 4, cielo: ['#3a3fe0', '#8f74ee'], nube: ['#cf8df0', '#8a6cf0'],
    nubes: [.50, .7], niebla: [30, 300], luz: ['#fff0b4', '#8f9be8', .9, .5] },
  { id: 'capilla', nombre: 'La capilla violeta',
    suelo: '#a8604f', suelo2: '#c9606e', camino: '#a694bd', roca: '#77668a', flor: '#ff8f9c',
    hierba: .95, colina: 3, muro: 46, curva: 4, cielo: ['#9a3fc0', '#ee86f6'], nube: ['#f29cf8', '#4c2378'],
    nubes: [.55, .7], niebla: [70, 380], luz: ['#ffd0f0', '#b080d8', .85, .5] },
  { id: 'rojo', nombre: 'El bosque rojo',
    suelo: '#4a2a1e', suelo2: '#2c2f1c', camino: '#8a3a22', roca: '#3a1414', flor: '#c03018',
    hierba: .35, colina: 0, muro: 14, curva: 0, cielo: ['#7a0f16', '#ff4a20'], nube: ['#e8281e', '#54101a'],
    nubes: [.60, .8], niebla: [14, 190], luz: ['#ff7a4a', '#a03a3a', .75, .55] },
  { id: 'castillo', nombre: 'El castillo en la bruma',
    suelo: '#35406a', suelo2: '#2c5560', camino: '#8088b4', roca: '#3f6a80', flor: '#8a90d0',
    hierba: .5, colina: 2, muro: 26, curva: 7, cielo: ['#6a6cc4', '#c3a6d8'], nube: ['#d3cfc4', '#7d7cc4'],
    nubes: [.62, .8], niebla: [12, 210], luz: ['#cfd6ff', '#7f8fcc', .6, .7] },
  { id: 'cabana', nombre: 'La cabaña del sendero',
    suelo: '#3c6426', suelo2: '#6b6a2c', camino: '#5c5a30', roca: '#a3a6b8', flor: '#d8cf62',
    hierba: .7, colina: 3, muro: 46, curva: 5, cielo: ['#1c36b4', '#4a6ee0'], nube: ['#a9c0d8', '#5f86d8'],
    nubes: [.36, .8], niebla: [120, 480], luz: ['#fff4d8', '#7f93c0', .9, .42] },
];
