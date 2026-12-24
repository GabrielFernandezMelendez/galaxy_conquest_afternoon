export type Efecto = 'toque' | 'obra' | 'despega' | 'logro' | 'aviso' | 'no' | 'boom' | 'alarma';
export abstract class Sonido {
  /** Los navegadores solo dejan sonar tras un toque del jugador. */
  abstract arranca(): void;
  abstract volumen(musica: number, efectos: number): void;
  abstract suena(e: Efecto): void;
}
