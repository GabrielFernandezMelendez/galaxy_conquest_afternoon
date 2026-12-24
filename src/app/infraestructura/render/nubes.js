// Nubes volumétricas: una capa fina alrededor del planeta que se recorre por dentro, paso a paso, en el sombreador.
// Es lo más caro de la escena, y son formas suaves: se calculan en un lienzo aparte con menos puntos y se
// posan sobre la imagen a resolución completa. Los bordes con naves y edificios los sigue dando la profundidad de verdad.
const ESCALA = .62, R0 = 1.15, R1 = 1.225;

/** Textura 3D que se repite sin costuras. R: masas redondeadas; G: detalle para deshacer los bordes. */
function ruido3D(T) {
  const N = 48, d = new Uint8Array(N * N * N * 2); let q = 1234567; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  const celdas = (c) => { const p = new Float32Array(c * c * c * 3).map(rnd); return (x, y, z) => { const X = Math.floor(x * c), Y = Math.floor(y * c), Z = Math.floor(z * c); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const i = (((X + a + c) % c) * c + (Y + b + c) % c) * c + (Z + e + c) % c, u = X + a + p[i * 3] - x * c, v = Y + b + p[i * 3 + 1] - y * c, w = Z + e + p[i * 3 + 2] - z * c; m = Math.min(m, u * u + v * v + w * w); } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const a = celdas(4), b = celdas(8), c = celdas(14);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) { const u = x / N, v = y / N, w = z / N, B = b(u, v, w), D = c(u, v, w); d[i] = 255 * Math.min(1, a(u, v, w) * .62 + B * .28 + D * .1); d[i + 1] = 255 * (B * .45 + D * .55); }
  const t = new T.Data3DTexture(d, N, N, N); t.format = T.RGFormat; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** Dónde hay nube en cada dirección. La usan las nubes y también el suelo, para que proyecten su sombra. */
export const DENSIDAD = `
  uniform highp samplerCube tC;uniform float uK;
  float masa(vec3 n){vec2 m=textureLod(tC,n,0.).rg;return mix(m.x,m.y,uK);}
`;
// La forma general cambia muy despacio, así que se prepara en un cubo de imágenes una vez por segundo: en R, cómo está ahora;
// en G, cómo estará dentro de un segundo. Entre una y otra se mezcla y el movimiento sale continuo
const CADA = 1, FORMA = `precision highp sampler3D;uniform sampler3D tR;uniform float a,b;uniform int cara;varying vec2 v;
  float masa(vec3 n,float t){vec3 q=n*.42+vec3(t*.0035,t*.001,0.);q+=(texture(tR,q*1.3+.5).rgr-.5)*.09;float c=texture(tR,q*.6+.31).r,b=texture(tR,q*1.9).r,e=texture(tR,q*4.3).r;return smoothstep(.43,.77,c*.5+b*.36+e*.24);}
  void main(){vec3 n=normalize(cara==0?vec3(1.,-v.y,-v.x):cara==1?vec3(-1.,-v.y,v.x):cara==2?vec3(v.x,1.,v.y):cara==3?vec3(v.x,-1.,-v.y):cara==4?vec3(v.x,-v.y,1.):vec3(-v.x,-v.y,-1.));gl_FragColor=vec4(masa(n,a),masa(n,b),0.,1.);}`;
export function creaNubes(T, padre, { sol, pasos }) {
  const U = { px: { value: .002 }, tR: { value: ruido3D(T) }, uN: { value: 0 }, tC: { value: null }, uK: { value: 0 }, sol, dia: { value: 1 }, op: { value: 1 }, tono: { value: new T.Color('#ffffff') }, sombra: { value: new T.Color('#8fa8d8') } };
  const mat = (lado) => new T.ShaderMaterial({
    blending: T.NoBlending, depthTest: false, depthWrite: false, side: lado, uniforms: U, defines: { PASOS: pasos },
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp sampler3D;varying vec3 w;uniform sampler3D tR;uniform float uN;uniform vec3 sol,tono,sombra;uniform float dia,op,px;${DENSIDAD}
      float fino;
      vec2 corta(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1.,-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
      float dens(vec3 p){float r=length(p),h=(r-${R0})/(${(R1 - R0).toFixed(3)});if(h<0.||h>1.)return 0.;float m=masa(p);if(m<=.01)return 0.;
        float per=smoothstep(0.,.25,h)*smoothstep(.35+.65*m,.1+.3*m,h);float e=textureLod(tR,p*3.1+vec3(uN*.006,0.,0.),fino).g,e2=textureLod(tR,p*7.7,fino+1.3).g;
        return clamp((m*per-(e*.6+e2*.4)*.66*(1.-m*.42)+.12*m)*1.5,0.,1.);}
      void main(){vec3 o=cameraPosition,d=normalize(w-o);vec2 a=corta(o,d,${R1});float t0=max(a.x,0.),t1=a.y;if(t1<=t0)discard;
        vec2 s=corta(o,d,${R0});if(s.y>s.x&&s.y>0.){if(s.x>t0)t1=min(t1,s.x);else{vec2 g=corta(o,d,1.);if(g.y>g.x&&g.x>0.)discard;t0=max(t0,s.y);}}
        if(t1<=t0)discard;t1=min(t1,t0+.3);fino=max(0.,log2(max(t0,.02)*px*149.)-.5);
        float dt=(t1-t0)/float(PASOS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.;vec3 c=vec3(0.);
        for(int i=0;i<PASOS;i++){vec3 p=o+d*(t0+dt*(float(i)+j));float k=dens(p);if(k>.004){vec3 n=normalize(p);float ls=dens(p+sol*.016)+dens(p+sol*.038)*.8,luz=exp(-ls*1.9),alb=smoothstep(-.18,.32,dot(n,sol));
            float ab=1.-exp(-k*dt*70.);vec3 col=mix(sombra,tono,luz*.85+.15*smoothstep(0.,1.,(length(p)-${R0})/${(R1 - R0).toFixed(3)}));col+=vec3(1.,.5,.28)*(1.-smoothstep(.0,.4,abs(dot(n,sol)-.08)))*.35*luz;col+=vec3(1.,.95,.85)*pow(max(dot(d,sol),0.),8.)*luz*.35;
            c+=T*ab*col*mix(.13,1.05,alb);T*=1.-ab;if(T<.03)break;}}
        float al=(1.-T)*op*mix(.45,1.,smoothstep(.04,.42,abs(dot(normalize(w),d))));if(al<.004)discard;c/=max(1.-T,.001);
        // Color ya multiplicado por su opacidad y en sRGB, para que al posarlo salga la misma cuenta que pintando directo
        gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(.41666))-.055,step(.0031308,c))*al,al);
      }`,
  });
  // Lo que va en la escena: la misma esfera, que solo copia lo ya calculado
  const uP = { t: { value: null }, r: { value: new T.Vector2() } }, posa = (lado) => new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: lado, uniforms: uP, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec2 r;void main(){vec2 u=gl_FragCoord.xy*r,d=r*${(.42 / ESCALA).toFixed(2)};vec4 c=(texture2D(t,u+d)+texture2D(t,u-d)+texture2D(t,u+vec2(d.x,-d.y))+texture2D(t,u+vec2(-d.x,d.y)))*.25;if(c.a<.004)discard;gl_FragColor=c;}` });
  const g = new T.SphereGeometry(R1, 48, 32), fuera = new T.Mesh(g, posa(T.FrontSide)), dentro = new T.Mesh(g, posa(T.BackSide)); fuera.renderOrder = dentro.renderOrder = 3; padre.add(fuera, dentro);
  const aparte = new T.Scene(), fA = new T.Mesh(g, mat(T.FrontSide)), dA = new T.Mesh(g, mat(T.BackSide)); fA.frustumCulled = dA.frustumCulled = false; aparte.add(fA, dA); const lienzo = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), tam = new T.Vector2(); lienzo.texture.generateMipmaps = false; uP.t.value = lienzo.texture; let apagadas = false;
  const cubo = new T.WebGLCubeRenderTarget(384, { depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter }), uF = { tR: U.tR, a: { value: 0 }, b: { value: 0 }, cara: { value: 0 } }, mF = new T.ShaderMaterial({ uniforms: uF, blending: T.NoBlending, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FORMA }), molde = new T.Scene(), plano = new T.Mesh(new T.PlaneGeometry(2, 2), mF); plano.frustumCulled = false; molde.add(plano); U.tC.value = cubo.texture; let hecha = null;
  const prepara = (ren, cam, t) => { const k = Math.floor(t / CADA); U.uK.value = t / CADA - k; if (k === hecha) return; hecha = k; uF.a.value = k * CADA; uF.b.value = (k + 1) * CADA; for (let c = 0; c < 6; c++) { uF.cara.value = c; ren.setRenderTarget(cubo, c); ren.render(molde, cam); } ren.setRenderTarget(null); };
  return {
    U,
    /** Calcula las nubes de este fotograma. Se llama antes de dibujar la escena */
    frame(ren, cam, t, op) {
      U.uN.value = t; U.op.value = op; prepara(ren, cam, t); const f = cam.position.length() > R1 + .03, hay = op > .02 && !apagadas; fuera.visible = fA.visible = hay && f; dentro.visible = dA.visible = hay && !f; if (!hay) return;
      ren.getDrawingBufferSize(tam); uP.r.value.set(1 / tam.x, 1 / tam.y); const w = Math.max(1, Math.round(tam.x * ESCALA)), h = Math.max(1, Math.round(tam.y * ESCALA)); if (lienzo.width !== w || lienzo.height !== h) lienzo.setSize(w, h);
      U.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h; ren.setRenderTarget(lienzo); ren.render(aparte, cam); ren.setRenderTarget(null);
    },
    apaga() { apagadas = true; fuera.visible = dentro.visible = false; }, cierra() { lienzo.dispose(); cubo.dispose(); mF.dispose(); fA.material.dispose(); dA.material.dispose(); U.tR.value.dispose(); },
  };
}
