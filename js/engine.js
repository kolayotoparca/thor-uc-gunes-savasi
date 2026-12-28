// Görüntü motoru: ileri HDR çizim + ekran uzayı efekt zinciri
import * as T from 'three';
import { NOISE, FSQ, WPOS } from './glsl.js';
const HF = T.HalfFloatType, L = T.LinearFilter, N = T.NearestFilter;
export const QUAL = {
  dusuk: { name: 'Düşük', px: .62, msaa: 0, shadow: 1024, refl: .3, ao: 0, vol: 6, mb: 0, cloud: 20, parts: .45, fxaa: 1 },
  orta: { name: 'Orta', px: .8, msaa: 0, shadow: 1536, refl: .4, ao: 6, vol: 10, mb: 0, cloud: 28, parts: .7, fxaa: 1 },
  yuksek: { name: 'Yüksek', px: 1, msaa: 4, shadow: 2048, refl: .5, ao: 10, vol: 14, mb: 1, cloud: 36, parts: 1, fxaa: 0 },
  sinematik: { name: 'Sinematik', px: 1.4, msaa: 4, shadow: 3072, refl: .7, ao: 14, vol: 22, mb: 1, cloud: 48, parts: 1.4, fxaa: 0, max: 2560 },
  uhd: { name: '4K Film', px: 2, msaa: 4, shadow: 4096, refl: .6, ao: 18, vol: 28, mb: 1, cloud: 64, parts: 1.7, fxaa: 0, max: 3840, fix: 3840 },
};
const fsq = (frag, uniforms, defines = {}, extra = {}) => new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, ...extra });
const U = v => ({ value: v });
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: HF, minFilter: L, magFilter: L, depthBuffer: false, ...o });

// hafif model: aynı köşe tamponlarını kullanan, daha az üçgenli dizin (kenar daraltma, karesel hata)
export function sade(g, oran) {
  const P = g.attributes.position.array, n = P.length / 3, M = g.attributes.aM?.array, C = g.attributes.aC?.array, NA = g.attributes.normal, h = new Map(), kap = new Uint8Array(n), Q = new Float64Array(n * 10), hedef = g.index.count * oran; let I = Uint32Array.from(g.index.array);
  const al = new Int32Array(n), sk = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sk[i * 3] = NA.getX(i); sk[i * 3 + 1] = NA.getY(i); sk[i * 3 + 2] = NA.getZ(i); const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2], j = h.get(k); if (j === undefined) h.set(k, i); else kap[i] = kap[j] = 1; }
  const c = new Float64Array(3), nor = (a, b, d) => { const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2], ux = P[b * 3] - x, uy = P[b * 3 + 1] - y, uz = P[b * 3 + 2] - z, vx = P[d * 3] - x, vy = P[d * 3 + 1] - y, vz = P[d * 3 + 2] - z; c[0] = uy * vz - uz * vy; c[1] = uz * vx - ux * vz; c[2] = ux * vy - uy * vx; return Math.hypot(c[0], c[1], c[2]); };
  for (let t = 0; t < I.length; t += 3) { const l = nor(I[t], I[t + 1], I[t + 2]); if (l < 1e-14) continue; const a = c[0] / l, b = c[1] / l, d = c[2] / l, i0 = I[t] * 3, e = -(a * P[i0] + b * P[i0 + 1] + d * P[i0 + 2]), w = l * .5, q = [a * a, a * b, a * d, a * e, b * b, b * d, b * e, d * d, d * e, e * e]; for (let k = 0; k < 3; k++) for (let m = 0, o = I[t + k] * 10; m < 10; m++) Q[o + m] += q[m] * w; }
  const hata = (a, b) => { const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2], f = k => Q[a * 10 + k] + Q[b * 10 + k]; return f(0) * x * x + 2 * f(1) * x * y + 2 * f(2) * x * z + 2 * f(3) * x + f(4) * y * y + 2 * f(5) * y * z + 2 * f(6) * y + f(7) * z * z + 2 * f(8) * z + f(9); };
  for (let tur = 0; tur < 40 && I.length > hedef; tur++) {
    // kenarlar ve köşe komşulukları
    const T = I.length / 3, bas = new Uint32Array(n + 1); for (const v of I) bas[v + 1]++; for (let i = 0; i < n; i++) bas[i + 1] += bas[i]; const dol = bas.slice(), kom = new Uint32Array(I.length); for (let i = 0; i < I.length; i++) kom[dol[I[i]]++] = i / 3 | 0;
    const E = new Map(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3], y = a < b ? a * n + b : b * n + a; E.set(y, (E.get(y) || 0) + 1); }
    const kn = new Uint8Array(n); for (const [y, s] of E) if (s !== 2) { kn[y / n | 0] = 1; kn[y % n] = 1; }
    const A = [], S = []; for (const y of E.keys()) { const a = y / n | 0, b = y % n; if (M && M[a * 4 + 3] !== M[b * 4 + 3]) continue; const L = (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2, d = 1 - (sk[a * 3] * sk[b * 3] + sk[a * 3 + 1] * sk[b * 3 + 1] + sk[a * 3 + 2] * sk[b * 3 + 2]), r = C ? Math.max(Math.abs(C[a * 4] - C[b * 4]), Math.abs(C[a * 4 + 1] - C[b * 4 + 1]), Math.abs(C[a * 4 + 3] - C[b * 4 + 3])) / 255 : 0, z = L * L * (.02 * (.05 + Math.max(0, d)) + .5 * r * r), ka = kap[a] || kn[a], kb = kap[b] || kn[b], h1 = ka ? 1e9 : hata(a, b) + z, h2 = kb ? 1e9 : hata(b, a) + z; if (ka && kb) continue; if (h1 < h2) { A.push(a, b); S.push(h1); } else { A.push(b, a); S.push(h2); } }
    const O = Uint32Array.from(S.keys()).sort((x, y) => S[x] - S[y]), es = new Int32Array(n).map((_, i) => i), kil = new Uint8Array(n); let kal = I.length, say = 0; const sinir = S[O[Math.min(O.length - 1, O.length * .45 | 0)]];
    for (const o of O) { if (kal <= hedef || S[o] > sinir) break; const a = A[o * 2], b = A[o * 2 + 1]; if (kil[a] || kil[b]) continue; let ok = true, sil = 0;
      for (let i = bas[a]; i < bas[a + 1] && ok; i++) { const t = kom[i] * 3, x = I[t], y = I[t + 1], z = I[t + 2]; if (x === b || y === b || z === b) { sil++; continue; } const l0 = nor(x, y, z), n0 = c[0], n1 = c[1], n2 = c[2], l1 = nor(x === a ? b : x, y === a ? b : y, z === a ? b : z); if (c[0] * n0 + c[1] * n1 + c[2] * n2 < .3 * l0 * l1) ok = false; }
      if (!ok || !sil) continue; es[a] = b; for (let m = 0; m < 10; m++) Q[b * 10 + m] += Q[a * 10 + m]; for (let i = bas[a]; i < bas[a + 1]; i++) { const t = kom[i] * 3; kil[I[t]] = kil[I[t + 1]] = kil[I[t + 2]] = 1; } kal -= sil * 3; say++; }
    if (!say) break; const J = new Uint32Array(I.length); let j = 0; for (let t = 0; t < I.length; t += 3) { const x = es[I[t]], y = es[I[t + 1]], z = es[I[t + 2]]; if (x !== y && y !== z && x !== z) { J[j++] = x; J[j++] = y; J[j++] = z; } } I = J.slice(0, j);
  }
  return n < 65536 ? Uint16Array.from(I) : I;
}

export class Engine {
  constructor(canvas, qual) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    r.autoClear = false; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    // gölge geçişi: yansımada gizlenen kaya ve molozlar da gölge düşürür; bütün ağlar hafif modelle çizilir
    this.gm = [0, 1, 2].map(() => new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); // gölge malzemesi ağ türü başına ayrı: ortak malzeme her çizimde program değiştiriyordu
    this.hl = []; this.gz = []; { const sm = r.shadowMap, ciz = sm.render; sm.render = (...a) => { const l = this.hl, g = this.gz, v = g.map(o => o.visible); for (const o of g) o.visible = true; for (const h of l) { h.s = h.o.geometry; h.o.geometry = h.g.userData.hafif; } ciz.apply(sm, a); for (const h of l) h.o.geometry = h.s; g.forEach((o, i) => { o.visible = v[i]; }); }; }
    this.cam = new T.PerspectiveCamera(58, 1, .12, 2400); this.scene = new T.Scene(); this.fx = new T.Scene(); this.scene.matrixWorldAutoUpdate = true;
    this.q = QUAL[qual] || QUAL.yuksek; this.dyn = 1; this.W = this.H = 1; this.time = 0;
    // ---- ışıklar (sayı sabit: gölgelendirici yeniden derlenmez)
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const sc = this.sun.shadow.camera; sc.left = sc.bottom = -46; sc.right = sc.top = 46; sc.near = 1; sc.far = 260; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05; this.sun.shadow.radius = 1.6;
    this.flash = new T.DirectionalLight(0xbfd6ff, 0); this.scene.add(this.sun, this.sun.target, this.flash, this.flash.target);
    this.pts = [...Array(5)].map(() => { const p = new T.PointLight(0xffffff, 0, 60, 2); this.scene.add(p); return p; });
    this.vl = [...Array(6)].map(() => new T.Vector4(0, -99, 0, 1)); this.vlc = [...Array(6)].map(() => new T.Vector3());
    this.sunDir = new T.Vector3(0, .3, 1).normalize(); this.pm = new T.PMREMGenerator(r);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
    // ortak tek biçimliler
    const s = this.shared = { uYk: { value: 1 }, uTime: U(0), uOcP: U(new T.Vector4(0, 0, 0, 0)), uCam: U(new T.Vector3()), uIVP: U(new T.Matrix4()), uVP: U(new T.Matrix4()), uPVP: U(new T.Matrix4()), tDepth: U(null), uRes: U(new T.Vector2(1, 1)), uUseD: U(1), uSunD: U(this.sunDir), uSunC: U(new T.Vector3(1, 1, 1)), uAmb: U(new T.Vector3(.1, .12, .15)), uVL: U(this.vl), uVLC: U(this.vlc), uNF: U(new T.Vector2(.12, 2400)), tRefl: U(null), uReflOn: U(1), uTh: U(new T.Vector3(.50, 1.12, 2.55)) };
    const V = () => new T.Vector3();
    this.fogU = { uFogC: U(new T.Vector3(.1, .12, .15)), uFogS: U(new T.Vector3(.6, .3, .2)), uFog: U(new T.Vector4(.006, .06, 0, .7)), uBA: U(V()), uBB: U(V()), uBC: U(V()) };
    this.mAO = fsq(NOISE + WPOS + `varying vec2 vUv;uniform vec2 uRes;uniform mat4 uVP;uniform float uTime;
      vec3 P(vec2 u){return wpos(u,texture2D(tDepth,u).r);}
      void main(){float d=texture2D(tDepth,vUv).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=wpos(vUv,d);vec2 e=1./uRes;
        vec3 r=P(vUv+vec2(e.x,0.)),l=P(vUv-vec2(e.x,0.)),u=P(vUv+vec2(0.,e.y)),b=P(vUv-vec2(0.,e.y));
        vec3 dx=dot(r-p,r-p)<dot(p-l,p-l)?r-p:p-l,dy=dot(u-p,u-p)<dot(p-b,p-b)?u-p:p-b;vec3 n=normalize(cross(dx,dy));
        float z=length(p-uCam),R=min(1.3,z*.12),o=0.,a=ign(gl_FragCoord.xy)*6.2832;float px=R/z*.9;vec2 asp=vec2(uRes.y/uRes.x,1.);
        for(int i=0;i<SMP;i++){float k=(float(i)+.6)/float(SMP),t=a+float(i)*2.39996;vec2 q=vUv+vec2(cos(t),sin(t))*k*px*asp;vec3 v=P(q)-p;float l2=dot(v,v);o+=max(0.,dot(v,n)*inversesqrt(l2+1e-4)-.12)*smoothstep(R*R*1.6,0.,l2);}
        gl_FragColor=vec4(clamp(1.-o*2.1/float(SMP),0.,1.),z*.001,0.,1.);}`, { ...this.pick('uTime', 'uCam', 'uIVP', 'uVP', 'tDepth'), uRes: U(new T.Vector2()) }, { SMP: 10 });
    this.mAOB = fsq(`varying vec2 vUv;uniform sampler2D t;uniform vec2 uRes;void main(){vec2 c=texture2D(t,vUv).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=texture2D(t,vUv+(vec2(x,y)+.5)/uRes).rg;float k=1./(1e-3+abs(q.g-c.g)/(c.g+.002)*30.);k=min(k,20.);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`, { t: U(null), uRes: U(new T.Vector2()) });
    // hacimsel ışık: güneş gölge ışınları + nokta ışıkların kapalı biçim saçılımı + ışın çizgi parlaması
    this.mVol = fsq(NOISE + WPOS + `#include <packing>
      varying vec2 vUv;uniform sampler2D tSh;uniform mat4 uShM;uniform vec3 uSunD,uFogC,uFogS,uBA,uBB,uBC;uniform vec4 uFog;uniform vec4 uVL[6];uniform vec3 uVLC[6];uniform float uTime;uniform highp sampler3D tN3;
      float den(vec3 p){float h=uFog.x*exp(-max(p.y,0.)*uFog.y);float n=textureLod(tN3,vec3(p.x*.012+uTime*.006,p.y*.03-uTime*.002,p.z*.012+uTime*.004),0.).r;return h*(.35+1.9*smoothstep(.32,.72,n));}
      void main(){float d=texture2D(tDepth,vUv).r;vec3 p=wpos(vUv,d),v=p-uCam;float L=min(length(v),d>=.99999?420.:420.);vec3 rd=normalize(v);float c=dot(rd,uSunD);
        float ph=mix(.08,.25*(1.-.55)/pow(1.+.3-1.1*c*.95,1.5),.75);vec3 a=vec3(0.);float tr=1.,LS=min(L,110.),st=LS/float(STP),j=ign(gl_FragCoord.xy+fract(uTime*7.)*61.);
        for(int i=0;i<STP;i++){vec3 q=uCam+rd*st*(float(i)+j);float de=den(q)*st;vec4 s=uShM*vec4(q,1.);float sh=1.;if(all(greaterThan(s.xy,vec2(.002)))&&all(lessThan(s.xy,vec2(.998))))sh=step(s.z-.002,unpackRGBAToDepth(texture2D(tSh,s.xy)));
          float t=exp(-de);a+=tr*(1.-t)*(uFogC*.9+uFogS*ph*sh);tr*=t;}
        if(L>LS){vec3 q=uCam+rd*LS;float h=uFog.x*.9,k=uFog.y,dy=rd.y;float od=h*exp(-max(q.y,0.)*k)*(abs(dy)>1e-3?(1.-exp(-clamp(dy*(L-LS)*k,-8.,30.)))/(dy*k):(L-LS));float t=exp(-min(max(od,0.),30.));a+=tr*(1.-t)*(uFogC*.9+uFogS*ph);tr*=t;}
        for(int i=0;i<6;i++){vec3 q=uCam-uVL[i].xyz;float b=dot(rd,q),cc=dot(q,q),s=1./sqrt(max(cc-b*b,.02+uVL[i].w));a+=uVLC[i]*s*(atan((L+b)*s)-atan(b*s))*(uFog.x*.55+.0016);}
        if(uBC.x+uBC.y+uBC.z>0.){vec3 ab=uBB-uBA,w=uCam-uBA;float A=1.,B=dot(rd,ab),C=dot(ab,ab),D=dot(rd,w),E=dot(ab,w),dn=max(A*C-B*B,1e-4);float t=clamp((A*E-B*D)/dn,0.,1.);float s=clamp(B*t-D,0.,L);vec3 df=uCam+rd*s-(uBA+ab*t);float dd=dot(df,df);a+=uBC*(1./(dd*.10+1.)*.10+1./(dd*.012+1.)*.022);}
        gl_FragColor=vec4(a,tr);}`, { ...this.pick('uTime', 'uCam', 'uIVP', 'tDepth', 'uSunD', 'uVL', 'uVLC'), ...this.fogU, tSh: U(null), uShM: U(new T.Matrix4()), tN3: U(null) }, { STP: 14 });
    this.mCmp = fsq(WPOS + `varying vec2 vUv;uniform sampler2D tC,tAO,tV;uniform vec2 uHR;uniform float uAOon;
      float ld(float d){vec4 p=uIVP*vec4(vUv*2.-1.,d*2.-1.,1.);return length(p.xyz/p.w-uCam);}
      void main(){vec3 c=min(texture2D(tC,vUv).rgb,vec3(900.));float d=texture2D(tDepth,vUv).r;float z=ld(d);
        if(uAOon>.5&&d<.99999){float s=0.,w=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)-.5)/uHR;vec2 q=texture2D(tAO,vUv+o).rg;float k=1./(.002+abs(q.g-z*.001));s+=q.r*k;w+=k;}c*=mix(vec3(s/w),vec3(1.),smoothstep(.6,8.,max(c.r,max(c.g,c.b)))*.8);}
        vec2 hv=.75/uHR;vec4 v=(texture2D(tV,vUv+hv)+texture2D(tV,vUv-hv)+texture2D(tV,vUv+vec2(hv.x,-hv.y))+texture2D(tV,vUv+vec2(-hv.x,hv.y)))*.25;gl_FragColor=vec4(c*v.a+v.rgb,1.);}`, { ...this.pick('uCam', 'uIVP', 'tDepth'), tC: U(null), tAO: U(null), tV: U(null), uHR: U(new T.Vector2()), uAOon: U(1) });
    this.mMB = fsq(NOISE + WPOS + `varying vec2 vUv;uniform sampler2D tC;uniform mat4 uPVP;uniform vec4 uRad;uniform float uMB;
      void main(){float d=texture2D(tDepth,vUv).r;vec3 p=wpos(vUv,d);vec4 q=uPVP*vec4(p,1.);vec2 v=(vUv-(q.xy/q.w*.5+.5))*uMB;float l=length(v);v*=min(1.,.045/max(l,1e-5));v*=smoothstep(1.4,6.,length(p-uCam));
        vec2 r=(vUv-uRad.xy);v+=r*uRad.z*smoothstep(.05,.6,length(r));vec3 s=vec3(0.);float j=ign(gl_FragCoord.xy)-.5;for(int i=0;i<9;i++)s+=min(texture2D(tC,vUv+v*((float(i)+j)/8.-.5)).rgb,vec3(400.));gl_FragColor=vec4(s/9.,1.);}`, { ...this.pick('uCam', 'uIVP', 'uPVP', 'tDepth'), tC: U(null), uRad: U(new T.Vector4(.5, .5, 0, 0)), uMB: U(.55) });
    // sinema merceği: ara sahnelerde odak dışını altıgen yerine yumuşak diskle bulandır (uDF: odak uzaklığı, açıklık, en büyük disk)
    this.mDF = fsq(NOISE + WPOS + `varying vec2 vUv;uniform sampler2D tC;uniform vec3 uDF;uniform float uAs;
      float coc(vec2 u){float d=texture2D(tDepth,u).r;float z=min(length(wpos(u,d)-uCam),600.);return clamp((z-uDF.x)/z*uDF.y,-1.,1.)*uDF.z;}
      void main(){float c0=coc(vUv),a0=abs(c0);vec3 s=min(texture2D(tC,vUv).rgb,vec3(90.));float w=1.,ph=ign(gl_FragCoord.xy)*6.2832;
        for(int i=0;i<SMP;i++){float q=(float(i)+.5)/float(SMP),r=sqrt(q)*uDF.z,a=float(i)*2.39996+ph;vec2 u=vUv+vec2(cos(a)/uAs,sin(a))*r;float c=coc(u),k=c>c0?min(abs(c),a0*1.6):abs(c);float g=smoothstep(r-uDF.z*.22,r+uDF.z*.04,k);vec3 t=min(texture2D(tC,u).rgb,vec3(90.));g*=1.+.35*min(max(t.r,max(t.g,t.b)),6.);s+=t*g;w+=g;}
        gl_FragColor=vec4(s/w,1.);}`, { ...this.pick('uCam', 'uIVP', 'tDepth'), tC: U(null), uDF: U(new T.Vector3(5, 0, .016)), uAs: this.G0 = U(1) }, { SMP: 40 }); this.dof = { f: 5, a: 0 };
    this.mDn = fsq(`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float f;vec3 S(float x,float y){return texture2D(t,vUv+vec2(x,y)*e).rgb;}float kw(vec3 c){return f>.5?1./(1.+max(c.r,max(c.g,c.b))*.25):1.;}
      void main(){vec3 a=S(-2.,2.),b=S(0.,2.),c=S(2.,2.),d=S(-2.,0.),m=S(0.,0.),g=S(2.,0.),h=S(-2.,-2.),i=S(0.,-2.),j=S(2.,-2.),k=S(-1.,1.),l=S(1.,1.),n=S(-1.,-1.),o=S(1.,-1.);
        vec3 A=(k+l+n+o)*.25,B=(a+b+d+m)*.25,C=(b+c+m+g)*.25,D=(d+m+h+i)*.25,E=(m+g+i+j)*.25;float wa=.5*kw(A),wb=.125*kw(B),wc=.125*kw(C),wd=.125*kw(D),we=.125*kw(E);vec3 r=(A*wa+B*wb+C*wc+D*wd+E*we)/(f>.5?wa+wb+wc+wd+we:1.);
        if(f>.5){r=min(max(r,0.),vec3(120.));float l=max(r.r,max(r.g,r.b));r*=smoothstep(.35,1.5,l);}gl_FragColor=vec4(r,1.);}`, { t: U(null), e: U(new T.Vector2()), f: U(0) });
    this.mUp = fsq(`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float k;void main(){vec3 s=texture2D(t,vUv).rgb*4.;s+=(texture2D(t,vUv+vec2(e.x,0.)).rgb+texture2D(t,vUv-vec2(e.x,0.)).rgb+texture2D(t,vUv+vec2(0.,e.y)).rgb+texture2D(t,vUv-vec2(0.,e.y)).rgb)*2.;s+=texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv+vec2(-e.x,e.y)).rgb;gl_FragColor=vec4(s/16.*k,1.);}`, { t: U(null), e: U(new T.Vector2()), k: U(1) }, {}, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
    this.mStreak = fsq(`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<10;i++){float k=exp(-float(i*i)*.03);vec3 c=texture2D(t,vUv+vec2(float(i)*e.x*2.6,0.)).rgb;s+=max(c-.35,0.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`, { t: U(null), e: U(new T.Vector2()) });
    this.mExp = fsq(`varying vec2 vUv;uniform sampler2D t,p;uniform float k,a,b,d;void main(){float s=0.;for(int y=0;y<6;y++)for(int x=0;x<6;x++){vec2 q=(vec2(x,y)+.5)/6.;vec3 c=texture2D(t,q).rgb;s+=log(1e-3+min(dot(c,vec3(.25,.6,.15)),30.))*(1.-.6*length(q-.5));}s=exp(s/36./.79);float o=texture2D(p,vec2(.5)).r;float e=clamp(.17/(s+.035),a,b)*d;if(!(e>0.&&e<99.))e=o>0.&&o<99.?o:1.;gl_FragColor=vec4(o>0.&&o<99.?mix(o,e,k):e,0.,0.,1.);}`, { t: U(null), p: U(null), k: U(.04), a: U(.34), b: U(1.6), d: U(1) });
    this.G = { uExp: U(1), uLift: U(V()), uGain: U(new T.Vector3(1, 1, 1)), uSat: U(1), uCon: U(1.06), uVig: U(1), uHurt: U(0), uWhite: U(new T.Vector4(1, 1, 1, 0)), uFade: U(0), uBloom: U(.9), uAb: U(.0003), uSW: U([...Array(4)].map(() => new T.Vector4(0, 0, 0, 0))), uAsp: U(1), uLB: U(0), uRd: U(V(.5, .5, 0)) };
    this.mFin = fsq(NOISE + `varying vec2 vUv;uniform sampler2D tC,tB,tS,tE;uniform float uExp,uSat,uCon,uVig,uHurt,uFade,uBloom,uAb,uTime,uAsp,uLB;uniform vec3 uLift,uGain;uniform vec4 uWhite,uSW[4];uniform vec2 uRes;uniform vec3 uRd;
      vec3 aces(vec3 v){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
      void main(){vec2 u=vUv,off=vec2(0.);for(int i=0;i<4;i++){vec4 s=uSW[i];if(s.w>0.){vec2 d=(u-s.xy)*vec2(uAsp,1.);float l=length(d),x=(l-s.z)/(.05+s.z*.18);off-=d/max(l,1e-3)*exp(-x*x)*s.w*.045/vec2(uAsp,1.);}}u+=off;
        vec2 c=u-.5;float r2=dot(c,c);vec2 ab=c*(uAb*(1.+uHurt*3.)+r2*.0013)*1.6+off*.12;vec3 col=vec3(texture2D(tC,u+ab).r,texture2D(tC,u).g,texture2D(tC,u-ab).b);
        if(uRd.z>.0015){vec2 rd=(u-uRd.xy);float rl=length(rd*vec2(uAsp,1.));vec3 q=col;float j=ign(gl_FragCoord.xy);for(int i=1;i<=7;i++)q+=texture2D(tC,u-rd*uRd.z*(float(i)-.5+j*.9)/7.).rgb;col=mix(col,q/8.,smoothstep(.04,.30,rl));}
        vec2 e=1./uRes;vec3 bl=(texture2D(tC,u+vec2(e.x,0.)).rgb+texture2D(tC,u-vec2(e.x,0.)).rgb+texture2D(tC,u+vec2(0.,e.y)).rgb+texture2D(tC,u-vec2(0.,e.y)).rgb)*.25;vec3 dl=col-bl;float dk=max(abs(dl.r),max(abs(dl.g),abs(dl.b)))/(max(bl.r,max(bl.g,bl.b))+.03);col=max(col+clamp(dl*.35*(1.-smoothstep(.22,.8,dk)),-.12,.12),0.);
        vec3 b=texture2D(tB,u).rgb,s=texture2D(tS,u).rgb;b*=1.35/(1.+max(b.r,max(b.g,b.b))*.3);col=mix(col,b,.09*uBloom)+b*.085*uBloom+s*vec3(.62,.82,1.)*.05;vec2 g=.5-c*.62;vec3 gh=texture2D(tS,g).rgb*smoothstep(.75,.1,length(g-.5));col+=min(max(gh-.4,0.),vec3(4.))*vec3(.35,.55,.6)*.012;
        col*=uExp*texture2D(tE,vec2(.5)).r;col*=mix(1.,smoothstep(1.05,.22,length(c*vec2(1.05,1.15))),uVig*.50);
        col+=uWhite.rgb*uWhite.a*4.;col=aces(col*1.18);col=pow(col,vec3(1./2.2));float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,uSat);col=(col-.5)*uCon+.5;col=col*uGain+uLift*(1.-col);
        float hv=smoothstep(.22,.62,length(c*vec2(.9,1.)))*uHurt;col=mix(col,col*vec3(1.1,.22,.18)+vec3(.12,0.,0.),hv*.8);
        col+=(h21(vUv*uRes+fract(uTime)*97.)-.5)*.012*(1.-l*.6);if(abs(vUv.y-.5)>.5-uLB*.115)col=vec3(0.);col*=1.-uFade;gl_FragColor=vec4(max(col,0.),1.);}`, { ...this.G, uTime: s.uTime, uRes: s.uRes, tC: U(null), tB: U(null), tS: U(null), tE: U(null) });
    // efekt katmanı: dövüşte ışığın yığıldığı bölge kendiliğinden kısılır. uK: ne kadar, uHk: Thor'un gövdesi (ekran), orada ışık daha da ince
    this.mEf = fsq(`varying vec2 vUv;uniform sampler2D tC,tF;uniform float uK;uniform vec4 uHk;void main(){vec4 f=texture2D(tF,vUv);vec3 c=texture2D(tC,vUv).rgb;f.rgb=min(max(f.rgb,0.),vec3(90.));
      vec3 a=textureLod(tF,vUv,4.5).rgb*.6+textureLod(tF,vUv,6.).rgb*.4;float A=max(a.r,max(a.g,a.b)),L=max(f.r,max(f.g,f.b));vec2 h=(vUv-uHk.xy)/max(uHk.zw,vec2(1e-3));float hk=uHk.z>0.?exp(-dot(h,h)*1.1):0.;
      float g=1./(1.+uK*(max(A-.10,0.)*1.7+hk*.9));L*=g;g*=mix(1.,(L<1.2?1.:(1.2+(L-1.2)/(1.+(L-1.2)*.30))/max(L,1e-3)),min(uK,1.));f.rgb*=g;gl_FragColor=vec4(c*(1.-clamp(f.a,0.,1.))+f.rgb,1.);}`, { tC: U(null), tF: U(null), uK: U(0), uHk: U(new T.Vector4()) });
    this.mFX = fsq(`varying vec2 vUv;uniform sampler2D t;uniform vec2 e;float l(vec3 c){return dot(c,vec3(.3,.59,.11));}
      void main(){vec3 m=texture2D(t,vUv).rgb;float M=l(m),a=l(texture2D(t,vUv+vec2(-1,-1)*e).rgb),b=l(texture2D(t,vUv+vec2(1,-1)*e).rgb),c=l(texture2D(t,vUv+vec2(-1,1)*e).rgb),d=l(texture2D(t,vUv+e).rgb);float mn=min(M,min(min(a,b),min(c,d))),mx=max(M,max(max(a,b),max(c,d)));
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*k,-8.,8.)*e;vec3 A=.5*(texture2D(t,vUv+g*(1./3.-.5)).rgb+texture2D(t,vUv+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,vUv-g*.5).rgb+texture2D(t,vUv+g*.5).rgb);float q=l(B);gl_FragColor=vec4(q<mn||q>mx?A:B,1.);}`, { t: U(null), e: U(new T.Vector2()) });
    this.rtE = [rt(1, 1), rt(1, 1)]; this.eI = 0; this.expReset = true; this.shake = 0; this.reflect = true; this.hooks = []; this.setQuality(qual);
  }
  pick(...k) { const o = {}; for (const n of k) o[n] = this.shared[n]; return o; }
  setQuality(k) { this.qk = QUAL[k] ? k : 'yuksek'; const q = this.q = QUAL[this.qk]; const sh = this.sun.shadow; sh.mapSize.set(q.shadow, q.shadow); if (sh.map) { sh.map.dispose(); sh.map = null; } this.mAO.defines.SMP = Math.max(q.ao, 4); this.mAO.needsUpdate = true; this.mVol.defines.STP = q.vol; this.mVol.needsUpdate = true; this.mCmp.uniforms.uAOon.value = q.ao ? 1 : 0; this.cw && this.resize(this.cw, this.ch, this.dpr); }
  resize(w, h, dpr = 1) {
    // tuval boyutu yalnız gerçekten değişince ayarlanır: her ayar tuvali siler, uyarlanır çözünürlükte bir kare siyah kalırdı
    this.cw = w; this.ch = h; this.dpr = dpr; const r = this.r, pr = Math.min(dpr, 2); if (this.kb !== w + 'x' + h + '@' + pr) { this.kb = w + 'x' + h + '@' + pr; r.setPixelRatio(pr); r.setSize(w, h, false); if (this.time) { this.bos = true; requestAnimationFrame(() => this.bos && this.render(0)); } }
    const mx = this.q.max || 1920, base = Math.min(1, mx / (w * pr)) * pr * Math.min(1, this.q.px), sc = Math.max(.3, this.q.fix ? this.q.fix / Math.max(w, h * 16 / 9) * this.dyn : base * this.dyn * (this.q.px > 1 && pr <= 1.01 ? Math.min(this.q.px, Math.max(1, mx / w)) : 1)); const W = Math.max(2, Math.round(w * sc)), H = Math.max(2, Math.round(h * sc)), q = this.q, ka = [W, H, this.qk, w, h].join(); if (this.ka === ka) return; this.ka = ka; this.W = W; this.H = H;
    for (const t of [this.rtM, this.rtA, this.rtB, this.rtAO, this.rtAB, this.rtV, this.rtR, this.rtL, this.rtS, this.rtF, ...(this.bl || [])]) { if (t) { t.depthTexture?.dispose(); t.dispose(); } }
    const dt = new T.DepthTexture(W, H, T.UnsignedIntType); dt.minFilter = dt.magFilter = N; this.rtM = rt(W, H, { depthBuffer: true, depthTexture: dt, samples: q.msaa });
    this.rtA = rt(W, H); this.rtB = rt(W, H); this.rtF = rt(W, H, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); const hw = W >> 1, hh = H >> 1; this.rtAO = rt(hw, hh); this.rtAB = rt(hw, hh); this.rtV = rt(hw, hh); this.rtR = rt(W * q.refl, H * q.refl, { depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.rtL = rt(W, H, { type: T.UnsignedByteType });
    this.bl = []; let a = hw, b = hh; for (let i = 0; i < 7 && a > 3 && b > 3; i++) { this.bl.push(rt(a, b)); a >>= 1; b >>= 1; } this.rtS = rt(this.bl[2].width, this.bl[2].height);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.shared.uRes.value.set(W, H); this.G.uAsp.value = w / h; this.shared.tDepth.value = dt; this.shared.tRefl.value = this.rtR.texture;
  }
  pass(m, t, clear) { const r = this.r; this.quad.material = m; r.setRenderTarget(t); if (clear) r.clear(); r.render(this.qs, this.qc); }
  makeEnv(scene) { const o = this.env; this.env = this.pm.fromScene(scene, .015, .1, 1500); this.scene.environment = this.env.texture; o?.dispose(); }
  // ıslak zemin için düzlem yansıması (y=0)
  mirror() {
    const c = this.cam, m = this.mc || (this.mc = new T.PerspectiveCamera()); m.matrixWorldAutoUpdate = false; const e = c.matrixWorld, S = new T.Matrix4().makeScale(1, -1, 1); m.matrixWorld.copy(S).multiply(e).multiply(new T.Matrix4().makeScale(1, -1, 1)); m.matrixWorldInverse.copy(m.matrixWorld).invert(); m.projectionMatrix.copy(c.projectionMatrix); m.far = c.far; m.near = c.near;
    const pl = new T.Plane(new T.Vector3(0, 1, 0), .02).applyMatrix4(m.matrixWorldInverse), cp = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = m.projectionMatrix, qv = new T.Vector4((Math.sign(cp.x) + P.elements[8]) / P.elements[0], (Math.sign(cp.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14]); cp.multiplyScalar(2 / cp.dot(qv)); P.elements[2] = cp.x; P.elements[6] = cp.y; P.elements[10] = cp.z + 1; P.elements[14] = cp.w; m.projectionMatrixInverse.copy(P).invert(); return m;
  }
  // hafif modeli olan ağları ve yansımada gizlenecekleri tek gezişte topla; ekranda küçük görünen ağ ana geçişte de hafif çizilir
  topla(o) {
    if (!o.visible) return; if (o.userData.noRefl) this.gz.push(o); if (o.isMesh && !o.customDepthMaterial && (o.isInstancedMesh || o.isSkinnedMesh)) o.customDepthMaterial = this.gm[o.isSkinnedMesh ? 2 : o.instanceColor ? 1 : 0]; const g = o.geometry, u = g?.userData;
    if (u?.hafif && o.isMesh) { let k = 0; if (u.esik) { const e = o.matrixWorld.elements, c = this.shared.uCam.value, s = Math.hypot(e[0], e[1], e[2]), R = g.boundingSphere.radius * s, d = Math.max(.1, Math.hypot(e[12] - c.x, e[13] + R * .9 - c.y, e[14] - c.z)), px = R * this.H * this.cam.projectionMatrix.elements[5] / d; k = o.userData._hf = px < u.esik * (this.q.fxaa ? 1.5 : 1) * (o.userData._hf ? 1.12 : 1) ? 1 : 0; } this.hl.push({ o, g, k, s: null }); }
    for (const c of o.children) this.topla(c);
  }
  // uyarlanır çözünürlük: rr son karenin süresi (ms). Ekran kartı yetişmezse çözünürlüğü iner, rahatlayınca çıkar.
  // Çıktıktan hemen sonra yeniden inerse o düzey tavan olur (gidip gelme yok); inmek hızı değiştirmiyorsa
  // darboğaz ekran kartı değildir (30 kare sınırı, yavaş işlemci): görüntü boşuna bozulmaz. Kalite düşürülmeliyse yeni adını döndürür.
  uyum(rr) {
    const u = this.uy || (this.uy = { a: [], t: 0, iyi: 0, kotu: 0, tav: 1, cik: -99, onc: null, bek: 0, bs: 15, bos: 0, k: this.qk }); if (u.k !== this.qk) { u.k = this.qk; u.tav = 1; u.iyi = u.kotu = 0; u.onc = null; u.a.length = 0; }
    u.t += rr / 1000; if (u.atla > 0) { u.atla--; return; } u.a.push(rr); if (u.a.length < 45) return; const m = u.a.sort((a, b) => a - b)[22]; u.a.length = 0; const tg = 17.4, d = this.dyn, kur = v => { this.dyn = v; this.resize(this.cw, this.ch, this.dpr); u.atla = 6; };
    if (u.onc) { const o = u.onc; u.onc = null; if (m > tg * 1.28 && m > o.m * .95) { if (++u.bos >= 2) { u.bos = 0; u.bek = u.t + (u.bs *= 3); u.kotu = 0; kur(o.ilk); return; } } else u.bos = 0; }
    if (m > tg * 1.28 && u.t > u.bek) { u.iyi = 0; if (d > .56) { if (u.t - u.cik < 14) u.tav = Math.max(.55, d - .08); u.onc = { m, ilk: u.bos ? u.ilk : d }; if (!u.bos) u.ilk = d; const h = d * Math.sqrt(tg / m); kur(Math.max(.55, Math.min(d - .08, Math.max(d - .24, h)))); } else if (m > tg * 1.36 && ++u.kotu > 3) { u.kotu = 0; return { uhd: 'sinematik', sinematik: 'yuksek', yuksek: 'orta', orta: 'dusuk' }[this.qk]; } }
    else { u.kotu = 0; if (m < tg * 1.02 && d < u.tav - .01) { if (++u.iyi > 6) { u.iyi = 0; u.cik = u.t; kur(Math.min(u.tav, d + .08)); } } else u.iyi = 0; }
  }
  render(dt) {
    const r = this.r, s = this.shared, c = this.cam, q = this.q; this.time += dt; s.uTime.value = this.time; r.info.reset(); c.updateMatrixWorld(); s.uCam.value.setFromMatrixPosition(c.matrixWorld);
    s.uPVP.value.copy(this.cut ? s.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse) : s.uVP.value); s.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (this.cut) { s.uPVP.value.copy(s.uVP.value); this.cut = false; } s.uIVP.value.copy(s.uVP.value).invert();
    for (const h of this.hooks) h(dt, this);
    this.bos = false; r.shadowMap.needsUpdate = true; this.hl.length = this.gz.length = 0; this.topla(this.scene);
    if (this.reflect) { const m = this.mirror(); s.uUseD.value = 0; s.uReflOn.value = 0; r.setRenderTarget(this.rtR); r.clear(); for (const o of this.gz) o.visible = false; for (const h of this.hl) h.o.geometry = h.g.userData.hafif; r.render(this.scene, m); r.render(this.fx, m); /* dünya matrisleri bu karede hazır: ana geçiş bin nesneyi yeniden hesaplamasın */ this.scene.matrixWorldAutoUpdate = this.fx.matrixWorldAutoUpdate = false; for (const h of this.hl) h.o.geometry = h.g; for (const o of this.gz) o.visible = true; s.uUseD.value = 1; }
    s.uReflOn.value = this.reflect ? 1 : 0; r.setRenderTarget(this.rtM); r.clear(); for (const h of this.hl) if (h.k) h.o.geometry = h.g.userData.hafif; r.render(this.scene, c); for (const h of this.hl) h.o.geometry = h.g;
    const hr = [this.rtAO.width, this.rtAO.height];
    if (q.ao) { this.mAO.uniforms.uRes.value.set(...hr); this.pass(this.mAO, this.rtAO); this.mAOB.uniforms.t.value = this.rtAO.texture; this.mAOB.uniforms.uRes.value.set(...hr); this.pass(this.mAOB, this.rtAB); }
    const vu = this.mVol.uniforms; vu.tSh.value = this.sun.shadow.map?.texture || null; vu.uShM.value.copy(this.sun.shadow.matrix); this.pass(this.mVol, this.rtV);
    const cu = this.mCmp.uniforms; cu.tC.value = this.rtM.texture; cu.tAO.value = this.rtAB.texture; cu.tV.value = this.rtV.texture; cu.uHR.value.set(...hr); this.pass(this.mCmp, this.rtA);
    const ek = this.efK || 0; if (ek > .02) { const cc = this.ccl || (this.ccl = new T.Color()), ca = r.getClearAlpha(); r.getClearColor(cc); r.setClearColor(0, 0); r.setRenderTarget(this.rtF); r.clear(); r.render(this.fx, c); r.setClearColor(cc, ca); const u = this.mEf.uniforms; u.tC.value = this.rtA.texture; u.tF.value = this.rtF.texture; u.uK.value = ek; this.pass(this.mEf, this.rtB); const x = this.rtA; this.rtA = this.rtB; this.rtB = x; } else { r.setRenderTarget(this.rtA); r.render(this.fx, c); }
    this.scene.matrixWorldAutoUpdate = this.fx.matrixWorldAutoUpdate = true;
    let src = this.rtA; if (this.dof.a > .02 && q.ao) { const u = this.mDF.uniforms; u.tC.value = src.texture; u.uDF.value.set(this.dof.f, this.dof.a, .017); u.uAs.value = this.W / this.H; this.pass(this.mDF, this.rtB); src = this.rtB; } const rad = this.mMB.uniforms.uRad.value; if (q.mb || rad.z > .002) { const to = src === this.rtA ? this.rtB : this.rtA; this.mMB.uniforms.tC.value = src.texture; this.mMB.uniforms.uMB.value = q.mb ? this.mbK ?? .3 : 0; this.pass(this.mMB, to); src = to; }
    const D = this.mDn.uniforms; let p = src; this.bl.forEach((b, i) => { D.t.value = p.texture; D.e.value.set(1 / p.width, 1 / p.height); D.f.value = i ? 0 : 1; this.pass(this.mDn, b); p = b; });
    this.mStreak.uniforms.t.value = this.bl[2].texture; this.mStreak.uniforms.e.value.set(1 / this.bl[2].width, 0); this.pass(this.mStreak, this.rtS);
    const ex = this.mExp.uniforms, ei = this.eI ^= 1; { /* sis rengi koyu olan (karanlık) haritalarda pozlama biraz açılır: karakterler okunur; aydınlık haritalar değişmez */ const f = this.fogU.uFogC.value, l = f.x * .25 + f.y * .6 + f.z * .15; ex.d.value = 1 + .18 * (1 - T.MathUtils.smoothstep(l, .022, .05)); } ex.t.value = this.bl[Math.min(4, this.bl.length - 1)].texture; ex.p.value = this.rtE[ei ^ 1].texture; ex.k.value = this.expReset ? 1 : 1 - Math.exp(-dt * 1.6); this.expReset = false; this.pass(this.mExp, this.rtE[ei]);
    const up = this.mUp.uniforms; for (let i = this.bl.length - 1; i > 0; i--) { up.t.value = this.bl[i].texture; up.e.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); up.k.value = [0, .75, .85, .95, 1, 1, 1][i]; this.pass(this.mUp, this.bl[i - 1]); }
    const F = this.mFin.uniforms; F.tC.value = src.texture; F.tB.value = this.bl[0].texture; F.tS.value = this.rtS.texture; F.tE.value = this.rtE[ei].texture;
    if (q.fxaa) { this.pass(this.mFin, this.rtL); this.mFX.uniforms.t.value = this.rtL.texture; this.mFX.uniforms.e.value.set(1 / this.W, 1 / this.H); this.pass(this.mFX, null); } else this.pass(this.mFin, null);
  }
  // güneş gölgesini hedefe sabitle (doku adımına yuvarlayarak titremeyi önle)
  fitSun(x, z) { const l = this.sun, d = this.sunDir, st = 92 / this.q.shadow; const R = new T.Vector3(d.z, 0, -d.x).normalize(), U2 = new T.Vector3().crossVectors(d, R).normalize(), p = new T.Vector3(x, 0, z), a = Math.round(p.dot(R) / st) * st - p.dot(R), b = Math.round(p.dot(U2) / st) * st - p.dot(U2); p.addScaledVector(R, a).addScaledVector(U2, b); l.target.position.copy(p); l.position.copy(p).addScaledVector(d, 130); }
}
