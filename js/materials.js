// Yordamsal dokular ve PBR malzeme yaması
import * as T from 'three'; import { YAS } from './yasam.js';
import { NOISE, TILE, FSQ } from './glsl.js';
export const tex = {};
const bakeRT = (w, o = {}) => new T.WebGLRenderTarget(w, w, { type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8, ...o });
export function bakePass(eng, frag, size, o, uni = {}) { const m = new T.ShaderMaterial({ vertexShader: FSQ, fragmentShader: NOISE + TILE + 'varying vec2 vUv;' + frag, uniforms: uni, depthTest: false, depthWrite: false }), t = bakeRT(size, o); eng.pass(m, t); m.dispose(); return t.texture; }
export function bakeTextures(eng, noise3) {
  const nrm = (h, s, e) => `vec3 N_(vec2 u){float e=${e};float a=${h}(u),b=${h}(u+vec2(e,0.)),c=${h}(u+vec2(0.,e));return normalize(vec3(a-b,a-c,e*${s}));}`;
  tex.detA = bakePass(eng, `float C(vec2 u){vec2 p=u*48.;vec2 f=fract(p);float ck=mod(floor(p.x)+floor(p.y),2.);float a=sin(f.x*3.1416),b=sin(f.y*3.1416);return (ck>.5?a*.7+.3*b:b*.7+.3*a)*.012+tf(u,24.,3)*.012;}
    float M(vec2 u){float s=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 k=i==0?vec2(1.,5.):i==1?vec2(-4.,3.):i==2?vec2(3.,2.):vec2(-1.,6.);float l=fract(dot(u,k)*3.+tn(u*4.,4.)*.2);float g=tn(u*vec2(6.,6.)+fi*3.,6.);s+=smoothstep(.012,0.,abs(l-.5))*smoothstep(.55,.8,g);}return -s*.0015+tf(u,40.,3)*.0035;}
    ${nrm('C', '1.', '.002').replace('N_', 'NC')} ${nrm('M', '1.', '.0015').replace('N_', 'NM')}
    void main(){vec3 a=NC(vUv),b=NM(vUv);gl_FragColor=vec4(a.xy*.5+.5,b.xy*.5+.5);}`, 1024);
  tex.detB = bakePass(eng, `float R(vec2 u){vec3 w=tw(u,9.);vec3 w2=tw(u+.3,23.);return tf(u,6.,6)*.06+min(w.y,.12)*.12+w.z*.02+min(w2.y,.1)*.05;}
    ${nrm('R', '1.', '.0016').replace('N_', 'NR')}
    void main(){vec3 a=NR(vUv);gl_FragColor=vec4(a.xy*.5+.5,tf(vUv,8.,6),tf(vUv+.37,32.,4));}`, 1024);
  // zırh örgüsü (RG normal, B oyuk) + deri oyuğu (A)
  tex.detC = bakePass(eng, `float M(vec2 u){vec2 p=u*vec2(20.,24.);float h=-.3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=floor(p)+vec2(x,y);float o=mod(c.y,2.);vec2 q=p-c-.5-vec2(o*.5-.25,0.);q.y*=.92;float l=length(q);float ti=(o>.5?q.x:-q.x)*.42+q.y*.35;float t=1.-abs(l-.56)/.17;if(t>0.)h=max(h,sqrt(t)*.42+ti);}return h;}
    float K(vec2 u){vec3 a=tw(u,26.);vec3 b=tw(u+.37,61.);return smoothstep(0.,.20,a.y)*.55+smoothstep(0.,.22,b.y)*.25-smoothstep(.035,0.,abs(tf(u,5.,4)-.5))*.5+tf(u,9.,4)*.5;}
    ${nrm('M', '4.6', '.0014').replace('N_', 'NM')}
    void main(){vec3 a=NM(vUv);gl_FragColor=vec4(a.xy*.5+.5,clamp(M(vUv)*.7+.35,0.,1.),clamp(K(vUv)*.8,0.,1.));}`.replace('e*4.6', 'e*30.'), 1024);
  // deri normali (RG) + dövme çelik normali (BA)
  tex.detD = bakePass(eng, `float K(vec2 u){vec3 a=tw(u,26.);vec3 b=tw(u+.37,61.);return (smoothstep(0.,.20,a.y)*.55+smoothstep(0.,.22,b.y)*.25-smoothstep(.035,0.,abs(tf(u,5.,4)-.5))*.5+tf(u,9.,4)*.5)*.010;}
    float G(vec2 u){vec3 a=tw(u,13.),b=tw(u+.41,17.);float d=min(a.x,.62)*min(a.x,.62)*.9+min(b.x,.6)*min(b.x,.6)*.55;float s=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 k=i==0?vec2(1.,6.):i==1?vec2(-5.,2.):i==2?vec2(4.,1.):vec2(-2.,7.);float l=fract(dot(u,k)*2.+tn(u*3.+fi,3.)*.12);s+=smoothstep(.010,0.,abs(l-.5))*smoothstep(.60,.8,tn(u*7.+fi*5.,7.));}return d*.0135-s*.0022+tf(u,34.,3)*.0022;}
    ${nrm('K', '1.', '.0014').replace('N_', 'NK')} ${nrm('G', '1.', '.0014').replace('N_', 'NG')}
    void main(){vec3 a=NK(vUv),b=NG(vUv);gl_FragColor=vec4(a.xy*.5+.5,b.xy*.5+.5);}`, 1024);
  // elektrik damarları: R saç teli gibi akan, G dallı ağ, B yumuşak bulut, A damarların hâlesi
  tex.web = bakePass(eng, `float tv(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,r),b=mod(i+1.,r);return mix(mix(h21(a+.5),h21(vec2(b.x,a.y)+.5),f.x),mix(h21(vec2(a.x,b.y)+.5),h21(b+.5),f.x),f.y);}
    float rg(float n,float w){return smoothstep(w,0.,abs(n-.5));}
    void main(){vec2 u=vUv;vec2 w1=vec2(tf(u,5.,5),tf(u+.37,5.,5))-.5,w2=vec2(tf(u+.11,14.,4),tf(u+.71,14.,4))-.5;float c1=tf(u+.23,6.,4),c2=tf(u+.61,9.,4);
      vec2 a=u+w1*vec2(.11,.05)+w2*vec2(.030,.012);float n1=tv(a*vec2(13.,3.),vec2(13.,3.)),n2=tv(a*vec2(27.,5.)+3.,vec2(27.,5.)),n3=tv(a*vec2(57.,8.)+7.,vec2(57.,8.));float ga=smoothstep(.36,.58,c1),gb=smoothstep(.38,.62,c2);
      float h=rg(n1,.030)*(.35+.65*ga)+rg(n2,.036)*.72*gb+rg(n3,.055)*.42*ga;
      vec2 b=u+w1*.17+w2*.055;float m1=tv(b*7.,vec2(7.)),m2=tv(b*16.+3.,vec2(16.)),m3=tv(b*37.+9.,vec2(37.));float g=rg(m1,.024)*(.4+.6*gb)+rg(m2,.030)*.62*ga+rg(m3,.045)*.32*gb*ga;
      float gl=rg(n1,.16)*.5*ga+rg(m1,.13)*.5*gb;gl_FragColor=vec4(min(h,1.),min(g,1.),smoothstep(.22,.78,tf(u+.53,4.,6)),gl);}`, 1024);
  // duman topakları atlası 4x4: RG normal, B yoğunluk, A kalınlık
  tex.puff = bakePass(eng, `float D(vec3 p,float s){float r=length(p);float n=fb3(p*2.3+s*17.)*1.+fb3(p*5.7+s*9.)*.42;return smoothstep(0.,.42,(.92-r*1.32)+(n-.72)*1.25);}
    void main(){vec2 g=floor(vUv*4.);vec2 u=fract(vUv*4.)*2.-1.;float s=g.x+g.y*4.+1.;float a=0.,tr=1.;vec3 n=vec3(0.);for(int i=0;i<22;i++){float z=1.-float(i)/10.5;vec3 p=vec3(u*1.08,z);float d=D(p,s);if(d>.01){float e=.09;vec3 g3=vec3(D(p+vec3(e,0,0),s)-D(p-vec3(e,0,0),s),D(p+vec3(0,e,0),s)-D(p-vec3(0,e,0),s),D(p+vec3(0,0,e),s)-D(p-vec3(0,0,e),s));float k=d*.24;n-=g3*tr*k;a+=tr*k;tr*=1.-k;}}
      float ed=smoothstep(1.,.72,length(u));n=normalize(n+vec3(u*.35,.25)*max(a,.02));gl_FragColor=vec4(n.xy*.5+.5,a*ed,(1.-tr)*ed);}`, 1024, { anisotropy: 1 });
  const n = new T.Data3DTexture(noise3, 64, 64, 64); n.format = T.RGFormat; n.type = T.UnsignedByteType; n.minFilter = n.magFilter = T.LinearFilter; n.wrapS = n.wrapT = n.wrapR = T.RepeatWrapping; n.unpackAlignment = 1; n.needsUpdate = true; tex.n3 = n; eng.mVol.uniforms.tN3.value = n;
}
const VERT_DECL = `attribute vec4 aC;attribute vec4 aM;attribute vec2 aU;varying vec4 vC;varying vec4 vM;varying vec2 vU;varying vec3 vR,vRN,vTX,vTY,vTZ,vWP;uniform float uDS;`;
// deri: yüzey altı ışık sızması (gölge sınırında kızıl geçiş); saç: teğet boyunca iki parlama
const LIT = T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `vec3 irradiance = dotNL * directLight.color;
      if(gSk>.5){float nl=dot(geometryNormal,directLight.direction);vec3 w=vec3(.42,.17,.10);reflectedLight.directDiffuse+=(clamp((vec3(nl)+w)/((1.+w)*(1.+w)),0.,1.)-dotNL)*directLight.color*BRDF_Lambert(material.diffuseColor);}
      if(gHr>.5){vec3 L=directLight.direction,Hh=normalize(L+geometryViewDir);float nl=dot(geometryNormal,L),th=dot(gT,Hh),a1=th+.07+gHs,a2=th-.10+gHs*1.6,s1=pow(sqrt(max(0.,1.-a1*a1)),140.),s2=pow(sqrt(max(0.,1.-a2*a2)),24.),at=smoothstep(-.25,.45,nl);reflectedLight.directSpecular+=directLight.color*at*(s1*.030+s2*material.diffuseColor*.30)*gAO;reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(material.diffuseColor)*(saturate(nl*.62+.20)-dotNL);return;}`);
/* opts: scale (ayrıntı ölçeği), pat (desen rengi), rim, inst */
export function uber(eng, o = {}) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1, side: o.side ?? T.FrontSide });
  const u = m.userData.u = { uDS: { value: o.scale ?? 1 }, uPat: { value: new T.Vector3(...(o.pat || [1, .10, .045])) }, uEm: { value: o.em ?? 6 }, uPatE: { value: o.patE ?? 5 }, uHit: { value: new T.Vector4(1, 1, 1, 0) }, uHp: { value: new T.Vector4(0, 0, 0, 0) }, uHeat: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new T.Vector3(...(o.disC || [6, 1.4, .5])) }, uRimC: { value: new T.Vector3(...(o.rim || [0, 0, 0])) }, uCharge: { value: 0 }, uTint: { value: new T.Vector3(1, 1, 1) }, uWet: { value: o.wet ?? 0 }, tA: { value: tex.detA }, tB: { value: tex.detB }, tC: { value: tex.detC }, tD: { value: tex.detD }, tW: { value: tex.web }, uLin: { value: new T.Vector3(...(o.lin || [.05, .05, .06])) }, uTat: { value: o.tat ?? 0 }, uArm: { value: new T.Vector4(0, .30, .52, 0) }, uZr: { value: new T.Vector4(o.zirh ? 1 : 0, 0, 0, 0) }, uArC: { value: new T.Vector3(3.4, 1.15, .16) }, uChC: { value: new T.Vector3(...(o.chC || [.42, .95, 2.3])) }, uHtC: { value: new T.Vector3(...(o.htC || [3.4, .55, .12])) }, uTime: eng.shared.uTime, uNK: { value: o.nk ?? 1 }, uFill: { value: new T.Vector3(...(o.fill || [0, 0, 0])) }, uGhost: { value: 0 }, uNr: { value: o.near ?? 0 }, uOccK: { value: o.occ ?? 0 }, uOcP: eng.shared.uOcP, uYk: eng.shared.uYk };
  if (o.yuz) { u.tF = { value: o.yuz.t }; u.uF = { value: new Float32Array(12) }; u.uFP = { value: Float32Array.from(o.yuz.sP) }; u.uFN = { value: Float32Array.from(o.yuz.sN) }; }
  if (o.mermer) m.defines = { ...m.defines, MERMER: o.mermer }; // Asgard: beyaz mermer, altın kaplama desen (mavi ışıma yok)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); if (o.yuz) s.vertexShader = s.vertexShader.replace('void main() {', `attribute float aF;uniform sampler2D tF;uniform float uF[12];uniform float uFP[12];uniform float uFN[12];
      void main() {vec3 yP=vec3(0.),yN=vec3(0.);if(aF>.5){int r=int(aF+.5)-1;ivec2 b=ivec2((r%40)*24,r/40);for(int i=0;i<12;i++){float w=uF[i];if(abs(w)>.004){yP+=(texelFetch(tF,b+ivec2(i*2,0),0).xyz*255.-128.)/127.*uFP[i]*w;yN+=(texelFetch(tF,b+ivec2(i*2+1,0),0).xyz*255.-128.)/127.*uFN[i]*w;}}}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+yN);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=yP;');
    s.vertexShader = VERT_DECL + '\n' + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vC=aC;vM=aM;vU=aU*64.;vR=position*uDS;vRN=normal;if(aM.w>.97){vR=vec3(aU*64.*vec2(1.5,2.2),0.);vRN=vec3(0.,0.,1.);}mat3 mm=mat3(1.);
      #ifdef USE_SKINNING
      mm=mat3(skinMatrix);
      #endif
      #ifdef USE_INSTANCING
      mm=mat3(instanceMatrix)*mm;vR+=instanceMatrix[3].xyz*.37;
      #endif
      mm=normalMatrix*mm;vTX=normalize(mm[0]);vTY=normalize(mm[1]);vTZ=normalize(mm[2]);
      #ifdef USE_INSTANCING
      vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
      vWP=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif
      `);
    s.fragmentShader = `varying vec4 vC;varying vec4 vM;varying vec2 vU;varying vec3 vR,vRN,vTX,vTY,vTZ,vWP;uniform vec3 uPat,uDisC,uRimC,uTint;uniform vec4 uHit,uHp;uniform float uEm,uPatE,uHeat,uDis,uCharge,uTime,uWet,uNK,uGhost,uNr,uYk;uniform vec3 uFill;uniform float uOccK;uniform vec4 uOcP;uniform vec3 uChC,uLin,uHtC,uArC;uniform vec4 uArm,uZr;uniform float uTat;uniform sampler2D tA,tB,tC,tD,tW;
      ${NOISE}
      vec3 gN;vec3 gE;float gAO;float gSk=0.,gHr=0.,gHs=0.;vec3 gT=vec3(0.,1.,0.);
      float kil(vec2 u,out float g){vec2 a=abs(fract(u)-.5);float d=a.x+a.y,l=min(abs(d-.42),abs(d-.24));float w=max(fwidth(u.x)+fwidth(u.y),1e-4);float cv=min(1.,.022/w);g=smoothstep(.05+w,.02,l)*min(1.,.05/w);return (smoothstep(.014+w*.8,.004,l)+smoothstep(.045+w,.03,d)*.8)*cv;}
      float cel(vec3 p,out float id){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h31(i+g+3.);}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
      // Thor'un zırhı: oyma işçilik (göğüste düğüm şeridi ve rün halkası, miğferde baklava, kolluk ve baldırlıkta ok ucu)
      float zl(float d,float w){return smoothstep(w,w*.35,abs(d));}
      vec2 zh(vec3 p){float ax=abs(p.x),m=0.,b=0.;
        if(p.y>1.72){float th=atan(p.x,p.z)*5.5,h=(p.y-1.795)*34.;vec2 q=vec2(abs(fract(th)-.5)*2.,abs(h));m=max(zl(q.x+q.y-.92,.11),zl(q.x+q.y-.45,.10))*step(q.y,1.);m=max(m,zl(abs(h)-1.12,.07));b=3.;}
        else if(ax>.262){float s=ax*.55-p.y*.84;float c=fract((s+abs(p.z)*.85)*17.)-.5;m=zl(c,.085)*step(.42,fract((s+abs(p.z)*.85)*4.25));b=4.;}
        else if(p.y<.66){float q=abs(ax-.108);m=max(zl(fract((p.y-q*.95)*15.)-.5,.07)*step(q,.044)*step(.40,fract((p.y-q*.95)*3.75)),zl(q-.049,.0024));b=4.;}
        else if(p.y>1.06){vec2 r=vec2(ax,p.y-1.378);float R=length(r),a=atan(r.x,r.y),c=.050+max(0.,p.y-1.12)*.34,u=ax-c,t=p.y*70.,A=.0105*sin(t);float s1=u-A,s2=u+A,o=step(0.,cos(t));float l1=zl(abs(s1)-.0046,.0019)*(1.-(1.-o)*step(abs(s2),.0050)),l2=zl(abs(s2)-.0046,.0019)*(1.-o*step(abs(s1),.0050));float k=max(max(l1,l2),zl(abs(u)-.0205,.0017));float ot=step(.108,R)*step(p.y,1.50);
          float ring=p.z>0.?max(max(zl(R-.080,.0021),zl(R-.103,.0021)),zl(fract(a*4.4)-.5,.075)*step(.084,R)*step(R,.099)):0.;m=max(k*ot,ring);b=ring>.01?1.:2.;}
        return vec2(m,b);}
\n` + s.fragmentShader
      .replace('#include <color_fragment>', `
        float gh=uGhost;if(uNr*uYk>0.)gh=max(gh,.97-.97*smoothstep(uNr*uYk*.45,uNr*uYk,length(vWP-cameraPosition)));if(uOccK*uOcP.w>.0){vec3 a=uOcP.xyz-cameraPosition,b=vWP-cameraPosition;float k=dot(b,a)/dot(a,a);if(k<.97)gh=max(gh,uOccK*uOcP.w*(1.-smoothstep(.84,.97,k))*smoothstep(.02,.10,k)*(1.-smoothstep(.75,1.7,length(b-a*k))));}if(gh>.01&&ign(gl_FragCoord.xy)<gh)discard;
        float id=floor(vM.w*15.+.5);vec3 alb=vC.rgb*vC.rgb*uTint;
        #ifdef USE_COLOR
        if(id>.5)alb*=vColor;
        #endif
        float Rg=vM.y,Mt=vM.x;gE=alb*vM.z*uEm;gAO=vC.a;
        vec3 bw=pow(abs(normalize(vRN)),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 dn=vec3(0.);
        float ds=id<1.5?5.:id<2.5?1.7:id<3.5?6.:id<4.5?1.1:id<10.5?.55:id<11.5?4.6:id<12.5?3.4:1.9;vec2 ux=vR.zy*ds,uy=vR.xz*ds,uz=vR.xy*ds;
        #define TRI(t) (texture2D(t,ux)*bw.x+texture2D(t,uy)*bw.y+texture2D(t,uz)*bw.z)
        vec4 dA=vec4(.5),dB=TRI(tB);float gk=0.;vec4 mD=vec4(.5);if(id>8.5&&id<9.5||id>4.5&&id<5.5)mD=texture2D(tB,ux*.13)*bw.x+texture2D(tB,uy*.13)*bw.y+texture2D(tB,uz*.13)*bw.z;
        if(id>2.5&&id<3.5&&vU.x>.01){gHr=1.;float sd=floor(vU.y*.5),tt=vU.y-sd*2.,cu=vU.x*14.+.45*sin(tt*9.+sd),li=floor(cu),f=fract(cu)-.5,h1=h21(vec2(li,sd)),h2=h21(vec2(li+7.,sd+3.));float cw=max(fwidth(cu),.001),wd=mix(.52,.10,smoothstep(.25,1.,tt/(.62+.38*h1)));float cv=smoothstep(wd+cw*.5,wd-cw*.5,abs(f));if(cw<1.1&&cv<.5||tt>.62+.38*h1+.02)discard;alb*=(.46+.52*h2)*mix(.72,1.12,smoothstep(0.,.9,tt))*(1.-.35*smoothstep(.2,.5,abs(f))*step(cw,.6));dn=vec3(0.);gHs=(h2-.5)*.16;gN=vec3(0.);Rg=.42;}
        else if(id>.5&&id<4.5||id>5.5&&id<8.5){vec4 ax=texture2D(tA,ux)-.5,ay=texture2D(tA,uy)-.5,az=texture2D(tA,uz)-.5;bool cl=id<1.5||id>6.5&&id<7.5;vec2 px=cl?ax.xy:ax.zw,py=cl?ay.xy:ay.zw,pz=cl?az.xy:az.zw;dn=vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z;dn*=cl?1.5:.9;}
        else if(id>10.5&&id<13.5){bool ml=id<11.5,lt=id<12.5;vec2 px,py,pz;vec4 cv=vec4(1.);if(lt)cv=TRI(tC);if(ml){px=texture2D(tC,ux).xy-.5;py=texture2D(tC,uy).xy-.5;pz=texture2D(tC,uz).xy-.5;}else{vec4 ax=texture2D(tD,ux)-.5,ay=texture2D(tD,uy)-.5,az=texture2D(tD,uz)-.5;px=lt?ax.xy:ax.zw;py=lt?ay.xy:ay.zw;pz=lt?az.xy:az.zw;}dn=(vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z)*(ml?2.2:lt?1.5:.85);
          if(ml){alb*=.25+1.05*cv.b;gAO*=.35+.65*cv.b;Rg=clamp(Rg+(1.-cv.b)*.3,.12,1.);}else if(lt){alb*=.55+.75*cv.a;gAO*=.7+.3*cv.a;Rg=clamp(Rg+.18-.30*cv.a+(dB.b-.5)*.2,.25,1.);}
          else{float gr=smoothstep(.45,.80,dB.b+(1.-vC.a)*.45);float ed=smoothstep(.86,.99,vC.a)*smoothstep(.35,.62,dB.a);alb*=.80+.38*dB.b;alb=mix(alb,alb*vec3(.42,.34,.27),gr*.62);alb=mix(alb,min(alb*1.7+.05,vec3(.95)),ed*.5);Rg=clamp(Rg+gr*.34+(dB.a-.5)*.16-ed*.10,.10,.95);}}
        else if(id>14.5){float ns=vn(vec2(vU.x*11.,vU.y*2.))*.6+vn(vec2(vU.x*31.,vU.y*6.))*.4;if(uTat>0.){float ex=min(vU.x,1.-vU.x);if(vU.y+(ns-.5)*.16*uTat>.965||ex<(ns-.42)*.05*uTat)discard;}
          vec4 az=texture2D(tA,uz)-.5;dn=vec3(az.xy*1.7,0.);if(!gl_FrontFacing)alb=uLin;float ed=min(min(vU.x,1.-vU.x)*1.5,(1.-vU.y)*2.2);float tr=smoothstep(.125,.118,ed)*smoothstep(.060,.067,ed),ln=smoothstep(.010,.004,abs(ed-.15))+smoothstep(.010,.004,abs(ed-.045));float kn=vU.y>1.-.13?vU.x*34.:vU.y*46.;vec2 kq=vec2(fract(kn)-.5,(ed-.0925)*15.);float kt=smoothstep(.16,.06,abs(abs(kq.x)+abs(kq.y)-.36))*tr;float em_=clamp(ln+kt,0.,1.);alb=mix(alb,vC.rgb*vC.rgb*.0+vec3(.50,.36,.16),em_*.85);Mt=max(Mt,em_*.8);Rg=mix(Rg*(.85+.3*dB.b),.38,em_);gE+=uPat*kt*uPatE*(.45+.55*sin(uTime*1.7+kn*.4));alb*=.72+.5*dB.b;}
        else if(id>13.5){dn=vec3(0.);}
        else{vec2 px=texture2D(tB,ux).xy-.5,py=texture2D(tB,uy).xy-.5,pz=texture2D(tB,uz).xy-.5;dn=(vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z)*(id<.5?.30:id>9.5?.1:1.9);if(id<.5){gSk=1.;alb*=.93+.14*dB.b;Rg=clamp(Rg+(dB.b-.5)*.22,.2,.9);}}
        float nz=dB.b;if(id>.5&&id<1.5){alb*=.7+nz*.6;Rg=clamp(Rg+nz*.2-.1,.3,1.);}else if(id>1.5&&id<2.5){Rg=clamp(Rg+(nz-.5)*.45+(dB.a-.5)*.12,.1,.95);alb*=.72+.5*nz;float pat=smoothstep(.56,.75,nz)*(1.-gAO*.5);alb=mix(alb,alb*vec3(.35,.62,.55),pat*.55);Rg+=pat*.2;}
        else if(id>3.5&&id<4.5){float gr=smoothstep(.5,.78,nz+(1.-gAO)*.28);alb*=1.-.55*gr;Rg=clamp(Rg+gr*.35+(dB.a-.5)*.12,.12,1.);float wr=smoothstep(.93,1.,vC.a)*smoothstep(.50,.66,dB.a+(nz-.5)*.6);alb=mix(alb,vec3(.42,.41,.40),wr*.7);Mt=mix(Mt,1.,wr*.8);Rg=mix(Rg,.38,wr);}else if(id>4.5&&id<5.5||id>8.5&&id<9.5){float st=vn(vec2(vR.y*2.6+(mD.b-.5)*5.,vR.x*.13+vR.z*.11)),st2=vn(vec2(vR.y*9.+(mD.b-.5)*9.,3.));alb*=(.42+.95*nz)*(.70+.55*mD.b)*mix(.72,1.22,st*.7+st2*.3);alb=mix(alb,alb*vec3(1.16,.98,.80),smoothstep(.45,.75,mD.a)*.6);float up=normalize(vRN).y;alb*=1.-.35*smoothstep(.62,.30,nz)*smoothstep(-.2,.8,up);vec2 qx=texture2D(tB,ux*.13).xy-.5,qy=texture2D(tB,uy*.13).xy-.5,qz=texture2D(tB,uz*.13).xy-.5;dn+=(vec3(0.,qx.y,qx.x)*bw.x+vec3(qy.x,0.,qy.y)*bw.y+vec3(qz.xy,0.)*bw.z)*2.1;dn.y+=(st2-.5)*.22;Rg=clamp(.95-.3*dB.a-uWet*.5,.2,1.);}
        if(vU.x>.01&&id<14.5){float g=0.,k=0.;if(id>3.5&&id<4.5||id>8.5&&id<9.5){k=kil(vU,g)*(id>8.5?1.:step(.52,h21(floor(vU)+3.)));alb*=1.-.75*g;gAO*=1.-.4*g;}
          else if(id>7.5&&id<8.5){float ins=step(1.5,vU.y),q=abs(fract(vU.x)-.5);float w=fwidth(vU.x);k=ins*smoothstep(.05+w,.02,q)*(.65+.35*sin((vU.y-uTime*.35)*30.));}
          else if(id>6.5&&id<7.5){float e=smoothstep(.86,.93,vU.x),sp=smoothstep(.10,.05,vU.x);Mt=max(Mt,sp);alb=mix(alb,vec3(.72,.44,.13),sp);Rg=mix(Rg,.22,sp);float ru=0.;vec2 rq=vec2(vU.x*4.,vU.y*22.);vec2 ri=floor(rq);if(ri.x>0.5&&ri.x<3.&&h21(ri)>.55){vec2 rf=fract(rq)-.5;ru=smoothstep(.09,.04,abs(length(rf*vec2(1.,1.3))-.24+.2*(h21(ri+7.)-.5)*rf.y*4.))*.55;}k=e+ru*(.5+.5*sin(uTime*1.4+ri.y*.8));}
          gE+=uPat*k*uPatE;}
        #ifdef MERMER
        #if MERMER==3
        if(true){
        #else
        if(id>3.5&&id<5.5||id>8.5&&id<9.5){
        #endif
          vec3 mq=vR*.55;float w1=vn3(mq*1.3),w2=vn3(mq*3.1+w1*3.),w3=vn3(mq*9.+w2*2.);float vA=smoothstep(.055,0.,abs(w1*.7+w2*.3-.50)),vB=smoothstep(.04,0.,abs(w2*.6+w3*.4-.52));vec3 mm=mix(vec3(.84,.825,.79),vec3(.40,.41,.46),vA*.50+vB*.20)*(.93+.12*nz);mm=mix(mm,vec3(.80,.60,.30),smoothstep(.022,0.,abs(w1*.7+w2*.3-.50))*.55);
          float go=0.;if(vU.x>.01){vec2 a2=abs(fract(vU)-.5);float d2=a2.x+a2.y,wf=max(fwidth(vU.x)+fwidth(vU.y),1e-4);go=smoothstep(.030+wf,.018,abs(d2-.42));go=max(go,smoothstep(.024+wf,.012,abs(d2-.24)));go=max(go,smoothstep(.095+wf,.07,d2));go*=min(1.,.16/wf);}
          #if MERMER==3
          float yA=atan(vR.y,vR.x)*7.,yW=max(fwidth(yA),1e-4),yR=length(vR.xy);go=max(go,smoothstep(.13+yW,.10,abs(fract(yA)-.5)));go=max(go,step(17.2,yR));go=max(go,1.-step(15.7,yR));
          #endif
          #if MERMER==1
          float bw2=max(fwidth(vR.y),1e-4);float bh=abs(fract(vR.y*.30+.12)-.5);go=max(go,smoothstep(.055+bw2*.3,.045,bh)*(1.-smoothstep(.018,.010,abs(bh-.028))*.9));
          #endif
          alb=mix(mm,vec3(.86,.56,.17)*(.80+.34*nz),go);Mt=go;Rg=clamp(mix(.34+.30*(1.-nz),.22+.20*(1.-nz),go),.08,.9);dn*=mix(.16,.30,go);gE=alb*go*.05;gAO=mix(gAO,1.,.35);}
        #endif
        if(id>5.5&&id<6.5){float ci;float c=cel(vR*5.2,ci);float w=fwidth(c);float l=smoothstep(.055+w,.012,c);gE+=uPat*l*uPatE*(.35+.65*smoothstep(.35,.7,vn3(vR*1.6+vec3(0.,-uTime*.35,0.))));alb*=.6+ci*.9;Rg=clamp(Rg+ci*.18,.05,.8);dn+=(vec3(ci,fract(ci*7.3),fract(ci*17.1))-.5)*.5;}
        if(uZr.x>.5&&id<.5&&vR.y<1.72&&vR.y>1.54&&vR.z>-.01){float ax=abs(vR.x),tp=1.659+.050*smoothstep(.030,.066,ax)-.010*(1.-smoothstep(.022,.030,ax)),sk=smoothstep(tp+.005,tp-.003,vR.y+(nz-.5)*.006);alb=mix(alb,vec3(.20,.056,.016)*(.55+.9*nz),sk*.92);Rg=mix(Rg,.75,sk);} // sakalın dibi: seyrek tellerin arasından çıplak deri görünmez
        if(uZr.x>.5&&id>12.5&&id<13.5){float fz=1.-smoothstep(.0012,.0052,fwidth(vR.y)+fwidth(vR.x)*.6);vec2 z0=zh(vR);
          vec2 sq=vR.xy*mat2(.83,.56,-.56,.83),sr=vR.zy*mat2(.94,-.34,.34,.94);float cz=0.;if(fz>.01)cz=smoothstep(.80,.93,vn(vec2(sq.x*520.,sq.y*17.)))*.7+smoothstep(.83,.94,vn(vec2(sr.x*610.+7.,sr.y*21.)))*.6;cz*=fz*smoothstep(.35,.7,nz+.2);alb=mix(alb,min(alb*1.55+.04,vec3(.92)),cz*.5);Rg=clamp(Rg+.10*(nz-.5)-cz*.06,.10,.95);
          if(z0.x>.001||fz>.05){const float e=.0013;vec3 gz=vec3(0.);if(fz>.01)gz=vec3(zh(vR+vec3(e,0.,0.)).x,zh(vR+vec3(0.,e,0.)).x,zh(vR+vec3(0.,0.,e)).x)-z0.x;/* uzakta kabartma görünmez: üç ek örnek atlanır */float al=smoothstep(z0.y-1.,z0.y-.35,uZr.y)*step(.5,uZr.y);dn+=gz*(1.05-.35*al)*fz;float k=z0.x*mix(.55,1.,fz);
            alb*=1.-.62*k*(1.-al);Rg=clamp(Rg+.22*k*(1.-al),.1,.95);gAO*=1.-.35*k*(1.-al);alb=mix(alb,vec3(.88,.56,.17)*(.8+.4*nz),k*al*.92);Rg=mix(Rg,.27,k*al*.9);gE+=uChC*k*al*smoothstep(4.4,5.,uZr.y)*(.16+.10*sin(uTime*2.1+vR.y*22.));}}
        if(uZr.z>.01){float yk=vM.w>.97?smoothstep(.35,1.,vU.y)*.9:.30*smoothstep(1.35,.15,vR.y);float km=smoothstep(.98-.62*uZr.z,1.30-.45*uZr.z,nz*.62+dB.a*.30+(1.-vC.a)*.45+yk)*min(1.,uZr.z*1.3)*(id<.5?.55:gHr>.5?.35:1.);alb=mix(alb,vec3(.050,.040,.032)+alb*.14,km*.82);Rg=mix(Rg,.88,km*.75);Mt*=1.-.65*km;}
        if(uHeat>.001){float ci;float c=cel(vR*1.7+nz*.35,ci);float th=smoothstep(uHeat*1.05,uHeat*1.05-.12,ci+.12*nz);float l=smoothstep(.13,.02,c)*th;gE+=uHtC*l*(.55+.45*sin(uTime*5.+ci*30.));alb*=1.-.72*th;Rg=mix(Rg,.85,th*.7);gAO*=1.-.25*th;}
        if(uArm.x>.001){float am=smoothstep(uArm.y,uArm.z,abs(vR.x))*uArm.x;if(am>.001){vec3 q=vR*11.;float ci;float c=cel(q+(nz-.5)*1.3+vec3(0.,-uTime*.05,0.),ci);float w1=vn3(vR*7.+vec3(uTime*.5,0.,-uTime*.35)),w2=vn3(vR*19.-uTime*.7);float cr=smoothstep(.20+.12*w1,.02,c),pl=smoothstep(.42,.86,w1*.7+w2*.45);float he=(cr*1.5+pl*.85)*(.65+.55*w2)*am;gE+=uArC*he*1.5+vec3(3.6,2.5,1.1)*cr*cr*w1*am;alb*=1.-.8*am*(1.-cr*.5);Rg=mix(Rg,.7,am*.6);}}
        if(uCharge>.001){vec2 f1=vec2(uTime*.37,-uTime*.61);vec4 ex=texture2D(tW,vR.zy*.62+f1),ey=texture2D(tW,vR.xz*.62-f1),ez=texture2D(tW,vR.xy*.62+f1.yx);vec4 e4=ex*bw.x+ey*bw.y+ez*bw.z;float n=vn3(vR*2.4+vec3(0.,-uTime*2.6,uTime*1.7));float ga=smoothstep(.62-.34*min(uCharge,1.),.80,n+.25*e4.b);float l=e4.g*1.25+e4.r*.7;float q=ga*(.75+.25*sin(uTime*57.+n*30.));gE+=(uChC*(l*2.1+e4.a*.35)+vec3(uChC.b)*l*l*1.1)*q*uCharge;}
        if(uDis>.001){float n=vn3(vR*3.)*.6+vn3(vR*9.)*.4;if(n<uDis*1.05)discard;gE+=uDisC*smoothstep(.09,0.,n-uDis*1.05);}
        if(uWet>0.){Rg=mix(Rg,Rg*.5,uWet);alb*=1.-.3*uWet;}
        diffuseColor.rgb=alb;gN=dn*uNK;`)
      .replace('#include <lights_physical_pars_fragment>', LIT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(Rg,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=Mt;')
      .replace('#include <normal_fragment_maps>', `vec3 dv=vTX*gN.x+vTY*gN.y+vTZ*gN.z;if(vM.w>.97){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(vU),ay=dFdy(vU);float sg=sign(ax.x*ay.y-ay.x*ax.y);dv=(normalize(px*ay.y-py*ax.y+1e-7)*gN.x+normalize(py*ax.x-px*ay.x+1e-7)*gN.y)*sg;}if(gHr>.5){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(vU),ay=dFdy(vU);vec3 t=py*ax.x-px*ay.x;float sg=sign(ax.x*ay.y-ay.x*ax.y);gT=normalize(t*sg+vec3(1e-7));}normal=normalize(normal+dv*(gl_FrontFacing?1.:-1.));{vec3 vd=normalize(vViewPosition);float hr=step(2.5,id)*step(id,3.5),lo=mix(.04,.42,hr),nv=dot(normal,vd);if(nv<lo)normal=normalize(normal+vd*(lo-nv)*1.25);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(gAO*gAO,1.,.12);reflectedLight.directSpecular*=mix(gAO,1.,.35);reflectedLight.directDiffuse*=mix(gAO,1.,.55);
        float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.);if(gHr>.5)fr*=.3;totalEmissiveRadiance+=(uRimC+uChC*uCharge*.22)*fr*gAO+diffuseColor.rgb*uFill*(gSk>.5?vec3(.66,.50,.40):vec3(1.))*(.3+.7*saturate(dot(normal,geometryViewDir)))*(.4+.6*gAO);`)
      .replace('#include <opaque_fragment>', `{float ha=uHit.a*(.35+.65*fr);if(uHp.w>.01){vec3 hd=vWP-uHp.xyz;float q=dot(hd,hd)/(uHp.w*uHp.w);ha=uHit.a*(.10*fr+.95*exp(-q*3.2)+.30*smoothstep(.22,.0,abs(sqrt(q)-1.15*(1.-uHit.a)-.12))*exp(-q*.8));}outgoingLight=mix(outgoingLight,uHit.rgb*2.4,min(ha,1.));}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => o.yuz ? 'uberY' : 'uber'; return m;
}
// ================= zemin
export function groundTextures(eng, kind) {
  const on = eng.zemin ||= {}; if (on[kind]) return on[kind]; // aynı türden zeminler dokuyu paylaşır
  const H = { // yükseklik + bölge fonksiyonları: x=yükseklik y=parlak film(ıslak) z=ton w=ışıma
    tuz: `vec4 F(vec2 u){vec3 w=tw(u,7.);vec3 w2=tw(u+.21,19.);float n=tf(u,8.,6),r=smoothstep(.055,.0,w.y+(n-.5)*.05),r2=smoothstep(.07,0.,w2.y+(n-.5)*.05)*.4*(1.-r);float h=r*(.55+.6*tf(u,30.,4))+r2*.4+n*.12;float wet=smoothstep(.52,.12,h+n*.22);return vec4(h*.018,wet,.55+.4*r+.22*(n-.5),0.);}`,
    tas: `vec4 F(vec2 u){vec2 p=u*8.;float ro=floor(p.y);p.x+=mod(ro,2.)*.5;vec2 c=vec2(mod(floor(p.x),8.),mod(ro,8.)),f=abs(fract(p)-.5);float n=tf(u,8.,6),e=max(f.x,f.y)+(n-.5)*.10+.06*h21(c);float g=smoothstep(.43,.50,e);float br=step(.80,h21(c+3.));vec3 w=tw(u,24.);float h=(1.-g)*(.8+.35*h21(c+1.))-br*(.5+w.z*.5)+n*.32;h-=smoothstep(.05,0.,w.y)*br*.3;float wet=smoothstep(.62,.18,h+n*.35)*smoothstep(.42,.62,tf(u+.4,3.,4));return vec4(h*.045,wet,.36+.35*h21(c+5.)*(1.-g)+.25*(n-.5)-.12*g,0.);}`,
    cam: `vec4 F(vec2 u){vec3 w=tw(u,6.);vec3 w2=tw(u+.4,16.);float n=tf(u,8.,6),cr=smoothstep(.075,.0,w.y+(n-.5)*.09)*smoothstep(.35,.62,tf(u+.13,4.,4));float h=.55+w.z*.35+w2.z*.12*step(.03,w2.y)+n*.18-cr*.95;return vec4(h*.05,smoothstep(.2,.7,w.z)*(1.-cr),.10+.10*w.z+.1*(n-.5),smoothstep(.35,1.,cr));}`,
    han: `vec4 F(vec2 u){vec3 w=tw(u,10.);float n=tf(u,8.,6);float h=.5+w.z*.10-smoothstep(.03,0.,w.y)*.3+n*.05;return vec4(h*.03,.92-.5*smoothstep(.55,.75,n),.07+.03*w.z,smoothstep(.018,0.,w.y)*.35);}`
  }[kind];
  const a = bakePass(eng, H + `void main(){float e=1./2048.;vec4 f=F(vUv);float b=F(vUv+vec2(e*1.5,0.)).x,c=F(vUv+vec2(0.,e*1.5)).x;vec3 n=normalize(vec3((f.x-b)*16.,(f.x-c)*16.,e*1.5*16.));gl_FragColor=vec4(n.xy*.5+.5,f.x*${kind==='tuz'?'36.':'12.'},f.y);}`, 2048);
  const b = bakePass(eng, H + `void main(){vec4 f=F(vUv);gl_FragColor=vec4(f.z,f.w,tf(vUv+.7,12.,5),1.);}`, 1024);
  return on[kind] = [a, b];
}
export function groundMat(eng, o) {
  const [g0, g1] = groundTextures(eng, o.kind), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: o.env ?? .8 }), V3 = a => ({ value: new T.Vector3(...a) });
  const u = m.userData.u = { tG0: { value: g0 }, tG1: { value: g1 }, tB: { value: tex.detB }, tRefl: eng.shared.tRefl, uReflOn: eng.shared.uReflOn, uRes: eng.shared.uRes, uTime: eng.shared.uTime, uA: V3(o.a), uB: V3(o.b), uEmC: V3(o.em || [0, 0, 0]), uWet: { value: o.wet ?? 1 }, uTile: { value: o.tile ?? 16 }, uRain: { value: 0 }, uR: { value: o.edge ?? 1e4 }, uStar: { value: o.kind === 'han' ? 1 : 0 }, uDec: { value: [...Array(16)].map(() => new T.Vector4(0, 0, 0, 99)) }, uDecT: { value: Array(16).fill(0) }, uDecK: { value: 1 }, uVein: { value: new T.Vector4(0, 0, 0, 0) }, tW: { value: tex.web }, uTh: eng.shared.uTh, uPulse: { value: 0 }, uYas: { value: o.yas ? 1 : 0 }, uYA: V3(o.yA || [0, 0, 0]), uYB: V3(o.yB || [0, 0, 0]), uYY: V3(o.yY || [0, 0, 0]), uKarK: { value: o.karK || 0 }, ...(o.yas || { uYC: { value: [0, 0, 0].map(() => new T.Vector4()) }, uYP: { value: Array.from({ length: 10 }, () => new T.Vector4()) }, uYM: { value: new T.Vector4() } }) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <fog_vertex>', 'vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vWP;uniform sampler2D tG0,tG1,tB,tRefl,tW;uniform vec3 uA,uB,uEmC,uTh;uniform vec2 uRes;uniform float uWet,uTile,uRain,uTime,uReflOn,uR,uStar,uPulse,uDecK,uDecT[16];uniform vec4 uDec[16],uVein;uniform vec3 uYA,uYB,uYY;uniform float uYas,uKarK;${YAS}${NOISE}
      vec3 gE;float gW,gAO;vec2 gNx;vec2 dq2(float a){return vec2(cos(a),sin(a));}
      float rip(vec2 p,float t,out vec2 g){vec2 i=floor(p),f=fract(p);float s=0.;g=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 h=h22(i+o);float a=fract(t*1.3+h.x*7.);vec2 r=o+h-f;float l=length(r),w=sin((l-a*.9)*34.)*smoothstep(.22,0.,abs(l-a*.9))*(1.-a);g+=r/max(l,.01)*w;s+=w;}return s;}
\n` + s.fragmentShader
      .replace('#include <color_fragment>', `vec2 W=vWP.xz,q=W/uTile;float dist=length(vViewPosition);vec4 a0=texture2D(tG0,q),a1=texture2D(tG1,q);vec2 q2=mat2(.8,.6,-.6,.8)*W/(uTile*2.37)+.31;vec4 b0=texture2D(tG0,q2);float mc=texture2D(tB,W*.0031).b,mc2=texture2D(tB,W*.017+.4).b;
        float bl=smoothstep(.42,.62,mc2)*.6;vec2 nx=mix(a0.xy,b0.xy,bl)*2.-1.;float wet=mix(a0.w,b0.w,bl)*uWet;float pud=smoothstep(.40,.60,mc+(.35-a0.z)*.3);wet=smoothstep(.22,.62,clamp(wet*mix(.42,1.3,pud),0.,1.));
        vec4 fd=texture2D(tB,W*.62),fe=texture2D(tB,W*2.3+.17);float nr=smoothstep(26.,5.,dist);nx+=((fd.xy-.5)*.85+(fe.xy-.5)*.75*nr)*(1.-wet*.85);vec3 alb=(.72+.38*fd.b+.22*(fe.b-.5)*nr)*mix(uA,uB,clamp(a1.r+(a1.b-.5)*.35+(mc2-.5)*.4,0.,1.));gE=uEmC*a1.g*(.6+.4*sin(uTime*.8+mc*30.))*(1.+uPulse*2.);gAO=mix(.55,1.,clamp(a0.z*1.3,0.,1.));float Rg=mix(.86,.055,wet)+(a1.b-.5)*.10;alb*=mix(1.,.42,wet);
        if(uYas>.5){if(uKarK>0.){float sn=uKarK*smoothstep(.20,.52,mc2*.6+a1.b*.35+mc*.2);alb=mix(alb,vec3(.60,.66,.74)*(.86+.22*fd.b),sn);wet*=1.-sn;Rg=mix(Rg,.80,sn);nx=mix(nx,(fd.xy-.5)*.35+(texture2D(tB,W*.11).xy-.5)*.9,sn);gAO=mix(gAO,1.,sn);}
          float yo,ym=yas(W,yo),mrm=0.,altn=0.;if(ym>.003){float gr=texture2D(tB,W*1.3+.4).b;vec3 ca=mix(uYA,uYB,clamp(fd.b*.45+gr*.35+mc2*.6-.22,0.,1.));ca=mix(ca,uYY*(.55+.55*fd.b+.35*fe.b),yo);if(uKarK<0.&&yo>.01){vec2 kp=W*vec2(.86,1.30);kp.x+=.5*mod(floor(kp.y),2.);vec2 kf=abs(fract(kp)-.5);float kw=fwidth(kp.x)+fwidth(kp.y),dz=smoothstep(.478-kw*.5,.492,max(kf.x,kf.y)),tn=h21(floor(kp)),vv=smoothstep(.05,0.,abs(fd.b*.6+mc2*.4-.5));mrm=smoothstep(.45,.62,yo);altn=smoothstep(.24,.32,yo)*smoothstep(.62,.54,yo);float rz=smoothstep(.10,.07,abs(kf.x+kf.y*.66-.30))*step(.86,tn);altn=max(altn,rz*mrm);vec3 mz=uYY*(.86+.16*tn+.10*fd.b)*(1.-.30*vv)*(1.-.55*dz);ca=mix(ca,mz,mrm);ca=mix(ca,vec3(.84,.54,.16)*(.8+.4*fd.b),altn);}if(uKarK>0.)ca=mix(ca,vec3(.60,.66,.74),smoothstep(.60,.70,mc2*.7+fd.b*.3)*(1.-yo)*.9);alb=mix(alb,ca,ym);wet*=1.-ym*.97;Rg=mix(Rg,.95,ym);nx=mix(nx,(fd.xy-.5)*1.1+(fe.xy-.5)*1.2*nr,ym);gAO=mix(gAO,.80+.25*gr,ym);float mk=max(mrm,altn)*ym;Rg=mix(Rg,mix(.32+.25*fd.b,.24,altn),mk);nx*=1.-.80*mk;gMt=altn*ym;gAO=mix(gAO,1.,mk);}}
        if(uRain>.01){vec2 g;rip(W*2.2,uTime,g);vec2 g2;rip(W*3.1+7.,uTime*1.1,g2);nx+=(g+g2)*.12*wet*uRain*smoothstep(45.,8.,dist);}
        for(int i=0;i<16;i++){vec4 d=uDec[i];if(d.z<=0.)continue;vec2 r=W-d.xy;float l=length(r)/d.z;if(l>1.25)continue;float an=atan(r.y,r.x),n=texture2D(tB,W*.09+d.xy*.13).b,n2=texture2D(tB,W*.31).b;float sc=smoothstep(1.05,.25,l+(n-.5)*.9);float ty=uDecT[i],f=exp(-d.w*.16);alb*=1.-.86*sc*min(1.,f*2.2);wet*=1.-sc*.8*f;Rg=mix(Rg,.8,sc*f);
          vec4 tw=texture2D(tW,r*.115+d.xy*.071),tr=texture2D(tW,vec2(an*.31831+d.x*.1,l*.55+d.y*.1));float ck=max(tw.g*smoothstep(1.05,.35,l),tr.r*smoothstep(1.1,.25,l)*smoothstep(.02,.14,l));bool cr3=ty>1.5&&ty<2.5;if(cr3){float dk=min(1.,f*3.);float cg=max(tr.r*1.4,tr.a*1.1)*smoothstep(1.1,.2,l);alb*=1.-.82*cg*dk;nx+=(dq2(an)*cg*.9-dq2(an)*smoothstep(.25,.0,abs(l-.55))*.35)*dk;}
          vec3 dc=ty<.5||cr3?uTh*.9:ty<1.5?vec3(2.6,.46,.10):vec3(.30,2.3,.62);gE+=(dc+vec3(max(dc.r,max(dc.g,dc.b)))*.35*exp(-d.w*5.))*ck*exp(-d.w*(ty<.5?1.9:cr3?.75:.55))*(cr3?4.2:3.0)*uDecK;}
        if(uVein.z>0.){vec2 r=W-uVein.xy;float l=length(r);float n=texture2D(tB,W*.045).b,n3=texture2D(tB,W*.15).b;float cr=smoothstep(.05,0.,abs(n-.5))+smoothstep(.03,0.,abs(n3-.5))*.6;float m=smoothstep(uVein.z,uVein.z*.3,l+n*4.);gE+=vec3(3.2,.62,.14)*cr*m*uVein.w*(1.6+sin(uTime*6.-l)*.5);gE+=vec3(3.,.6,.15)*exp(-l*l*.09)*uVein.w*.9;}
        if(uStar>.5){float l=length(W),an=atan(W.y,W.x);float g=0.;float pw=max(fwidth(l),.004);
          for(int i=0;i<5;i++){float R=i==0?6.:i==1?11.:i==2?19.:i==3?30.:41.;g=max(g,smoothstep(.09+pw,.04,abs(l-R)));}
          float t12=abs(fract(an/6.28318*24.)-.5)/24.*6.28318*l;g=max(g,smoothstep(.07+pw,.03,abs(t12-.0))*step(19.,l)*step(l,30.));float tk=abs(fract(an/6.28318*120.)-.5)/120.*6.28318*l;g=max(g,smoothstep(.05+pw,.02,tk)*step(29.2,l)*step(l,30.));
          for(int i=0;i<3;i++){float ro=float(i)*.5236+.26;vec2 r=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*W;float sq=max(abs(r.x),abs(r.y));g=max(g,smoothstep(.08+pw,.03,abs(sq-10.8*.7071*1.0)));g=max(g,smoothstep(.08+pw,.03,abs(sq-26.)));}
          vec2 si=floor(W/3.4),sf=fract(W/3.4)-.5+(h22(si)-.5)*.5;float st=step(.62,h21(si+4.));float sl=length(sf)*3.4;g=max(g,st*smoothstep(.13,.08,sl));gE+=vec3(.28,1.,.45)*st*exp(-sl*sl*22.)*(.5+.5*sin(uTime*1.1+h21(si)*40.))*1.8;
          alb=mix(alb,vec3(.78,.48,.15),g);Rg=mix(Rg,.18,g);wet*=1.-g*.5;gMt=g;gE+=vec3(.35,2.1,.65)*g*uPulse*2.;}
        nx*=mix(1.,.18,wet*wet);gNx=nx;gW=wet;diffuseColor.rgb=alb*gAO;if(length(W)>uR+(mc2-.5)*2.4)discard;`)
      .replace('void main() {', 'float gMt=0.;void main() {')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(Rg+smoothstep(20.,160.,dist)*.12,.045,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMt;')
      .replace('#include <normal_fragment_maps>', 'vec3 wn=normalize(vec3(-gNx.x*.9,1.,-gNx.y*.9)*vec3(-1.,1.,-1.));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
      .replace('#include <opaque_fragment>', `if(uReflOn>.5){vec3 vd=normalize(vViewPosition);float nv=saturate(dot(normal,vd));float F=.035+.965*pow(1.-nv,5.);F=mix(F,1.,gMt*.7);float gl=smoothstep(.62,.10,roughnessFactor);vec2 su=gl_FragCoord.xy/uRes;su.y=1.-su.y;su+=gNx*vec2(.055,-.10)*(1.-exp(-dist*.05))*(1.-.5*gW);float lod=roughnessFactor*7.;vec3 rf=textureLod(tRefl,su,lod).rgb;rf=min(rf,vec3(40.));vec3 sc=mix(vec3(1.),vec3(.95,.6,.22),gMt);outgoingLight=mix(outgoingLight,outgoingLight-reflectedLight.indirectSpecular*gl+rf*sc*F*gl,gl);}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'ground'; return m;
}
export function addDecal(m, x, z, r, type) { const u = m.userData.u; m.userData.di = ((m.userData.di ?? -1) + 1) % 16; u.uDec.value[m.userData.di].set(x, z, r, 0); u.uDecT.value[m.userData.di] = type; }
