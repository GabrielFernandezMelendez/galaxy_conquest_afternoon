import { en } from './en';
import { es } from './es';
describe('textos', () => {
  it('usan los mismos datos en los dos idiomas y no hay vacíos', () => { const v = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(); for (const k of Object.keys(es) as (keyof typeof es)[]) { expect(en[k], k).toBeTruthy(); expect(v(en[k]), k).toBe(v(es[k])); } });
});
