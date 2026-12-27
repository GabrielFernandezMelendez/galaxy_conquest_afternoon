import { describe, expect, it } from 'vitest';
import { nivelDe } from './vidrios';

describe('paneles unos encima de otros', () => {
  const panel = (donde: string, clase: string) => { const a = document.createElement(donde), b = document.createElement('section'); b.className = 'vidrio ' + clase; a.append(b); return nivelDe(b); };
  it('lo que se abre sobre una hoja la tapa, y no se lee a través', () => {
    const hojas = ['gc-vecinos', 'gc-flota', 'gc-liga', 'gc-saber'].map((x) => panel(x, 'hoja')); for (const e of [panel('gc-charla', ''), panel('gc-expedicion', 'encima'), panel('gc-tarjeta', '')]) for (const h of hojas) expect(e).toBeGreaterThan(h);
    expect(panel('gc-diario', 'encima')).toBeGreaterThan(panel('gc-charla', '')); expect(panel('gc-hud', '')).toBe(0);
  });
});
