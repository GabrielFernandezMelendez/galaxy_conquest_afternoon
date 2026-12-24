/** Lo que conviene hacer: cambiar la resolución de dibujo, quitar efectos o nada. */
export type Orden = { resolucion: number } | 'aligera' | null;

const ESCALONES = [1, 0.86, 0.74], TRAMO = 2, SUAVE = 50, HOLGADO = 57, LENTO = 22;

/**
 * Vigila la fluidez y ajusta la nitidez lo justo para mantenerla. Mira tramos de dos segundos.
 * Si bajar la resolución no ayuda (por ejemplo, porque el teléfono está en modo de ahorro y va a 30 por sistema),
 * la devuelve a su sitio y no insiste. Quitar sombras y nubes queda como último recurso.
 */
export class Fluidez {
  private paso = 0; private n = 0; private suma = 0; private espera = 1.5; private malos = 0; private buenos = 0; private antes = 0; private terco = false; private sube = true; private ligera = false; private probado = false; private parado = false;

  /** Se llama en cada fotograma con los segundos que ha durado. */
  mide(dt: number): Orden {
    if (this.espera > 0) { this.espera -= dt; return null; }
    // Un parón suelto (volver a la pestaña, abrir un panel) no cuenta; varios seguidos, sí
    const paron = dt >= 0.1; if (paron && !this.parado) { this.parado = true; return null; } this.parado = paron;
    this.n++; this.suma += dt; if (this.suma < TRAMO) return null;
    const ips = this.n / this.suma; this.n = this.suma = 0;
    if (this.antes) { const mejora = ips / this.antes; this.antes = 0; if (mejora < 1.06 && ips < SUAVE) { this.terco = true; return this.pon(this.paso - 1); } }
    if (ips < SUAVE) {
      this.buenos = 0; if (++this.malos < 2) return null; this.malos = 0;
      if (!this.terco && this.paso < ESCALONES.length - 1) { this.antes = ips; if (this.paso === 0 && this.probado) this.sube = false; this.probado = true; return this.pon(this.paso + 1); }
      if (ips < LENTO && !this.ligera) { this.ligera = true; return 'aligera'; }
      return null;
    }
    this.malos = 0; if (ips < HOLGADO || !this.paso || !this.sube) { this.buenos = 0; return null; }
    if (++this.buenos < 15) return null; this.buenos = 0; return this.pon(this.paso - 1);
  }
  /** La pantalla no admite menos resolución: no se vuelve a pedir. */
  tope(): void { this.paso = 0; this.antes = 0; this.terco = true; }
  private pon(paso: number): Orden { this.paso = Math.max(0, paso); this.espera = 0.4; return { resolucion: ESCALONES[this.paso] }; }
}
