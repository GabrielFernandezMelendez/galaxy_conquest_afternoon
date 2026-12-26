import { computed, inject, Injectable } from '@angular/core';
import { Juego } from '../../aplicacion/juego';
import { PARCHES, sinVer } from './parches';
/** Recuerda qué novedades ha visto cada jugador. */
@Injectable({ providedIn: 'root' })
export class Noticias {
  private readonly g = inject(Juego);
  readonly nuevas = computed(() => (this.g.perfil().apodo ? sinVer(this.g.perfil().novedades) : []));
  /** Hay algo sin ver. En las prácticas no se avisa. */ readonly hay = computed(() => this.nuevas().length > 0 && !this.g.practica());
  // Para quien llega por primera vez, todo es nuevo: no hay nada que avisar
  constructor() { if (!this.g.perfil().apodo) this.vistas(); }
  vistas(): void { if (this.g.perfil().novedades !== PARCHES[0].id) this.g.ajusta({ novedades: PARCHES[0].id }); }
}
