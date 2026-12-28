// Fabrika mekânının kendi gereçleri: ışıyan yüzeyler (lamba, ekran, erimiş maden, çekirdek plazması), katmalı ışık hüzmeleri,
// boşluğun kırık ışığı ve gizli kapının geçidi. Hepsi haritanın kendi grubunda durur; harita gizlenince kendiliğinden kaybolur.
import * as T from 'three'; import { NOISE } from './glsl.js';
const KOSE = `attribute vec4 aC,aM;attribute vec2 aU;varying vec4 vC,vM;varying vec3 vW,vN;varying vec2 vU;void main(){vC=aC;vM=aM;vU=aU;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const BAS = `uniform float uTime,uG[16];varying vec4 vC,vM;varying vec3 vW,vN;varying vec2 vU;${NOISE}`;
// aM = (küme, tür, evre): 0 sabit, 1 flaşör, 2 nabız, 3 kaynak arkı, 4 erimiş maden, 5 ekran, 6 çekirdek plazması (küme değeri eksi ise sönmüş kor), 7 akan ışık
export const isikMat = (eng, uG) => new T.ShaderMaterial({
  uniforms: { uTime: eng.shared.uTime, uG: { value: uG } }, vertexShader: KOSE, fragmentShader: BAS + `
  void main(){float g=uG[int(vM.x+.5)],tip=vM.y,fz=vM.z,k=1.;vec3 c=vC.rgb*vC.rgb*vC.a;
    if(tip<.5){}
    else if(tip<1.5)k=pow(max(sin(uTime*3.4+fz*6.283),0.),12.)*1.7+.03;
    else if(tip<2.5)k=.55+.45*sin(uTime*1.3+fz*6.283);
    else if(tip<3.5){float t=floor(uTime*26.+fz*91.);k=step(.42,h11(t))*(.35+.65*h11(t+3.))*step(.42,fract(uTime*.23+fz*3.7));}
    else if(tip<4.5){vec2 q=vW.xz*.42+vW.y*.35+fz*7.;float n=fb(q+vec2(uTime*.10,uTime*.045)+fb(q*1.9-uTime*.06)*1.3);k=.22+1.9*n*n;c=mix(c*vec3(1.,.42,.16),c*vec3(1.,.95,.72)*1.25,smoothstep(.42,.78,n));float kb=smoothstep(.62,.30,n)*smoothstep(.35,.6,vn(q*5.+3.));c=mix(c,vec3(.02,.012,.008),kb*.8);}
    else if(tip<5.5){float ol=fz>=10.?.22:1.;vec2 q=vec2(dot(vW.xz,vec2(.7071,.7071)),vW.y)*ol;float sat=floor(q.y*7.),s=step(.35,fract(q.y*7.)),b=step(.38,h21(vec2(floor(q.x*9.+sat*3.7),sat+floor(uTime*.8+fz*9.+sat*.37))));k=(.10+.9*b*s)*(.85+.15*sin(uTime*40.+q.y*90.));if(fz>=10.){float cz=smoothstep(.03,.0,abs(fract(q.y*.9-uTime*.05)-.5));k=k*.55+cz*1.2+.08;}}
    else if(tip<6.5){vec3 q=vW*.55;float n=fb3(q+vec3(0.,-uTime*.4,uTime*.12)+fb3(q*2.1-uTime*.22)*.9),fr=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.);
      if(g<0.){float kr=smoothstep(.50,.56,n)*smoothstep(.62,.56,n);gl_FragColor=vec4(vec3(.012,.011,.012)+vec3(2.6,.5,.08)*kr*(-g)*(.6+.4*sin(uTime*1.7+n*30.)),1.);return;}
      k=.35+2.2*n*n+1.5*fr;c=mix(c,vec3(1.)*vC.a,.35*smoothstep(.55,.85,n));}
    else if(tip<7.5)k=.18+.82*smoothstep(.25,.95,sin(fz-uTime*5.)*.5+.5);
    gl_FragColor=vec4(c*k*max(g,0.),1.);}` });
// katmalı gereç: 0 ışık hüzmesi (koni), 1 buhar sütunu, 2 hologram perdesi, 3 hale, 4 sis şeridi
export const huzmeMat = (eng, uG) => new T.ShaderMaterial({
  uniforms: { uTime: eng.shared.uTime, uG: { value: uG } }, vertexShader: KOSE, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
  fragmentShader: BAS + `
  void main(){float g=uG[int(vM.x+.5)],tip=vM.y,fz=vM.z,k=0.;vec3 c=vC.rgb*vC.rgb*vC.a,V=normalize(cameraPosition-vW);float nv=abs(dot(normalize(vN),V));
    if(g<=0.)discard;
    if(tip<.5)k=pow(nv,1.6)*pow(1.-vU.x,1.35)*(.72+.28*vn(vW.xz*.7+vec2(uTime*.11,vW.y*.5)));
    else if(tip<1.5){float n=fb(vec2(vU.x*2.6+fz*7.,vU.y*3.4-uTime*.20)),x=abs(vU.x-.5)*2.,gen=mix(.42,1.,vU.y);k=smoothstep(gen,gen*.25,x+(n-.5)*.7)*smoothstep(0.,.05,vU.y)*pow(1.-vU.y,1.6)*smoothstep(.22,.75,n+.35*(1.-vU.y))*(.45+.55*nv);}
    else if(tip<2.5)k=(.22+1.1*pow(1.-nv,2.2))*(.55+.45*step(.5,fract(vW.y*2.6-uTime*1.4)))*pow(1.-vU.x,.6)*(.88+.12*h11(floor(uTime*30.)))*(.7+.3*vn(vec2(vU.y*40.,uTime*3.)));
    else if(tip<3.5)k=pow(nv,3.2);
    else if(tip<4.5)k=smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x)*(.4+.6*fb(vW.xz*.05+uTime*.01+fz));
    else k=pow(nv,1.5)*(.55+.45*pow(.5+.5*sin(vU.x*90.-uTime*7.+fz),3.))*smoothstep(0.,.02,vU.x);
    gl_FragColor=vec4(c*k*g,1.);}` });
// boşluğun gökyüzü: uzak kırık ışık (çatlak ağı, kırık ayna parçaları), yavaş enerji akıntıları
export const boslukMat = (eng, gunes) => new T.ShaderMaterial({
  uniforms: { uTime: eng.shared.uTime, uS: { value: new T.Vector3(...gunes).normalize() } }, depthWrite: false, side: T.BackSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
  vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99995;}`,
  fragmentShader: `uniform float uTime;uniform vec3 uS;varying vec3 vD;${NOISE}
  vec3 vor(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),r=g+h33(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h31(i+g+7.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
  float akinti(vec3 d,vec3 n,float faz,float w){vec3 a=normalize(cross(n,vec3(.31,.9,.2))),b=cross(n,a);float an=atan(dot(d,b),dot(d,a)),h=dot(d,n)-.16*sin(an*2.+faz)-.05*sin(an*5.-faz*2.),q=h/w;float g=exp(-q*q);if(g<.004)return 0.;float f=vn(vec2(an*9.-uTime*.035+faz,q*2.6))*.6+vn(vec2(an*23.-uTime*.06,q*5.+faz))*.4;return g*(.10+1.4*pow(1.-abs(2.*f-1.),3.));}
  void main(){vec3 d=normalize(vD),col=vec3(0.);float gs=dot(d,uS);
    if(gs>.12){vec3 e1=normalize(cross(uS,vec3(0.,1.,0.))),e2=cross(e1,uS);vec2 q=vec2(dot(d,e1),dot(d,e2))/gs;
      // darbe noktasından yayılan kırık: ışınsal çatlaklar, aralarında yay parçaları, tek tük ışıyan cam parçası
      float ro=length(q),fi=atan(q.y,q.x),n=11.,af=fi/6.2832*n+.5,hc=floor(af),h1=h11(hc+3.),h2=h11(hc+11.),sol=smoothstep(1.5,.15,ro);
      float ra=ro*7.+hc*7.,rb=ro*19.+hc*3.,kay=(h1-.5)*.6+(.16*(mix(h11(floor(ra)),h11(floor(ra)+1.),fract(ra))-.5)+.05*(mix(h11(floor(rb)+9.),h11(floor(rb)+10.),fract(rb))-.5))/max(ro,.3);
      float dr=abs(fract(af)-.5-kay)*ro*6.2832/n,boy=.25+1.1*h2,cz=smoothstep(.003+.003*ro,.0006,dr)*smoothstep(.07,.16,ro)*smoothstep(boy,boy*.8,ro)*(.35+.65*step(.3,h11(floor(ro*5.+hc)+hc*13.)));
      float sek=floor(af-kay),yr=ro*(3.+4.*h11(sek+5.))+h11(sek+9.),dy=abs(fract(yr)-.5)/(3.+4.*h11(sek+5.)),ya=smoothstep(.003+.003*ro,.0008,dy)*step(.5,h11(floor(yr)+sek*3.))*smoothstep(1.,.5,ro);
      col+=vec3(.50,.66,1.35)*(cz*.6+ya*.55)*sol*exp(-ro*1.5)*(.85+.3*sin(uTime*.35+hc*2.));
      col+=vec3(.045,.06,.18)*step(.74,h11(floor(yr)*3.+sek))*sol*exp(-ro*2.4)*(.6+.4*sin(uTime*.21+sek));
      col+=vec3(.9,1.,1.6)*exp(-ro*ro*1400.)*1.0+vec3(.20,.28,.80)*exp(-ro*6.)*.30;}
    float bol=smoothstep(.66,.82,fb3(d*2.3+3.))*smoothstep(-.4,.1,d.y);
    if(bol>.01){vec3 w3=vor(d*34.+2.);col+=vec3(.36,.46,1.15)*smoothstep(.05,0.,w3.y)*bol*.55*(.7+.5*sin(uTime*.5+w3.z*50.));}
    col+=vec3(.10,.95,.80)*akinti(d,normalize(vec3(.25,.93,-.2)),1.,.026)*.34;
    col+=vec3(.55,.25,1.25)*akinti(d,normalize(vec3(-.5,.6,.55)),4.,.034)*.36;
    col+=vec3(.20,.45,1.30)*akinti(d,normalize(vec3(.1,-.25,.95)),7.,.024)*.30;
    gl_FragColor=vec4(col,1.);}` });
// gizli kapı: kapalıyken perde bıçakları; açıldıkça bütün gerçekliklerin tek noktaya aktığı geçit görünür
export const gecitMat = eng => new T.ShaderMaterial({
  uniforms: { uTime: eng.shared.uTime, uK: { value: 0 } }, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, side: T.DoubleSide,
  fragmentShader: `uniform float uTime,uK;varying vec2 vUv;${NOISE}
  vec3 dunya(float id){return id<.2?vec3(2.4,.85,.20):id<.4?vec3(.25,1.1,2.6):id<.6?vec3(1.7,.30,2.3):id<.8?vec3(.25,2.1,.85):vec3(2.3,1.9,1.1);}
  void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x),n=9.,dl=6.2832/n,rot=uK*1.25,sa=mod(a+rot,dl)-dl*.5,poly=r*cos(sa)/cos(dl*.5),ro=uK*1.02;vec3 col;
    if(poly<ro){float lr=-log(max(r,2e-3)),tw=a/6.2832*18.+lr*2.3+uTime*.11,dz=lr*3.1-uTime*.8;vec2 q=vec2(tw,dz),qi=floor(q),qf=fract(q);float id=h21(vec2(mod(qi.x,18.),qi.y)),kn=min(min(qf.x,1.-qf.x),min(qf.y,1.-qf.y));
      col=dunya(id)*(.12+.88*smoothstep(0.,.22,kn))*(.10+1.0*vn(q*3.+id*20.))*smoothstep(.02,.6,r)*.30*(1.-.55*smoothstep(.6,1.,r));col+=vec3(.7,.85,1.)*smoothstep(.05,0.,kn)*.16*smoothstep(.05,.5,r);
      float ic=max(1.-r,0.);col+=vec3(1.5,1.7,2.4)*(pow(ic,16.)*7.+pow(ic,5.)*.5);col+=vec3(.8,1.,1.5)*pow(vn(vec2(a*16.,uTime*.5)),4.)*smoothstep(.6,0.,r)*.5;
      col+=vec3(.3,2.,1.5)*smoothstep(.05,0.,ro-poly)*1.1;col*=smoothstep(0.,.12,uK);}
    else{float s=fract((a+rot)/dl),dz=min(s,1.-s)*r*dl;vec3 m=vec3(.012,.014,.018)*(.35+1.2*s)+.006*vn(p*34.);col=m+vec3(.20,1.5,1.15)*smoothstep(.022,.004,dz)*(.10+.5*uK)+vec3(.3,2.,1.5)*smoothstep(.05,0.,poly-ro)*uK*1.1;col+=vec3(.20,1.5,1.15)*smoothstep(.012,.0,abs(r-.62))*.12;}
    gl_FragColor=vec4(col,1.);}` });
