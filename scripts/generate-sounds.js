// Uso: node scripts/generate-sounds.js assets/sounds [nombre1,nombre2]
// Con la lista opcional solo se regeneran esos sonidos (el ruido es aleatorio).
// Sintetizador mínimo: genera efectos de sonido originales en WAV (22050 Hz, 16 bits, mono).
const fs = require('fs');
const path = require('path');
const SR = 22050;
const out = process.argv[2];
const only = process.argv[3] ? process.argv[3].split(',') : null;

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const osc = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 1 - 4 * Math.abs(((p % 1) + 1) % 1 - 0.5),
  square: (p) => (((p % 1) + 1) % 1 < 0.5 ? 1 : -1),
  saw: (p) => 2 * (((p % 1) + 1) % 1) - 1,
};
// Añade una nota con barrido de frecuencia opcional.
function note(b, start, dur, f0, f1, { type = 'sine', vol = 0.5, a = 0.005, d = dur / 3, vib = 0 } = {}) {
  let phase = 0;
  const s0 = Math.floor(start * SR);
  for (let i = 0; i < dur * SR && s0 + i < b.length; i++) {
    const t = i / SR;
    const f = f0 + (f1 - f0) * (t / dur) + (vib ? Math.sin(t * 2 * Math.PI * 6) * vib : 0);
    phase += f / SR;
    b[s0 + i] += osc[type](phase) * env(t, a, d) * vol;
  }
}
function noise(b, start, dur, { vol = 0.5, d = dur / 3, lp = 0.2 } = {}) {
  let last = 0;
  const s0 = Math.floor(start * SR);
  for (let i = 0; i < dur * SR && s0 + i < b.length; i++) {
    last += lp * ((Math.random() * 2 - 1) - last);
    b[s0 + i] += last * env(i / SR, 0.002, d) * vol;
  }
}
const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz
function save(name, b) {
  if (only && !only.includes(name)) return;
  // Normaliza suave y aplica un fade-out corto para evitar clics.
  let peak = 0; b.forEach((v) => (peak = Math.max(peak, Math.abs(v))));
  const g = peak > 0.9 ? 0.9 / peak : 1;
  const fade = Math.floor(0.01 * SR);
  for (let i = 0; i < b.length; i++) b[i] *= g * (i > b.length - fade ? (b.length - i) / fade : 1);
  fs.writeFileSync(path.join(out, name + '.wav'), wav(b));
}

// UI
{ const b = buf(0.06); note(b, 0, 0.06, 1200, 900, { type: 'tri', vol: 0.5, d: 0.015 }); save('tap', b); }
// Termo: atrapar gota (bloop ascendente)
{ const b = buf(0.16); note(b, 0, 0.16, 380, 1100, { vol: 0.7, d: 0.05 }); note(b, 0.02, 0.1, 760, 1600, { vol: 0.15, d: 0.03 }); save('catch', b); }
// Estrella (campanitas)
{ const b = buf(0.6); [84, 88, 91, 96].forEach((n, i) => note(b, i * 0.07, 0.4, N(n), N(n), { vol: 0.35, d: 0.12 })); [84, 88, 91, 96].forEach((n, i) => note(b, i * 0.07, 0.3, N(n) * 2, N(n) * 2, { vol: 0.08, d: 0.06 })); save('star', b); }
// Bomba (explosión)
{ const b = buf(0.7); noise(b, 0, 0.7, { vol: 0.9, d: 0.16, lp: 0.12 }); note(b, 0, 0.5, 120, 40, { vol: 0.8, d: 0.15 }); save('bomb', b); }
// Fin del juego (descendente)
{ const b = buf(1.0); [67, 64, 60, 55].forEach((n, i) => note(b, i * 0.18, 0.3, N(n), N(n) * 0.98, { type: 'tri', vol: 0.45, d: 0.12 })); save('gameover', b); }
// Nivel completado (fanfarria)
{ const b = buf(1.3); [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36]].forEach(([n, t]) => note(b, t, 0.25, N(n), N(n), { type: 'square', vol: 0.18, d: 0.1 }));
  [72, 76, 79, 84].forEach((n) => note(b, 0.5, 0.8, N(n), N(n), { type: 'saw', vol: 0.1, d: 0.35, vib: 3 })); note(b, 0.5, 0.8, N(48), N(48), { type: 'tri', vol: 0.4, d: 0.3 }); save('levelup', b); }
// Pueblo: girar tubería (clic metálico)
{ const b = buf(0.09); noise(b, 0, 0.03, { vol: 0.5, d: 0.008, lp: 0.6 }); note(b, 0, 0.09, 900, 700, { type: 'square', vol: 0.12, d: 0.02 }); save('rotate', b); }
// Pueblo: el agua avanza (glu-glu)
{ const b = buf(0.32); [0, 0.1, 0.2].forEach((t, i) => note(b, t, 0.1, 300 + i * 120, 600 + i * 160, { vol: 0.45, d: 0.04 })); save('flow', b); }
// Pueblo: victoria
{ const b = buf(1.6); const mel = [[67, 0, 0.14], [72, 0.15, 0.14], [76, 0.3, 0.14], [79, 0.45, 0.3], [76, 0.78, 0.14], [79, 0.93, 0.6]];
  mel.forEach(([n, t, d]) => note(b, t, d + 0.1, N(n), N(n), { type: 'tri', vol: 0.45, d: d / 1.5 }));
  [[48, 0], [55, 0.45], [60, 0.93]].forEach(([n, t]) => note(b, t, 0.5, N(n), N(n), { vol: 0.35, d: 0.25 })); save('win', b); }
// Desbloqueo (brillos)
{ const b = buf(1.0); for (let i = 0; i < 10; i++) note(b, i * 0.06, 0.35, N(88 + (i % 5) * 2), N(88 + (i % 5) * 2), { vol: 0.18, d: 0.1 }); note(b, 0, 0.9, N(72), N(84), { vol: 0.2, d: 0.4 }); save('unlock', b); }
// Emote: bailar (ritmo funky de 2 compases)
{ const b = buf(2.0); const beat = 0.25;
  for (let i = 0; i < 8; i++) { const t = i * beat; if (i % 2 === 0) note(b, t, 0.18, 110, 45, { vol: 0.8, d: 0.06 }); else noise(b, t, 0.12, { vol: 0.35, d: 0.03, lp: 0.7 }); noise(b, t + beat / 2, 0.04, { vol: 0.18, d: 0.01, lp: 0.9 }); }
  [[45, 0], [45, 0.375], [48, 0.5], [50, 0.75], [52, 1.0], [52, 1.375], [55, 1.5], [57, 1.75]].forEach(([n, t]) => note(b, t, 0.2, N(n), N(n), { type: 'saw', vol: 0.22, d: 0.08 }));
  [[76, 0.5], [79, 1.0], [81, 1.5]].forEach(([n, t]) => note(b, t, 0.2, N(n), N(n), { type: 'square', vol: 0.08, d: 0.06 })); save('dance', b); }
// Emote: girar (whoosh)
{ const b = buf(0.6); noise(b, 0, 0.6, { vol: 0.5, d: 0.25, lp: 0.05 }); note(b, 0, 0.6, 200, 900, { vol: 0.15, d: 0.25 }); save('spin', b); }
// Emote: saltar (boing)
{ const b = buf(0.45); note(b, 0, 0.45, 180, 520, { vol: 0.6, d: 0.15, vib: 40 }); save('jump', b); }
// Emote: saludar (chirp doble)
{ const b = buf(0.35); note(b, 0, 0.12, 1000, 1500, { vol: 0.4, d: 0.05 }); note(b, 0.15, 0.15, 1100, 1800, { vol: 0.4, d: 0.06 }); save('wave', b); }
// Botellas: combinar (pop burbujeante)
{ const b = buf(0.22); note(b, 0, 0.12, 520, 1250, { vol: 0.55, d: 0.04 }); note(b, 0.06, 0.14, 780, 1700, { type: 'tri', vol: 0.3, d: 0.05 }); noise(b, 0, 0.05, { vol: 0.15, d: 0.01, lp: 0.8 }); save('match', b); }
// Botellas: se forma una brillante (destello ascendente)
{ const b = buf(0.7); [79, 83, 86, 91, 95].forEach((n, i) => note(b, i * 0.05, 0.4, N(n), N(n), { vol: 0.22, d: 0.12 })); note(b, 0, 0.6, N(67), N(79), { type: 'tri', vol: 0.25, d: 0.25, vib: 6 }); save('shine', b); }
// Botellas: explota una brillante (splash grande)
{ const b = buf(0.8); noise(b, 0, 0.8, { vol: 0.7, d: 0.2, lp: 0.25 }); note(b, 0, 0.35, 700, 160, { vol: 0.5, d: 0.12 }); [0.1, 0.2, 0.3].forEach((t, i) => note(b, t, 0.12, 900 + i * 300, 1500 + i * 300, { vol: 0.2, d: 0.04 })); save('blast', b); }
// Botellas: intercambio inválido
{ const b = buf(0.22); note(b, 0, 0.09, 330, 300, { type: 'square', vol: 0.15, d: 0.04 }); note(b, 0.11, 0.1, 250, 220, { type: 'square', vol: 0.15, d: 0.04 }); save('nope', b); }
// Botellas: últimos segundos (tic de reloj)
{ const b = buf(0.08); note(b, 0, 0.08, 1500, 1400, { type: 'tri', vol: 0.4, d: 0.015 }); noise(b, 0, 0.02, { vol: 0.2, d: 0.005, lp: 0.9 }); save('tick', b); }
console.log('ok');
