import { BIOMAS } from './biomas.js';

// Mundos del mapa: cada planeta es una miniatura del que se pisa, con relieve, nieve, bosques, nubes y casas de su dueño.
// Todo sale de la misma función de altura en el sombreador, así árboles y casas se posan solos en tierra firme.
const ALTURA = `
  uniform float nv[6];
  float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float alt(vec3 d,float s,int b){vec3 q=d*1.35+s;return nn(q)*.62+nn(q*2.3+9.)*.27+nn(q*5.3)*.11-nv[b];}
  float sube(float h){return h<0.?0.:.012+.19*pow(smoothstep(.02,.36,h),1.9);}
  vec3 gira(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);}`;

export function creaMundos(T, { planetas, pos, uG, op, azar }) {
  const N = planetas.length, TB = Object.keys(BIOMAS), C = (c) => new T.Color(c), pal = (f) => ({ value: TB.map((k) => C(f(BIOMAS[k]))) }), grupo = new T.Group(), muchos = N > 200;
  const U = { ...uG, b0: pal((b) => b.mar[0]), b1: pal((b) => b.mar[1]), b2: pal((b) => b.orilla), b3: pal((b) => b.suelo[0]), b4: pal((b) => b.suelo[1]), b5: pal((b) => b.musgo), b6: pal((b) => b.roca), b7: pal((b) => b.cumbre), b8: pal((b) => b.cielo[0]),
    nv: { value: TB.map((k) => ({ bosque: .42, oceano: .51, arena: .34, hielo: .45, brasa: .43, bruma: .45 })[k]) }, lv: { value: TB.map((k) => BIOMAS[k].lava || 0) } };
  const bio = planetas.map((p) => TB.indexOf(p.tipo)), sem = planetas.map((p) => { const v = pos(p); return ((v.x * 3.7 + v.z * 5.3) % 40 + 40) % 40; });
  const atributo = (g, n, a, k) => { const b = new T.InstancedBufferAttribute(a, k); g.setAttribute(n, b); return b; };
  /** Una malla repetida con datos propios: centro y radio (iC), bioma, semilla y dueño (iB) */
  const repite = (g0, n, mat, orden = 0) => { const g = new T.InstancedBufferGeometry(); g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.instanceCount = n; const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = orden; grupo.add(m); return g; };
  const cen = new Float32Array(N * 4), dat = new Float32Array(N * 3); planetas.forEach((p, i) => { const v = pos(p); cen.set([v.x, v.y, v.z, p.t], i * 4); dat.set([bio[i], sem[i], 0], i * 3); });
  const CAB = 'attribute vec4 iC;attribute vec3 iB;uniform float t;' + ALTURA, giro = (s) => `(t*.05+${s})`;

  // ---- Suelo: relieve en los vértices y luz de detalle por píxel
  const suelo = new T.MeshStandardMaterial({ roughness: .8 }); suelo.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CAB + 'varying vec3 vQ;varying float vS,vO;flat varying int vB;').replace('#include <begin_vertex>', `vB=int(iB.x+.5);vS=iB.y;vO=iB.z;vQ=normalize(position);
      vec3 transformed=iC.xyz+vQ*iC.w*(1.+sube(alt(gira(vQ,${giro('vS')}),vS,vB)));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float t;uniform vec3 sol,b0[6],b1[6],b2[6],b3[6],b4[6],b5[6],b6[6],b7[6],b8[6];uniform float lv[6];varying vec3 vQ;varying float vS,vO;flat varying int vB;' + ALTURA)
      .replace('#include <color_fragment>', `
      vec3 Nq=normalize(vQ),qr=gira(Nq,${giro('vS')}),q=qr*1.35+vS;float h=alt(qr,vS,vB),seco=smoothstep(-.004,.006,h),lej=smoothstep(.02,.004,fwidth(h));
      vec3 e=vec3(.03,0.,0.),gr=vec3(sube(alt(qr+e.xyy,vS,vB)),sube(alt(qr+e.yxy,vS,vB)),sube(alt(qr+e.yyx,vS,vB)))-sube(h);gr=gira(gr/.03,-${giro('vS')});gr-=Nq*dot(gr,Nq);
      vec3 agua=mix(b0[vB],b1[vB],smoothstep(-.15,-.005,h));float orla=smoothstep(-.022,-.008,h)*(1.-seco)*(1.-lv[vB]);agua=mix(agua,vec3(1.),orla*.45);
      vec3 tie=mix(b3[vB],b4[vB],smoothstep(.35,.65,nn(q*2.6+5.)));tie=mix(tie,b5[vB],smoothstep(.56,.62,nn(q*1.7+31.)));tie*=.93+.14*nn(q*13.);
      tie=mix(b2[vB],tie,smoothstep(.006,.022,h));tie=mix(tie,b6[vB],smoothstep(.19,.22,h+length(gr)*.012));tie=mix(tie,b7[vB],smoothstep(.245,.265,h+(nn(q*7.)-.5)*.05));
      vec3 cc=mix(agua,tie,seco);float so=smoothstep(.56,.74,nn(gira(Nq+sol*.12,t*.035+vS)*vec3(2.2,4.2,2.2)+vS));cc*=1.-.22*so*seco;diffuseColor.rgb=cc;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.28,.9,seco);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(mat3(viewMatrix)*normalize(Nq-gr*1.5*seco)),nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float luzS=dot(Nq,sol),noc=smoothstep(.12,-.25,luzS),pu=smoothstep(.55,.78,nn(qr*11.))*smoothstep(.45,.6,nn(qr*4.+vS));
      totalEmissiveRadiance+=vec3(1.,.6,.25)*pu*noc*seco*vO*1.2+agua*lv[vB]*(1.-seco)*.8+cc*.05;
      totalEmissiveRadiance+=b8[vB]*pow(1.-clamp(dot(normalize(mat3(viewMatrix)*Nq),normalize(vViewPosition)),0.,1.),2.8)*(.1+.7*smoothstep(-.3,.5,luzS));`); };
  const gS = repite(new T.IcosahedronGeometry(1, muchos ? 6 : op.plantas < .5 ? 8 : 12), N, suelo); atributo(gS, 'iC', cen, 4); const dS = atributo(gS, 'iB', dat, 3);

  // ---- Nubes bajas, con cuerpo, que se mueven algo más despacio que el suelo
  const gN = repite(new T.IcosahedronGeometry(1, 5), N, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: CAB + 'uniform float lv[6];varying vec3 q;varying float s,l,ve;void main(){q=normalize(position);s=iB.y;l=lv[int(iB.x+.5)];vec4 pv=modelViewMatrix*vec4(iC.xyz+q*iC.w*1.13,1.);ve=dot(normalize(normalMatrix*q),-normalize(pv.xyz));gl_Position=projectionMatrix*pv;}', fragmentShader: 'uniform float t;uniform vec3 sol;varying vec3 q;varying float s,l,ve;' + ALTURA + `
    float nu(vec3 d){vec3 p=gira(d,t*.035+s)*vec3(2.2,4.2,2.2)+s;return nn(p)*.7+nn(p*2.4)*.22+nn(p*5.2)*.08;}
    void main(){vec3 n=normalize(q);float a=nu(n),b=nu(n+sol*.09),k=smoothstep(.585,.7,a)*smoothstep(.02,.4,ve);float d=smoothstep(-.35,.45,dot(n,sol)),v=clamp((a-b)*5.+.62,0.,1.);vec3 c=mix(vec3(.5,.56,.82),vec3(1.,.985,.96),v)*(.2+.8*d);gl_FragColor=vec4(c,k*.9*(1.-l*.75));
    #include <colorspace_fragment>
    }` }), 2); gN.setAttribute('iC', gS.attributes.iC); gN.setAttribute('iB', dS);

  // ---- Aire
  const gA = repite(new T.SphereGeometry(1, 20, 14), N, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 iC;attribute vec3 iB;uniform vec3 b8[6];varying vec3 n,p,w,c;void main(){c=b8[int(iB.x+.5)];w=position;vec4 q=modelViewMatrix*vec4(iC.xyz+position*iC.w*1.42,1.);p=q.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 sol;varying vec3 n,p,w,c;void main(){float d=abs(dot(normalize(n),normalize(p)));gl_FragColor=vec4(c,1.)*pow(d*1.3,2.8)*.85*(.22+.78*smoothstep(-.4,.4,dot(normalize(w),sol)));}' }), 1); gA.setAttribute('iC', gS.attributes.iC); gA.setAttribute('iB', dS);

  // ---- Bosques y casas: se posan sobre el relieve y desaparecen si les toca agua o cumbre
  const une = (l) => { const P = [], n = [], c = []; for (const [g0, x, y, z, s, sy, col, tinte] of l) { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position, b = g.attributes.normal, k = C(col); for (let i = 0; i < a.count; i++) { P.push(a.getX(i) * s + x, a.getY(i) * sy + y, a.getZ(i) * s + z); const v = new T.Vector3(b.getX(i) / s, b.getY(i) / sy, b.getZ(i) / s).normalize(); n.push(v.x, v.y, v.z); c.push(k.r, k.g, k.b, tinte); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('tono', new T.Float32BufferAttribute(c, 4)); return g; };
  const bolaG = new T.IcosahedronGeometry(1, 0); bolaG.setAttribute('normal', bolaG.attributes.position.clone()); const cono = new T.ConeGeometry(1, 1, 7), caja = new T.BoxGeometry(1, 1, 1), palo = new T.CylinderGeometry(1, 1, 1, 5), media = new T.SphereGeometry(1, 10, 5, 0, 6.2832, 0, 1.5708);
  const FORMAS = { arbol: une([[palo, 0, .3, 0, .1, .7, '#8a5a4c', 0], [bolaG, 0, 1, 0, .58, .52, '#ffffff', 1], [bolaG, .34, .78, .14, .34, .3, '#e4e4e4', 1]]), pino: une([[palo, 0, .15, 0, .09, .4, '#7a4c43', 0], [cono, 0, .7, 0, .52, .8, '#dcdcdc', 1], [cono, 0, 1.15, 0, .38, .75, '#ffffff', 1]]),
    casa: une([[caja, 0, .42, 0, 1.1, .84, '#fff3e2', 0], [caja, 0, .92, 0, 1.3, .2, '#ffffff', 1], [caja, 0, .42, .54, .42, .4, '#ffd27a', 2], [caja, .54, .42, 0, .4, .4, '#ffd27a', 2]]), cupula: une([[palo, 0, .15, 0, .95, .3, '#fff3e2', 0], [media, 0, .28, 0, .85, .8, '#ffffff', 1], [bolaG, 0, 1.2, 0, .16, .16, '#ffd27a', 2]]) };
  const cosa = (tam, minimo, maximo, casa) => { const m = new T.MeshStandardMaterial({ roughness: .75 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CAB + 'attribute vec4 iD,tono;attribute vec3 iK;varying vec4 vT;varying vec3 vK;').replace('#include <beginnormal_vertex>', `
      vec3 dq=normalize(iD.xyz),ar=gira(dq,-${giro('iB.y')});float al=alt(dq,iB.y,int(iB.x+.5)),ok=step(${minimo.toFixed(3)},al)*step(al,${maximo.toFixed(3)})${casa ? '*step(.01,iB.z)' : ''};vec3 ex=normalize(cross(ar,vec3(.31,.2,.93))),ez=cross(ex,ar);mat3 Mb=mat3(ex,ar,ez);vT=tono;vK=iK;
      vec3 objectNormal=Mb*normal;`).replace('#include <begin_vertex>', `vec3 transformed=iC.xyz+ar*iC.w*(1.+sube(al)-.004)+Mb*position*iC.w*${tam.toFixed(3)}*iD.w*ok${casa ? '*(.75+.25*iB.z)' : ''};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT;varying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vT.rgb*mix(vec3(1.),vK,step(.5,vT.a)*step(vT.a,1.5));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vT.a>1.5?.9:.08);'); }; return m; };
  const casas = []; const siembra = (forma, por, tam, minimo, maximo, casa, colores, vale = () => true) => { const L = []; planetas.forEach((p, i) => { if (vale(TB[bio[i]])) for (let k = 0; k < por; k++) L.push([i, k]); }); const n = L.length, a = new Float32Array(n * 4), b = new Float32Array(n * 3), d = new Float32Array(n * 4), c = new Float32Array(n * 3), v = new T.Vector3();
    L.forEach(([i, k], j) => { a.set(cen.subarray(i * 4, i * 4 + 4), j * 4); b.set(dat.subarray(i * 3, i * 3 + 3), j * 3); v.set(azar() - .5, (azar() - .5) * .85, azar() - .5).normalize(); d.set([v.x, v.y, v.z, .7 + azar() * .6], j * 4); C(colores(BIOMAS[TB[bio[i]]], k)).toArray(c, j * 3); });
    const g = repite(FORMAS[forma], n, cosa(tam, minimo, maximo, casa)); atributo(g, 'iC', a, 4); const ib = atributo(g, 'iB', b, 3); atributo(g, 'iD', d, 4); const ik = atributo(g, 'iK', c, 3); if (casa) casas.push({ L, ib, ik }); };
  const dens = Math.max(.35, Math.min(1, op.plantas)) * (muchos ? .4 : 1); siembra('arbol', Math.round(84 * dens), .098, .016, .19, false, (b, k) => b.copas[k % 9 === 0 ? 1 : k % 7 === 0 ? 3 : k % 2 ? 2 : 0]); siembra('pino', Math.round(60 * dens), .11, .03, .23, false, (b, k) => C(b.copas[k % 3 ? 2 : 0]).lerp(C('#1d5a4c'), .25), (t) => t !== 'arena' && t !== 'brasa');
  siembra('casa', muchos ? 12 : 34, .105, .012, .17, true, () => '#ffffff'); siembra('cupula', muchos ? 4 : 10, .125, .012, .17, true, () => '#ffffff');

  /** `dueno(p)` devuelve { col, peso } o null. El peso marca cuánto está poblado (natal 1, colonia menos) */
  const puebla = (dueno) => { const D = planetas.map(dueno), k = C('#fff'); D.forEach((d, i) => { dat[i * 3 + 2] = d ? d.peso : 0; }); dS.needsUpdate = true; for (const { L, ib, ik } of casas) { L.forEach(([i, n], j) => { const d = D[i]; ib.array[j * 3 + 2] = d && (d.peso > .9 || n % 2 === 0) ? d.peso : 0; if (d) k.set(d.col).toArray(ik.array, j * 3); }); ib.needsUpdate = ik.needsUpdate = true; } };
  return { grupo, puebla };
}
