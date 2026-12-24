// Cristal esmerilado de los paneles. Con `backdrop-filter`, el navegador recorta y desenfoca la imagen una vez por panel en cada
// fotograma y a la resolución entera de la pantalla. Aquí se desenfoca una sola copia muy pequeña y se pinta detrás de cada panel.
const PASO = 6, MAXIMO = 48;

export function creaCristal(T, ren) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tam = new T.Vector2(), cero = new T.Vector2(), LISO = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, media = new T.WebGLRenderTarget(4, 4, LISO), A = new T.WebGLRenderTarget(4, 4, LISO), B = new T.WebGLRenderTarget(4, 4, LISO);
  let copia = null, W = 0, H = 0, lista = false, turno = false;
  const vs = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', filtro = (fs, us) => { const m = new T.ShaderMaterial({ uniforms: { t: { value: null }, p: { value: new T.Vector2() }, ...us }, vertexShader: vs, fragmentShader: 'uniform sampler2D t;uniform vec2 p;varying vec2 u;' + fs, blending: T.NoBlending, depthTest: false, depthWrite: false }), e = new T.Scene(), o = new T.Mesh(cuad, m); o.frustumCulled = false; e.add(o); return (de, x, y, a) => { m.uniforms.t.value = de; m.uniforms.p.value.set(x, y); ren.setRenderTarget(a); ren.render(e, cam); }; };
  const cuad = new T.PlaneGeometry(2, 2), reduce = filtro('void main(){gl_FragColor=(texture2D(t,u+p)+texture2D(t,u-p)+texture2D(t,u+vec2(p.x,-p.y))+texture2D(t,u+vec2(-p.x,p.y)))*.25;}'), desenfoca = filtro('void main(){vec4 c=texture2D(t,u)*.149;c+=(texture2D(t,u+p*1.465)+texture2D(t,u-p*1.465))*.2592;c+=(texture2D(t,u+p*3.419)+texture2D(t,u-p*3.419))*.1287;c+=(texture2D(t,u+p*5.375)+texture2D(t,u-p*5.375))*.0376;gl_FragColor=c;}');
  // Los paneles: un rectángulo redondeado por cada uno, todos en una llamada
  const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', cuad.attributes.position); geo.setIndex(cuad.index); const caja = new T.InstancedBufferAttribute(new Float32Array(MAXIMO * 4), 4), radio = new T.InstancedBufferAttribute(new Float32Array(MAXIMO), 1); geo.setAttribute('caja', caja); geo.setAttribute('radio', radio);
  const mat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: B.texture }, s: { value: new T.Vector2() } }, vertexShader: 'attribute vec4 caja;attribute float radio;uniform vec2 s;varying vec2 u,d,m;varying float r;void main(){m=caja.zw*.5;d=position.xy*(m+1.);r=min(radio,min(m.x,m.y));vec2 q=vec2(caja.x+m.x+d.x,caja.y+m.y-d.y)/s;u=vec2(q.x,1.-q.y);gl_Position=vec4(u*2.-1.,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u,d,m;varying float r;void main(){vec2 q=abs(d)-m+r;float e=length(max(q,0.))+min(max(q.x,q.y),0.)-r,a=clamp(.5-e/fwidth(e),0.,1.);if(a<=0.)discard;vec3 c=texture2D(t,u).rgb;c=mix(vec3(dot(c,vec3(.213,.715,.072))),c,1.35);gl_FragColor=vec4(clamp(c,0.,1.),a);}' }), escena = new T.Scene(), panel = new T.Mesh(geo, mat); panel.frustumCulled = false; escena.add(panel);
  return {
    /** `datos`: x, y, ancho, alto y radio de cada panel, en puntos de pantalla. Se llama con la escena recién dibujada en el lienzo */
    frame(datos, n, w, h) {
      n = Math.min(n, MAXIMO); if (!n) { lista = false; return; } ren.getDrawingBufferSize(tam);
      if (!copia || copia.image.width !== tam.x || copia.image.height !== tam.y) { copia?.dispose(); copia = new T.FramebufferTexture(tam.x, tam.y); copia.minFilter = copia.magFilter = T.LinearFilter; lista = false; }
      if (w !== W || h !== H) { W = w; H = h; media.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); const a = Math.ceil(w / PASO), b = Math.ceil(h / PASO); A.setSize(a, b); B.setSize(a, b); mat.uniforms.s.value.set(w, h); lista = false; }
      // Un fotograma sí y otro no: detrás de un desenfoque así no se distingue
      turno = !turno; if (turno || !lista) { const gl = ren.getContext(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]); ren.copyFramebufferToTexture(cero, copia); reduce(copia, .5 / w, .5 / h, media); reduce(media.texture, PASO * .25 / w, PASO * .25 / h, B); desenfoca(B.texture, PASO / w, 0, A); desenfoca(A.texture, 0, PASO / h, B); ren.setRenderTarget(null); lista = true; }
      for (let i = 0; i < n; i++) { caja.setXYZW(i, datos[i * 5], datos[i * 5 + 1], datos[i * 5 + 2], datos[i * 5 + 3]); radio.setX(i, datos[i * 5 + 4]); } caja.needsUpdate = radio.needsUpdate = true; geo.instanceCount = n; ren.autoClear = false; ren.render(escena, cam); ren.autoClear = true;
    },
    cierra() { copia?.dispose(); media.dispose(); A.dispose(); B.dispose(); geo.dispose(); cuad.dispose(); mat.dispose(); },
  };
}
