// Loki'nin seiðr'i (yeşil-altın büyü): ellerde rün çemberi, elden hedefe kıvrılarak akan şeritler, hedefte kilit mührü (üç halka tek tek
// yerine oturur), dikişler boyunca yürüyen rünler, salıverme ve Loki'nin büyü jesti (hazırlık → salış → tutma → toparlanma).
// gortak.js buyu() çağırır: seidr(G).at(L, q, { tip, e, n, r, w, h, sure, kanal, bitir, renk }). Her şey havuzdan gelir: üç çizim, çöp yok.
import * as T from 'three'; import { NOISE } from './glsl.js'; import { pose } from './rig.js'; import { MAGE, LM } from './fx.js'; import { kumasAdim } from './lokiKumas.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI, R = Math.random, vr = f => (R() * 2 - 1) * f, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(S(a), C(a)), geri = x => { const k = x - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };   // geri: hafif taşıp oturan açılış
const UP = V(0, 1, 0), Z = V(0, 0, 1), _a = V(), _b = V(), _c = V(), _d = V(), _u = V(), _w = V(), _q = new T.Quaternion(), _m = new T.Matrix4(), _s = V();
export const ALTIN = [2.5, 1.5, .36];                                   // seiðr'in altın vurgusu
const YESIL = [.25, 1.5, .46], VURGU = { ac: ALTIN, sasirt: [1.5, 2.3, 2.1], bagla: [2.5, 1.7, .40], cevir: [1.8, .55, 2.6] }, KOR = MAGE.map(v => v * 2.1), kat = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const NR = 12, NS = 36, NC = 16, EL = V(0, -.07, .035);                 // şerit havuzu, şerit dilimi, çember havuzu, avuç içi (el kemiği uzayı)
const ADD = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };   // ön çarpımlı: çizgi arkasını biraz örter, parlak zeminde beyaza dönmez
const SOFT = `uniform sampler2D tDepth;uniform vec2 uRes,uNF;uniform float uUseD;float sd(){if(uUseD<.5)return 1e5;float d=texture2D(tDepth,gl_FragCoord.xy/uRes).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}`;
// rün: bir direk, iki üç kol; u hücre içi 0..1, id tohum, p çizgi yumuşaklığı
const RUN = `float ln(float d,float w,float p){return smoothstep(w+p,w*.4,abs(d));}
float cz(vec2 p,vec2 a,vec2 b){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
float run(vec2 u,float id,float p){float h=fract(id*7.13),g=fract(id*3.71),x=.5+(g-.5)*.16;float d=cz(u,vec2(x,.13),vec2(x,.87));
  if(h<.25){d=min(d,cz(u,vec2(x,.82),vec2(x+.27,.62)));d=min(d,cz(u,vec2(x+.27,.62),vec2(x,.42)));}
  else if(h<.5){d=min(d,cz(u,vec2(x,.85),vec2(x+.29,.64)));d=min(d,cz(u,vec2(x,.60),vec2(x+.29,.39)));}
  else if(h<.75){d=min(d,cz(u,vec2(x-.27,.70),vec2(x,.50)));d=min(d,cz(u,vec2(x,.50),vec2(x+.27,.70)));}
  else d=min(d,cz(u,vec2(x-.25,.30),vec2(x+.25,.70)));
  if(fract(id*5.37)>.6)d=min(d,cz(u,vec2(x,.15),vec2(x-.23,.34)));return smoothstep(.055+p,.02,d);}`;
// Loki'nin büyü duruşları (göğüs uzayı; sol el parmaklı el, sağ el bileğini çevirir)
const PZ = {
  haz: pose({ h: [0, -.045, -.035, .03, .20, 0], s: [.03, .10, 0], c: [.05, .15, 0], n: [.10, -.14, 0], R: [-.05, -.03, .27], W: [.62, .70, .35], L: [.07, -.13, .25], Lq: [-.2, -.5, .8], g: 0, eR: .75, eL: .7, FR: [-.14, .09, -.16, 0, -.4], FL: [.12, .09, .06, 0, .15], k: .8, sl: .7 }),
  sal: pose({ h: [0, -.05, .05, .07, -.12, 0], s: [.05, -.07, 0], c: [.07, -.13, 0], n: [-.04, .08, 0], R: [-.19, -.08, .40], W: [.50, .82, .28], L: [.12, .06, .51], Lq: [-.6, .2, .45], g: 0, eR: .45, eL: .35, FR: [-.15, .09, -.19, 0, -.42], FL: [.13, .09, .24, 0, .1], k: .04, sl: .1 }),
  tut: pose({ h: [0, -.04, .03, .05, -.06, 0], s: [.04, -.03, 0], c: [.05, -.06, 0], n: [-.03, .04, .03], R: [-.20, -.01, .43], W: [.5, .82, .28], L: [.19, .08, .47], Lq: [-.55, .25, .5], g: 0, eR: .5, eL: .45, FR: [-.15, .09, -.17, 0, -.42], FL: [.13, .09, .22, 0, .1], k: .14, sl: .2 }),
  top: pose({ h: [0, -.02, 0, -.01, .04, 0], s: [-.01, .02, 0], c: [-.04, .05, 0], n: [-.08, -.05, .07], R: [-.40, -.03, .30], W: [.1, 1, .1], L: [.38, -.07, .31], Lq: [-.15, .3, 1.0], g: 0, eR: .5, eL: .5, FR: [-.13, .09, -.08, 0, -.3], FL: [.12, .09, .08, 0, .2], k: .25, sl: .3 }),
}, KAN = [...Array(27).keys(), 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 43];

export const seidr = G => G.sdr || (G.sdr = new Seidr(G));
export class Seidr {
  constructor(G) {
    this.G = G; this.l = []; this.kl = []; this.pp = new Float32Array(44); const fx = G.fx, su = fx.su, g = this.g = new T.Group(); G.eng.fx.add(g);
    // ---- rün çemberleri (el, yer, bağ halkası): tek çizimle basılır. aP: güç, dönüş, tohum, biçem (0 el, 1 yer, 2 bağ)
    const cg = new T.PlaneGeometry(2, 2), ia = n => new T.InstancedBufferAttribute(new Float32Array(NC * n), n).setUsage(T.DynamicDrawUsage); this.cP = ia(4); this.cC = ia(3); this.cE = ia(3); cg.setAttribute('aP', this.cP); cg.setAttribute('aC', this.cC); cg.setAttribute('aE', this.cE);
    const cm = this.cm = new T.InstancedMesh(cg, new T.ShaderMaterial({ ...ADD, uniforms: { ...su },
      vertexShader: `attribute vec4 aP;attribute vec3 aC,aE;varying vec2 vQ;varying float vZ;varying vec4 vP;varying vec3 vC,vE;void main(){vQ=position.xy;vP=aP;vC=aC;vE=aE;vec4 m=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: NOISE + SOFT + RUN + `varying vec2 vQ;varying float vZ;varying vec4 vP;varying vec3 vC,vE;uniform float uTime;
      void main(){float r=length(vQ);if(r>1.||vP.x<.003)discard;float so=clamp((sd()-vZ)*4.+.7,0.,1.);if(so<=0.)discard;float px=fwidth(r)*1.3,an=atan(vQ.y,vQ.x),rot=vP.y,a=0.,e=0.;
        if(vP.w>1.5){a=ln(r-.93,.035,px)*(.45+.55*sin(an*7.+rot*4.));e=ln(r-.80,.014,px)*step(.45,fract((an-rot)*2.2282));}
        else{a+=ln(r-.95,.016,px)+ln(r-.60,.011,px);e+=ln(r-.875,.007,px);
          {float N=12.,g=(an+rot)*N/6.28318;vec2 u=vec2(fract(g),(r-.635)/.21);if(u.y>0.&&u.y<1.)a+=run(u,h11(mod(floor(g),N)+vP.z*31.),px*5.)*1.15;}
          {float c=cos(rot*1.7),s=sin(rot*1.7);vec2 q=mat2(c,s,-s,c)*vQ;float k=0.;for(int i=0;i<3;i++){float o=float(i)*2.0944+.5236;k=max(k,ln(length(q-vec2(cos(o),sin(o))*.27)-.27,.009,px));}e+=k*step(r,.585);}
          e+=smoothstep(.075,.03,r);a+=exp(-r*r*2.6)*(.05+.45*vP.w)+exp(-abs(r-.95)*8.)*.10*(1.+2.*vP.w);}
        float k=vP.x*so*smoothstep(1.,.96,r);gl_FragColor=vec4((vC*a+vE*e*.8)*k,clamp(a*.4+e*.4,0.,.6)*min(k,1.));}` }), NC);
    cm.count = 0; cm.visible = false; cm.frustumCulled = false; cm.renderOrder = 4; cm.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(cm);
    // ---- şeritler: on iki kübik eğri tek ağda; konum özniteliği (eğri boyunca 0..1, kenar ±1, şerit no)
    const nv = NR * (NS + 1) * 2, U = new Float32Array(nv * 3), I = []; for (let r = 0, v = 0; r < NR; r++) for (let j = 0; j <= NS; j++) for (let s = -1; s < 2; s += 2, v++) { U[v * 3] = j / NS; U[v * 3 + 1] = s; U[v * 3 + 2] = r; if (j < NS && s < 0) I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(U, 3)); sg.setIndex(I);
    const v3 = n => [...Array(n)].map(() => V()), v4 = n => [...Array(n)].map(() => new T.Vector4());
    this.sU = { ...su, tW: fx.tW, uC: { value: V(...YESIL) }, uP: { value: v3(NR * 4) }, uQ: { value: v4(NR) }, uW: { value: v4(NR) }, uE: { value: v3(NR) } };
    const sm = this.sm = new T.Mesh(sg, new T.ShaderMaterial({ ...ADD, uniforms: this.sU,
      vertexShader: `uniform vec3 uP[${NR * 4}],uE[${NR}],uCam;uniform vec4 uQ[${NR}],uW[${NR}];uniform float uTime;varying vec2 vQ;varying float vZ,vL,vI,vS,vH,vT;varying vec3 vE;
      vec3 bz(int i,float t){float s=1.-t;return uP[i*4]*(s*s*s)+uP[i*4+1]*(3.*s*s*t)+uP[i*4+2]*(3.*s*t*t)+uP[i*4+3]*(t*t*t);}
      vec3 yol(int i,float t){vec3 p=bz(i,t),g=normalize(bz(i,t+.015)-bz(i,t-.015)+1e-6),n=normalize(cross(g,vec3(.13,1.,.21))),b=cross(g,n);float ph=t*uW[i].y*6.2832+uQ[i].w-uTime*2.2;return p+(n*cos(ph)+b*sin(ph))*uW[i].x*sin(3.14159*t);}
      void main(){int i=int(position.z+.5);vec4 q=uQ[i],w=uW[i];gl_Position=vec4(0.,0.,-9.,1.);vI=w.z;vQ=vec2(0.);vZ=1.;vL=0.;vS=0.;vH=0.;vT=0.;vE=vec3(0.);if(w.z<.002||q.x-q.y<.004)return;
        float t=position.x,tt=mix(q.y,q.x,t);vec3 p=yol(i,tt),g=normalize(yol(i,tt+.01)-p+1e-6),v=p-uCam;float dz=length(v);vec3 s=cross(g,v/dz);vI*=smoothstep(.05,.28,length(s));s=normalize(s+1e-5);
        vT=step(q.z,0.);float W=max(abs(q.z)*smoothstep(0.,.12,t)*(.55+.45*smoothstep(1.,.8,t)),dz*mix(.0013,.0008,vT));p+=s*position.y*W*3.5;
        vQ=vec2(position.y*3.5,t);vL=tt*w.w;vS=q.w;vE=uE[i];vH=step(q.x,.985);vec4 m=viewMatrix*vec4(p,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: SOFT + `varying vec2 vQ;varying float vZ,vL,vI,vS,vH,vT;varying vec3 vE;uniform vec3 uC;uniform float uTime;uniform sampler2D tW;
      void main(){float f=clamp((sd()-vZ)*2.+.5,0.,1.);if(f<=0.||vI<.002)discard;float t=vQ.y;
        float wv=.74+.26*sin(vL*1.7+vS*3.-uTime*1.6),x=vQ.x/wv,q=x*x;                                         // şeridin eni yumuşakça nefes alır
        float bd=exp(-q*.9),co=exp(-q*9.),kn=exp(-pow((abs(x)-1.25)*3.2,2.));                               // gövde, ince öz, iki kenar ipliği
        float n=texture2D(tW,vec2(x*.04+vS,vL*.18-uTime*.6)).b,ak=pow(.5+.5*sin(vL*3.4-uTime*8.+vS*9.),4.),bas=exp(-(1.-t)*16.)*vH;vec3 c;float al;
        float ha=1./(1.+q*1.6)*smoothstep(3.5,1.4,abs(x));if(vT>.5){c=vE*(co*(1.5+1.2*ak)+bd*.22+bas*bd*1.4);al=co*.5;}                                           // sarmaşık ipliği: yalnız altın öz
        else{c=uC*(bd*(.50+.6*n)+co*(1.3+1.0*ak)+ha*.14+bas*bd*2.2)+vE*(kn*(.34+.3*ak)+co*ak*.35+bas*co*1.2);al=clamp(bd*.30+co*.4,0.,.7);}
        float k=vI*f*smoothstep(0.,.06,t);gl_FragColor=vec4(c*k,al*min(k,1.));}` })); sm.visible = false; sm.frustumCulled = false; sm.renderOrder = 7; g.add(sm);
    this.rb = [...Array(NR)].map((_, i) => ({ i, c: null })); for (const w of this.sU.uW.value) w.set(0, 0, 0, 1);
    // ---- kilit mühürleri: üç dişli halka, rün kuşağı, anahtar deliği; dikişler boyunca yürüyen rünler. uSm: (yarı en | kol boyu, alt, üst, kip 0 ışınsal 1 kapı)
    this.ml = [0, 1].map(() => { const u = { ...su, uC: { value: V(...YESIL) }, uE: { value: V(...ALTIN) }, uK: { value: 0 }, uR: { value: 1 }, uSz: { value: new T.Vector2(1, 1) }, uA: { value: V() }, uL: { value: V() }, uF: { value: V() }, uOpen: { value: 0 }, uSeam: { value: 0 }, uAp: { value: 1 }, uSm: { value: new T.Vector4(1, -1, 1, 0) }, uSd: { value: R() * 9 } };
      const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ ...ADD, uniforms: u,
        vertexShader: `uniform vec2 uSz;varying vec2 vQ;varying float vZ;void main(){vQ=position.xy*uSz;vec4 m=viewMatrix*modelMatrix*vec4(position.xy*uSz,0.,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`,
        fragmentShader: NOISE + SOFT + RUN + `varying vec2 vQ;varying float vZ;uniform vec3 uC,uE,uA,uL,uF;uniform float uK,uR,uOpen,uSeam,uSd,uTime,uAp;uniform vec4 uSm;
        void main(){float so=clamp((sd()-vZ)*2.5+.75,0.,1.);if(so<=0.||uK<.003)discard;vec2 m=vQ,p=m/uR;float r=length(p),an=atan(p.y,p.x),px=fwidth(r)*1.3,pm=length(fwidth(m)),ex=1.+uOpen*.6,a=0.,e=0.,l3=uL.x*uL.y*uL.z;
          if(r<1.12*ex){
            for(int i=0;i<3;i++){float R0=(i==0?.30:i==1?.56:.84)*ex,w=i==0?.050:i==1?.042:.036,N=i==0?3.:i==1?5.:7.;float ang=an-1.5708+(i==0?uA.x:i==1?uA.y:uA.z),lk=i==0?uL.x:i==1?uL.y:uL.z,fl=i==0?uF.x:i==1?uF.y:uF.z;
              float sg=fract(ang*N/6.28318+.04),dis=smoothstep(.0,.025,sg-.08)*smoothstep(0.,.08,uAp*1.3-fract(ang*.159155+float(i)*.37)),d=r-R0,bd=smoothstep(w+px,w-px,abs(d)),kn=ln(abs(d)-w,.0045,px),tk=bd*step(.5,fract(sg*5.))*.30;
              a+=(kn*.95+tk+bd*.08)*dis*(.55+.45*lk)+bd*dis*fl*.8;e+=(kn*.75+bd*.22)*dis*lk+bd*dis*fl*1.5;}
            {float N=18.,g=(an-uTime*.05)*N/6.28318;vec2 u=vec2(fract(g),(r/ex-.625)/.165);if(u.y>0.&&u.y<1.){float id=mod(floor(g),N);a+=run(u,h11(id+uSd*17.),px*6.)*(.30+.95*clamp((uL.x+uL.y+uL.z)*.34+.18*sin(uTime*3.+id),0.,1.))*smoothstep(0.,.1,uAp*1.2-id/N);}}
            {vec2 q=vec2(p.x,p.y-1.02*ex);e+=smoothstep(0.,.012+px,q.y+.10-abs(q.x)*1.6)*smoothstep(0.,-.012,q.y)*(.5+1.2*l3);}                        // üstteki sabit diş
            {float kh=max(smoothstep(.078+px,.062,length(p-vec2(0.,.025))),smoothstep(.032+px,.020,abs(p.x))*step(p.y,.025)*smoothstep(-.155,-.14,p.y));e+=(kh*(.30+1.3*(uL.x+uL.y+uL.z)*.333)+ln(r-.135,.006,px)*.5)*(1.-uOpen);}
            {float sl=smoothstep(.030+px,.010,abs(p.x))*step(.12,p.y)*smoothstep(.96*ex,.90*ex,p.y);e+=sl*l3*(1.2+3.*uOpen*(1.-uOpen));}          // dişler hizalanınca açılan yol
            a+=exp(-r*r*1.5)*.06;}
          // dikişler: d mühürden yol (m), v dikişe dik uzaklık (m)
          {float cs,cw,D,d=-1.,v=0.,sid=0.;
            bool kp=uSm.w>.5;if(!kp){float Ro=uR*1.36*(1.+uOpen*.35);cs=uR*.214;cw=uR*.26;D=3.14159*uR*1.36;d=abs(atan(p.x,p.y))*uR*1.36+.001;v=r*uR-Ro;sid=p.x>0.?4.:5.;}
            else{cs=.36;cw=.32;float hw=uSm.x,yb=uSm.y,yt=uSm.z,r0=uR*1.02;D=max(yt,-yb)+hw+(yt-yb)*.5-r0;
              if(abs(m.x)<cw*.5&&m.y>yb&&m.y<yt){v=m.x;d=abs(m.y)-r0*ex;sid=m.y>0.?1.:2.;}
              else if(abs(m.y-yt)<cw*.5&&abs(m.x)<hw+cw*.5){v=m.y-yt;d=yt+abs(m.x)-r0;sid=m.x>0.?3.:4.;}
              else if(abs(m.y-yb)<cw*.5&&abs(m.x)<hw+cw*.5){v=m.y-yb;d=-yb+abs(m.x)-r0;sid=m.x>0.?5.:6.;}
              else if(abs(abs(m.x)-hw)<cw*.5&&m.y>yb&&m.y<yt){v=abs(m.x)-hw;d=(m.y>(yt+yb)*.5?yt+hw+(yt-m.y):-yb+hw+(m.y-yb))-r0;sid=m.x>0.?7.:8.;}}
            if(d>0.&&d<D&&abs(v)<cw*.5+(kp?0.:.03*uR)){float cell=floor(d/cs),q=(uSeam*D-cell*cs)/cs,lit=clamp(q,0.,1.),bas=exp(-max(q-1.,0.)*.5);
              float gl=run(kp?vec2(v/cw+.5,fract(d/cs)):vec2(fract(d/cs),v/cw+.5),h11(cell+sid*13.+uSd*7.),pm/cw*1.3),on=clamp(uSeam*D/cs-d/cs,0.,1.),st=kp?smoothstep(.022+pm,.008,abs(v))*step(.5,fract(d/(cs*.5)))*on:(ln(abs(v)-cw*.5,.004*uR,pm)*.9)*on;
              a+=(gl*(.55+.25*sin(uTime*4.+cell*1.7))+st*.35)*lit*(1.+1.5*uOpen*(1.-uOpen));e+=gl*lit*bas*1.6;}}
          if(uSm.w>.5){float bm=smoothstep(.07+.5*uOpen,0.,abs(m.x))*step(uSm.y,m.y)*step(m.y,uSm.z)*uOpen*(1.-uOpen)*4.;e+=bm*1.6;}else e+=exp(-pow((r-ex*1.15)*3.5,2.))*uOpen*(1.-uOpen)*2.2;
          float dk=smoothstep(1.07*ex,.99*ex,r)*(uSm.w>.5?.55:.44)*(1.-uOpen)*min(1.,uAp*2.);float k=uK*so;gl_FragColor=vec4((uC*a*.8+uE*e*.6)*k,clamp(a*1.1+e*1.1+dk,0.,.93)*min(k,1.));}` }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 4; g.add(m); return { m, u, c: null }; });
    // gölgelendiriciler ilk büyüde takılmasın (hedef rengi çizimdekiyle aynı olmalı: allies.js compile)
    try { const e = G.eng, ht = e.r.getRenderTarget(); e.r.setRenderTarget(e.rtM); try { e.r.compile(g, e.cam, e.fx); } finally { e.r.setRenderTarget(ht); } } catch { }
  }
  son(a) { for (let i = this.l.length; i--;) if (this.l[i].a === a) return this.l[i]; return null; }
  // Loki'nin paltosu ve pelerini (lokiKumas.js): hazırlıkta içe çekilir, salışta savrulur, tutarken dalgalanır, sonra söner; yürürken hafif salınır
  kumas(a) { if (a?.mat?.userData.u?.uKm && !this.kl.includes(a)) this.kl.push(a); return this; }
  kumasTik(dt) {
    for (let i = this.kl.length; i--;) { const a = this.kl[i]; if (!a.rig?.root?.parent) { this.kl.splice(i, 1); continue; } if (a.vis === false) continue; const c = this.son(a); let f = 0, s = 0, w = .04;
      if (c) { const t = c.t, son = c.bit ? t - c.tB : 0, g = c.hiz ? .75 : 1;
        if (c.bit === 2) w = .2; else if (c.bit === 1) { const k = 1 - ss(.08, .34, son); f = .85 * k * g; s = .7 * k * g; w = .1 + .5 * k; }
        else if (t < c.tS && !c.sicak) { f = -.3; s = -.1; w = .1; } else if (t < c.tS + .32) { f = g; s = g; w = .6; } else { f = (.30 + .5 * c.rc) * g; s = .30 * g; w = 1; } }
      else { const v = Math.min(1, (a.v || 0) / 8.4); s = v * .45; f = v * .08; w = .04 + Math.min(1, (a.v || 0) / 3) * .35; }
      kumasAdim(a, dt, f, s, w); }
  }
  // Loki bu büyüyle meşgul mü (yürümesin, yönünü büyü tutsun)
  mesgul(L) { for (const c of this.l) if (c.L === L && (!c.bit || c.bit === 1 && c.t - c.tB < .3)) return true; return false; }
  // ---- büyü başlat (ya da aynı hedefte süreni uzat). q: hedef nokta (kopya), o: { tip, e, n, r, w, h, taban, sure, tut, kanal, bitir, renk }
  at(L, q, o = {}) {
    const G = this.G, fx = G.fx, a = L.a, e = o.e || null, tip = o.tip || 'ac', hiz = !!e, mev = this.l.filter(c => c.L === L && !c.bit); this.kumas(a);
    for (const c of mev) if (e ? c.e === e : !c.e && c.q.distanceToSquared(q) < 9) {
      if (o.bitir) this.bitir(c, 1); else if (hiz) c.tB0 = Math.max(c.tB0, c.t + .5); else { c.uz = c.t + (o.tut ?? 2.3); if (o.kanal) c.kanal = o.kanal; else if (!c.kanal && !c.oto) { c.oto = true; c.cyc = [0, .29, .57, .85][c.kl.filter(Boolean).length] * 1.6; } c.tA = 1e9; }
      return c; }
    if (!hiz) for (const c of mev) if (!c.e) this.bitir(c, 2);                                  // başka kapıya dönüyor: öncekinin ışığı söner
    if (mev.length >= 3) { fx.glow(q, 1.2, MAGE, .3, 1.2); return null; }                          // havuz dolu: kısa bir parıltı yeter
    const sicak = mev.length > 0, az = fx.k < .6, d0 = Math.hypot(q.x - a.pos.x, q.z - a.pos.z), tS = hiz ? .09 : sicak || o.bitir ? .14 : .40, tY = hiz ? .16 : cl(.2 + d0 * .02, .26, .46), tV = tS + tY, vg = VURGU[o.renk || tip] || ALTIN;
    const c = { L, a, e, tip, q: q.clone(), ac: !hiz, hiz, sicak, t: 0, tS, tY, tV, tA: o.kanal ? 1e9 : o.bitir ? tV + .25 : o.sure ?? Math.max(tV + .95, 1.85), tB0: .8, tB: 1e9, tE: 1e9, bit: 0, uz: o.kanal ? o.tut ?? 2.3 : 0, kanal: o.kanal || null, oto: false,
      vg, vk: kat(vg, 1.5), sd: R() * 9, hl: V(), hr: V(), dir: V(0, 0, 1), el: 0, E: 0, K: 0, rc: 0, lp: 0, psi: 0, psiT: 0, vard: 0, A: [R() * 6, R() * 6, R() * 6], Ah: [0, 0, 0], Lk: [0, 0, 0], F: [0, 0, 0], kl: [false, false, false], seam: 0, cyc: 0, rb: [], ml: null, lt: null, lh: null, n: V(), sx: V(), sy: V(), r: o.r ?? (hiz ? 1.4 * (e.s || 1) : 1.5), kapi: null, duy: null };
    // mührün düzlemi: verilmişse o; yerdeki hedefte yere serilir; yoksa Loki'ye bakar
    if (!hiz) {
      const yer = !o.n && q.y < .75; if (o.n) c.n.copy(o.n).normalize(); else if (yer) c.n.copy(UP); else { c.n.set(a.pos.x - q.x, 0, a.pos.z - q.z); if (c.n.lengthSq() < .01) c.n.set(0, 0, 1); c.n.normalize(); }
      if (Math.abs(c.n.y) > .7) { c.sy.set(q.x - a.pos.x, 0, q.z - a.pos.z); if (c.sy.lengthSq() < .01) c.sy.set(0, 0, 1); c.sy.addScaledVector(c.n, -c.sy.dot(c.n)).normalize(); } else c.sy.copy(UP).addScaledVector(c.n, -c.n.y).normalize(); c.sx.crossVectors(c.sy, c.n).normalize();
      if (yer) c.q.y = Math.max(q.y, .1); if (o.w && o.h) { const yb = (o.taban ?? 0) - q.y; c.kapi = { hw: o.w / 2, yb, yt: yb + o.h }; }
      c.ml = this.ml.find(m => !m.c) || null; if (c.ml) { c.ml.c = c; c.ml.u.uSd.value = c.sd; }
      c.lt = { p: c.q.clone(), c: [LM[0], LM[1], LM[2]], k: 0, life: 0, t: 0, dist: 15 + c.r * 3 }; fx.lights.push(c.lt);
    }
    c.lh = { p: V(a.pos.x, a.pos.y + 1.3, a.pos.z), c: LM, k: 0, life: 0, t: 0, dist: 9 }; fx.lights.push(c.lh);
    // şeritler
    const n = hiz ? (az ? 2 : 3) : az ? 3 : 5; for (const r of this.rb) { if (c.rb.length >= n) break; if (r.c) continue; r.c = c; r.a1 = R() * 6.28; r.a2 = R() * 6.28; r.w1 = (.5 + R() * .7) * (R() < .5 ? -1 : 1); r.w2 = .4 + R() * .6; r.k = .55 + R() * .6; r.w = .075 + R() * .03; r.amp = .05 + R() * .07; r.tur = .6 + R() * .8; r.ph = R() * 6.28; r.ana = null; c.rb.push(r); }
    { const m = hiz ? 2 : az ? 2 : 3; for (let j = m; j < c.rb.length; j++) { const r = c.rb[j], b = c.rb[j - m]; r.ana = b; r.w = -.028; r.amp = .13 + R() * .05; r.tur = 2.6 + R() * 1.6; } }   // sarmaşık: ana şeridin eğrisine dolanır
    // Loki: yüz, bakış, jest (poz kancası: allies.js Ally.update)
    a.look = c.q.clone(); if (a.rig?.world) { if (!a._sp) a._sp = this.pozla(a); a.poz = a._sp; if (a.yz && !sicak) { c.duy = [a.yz.duygu, a.yz.k]; a.duy?.('azim', .7); } }
    G.audio.play(hiz ? 'whoosh' : 'recall', c.lh.p, hiz ? .6 : .4); this.l.push(c); return c;
  }
  // kind 1: salıverme (kilit açılır, şeritler hedefe çekilir, eller açılır); 2: sönme (yarıda kaldı ya da hedef değişti)
  bitir(c, kind) {
    if (c.bit) return; const G = this.G, fx = G.fx, p = c.q; c.bit = kind; c.tB = c.t; c.tE = c.t + (kind === 1 ? (c.hiz ? .5 : .75) : .42); if (kind !== 1) return;
    if (c.ac && c.vard) {
      for (let i = 0; i < 3; i++) { c.kl[i] = true; c.F[i] = 1; c.Ah[i] = Math.round(c.A[i] / (6.28318 / [3, 5, 7][i])) * (6.28318 / [3, 5, 7][i]); } c.lp = 2.2; c.rc = 1;
      _a.copy(p).addScaledVector(c.n, .2); fx.ring(_a, c.r * 2.3, MAGE, .55, c.n); fx.ring(_a, c.r * 3.3, c.vg, .8, c.n); fx.glow(_a, c.r * 2.4, MAGE, .34, 1.05); fx.sparks(_a, 30, 8, c.vg, { dir: c.n, cone: 1.2, up: 1.5, life: 1.3, k: 2.6 }); fx.sparks(_a, 16, 5, MAGE, { dir: c.n, cone: 1.4, up: 1, life: 1.1 });
      fx.embers(_a, 22, c.r * .9, MAGE, { h: c.r * .8, up: 1.1, sp: 1.6, k: 2.2, life: .8 }); fx.shock(_a, .2, 1.5); G.audio.play('ready', p, .7); G.audio.play('vanish', p, .5);
    }
    if (c.duy && c.a.yz?.duygu === 'azim') c.a.duy?.('alay', .8);
  }
  birak(c) {
    const G = this.G, a = c.a; for (const r of c.rb) { r.c = null; this.sU.uW.value[r.i].z = 0; } c.rb.length = 0; if (c.ml) { c.ml.c = null; c.ml.m.visible = false; c.ml = null; } if (c.lt) G.unlight(c.lt); if (c.lh) G.unlight(c.lh); c.lt = c.lh = null;
    if (!this.l.some(x => x !== c && x.a === a)) { if (a.poz === a._sp) a.poz = null; if (c.duy && a.yz && (a.yz.duygu === 'azim' || a.yz.duygu === 'alay')) a.duy?.(c.duy[0], c.duy[1]); }
  }
  sil() { for (const c of this.l) this.birak(c); this.l.length = 0; this.cm.count = 0; this.cm.visible = this.sm.visible = false; }
  cem(p, n, r, k, rot, sd, st, c, e) { const i = this.cn; if (i >= NC || k < .004 || r < .004) return; this.cn++; _m.compose(p, _q.setFromUnitVectors(Z, n), _s.set(r, r, r)); this.cm.setMatrixAt(i, _m); const P = this.cP.array; P[i * 4] = k; P[i * 4 + 1] = rot; P[i * 4 + 2] = sd; P[i * 4 + 3] = st; this.cC.array.set(c, i * 3); this.cE.array.set(e, i * 3); }
  kilitle(c, i, on) {
    const G = this.G, fx = G.fx; c.kl[i] = on; const st = 6.28318 / [3, 5, 7][i]; if (!on) return; c.Ah[i] = Math.round(c.A[i] / st) * st; c.F[i] = 1; c.rc = 1; c.lp = Math.max(c.lp, 1); c.psiT += .85;
    const rr = c.r * [.30, .56, .84][i]; for (let k = 0, n = Math.ceil(7 * fx.k); k < n; k++) { const an = R() * 6.28; _a.copy(c.q).addScaledVector(c.sx, C(an) * rr).addScaledVector(c.sy, S(an) * rr).addScaledVector(c.n, .15); fx.p(0, _a.x, _a.y, _a.z, c.sx.x * C(an) * 2.5 + c.n.x * 1.5 + vr(.6), c.sy.y * S(an) * 2.5 + 1 + vr(.6), c.sx.z * C(an) * 2.5 + c.n.z * 1.5 + vr(.6), .3 + R() * .4, .02, .004, 1.6, 8, c.vk); }
    G.audio.play('tick', c.q, .8);
  }
  // ---- her kare (gortak.js gTik)
  tik(dt) {
    this.kumasTik(dt); if (!this.l.length) { this.cm.count = 0; this.cm.visible = this.sm.visible = false; return; } this.cn = 0;
    for (let i = this.l.length; i--;) { const c = this.l[i]; if (this.adim(c, dt)) { this.birak(c); this.l.splice(i, 1); } }
    const n = this.cn; this.cm.count = n; this.cm.visible = n > 0; if (n) { this.cm.instanceMatrix.needsUpdate = this.cP.needsUpdate = this.cC.needsUpdate = this.cE.needsUpdate = true; } this.sm.visible = this.rb.some(r => r.c);
  }
  adim(c, dt) {
    const G = this.G, fx = G.fx, a = c.a, L = c.L, q = c.q, e = c.e; c.t += dt; const t = c.t; if (L.bitti || a.vis === false || t >= c.tE) return true;
    if (e) { if (e.dead || e.free) { if (!c.bit) this.bitir(c, 2); } else e.aim(q); }
    if (!c.bit) { if (c.hiz) { if (t >= c.tB0) this.bitir(c, 1); } else if (c.kanal || c.oto) { if (t >= c.uz) this.bitir(c, c.kanal ? 2 : 1); } else if (t >= c.tA) this.bitir(c, 1); }
    const bit = c.bit, son = bit ? t - c.tB : 0, yeni = this.son(a) === c, rg = a.rig?.world ? a.rig : null, hl = c.hl, hr = c.hr, kk = fx.k;
    if (rg) { rg.world('handL', EL, hl); rg.world('handR', EL, hr); } else { hl.set(a.pos.x + .2, a.pos.y + 1.4, a.pos.z); hr.set(a.pos.x - .2, a.pos.y + 1.4, a.pos.z); }
    // Loki hedefe döner (ani değil), kollar hedefin yüksekliğine uzanır
    if (yeni && !bit) { const d = wrap(Math.atan2(q.x - a.pos.x, q.z - a.pos.z) - a.yaw); a.yaw += cl(d, -9 * dt, 9 * dt); a.v = 0; }
    c.el += (cl(Math.atan2(q.y - a.pos.y - 1.25, Math.hypot(q.x - a.pos.x, q.z - a.pos.z)), -.5, .8) - c.el) * (1 - Math.exp(-dt * 7));
    c.rc *= Math.exp(-dt * 7); c.lp *= Math.exp(-dt * 5); c.psi += (c.psiT - c.psi) * (1 - Math.exp(-dt * 14));
    const mid = _d.addVectors(hl, hr).multiplyScalar(.5), dir = c.dir.subVectors(q, mid), dist = dir.length() || 1; dir.divideScalar(dist);
    let E = ss(.03, c.tS + .05, t); if (bit === 1) E *= 1 - ss(.14, .55, son); else if (bit === 2) E *= 1 - ss(0, .32, son); c.E = E;
    // ---- el çemberleri, yerdeki parıltı
    const ac = geri(ss(.05, c.tS + .12, t)), pul = 1 + .05 * S(t * 9) + .3 * c.rc + (bit === 1 ? .5 * ss(0, .2, son) : 0);
    this.cem(_a.copy(hl).addScaledVector(dir, .08), dir, .14 * ac * pul, E * 1.05, t * 2.4 + c.sd, c.sd, 0, YESIL, c.vg); this.cem(_a.copy(hr).addScaledVector(dir, .08), dir, .12 * ac * pul, E * .95, -t * 2.9 - c.sd, c.sd + 3, 0, YESIL, c.vg);
    if (yeni) this.cem(_a.set(a.pos.x, a.pos.y + .07, a.pos.z), UP, (1.1 + .06 * S(t * 2.2)) * ac, E * .5, t * .55, c.sd + 7, 1, YESIL, c.vg);
    c.lh.p.copy(mid).addScaledVector(dir, .3); c.lh.k = E * (12 + 14 * c.rc);
    if (E > .25 && R() < dt * 18 * kk) { const h = R() < .5 ? hl : hr; fx.p(3, h.x + vr(.09), h.y + vr(.09), h.z + vr(.09), vr(.35), .25 + R() * .6, vr(.35), .5 + R() * .6, .018 + R() * .02, .005, .6, -.4, R() < .35 ? c.vk : KOR); }
    // ---- vardı: mühür yanar
    if (!c.vard && t >= c.tV && !bit) { c.vard = 1; c.lp = 1.3; G.audio.play('hex', q); if (c.hiz) { const s = e?.s || 1; fx.glow(q, 1.3 * s, MAGE, .3, 1.1); fx.sparks(q, 12, 6, c.vg, { k: 2.4 }); fx.ring(_a.set(q.x, Math.max(.08, (e?.pos.y || 0) + .08), q.z), 2 * s, MAGE, .7); } else { _a.copy(q).addScaledVector(c.n, .2); fx.glow(_a, c.r * 1.5, MAGE, .3, .9); fx.sparks(_a, 12, 4, c.vg, { dir: c.n, cone: 1.3, k: 2.4 }); } }
    // ---- şeritler
    _u.crossVectors(dir, UP); if (_u.lengthSq() < .001) _u.set(1, 0, 0); _u.normalize(); _w.crossVectors(_u, dir); const P = this.sU.uP.value, Qs = this.sU.uQ.value, Ws = this.sU.uW.value, Es = this.sU.uE.value, N = c.rb.length;
    for (let j = 0; j < N; j++) { const r = c.rb[j], sol = j % 2 === 0, o = r.i * 4, P0 = P[o], P1 = P[o + 1], P2 = P[o + 2], P3 = P[o + 3], th = t * 2.4 * (sol ? 1 : -1) + j * 2.1; let len;
      if (r.ana) { const b = r.ana.i * 4; P0.copy(P[b]); P1.copy(P[b + 1]); P2.copy(P[b + 2]); P3.copy(P[b + 3]); len = Ws[r.ana.i].w; } else {
      P0.copy(sol ? hl : hr).addScaledVector(dir, .08).addScaledVector(_u, C(th) * .10).addScaledVector(_w, S(th) * .10);
      if (c.hiz) { const s = (e?.s || 1) * .3; P3.copy(q).addScaledVector(_u, C(th * .7 + j) * s).addScaledVector(_w, S(th * .7 + j) * s); } else { const th3 = j / N * 6.28318 + t * .5, rr = c.r * .56; P3.copy(q).addScaledVector(c.sx, C(th3) * rr).addScaledVector(c.sy, S(th3) * rr).addScaledVector(c.n, .12); }
      len = _a.subVectors(P3, P0).length(); const mg = Math.min(len * .2, 1.3) * r.k, a1 = r.a1 + t * r.w1, a2 = r.a2 - t * r.w2;
      P1.copy(P0).addScaledVector(_a, .30).addScaledVector(_u, C(a1) * mg).addScaledVector(_w, S(a1) * mg + len * .05); P2.copy(P0).addScaledVector(_a, .72).addScaledVector(_u, C(a2) * mg * .7).addScaledVector(_w, S(a2) * mg * .7 + len * .04); }
      const x = cl((t - c.tS - (r.ana ? .05 : j * .035)) / c.tY), hd = 1 - (1 - x) * (1 - x); let tl = 0, I = x > 0 ? .9 : 0; if (bit === 1) tl = ss(0, .3, son - j * .02) * .999; else if (bit === 2) I *= 1 - ss(0, .3, son);
      Qs[r.i].set(hd, tl, r.w * (c.hiz ? .8 : 1), r.ph); Ws[r.i].set(r.amp, r.tur, I * (.86 + .14 * S(t * 11 + j * 2.3)), len); Es[r.i].set(c.vg[0], c.vg[1], c.vg[2]);
      if (x > 0 && x < 1 && !r.ana) { const s = hd, k = 1 - s; _b.copy(P0).multiplyScalar(k * k * k).addScaledVector(P1, 3 * k * k * s).addScaledVector(P2, 3 * k * s * s).addScaledVector(P3, s * s * s); fx.p(2, _b.x, _b.y, _b.z, 0, 0, 0, .12, .34, .2, 0, 0, KOR); if (R() < .5 * kk) fx.p(3, _b.x, _b.y, _b.z, vr(.5), .2 + R() * .5, vr(.5), .4 + R() * .4, .02, .005, .8, -.3, c.vk); } }
    // ---- hızlı büyü (düşman): ayak altında çember, 'bagla'da gövdeyi saran iki halka
    if (c.hiz) { let K = c.vard ? ss(0, .16, t - c.tV) : 0; if (bit) K *= 1 - ss(.05, c.tE - c.tB, son); c.K = K; const s = e?.s || 1, py = e?.pos.y || 0;
      if (K > .01 && e) { if (py < 2) this.cem(_a.set(e.pos.x, py + .08, e.pos.z), UP, c.r * (1.25 - .25 * K), K * .9, t * 1.6, c.sd + 5, 1, YESIL, c.vg); else this.cem(_a.copy(q), _b.copy(dir).negate(), c.r * (1.2 - .2 * K), K, t * 1.6, c.sd + 5, 0, YESIL, c.vg);
        if (c.tip === 'bagla' || c.tip === 'cevir') for (let j = 0; j < 2; j++) this.cem(_a.set(e.pos.x, py + (.55 + j * .62) * s, e.pos.z), UP, ((e.rad || .7) + .25 + 1.1 * (1 - K)) * (c.tip === 'cevir' ? .8 : 1), K * 1.2, (j ? -1 : 1) * t * 3.2, c.sd + j, 2, c.vg, YESIL); }
      return false; }
    // ---- kilit mührü (kapı / mühür)
    let K = c.vard ? ss(0, .14, t - c.tV) : 0; if (bit === 1) K *= 1 - ss(.26, .70, son); else if (bit === 2) K *= 1 - ss(0, .36, son); c.K = K;
    // kilitler: kanal ilerlemesi, kendi kendine dönen döngü ya da tek büyünün üç vuruşu
    if (c.vard && !bit) { let n = 0; if (c.kanal) { const p = cl(+c.kanal() || 0); n = Math.floor(p * 3 + .001); c.seam += (p - c.seam) * (1 - Math.exp(-dt * 3)); }
      else if (c.oto) { c.cyc += dt; const k = c.cyc / 1.6; n = k < .28 ? 0 : k < .56 ? 1 : k < .84 ? 2 : 3; if (k >= 1.12) { c.cyc = 0; n = 0; c.lp = 1.4; for (let i = 0; i < 3; i++) c.F[i] = .8; _a.copy(q).addScaledVector(c.n, .2); fx.ring(_a, c.r * 2, MAGE, .5, c.n); } c.seam = Math.max(c.seam, ss(c.tV, c.tV + 2.2, t)); }
      else { const sp = (c.tA - c.tV - .2) / 3; for (let i = 0; i < 3; i++) if (t >= c.tV + .12 + (i + .6) * sp) n = i + 1; c.seam = ss(c.tV, c.tA - .08, t); }
      for (let i = 0; i < 3; i++) if ((i < n) !== c.kl[i]) this.kilitle(c, i, i < n); }
    const HZ = [1.7, -1.25, .85]; for (let i = 0; i < 3; i++) { if (c.kl[i]) c.A[i] += (c.Ah[i] - c.A[i]) * (1 - Math.exp(-dt * 16)); else c.A[i] += HZ[i] * dt; c.Lk[i] += ((c.kl[i] ? 1 : 0) - c.Lk[i]) * (1 - Math.exp(-dt * 9)); c.F[i] *= Math.exp(-dt * 5); }
    const open = bit === 1 ? ss(0, .62, son) : 0; if (bit === 1) c.seam = Math.min(1, c.seam + dt * 2);
    if (c.ml) { const m = c.ml.m, u = c.ml.u, kp = c.kapi; m.visible = K > .003; if (m.visible) {
        m.position.copy(q).addScaledVector(c.n, Math.abs(c.n.y) > .7 ? .03 : .14); _m.makeBasis(c.sx, c.sy, c.n); m.quaternion.setFromRotationMatrix(_m);
        if (kp) { u.uSz.value.set(kp.hw + .35, Math.max(kp.yt, -kp.yb) + .35); u.uSm.value.set(kp.hw, kp.yb, kp.yt, 1); } else { const rs = c.r * 2.1; u.uSz.value.set(rs, rs); u.uSm.value.set(rs, 0, 0, 0); }
        u.uK.value = K * (.9 + .1 * S(t * 13)); u.uR.value = c.r; u.uA.value.set(c.A[0], c.A[1], c.A[2]); u.uL.value.set(c.Lk[0], c.Lk[1], c.Lk[2]); u.uF.value.set(c.F[0], c.F[1], c.F[2]); u.uOpen.value = open; u.uSeam.value = c.seam; u.uAp.value = ss(0, .5, t - c.tV); u.uE.value.set(c.vg[0], c.vg[1], c.vg[2]); } }
    if (c.lt) { const l = c.lt, g = Math.min(1, c.lp * .5); l.p.copy(q).addScaledVector(c.n, .6); l.k = K * (24 + 6 * S(t * 7) + 60 * c.lp); l.c[0] = LM[0] + (.75 - LM[0]) * g; l.c[2] = LM[2] + (.34 - LM[2]) * g; }
    // mührün çevresinde süzülen korlar
    if (K > .3 && R() < dt * 16 * kk) { const an = R() * 6.28, rr = c.r * (.35 + R() * .75); _a.copy(q).addScaledVector(c.sx, C(an) * rr).addScaledVector(c.sy, S(an) * rr).addScaledVector(c.n, .1 + R() * .2); fx.p(3, _a.x, _a.y, _a.z, c.n.x * .5 + vr(.3), .3 + R() * .5, c.n.z * .5 + vr(.3), .6 + R() * .7, .018 + R() * .022, .005, .6, -.35, R() < .4 ? c.vk : KOR); }
    return false;
  }
  // ---- Loki'nin büyü jesti: Ally.update'in poz kancası. Geçişler ağırlıkla karışır, ani poz sıçraması olmaz
  pozla(a) {
    const P = this.pp; return f => { const c = this.son(a); if (!c) return; const t = c.t, bit = c.bit, son = bit ? t - c.tB : 0, w = (c.sicak ? 1 : ss(0, c.hiz ? .18 : .26, t)) * (bit === 1 ? 1 - ss(.30, c.tE - c.tB, son) : bit === 2 ? 1 - ss(0, c.tE - c.tB, son) : 1); if (w <= 0) return;
      const x1 = ss(c.tS - .05, c.tS + .2, t), x2 = ss(c.tS + .18, c.tS + .62, t), x3 = bit === 1 ? ss(0, .26, son) : 0, A = c.sicak ? PZ.tut : PZ.haz, B = PZ.sal, T2 = PZ.tut, D = PZ.top;
      for (const i of KAN) { let v = A[i] + (B[i] - A[i]) * x1; v += (T2[i] - v) * x2; v += (D[i] - v) * x3; P[i] = v; }
      const g = x1 * (1 - x3), gt = x2 * (1 - x3), ph = t * 2.6, se = S(c.el), ce = C(c.el);
      // tutarken iki el birbirinin çevresinde örer, parmaklar dalgalanır; her kilit vuruşunda eller geri teper, sağ bilek anahtar gibi döner
      P[21] += .030 * C(ph) * gt; P[22] += .030 * S(ph) * gt; P[15] += .022 * C(1 - ph * .8) * gt; P[16] += .022 * S(1 - ph * .8) * gt; P[40] += (.14 * (.5 + .5 * S(t * 6.3)) + .25 * c.rc) * gt; P[9] += .012 * S(t * .9) * gt;
      P[17] -= .035 * c.rc * g; P[23] -= .022 * c.rc * g; P[9] -= .03 * c.rc * g; P[2] -= .012 * c.rc * g;
      { const ps = c.psi * g, x = P[18], y = P[19]; P[18] = x * C(ps) - y * S(ps); P[19] = x * S(ps) + y * C(ps); }
      for (const o of [15, 21]) { const z = P[o + 2]; P[o + 1] += z * se * .9 * g; P[o + 2] += z * (ce - 1) * g; } P[9] -= c.el * .16 * g; P[12] -= c.el * .08 * g;
      P[36] += .045 * S(PI * x1) * (c.sicak ? 0 : 1); P[31] += .035 * S(PI * x3);                      // adım: ayak kayarak değil kalkarak yer değiştirir
      for (const i of KAN) f[i] += (P[i] - f[i]) * w; };
  }
}
