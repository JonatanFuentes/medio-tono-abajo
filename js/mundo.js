'use strict';
// Ajustes del mundo. Casi todo lo que apetece cambiar está aquí.
const TRIGAL = {
  suelo: '#c58a26', suelo2: '#dba23a', camino: '#5d5a44', roca: '#b99a55', flor: '#ffd36a',
  hierba: 1.2,        // altura del trigo (m)
  colina: 5,          // elevación del castillo
  muro: 13,           // altura de las lomas del horizonte
  curva: 5,           // cuánto serpentea el sendero
};
const HISTORIA = {
  segundos: 25,       // segundos caminando hasta que aparece la frase
  frase: '¿Desde cuándo mi espada es tan pesada?',
  duda: '¿Valdrá la pena seguir adelante?',   // de rodillas, antes de la tirada de tarot
  azar: 'Perdida toda esperanza, dejas tu destino en manos del azar',   // justo antes de las cartas
  renace: 'Ahora puedes rodar',               // si las cartas dicen que siga
  final: 'Hay que arder hasta que solo queden cenizas blancas',   // si las cartas dicen que se rinda
  anochecer: 16,      // segundos que tarda en hacerse de noche
};
const LIBRE = { paso: 4.5, rodar: 7.5, dura: .55, descanso: .35 };   // ya renacido: velocidad, impulso al rodar, duración y pausa
const PESO = { paso: 2.3, arranque: 2.6, giro: 3,    // velocidad, aceleración y giro
  quejas: ['Pesa demasiado', 'La espada no me deja', 'Antes podía rodar', 'No puedo'] };   // al intentar rodar

// cielo: [arriba, horizonte]  nube: [luz, sombra]  luz: [astro, ambiente, fuerza astro, fuerza ambiente]  niebla: [inicio, fin]
const MOMENTOS = [
  { cielo: ['#27408f', '#7a8cf0'], nube: ['#b9a6dc', '#7f86cc'], nubes: .40, niebla: [110, 440], luz: ['#ffe9b8', '#a8a6d8', .85, .5], flor: '#ffd36a' },   // día
  { cielo: ['#33225e', '#f0733a'], nube: ['#ff9a62', '#6a3560'], nubes: .46, niebla: [70, 380], luz: ['#ff8a4a', '#9a6a90', .3, .48], flor: '#ff9a4a' },     // ocaso
  { cielo: ['#04061a', '#1c2a5c'], nube: ['#33407a', '#0c1230'], nubes: .40, niebla: [40, 330], luz: ['#a9c0ff', '#5a68b4', .85, .58], flor: '#454c66' },    // noche
];
