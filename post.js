// Nachbearbeitung in einem schlanken Paket: MSAA-HDR-Ziel, zeitliche Kantenglättung (TAA) gegen Flimmern, Bloom über 5 Verkleinerungsstufen, Farbstimmung.
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(renderer) {
    this.r = renderer; const rt = (s = 0, d = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: d });
    this.scene = rt(4, true); this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.hist = [rt(), rt()]; this.n = 0; this.fresh = true; this.still = true; this.vp = new THREE.Matrix4(); this.prev = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.mips = Array.from({ length: 5 }, () => rt()); this.ups = Array.from({ length: 4 }, () => rt());
    const mat = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, depthTest: false, depthWrite: false });
    // TAA: Das vorige Bild wird über die Tiefe an seinen neuen Ort gerückt, auf die Nachbarschaft begrenzt (keine Geisterbilder) und mit dem neuen gemischt.
    this.taa = mat({ t: { value: null }, h: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, m: { value: new THREE.Matrix4() }, fresh: { value: 1 } }, `uniform sampler2D t,h; uniform highp sampler2D d; uniform vec2 px; uniform mat4 m; uniform float fresh;
      vec3 enc(vec3 c){ c=max(c,vec3(0.)); return c/(1.+max(c.r,max(c.g,c.b))); } vec3 dec(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
      vec3 old(vec2 q){ vec2 s=q/px, c=floor(s-.5)+.5, f=s-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)*px, b=(c+w2/w)*px, e=(c+2.)*px;
        vec4 r=vec4(texture2D(h,b).rgb,1.)*w.x*w.y+vec4(texture2D(h,vec2(b.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(h,vec2(a.x,b.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(h,vec2(e.x,b.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(h,vec2(b.x,e.y)).rgb,1.)*w.x*w3.y; return max(r.rgb/r.a,vec3(0.)); }
      void main(){ vec3 c=enc(texture2D(t,u).rgb), a=c, s=c*c; float z=texture2D(d,u).r; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec2 o=vec2(x,y)*px; vec3 q=enc(texture2D(t,u+o).rgb); a+=q; s+=q*q; z=min(z,texture2D(d,u+o).r); }
        a/=9.; vec3 sd=sqrt(max(s/9.-a*a,vec3(0.)))*1.25+.002; vec4 p=m*vec4(vec3(u,z)*2.-1.,1.); vec2 q=p.xy/p.w*.5+.5; vec3 o=enc(old(q)), k=clamp(o,a-sd,a+sd); float off=clamp(length(o-k)*3.,0.,1.);
        float f=(fresh>.5||q.x<0.||q.y<0.||q.x>1.||q.y>1.)?1.:mix(.08,.22,off); gl_FragColor=vec4(dec(mix(k,c,f)),1.); }`);
    this.down = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, th: { value: 1 } }, `uniform sampler2D t; uniform vec2 px; uniform float first,th; vec3 s(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(l-th,0.)/(l+.0001); c/=1.+l*.12; } return c; } vec4 k(vec2 o,float g){ vec3 c=s(o); g*=first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; return vec4(c*g,g); }   /* erste Stufe nach Helligkeit gewichtet: ein einzelner heller Pixel zündet keinen Schein */
      void main(){ vec4 a=k(vec2(0.),.5)+k(vec2(1.,1.),.125)+k(vec2(-1.,1.),.125)+k(vec2(1.,-1.),.125)+k(vec2(-1.,-1.),.125); gl_FragColor=vec4(a.rgb/a.a,1.); }`);
    this.up = mat({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=texture2D(t,u).rgb*.25; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,1.):i==1?vec2(-1.,1.):i==2?vec2(1.,-1.):vec2(-1.,-1.); c+=texture2D(t,u+o*px).rgb*.0625+texture2D(t,u+vec2(o.x+o.y,o.x-o.y)*.5*px).rgb*.125; } gl_FragColor=vec4(texture2D(b,u).rgb+c*.92,1.); }`);
    this.out = mat({ t: { value: null }, b: { value: null }, bl: { value: .3 }, ex: { value: 1 }, warm: { value: 0 }, vig: { value: .5 }, time: { value: 0 }, sat: { value: 1 }, asp: { value: 1 }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t,b; uniform vec2 px; uniform float bl,ex,warm,vig,time,sat,asp;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(t,u).rgb, e=c-(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25; c+=clamp(e*.35,-c*.12,c*.12); c+=texture2D(b,u).rgb*bl; c*=ex; vec2 q=(u-.5)*vec2(mix(1.,asp,.35),1.); c*=mix(1.,smoothstep(.95,.22,length(q)),vig); c=aces(c);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c,c*vec3(1.05,.99,.9)+vec3(.012,.006,0.),warm); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22);
        float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(n-.5)*.007,1.); }`);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
  }
  setSize(w, h) { this.w = w; this.h = h; this.scene.setSize(w, h); this.hist.forEach(m => m.setSize(w, h)); this.fresh = true; this.taa.uniforms.px.value.set(1 / w, 1 / h); this.out.uniforms.px.value.set(1 / w, 1 / h); this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.ups.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.out.uniforms.asp.value = w / h; }
  /** Mittel: ohne zeitliche Glättung (still) und mit halbem MSAA */
  setQuality(high) { this.still = high; this.fresh = true; const n = high ? 4 : 2; if (this.scene.samples !== n) { this.scene.samples = n; this.scene.dispose(); } }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.r.render(this.s, this.cam); }
  render(scene, camera) {
    const r = this.r, P = camera.projectionMatrix, x8 = P.elements[8], y9 = P.elements[9], halton = (i, b) => { let f = 1, v = 0; while (i) { f /= b; v += f * (i % b); i = Math.floor(i / b); } return v - .5; };
    this.vp.multiplyMatrices(P, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); this.n = this.n % 8 + 1; if (this.still) { P.elements[8] += halton(this.n, 2) * 2 / this.w; P.elements[9] += halton(this.n, 3) * 2 / this.h; }
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera); P.elements[8] = x8; P.elements[9] = y9;
    const T = this.taa.uniforms, sum = this.still ? this.hist[0] : this.scene; if (this.still) { T.t.value = this.scene.texture; T.d.value = this.scene.depthTexture; T.h.value = this.hist[1].texture; T.m.value.multiplyMatrices(this.prev, this.inv.copy(this.vp).invert()); T.fresh.value = this.fresh ? 1 : 0; this.pass(this.taa, sum); this.hist.reverse(); this.prev.copy(this.vp); this.fresh = false; } let src = sum; const bloom = this.out.uniforms.bl.value > .01;
    if (bloom) { this.mips.forEach((m, i) => { const u = this.down.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.down, m); src = m; });
      for (let i = 3; i >= 0; i--) { const u = this.up.uniforms; u.t.value = src.texture; u.b.value = this.mips[i].texture; u.px.value.set(1.2 / src.width, 1.2 / src.height); this.pass(this.up, this.ups[i]); src = this.ups[i]; } }
    this.out.uniforms.t.value = sum.texture; this.out.uniforms.b.value = bloom ? this.ups[0].texture : null; this.pass(this.out, null);
  }
}
