// Şehir malzemeleri: uber'in üstüne cephe/pencere, boya, araç, tabela ve ışık kanalları; ayrıca ışık kartları, duman sütunu,
// kalkan kubbesi, gök yarığı, enerji dalgası ve ışıldak gölgelendiricileri
import * as T from 'three'; import { uber, tex } from './materials.js'; import { NOISE } from './glsl.js';

// alt türler (aM = [tür/20, pürüz, ek, 10]): 0 duvar/beton, 1 pencereli cephe (ek = biçim/8), 3 yol boyası, 4 araç boyası (ek = yanmışlık),
// 5 tabela (pürüz = ışıma), 6 pas/demir, 7 su, 8 kaldırım taşı, 9 ışık (ek = kanal/8, pürüz = titreme tohumu)
const SEHIR = /* glsl */`
if(id>9.5&&id<10.5){
float kt=floor(vM.x*20.+.5),pr=vM.z;Mt=0.;gE=vec3(0.);
vec3 nG=normalize(vRN),vd=normalize(vWP-cameraPosition);float up=nG.y,yik=uSh.x;
vec4 t1=KTR(.045),t2=KTR(.19),t3=KTR(.83);float kir=t1.b*.55+t2.b*.45;vec3 no=(vec3(t3.x,t3.y,t3.a)-.5)*.30+(vec3(t2.x,t2.y,t2.a)-.5)*.22;
if(kt<1.5){
  vec2 su=vec2(dot(vWP.xz,vec2(-nG.z,nG.x)),vWP.y);float ak=texture2D(tB,vec2(su.x*.42,su.y*.03)).b,dik=smoothstep(.9,.3,abs(up));
  alb*=.60+.55*kir;alb=mix(alb,alb*vec3(.50,.46,.42),smoothstep(.48,.78,ak)*.6*dik);
  float cat=smoothstep(.020,.0,abs(t2.a-.5))*smoothstep(.42,.7,t1.a)*(.25+.75*yik);alb*=1.-.65*cat;gAO*=1.-.3*cat;
  float dip=smoothstep(4.,.0,vWP.y+(t2.b-.5)*2.5)*dik;alb*=1.-.38*dip;Rg=clamp(vM.y+.2*(t3.b-.5)+.1*cat,.3,1.);
  if(kt>.5){
    vec3 wx=dFdx(vWP),wy=dFdy(vWP);vec2 ax=dFdx(vU),ay=dFdy(vU);float dt=ax.x*ay.y-ay.x*ax.y;
    if(abs(dt)>1e-12){
      vec3 Tu=(wx*ay.y-wy*ax.y)/dt,Tv=(wy*ax.x-wx*ay.x)/dt;float lu=max(length(Tu),1e-4),lv=max(length(Tv),1e-4);Tu/=lu;Tv/=lv;
      vec2 ci=floor(vU),f=vU-ci;float st=floor(pr*8.+.5),w=max(fwidth(vU.x),fwidth(vU.y)),fz=smoothstep(.55,.12,w);
      vec4 wr=st<.5?vec4(.20,.30,.80,.84):st<1.5?vec4(.03,.38,.97,.86):st<2.5?vec4(.025,.02,.975,.98):st<3.5?vec4(.05,.06,.95,.80):vec4(.29,.24,.71,.88);
      float rc=st<.5?.24:st<1.5?.12:st<2.5?.05:st<3.5?.20:.32;
      float vz=max(dot(-vd,nG),.10);vec2 pv=vec2(dot(vd,Tu)/lu,dot(vd,Tv)/lv)/vz;vec2 g=f+pv*rc*fz;
      vec2 hw=h22(ci+7.3),hx=h22(ci+31.7);float pat=step(hw.x,yik*.94),yan=step(hw.x,yik*.30),yanA=step(h22(ci+vec2(0.,-1.)+7.3).x,yik*.30);
      float isx=smoothstep(.62,.18,abs(f.x-.5)+(t2.b-.5)*.3);alb*=1.-.86*isx*max(yan*smoothstep(wr.w-.03,wr.w+.06,f.y),yanA*smoothstep(.95,.0,f.y));
      float dz=st<1.5?smoothstep(.012+w,.004,min(f.y,1.-f.y)):0.;if(st>.5&&st<1.5)dz=max(dz,smoothstep(.010+w,.003,min(f.x,1.-f.x)));alb*=1.-.45*dz*fz;
      if(st>1.5&&st<2.5){alb=mix(alb,vec3(.045,.05,.055),.85);Rg=.4;Mt=.6;} // giydirme cephe: doğrama
      bool ic=f.x>wr.x&&f.x<wr.z&&f.y>wr.y&&f.y<wr.w,cm=g.x>wr.x&&g.x<wr.z&&g.y>wr.y&&g.y<wr.w;
      if(ic&&!cm){alb*=g.y>wr.w?.34:.62;gAO*=.7;}
      else if(ic){
        vec2 o=(g-wr.xy)/(wr.zw-wr.xy);float gx=(wr.z-wr.x)*lu,gy=(wr.w-wr.y)*lv,ke=min(min(o.x,1.-o.x)*gx,min(o.y,1.-o.y)*gy);
        float cer=smoothstep(.075,.055,ke),kay=st>1.5&&st<2.5?smoothstep(.03,.018,abs(o.y-.27)*gy):max(smoothstep(.035,.02,abs(o.x-.5)*gx)*step(1.6,gx),smoothstep(.03,.018,abs(o.y-.68)*gy)*step(st,.5));
        vec3 d3=vec3(pv.x*4.5,pv.y*4.5,1.),o3=vec3(g,0.);float tx=d3.x>0.?(1.-o3.x)/d3.x:d3.x<0.?-o3.x/d3.x:9.,ty=d3.y>0.?(1.-o3.y)/d3.y:d3.y<0.?-o3.y/d3.y:9.,tt=min(min(tx,ty),1.);vec3 p3=o3+d3*tt;
        float gl=tt>=1.?.80:tx<ty?.50:d3.y>0.?1.:.30;gl*=1.-.55*p3.z;gl*=.75+.5*step(.5,fract(p3.x*3.+hw.x*5.))*step(tt,.999)*step(p3.y,.45);
        float isk=step(hx.x,uSh.y*(st>2.5&&st<3.5?1.9:1.))*(1.-pat);vec3 oc=(hx.y>.72?vec3(.50,.72,1.):hx.y>.38?vec3(1.,.78,.50):vec3(1.,.55,.24))*(.5+.5*fract(hx.x*7.31+hw.y*3.7));
        float tit=1.-.6*step(.94,hx.y)*step(.55,vn(vec2(uTime*3.1,hw.x*40.)));
        float jl=step(.5,hw.y)*smoothstep(.0,.02,o.y-(1.-hx.x*.85)),sl=.35+.65*step(.5,fract(o.y*gy*9.));
        vec3 em=oc*gl*(.5+.5*smoothstep(.0,.5,p3.y))*isk*tit*uK[2]*(1.-.75*jl*sl);
        if(st>1.5&&st<2.5&&o.y<.27){em*=.12;} // giydirme cephede kat arası bant
        if(pat<.5){float kc=yik*smoothstep(.45,.75,t2.b);alb=mix(vec3(.018,.022,.028)+vec3(.10,.095,.085)*jl*sl*(1.-isk),vec3(.10,.095,.085),kc*.7);Rg=mix(.07+.06*t3.b,.6,kc*.7);gE=em*(st>2.5&&st<3.5?.7:1.25);no*=.12;}
        else{alb=vec3(.050,.046,.043)*(.5+.8*t2.b)*gl*(1.-.5*yan);Rg=1.;gAO*=.5+.3*gl;no=vec3(0.);
          float kk=step(ke,.08+.30*vn(vec2((o.x-o.y)*9.+hw.x*30.,hw.y*20.))*step(.5,hx.y))*step(.06,ke);if(kk>.5){alb=vec3(.035,.04,.045);Rg=.08;gAO=1.;}
          float ys=step(hx.x,uSh.y*.06)*step(.5,yik);gE=vec3(1.,.36,.08)*ys*gl*(.5+.5*vn(vec2(uTime*5.,hw.x*30.+o.x*3.)))*smoothstep(.9,.1,o.y)*1.6;}
        if(max(cer,kay)>.5){alb=mix(vec3(.030),vec3(.26,.27,.28),step(.5,hx.y)*step(st,1.5))*(1.-.6*yan);Rg=.5;gE=vec3(0.);gAO=min(1.,gAO+.3);}
      }
    }
  }
}
else if(kt<2.5){float kr=step(.5,pr);alb=mix(vec3(.018,.022,.028),vec3(.03,.028,.026)*(.5+t2.b),kr);Rg=mix(.07,.95,kr);no*=.1;if(kr>.5)gAO*=.5;}
else if(kt<3.5){float as=t2.b*.45+t3.b*.55;if(as>.80-.30*uSh.w)discard;alb*=.70+.4*t3.b;alb=mix(alb,alb*.45,smoothstep(.3,.7,kir)*.5);Rg=.62-.3*uSh.z;}
else if(kt<4.5){vec3 pas=mix(vec3(.105,.052,.030),vec3(.035,.030,.028),smoothstep(.3,.7,t2.b));float yn=smoothstep(.80-pr*1.,1.10-pr*1.,kir*.6+t3.b*.5);alb*=.8+.3*t2.b;alb=mix(alb,pas*(.6+.8*t3.b),yn);Rg=mix(.24+.12*t3.a,.9,yn);Mt=mix(.5,.15,yn);no*=.2+.8*yn;}
else if(kt<5.5){vec2 q=vU;vec2 gi=floor(q*vec2(1.5,2.));vec2 gh=h22(gi+pr*57.);vec3 rk=mix(alb,alb.gbr*1.2+.04,step(.5,gh.x)*.7);
  float yz=step(.38,fract(q.y*5.))*step(abs(fract(q.x*.8+gh.y)-.5),.36)*step(.45,gh.y);rk=mix(rk,vec3(.95,.92,.85),yz*.85);
  float sol=yik*smoothstep(.30,.75,kir);rk=mix(rk,vec3(.22,.20,.18)*(.5+kir),sol*.6);if(yik>.5&&t1.a>.66+.25*t2.b)discard;
  alb=rk*mix(.55,.8,yik);gE=rk*uK[1]*vM.y*2.2*(1.-yik)*(.92+.08*sin(uTime*40.+gh.x*9.));Rg=.45;no*=.3;}
else if(kt<6.5){alb=mix(vec3(.13,.06,.03),vec3(.045,.045,.05),t3.b)*(.6+.8*t2.b);Mt=.55;Rg=.72;}
else if(kt<7.5){vec2 r1=texture2D(tB,vWP.xz*.021+uTime*vec2(.004,.002)).xy-.5,r2=texture2D(tB,vWP.xz*.09-uTime*vec2(.006,.009)).xy-.5;no=vec3(r1.x+r2.x*.6,0.,r1.y+r2.y*.6)*.55;
  float fl=smoothstep(.48,.72,t1.a*.6+t2.b*.4)*yik;alb=mix(alb*(.6+.5*t1.b),vec3(.085,.08,.072)*(.6+.6*t3.b),fl*.85);Rg=mix(.06,.75,fl);}
else if(kt<8.5){vec2 q=vWP.xz*(pr>.5?.9:1.65);q.x+=.5*mod(floor(q.y),2.);vec2 qi=floor(q),qf=abs(fract(q)-.5);float jw=max(fwidth(q.x),fwidth(q.y)),de=smoothstep(.465-jw,.5,max(qf.x,qf.y))*min(1.,.10/max(jw,1e-3));
  float th=h21(qi);alb*=(.74+.38*th)*(.66+.5*kir);alb*=1.-.55*de;Rg=clamp(.82-.45*uSh.z+.1*(t3.b-.5),.2,1.);float kr=smoothstep(.022,.0,abs(t2.a-.5))*smoothstep(.5,.7,t1.a)*yik;alb*=1.-.6*kr;}
else if(kt<9.5){float ch=floor(pr*8.+.5),kk=ch<.5?1.:uK[int(ch)];if(vM.y>.01)kk*=mix(1.,smoothstep(.38,.62,vn(vec2(uTime*6.,vM.y*90.))),step(.5,yik)*.9+.1);gE=alb*uEm*kk;alb*=.25;Rg=.3;no=vec3(0.);}
else{vec4 m1=KTR(.31),m2=KTR(1.3);float tn=m1.b*.5+m2.b*.3+t3.b*.2;alb*=.45+1.1*tn;alb=mix(alb,alb*vec3(.5,.45,.4),smoothstep(.55,.8,t1.a)*.6);float ck=smoothstep(.62,.80,m2.a*.6+t3.a*.4);alb=mix(alb,vC.rgb*vC.rgb*1.4+.01,ck*.5);
  no=(vec3(m1.x,m1.y,m1.a)-.5)*.9+(vec3(m2.x,m2.y,m2.a)-.5)*.7+(vec3(t3.x,t3.y,t3.a)-.5)*.4;Rg=.95;gAO*=.7+.3*tn;}
dn=no;}
{float upG=normalize(vRN).y;vec4 a1=KTR(.11);float kl=smoothstep(.45,.9,upG)*smoothstep(.30,.62,a1.b*.6+a1.a*.5)*uSh.w;if(id>9.5&&id<10.5&&vM.x>.42)kl*=vM.x>.47?.45:0.;alb=mix(alb,uKul*(.7+.5*a1.a),kl*.85);Rg=mix(Rg,.95,kl);Mt*=1.-kl;gE*=1.-kl;
 if(uSh.z>0.&&upG>.5){Rg=mix(Rg,Rg*.45,uSh.z*smoothstep(.35,.6,a1.b));alb*=1.-.25*uSh.z;}}
`;
// o: uber seçenekleri + { yik, isik, islak, kul, kulC }
export function sehirMat(eng, o = {}) {
  const m = uber(eng, { occ: .85, patE: 1.6, em: 7, ...o }), f0 = m.onBeforeCompile, u = m.userData.u;
  u.uK = { value: [1, 1, 1, 1, 1, 1, 1, 1] }; u.uSh = { value: new T.Vector4(o.yik ?? 1, o.isik ?? 0, o.islak ?? 0, o.kul ?? 0) }; u.uKul = { value: new T.Vector3(...(o.kulC || [.20, .185, .17])) };
  m.onBeforeCompile = s => { f0(s); s.fragmentShader = 'uniform float uK[8];uniform vec4 uSh;uniform vec3 uKul;\n' + s.fragmentShader.replace('diffuseColor.rgb=alb;gN=dn*uNK;', SEHIR + 'diffuseColor.rgb=alb;gN=dn*uNK;'); };
  m.customProgramCacheKey = () => 'sehir'; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; return m;
}

// ---------------------------------------------------------------- ışık kartları (sahnede, toplamalı): yerdeki ışık havuzları, duvar parıltıları
export function kartMat(eng) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { ...eng.pick('uTime'), uK: { value: [1, 1, 1, 1, 1, 1, 1, 1] } },
    vertexShader: `attribute vec3 aRenk;attribute vec4 aEk;uniform float uK[8],uTime;varying vec3 vC;varying vec2 vQ;${NOISE}
      void main(){float k=uK[int(aEk.z+.5)];if(aEk.w>.001)k*=.72+.28*vn(vec2(uTime*5.5,aEk.w*77.));vC=aRenk*k;vQ=aEk.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vC;varying vec2 vQ;void main(){float r=length(vQ);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(vC*a*a*(1.+2.*a*a),1.);}` });
}
const DERIN = `uniform sampler2D tDepth;uniform vec2 uRes,uNF;uniform float uUseD;float sd(){if(uUseD<.5)return 1e5;float d=texture2D(tDepth,gl_FragCoord.xy/uRes).r;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}`;
const TOP = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }, ON = { ...TOP, blendDst: T.OneMinusSrcAlphaFactor };
const der = eng => eng.pick('tDepth', 'uRes', 'uNF', 'uUseD', 'uTime', 'uCam');

// ---------------------------------------------------------------- haleler: lamba, far, işaret ışığı (efekt sahnesinde, kameraya dönük)
// öznitelikler: position (merkez), aRenk, aEk (köşe x, köşe y, kanal, titreme tohumu), aBoy (yarıçap m, yanıp sönme hızı)
export function haleMat(eng) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), uK: { value: [1, 1, 1, 1, 1, 1, 1, 1] }, uFog: eng.fogU.uFog },
    vertexShader: `attribute vec3 aRenk;attribute vec4 aEk;attribute vec2 aBoy;uniform float uK[8],uTime;uniform vec4 uFog;varying vec3 vC;varying vec2 vQ;varying float vZ;${NOISE}
      void main(){float k=uK[int(aEk.z+.5)];if(aEk.w>.001)k*=.6+.4*vn(vec2(uTime*6.,aEk.w*77.));if(aBoy.y>.01)k*=smoothstep(.55,.95,sin(uTime*aBoy.y+aEk.w*40.)*.5+.5);
        vec4 mv=modelViewMatrix*vec4(position,1.);vZ=-mv.z-.6;float s=aBoy.x*(1.+.012*vZ);mv.xy+=aEk.xy*s;vC=aRenk*k*exp(-vZ*uFog.x*.8);vQ=aEk.xy;gl_Position=projectionMatrix*mv;if(k<.003)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: DERIN + `varying vec3 vC;varying vec2 vQ;varying float vZ;void main(){float r=length(vQ);if(r>1.)discard;float s=clamp((sd()-vZ)*1.5,0.,1.),a=1.-r;
      gl_FragColor=vec4(vC*(exp(-r*r*90.)*2.6+exp(-r*r*14.)*.5+a*a*.10+exp(-abs(vQ.y)*60.)*a*a*.35)*s,0.);}` });
}

// ---------------------------------------------------------------- duman sütunu: dikey eksende kameraya dönen şerit
// öznitelikler: position (taban), aEk (u -1..1, v 0..1, tohum, genişlik m), aBoy (yükseklik m, ateş parıltısı 0..1)
export function dumanMat(eng, o = {}) {
  return new T.ShaderMaterial({ ...ON, uniforms: { ...der(eng), tB: { value: tex.detB }, uDC: { value: new T.Vector3(...(o.c || [.016, .014, .013])) }, uAC: { value: new T.Vector3(...(o.a || [.15, .12, .095])) }, uRuz: { value: new T.Vector3(...(o.ruz || [.35, 0, .12])) }, uAt: { value: new T.Vector3(...(o.at || [2.6, .8, .2])) }, uK: { value: 1 }, uOp: { value: o.op ?? .9 }, uFogC: eng.fogU.uFogC, uFog: eng.fogU.uFog, uSunD: eng.shared.uSunD },
    vertexShader: `attribute vec4 aEk;attribute vec2 aBoy;uniform vec3 uCam,uRuz;uniform float uTime;varying vec4 vQ;varying float vZ;varying float vAt;varying float vH;varying float vL;uniform vec3 uSunD;
      void main(){float v=aEk.y,h=aBoy.x;vH=h;vec3 p=position+vec3(0.,v*h,0.)+uRuz*(v*v*h*(.35+.5*aEk.z)+sin(uTime*.07+aEk.z*9.+v*3.)*v*h*.05);
        vec3 s=normalize(cross(vec3(0.,1.,0.),p-uCam));float w=aEk.w*(.5+3.4*pow(v,.75))*(1.+.22*sin(v*11.+aEk.z*40.+uTime*.05));p+=s*aEk.x*w;vL=dot(s,uSunD);vQ=vec4(aEk.x,v,aEk.z,h/aEk.w);vAt=aBoy.y;vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform sampler2D tB;uniform vec3 uDC,uAC,uAt,uFogC;uniform vec4 uFog;uniform float uTime,uK,uOp;varying vec4 vQ;varying float vZ;varying float vAt;varying float vH;varying float vL;
      void main(){float u=vQ.x,v=vQ.y,t=uTime*.03;vec2 q=vec2(u*.5+vQ.z*3.7,v*vQ.w*.13-t*(1.+.6*vQ.z));
        vec4 a=texture2D(tB,q),b=texture2D(tB,q*2.9+vec2(.3,-t*1.7)),g=texture2D(tB,q*.37+vec2(vQ.z,-t*.4));float n=a.b*.48+b.b*.27+g.b*.40,ed=1.-u*u,mk=ed*sqrt(ed);
        float d=smoothstep(.40,.80,n*mk*1.3+.24*mk)*smoothstep(0.,.04,v)*(1.-smoothstep(.30,1.,v));d*=uK*clamp((sd()-vZ)*.12,0.,1.)*smoothstep(1.,6.,vZ);if(d<.004)discard;
        float li=.25+.75*smoothstep(-.7,.9,u*vL*1.5+(b.a-.5)*1.1),sis=1.-exp(-vZ*uFog.x*1.25);vec3 c=mix(uDC,uAC,li*(.3+.7*v))*(.75+.5*a.a);c=mix(c,uFogC*1.05,max(sis*.72,v*.35));c+=uAt*vAt*exp(-v*vH*.55)*(.15+.4*a.a)*ed*(1.-sis);
        gl_FragColor=vec4(c*d*uOp,d*uOp);}` });
}

// ---------------------------------------------------------------- kalkan kubbesi
export function kalkanMat(eng) {
  return new T.ShaderMaterial({ ...ON, uniforms: { ...der(eng), tB: { value: tex.detB }, uC: { value: new T.Vector3(.28, 1.05, 2.3) }, uK: { value: 1 }, uVur: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 1, 0, -9)) }, uMer: { value: new T.Vector4(0, 0, 0, 22) } },
    vertexShader: `varying vec3 vP,vN;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 mv=viewMatrix*w;vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + NOISE + `uniform sampler2D tB;uniform vec3 uC,uCam;uniform float uTime,uK;uniform vec4 uVur[4],uMer;varying vec3 vP,vN;varying float vZ;
      float alti(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
      void main(){if(uK<.004)discard;vec3 d=normalize(vP-uMer.xyz),vd=normalize(vP-uCam);float fr=pow(1.-abs(dot(vN,vd)),2.2);
        vec2 q=vec2(atan(d.z,d.x)*11.,acos(clamp(d.y,-1.,1.))*17.);float hx=smoothstep(.09,.02,alti(q)),n=texture2D(tB,q*.05+vec2(0.,uTime*.02)).b;
        float mer=smoothstep(.93,1.,cos(atan(d.z,d.x)*16.))*smoothstep(.2,.9,sin(d.y*9.+uTime*2.2+n*3.)*.5+.5)*(1.-d.y*.4),tp=exp(-(1.-d.y)*38.)*1.5+exp(-(1.-d.y)*6.)*.14;float bant=smoothstep(.75,1.,sin(d.y*26.-uTime*1.6+n*4.)*.5+.5),zay=1.-uK,del=smoothstep(zay*1.25-.05,zay*1.25+.15,n+.25*hx);
        float yer=smoothstep(2.2,.0,vP.y),kes=smoothstep(1.4,.0,abs(sd()-vZ))*step(.5,uUseD),vr=0.;
        for(int i=0;i<4;i++){float t=uTime-uVur[i].w;if(t<0.||t>1.6)continue;float a=acos(clamp(dot(d,uVur[i].xyz),-1.,1.));vr+=smoothstep(.16,.0,abs(a-t*1.1))*(1.-t/1.6)*2.5+exp(-a*a*30.)*exp(-t*5.)*4.;}
        float tit=uK<.7?.55+.45*step(.35,vn(vec2(uTime*9.,3.))):1.;
        float cu=length(uCam-uMer.xyz),ic=cu<uMer.w?.72:.60*(1.-smoothstep(3.,42.,cu-uMer.w));float e=(fr*1.7+hx*(.05+.55*fr+.55*bant)+mer*.5+tp+.014+yer*.75+kes*1.2)*del*tit*(.35+.65*uK)*(1.-ic)+vr*(.3+hx);vec3 c=uC*e+vec3(1.)*vr*.25;float a=clamp(.008+.05*fr+.012*hx,0.,.3)*del*uK*(1.-ic);gl_FragColor=vec4(c*.34,a);}` });
}

// ---------------------------------------------------------------- gök yarığı: kameraya bakan düzlemde parlak, sivri uçlu yırtık
export function yarikMat(eng) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), tB: { value: tex.detB }, uK: { value: 1 }, uC: { value: new T.Vector3(2.4, .62, 1.5) } },
    vertexShader: `attribute vec2 aEk;varying vec3 vQ;varying float vZ;void main(){vQ=vec3(uv*2.-1.,aEk.x);vec4 mv=viewMatrix*modelMatrix*vec4(position,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform sampler2D tB;uniform float uTime,uK;uniform vec3 uC;varying vec3 vQ;varying float vZ;
      void main(){if(uK<.004||sd()<vZ*.97)discard;float y=vQ.y,sd0=vQ.z;vec4 a=texture2D(tB,vec2(y*.23+sd0*1.7,uTime*.006+sd0)),b=texture2D(tB,vec2(y*.9+sd0,uTime*.011));
        float x=vQ.x-(a.b-.5)*.55-(b.b-.5)*.16,gen=(1.-y*y)*(.045+.11*a.a)*(.7+.3*sin(uTime*.7+sd0*9.)),ax=abs(x);float ic=smoothstep(gen,gen*.35,ax);
        float par=gen/(ax+gen*.6);par*=par;float kol=texture2D(tB,vec2(atan(x,y+.2)*.6,uTime*.02+sd0)).b,isn=smoothstep(.5,.9,kol)*exp(-ax*3.)*(1.-abs(y))*.6;
        float so=(1.-y*y)*smoothstep(1.,.2,ax);vec3 c=uC*(par*.34+isn*1.3+exp(-ax*2.4)*.16)+vec3(2.6,2.3,2.8)*ic*(.6+.6*b.a);gl_FragColor=vec4(c*so*uK,0.);}` });
}

// ---------------------------------------------------------------- ufuktaki enerji dalgası: yükselen parlak duvar
export function dalgaMat(eng) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), tB: { value: tex.detB }, uK: { value: 0 }, uC: { value: new T.Vector3(.45, 1.5, 3.2) } },
    vertexShader: `uniform float uK;varying vec3 vQ;varying float vZ;void main(){vec3 p=position;float k=uK;p.xz*=.30+.70*k;p.y*=.18+.82*k;vQ=vec3(uv,p.y);vec4 mv=viewMatrix*modelMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform sampler2D tB;uniform float uTime,uK;uniform vec3 uC;varying vec3 vQ;varying float vZ;
      void main(){if(uK<.004||sd()<vZ*.97)discard;float v=vQ.y,kn=smoothstep(0.,.22,vQ.x)*smoothstep(1.,.78,vQ.x);vec4 a=texture2D(tB,vec2(vQ.x*9.,v*.6-uTime*.05)),b=texture2D(tB,vec2(vQ.x*31.,v*2.-uTime*.16));
        float cizgi=smoothstep(.45,.9,a.b)*.7+smoothstep(.6,.95,b.b)*.5,ust=smoothstep(1.,.80,v)*smoothstep(.0,.03,v),tepe=exp(-(1.-v)*(1.-v)*90.);
        float e=(.30+cizgi*1.1)*ust*(.45+.55*v)+tepe*2.2+exp(-v*3.5)*1.6;vec3 c=uC*e+vec3(1.,1.,1.)*(tepe*1.2+exp(-v*8.)*.9);gl_FragColor=vec4(c*kn*uK*(.35+.65*uK)*(.7+.3*sin(uTime*13.+vQ.x*40.)*step(.9,b.a)),0.);}` });
}

// ---------------------------------------------------------------- ışıldak hüzmeleri: aEk = (u -1..1, v 0..1, tohum, boy m)
export function isildakMat(eng) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), uK: { value: 1 }, uC: { value: new T.Vector3(.55, .75, 1.1) } },
    vertexShader: `attribute vec4 aEk;uniform vec3 uCam;uniform float uTime;varying vec3 vQ;varying float vZ;
      void main(){float sd0=aEk.z,a=sin(uTime*(.11+.07*fract(sd0*7.3))+sd0*40.)*.55,b=sin(uTime*(.09+.05*fract(sd0*3.1))+sd0*17.)*.5;vec3 d=normalize(vec3(sin(a),1.6,sin(b)));
        vec3 p=position+d*aEk.y*aEk.w;vec3 s=normalize(cross(d,p-uCam));p+=s*aEk.x*(1.2+aEk.y*aEk.w*.045);vQ=vec3(aEk.x,aEk.y,sd0);vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform float uK;uniform vec3 uC;varying vec3 vQ;varying float vZ;void main(){if(sd()<vZ)discard;float a=(1.-vQ.x*vQ.x);a*=a*smoothstep(1.,.25,vQ.y)*smoothstep(0.,.02,vQ.y)*(.35+.65*exp(-vQ.y*3.));gl_FragColor=vec4(uC*a*.22*uK,0.);}` });
}

// ---------------------------------------------------------------- ışık hüzmesi: duman tavanındaki yarıklardan sızan soğuk gün ışığı
// position = hüzmenin üst ucu; aEk = (u -1..1, v 0..1, tohum, boy m); aBoy.x = genişlik m
export function saftMat(eng, c = [.42, .52, .70]) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), tB: { value: tex.detB }, uSunD: eng.shared.uSunD, uC: { value: new T.Vector3(...c) }, uK: { value: 1 } },
    vertexShader: `attribute vec4 aEk;attribute vec2 aBoy;uniform vec3 uCam,uSunD;varying vec3 vQ;varying float vZ;
      void main(){vec3 d=-normalize(uSunD);vec3 p=position+d*aEk.y*aEk.w;vec3 s=normalize(cross(d,p-uCam));p+=s*aEk.x*aBoy.x*(.55+.45*aEk.y);vQ=vec3(aEk.x,aEk.y,aEk.z);vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform sampler2D tB;uniform float uTime,uK;uniform vec3 uC;varying vec3 vQ;varying float vZ;
      void main(){float n=texture2D(tB,vec2(vQ.x*.9+vQ.z*5.,vQ.y*.35-uTime*.006)).b,r=texture2D(tB,vec2(vQ.x*3.+vQ.z,uTime*.004)).a;float a=1.-vQ.x*vQ.x;a*=a*smoothstep(0.,.18,vQ.y)*smoothstep(1.,.80,vQ.y)*(.45+.75*n)*(.6+.6*r);
        a*=clamp((sd()-vZ)*.08,0.,1.)*smoothstep(2.,14.,vZ)*(.75+.25*sin(uTime*.23+vQ.z*30.));gl_FragColor=vec4(uC*a*.15*uK,0.);}` });
}
// ---------------------------------------------------------------- gemi ışıkları: gemi matrisine bağlı haleler ve aşağı tarayan hüzmeler
// aYer = (yerel x, y, z, gemi sırası); aEk = (köşe x, köşe y, tür 0 hale / 1 hüzme, tohum); aBoy = (yarıçap ya da boy, yanıp sönme hızı)
export function gemiMat(eng, n = 5) {
  return new T.ShaderMaterial({ ...TOP, uniforms: { ...der(eng), uG: { value: [...Array(n)].map(() => new T.Matrix4()) }, uK: { value: 1 } },
    vertexShader: `attribute vec4 aYer,aEk;attribute vec2 aBoy;attribute vec3 aRenk;uniform mat4 uG[${n}];uniform vec3 uCam;uniform float uTime;varying vec3 vC;varying vec3 vQ;varying float vZ;
      void main(){mat4 g=uG[int(aYer.w+.5)];vec3 p=(g*vec4(aYer.xyz,1.)).xyz;float sc=length(g[0].xyz),k=1.;if(aBoy.y>.01)k=smoothstep(.5,.95,sin(uTime*aBoy.y+aEk.w*40.)*.5+.5);vec4 mv;
        if(aEk.z<.5){mv=viewMatrix*vec4(p,1.);vZ=-mv.z-2.;mv.xy+=aEk.xy*aBoy.x*sc;vQ=vec3(aEk.xy,0.);}
        else{float a=sin(uTime*(.19+.11*fract(aEk.w*7.3))+aEk.w*40.)*.5,b=sin(uTime*(.15+.09*fract(aEk.w*3.1))+aEk.w*17.)*.5;vec3 d=normalize(vec3(sin(a),-1.5,sin(b)));float v=aEk.y*.5+.5;p+=d*v*aBoy.x;vec3 s=normalize(cross(d,p-uCam));p+=s*aEk.x*(2.+v*aBoy.x*.06);mv=viewMatrix*vec4(p,1.);vZ=-mv.z;vQ=vec3(aEk.x,v,1.);}
        vC=aRenk*k*step(.001,sc);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: DERIN + `uniform float uK;varying vec3 vC;varying vec3 vQ;varying float vZ;
      void main(){float s=step(vZ,sd()),a;if(vQ.z<.5){float r=length(vQ.xy);if(r>1.)discard;a=exp(-r*r*60.)*2.4+exp(-r*r*9.)*.5+(1.-r)*(1.-r)*.12;}else{a=1.-vQ.x*vQ.x;a*=a*smoothstep(1.,.3,vQ.y)*smoothstep(0.,.03,vQ.y)*(.3+.7*exp(-vQ.y*2.5))*.22;}gl_FragColor=vec4(vC*a*s*uK,0.);}` });
}
