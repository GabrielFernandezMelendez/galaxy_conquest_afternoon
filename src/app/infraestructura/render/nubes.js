// Nubes volumétricas: una capa fina alrededor del planeta que se recorre por dentro, paso a paso, en el sombreador.
const R0 = 1.15, R1 = 1.225;

/** Textura 3D que se repite sin costuras. R: masas redondeadas; G: detalle para deshacer los bordes. */
function ruido3D(T) {
  const N = 48, d = new Uint8Array(N * N * N * 2); let q = 1234567; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  const celdas = (c) => { const p = new Float32Array(c * c * c * 3).map(rnd); return (x, y, z) => { const X = Math.floor(x * c), Y = Math.floor(y * c), Z = Math.floor(z * c); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const i = (((X + a + c) % c) * c + (Y + b + c) % c) * c + (Z + e + c) % c, u = X + a + p[i * 3] - x * c, v = Y + b + p[i * 3 + 1] - y * c, w = Z + e + p[i * 3 + 2] - z * c; m = Math.min(m, u * u + v * v + w * w); } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const a = celdas(4), b = celdas(8), c = celdas(14);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) { const u = x / N, v = y / N, w = z / N, B = b(u, v, w), D = c(u, v, w); d[i] = 255 * Math.min(1, a(u, v, w) * .62 + B * .28 + D * .1); d[i + 1] = 255 * (B * .45 + D * .55); }
  const t = new T.Data3DTexture(d, N, N, N); t.format = T.RGFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** Densidad en un punto. La usan las nubes y también el suelo, para que proyecten su sombra. */
export const DENSIDAD = `
  uniform highp sampler3D tR;uniform float uN;
  float masa(vec3 n){vec3 q=n*.42+vec3(uN*.0035,uN*.001,0.);q+=(texture(tR,q*1.3+.5).rgr-.5)*.09;float c=texture(tR,q*.6+.31).r,b=texture(tR,q*1.9).r,e=texture(tR,q*4.3).r;return smoothstep(.43,.77,c*.5+b*.36+e*.24);}
`;
export function creaNubes(T, padre, { sol, pasos }) {
  const U = { tR: { value: ruido3D(T) }, uN: { value: 0 }, sol, dia: { value: 1 }, op: { value: 1 }, tono: { value: new T.Color('#ffffff') }, sombra: { value: new T.Color('#8fa8d8') } };
  const mat = (lado) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: lado, uniforms: U, defines: { PASOS: pasos },
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp sampler3D;varying vec3 w;uniform vec3 sol,tono,sombra;uniform float dia,op;${DENSIDAD}
      vec2 corta(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1.,-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
      float dens(vec3 p){float r=length(p),h=(r-${R0})/(${(R1 - R0).toFixed(3)});vec3 n=p/r;float m=masa(n);if(m<=.01||h<0.||h>1.)return 0.;
        float per=smoothstep(0.,.25,h)*smoothstep(.35+.65*m,.1+.3*m,h);float e=texture(tR,p*3.1+vec3(uN*.006,0.,0.)).g,e2=texture(tR,p*7.7).g;
        return clamp((m*per-(e*.6+e2*.4)*.66*(1.-m*.42)+.12*m)*1.5,0.,1.);}
      void main(){vec3 o=cameraPosition,d=normalize(w-o);vec2 a=corta(o,d,${R1});float t0=max(a.x,0.),t1=a.y;if(t1<=t0)discard;
        vec2 s=corta(o,d,${R0});if(s.y>s.x&&s.y>0.){if(s.x>t0)t1=min(t1,s.x);else{vec2 g=corta(o,d,1.);if(g.y>g.x&&g.x>0.)discard;t0=max(t0,s.y);}}
        if(t1<=t0)discard;t1=min(t1,t0+.3);
        float dt=(t1-t0)/float(PASOS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.;vec3 c=vec3(0.);
        for(int i=0;i<PASOS;i++){vec3 p=o+d*(t0+dt*(float(i)+j));float k=dens(p);if(k>.004){vec3 n=normalize(p);float ls=dens(p+sol*.016)+dens(p+sol*.038)*.8,luz=exp(-ls*1.9),alb=smoothstep(-.18,.32,dot(n,sol));
            float ab=1.-exp(-k*dt*70.);vec3 col=mix(sombra,tono,luz*.85+.15*smoothstep(0.,1.,(length(p)-${R0})/${(R1 - R0).toFixed(3)}));col+=vec3(1.,.5,.28)*(1.-smoothstep(.0,.4,abs(dot(n,sol)-.08)))*.35*luz;col+=vec3(1.,.95,.85)*pow(max(dot(d,sol),0.),8.)*luz*.35;
            c+=T*ab*col*mix(.13,1.05,alb);T*=1.-ab;if(T<.03)break;}}
        float al=(1.-T)*op*mix(.45,1.,smoothstep(.04,.42,abs(dot(normalize(w),d))));if(al<.004)discard;gl_FragColor=vec4(c/max(1.-T,.001),al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new T.SphereGeometry(R1, 48, 32), fuera = new T.Mesh(g, mat(T.FrontSide)), dentro = new T.Mesh(g, mat(T.BackSide)); fuera.renderOrder = dentro.renderOrder = 3; padre.add(fuera, dentro);
  return { U, frame(cam, t, op) { U.uN.value = t; U.op.value = op; const f = cam.position.length() > R1 + .03; fuera.visible = f && op > .02; dentro.visible = !f && op > .02; }, apaga() { fuera.visible = dentro.visible = false; fuera.material.visible = dentro.material.visible = false; } };
}
