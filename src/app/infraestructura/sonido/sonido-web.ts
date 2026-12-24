import { Efecto, Sonido } from '../../aplicacion/puertos/sonido';

// Música y efectos sintetizados: sin archivos que descargar ni licencias que gestionar.
const ACORDES = [[220, 277.18, 329.63, 415.3], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 369.99], [164.81, 207.65, 246.94, 311.13]], PENTA = [440, 493.88, 554.37, 659.25, 739.99, 880];
const TONOS: Record<Efecto, [nota: number, retraso: number, dura: number][]> = { toque: [[660, 0, 0.07]], obra: [[392, 0, 0.12], [523, 0.08, 0.16]], despega: [[196, 0, 0.5], [294, 0.12, 0.5], [440, 0.26, 0.6]], logro: [[523, 0, 0.18], [659, 0.1, 0.18], [784, 0.2, 0.2], [1047, 0.32, 0.5]], aviso: [[784, 0, 0.12], [1047, 0.1, 0.25]], no: [[220, 0, 0.12], [185, 0.09, 0.18]], boom: [[82, 0, 0.5], [61, 0.04, 0.7], [123, 0, 0.16]], alarma: [[587, 0, 0.22], [440, 0.24, 0.22], [587, 0.48, 0.3]] };

export class SonidoWeb extends Sonido {
  private c: AudioContext | null = null; private mus: GainNode | null = null; private efe: GainNode | null = null; private vm = 0.6; private ve = 0.8; private paso = 0;
  arranca(): void {
    if (this.c) { if (this.c.state === 'suspended') void this.c.resume(); return; }
    try { this.c = new AudioContext(); } catch { return; }
    this.mus = this.c.createGain(); this.efe = this.c.createGain(); const eco = this.c.createDelay(1), vuelta = this.c.createGain(); eco.delayTime.value = 0.42; vuelta.gain.value = 0.38;
    this.mus.connect(this.c.destination); this.mus.connect(eco); eco.connect(vuelta); vuelta.connect(eco); vuelta.connect(this.c.destination); this.efe.connect(this.c.destination); this.volumen(this.vm, this.ve); this.compas();
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.c?.suspend(); else void this.c?.resume(); });
  }
  volumen(m: number, e: number): void { this.vm = m; this.ve = e; if (!this.c || !this.mus || !this.efe) return; this.mus.gain.setTargetAtTime(m * m * 0.5, this.c.currentTime, 0.1); this.efe.gain.setTargetAtTime(e * e * 0.5, this.c.currentTime, 0.05); }
  suena(e: Efecto): void { if (this.c && this.efe && this.ve > 0) for (const [n, r, d] of TONOS[e]) this.nota(this.efe, n, this.c.currentTime + r, d, 0.22, 'triangle', 0.008); }
  private nota(salida: AudioNode, f: number, t: number, d: number, v: number, tipo: OscillatorType, ataque: number): void { if (!this.c) return; const o = this.c.createOscillator(), g = this.c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + d); o.connect(g); g.connect(salida); o.start(t); o.stop(t + ataque + d + 0.05); }
  /** Un acorde largo cada 8 s con notas sueltas encima. */
  private compas(): void {
    if (this.c && this.mus && this.vm > 0 && this.c.state === 'running') { const t = this.c.currentTime + 0.05, a = ACORDES[this.paso++ % ACORDES.length]; for (const f of a) { this.nota(this.mus, f / 2, t, 8, 0.07, 'sine', 2.6); this.nota(this.mus, f, t + 0.4, 6.5, 0.03, 'triangle', 3); } for (let i = 0; i < 3; i++) if (Math.random() < 0.7) this.nota(this.mus, PENTA[Math.floor(Math.random() * PENTA.length)], t + 1 + i * 2 + Math.random(), 2.2, 0.035, 'sine', 0.03); }
    setTimeout(() => this.compas(), 8000);
  }
}
