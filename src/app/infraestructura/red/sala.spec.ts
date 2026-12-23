import { describe, expect, it } from 'vitest';
import type { Universo } from '../../dominio/galaxia';
import { contesta, leeSala, mezcla, ocupa, propone, salaNueva } from './sala';

const u: Universo = { codigo: 'LUNA-7Q4KX', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 30, semilla: 7, creado: 1000, creador: 'ana111' };
const jugador = (uid: string, plaza: number, v: number, nick = uid) => ({ uid, nick, plaza, reclamos: [], vuelos: [], v });

describe('sala entre amigos', () => {
  it('da plazas distintas, respeta la de quien vuelve y avisa si está llena', () => {
    const s = salaNueva(u); expect(ocupa(s, 'a')).toBe(0); expect(ocupa(s, 'b')).toBe(1); expect(ocupa(s, 'a')).toBe(0);
    for (let i = 2; i < 12; i++) ocupa(s, 'x' + i); expect(ocupa(s, 'tarde')).toBe(-1);
  });
  it('se queda con lo más nuevo y nadie pisa mis datos', () => {
    const a = salaNueva(u), b = salaNueva(u); a.jugadores['ana'] = jugador('ana', 0, 5, 'Ana'); b.jugadores['ana'] = jugador('ana', 0, 9, 'Falsa'); b.jugadores['leo'] = jugador('leo', 1, 2, 'Leo');
    expect(mezcla(a, b, 'ana')).toBe(true); expect(a.jugadores['ana'].nick).toBe('Ana'); expect(a.jugadores['leo'].nick).toBe('Leo'); expect(mezcla(a, b, 'ana')).toBe(false);
  });
  it('un trato aceptado llega aunque la otra copia siga en la propuesta', () => {
    const a = salaNueva(u), b = salaNueva(u); propone(a, 'ana', 'leo', 2); mezcla(b, a, 'leo'); contesta(b, 'ana', 'leo', true); expect(b.tratos['ana_leo'].nivel).toBe(1); contesta(b, 'leo', 'ana', true); mezcla(a, b, 'ana'); expect(a.tratos['ana_leo'].nivel).toBe(2);
  });
  it('descarta lo que llega mal formado o de otro universo', () => {
    const s = salaNueva(u); ocupa(s, 'leo'); s.jugadores['leo'] = jugador('leo', 0, 1);
    expect(leeSala(s, u.codigo)?.jugadores['leo'].nick).toBe('leo'); expect(leeSala(s, 'OTRO-AAAAA')).toBeNull(); expect(leeSala('hola', u.codigo)).toBeNull();
    const malo = { ...s, jugadores: { leo: { ...jugador('leo', 0, 1), reclamos: [{ planeta: 9999, desde: 1 }] } } }; expect(leeSala(malo, u.codigo)?.jugadores).toEqual({});
  });
});
