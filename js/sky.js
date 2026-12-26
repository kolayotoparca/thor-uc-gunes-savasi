// Fırtına göğü: ışın yürütmeli bulutlar ufuk haritasına şerit şerit yazılır, şimşekle dinamik aydınlanır
import * as T from 'three';
import { NOISE, FSQ } from './glsl.js';
import { tex } from './materials.js';
const STR = 24;
export class Sky {
  constructor(eng) {
    this.e = eng; const o = { type: T.HalfFloatType, wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, V = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) });
    this.rt = [0, 1, 2].map(() => new T.WebGLRenderTarget(1152, 384, o)); this.i = 0; this.strip = 0;
    this.cu = { tN3: { value: tex.n3 }, uSunD: { value: eng.sunDir }, uT: { value: 0 }, uCov: { value: .55 }, uDen: { value: 1 }, uEye: { value: new T.Vector4(0, 0, 1, 0) }, uSwirl: { value: 0 }, uBelow: { value: 0 } };
    this.mC = new T.ShaderMaterial({ vertexShader: FSQ, depthTest: false, depthWrite: false, uniforms: this.cu, defines: { STEPS: eng.q.cloud }, fragmentShader: NOISE + `varying vec2 vUv;uniform highp sampler3D tN3;uniform vec3 uSunD;uniform float uT,uCov,uDen,uSwirl;uniform vec4 uEye;
      const float H0=900.,H1=2900.,RE=90000.;
      float D(vec3 p,bool lo){float r=length(p.xz);float h=(length(p+vec3(0.,RE,0.))-RE-H0)/(H1-H0);if(h<0.||h>1.)return 0.;vec2 e=p.xz-uEye.xy;float l=length(e);float ey=1.;if(uEye.w>0.){float a=uSwirl*uEye.w*exp(-l/(uEye.z*2.4))*3.2+log(l/uEye.z+.25)*1.1*uEye.w*exp(-l/(uEye.z*5.));float c=cos(a),s=sin(a);e=mat2(c,s,-s,c)*e;p.xz=e+uEye.xy;ey=mix(1.,smoothstep(.55,1.25,l/uEye.z+h*.35),uEye.w);}
        vec3 q=vec3(p.x+uT*22.,p.y,p.z+uT*9.);float w=textureLod(tN3,q*.000052*vec3(1.,2.,1.),0.).r;vec4 n=vec4(textureLod(tN3,q*.00021+.3,0.).rg,0.,0.);float b=w*.62+n.r*.5;float prof=smoothstep(0.,.10,h)*smoothstep(1.,.42,h);float d=b*prof-(1.02-uCov*1.02)+.08*(1.-h);if(d<=0.)return 0.;
        if(lo){float f=textureLod(tN3,q*.0009+vec3(0.,uT*.004,0.),0.).g;float f2=textureLod(tN3,q*.0031,0.).g;d-=(f*.20+f2*.09)*(1.-smoothstep(0.,.5,d))*mix(1.2,.7,h);}return max(d,0.)*ey*uDen*3.4;}
      void main(){float az=vUv.x*6.2831853,el=vUv.y*vUv.y*1.5608+.004;vec3 rd=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));float b=rd.y*RE;float t0=-b+sqrt(b*b+H0*(2.*RE+H0)),t1=-b+sqrt(b*b+H1*(2.*RE+H1));t1=min(t1,t0+16000.);float dt=(t1-t0)/float(STEPS),t=t0+dt*h21(gl_FragCoord.xy+7.);
        float tr=1.,sl=0.,am=0.,fl=0.;for(int i=0;i<STEPS;i++){vec3 p=rd*t;float d=D(p,true);if(d>.002){float od=0.;float ls=130.;vec3 lp=p;for(int j=0;j<5;j++){lp+=uSunD*ls;od+=D(lp,j<2)*ls;ls*=1.7;}float h=clamp((length(p+vec3(0.,RE,0.))-RE-H0)/(H1-H0),0.,1.);
            float si=d*.0042,a=exp(-si*dt);float bs=exp(-od*.0040)+.35*exp(-od*.0011)+.10*exp(-od*.0003);float pw=1.-exp(-d*5.);sl+=tr*(1.-a)*bs*mix(.45,1.,pw);am+=tr*(1.-a)*(.22+.78*h)*mix(1.,.6,pw);fl+=tr*(1.-a)*(1.15-h)*mix(1.,.35,smoothstep(0.,.9,d));tr*=a;if(tr<.01){tr=0.;break;}}t+=dt;}
        float fd=exp(-t0*.000035);gl_FragColor=vec4(sl,am,fl,1.-(1.-tr)*mix(1.,1.,fd));}` });
    const s = eng.shared; this.fl = [...Array(4)].map(() => new T.Vector4(0, 1, 0, 0)); this.flc = [...Array(4)].map(() => new T.Vector3(.5, .85, 1.25));
    this.u = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uSunD: s.uSunD, uTime: s.uTime, uZen: V(), uHor: V(), uSunG: V(), uCS: V(), uCA: V(), uFl: { value: this.fl }, uFlC: { value: this.flc }, uStars: { value: 0 }, uDisc: { value: 1 }, uEclipse: { value: 0 }, uUnder: { value: 0 }, uUC: V(), uEyeG: { value: new T.Vector4(0, 1, 0, 0) }, uRed: { value: 0 } };
    this.mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.u, vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.9999999;}`, fragmentShader: NOISE + `varying vec3 vD;uniform sampler2D tA,tB;uniform vec3 uSunD,uZen,uHor,uSunG,uCS,uCA,uFlC[4],uUC;uniform vec4 uFl[4],uEyeG;uniform float uMix,uTime,uStars,uDisc,uEclipse,uUnder,uRed;
      void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),c=dot(d,uSunD);float up=max(d.y,0.);vec3 b=mix(uHor,uZen,pow(smoothstep(0.,.75,up),.55));b+=uSunG*(.55*exp(-max(1.-c,0.)*9.)+.25*exp(-max(1.-c,0.)*2.2)*exp(-up*5.));
        if(uStars>0.){vec3 q=d*140.;vec3 i=floor(q);float h=h31(i);vec3 f=fract(q)-.5-(h33(i)-.5)*.6;float s=step(.972,h)*smoothstep(.16,.0,length(f))*(.4+3.*fract(h*91.))*(.7+.3*sin(uTime*2.+h*90.));float mw=fb3(d*3.+vec3(0.,2.,0.));b+=uStars*(vec3(.8,.9,1.)*s*1.6+vec3(.07,.24,.14)*pow(smoothstep(.35,.8,mw),2.)*.5*exp(-pow(dot(d,normalize(vec3(.5,.35,-.6))),2.)*6.));}
        if(uEclipse>0.){float a=acos(clamp(c,-1.,1.)),R=.155;vec3 t1=normalize(cross(uSunD,vec3(0.,1.,0.))),t2=cross(uSunD,t1);float an=atan(dot(d,t1),dot(d,t2));float ray=vn(vec2(an*5.+3.,uTime*.06+2.))*.6+vn(vec2(an*17.,uTime*.12))*.4;float co=exp(-(a-R)*(7.-3.5*ray))*step(R,a);b+=uEclipse*(vec3(.75,2.4,1.15)*co*(.35+ray)+vec3(5.,9.,6.)*smoothstep(.012,0.,abs(a-R)));b*=1.-uEclipse*smoothstep(R+.002,R-.004,a);}
        else b+=uSunG*uDisc*smoothstep(.99935,.9998,c)*26.;
        vec3 col=b;if(d.y>.0){vec2 u=vec2(atan(d.x,d.z)/6.2831853,sqrt(max(el-.004,0.)/1.5608));u.x=fract(u.x);vec4 m=mix(textureLod(tA,u,0.),textureLod(tB,u,0.),uMix);float hz=exp(-up*9.);vec3 cl=uCS*m.r*(.10+.35*max(c,0.)+1.5*pow(max(c,0.),7.))+uCA*m.g;cl=mix(cl,uHor*(1.-m.a)*.92,hz*.72);col=b*m.a+cl;
          for(int i=0;i<4;i++){float x=max(1.-dot(d,uFl[i].xyz),0.);col+=uFlC[i]*uFl[i].w*m.b*(exp(-x*26.)*1.4+exp(-x*5.)*.30);}
          if(uEyeG.w>0.){float x=max(1.-dot(d,uEyeG.xyz),0.);col+=vec3(3.4,.62,.17)*uEyeG.w*(m.b*(exp(-x*14.)*.9+exp(-x*3.)*.12)+exp(-x*160.)*.5);}
          col=mix(col,col*vec3(1.35,.62,.5)+vec3(.035,.004,.0)*m.g,uRed);}
        if(d.y<.02){float k=smoothstep(.02,-.06,d.y);if(uUnder>.5){vec2 p=d.xz/max(-d.y,.02);float n=fb(p*.55+uTime*.012)*.6+fb(p*1.7-uTime*.02)*.4;float n2=fb(p*.55+uTime*.012+uSunD.xz*.16)*.6+.2;vec3 cc=mix(uUC*.25,uUC*1.6,smoothstep(.3,.75,n))+uCS*max(n-n2,0.)*1.2;for(int i=0;i<4;i++){float x=max(1.-dot(d,normalize(uFl[i].xyz*vec3(1.,-1.,1.))),0.);cc+=uFlC[i]*uFl[i].w*exp(-x*9.)*n*.7;}col=mix(col,mix(uHor,cc,smoothstep(0.,-.22,d.y)),k);}else col=mix(col,uHor*.8,k);}
        gl_FragColor=vec4(max(col,0.),1.);}` });
    this.mesh = new T.Mesh(new T.IcosahedronGeometry(50, 4), this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; eng.scene.add(this.mesh); this.envScene = new T.Scene(); this.envMesh = new T.Mesh(this.mesh.geometry, this.mat); this.envMesh.frustumCulled = false; this.envScene.add(this.envMesh); this.fi = 0;
    eng.hooks.push(dt => this.update(dt));
  }
  draw(t, a, b) { const r = this.e.r; r.setScissorTest(false); t.scissorTest = true; t.scissor.set(Math.floor(a * 1152), 0, Math.ceil((b - a) * 1152), 384); this.e.pass(this.mC, t); t.scissorTest = false; }
  full() { for (const f of this.fl) f.w = 0; this.mC.defines.STEPS = this.e.q.cloud; this.mC.needsUpdate = true; for (const t of this.rt) this.draw(t, 0, 1); this.u.tA.value = this.rt[0].texture; this.u.tB.value = this.rt[1].texture; this.i = 2; this.strip = 0; this.u.uMix.value = 0; this.e.makeEnv(this.envScene); }
  update(dt) {
    this.cu.uT.value += dt * (this.wind ?? 1); this.cu.uSwirl.value += dt * .05; const ps = this.strip; this.draw(this.rt[this.i], ps / STR, (ps + 1) / STR); this.strip++; this.u.uMix.value = this.strip / STR;
    if (this.strip >= STR) { this.strip = 0; const n = this.i; this.u.tA.value = this.u.tB.value; this.u.tB.value = this.rt[n].texture; this.u.uMix.value = 0; this.i = [0, 1, 2].find(k => this.rt[k].texture !== this.u.tA.value && this.rt[k].texture !== this.u.tB.value); }
    for (const f of this.fl) f.w *= Math.exp(-dt * 7); }
  flash(dir, k, c) { const f = this.fl[this.fi = (this.fi + 1) % 4]; f.set(dir.x, dir.y, dir.z, Math.max(f.w * .3, k)); const q = this.flc[this.fi]; if (c) { const m = 1.25 / Math.max(c[0], c[1], c[2]); q.set(c[0] * m, c[1] * m, c[2] * m); } else q.set(.5, .85, 1.25); }
}
