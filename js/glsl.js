// Ortak GLSL parçaları
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float fb3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// döşenebilir gürültü (doku pişirme)
export const TILE = /* glsl */`
float tn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,P),b=mod(i+1.,P);return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y);}
float tf(vec2 u,float P,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*tn(u*P,P);P*=2.;a*=.5;}return s;}
vec3 tw(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;vec2 mr;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,P),r=g+h22(c+.37)*.86+.07-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h21(c+9.1);mr=r;}else if(d<b)b=d;}
 float e=9.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=vec2(x,y),c=mod(i+g,P),r=g+h22(c+.37)*.86+.07-f;if(dot(r-mr,r-mr)>1e-4)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec3(sqrt(a),e,id);}
`;
export const FSQ = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const WPOS = /* glsl */`
uniform mat4 uIVP;uniform vec3 uCam;uniform sampler2D tDepth;
vec3 wpos(vec2 uv,float d){vec4 p=uIVP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}
`;
