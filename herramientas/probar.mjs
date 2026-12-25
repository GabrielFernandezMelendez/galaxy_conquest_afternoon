// Abre el juego en modo prueba, sin internet y sin tocar la partida publicada.
// Uso: npm run probar:recursos | probar:planetas | probar:batalla | probar:doctrina | probar:tutorial
import { spawn } from 'node:child_process';
import { connect } from 'node:net';
const modo = process.argv[2] ?? 'recursos', MODOS = ['recursos', 'planetas', 'batalla', 'guerra', 'doctrina', 'tutorial', 'pasos'], PUERTO = 4310, url = `http://localhost:${PUERTO}/?probar=${modo}`;
if (!MODOS.includes(modo)) { console.error('Modo desconocido. Usa: ' + MODOS.join(', ')); process.exit(1); }
const vivo = () => new Promise((si) => { const s = connect(PUERTO, 'localhost'); s.once('connect', () => { s.destroy(); si(true); }); s.once('error', () => si(false)); });
const abre = () => { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => undefined).unref(); console.log('\n  Abierto en ' + url + '\n  Para cerrar: Ctrl + C\n'); };
if (await vivo()) { abre(); } else {
  const ng = spawn(process.execPath, ['node_modules/@angular/cli/bin/ng.js', 'serve', '--port', String(PUERTO)], { stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, NG_CLI_ANALYTICS: 'false' } });
  ng.on('exit', (c) => process.exit(c ?? 0)); process.on('SIGINT', () => ng.kill()); while (!(await vivo())) await new Promise((r) => setTimeout(r, 400)); abre();
}
