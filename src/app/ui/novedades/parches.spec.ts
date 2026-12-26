import { describe, expect, it } from 'vitest';
import { version } from '../../../../package.json';
import { en } from '../idiomas/en';
import { es } from '../idiomas/es';
import { PARCHES, sinVer, YA_VISTO } from './parches';

describe('novedades', () => {
  it('la versión publicada tiene su novedad', () => expect(PARCHES[0].v).toBe(version));
  it('van de la más nueva a la más antigua, sin repetir', () => { expect(new Set(PARCHES.map((p) => p.id)).size).toBe(PARCHES.length); const d = PARCHES.map((p) => p.dia); expect(d).toEqual([...d].sort().reverse()); const v = PARCHES.flatMap((p) => (p.v ? [Number(p.v.split('.').map((x) => x.padStart(3, '0')).join(''))] : [])); expect(v).toEqual([...v].sort((a, b) => b - a)); });
  it('cada una tiene título, resumen y un texto por cambio en los dos idiomas', () => { for (const t of [es, en] as unknown as Record<string, string>[]) for (const p of PARCHES) for (const k of ['', '.d', ...p.cambios.map((_, i) => '.' + i)]) expect(t['nv.' + p.id + k], 'nv.' + p.id + k).toBeTruthy(); });
  it('solo avisa de lo que falta por ver', () => { expect(sinVer(PARCHES[0].id)).toEqual([]); expect(sinVer(PARCHES[2].id).length).toBe(2); expect(sinVer(undefined).at(-1)!.id).toBe(PARCHES[PARCHES.findIndex((p) => p.id === YA_VISTO) - 1].id); expect(sinVer('no existe')).toEqual([]); });
});
