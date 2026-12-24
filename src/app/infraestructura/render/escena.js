import * as T from 'three';
import { NAVES, TIPOS } from '../../dominio/catalogo';
import { BIOMAS } from './biomas.js';
import { creaFugaz, vistaPlaneta } from './planeta.js';

// Un lienzo, un renderizador: al cambiar de universo se rehacen las escenas, no el contexto gráfico.
const renderizadores = new WeakMap();
const CALIDAD = {
  ligeros: { px: 1, sombra: 0, plantas: 0.4, cesped: 8000, mapa: 1024, malla: 60, nubes: 8 },
  normales: { px: 1.6, sombra: 2048, plantas: 0.8, cesped: 30000, mapa: 1536, malla: 96, nubes: 16 },
  altos: { px: 2, sombra: 3072, plantas: 1, cesped: 52000, mapa: 2048, malla: 120, nubes: 24 },
};

/** Dibuja una partida. Solo lee de `S`; no decide reglas. */
export function creaEscena(cv, S, calidad = 'normales') {
  const op = { ...CALIDAD[calidad] }, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, corta = new AbortController(), oye = { signal: corta.signal };
  let ren = renderizadores.get(cv); if (!ren) { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); renderizadores.set(cv, ren); } ren.setPixelRatio(Math.min(devicePixelRatio, op.px));
  ren.shadowMap.enabled = op.sombra > 0; if (!op.sombra) op.sombra = 512; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  const cam = new T.PerspectiveCamera(38, 1, .02, 400), C = (c) => new T.Color(c), M = {}, V = (x, y, z) => new T.Vector3(x, y, z);
  const mat = (c, em = 0) => M[c + em] ||= new T.MeshStandardMaterial({ color: c, roughness: .72, emissive: em ? c : '#000', emissiveIntensity: em });
  const pon = (g, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // Suaviza las normales entre caras que forman menos de «gr» grados; las aristas marcadas se conservan
  const alisa = (g0, gr) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, lim = Math.cos(gr * Math.PI / 180), M = new Map(), k = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`, o = n.array.slice(); for (let i = 0; i < p.count; i++) { const c = k(i); (M.get(c) || M.set(c, []).get(c)).push(i); } for (const l of M.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (o[i * 3] * o[j * 3] + o[i * 3 + 1] * o[j * 3 + 1] + o[i * 3 + 2] * o[j * 3 + 2] >= lim - 1e-6) { x += o[j * 3]; y += o[j * 3 + 1]; z += o[j * 3 + 2]; } const d = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / d, y / d, z / d); } return g; };
  const canto = () => { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .13 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) + .09 * Math.sin(v.y * 4.3 + v.x * 2); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } return alisa(g, 180); };
  const G = { caja: new T.BoxGeometry(1, 1, 1), cil: new T.CylinderGeometry(1, 1, 1, 22), cono: new T.ConeGeometry(1, 1, 20), bola: new T.SphereGeometry(1, 18, 12), cup: new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.5708), piedra: canto(), copa: new T.IcosahedronGeometry(1, 2), aro: new T.TorusGeometry(1, .09, 8, 36), oct: new T.OctahedronGeometry(1), tejado: alisa(new T.CylinderGeometry(.01, .72, 1, 4, 1).rotateY(.785), 40), cap: new T.CapsuleGeometry(1, 1.6, 12, 30).rotateX(1.5708) };
  const luzV = '#ffe3a1', blanco = '#f7f3ec', tinta = '#24454c', coral = '#ff7d5c', menta = '#5cc8c0', manteca = '#ffd77a';

  // Fondo: nebulosa pintada una sola vez y estrellas
  function fondo() {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#050d24'; x.fillRect(0, 0, 2048, 1024); let q = 9; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
    const nubes = [['#17418f', 60, .17], ['#5b3fa8', 44, .13], ['#1b7fb4', 38, .11], ['#c2587e', 16, .1]];
    for (const [col, n, a] of nubes) { const cx = r() * 2048; for (let i = 0; i < n; i++) { const px = cx + (r() - .5) * 1700, py = 512 + (r() - .5) * 1100, R = 60 + r() * 190; for (const d of [-2048, 0, 2048]) { const g = x.createRadialGradient(px + d, py, 0, px + d, py, R); g.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, 0)); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(px + d - R, py - R, R * 2, R * 2); } } }
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; return t;
  }
  const cielo = fondo();

  // Estrellas con parpadeo y una franja más densa, como una vía láctea
  const estrellas = () => { const N = 11000, a = new Float32Array(N * 3), c = new Float32Array(N * 3), z = new Float32Array(N * 2), k = C(), eje = V(.5, .78, -.38).normalize(), v = V(); for (let i = 0; i < N; i++) { v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); if (i % 5 < 2) v.addScaledVector(eje, -v.dot(eje) * (.72 + Math.random() * .28)).normalize(); v.multiplyScalar(150).toArray(a, i * 3); const g = Math.random(), s = g > .992 ? 6.5 + Math.random() * 3 : g > .93 ? 3.3 + Math.random() * 1.6 : 1.3 + Math.random() * 1.2; k.set(['#ffffff', '#ffe6bd', '#bdeef0', '#ffd0c4', '#cfd8ff'][i % 5]).multiplyScalar(s > 3 ? 1 : .35 + Math.random() * .65).toArray(c, i * 3); z.set([s, Math.random() * 6.28], i * 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('z', new T.BufferAttribute(z, 2)); const u = { t: { value: 0 }, r: { value: ren.getPixelRatio() } }, o = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 color;attribute vec2 z;uniform float t,r;varying vec3 c;varying float s;void main(){s=z.x;c=color*(.78+.22*sin(t*(.6+z.y*.25)+z.y*7.));gl_PointSize=z.x*r*(z.x>6.?1.9:1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;varying float s;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,.12,d);if(s>6.){float x=max(0.,1.-abs(p.x)*2.)*max(0.,1.-abs(p.y)*26.)+max(0.,1.-abs(p.y)*2.)*max(0.,1.-abs(p.x)*26.);a=smoothstep(.2,.04,d)+x*.7+smoothstep(.5,0.,d)*.18;}gl_FragColor=vec4(c*a,1.);}' })); o.frustumCulled = false; o.renderOrder = -2; o.userData.tic = (t) => { u.t.value = t; }; return o; };
  const punto = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();

  // Naves: morro hacia +Z
  function nave(id, col = coral) {
    const g = new T.Group(), b = mat(blanco), a = mat(col), v = mat('#8fe0ee', .35), f = mat('#ffc46b', 1.2), o = mat(tinta);
    const motor = (x, y, z, s) => { pon(g, G.cil, o, x, y, z, s, s * .9, s, 1.5708); pon(g, G.cono, f, x, y, z - s * 1.3, s * .72, s * 2.1, s * .72, -1.5708); };
    if (id === 'capsula') { pon(g, G.cap, b, 0, 0, 0, .5, .5, .42); pon(g, G.bola, v, 0, .3, .32, .28, .24, .34); pon(g, G.aro, a, 0, 0, -.12, .52, .52, 1.2); for (const s of [-1, 1]) pon(g, G.caja, a, s * .58, -.08, -.42, .34, .08, .42, 0, s * .4); motor(0, 0, -.85, .26); }
    if (id === 'lanzadera') { pon(g, G.cap, b, 0, 0, .1, .46, .46, .72); pon(g, G.bola, v, 0, .24, .95, .3, .24, .42); for (const s of [-1, 1]) { pon(g, G.caja, a, s * .72, -.12, -.42, .92, .09, .7, 0, s * .42); motor(s * .52, -.02, -.9, .2); } pon(g, G.caja, a, 0, .55, -.82, .09, .62, .5, -.35); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) pon(g, G.bola, mat(luzV, 1), s * .43, .1, .45 - i * .34, .07); }
    if (id === 'carguero') { pon(g, G.caja, mat('#d9e4de'), 0, .02, -.3, .34, .3, 2.7); [col, manteca, menta].forEach((c, i) => { for (const s of [-1, 1]) pon(g, G.caja, mat(c), s * .46, 0, .55 - i * .82, .54, .62, .7); }); pon(g, G.cap, b, 0, .12, 1.42, .46, .46, .32); pon(g, G.bola, v, 0, .36, 1.6, .3, .22, .3); for (const s of [-1, 1]) motor(s * .4, 0, -1.72, .27); pon(g, G.cil, o, 0, .62, 1.2, .03, .5, .03); pon(g, G.bola, mat(coral, 1), 0, .9, 1.2, .07); }
    if (id === 'crucero') { pon(g, G.cap, b, 0, 0, 0, .52, .5, 1.05); pon(g, G.cap, a, 0, -.16, -.05, .55, .42, .98); pon(g, G.cup, mat('#bfeee6', .15), 0, .3, .1, .46, .5, .95); for (const [x, z] of [[0, .5], [.12, .1], [-.12, -.25]]) pon(g, G.copa, mat('#66b27a'), x, .56, z, .17); pon(g, G.aro, mat(manteca), 0, 0, -.6, 1.0, 1.0, 1.3); for (const s of [-1, 1]) { pon(g, G.caja, b, s * .74, 0, -.6, .5, .08, .22); motor(s * .98, 0, -.8, .19); } motor(0, 0, -1.75, .3); }
    if (id === 'arca') { pon(g, G.cil, b, 0, -.1, 0, .95, .34, 1.5); pon(g, G.cil, a, 0, -.34, 0, .8, .24, 1.3); pon(g, G.cup, mat('#bfeee6', .15).clone(), 0, .06, 0, .84, .74, 1.36).material.setValues({ transparent: true, opacity: .32 }); [[-.3, .5, coral], [.25, .3, menta], [-.2, -.3, manteca], [.3, -.5, '#e58fc0'], [0, .85, manteca]].forEach(([x, z, c]) => { pon(g, G.caja, b, x, .2, z, .22, .28, .22); pon(g, G.tejado, mat(c), x, .43, z, .24, .2, .24); }); for (const [x, z] of [[.05, 0], [-.45, .1], [.5, .02], [.1, -.8]]) pon(g, G.copa, mat('#66b27a'), x, .22, z, .15); pon(g, G.aro, mat(luzV, .7), 0, -.12, 0, .98, 1.53, .6, 1.5708); for (const s of [-.45, 0, .45]) motor(s, -.15, -1.6, .23); }
    return g;
  }

  const vp = vistaPlaneta({ T, S, op, alisa, ren, mat, pon, G, C, V, nave, cielo, estrellas, quieto });

  // Galaxia
  const N = S.planetas.length, FR = S.radio / 13.82, ga = new T.Scene(), astrosG = estrellas(), fugazG = creaFugaz(T, ga, quieto), uG = { t: { value: 0 }, sol: { value: V(-6, 9, 6).normalize() } }; ga.background = cielo; ga.add(astrosG); ga.add(new T.HemisphereLight('#a9d8ea', '#6a5478', .85)); { const l = new T.DirectionalLight('#fff0d8', 3); l.position.copy(uG.sol.value); ga.add(l); }
  // Brazos de polvo, nebulosas y núcleo: capas aditivas por debajo de los planetas
  { const N = Math.round(14000 * Math.min(1, op.plantas + .1)), a = new Float32Array(N * 3), c = new Float32Array(N * 3), z = new Float32Array(N), k = C(), pal = ['#ffd9a8', '#f3a08e', '#7fd4cf', '#ffffff', '#b9a4f0']; for (let i = 0; i < N; i++) { const br = i % 3, r = 16.5 * FR * Math.pow(Math.random(), .62), an = br * 2.094 + r / FR * .33 + (Math.random() - .5) * (1.5 - r / FR * .055), d = (Math.random() - .5) * 1.4; a.set([Math.cos(an) * r + d, -1.5 + (Math.random() - .5) * 1.4, Math.sin(an) * r + d], i * 3); k.set(pal[r < 4 * FR ? i % 2 : i % 5]).multiplyScalar(.35 + Math.random() * .65).toArray(c, i * 3); z[i] = Math.random() < .03 ? 2.6 : .7 + Math.random() * .9; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('z', new T.BufferAttribute(z, 1)); ga.add(new T.Points(g, new T.ShaderMaterial({ uniforms: { t: uG.t, r: { value: ren.getPixelRatio() } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 color;attribute float z;uniform float t,r;varying vec3 c;void main(){c=color*(.7+.3*sin(t*(.5+z*.4)+position.x*9.+position.z*7.));vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=r*z*clamp(26./-q.z,1.,3.);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.1,d)*.8,1.);}' })));
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 128; const x = cv2.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, '#ffffff70'); gr.addColorStop(1, '#ffffff00'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const tn = new T.CanvasTexture(cv2), nube = (px, pz, y, s, col, o) => { const m = new T.Mesh(new T.PlaneGeometry(s, s * .7).rotateX(-1.5708).rotateY(px), new T.MeshBasicMaterial({ map: tn, color: col, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(px, y, pz); ga.add(m); };
    nube(0, 0, -2, 15 * FR, '#5f8dff', .3); nube(0, 0, -1.7, 6 * FR, '#dbe6ff', .26); for (let i = 0; i < 27; i++) { const r = (3.5 + (i % 9) * 1.55) * FR, an = (i % 3) * 2.094 + r / FR * .33 + (Math.random() - .5) * .5; nube(Math.cos(an) * r, Math.sin(an) * r, -2.4 - Math.random(), (6 + Math.random() * 6) * Math.sqrt(FR), ['#2476c4', '#8a4fb8', '#3f55c9', '#c25f86'][(i * 5 + 1) % 4], .2 + Math.random() * .12); } }
  // Planetas del mapa: los mismos biomas que la vista de planeta, con nubes, atmósfera y luces de ciudad en la cara de noche
  const TB = Object.keys(TIPOS), pal = (f) => ({ value: TB.map((k) => C(f(BIOMAS[k]))) }), uP = { ...uG, b0: pal((b) => b.mar[0]), b1: pal((b) => b.mar[1]), b2: pal((b) => b.orilla), b3: pal((b) => b.suelo[0]), b4: pal((b) => b.suelo[1]), b5: pal((b) => b.musgo), b6: pal((b) => b.roca), b7: pal((b) => b.cumbre), b8: pal((b) => b.cielo[0]), nv: { value: TB.map((k) => ({ bosque: .47, oceano: .56, arena: .3, hielo: .44, brasa: .4, bruma: .43 })[k]) }, lv: { value: TB.map((k) => BIOMAS[k].lava || 0) } };
  const gBola = new T.SphereGeometry(1, 26, 16), aB = new Float32Array(N), aO = new Float32Array(N), atO = new T.InstancedBufferAttribute(aO, 1); S.planetas.forEach((p, i) => { aB[i] = TB.indexOf(p.tipo); }); gBola.setAttribute('iB', new T.InstancedBufferAttribute(aB, 1)); gBola.setAttribute('iO', atO);
  function piel() { const m = new T.MeshStandardMaterial({ roughness: .85 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uP);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iB,iO;varying vec3 vQ;varying float vS,vO;flat varying int vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;vB=int(iB+.5);vO=iO;vS=instanceMatrix[3].x*3.7+instanceMatrix[3].z*5.3;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vQ;varying float vS,vO;flat varying int vB;uniform float t;uniform vec3 sol,b0[6],b1[6],b2[6],b3[6],b4[6],b5[6],b6[6],b7[6],b8[6];uniform float nv[6],lv[6];
      float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `
      float gi=t*.05+vS,cg=cos(gi),sg=sin(gi);vec3 qr=vec3(vQ.x*cg-vQ.z*sg,vQ.y,vQ.x*sg+vQ.z*cg),q=qr*1.2+vS;
      float w=nn(q)*.62+nn(q*2.3+9.)*.29+nn(q*5.1)*.09,h=w-nv[vB],m2=nn(q*1.5+31.);
      vec3 agua=mix(b0[vB],b1[vB],smoothstep(-.16,-.01,h)),tie=mix(b3[vB],b4[vB],smoothstep(.35,.65,nn(q*2.+5.)));
      tie=mix(tie,b5[vB],smoothstep(.55,.62,m2));tie=mix(b2[vB],tie,smoothstep(.01,.045,h));tie=mix(tie,b6[vB],smoothstep(.17,.21,h));tie=mix(tie,b7[vB],smoothstep(.235,.26,h));
      float seco=smoothstep(-.006,.006,h);vec3 cc=mix(agua,tie,seco);float nb=smoothstep(.66,.76,nn(q*vec3(1.7,3.4,1.7)+vec3(t*.03,0.,40.)));cc=mix(cc,vec3(1.),nb*.72*(1.-lv[vB]*.8));diffuseColor.rgb=cc;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float luzS=dot(vQ,sol),noc=smoothstep(.12,-.25,luzS);vec3 gp=qr*10.;float pu=smoothstep(.55,.78,nn(gp))*smoothstep(.45,.6,nn(qr*4.+vS));
      totalEmissiveRadiance+=vec3(1.,.55,.2)*pu*noc*seco*vO*1.3+agua*lv[vB]*(1.-seco)*.75;
      totalEmissiveRadiance+=b8[vB]*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6)*(.12+.75*smoothstep(-.3,.5,luzS));`); }; return m; }
  const px = (p) => V(p.x, p.h, p.y), bolas = new T.InstancedMesh(gBola, piel(), N), aros = new T.InstancedMesh(new T.TorusGeometry(1.75, .055, 6, 48).rotateX(1.5708), new T.MeshBasicMaterial(), N), m4 = new T.Matrix4(), q0 = new T.Quaternion(), qi = new T.Quaternion().setFromEuler(new T.Euler(.32, 0, .22));
  const gAire = new T.SphereGeometry(1, 18, 12), aire = new T.InstancedMesh(gAire, new T.ShaderMaterial({ uniforms: uP, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'attribute float iB;uniform vec3 b8[6];varying vec3 n,p,w,c;void main(){c=b8[int(iB+.5)];w=position;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);p=q.xyz;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 sol;varying vec3 n,p,w,c;void main(){float d=abs(dot(normalize(n),normalize(p)));gl_FragColor=vec4(c,1.)*pow(d*1.35,2.4)*.75*(.2+.8*smoothstep(-.4,.4,dot(normalize(w),sol)));}' }), N); gAire.setAttribute('iB', gBola.attributes.iB);
  S.planetas.forEach((p, i) => { bolas.setMatrixAt(i, m4.compose(px(p), q0, V(p.t, p.t, p.t))); aire.setMatrixAt(i, m4.compose(px(p), q0, V(1, 1, 1).multiplyScalar(p.t * 1.3))); }); for (const o of [bolas, aire, aros]) { o.frustumCulled = false; ga.add(o); }
  const LADO = 32, tc = document.createElement('canvas'); tc.width = tc.height = 2048; const tx = tc.getContext('2d'), bc = document.createElement('canvas'), bx = (bc.width = bc.height = 2048, bc.getContext('2d')), tt = new T.CanvasTexture(tc); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 4; const suelo = new T.Mesh(new T.PlaneGeometry(LADO, LADO).rotateX(-1.5708), new T.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); suelo.position.y = -.42; ga.add(suelo);
  const u = (v) => (v / LADO + .5) * 2048; let alcance = 0;
  function territorio() {
    tx.clearRect(0, 0, 2048, 2048);
    // Territorio: relleno tenue y una frontera fina que une los planetas de cada jugador
    const zona = (c, r, a) => { for (const j of S.jug) { c.globalAlpha = j.id === 0 || j.rel === 4 ? Math.min(1, a * 1.8) : a; c.fillStyle = j.col; c.beginPath(); for (const p of S.planetas) if (p.de === j.id) { const R = r * (p.natal ? 1.25 : 1) * 64; c.moveTo(u(p.x) + R, u(p.y)); c.arc(u(p.x), u(p.y), R, 0, 6.2832); } c.fill(); } }; zona(tx, .92, .1); zona(tx, .6, .07);
    bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 2048, 2048); zona(bx, .92, .55); bx.globalCompositeOperation = 'destination-out'; zona(bx, .87, 1); zona(bx, .87, 1); tx.globalAlpha = .9; tx.drawImage(bc, 0, 0); tx.globalAlpha = 1;
    if (alcance) { const f = new Path2D(); for (const p of S.mios()) { f.moveTo(u(p.x) + alcance * 64, u(p.y)); f.arc(u(p.x), u(p.y), alcance * 64, 0, 6.2832); } tx.fillStyle = 'rgba(255,255,255,.07)'; tx.fill(f); tx.save(); tx.strokeStyle = 'rgba(255,255,255,.85)'; tx.lineWidth = 5; tx.setLineDash([16, 13]); const fuera = new Path2D(); fuera.rect(0, 0, 2048, 2048); for (const p of S.mios()) { tx.save(); for (const o of S.mios()) if (o !== p) { const c = new Path2D(); c.rect(0, 0, 2048, 2048); c.arc(u(o.x), u(o.y), alcance * 64, 0, 6.2832); tx.clip(c, 'evenodd'); } tx.beginPath(); tx.arc(u(p.x), u(p.y), alcance * 64, 0, 6.2832); tx.stroke(); tx.restore(); } tx.restore(); }
    const red = S.mios(), h = red.find((p) => p.natal); tx.setLineDash([4, 9]); tx.lineCap = 'round'; tx.lineWidth = 4; tx.strokeStyle = '#ffb59f'; for (const p of red) if (p !== h) { tx.beginPath(); tx.moveTo(u(h.x), u(h.y)); tx.lineTo(u(p.x), u(p.y)); tx.stroke(); } tx.setLineDash([]); tt.needsUpdate = true;
    S.planetas.forEach((p, i) => { const s = p.de < 0 ? 0 : p.t; aros.setMatrixAt(i, m4.compose(px(p), qi, V(s, s, s))); aros.setColorAt(i, C(p.de < 0 ? '#fff' : S.jug[p.de].col)); }); S.planetas.forEach((p, i) => { aO[i] = p.de < 0 ? 0 : p.natal ? 1.3 : .8; }); atO.needsUpdate = true; aros.instanceMatrix.needsUpdate = true; aros.instanceColor.needsUpdate = true;
  }
  const marca = new T.Mesh(new T.TorusGeometry(1, .06, 6, 48).rotateX(1.5708), new T.MeshBasicMaterial({ color: '#fff' })); marca.visible = false; ga.add(marca);
  const vivos = new Map(), arco = (a, b, k) => { const p = a.clone().lerp(b, k); p.y += Math.sin(k * Math.PI) * a.distanceTo(b) * .16; return p; };
  function vuelos() {
    const hay = new Set();
    for (const v of S.vuelos) { hay.add(v.id); let o = vivos.get(v.id); const a = px(v.o), b = px(v.a);
      if (!o) { const col = S.jug[v.de].col, n = nave(v.nave.id, col); n.traverse((m) => { m.castShadow = m.receiveShadow = false; }); n.scale.setScalar(v.de ? .1 : .17); const pts = []; for (let i = 0; i <= 40; i++) pts.push(arco(a, b, i / 40)); const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: col, dashSize: .12, gapSize: .09, transparent: true, opacity: v.de ? .32 : 1 })); l.computeLineDistances(); ga.add(n, l); vivos.set(v.id, o = { n, l }); }
      const k = Math.min(1, Math.max(0, (S.t - v.sale) / (v.llega - v.sale))); o.n.position.copy(arco(a, b, k)); o.n.lookAt(arco(a, b, Math.min(1.02, k + .02))); }
    for (const [id, o] of vivos) if (!hay.has(id)) { ga.remove(o.n, o.l); o.l.geometry.dispose(); o.l.material.dispose(); vivos.delete(id); }
  }

  // Cámara
  const hp = S.jug[0].natal, vista = { m: 'planeta', yaw: .12, pit: .3, d: 4.1, dd: 6.5, x: hp.x, y: hp.y, D: 11, ox: 0, oy: 0, ax: 0, ay: 0, fx: null }; let W = 1, H = 1;
  const mide = () => { W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; }; addEventListener('resize', mide, oye); mide();
  const dedos = new Map(); let mov = 0, pin = 0; const api = { vp };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, e); if (dedos.size === 1) mov = 0; pin = 0; }, oye);
  cv.addEventListener('pointermove', (e) => { const a = dedos.get(e.pointerId); if (!a) return; const dx = e.clientX - a.clientX, dy = e.clientY - a.clientY; dedos.set(e.pointerId, e); mov += Math.abs(dx) + Math.abs(dy);
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (pin) zoom(pin / d); pin = d; return; }
    if (vista.m === 'planeta') { vista.sigue = null; const k = .0004 + .0046 * Math.min(1, Math.max(0, (vista.d - 1.1) / 2.7)); vista.yaw -= dx * k; vista.pit = Math.max(-1.15, Math.min(1.25, vista.pit + dy * k)); } else { const k = vista.D * .0011 * 900 / H; vista.x -= dx * k; vista.y -= dy * k * 1.2; vista.fx = null; lim(); } }, oye);
  const suelta = (e) => { if (e.type === 'pointerup' && mov < 7 && dedos.size === 1 && vista.m === 'galaxia') toca(e); dedos.delete(e.pointerId); pin = 0; }; cv.addEventListener('pointerup', suelta, oye); cv.addEventListener('pointercancel', suelta, oye);
  const lim = () => { vista.x = Math.max(-S.radio - 1, Math.min(S.radio + 1, vista.x)); vista.y = Math.max(-S.radio - 1, Math.min(S.radio + 1, vista.y)); }, zoom = (k) => { if (vista.m === 'planeta') vista.d = Math.max(1.13, Math.min(7.5, 1 + (vista.d - 1) * k)); else vista.D = Math.max(4.5, Math.min(40 * Math.max(.5, FR), vista.D * k)); };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false, ...oye });
  const proy = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
  function toca(e) { let m = null, md = 26; for (const p of S.planetas) { const [x, y, z] = proy(px(p)), d = Math.hypot(x - e.clientX, y - e.clientY); if (z < 1 && d < md) { md = d; m = p; } } api.alTocar && api.alTocar(m); }
  // Baja la carga en caliente si el dispositivo no llega
  const aligera = () => { if (op.px === 1 && !ren.shadowMap.enabled) return false; op.px = 1; ren.setPixelRatio(1); ren.shadowMap.enabled = false; vp.nubes.apaga(); mide(); for (const e of [vp.escena, ga]) e.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; if (o.isInstancedMesh && o !== bolas && o !== aire && o !== aros) o.count = Math.ceil(o.count * .5); }); return true; };
  const cierra = () => { corta.abort(); for (const e of [vp.escena, ga]) e.traverse((o) => { o.geometry?.dispose?.(); if (o.material) for (const m of [o.material].flat()) { m.map?.dispose?.(); m.dispose?.(); } }); cielo.dispose(); };
  let ultimo = -1, reloj = 0;
  Object.assign(api, { vista, zoom, aligera, cierra, construye: vp.construye, proy, px, SIT: vp.SIT, cam, nave, refresca() { ultimo = -1; }, alcance(a) { if (a !== alcance) { alcance = a; ultimo = -1; } }, elige(p) { marca.visible = !!p; if (p) { marca.position.copy(px(p)); marca.scale.setScalar(p.t * 2.6); } }, ve(p) { vista.fx = p; },
    frame(dt) { if (!quieto) reloj += dt; const f = 1 - Math.exp(-dt * 6); vista.ax += (vista.ox - vista.ax) * f; vista.ay += (vista.oy - vista.ay) * f; if (Math.abs(vista.ax) + Math.abs(vista.ay) > .5) cam.setViewOffset(W, H, vista.ax, vista.ay, W, H); else cam.clearViewOffset(); const vert = W < H ? 1.5 : 1;
      if (vista.m === 'planeta') { vista.dd += (vista.d - vista.dd) * f * .7; if (vista.sigue) { const p = vista.sigue.g.position, dy = ((Math.atan2(p.x, p.z) - vista.yaw + 9.4248) % 6.2832) - 3.1416; vista.yaw += dy * f; vista.pit += (Math.asin(p.y / p.length()) - vista.pit) * f; } vp.frame(cam, { ...vista, d: vista.dd }, dt, reloj, vert); }
      else { if (vista.fx) { vista.x += (vista.fx.x - vista.x) * f; vista.y += (vista.fx.y - vista.y) * f; } if (ultimo !== S.cambio) { territorio(); ultimo = S.cambio; } vuelos(); const D = vista.D * (W < H ? 1.25 : 1); uG.t.value = reloj; astrosG.userData.tic(reloj); { const q = Math.min(1, Math.max(0, (D - 4.5) / 16)), e = .62 + .42 * q * (2 - q); cam.position.set(vista.x, D * Math.sin(e), vista.y + D * Math.cos(e)); } cam.lookAt(vista.x, 0, vista.y); cam.updateMatrixWorld(); fugazG(cam, dt, 0); if (marca.visible) marca.rotation.y = reloj; cam.updateMatrixWorld(); ren.render(ga, cam); } } });
  return api;
}

let fotos = null;
/** Retratos de las naves para el hangar: el mismo modelo que vuela por el mapa. */
export function retratos(nave) {
  if (fotos) return fotos; const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(480, 300); const s = new T.Scene(), c = new T.PerspectiveCamera(28, 1.6, .1, 50); c.position.set(5.6, 3.1, 5.4); c.lookAt(0, 0, 0); s.add(new T.HemisphereLight('#e8fbf8', '#8a5a62', 1.7)); const l = new T.DirectionalLight('#fff0d8', 3); l.position.set(3, 6, 4); s.add(l); fotos = {};
  for (const n of NAVES) { const g = nave(n.id); s.add(g); g.scale.setScalar({ capsula: 1.7, lanzadera: 1.4, carguero: 1.12, crucero: 1.12, arca: 1.12 }[n.id]); r.render(s, c); fotos[n.id] = r.domElement.toDataURL(); s.remove(g); } r.dispose(); r.forceContextLoss(); return fotos;
}
