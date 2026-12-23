import { Component } from '@angular/core';

/** Página provisional hasta implementar el planeta natal. */
@Component({
  selector: 'app-inicio',
  template: `
    <main>
      <h1>Galaxy Conquest</h1>
      <p>La galaxia está en construcción.</p>
    </main>
  `,
  styles: `
    main { min-height: 100dvh; display: grid; place-content: center; text-align: center; gap: 8px; }
    h1, p { margin: 0; }
  `,
})
export class Inicio {}
