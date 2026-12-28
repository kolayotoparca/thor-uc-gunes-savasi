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
  const u = m.userData.u = { uDS: { value: o.scale ?? 1 }, uPat: { value: new T.Vector3(...(o.pat || [1, .10, .045])) }, uEm: { value: o.em ?? 6 }, uPatE: { value: o.patE ?? 5 }, uHit: { value: new T.Vector4(1, 1, 1, 0) }, uHp: { value: new T.Vector4(0, 0, 0, 0) }, uHeat: { value: 0 }, uDis: { value: 0 }, uDisC: { value: new T.Vector3(...(o.disC || [6, 1.4, .5])) }, uRimC: { value: new T.Vector3(...(o.rim || [0, 0, 0])) }, uCharge: { value: 0 }, uTint: { value: new T.Vector3(1, 1, 1) }, uWet: { value: o.wet ?? 0 }, tA: { value: tex.detA }, tB: { value: tex.detB }, tC: { value: tex.detC }, tD: { value: tex.detD }, tW: { value: tex.web }, uLin: { value: new T.Vector3(...(o.lin || [.05, .05, .06])) }, uTat: { value: o.tat ?? 0 }, uArm: { value: new T.Vector4(0, .30, .52, 0) }, uZr: { value: new T.Vector4(o.zirh ? 1 : 0, 0, 0, 0) }, uArC: { value: new T.Vector3(3.4, 1.15, .16) }, uVn: { value: new T.Vector4(0, 0, 1, 0) }, uChC: { value: new T.Vector3(...(o.chC || [.42, .95, 2.3])) }, uHtC: { value: new T.Vector3(...(o.htC || [3.4, .55, .12])) }, uTime: eng.shared.uTime, uNK: { value: o.nk ?? 1 }, uFill: { value: new T.Vector3(...(o.fill || [0, 0, 0])) }, uGhost: { value: 0 }, uNr: { value: o.near ?? 0 }, uOccK: { value: o.occ ?? 0 }, uOcP: eng.shared.uOcP, uYk: eng.shared.uYk, uKy: { value: new T.Vector4(...(o.ky || [0, 0, 0, 0])) }, uKyC: { value: new T.Vector3(...(o.kyC || [.62, .68, .78])) }, uHv: { value: new T.Vector4(...(o.hava || [0, 0, 0, 0])) } };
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
    s.fragmentShader = `varying vec4 vC;varying vec4 vM;varying vec2 vU;varying vec3 vR,vRN,vTX,vTY,vTZ,vWP;uniform vec3 uPat,uDisC,uRimC,uTint;uniform vec4 uHit,uHp;uniform float uEm,uPatE,uHeat,uDis,uCharge,uTime,uWet,uNK,uGhost,uNr,uYk;uniform vec3 uFill;uniform float uOccK;uniform vec4 uOcP;uniform vec3 uChC,uLin,uHtC,uArC;uniform vec4 uArm,uZr,uKy,uHv,uVn;uniform vec3 uKyC;uniform float uTat;uniform sampler2D tA,tB,tC,tD,tW;
      ${NOISE}
      vec3 gN;vec3 gE;float gAO;float gSk=0.,gHr=0.,gHs=0.;vec3 gT=vec3(0.,1.,0.);
      float kil(vec2 u,out float g){vec2 a=abs(fract(u)-.5);float d=a.x+a.y,l=min(abs(d-.42),abs(d-.24));float w=max(fwidth(u.x)+fwidth(u.y),1e-4);float cv=min(1.,.022/w);g=smoothstep(.05+w,.02,l)*min(1.,.05/w);return (smoothstep(.014+w*.8,.004,l)+smoothstep(.045+w,.03,d)*.8)*cv;}
      float cel(vec3 p,out float id){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h31(i+g+3.);}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
      // Thor'un zırhı: oyma işçilik (göğüste iki örgülü madalyon, kuşaklarda baklava zinciri, omuzda ışınlar, kolluk ve baldırlıkta ok uçları)
      float zl(float d,float w){return smoothstep(w,w*.35,abs(d));}
      vec2 zh(vec3 p){float ax=abs(p.x),m=0.,b=0.;
        if(ax>.42){float s=ax*.55-p.y*.84;float c=fract((s+abs(p.z)*.85)*17.)-.5;m=zl(c,.085)*step(.42,fract((s+abs(p.z)*.85)*4.25));b=4.;}
        else if(p.y<.62){float q=abs(ax-.126);m=p.y<.46?max(zl(fract((p.y-q*.95)*15.)-.5,.07)*step(q,.046)*step(.40,fract((p.y-q*.95)*3.75)),zl(q-.050,.0022)):0.;b=4.;}
        else if(p.y<1.052){float a=atan(p.x,p.z),h=p.y*13.;vec2 g=vec2(fract(abs(abs(a)-1.5708)*4.6)-.5,fract(h)-.5);m=zl(abs(g.x)+abs(g.y)-.30,.060)*step(ax,.3);b=4.;}
        else if(p.y<1.262){float a=atan(p.x,p.z),r=(p.y+.026*smoothstep(.13,0.,ax)*smoothstep(-.02,.06,p.z)-1.070)/.046,f=fract(r)-.56;vec2 g=vec2(fract(a*7.)-.5,f);m=max(zl(abs(g.x)*1.15+abs(g.y)-.26,.075),zl(abs(g.x)*1.15+abs(g.y)-.09,.06))*step(.0,.42-abs(f));b=2.;}
        else if(ax>.205&&p.y>1.36){vec2 r=vec2(ax-.205,p.y-1.475);float R=length(vec3(r,p.z*.9)),a=atan(p.z,r.y+.03);m=max(zl(R-.088,.0020),zl(fract(a*3.8)-.5,.06)*step(.040,R)*step(R,.084));b=3.;}
        else{vec2 r=vec2(ax-.104,p.y-1.362);float R=length(r),a=atan(r.x,r.y),t=a*7.,A=.0072*sin(t),u=R-.0455,s1=u-A,s2=u+A,o=step(0.,cos(t));float l1=zl(abs(s1)-.0032,.0016)*(1.-(1.-o)*step(abs(s2),.0036)),l2=zl(abs(s2)-.0032,.0016)*(1.-o*step(abs(s1),.0036));
          float sp=abs(fract((a+R*70.)*.47746)-.5)*2.0944*R/sqrt(1.+R*R*4900.),tr=zl(sp,.0030)*step(R,.0285)*step(.0045,R);m=p.z>0.?max(max(max(l1,l2),tr),max(zl(R-.0325,.0017),zl(R-.0585,.0019))):0.;b=1.;
          if(p.z<=0.){float t2=p.y*62.,A2=.012*sin(t2),q=min(abs(ax-.020-A2),abs(ax-.020+A2));m=zl(q-.0035,.0018)*step(p.y,1.50);b=2.;}}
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
        if(id>2.5&&id<3.5&&vU.x>.01){gHr=1.;float sd=floor(vU.y*.5),tt=vU.y-sd*2.,cu=vU.x*14.+.45*sin(tt*9.+sd),li=floor(cu),f=fract(cu)-.5,h1=h21(vec2(li,sd)),h2=h21(vec2(li+7.,sd+3.));float cw=max(fwidth(cu),.001);{float ik=smoothstep(.45,1.1,cw);h1=mix(h1,.55,ik);h2=mix(h2,.5,ik);}/* uzakta tel pikselden ince: tel başına rastgele boy ve ton benek yapar, ortalamaya çekilir */float wd=mix(.52,.10,smoothstep(.25,1.,tt/(.62+.38*h1)));float cv=smoothstep(wd+cw*.5,wd-cw*.5,abs(f));if(cw<1.1&&cv<.5||tt>.62+.38*h1+.02)discard;alb*=(.46+.52*h2)*mix(.72,1.12,smoothstep(0.,.9,tt))*(1.-.35*smoothstep(.2,.5,abs(f))*step(cw,.6));dn=vec3(0.);gHs=(h2-.5)*.16;gN=vec3(0.);Rg=.42;}
        else if(id>.5&&id<4.5||id>5.5&&id<8.5){vec4 ax=texture2D(tA,ux)-.5,ay=texture2D(tA,uy)-.5,az=texture2D(tA,uz)-.5;bool cl=id<1.5||id>6.5&&id<7.5;vec2 px=cl?ax.xy:ax.zw,py=cl?ay.xy:ay.zw,pz=cl?az.xy:az.zw;dn=vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z;dn*=cl?1.5:.9;}
        else if(id>10.5&&id<13.5){bool ml=id<11.5,lt=id<12.5;vec2 px,py,pz;vec4 cv=vec4(1.);if(lt)cv=TRI(tC);if(ml){px=texture2D(tC,ux).xy-.5;py=texture2D(tC,uy).xy-.5;pz=texture2D(tC,uz).xy-.5;}else{vec4 ax=texture2D(tD,ux)-.5,ay=texture2D(tD,uy)-.5,az=texture2D(tD,uz)-.5;px=lt?ax.xy:ax.zw;py=lt?ay.xy:ay.zw;pz=lt?az.xy:az.zw;}dn=(vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z)*(ml?2.2:lt?1.5:.85);
          if(ml){alb*=.25+1.05*cv.b;gAO*=.35+.65*cv.b;Rg=clamp(Rg+(1.-cv.b)*.3,.12,1.);}else if(lt){alb*=.55+.75*cv.a;gAO*=.7+.3*cv.a;Rg=clamp(Rg+.18-.30*cv.a+(dB.b-.5)*.2,.25,1.);}
          else{float gr=smoothstep(.45,.80,dB.b+(1.-vC.a)*.45);float ed=smoothstep(.86,.99,vC.a)*smoothstep(.35,.62,dB.a);alb*=.80+.38*dB.b;alb=mix(alb,alb*vec3(.42,.34,.27),gr*.62);alb=mix(alb,min(alb*1.7+.05,vec3(.95)),ed*.5);Rg=clamp(Rg+gr*.34+(dB.a-.5)*.16-ed*.10,.10,.95);}}
        else if(id>14.5){float ns=vn(vec2(vU.x*11.,vU.y*2.))*.6+vn(vec2(vU.x*31.,vU.y*6.))*.4;if(uTat>0.){float ex=min(vU.x,1.-vU.x);if(vU.y+(ns-.5)*.16*uTat>.965||ex<(ns-.42)*.05*uTat)discard;}
          vec4 az=texture2D(tA,uz)-.5;dn=vec3(az.xy*1.7,0.);if(!gl_FrontFacing)alb=uLin;float ed=min(min(vU.x,1.-vU.x)*1.5,(1.-vU.y)*2.2);float tr=smoothstep(.125,.118,ed)*smoothstep(.060,.067,ed),ln=smoothstep(.010,.004,abs(ed-.15))+smoothstep(.010,.004,abs(ed-.045));float kn=vU.y>1.-.13?vU.x*34.:vU.y*46.;vec2 kq=vec2(fract(kn)-.5,(ed-.0925)*15.);float kt=smoothstep(.16,.06,abs(abs(kq.x)+abs(kq.y)-.36))*tr;float em_=clamp(ln+kt,0.,1.);alb=mix(alb,vC.rgb*vC.rgb*.0+vec3(.50,.36,.16),em_*.85);Mt=max(Mt,em_*.8);Rg=mix(Rg*(.85+.3*dB.b),.38,em_);gE+=uPat*kt*uPatE*(.45+.55*sin(uTime*1.7+kn*.4));alb*=.72+.5*dB.b;}
        else if(id>13.5){dn=vec3(0.);/* fabrika sacı: levha derzleri, köşe perçinleri, akıntı kiri */vec2 zq=bw.x>bw.y&&bw.x>bw.z?vR.zy:bw.y>bw.z?vR.xz:vR.xy,zp=zq*vec2(.5,.8),zf=fract(zp)-.5,ze=abs(zf);float zw=max(fwidth(zp.x),fwidth(zp.y)),zs=1.-smoothstep(.08,.3,zw),zd=smoothstep(.465,.49,max(ze.x,ze.y))*zs,zr=smoothstep(.055,.03,length(ze-.40))*zs,zk=smoothstep(.42,.85,dB.b)*smoothstep(.5,-.4,zf.y)*(bw.y>.5?0.:1.);alb*=(1.-.55*zd)*(.80+.34*h21(floor(zp)+5.))*(1.-.4*zk);alb=mix(alb,alb*1.6+.025,zr*.7);Rg=clamp(Rg+zd*.3+zk*.3-zr*.2,.08,1.);gAO*=1.-.4*zd;}
        else{vec2 px=texture2D(tB,ux).xy-.5,py=texture2D(tB,uy).xy-.5,pz=texture2D(tB,uz).xy-.5;dn=(vec3(0.,px.y,px.x)*bw.x+vec3(py.x,0.,py.y)*bw.y+vec3(pz.xy,0.)*bw.z)*(id<.5?.13:id>9.5?.1:1.9);if(id<.5){gSk=1.;alb*=.93+.14*dB.b;Rg=clamp(Rg+(dB.b-.5)*.22,.2,.9);}}
        float nz=dB.b;if(id>.5&&id<1.5){alb*=.7+nz*.6;Rg=clamp(Rg+nz*.2-.1,.3,1.);}else if(id>1.5&&id<2.5){Rg=clamp(Rg+(nz-.5)*.45+(dB.a-.5)*.12,.1,.95);alb*=.72+.5*nz;float pat=smoothstep(.56,.75,nz)*(1.-gAO*.5);alb=mix(alb,alb*vec3(.35,.62,.55),pat*.55);Rg+=pat*.2;}
        else if(id>3.5&&id<4.5){float gr=smoothstep(.5,.78,nz+(1.-gAO)*.28);alb*=1.-.55*gr;Rg=clamp(Rg+gr*.35+(dB.a-.5)*.12,.12,1.);float wr=smoothstep(.93,1.,vC.a)*smoothstep(.50,.66,dB.a+(nz-.5)*.6);alb=mix(alb,vec3(.42,.41,.40),wr*.7);Mt=mix(Mt,1.,wr*.8);Rg=mix(Rg,.38,wr);}else if(id>4.5&&id<5.5||id>8.5&&id<9.5){vec3 kg=normalize(vTX*vRN.x+vTY*vRN.y+vTZ*vRN.z);float up=dot(kg,viewMatrix[1].xyz);
          #define KDN(t,s) {vec2 qx=texture2D(tB,t.zy*(s)).xy-.5,qy=texture2D(tB,t.xz*(s)).xy-.5,qz=texture2D(tB,t.xy*(s)).xy-.5;kd=vec3(0.,qx.y,qx.x)*bw.x+vec3(qy.x,0.,qy.y)*bw.y+vec3(qz.xy,0.)*bw.z;}
          #define KTR(s) (texture2D(tB,vWP.zy*(s))*bw.x+texture2D(tB,vWP.xz*(s))*bw.y+texture2D(tB,vWP.xy*(s))*bw.z)
          vec3 kd;if(uKy.w>1.){ // uzak dağ: eğik katmanlar, oluklar, yamaç molozu, etekte orman, dorukta kar ve hava perspektifi
            {vec3 gf=normalize(cross(dFdx(vWP),dFdy(vWP)));bw=pow(abs(gf)*.75+abs(normalize(vRN))*.25,vec3(4.));bw/=bw.x+bw.y+bw.z;up=mix(up,abs(gf.y),.45);} // dik yüzde doku tepeden sürünmesin
            vec4 m1=KTR(.0047),m2=KTR(.019),m3=KTR(.077);float h=vWP.y/uKy.w,kt=vWP.y*.050+(vWP.x+vWP.z*.6)*.012+(m1.b-.5)*5.;float s1=vn(vec2(kt*1.3,1.)),s2=vn(vec2(kt*5.7,m1.a*3.)),ol=abs(m2.b*.6+m3.b*.4-.5)*2.;
            alb*=(.55+.75*m2.b)*(.62+.72*m1.b)*mix(.72,1.26,s1*.55+s2*.45)*(.72+.5*m3.b);alb=mix(alb,alb*vec3(1.25,.98,.74),smoothstep(.45,.70,m1.a)*.6);alb*=.62+.38*smoothstep(.02,.22,ol);gAO*=.70+.30*smoothstep(.0,.25,ol);
            dn=vec3(0.);KDN(vWP,.0047)dn+=kd*2.3;KDN(vWP,.019)dn+=kd*2.6;KDN(vWP,.077)dn+=kd*1.7;dn.y+=(s2-.5)*.35;Rg=.93;
            float ml=smoothstep(.70,.86,up+(m2.b-.5)*.25)*smoothstep(.8,.1,h);alb=mix(alb,vC.rgb*vC.rgb*1.15*(.7+.6*m3.b),ml*.6);
            if(uKy.x>0.){float orm=smoothstep(.42,.66,up*.85+(m2.b-.5)*.5+(m1.a-.5)*.45-max(h-.16,0.)*1.5)*uKy.x,ag=vn(vWP.xz*.55)*.6+vn(vWP.xz*1.7)*.4;alb=mix(alb,mix(vec3(.012,.022,.010),vec3(.050,.078,.026),ag)*(.6+.8*m2.a),orm);dn=mix(dn,vec3(vn(vWP.xz*.8)-.5,0.,vn(vWP.xz*.8+9.)-.5)*1.7,orm*.8);gAO*=mix(1.,.55+.6*ag,orm);}
            float kr=smoothstep(.40,.56,up*.72+(m2.b-.5)*.62+(m3.b-.5)*.30+(m1.b-.5)*.35+(h-uKy.y)*.85);kr*=step(.001,2.-uKy.y);alb=mix(alb,uKyC*(.86+.18*m3.b),kr);dn*=1.-.62*kr;gAO=mix(gAO,1.,kr*.6);
            float d=length(vWP-cameraPosition),hz=(1.-exp(-d*uHv.w))*mix(1.,.55,clamp(h,0.,1.));alb*=1.-hz;gAO*=1.-.8*hz;gE+=uHv.rgb*hz;}
          else{ // yakın kaya: katman, kılcal çatlak, demir lekesi, liken; üst yüzde yosun ya da kar/toz
            float ky=vR.y*1.7+vR.x*.33+vR.z*.12+(mD.b-.5)*3.6,st=vn(vec2(ky*1.5,vR.x*.13+vR.z*.11)),st2=vn(vec2(ky*7.1,3.+vR.z*.2)),yr=smoothstep(.030,.0,abs(nz-.5))*smoothstep(.40,.62,mD.b),ta=smoothstep(.09,.02,abs(fract(ky*.62)-.5))*smoothstep(.35,.6,st2);
            alb*=(.46+.90*nz)*(.72+.55*mD.b)*mix(.70,1.24,st*.6+st2*.4)*(.86+.28*dB.a);alb=mix(alb,alb*vec3(1.30,.98,.70),smoothstep(.47,.74,mD.a)*.6);alb=mix(alb,alb*vec3(.82,.94,1.10),smoothstep(.50,.30,mD.a)*.5);alb*=1.-.55*max(yr,ta);gAO*=1.-.40*max(yr,ta);alb*=mix(.62,1.,smoothstep(.35,.85,vC.a));alb*=1.+.35*smoothstep(.90,1.,vC.a)*smoothstep(.45,.7,dB.a);
            KDN(vR,ds*.13)dn+=kd*2.1;KDN(vR,ds*3.7)dn+=kd*.8;dn.y+=(st2-.5)*.34;Rg=clamp(.95-.3*dB.a-uWet*.5,.2,1.);
            float lk=smoothstep(.60,.68,dB.a*.6+nz*.4)*smoothstep(.40,.60,mD.a+up*.12);alb=mix(alb,mix(vec3(.30,.32,.24),vec3(.42,.36,.16),step(.5,mD.b)),lk*.42*min(1.,uKy.x+.25));
            if(uKy.x>0.){float ys=smoothstep(.40,.60,up*.60+(nz-.5)*.55+(1.-vC.a)*.35+(mD.b-.5)*.5+uKy.x*.22);alb=mix(alb,mix(vec3(.026,.044,.010),vec3(.110,.140,.030),dB.a*.7+nz*.35),ys*.94);dn=mix(dn,kd*2.6,ys*.8);Rg=mix(Rg,.96,ys);gAO=mix(gAO,gAO*(.6+.6*dB.a),ys);}
            if(uKy.y>0.){float kr=smoothstep(.40,.54,up*.70+(nz-.5)*.40+(mD.b-.5)*.40-.10+uKy.y*.12);alb=mix(alb,uKyC*(.86+.20*nz),kr*min(1.,uKy.y));dn*=1.-.6*kr;Rg=mix(Rg,.85,kr);}}}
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
          vec3 mq=vR*.55;float w0=vn3(mq*.52+3.),w1=vn3(mq*1.25+w0*2.3),w2=vn3(mq*3.3+w1*2.7),w3=vn3(mq*10.5+w2*2.2);float vA=smoothstep(.026,0.,abs(w1*.72+w2*.28-.50))*smoothstep(.36,.62,w0),vB=smoothstep(.020,0.,abs(w2*.66+w3*.34-.52))*smoothstep(.44,.68,w1);vec3 mm=mix(vec3(.640,.627,.598),vec3(.490,.502,.528),smoothstep(.42,.74,w0*.55+w2*.45)*.55);mm=mix(mm,vec3(.22,.235,.275),vA*.52+vB*.26);mm=mix(mm,vec3(.66,.47,.22),vA*vA*.30);mm*=(.965+.06*w3)*mix(.66,1.,smoothstep(.15,.80,vC.a));
          float go=0.;if(vU.x>.01){vec2 a2=abs(fract(vU)-.5);float d2=a2.x+a2.y,wf=max(fwidth(vU.x)+fwidth(vU.y),1e-4);go=smoothstep(.030+wf,.018,abs(d2-.42));go=max(go,smoothstep(.024+wf,.012,abs(d2-.24)));go=max(go,smoothstep(.095+wf,.07,d2));go*=min(1.,.16/wf);}
          #if MERMER==3
          float yA=atan(vR.y,vR.x)*7.,yW=max(fwidth(yA),1e-4),yR=length(vR.xy);go=max(go,smoothstep(.13+yW,.10,abs(fract(yA)-.5)));go=max(go,step(17.2,yR));go=max(go,1.-step(15.7,yR));
          #endif
          #if MERMER==1
          float bw2=max(fwidth(vR.y),1e-4);float bh=abs(fract(vR.y*.30+.12)-.5);go=max(go,smoothstep(.055+bw2*.3,.045,bh)*(1.-smoothstep(.018,.010,abs(bh-.028))*.9));
          #endif
          alb=mix(mm,vec3(.86,.56,.17)*(.80+.34*nz),go);Mt=go;Rg=clamp(mix(.20+.20*w3+.16*(1.-smoothstep(.3,.9,vC.a)),.20+.18*(1.-nz),go),.08,.9);dn*=mix(.09,.26,go);gE=alb*go*.05;gAO=mix(gAO,1.,.35);}
        #endif
        if(id>5.5&&id<6.5){float ci;float c=cel(vR*5.2,ci);float w=fwidth(c);float l=smoothstep(.055+w,.012,c);gE+=uPat*l*uPatE*(.35+.65*smoothstep(.35,.7,vn3(vR*1.6+vec3(0.,-uTime*.35,0.))));alb*=.6+ci*.9;Rg=clamp(Rg+ci*.18,.05,.8);dn+=(vec3(ci,fract(ci*7.3),fract(ci*17.1))-.5)*.5;}
        if(uZr.x>.5&&id<.5&&vR.y<1.72&&vR.y>1.54&&vR.z>-.01){float ax=abs(vR.x),tp=1.655+.016*smoothstep(.026,.044,ax)+.034*smoothstep(.044,.066,ax)+.020*smoothstep(.066,.078,ax)-.010*(1.-smoothstep(.022,.030,ax)),sk=smoothstep(tp+.010,tp-.008,vR.y+(nz-.5)*.012+(dB.a-.5)*.006),yl=1.6722-9.*ax*ax;sk=max(sk,.8*smoothstep(yl-.003,yl+.002,vR.y)*smoothstep(1.686-5.*ax*ax,1.681-5.*ax*ax,vR.y)*smoothstep(.038,.032,ax)*smoothstep(.001,.004,ax));alb=mix(alb,vec3(.20,.108,.040)*(.55+.9*nz),sk*.72);Rg=mix(Rg,.75,sk);} // sakalın ve bıyığın dibi (tools/thor.mjs skUst ile aynı yanak çizgisi): tellerin arasından çıplak deri görünmez
        if(uZr.x>.5&&id>12.5&&id<13.5){float fz=1.-smoothstep(.0012,.0052,fwidth(vR.y)+fwidth(vR.x)*.6);vec2 z0=zh(vR);
          vec2 sq=vR.xy*mat2(.83,.56,-.56,.83),sr=vR.zy*mat2(.94,-.34,.34,.94);float cz=0.;if(fz>.01)cz=smoothstep(.80,.93,vn(vec2(sq.x*520.,sq.y*17.)))*.7+smoothstep(.83,.94,vn(vec2(sr.x*610.+7.,sr.y*21.)))*.6;cz*=fz*smoothstep(.35,.7,nz+.2);alb=mix(alb,min(alb*1.55+.04,vec3(.92)),cz*.5);Rg=clamp(Rg+.10*(nz-.5)-cz*.06,.10,.95);
          if(z0.x>.001||fz>.05){const float e=.0013;vec3 gz=vec3(0.);if(fz>.01)gz=vec3(zh(vR+vec3(e,0.,0.)).x,zh(vR+vec3(0.,e,0.)).x,zh(vR+vec3(0.,0.,e)).x)-z0.x;/* uzakta kabartma görünmez: üç ek örnek atlanır */float al=smoothstep(z0.y-1.,z0.y-.35,uZr.y)*step(.5,uZr.y);dn+=gz*(1.05-.35*al)*fz;float k=z0.x*mix(.55,1.,fz);
            alb*=1.-.62*k*(1.-al);Rg=clamp(Rg+.22*k*(1.-al),.1,.95);gAO*=1.-.35*k*(1.-al);alb=mix(alb,vec3(.88,.56,.17)*(.8+.4*nz),k*al*.92);Rg=mix(Rg,.27,k*al*.9);gE+=uChC*k*al*smoothstep(4.4,5.,uZr.y)*(.16+.10*sin(uTime*2.1+vR.y*22.));}}
        if(uZr.z>.01){float yk=vM.w>.97?smoothstep(.35,1.,vU.y)*.9:.30*smoothstep(1.35,.15,vR.y);float km=smoothstep(.98-.62*uZr.z,1.30-.45*uZr.z,nz*.62+dB.a*.30+(1.-vC.a)*.45+yk)*min(1.,uZr.z*1.3)*(id<.5?.55:gHr>.5?.35:1.);alb=mix(alb,vec3(.050,.040,.032)+alb*.14,km*.82);Rg=mix(Rg,.88,km*.75);Mt*=1.-.65*km;}
        if(uHeat>.001){float ci;float c=cel(vR*1.7+nz*.35,ci);float th=smoothstep(uHeat*1.05,uHeat*1.05-.12,ci+.12*nz);float l=smoothstep(.13,.02,c)*th;gE+=uHtC*l*(.55+.45*sin(uTime*5.+ci*30.));alb*=1.-.72*th;Rg=mix(Rg,.85,th*.7);gAO*=1.-.25*th;}
        if(uArm.x>.001){float am=smoothstep(uArm.y,uArm.z,abs(vR.x))*uArm.x;if(am>.001){vec3 q=vR*11.;float ci;float c=cel(q+(nz-.5)*1.3+vec3(0.,-uTime*.05,0.),ci);float w1=vn3(vR*7.+vec3(uTime*.5,0.,-uTime*.35)),w2=vn3(vR*19.-uTime*.7);float cr=smoothstep(.20+.12*w1,.02,c),pl=smoothstep(.42,.86,w1*.7+w2*.45);float he=(cr*1.5+pl*.85)*(.65+.55*w2)*am;gE+=uArC*he*1.5+vec3(3.6,2.5,1.1)*cr*cr*w1*am;alb*=1.-.8*am*(1.-cr*.5);Rg=mix(Rg,.7,am*.6);}}
        if(uVn.x>.001&&gHr<.5&&(id<.5||abs(vR.x)>.40)){float dmx=abs(vR.x),dmz=id<.5?1.:clamp(.22+1.6*(1.-gAO),0.,1.)*(dmx>.60?1.:.8),dmd=dmx+max(vR.y-1.40,0.)*1.5+max(1.25-vR.y,0.)*.5,dmf=smoothstep(uVn.y,uVn.y-.14,dmd)*(1.-.62*smoothstep(1.52,1.62,vR.y))*dmz;if(dmf>.001){vec2 dma=vec2(.752,-.659),dmb=vec2(dmx-.205,vR.y-1.475);vec3 dmq=dmx>.19?vec3(dot(dmb,dma)*4.5,(dmb.x*dma.y-dmb.y*dma.x)*17.,vR.z*17.):vec3(vR.x*17.,vR.y*5.5,vR.z*17.);float dm0=vn3(dmq*.6+3.7),dm1=vn3(dmq+dm0*1.6),dm2=vn3(dmq*2.3+dm1*1.3+9.),dmw=fwidth(dm1)+.012;float dl1=smoothstep(.06+dmw,0.,abs(dm1-.5)),dl2=smoothstep(.035+dmw*2.,0.,abs(dm2-.5))*.55*smoothstep(.35,.6,dm0);float dmp=dmd*9.-uTime*uVn.z*2.6,dmk=.55+.45*sin(dmp)+1.6*pow(.5+.5*sin(dmp*.37+1.),12.);float dmv=(max(dl1,dl2)*dmk+smoothstep(.16,0.,abs(dm1-.5))*.22)*dmf*uVn.x;gE+=vec3(3.4,1.9,.55)*dmv+vec3(3.0,2.8,2.2)*dl1*dl1*dmk*dmf*uVn.x*.8;alb*=(1.-.5*min(dmv,1.))*(1.-.2*dmf*min(uVn.x,1.));}} // Odin Force damarları (deride; kolluk ve eldivende dikişlerden sızan iz olarak): x güç, y kalpten uçlara cephe, z akış hızı; ışık göğüsten ellere akar
        if(uCharge>.001){vec2 f1=vec2(uTime*.37,-uTime*.61);vec4 ex=texture2D(tW,vR.zy*.62+f1),ey=texture2D(tW,vR.xz*.62-f1),ez=texture2D(tW,vR.xy*.62+f1.yx);vec4 e4=ex*bw.x+ey*bw.y+ez*bw.z;float n=vn3(vR*2.4+vec3(0.,-uTime*2.6,uTime*1.7));float ga=smoothstep(.62-.34*min(uCharge,1.),.80,n+.25*e4.b);float l=e4.g*1.25+e4.r*.7;float q=ga*(.75+.25*sin(uTime*57.+n*30.));gE+=(uChC*(l*2.1+e4.a*.35)+vec3(uChC.b)*l*l*1.1)*q*uCharge;}
        if(uDis>.001){float n=vn3(vR*3.)*.6+vn3(vR*9.)*.4;if(n<uDis*1.05)discard;gE+=uDisC*smoothstep(.09,0.,n-uDis*1.05);}
        if(uWet>0.){Rg=mix(Rg,Rg*.5,uWet);alb*=1.-.3*uWet;}
        diffuseColor.rgb=alb;gN=dn*uNK;`)
      .replace('#include <lights_physical_pars_fragment>', LIT)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(Rg,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=Mt;')
      .replace('#include <normal_fragment_maps>', `vec3 dv=vTX*gN.x+vTY*gN.y+vTZ*gN.z;if(vM.w>.97){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(vU),ay=dFdy(vU);float sg=sign(ax.x*ay.y-ay.x*ax.y);dv=(normalize(px*ay.y-py*ax.y+1e-7)*gN.x+normalize(py*ax.x-px*ay.x+1e-7)*gN.y)*sg;}if(gHr>.5){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ax=dFdx(vU),ay=dFdy(vU);vec3 t=py*ax.x-px*ay.x;float sg=sign(ax.x*ay.y-ay.x*ax.y);gT=normalize(t*sg+vec3(1e-7));}normal=normalize(normal+dv*(gl_FrontFacing?1.:-1.));{vec3 vd=normalize(vViewPosition);float hr=step(2.5,id)*step(id,3.5),lo=mix(.04,.42,hr),nv=dot(normal,vd);if(nv<lo)normal=normalize(normal+vd*(lo-nv)*1.25);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;{vec3 nx=dFdx(normal),ny=dFdy(normal);float ra=roughnessFactor*roughnessFactor;roughnessFactor=sqrt(sqrt(ra*ra+min(.5*(dot(nx,nx)+dot(ny,ny)),.16)));}') /* ince kabartmada parlama kırpışmasın: yüzey eğriliği kadar pürüz eklenir */
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(gAO*gAO,1.,.12);reflectedLight.directSpecular*=mix(gAO,1.,.35);reflectedLight.directDiffuse*=mix(gAO,1.,.55);
        float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.);if(gHr>.5)fr*=.3;totalEmissiveRadiance+=(max(uRimC,vec3(.13,.17,.22)*step(.12,uFill.g))+uChC*uCharge*.22)*fr*gAO+diffuseColor.rgb*uFill*(gSk>.5?vec3(.66,.50,.40):vec3(1.))*(.3+.7*saturate(dot(normal,geometryViewDir)))*(.4+.6*gAO);`)
      .replace('#include <opaque_fragment>', `{float ha=uHit.a*(.35+.65*fr);if(uHp.w>.01){vec3 hd=vWP-uHp.xyz;float q=dot(hd,hd)/(uHp.w*uHp.w);ha=uHit.a*(.10*fr+.95*exp(-q*3.2)+.30*smoothstep(.22,.0,abs(sqrt(q)-1.15*(1.-uHit.a)-.12))*exp(-q*.8));}outgoingLight=mix(outgoingLight,uHit.rgb*2.4,min(ha,1.));}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => o.yuz ? 'uberY' : 'uber'; return m;
}
// ================= zemin
// yeni mekânlar kendi zemin dokusunu buraya yazar (setler.js): tür adı -> GLSL `vec4 F(vec2 u)` = (yükseklik, ıslak film, ton, ışıma)
export const ZEMIN_EK = {};
export function groundTextures(eng, kind) {
  const on = eng.zemin ||= {}; if (on[kind]) return on[kind]; // aynı türden zeminler dokuyu paylaşır
  const H = { // yükseklik + bölge fonksiyonları: x=yükseklik y=parlak film(ıslak) z=ton w=ışıma
    tuz: `vec4 F(vec2 u){vec3 w=tw(u,7.);vec3 w2=tw(u+.21,19.);float n=tf(u,8.,6),r=smoothstep(.055,.0,w.y+(n-.5)*.05),r2=smoothstep(.07,0.,w2.y+(n-.5)*.05)*.4*(1.-r);float h=r*(.55+.6*tf(u,30.,4))+r2*.4+n*.12;float wet=smoothstep(.52,.12,h+n*.22);return vec4(h*.018,wet,.55+.4*r+.22*(n-.5),0.);}`,
    tas: `vec4 F(vec2 u){vec2 p=u*8.;float ro=floor(p.y);p.x+=mod(ro,2.)*.5;vec2 c=vec2(mod(floor(p.x),8.),mod(ro,8.)),f=abs(fract(p)-.5);float n=tf(u,8.,6),e=max(f.x,f.y)+(n-.5)*.10+.06*h21(c);float g=smoothstep(.43,.50,e);float br=step(.80,h21(c+3.));vec3 w=tw(u,24.);float h=(1.-g)*(.8+.35*h21(c+1.))-br*(.5+w.z*.5)+n*.32;h-=smoothstep(.05,0.,w.y)*br*.3;float wet=smoothstep(.62,.18,h+n*.35)*smoothstep(.42,.62,tf(u+.4,3.,4));return vec4(h*.045,wet,.36+.35*h21(c+5.)*(1.-g)+.25*(n-.5)-.12*g,0.);}`,
    cam: `vec4 F(vec2 u){vec3 w=tw(u,6.);vec3 w2=tw(u+.4,16.);float n=tf(u,8.,6),cr=smoothstep(.075,.0,w.y+(n-.5)*.09)*smoothstep(.35,.62,tf(u+.13,4.,4));float h=.55+w.z*.35+w2.z*.12*step(.03,w2.y)+n*.18-cr*.95;return vec4(h*.05,smoothstep(.2,.7,w.z)*(1.-cr),.10+.10*w.z+.1*(n-.5),smoothstep(.35,1.,cr));}`,
    han: `vec4 F(vec2 u){vec3 w=tw(u,10.);float n=tf(u,8.,6);float h=.5+w.z*.10-smoothstep(.03,0.,w.y)*.3+n*.05;return vec4(h*.03,.92-.5*smoothstep(.55,.75,n),.07+.03*w.z,smoothstep(.018,0.,w.y)*.35);}`
  }[kind] || ZEMIN_EK[kind];
  const a = bakePass(eng, H + `void main(){float e=1./2048.;vec4 f=F(vUv);float b=F(vUv+vec2(e*1.5,0.)).x,c=F(vUv+vec2(0.,e*1.5)).x;vec3 n=normalize(vec3((f.x-b)*16.,(f.x-c)*16.,e*1.5*16.));gl_FragColor=vec4(n.xy*.5+.5,f.x*${kind==='tuz'?'36.':'12.'},f.y);}`, 2048);
  const b = bakePass(eng, H + `void main(){vec4 f=F(vUv);gl_FragColor=vec4(f.z,f.w,tf(vUv+.7,12.,5),1.);}`, 1024);
  return on[kind] = [a, b];
}
export function groundMat(eng, o) {
  const [g0, g1] = groundTextures(eng, o.kind), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: o.env ?? .8 }), V3 = a => ({ value: new T.Vector3(...a) });
  const u = m.userData.u = { tG0: { value: g0 }, tG1: { value: g1 }, tB: { value: tex.detB }, tRefl: eng.shared.tRefl, uReflOn: eng.shared.uReflOn, uRes: eng.shared.uRes, uTime: eng.shared.uTime, uA: V3(o.a), uB: V3(o.b), uEmC: V3(o.em || [0, 0, 0]), uWet: { value: o.wet ?? 1 }, uTile: { value: o.tile ?? 16 }, uRain: { value: 0 }, uR: { value: o.edge ?? 1e4 }, uStar: { value: o.kind === 'han' ? 1 : 0 }, uDec: { value: [...Array(16)].map(() => new T.Vector4(0, 0, 0, 99)) }, uDecT: { value: Array(16).fill(0) }, uDecK: { value: 1 }, uVein: { value: new T.Vector4(0, 0, 0, 0) }, tW: { value: tex.web }, uTh: eng.shared.uTh, uPulse: { value: 0 }, uYas: { value: o.yas ? 1 : 0 }, uYA: V3(o.yA || [0, 0, 0]), uYB: V3(o.yB || [0, 0, 0]), uYY: V3(o.yY || [0, 0, 0]), uYK: V3(o.yK || [.30, .24, .10]), uZm: { value: new T.Vector4(...(o.zm || [0, 0, 0, 1])) }, uZc: V3(o.zc || [.2, .2, .2]), uSunD: eng.shared.uSunD, uKarK: { value: o.karK || 0 }, ...(o.yas || { uYC: { value: [0, 0, 0].map(() => new T.Vector4()) }, uYP: { value: Array.from({ length: 10 }, () => new T.Vector4()) }, uYM: { value: new T.Vector4() } }) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <fog_vertex>', 'vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vWP;uniform sampler2D tG0,tG1,tB,tRefl,tW;uniform vec3 uA,uB,uEmC,uTh;uniform vec2 uRes;uniform float uWet,uTile,uRain,uTime,uReflOn,uR,uStar,uPulse,uDecK,uDecT[16];uniform vec4 uDec[16],uVein;uniform vec3 uYA,uYB,uYY;uniform float uYas,uKarK;uniform vec3 uYK,uSunD,uZc;uniform vec4 uZm;${YAS}${NOISE}
      float cakil(vec2 p,out vec2 n,out float id){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 m=vec2(0.);id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+h22(i+g)*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;m=r;id=h21(i+g+3.);}else if(d<b)b=d;}float e=sqrt(b)-sqrt(a);n=-m*smoothstep(.0,.5,sqrt(a));return smoothstep(.04,.20,e);}
      vec3 gE;float gW,gAO;vec2 gNx;vec2 dq2(float a){return vec2(cos(a),sin(a));}
      float rip(vec2 p,float t,out vec2 g){vec2 i=floor(p),f=fract(p);float s=0.;g=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 h=h22(i+o);float a=fract(t*1.3+h.x*7.);vec2 r=o+h-f;float l=length(r),w=sin((l-a*.9)*34.)*smoothstep(.22,0.,abs(l-a*.9))*(1.-a);g+=r/max(l,.01)*w;s+=w;}return s;}
\n` + s.fragmentShader
      .replace('#include <color_fragment>', `vec2 W=vWP.xz,q=W/uTile;float dist=length(vViewPosition);vec4 a0=texture2D(tG0,q),a1=texture2D(tG1,q);vec2 q2=mat2(.8,.6,-.6,.8)*W/(uTile*2.37)+.31;vec4 b0=texture2D(tG0,q2);float mc=texture2D(tB,W*.0031).b,mc2=texture2D(tB,W*.017+.4).b;
        float bl=smoothstep(.42,.62,mc2)*.6*uZm.w;vec2 nx=mix(a0.xy,b0.xy,bl)*2.-1.;float wet=mix(a0.w,b0.w,bl)*uWet;float pud=smoothstep(.40,.60,mc+(.35-a0.z)*.3);wet=smoothstep(.22,.62,clamp(wet*mix(.42,1.3,pud),0.,1.));
        vec4 fd=texture2D(tB,W*.62),fe=texture2D(tB,W*2.3+.17);float nr=smoothstep(26.,5.,dist);nx+=((fd.xy-.5)*.85+(fe.xy-.5)*.75*nr)*(1.-wet*.85);vec3 alb=(.72+.38*fd.b+.22*(fe.b-.5)*nr)*mix(uA,uB,clamp(a1.r+(a1.b-.5)*.35+(mc2-.5)*.4,0.,1.));gE=uEmC*a1.g*(.6+.4*sin(uTime*.8+mc*30.))*(1.+uPulse*2.);gAO=mix(.55,1.,clamp(a0.z*1.3,0.,1.));float Rg=mix(.86,.055,wet)+(a1.b-.5)*.10;alb*=mix(1.,.42,wet);
        // haritaya göre ince ayrıntı. uZm: x derz çakılı/toprağı, y yosun, z yüzeye savrulan toz-kül-tuz (rengi uZc), w ikinci doku katmanı
        if(uZm.x+uZm.y+uZm.z>0.){vec4 z1=texture2D(tB,W*.37+.13),z2=texture2D(tB,W*1.55+.41),z3=texture2D(tB,W*4.7+.7);float der=1.-smoothstep(.10,.62,a0.z),yz=1.-der;
          alb*=mix(1.,.70+.62*(z2.b*.55+z3.b*.45),.4+.6*nr);nx+=(z3.xy-.5)*.85*nr*(1.-wet*.7);
          float ct=smoothstep(.020,.0,abs(z1.b*.62+z2.b*.38-.5))*smoothstep(.46,.60,mc)*yz*smoothstep(40.,10.,dist);alb*=1.-.62*ct;gAO*=1.-.45*ct;nx+=(z2.xy-.5)*ct*1.6;
          float tz=smoothstep(.40,.66,mc2*.52+z1.b*.30+z2.b*.18+der*.10)*uZm.z;alb=mix(alb,uZc*(.72+.36*z2.b+.20*z3.b),tz*.85);nx=mix(nx,(z1.xy-.5)*.7+(z3.xy-.5)*.4*nr,tz*.6);wet*=1.-.80*tz;Rg=mix(Rg,.9,tz*.8);
          float dl=smoothstep(.35,.80,der+(z1.b-.5)*.9)*min(uZm.x,1.);if(dl>.01){vec2 cg;float ci,ck=cakil(W*7.5,cg,ci),cs=step(.38,ci)*smoothstep(26.,9.,dist);vec3 tp=mix(uA,uB,.30)*vec3(.95,.82,.66)*(.45+.75*z2.b);tp=mix(tp,mix(uA,uB,.35+.6*fract(ci*7.3))*(.55+.6*z2.b),ck*cs);alb=mix(alb,tp*mix(1.,.6,wet),dl*.9);nx=mix(nx,mix((z2.xy-.5)*1.1,cg*1.5,ck*cs)*(1.-.75*wet),dl*.85);gAO=mix(gAO,mix(.55,1.,ck),dl*cs*.8);}
          float ys=smoothstep(.50,.70,der*.42+z1.b*.40+mc*.34+(z2.b-.5)*.30-.06)*uZm.y;if(ys>.01){vec3 yc=mix(vec3(.018,.034,.009),vec3(.085,.115,.026),clamp(z3.b*.75+z1.b*.45-.12,0.,1.));alb=mix(alb,yc,ys*.9);nx=mix(nx,(z3.xy-.5)*1.9*nr+(z2.xy-.5)*.7,ys*.85);wet*=1.-.75*ys;Rg=mix(Rg,.94,ys);gAO=mix(gAO,gAO*(.62+.55*z3.b),ys);}
          if(uEmC.r>1.){float hl=texture2D(tG1,q,4.6).g;gE+=uEmC*vec3(1.,.72,.6)*hl*hl*.55*(.55+.9*z2.b)*(.75+.5*z3.b);} // korun çatlak kenarını ısıtması
        }
        if(uYas>.5){float yo,ym=yas(W,yo),sd=0.;gMt=0.;vec2 w2=fwidth(W);
          if(uKarK<0.){ // Asgard: adanın çevresi ince, berrak su; kıyıda köpük çizgisi
            float sg=smoothstep(.0,.9,ym),dv=texture2D(tB,W*.013+uTime*.0035).b;vec2 r1=texture2D(tB,W*.071+vec2(uTime*.012,uTime*.007)).xy-.5,r2=texture2D(tB,W*.23-vec2(uTime*.021,-uTime*.016)).xy-.5,r3=texture2D(tB,W*.021+vec2(-uTime*.004,uTime*.003)).xy-.5;float wf=smoothstep(420.,20.,dist);nx=(r1*.55*smoothstep(170.,25.,dist)+r2*.34*smoothstep(60.,8.,dist)+r3*.45*smoothstep(420.,60.,dist))*(.10+.24*wf);alb=mix(vec3(.010,.040,.052),vec3(.060,.120,.105),sg*.8+dv*.25);wet=1.;Rg=mix(.05,.24,smoothstep(40.,340.,dist));gAO=1.;sd=1.;float kp=smoothstep(.10,.0,abs(ym-.055-.03*sin(uTime*.55+dv*18.)))*smoothstep(.44,.60,texture2D(tB,W*.55+uTime*.01).b);alb=mix(alb,vec3(.75,.80,.80),kp*.7);Rg=mix(Rg,.6,kp);}
          else{ // kar: rüzgârın yığdığı yumuşak dalgalar, ince pırıltı, altında donmuş toprak
            float sn=.95+.05*smoothstep(.22,.40,mc2*.55+a1.b*.18+mc*.25+(fd.b-.5)*.16);vec4 k1=textureLod(tB,W*vec2(.055,.10),max(4.6,log2(1.+dist*.12))),k2=textureLod(tB,W*.31+.2,max(3.2,log2(1.+dist*.5)));vec3 kr=vec3(.62,.69,.80)*(.84+.18*k1.b+.10*k2.b);float pr=step(.985,h21(floor(W*90.)))*smoothstep(7.,2.,dist);alb=mix(alb*.6,kr,sn);wet*=1.-sn;Rg=mix(Rg,mix(.72,.25,pr),sn);nx=mix(nx,(k1.xy-.5)*1.9+(k2.xy-.5)*.60+(fe.xy-.5)*.20*nr,sn);gAO=mix(gAO,.92+.08*k1.b,sn);}
          if(ym>.003){vec3 tn=yton(W);vec4 t1=texture2D(tB,W*.37+.13),t2=texture2D(tB,W*1.55+.41),t3a=texture2D(tB,mat2(.6,.8,-.8,.6)*W*vec2(5.3,1.9)),t3b=texture2D(tB,mat2(-.31,.95,-.95,-.31)*W*vec2(6.1,2.2)+.37),t3=t2.a>.5?t3a:t3b;float nc=smoothstep(3.5,20.,dist);
            // toprak + çakıl
            vec3 top=mix(vec3(.040,.027,.016),vec3(.135,.098,.062),clamp(t1.b*.7+t2.b*.6-.25,0.,1.));vec2 tnx=(t1.xy-.5)*.9+(t2.xy-.5)*1.1*nr;float tRg=.93,tAO=.75+.3*t2.b;
            // otun dibi: yakında koyu keçe ve saplar, uzakta tarlanın ortalama rengi; güneşe bakınca ışık geçer
            vec3 ot=mix(uYA,uYB,clamp(tn.y*.72+(t1.b-.5)*.75+(t2.b-.5)*.55+(t3.b-.5)*.7*nr+.10,0.,1.));ot=mix(ot,uYK,tn.z*.34+smoothstep(.60,.80,t3.b)*.35*nr);ot*=(.66+.55*tn.x)*mix(.20+.62*smoothstep(.38,.74,t3.b*.6+t2.b*.4),1.,nc);float gk=pow(saturate(dot(normalize(vWP-cameraPosition),uSunD)*.5+.5),6.);ot*=1.+nc*gk*vec3(1.0,.80,.15);
            float ac=smoothstep(.40,.12,tn.x+(t1.b-.5)*.7);vec3 ca=mix(ot,top*mix(.42,.9,nc)*(uKarK<0.?vec3(.86,1.,.80):vec3(1.)),ac*mix(.55,.62,nc));vec2 cn=mix((t1.xy-.5)*.9+(t2.xy-.5)*1.5*nr+(t3.xy-.5)*.9*nr,tnx,ac);float cR=mix(.90,.95,ac),cAO=mix(mix(.62,.96,nc),tAO,ac);
            if(uKarK<0.){ // beyaz mermer yol: her levhanın damarı ayrı, altın kakma, pahlı bordür, dışında toprak ve çakıl şeridi
              float e=yD,sr=smoothstep(.66,.26,e+(t2.b-.5)*.30+(t1.b-.5)*.35);if(e<1.2){vec2 cg;float ci,ck=cakil(W*13.,cg,ci),cs=step(.42,ci+.4*smoothstep(.5,.2,e))*sr;ca=mix(ca,top,sr);cn=mix(cn,tnx,sr);vec3 cr=mix(vec3(.16,.145,.12),vec3(.34,.31,.265),fract(ci*7.3))*(.6+.6*t2.b);cs*=smoothstep(22.,8.,dist);ca=mix(ca,cr,ck*cs);cn=mix(cn,cg*1.6,ck*cs);cAO=mix(cAO,mix(.45,1.,ck),cs*.8);cR=mix(cR,.7,ck*cs);cAO*=mix(1.,.45,smoothstep(.16,.0,e-.27)*step(.27,e));}
              float kw=max(dot(abs(yV),w2)*.8,.0015),ek=.265-.11*smoothstep(.52,.78,t2.b*.55+t1.b*.5)-.03*t3.b,br=smoothstep(ek+kw,ek-kw,e);if(br>.001){
                vec2 kp=W*vec2(.86,1.30);kp.x+=.5*mod(floor(kp.y),2.);vec2 kf=abs(fract(kp)-.5),ki=floor(kp);float kb=smoothstep(-.012-kw,-.012+kw,e);if(kb>.5){float al=dot(W,vec2(-yV.y,yV.x));kp=vec2(al*.72,0.);kf=vec2(abs(fract(kp.x)-.5),0.);ki=vec2(floor(kp.x),77.);}
                float r1=h21(ki+3.7),r2=h21(ki+9.1),pw=max(w2.x,w2.y),jx=(.5-kf.x)/(kb>.5?.72:.86),jw=kb>.5?dot(abs(yV.yx),w2):w2.x,jn=smoothstep(.0045+jw,.0035,jx)*min(1.,.013/max(jw,1e-4));if(kb<.5)jn=max(jn,smoothstep(.0045+w2.y,.0035,(.5-kf.y)/1.30)*min(1.,.013/max(w2.y,1e-4)));
                vec2 mp=W+vec2(r1,r2)*37.;if(r1>.5)mp=mp.yx;vec4 g1=texture2D(tB,mp*.060),g2=texture2D(tB,mp*.21+(g1.ba-.5)*.30+.2),g3=texture2D(tB,mp*.83+(g2.ba-.5)*.25+.6);float va=r2*1.9-.95,s1=dot(mp,vec2(cos(va),sin(va)))*.62+(g1.b-.5)*2.1+(g2.b-.5)*.80+(g3.b-.5)*.20,s2=dot(mp,vec2(cos(va+.9),sin(va+.9)))*1.05+(g1.a-.5)*1.7+(g2.a-.5)*1.0+(g3.a-.5)*.25;float pv=pw*.9,v1=smoothstep(.016+.05*g2.a*g2.a+pv,.0,abs(fract(s1)-.5))*smoothstep(.30,.62,g1.a+.25*(g2.b-.5)),v2=smoothstep(.013+pv,.0,abs(fract(s2)-.5))*smoothstep(.42,.66,g2.b),v3=smoothstep(.20,.0,abs(fract(s1)-.5))*smoothstep(.34,.70,g1.a);vec3 mz=mix(vec3(.500,.487,.458),vec3(.330,.342,.366),smoothstep(.36,.70,g1.b*.45+g2.b*.55)*.60+v3*.34);mz=mix(mz,vec3(.105,.115,.145),v1*.74+v2*.42);mz=mix(mz,vec3(.56,.37,.15),v1*v1*.45*step(.60,r1));mz*=(.84+.22*r2)*(uYY/vec3(.62,.60,.56));
                float rz=max(smoothstep(.110+pw,.095,abs(kf.x+kf.y*.66-.30))*step(.90,h21(ki)),0.)*(1.-kb);rz*=smoothstep(.012,.022,abs(abs(kf.x+kf.y*.66-.30)-.055))*.85+.15;float al2=max(smoothstep(.030+kw,.030-kw,abs(e+.115)),rz*smoothstep(-.18,-.22,e));mz*=1.-.62*jn;mz=mix(mz,vec3(.13,.15,.05),jn*smoothstep(.55,.75,t1.b)*.6*nr);mz=mix(mz,vec3(.90,.60,.19)*(.82+.30*fd.b),al2);
                float kir=smoothstep(.45,.85,mc2*.5+t1.b*.55)*.5;mz*=1.-.10*kir;float mR=mix(.15+.13*g3.a+.20*kir,.55,jn);mR=mix(mR,.20+.10*fd.b,al2);vec2 mn=(vec2(r2,h21(ki+5.3))-.5)*.016+(fe.xy-.5)*.012;mn+=yV*(smoothstep(.215,.27,e)*1.1-smoothstep(.028,.0,abs(e+.004))*.35*sign(e+.004));
                float tp=0.;{vec2 tc=W*2.6,ti=floor(tc);vec2 th=h22(ti+.5);vec2 td=(tc-ti-.25-.5*th)/2.6;float ta=th.x*17.;td=vec2(td.x*cos(ta)+td.y*sin(ta),td.y*cos(ta)-td.x*sin(ta));tp=smoothstep(1.,.75,length(td*vec2(34.,52.)))*step(.70,th.y*.5+texture2D(tB,W*.021+.7).b*.75)*smoothstep(26.,9.,dist);}mz=mix(mz,vec3(.86,.62,.68),tp);mR=mix(mR,.7,tp);al2*=1.-tp;{float bk=smoothstep(-.02,.20,e+(t2.b-.5)*.16);mz*=mix(vec3(1.),vec3(.60,.585,.54),step(0.,e)*.75);mz=mix(mz,vec3(.085,.095,.035)*(.6+.8*t2.b),bk*smoothstep(.40,.62,t1.b*.5+t2.b*.5+.10*bk)*.85);mR=mix(mR,.8,bk);}
                ca=mix(ca,mz,br);cn=mix(cn,mn,br);cR=mix(cR,mR,br);cAO=mix(cAO,(1.-.35*jn)*mix(1.,.82,smoothstep(.02,.0,abs(e+.004))),br);gMt=al2*br*ym;}}
            else{ // köy yolu: çiğnenmiş toprak, tekerlek izi, çakıl, su birikintisi, kuru ot kırıntısı
              float yl=smoothstep(.35,-.45,yD+(t1.b-.5)*.9+(t2.b-.5)*.35);if(yl>.003){float iz=smoothstep(.16,.05,abs(abs(yD+uYM.x)-.48))*.6;vec3 cy=uYY*(.42+.62*t1.b+.42*t2.b)*(1.-.30*iz);vec2 cg;float ci,ck=cakil(W*9.,cg,ci),cs=step(.60,ci+(t1.b-.5)*.5);cy=mix(cy,mix(vec3(.105,.105,.11),vec3(.24,.225,.20),fract(ci*9.1))*(.7+.5*t2.b),ck*cs);vec2 yn1=mix(tnx,cg*1.5,ck*cs);float yA2=mix(tAO,mix(.42,1.,ck),cs*.85),su=smoothstep(.60,.72,mc2*.55+t1.b*.35+iz*.30)*(1.-ck*cs);cy=mix(cy,cy*.42,su);float yR=mix(mix(.94,.7,ck*cs),.10,su);yn1*=1.-.92*su;float cp=smoothstep(.70,.78,t3.b)*(1.-su);cy=mix(cy,uYK*.8,cp*.6);ca=mix(ca,cy,yl);cn=mix(cn,yn1,yl);cR=mix(cR,yR,yl);cAO=mix(cAO,yA2,yl);sd=max(sd,su*yl);}
              float kb=smoothstep(.55,.66,mc2*.62+t1.b*.24+fd.b*.14)*(1.-.85*yl);ca=mix(ca,vec3(.62,.69,.80)*(.84+.22*t1.b),kb);cn=mix(cn,(t1.xy-.5)*.8,kb);cR=mix(cR,.75,kb);cAO=mix(cAO,1.,kb);sd*=1.-kb;}
            float kg=uKarK<0.?smoothstep(.10,.30,ym+(t1.b-.5)*.16+(t2.b-.5)*.10):ym;alb=mix(alb,ca,kg);nx=mix(nx,cn,kg);Rg=mix(Rg,cR,kg);gAO=mix(gAO,cAO,kg);wet=mix(wet,uKarK<0.?0.:sd,kg);gMt*=kg;}}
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
